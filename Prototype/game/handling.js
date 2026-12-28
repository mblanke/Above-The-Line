// How the wings behave when the two sides do not meet the air alike: rolling, yawing, stalling, spinning. No graphics.
// Each wing is cut into strips across the span. Every strip has its own angle to the air and its own speed, so damping, adverse yaw, a wing
// dropping at the stall, and the spin come out of the same lift and drag curves instead of being switched on.
// ESTIMATES: the curves past the stall, how much the tail is shielded in a spin, and the turbulence. No spin test of these machines has been used.
export const LIFT = [[-1.57,0],[-.4,-.75],[-.24,-.85],[-.2,-.6],[0,.25],[.2,1.07],[.25,1.24],[.28,1.28],[.33,1.08],[.5,.85],[1.57,0]];
export const DRAG = [[-1.57,1.2],[-.4,.3],[-.2,.036],[-.06,0],[0,.005],[.05,.018],[.1,.037],[.15,.064],[.2,.1],[.25,.145],[.28,.2],[.33,.29],[.5,.48],[1.57,1.2]];
// Deep in the stall: how much of the tail is shielded, how hard the nose falls, and what slows the turning. ESTIMATES, chosen for a spin of about 40 degrees and two seconds a turn
export const DEEP = { hid: .45, drop: .25, yaw: .11 };
const lim = (v, a = -1, b = 1) => v < a ? a : v > b ? b : v;
export function look(t, x) {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * (x - a) / (b - a); }
  return t[t.length - 1][1];
}
// A type may have `gentle`, 0 to 1: a thick wing whose lift fades slowly past the stall instead of breaking, and which shakes sooner.
// Three strips a side, as shares of the span from the middle. They are drawn in from the true tips so that the roll damping
// in ordinary flight is the figure each type already had (clp), because the lift of a real wing fades towards its tips
const STRIPS = [-.4167, -.25, -.0833, .0833, .25, .4167], SPREAD = STRIPS.reduce((s, y) => s + y * y, 0) / 6;
export const reach = t => Math.sqrt(-t.clp / (4.1 + t.cd0) / 2 / SPREAD);

// Forces of the wings in body axes as coefficients on the whole aircraft's own dynamic pressure, with rolling and yawing moments on the span.
// u, w: speed forward and down through the air; p, r: roll and yaw rates; V: the airspeed
const OUT = { x: 0, z: 0, roll: 0, yaw: 0, gone: 0, tips: 0 };
export function wings(t, u, w, p, r, V, wing, extra) {
  const k = t.b * (t.reach ||= reach(t)); let X = 0, Z = 0, L = 0, N = 0, gone = 0, tips = 0;
  for (let i = 0; i < 6; i++) {
    const y = STRIPS[i] * k, ui = u - r * y, wi = w + p * y, al = lim(Math.atan2(wi, ui), -1.57, 1.57), q = (ui * ui + wi * wi) / (V * V) / 6;
    let cl = look(LIFT, al); if (t.gentle && al > .28 && al < .75) cl += t.gentle * (1.24 - cl) * Math.min(1, (.75 - al) / .25); cl *= wing; const cd = look(DRAG, al) * (al > -.35 && al < .35 ? t.ki || 1 : 1) + t.cd0 + extra, c = Math.cos(al), s = Math.sin(al);
    const x = (cl * s - cd * c) * q, z = (-cl * c - cd * s) * q; X += x; Z += z; L += y * z; N -= y * x;
    const g = lim((al - .26) / .08, 0, 1); gone += g / 6; if (i === 0 || i === 5) tips += g / 2;
  }
  OUT.x = X; OUT.z = Z; OUT.roll = L / t.b; OUT.yaw = N / t.b; OUT.gone = gone; OUT.tips = tips; return OUT;
}

