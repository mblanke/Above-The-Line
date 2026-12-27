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
