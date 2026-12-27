// A stand-in pupil who has only the keys, for flying the lessons of the flying school without a person. Used by school.test.mjs and school.cjs
import { School } from '../game/school.js';
import { KeyStick, aimAt } from '../game/keys.js';
import { air, clamp, rng } from '../game/sim.js';
import { ground } from '../game/battle.js';
const DT = 1 / 120, D = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Hands that only have keys: want is where they would like the stick, at is where the keys have brought it. They tap, and look again twelve times a second
const press = (want, at) => Math.abs(want) < .06 ? 0 : Math.abs(want) > .95 ? Math.sign(want) : at * Math.sign(want) < Math.abs(want) - .02 ? Math.sign(want) : 0;
export class Hands {
  constructor(student) { this.student = student; this.K = new KeyStick(); this.kx = this.ky = this.beat = this.jam = 0; this.stick = [0, 0]; }
  // The same path from keys to stick as in game.js
  move(run, dt = DT) {
    const m = run.me, K = this.K, s = this.stick, w = this.student(run) || {}; if ((this.beat -= dt) <= 0) { this.beat = .08; this.kx = press(clamp(w.roll || 0), K.x); this.ky = press(clamp(w.pitch || 0), K.y); }
    if (w.throttle !== undefined) m.throttle += clamp(w.throttle - m.throttle, -.7 * dt, .7 * dt); const [x, y, z] = K.step(this.kx, this.ky, m, run.foe, dt, m.assist), rate = Math.min(1, dt * 14); s[0] += (x - s[0]) * rate; s[1] += (y - s[1]) * rate; m.stick.roll = s[0]; m.stick.pitch = s[1]; m.stick.yaw += ((w.yaw || z) - m.stick.yaw) * Math.min(1, dt * 6); m.trigger = !!w.fire; run.eyes = { glance: !!w.back, look: !!w.look };
    if (m.jam && (this.jam += dt) > 2) m.jam = this.jam = 0;
  }
}
export function fly(id, side, student, { seed = 1, secs = 420, watch } = {}) {
  const run = new School(id, side, 'keys', rng(seed)), hands = new Hands(student), m = run.me, lines = new Set(); air.rough = .5; if (m.rolling) m.pos[2] = -ground(m.pos[0], m.pos[1]) - 1.6; m.gear = { rest: .2, sit: 1.6, tail: 1.6 };
  for (let t = 0; t < secs && !run.done; t += DT) { hands.move(run); run.step(DT); run.b.take(); if (run.tip) lines.add(run.tip); watch?.(run, t); }
  air.rough = 0; return { run, lines, m };
}
const hold = (r, bank, nose) => ({ roll: (bank * D - r.me.phi) * 2.2, pitch: (nose - r.me.th) * 5 }), height = (r, h, bank = 0) => bank ? { roll: (bank * D - r.me.phi) * 2.2, pitch: clamp((h - r.me.alt) * .012 + r.me.v[2] * .09 + .35, -.7, 1) } : hold(r, 0, clamp(.03 + (h - r.me.alt) * .003 + r.me.v[2] * .02, -.15, .2));
// Behind a target or in a fight: turn towards where the bullets will meet him, bank as he banks, hold the nose on him, and wait until he is near enough
const chase = r => {
  const m = r.me, f = r.foe, a = aimAt(m, f), t = a.R / 745 * (1 + .3 * a.R / 745), d = f.pos.map((k, i) => k - m.pos[i] + (f.v[i] - m.v[i]) * t), turn = wrap(Math.atan2(d[1], d[0]) - m.psi), nose = Math.atan2(-d[2], Math.hypot(d[0], d[1]));
  const his = r.R < 350 && a.off < .5 ? Math.atan(Math.tan(clamp(f.phi, -1.1, 1.1)) * m.speed / Math.max(25, f.speed)) : 0, bank = clamp(turn * 2.4 + his, -1.1, 1.1), low = r.up < 260, slow = m.speed < 28;
  if (r.R < 60 && r.closing > 8) return { roll: (r.at[1] > 0 ? -1 : 1) * .8, pitch: .5, throttle: .5 };       // about to run into him
  return { roll: (bank - m.phi) * 2, pitch: m.stress > .7 ? 0 : low ? (.15 - m.th) * 4 : slow ? -.3 : clamp((clamp(nose, m.speed > 48 ? -.08 : -.4, .4) - m.th) * 5 * Math.cos(m.phi) + Math.min(1, Math.abs(turn) * 2) * Math.max(0, Math.abs(m.phi) - .4) * 1.3), throttle: r.R < 260 && a.off < .8 ? clamp(.75 + (r.R - 85) * .006 - r.closing * .035, .1, 1) : 1, fire: a.off < .035 && r.R < Math.min(150, r.near) && r.angle >= r.slant && r.b.t % 1.6 < .8 };
};
// What a willing pupil does in each lesson
export const PUPIL = {
  controls: r => [{ roll: 1 }, { roll: -r.me.phi * 3 }, { roll: -1 }, { roll: -r.me.phi * 3 }, { pitch: 1 }, { pitch: -1 }, hold(r, 0, .01), { throttle: .45 }, { throttle: 1 }, { yaw: 1 }, { back: true }][r.i] || hold(r, 0, .02),
  takeoff: r => { const s = clamp(-wrap(r.me.psi - (r.psi0 ?? r.me.psi)) * 6); return [{ throttle: 1 }, { roll: s, throttle: 1 }, { pitch: r.me.rolling ? 1 : (.12 - r.me.th) * 5, roll: r.me.rolling ? s : -r.me.phi * 2 }, hold(r, 0, r.me.speed < 29 ? .05 : .13), height(r, r.me.alt)][r.i] || height(r, r.me.alt); },
  turns: r => { const s = r.i < 3 ? 1 : -1; return [() => ({ roll: (47 * s * D - r.me.phi) * 2.5 }), () => height(r, r.h0, 48 * s), () => height(r, r.me.alt)][r.i % 3]?.() || {}; },
  landing: r => { const d = wrap(Math.atan2(-r.aside, Math.max(300, -r.along)) - wrap(r.me.psi - r.way)), bank = clamp(d * 90, -18, 18), low = r.up; if (r.me.rolling) return { throttle: 0 }; if (r.i === 0) return { ...hold(r, bank, -.03), throttle: .33 }; const want = clamp((-r.along - 60) * .09, 8, 260); if (r.i === 1) return { ...hold(r, bank, clamp(-.06 + (r.me.speed - 32) * .02, -.14, .06)), throttle: clamp(.33 + (want - low) * .012, 0, .8) }; return { ...hold(r, 0, clamp(.09 - (low - 1) * .02, -.07, .1)), throttle: 0 }; },
  stall: r => [{ throttle: 0 }, { pitch: 1, roll: -r.me.phi * 2, throttle: 0 }, { ...hold(r, 0, -.12), throttle: 1 }, { ...height(r, r.me.alt), throttle: 1 }, { pitch: 1, roll: -r.me.phi, throttle: 0 }, r.me.gone > .1 || r.me.speed < 32 ? { pitch: -1, throttle: 1 } : { roll: -r.me.phi * 2, pitch: r.me.v[2] > 2 ? clamp((.24 - r.me.alpha) * 4, 0, .5) : 0, throttle: 1 }][r.i] || {},
  spin: r => { const slow = { throttle: 0, pitch: r.me.v[2] > 1 || r.me.th < .05 ? 1 : 0, roll: -r.me.phi * 2 }, out = { throttle: 1, roll: -r.me.phi * 2, pitch: r.me.v[2] > 2 && r.me.speed > 30 ? clamp((.2 - r.me.alpha) * 5, 0, .5) : 0 }; return [slow, { pitch: 1, yaw: 1, throttle: 0 }, { throttle: 0 }, slow, { pitch: 1, yaw: -1, throttle: 0 }, { yaw: -r.way, pitch: -1, throttle: 0 }, out][r.i] || out; },
  guns: r => ({ ...chase(r), look: r.i === 0 }), deflection: r => chase(r), fight: r => ({ ...chase(r), look: r.i === 0 }),
};