// How the ground crew has set it up: the elevator and rudder that fly it level with hands off, at 150 km/h with a cruising engine
export function rig(t) {
  if (t.rig) return t.rig; const V = 150 / 3.6, q = .5 * 1.1 * V * V, cl = t.m * 9.80665 / (q * t.S); let a = 0; for (let i = 0; i < 40; i++) a += (cl - look(LIFT, a) + .25 * .44 * lim(t.cma * a / t.cmde / .44)) / 6;
  const torque = t.hpPerRpm * 745.7 * 60 / (2 * Math.PI) * .75 / (q * t.S * t.b);
  return t.rig = { e: lim(-t.cma * a / t.cmde / .44, -.5, .5), a: lim(torque / (t.clda * .35), -.4, .4) };
}
// The slipstream blowing over the tail keeps elevator and rudder alive when the wings are slow. 1 at speed with little thrust, more when slow under power
export const wash = (t, T, qbar) => t.pusher ? 1 : Math.min(2.2, 1 + .5 * Math.max(0, T) / (Math.PI * t.D * t.D / 4) / Math.max(qbar, 60));

// Rough air, metres a second [north, east, down], and how hard it rolls you (radians a second), at a place and time. Smooth waves of several sizes, fixed to the air, so it is the same for everyone who
// passes through it and the same on every run. Strongest below about 900 m on a fine day
const WAVES = [[.011, .017, .9, 1], [.023, -.019, 2.1, .8], [-.041, .029, 4.2, .6], [.067, .071, .7, .4], [.17, -.13, 1.9, .5], [-.29, .23, 3.3, .4]];
export function bumps(pos, t, h, rough) {
  if (!rough) return null; const k = rough * lim(1.25 - Math.max(0, h) / 1400, .12, 1); let a = 0, b = 0, c = 0, d = 0;
  for (const [n, e, f, s] of WAVES) { const x = pos[0] * n + pos[1] * e + pos[2] * n * .7 + f + t * .13; a += s * Math.sin(x * 1.13 + 2); b += s * Math.sin(x * .91 + 4); c += s * Math.sin(x); d += s * Math.cos(x * 1.37 + 1); }
  return [a * k * .5, b * k * .5, c * k, d * k * .16];
}

// What the pilot feels and hears of the stall: 0 nothing, 1 shaking hard. It begins about 3 degrees before the lift goes
export const buffet = (al, V, gentle = 0) => lim((al - .215 + gentle * .03) / .07, 0, 1) * lim((V - 12) / 20, 0, 1);
// Spinning: the wings stalled and the whole machine going round. Returns the direction, 1 to the right, or 0. Once begun it counts until the turning dies or the wings fly again
export function spinning(a) { const w = a.w[0] * Math.cos(a.alpha) + a.w[2] * Math.sin(a.alpha), way = Math.sign(w), on = a.spin === way; return a.alpha > (on ? .24 : .3) && w * way > (on ? .5 : 1) ? way : 0; }
// How the picture moves with the stall, in radians [pitch, roll] at time t: the airframe drumming, the same at any frame rate
export const drumming = (b, t) => [b * .0055 * (Math.sin(t * 69) + .6 * Math.sin(t * 107 + 1)), b * .005 * (Math.sin(t * 58 + 2) + .6 * Math.sin(t * 91))];

// How much of the stall's shake the player feels and hears. At the edge of the stall is where a hard turn flies, so on the keys (`forgive`) that much is left out: she shakes when she is really going.
// `lesson`: the flying school teaches the warning, so there it is whole
export const felt = a => a.forgive && !a.lesson ? lim((a.buffet - .7) / .3, 0, 1) * .7 : a.buffet;

