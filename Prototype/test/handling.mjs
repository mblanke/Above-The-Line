// How each machine handles, in numbers: node test/handling.mjs [type ...]
// Every figure is flown through the game's own flight model at 1,200 m, with the stick and pedals a pilot has.
import { Aircraft, clamp } from '../game/sim.js';
const DT = 1 / 120, DEG = 180 / Math.PI, H = 1200;
const make = (type, kmh = 150, assist = true) => { const a = new Aircraft(type, [0, 0, -H], 0, kmh); a.assist = assist; return a; };
const fly = (a, secs, f) => { for (let t = 0; t < secs; t += DT) { if (f?.(t) === true) return t; a.step(DT); } return secs; };
const level = (a, bank = 0) => { a.stick.roll = clamp((bank - a.phi) * 2); a.stick.pitch = clamp((clamp(.012 * (H - a.alt) + .03 * a.v[2], -.3, .3) - a.th + .05) * 2.5); };

// Speed at which it will no longer hold height, throttle closed
export function stallSpeed(type) { const a = make(type, 120); a.throttle = 0; let low = 1e9; fly(a, 40, () => { level(a); if (Math.abs(a.nz - 1) < .06 && a.v[2] < 1.5) low = Math.min(low, a.speed); return a.v[2] > 4; }); return low * 3.6; }
// Tightest turn it can keep up without losing height: seconds for a full circle, the bank and the speed
export function turn(type, side) {
  let best = { secs: 1e9 };
  for (let b = 35; b <= 78; b += 2) {
    const a = make(type, 150); let psi = 0, was = 0, h0 = 0, n = 0, v = 0;
    fly(a, 45, t => { a.stick.roll = clamp((side * b / DEG - a.phi) * 2); a.stick.pitch = clamp((H - a.alt) * .02 + a.v[2] * .12); if (t > 25) { if (!n) h0 = a.alt; let d = a.psi - was; d = Math.atan2(Math.sin(d), Math.cos(d)); psi += d; n++; v += a.speed; } was = a.psi; });
    const secs = 2 * Math.PI / (Math.abs(psi) / (n * DT)); if (Math.abs(a.alt - H) < 25 && Math.abs(a.alt - h0) < 12 && secs < best.secs) best = { secs, bank: b, kmh: v / n * 3.6 };
  }
  return best;
}
// Key held over from level flight: seconds to 60 degrees of bank, and the steady rate
export function roll(type, side) { const a = make(type, 160); fly(a, 2, () => level(a)); a.stick.pitch = 0; a.stick.roll = side; let peak = 0; const t = fly(a, 6, () => { peak = Math.max(peak, Math.abs(a.w[0])); return Math.abs(a.phi) > 60 / DEG; }); fly(a, .8, () => { peak = Math.max(peak, Math.abs(a.w[0])); }); return { to60: t, rate: peak * DEG }; }
// Stick right back, throttle closed. Does it break, does a wing go, and what does it cost?
export function stall(type, assist) {
  const a = make(type, 110, assist); a.throttle = 0; let alpha = 0, bank = 0, drop = 0, yawed = 0; fly(a, 12, () => { a.stick.pitch = assist ? 1 : clamp(a.stick.pitch + DT * .25); alpha = Math.max(alpha, a.alpha); bank = Math.max(bank, Math.abs(a.phi)); drop = Math.max(drop, a.v[2]); yawed = Math.max(yawed, Math.abs(a.w[2])); });
  return { alpha: alpha * DEG, bank: bank * DEG, sink: drop, lost: H - a.alt };
}
// Full control: stall it, kick full rudder, hold for eight seconds, then recover the taught way or just let go
export function spin(type, side, cure = 'taught') {
  const a = make(type, 100, false); a.throttle = 0; fly(a, 5, () => { a.stick.pitch = clamp(a.stick.pitch + DT * .3); a.stick.roll = clamp(-2 * a.phi); return a.alpha > .27; });
  a.stick.roll = 0; a.stick.pitch = 1; a.stick.yaw = side; let turned = 0, last = 0, al = 0, n = 0; fly(a, 8, t => { const r = (a.w[0] * Math.cos(a.alpha) + a.w[2] * Math.sin(a.alpha)); turned += r * DT; if (t > 5) { last += r; al += a.alpha; n++; } });
  const h = a.alt, rate = last / n; al /= n; a.stick.yaw = a.stick.pitch = 0; const way = Math.sign(rate); let going = cure === 'taught';
  const out = fly(a, 15, () => { const w = a.w[0] * Math.cos(a.alpha) + a.w[2] * Math.sin(a.alpha); if (w * way < .6) going = false; a.stick.yaw = going ? -way : 0; a.stick.pitch = going ? -.6 : 0; return a.alpha < .22 && Math.hypot(a.w[0], a.w[2]) < .6; }); return { rate: rate * DEG, alpha: al * DEG, turns: turned / 2 / Math.PI, sink: a.v[2], out, lost: h - a.alt, spins: Math.abs(rate) > 1.2 && al > .3 };
}
// Full control, stick centred and feet still: how far it wanders in ten seconds
export function handsOff(type) { const a = make(type, 150, false); fly(a, 10); return { bank: a.phi * DEG, pitch: a.th * DEG, slip: a.beta * DEG }; }

if (process.argv[1]?.endsWith('handling.mjs')) {
  const types = process.argv.length > 2 ? process.argv.slice(2) : ['nieuport', 'albatros_d3', 'camel', 'albatros', 'dr1', 'se5a', 'dh2', 'albatros_d2', 'triplane', 'spad'], f = (x, n = 0) => Number.isFinite(x) ? x.toFixed(n) : '-';
  console.log('type | stall km/h | circle L / R s (bank, km/h) | to 60° L / R s | roll °/s | stall raw: α, bank, lost m | stall assisted: α, bank, lost m | spin L: °/s, α, taught s / let go s | spin R | hands off 10 s: bank, pitch, slip');
  for (const t of types) {
    const l = turn(t, -1), r = turn(t, 1), a = roll(t, -1), b = roll(t, 1), s = stall(t, false), q = stall(t, true), h = handsOff(t), sp = d => { const x = spin(t, d), y = spin(t, d, 'free'); return `${x.spins ? 'SPIN' : 'no'} ${f(x.rate)}, ${f(x.alpha)}, ${f(x.out, 1)} / ${f(y.out, 1)}`; };
    console.log([t, f(stallSpeed(t)), `${f(l.secs, 1)} / ${f(r.secs, 1)} (${l.bank}, ${f(l.kmh)})`, `${f(a.to60, 2)} / ${f(b.to60, 2)}`, `${f(a.rate)} / ${f(b.rate)}`, `${f(s.alpha)}, ${f(s.bank)}, ${f(s.lost)}`, `${f(q.alpha)}, ${f(q.bank)}, ${f(q.lost)}`, sp(-1), sp(1), `${f(h.bank)}, ${f(h.pitch)}, ${f(h.slip)}`].join(' | '));
  }
}