// ---------- forgiving ----------
// For the person at the keys (`forgive` on the aircraft; Battle.add sets it for the player). The physics is the same for everyone; what changes is what the hands on the
// stick will do with it. A real pilot feels the load and the speed through the stick and stops in time. A key tells you nothing, so this feels it for you
// Her wings are also far stronger than the real ones: playing showed twice that the strain was too high, and flying alone should never fill the bar. The bar shows a share of this strength,
// so it goes red when the wings are shot to pieces. Without `forgive` (Brutal) both are the real figures
const G0 = 9.80665, TOUGH = 2, FAST = 1.6;
// What breaks the wings: the load up, the load down (both in g) and the speed (as a share of vne)
export const limits = a => { const k = a.forgive ? TOUGH : 1, h = .45 + .55 * a.hp.spar; return [a.t.gUlt * h * k, a.t.gNeg * k, a.forgive ? FAST : 1]; };
// The most load the key asks her to carry: about three quarters of what the real aircraft could, whatever its wings have been through, unless they are nearly gone.
// With the ground coming up (`room`, metres of air underneath, from Battle) it pulls harder, if that is what the pull-out takes
export function mostLoad(a) {
  const s = limits(a)[0], usual = Math.min(.76 * a.t.gUlt, .82 * s), drop = a.th < 0 ? a.speed ** 2 * (1 - Math.cos(a.th)) / (G0 * Math.max(usual - 1, .3)) : 0;
  const close = drop ? lim(1.8 - (a.room ?? 1e4) / (drop + 10), 0, 1) : 0;
  return Math.min(usual + .2 * a.t.gUlt * close, .9 * s);
}
// How far a dive has gone past what is comfortable, 0 to 1. The steeper it points, the sooner this begins, because the speed is still coming
const pace = a => a.speed * 3.6 / a.t.vne + .3 * Math.max(0, -Math.sin(a.th)), tooFast = a => a.th < -.1 ? lim((pace(a) - .94) / .1, 0, 1) : 0;
// Holds the pull and the push within that (quicker while the load has yet to build, so a snatched shot stays as fast as it was), and brings the nose up by itself when a dive gets too fast. q: the pitch rate asked for. Returns the pitch rate to fly
export function spare(a, q) {
  const up = Math.cos(a.th) * Math.cos(a.phi), V = Math.max(a.speed, 25), most = mostLoad(a), least = .6 * a.t.gNeg, quick = .3,
    top = G0 * (most - up) / V + quick * Math.max(0, most - a.nz - .5), low = G0 * (least - up) / V - quick * Math.max(0, a.nz - least - .5), over = tooFast(a);
  if (q < 0 && Math.abs(a.phi) < 1.3) q *= lim((a.th + 1.1) / .3, 0, 1);                       // 60 degrees down is steep enough
  if (over) q = Math.max(q, over * (Math.abs(a.phi) < 1.3 || a.th < -.95 ? G0 * (most - up) / V * .85 : 0) + (1 - over) * Math.min(q, 0));
  return lim(q, Math.min(low, 0), Math.max(top, .02));
}
// The hand on the throttle: eased back when a dive gets too fast. 1 is where you left it
export const easing = a => a.forgive && a.th < -.1 ? 1 - lim((pace(a) - .92) / .12, 0, 1) : 1;
// Let go of everything while it points steeply down, straight up or lies on its back, and after half a second it starts back to level flight
export const lost = a => a.rest > .5 && (a.spin || a.th < -.4 || a.th > .9 || Math.abs(a.phi) > 1.7);
// Full control: what the stick does after `heavy`. Pushing fades out near 60 degrees down, and on her back near one g the wrong way, so holding the key does not tumble her over.
// In a dive that gets too fast she pushes back and lifts her nose, whatever your hand asks
export function hand(a, s) {
  const h = heavy(a), upright = Math.abs(a.phi) < 1.3, k = upright || a.th < -.95 ? tooFast(a) : 0;
  const p = s > 0 ? s * h : s * lim((a.nz - .45 * a.t.gNeg) / 1, 0, 1) * (upright || a.th < -.95 ? lim((a.th + 1.1 + .35 * a.w[1]) / .3, 0, 1) : 1);
  return p + (Math.max(p, h * .7) - p) * k;
}
// Full control, wings: with no roll asked for, a fast steep dive levels the wings, so that lifting the nose leads out of it. Returns the aileron to add
export const steady = (a, s) => a.th < -.1 && Math.abs(s) < .1 ? lim(-a.phi * .8, -.6, .6) * lim((pace(a) - .8) / .12, 0, 1) : 0;
// Full control: the stick gets heavy with speed. How far back it can be hauled, 1 all the way, so that the load stays near what the wings carry. Slow, it goes all the way and she stalls
function heavy(a) {
  const t = a.t, V = Math.max(a.speed, 20), n = mostLoad(a), q = .6 * V * V, cl = n * a.m * G0 / (q * t.S); if (cl > 1.15) return 1;
  return lim((-t.cma * ((cl - .25) / 4.1) - t.cmq * t.c / (2 * V) * G0 * (n - 1) / V) / (-t.cmde * .44) + rig(t).e, .08, 1);
}
