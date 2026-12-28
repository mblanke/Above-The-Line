// The second seat: the gun on its ring, the man behind it, and the pilot who flies while you shoot.
// Rules only, no graphics: game.js and seatview.js draw it. Sources and what is guessed: docs/two-seaters.md.
import { G, Pilot, TYPES, clamp, dist, toWorld } from './sim.js';

// Everything in metres from the middle of the aircraft: forward, right, down, as in sim.js. The numbers are those of Models/specs (test/twoseat.test.mjs checks them).
//   guns: where each gun turns, and which half it covers        wings: [front, back, half span, height, dihedral in degrees, half width of the gap in the middle]
//   tail: [front, back, half span, height]     fin: [front, back, top]     hull: half width of the body and its top, near the gun     prop: [where, radius]
// load: how many rounds in a drum or belt and how many of them; rate: seconds between rounds. LEWIS and PARA are ESTIMATES except the 97-round drum
const LEWIS = { name: 'Lewis', rounds: 97, drums: 5, rate: .11, change: 4.5 }, PARA = { name: 'Parabellum', rounds: 200, drums: 3, rate: .086, change: 7 };
export const POSTS = {
  be2c: { ...LEWIS, guns: [{ at: [-.54, 0, -.72], aft: true }], arc: 1.15, wings: [[.86, -.85, 5.62, -1.46, 3.5, .45], [.26, -1.45, 5.62, .44, 3.5, 0]], tail: [-3.79, -5.34, 2.05, -.12], fin: [-3.74, -6.07, 1.05], hull: [.38, .42], prop: [2.11, 1.375], pilot: [-1.14, -.42] },
  fe2b: { ...LEWIS, guns: [{ at: [1.95, 0, -.62] }, { at: [1.03, 0, -1], aft: true }], arc: Math.PI, wings: [[.55, -1.13, 7.28, -1.33, 2, 0], [.55, -1.13, 7.28, .62, 2, 0]], tail: [-5.05, -6.8, 2.5, -.8], fin: [-5.35, -7.25, 1.6], hull: [.4, .3], prop: [-1.45, 1.375], pilot: [.55, -.52] },
  bristol: { ...LEWIS, guns: [{ at: [-1.98, 0, -.92], aft: true }], arc: Math.PI, wings: [[.77, -.91, 5.98, -.83, 3.5, .45], [.34, -1.34, 5.98, .82, 3.5, .4]], tail: [-3.93, -5.28, 1.95, -.24], fin: [-3.73, -5.84, 1.12], hull: [.38, .5], prop: [1.97, 1.475], pilot: [-.73, -.54] },
  strutter: { ...LEWIS, guns: [{ at: [-2.04, 0, -.88], aft: true }], arc: Math.PI, wings: [[.86, -.82, 5.11, -1.2, 2.3, .35], [.25, -1.43, 5.11, .4, 2.3, 0]], tail: [-3.89, -5.19, 2, -.13], fin: [-3.99, -5.77, .95], hull: [.36, .48], prop: [1.86, 1.35], pilot: [-.39, -.53] },
  re8: { ...LEWIS, guns: [{ at: [-1.9, 0, -.96], aft: true }], arc: Math.PI, wings: [[.85, -.83, 6.49, -1.2, 3.5, .45], [.25, -1.43, 4.97, .48, 3.5, 0]], tail: [-4.05, -5.45, 1.9, -.36], fin: [-4.45, -6.22, 1.12], hull: [.36, .5], prop: [2.15, 1.4], pilot: [-.5, -.56] },
  lvg: { ...PARA, guns: [{ at: [-2.61, 0, -.78], aft: true }], arc: Math.PI, wings: [[.56, -1.09, 6.42, -1.18, 2, .5], [.49, -1.06, 5.7, .44, 2, 0]], tail: [-3.79, -5.99, 1.72, -.2], fin: [-4.74, -6.49, 1.14], hull: [.38, .42], prop: [1.54, 1.4], pilot: [-1.19, -.44] },
  dfw: { ...PARA, guns: [{ at: [-2.63, 0, -.8], aft: true }], arc: Math.PI, wings: [[.67, -1.08, 6.63, -1.38, 2, .55], [.49, -1.26, 6.4, .42, 2, 0]], tail: [-3.74, -5.67, 1.8, -.3], fin: [-4.14, -6.09, 1.2], hull: [.38, .45], prop: [1.49, 1.4], pilot: [-1.16, -.46] },
  morane: { ...LEWIS, guns: [{ at: [-1.72, 0, -.74], aft: true }], arc: Math.PI, wings: [[.58, -1.18, 5.58, -1.12, 0, .4]], tail: [-4.37, -5.17, 1.65, -.09], fin: [-4.42, -5.63, .72], hull: [.36, .45], prop: [1.53, 1.325], pilot: [-.57, -.48] },
  fk8: { ...LEWIS, guns: [{ at: [-2.1, 0, -.96], aft: true }], arc: Math.PI, wings: [[.9, -1.08, 6.63, -1.17, 3, .5], [.4, -1.58, 6.63, .55, 3, 0]], tail: [-4.65, -6.3, 2.1, -.18], fin: [-4.5, -7.2, 1.25], hull: [.42, .53], prop: [2.25, 1.475], pilot: [-.6, -.53] },
  dh9: { ...LEWIS, guns: [{ at: [-3.09, 0, -.75], aft: true }], arc: Math.PI, wings: [[.71, -.97, 6.46, -1.156, 3, .45], [.4, -1.28, 6.46, .52, 3, 0]], tail: [-4.94, -6.49, 2.135, -.25], fin: [-4.99, -6.97, 1.55], hull: [.45, .5], prop: [2.27, 1.45], pilot: [-1.64, -.5] },
  // Two Lewis guns on one mounting, fired together: both drums count as one
  breguet: { ...LEWIS, rounds: 194, rate: .055, guns: [{ at: [-2.54, 0, -.98], aft: true }], arc: Math.PI, wings: [[.41, -1.47, 7.18, -1.33, 0, .5], [.81, -.99, 6.83, .67, 1, 0]], tail: [-4.39, -5.94, 2.2, -.2], fin: [-4.19, -6.49, 1.42], hull: [.42, .57], prop: [2.3, 1.4], pilot: [-1.29, -.6] },
  farman: { ...LEWIS, guns: [{ at: [1.34, 0, -.68] }], arc: 1.5, wings: [[.635, -1.325, 8.8, -1.45, 0, 1.3], [.585, -1.155, 5.5, 1, 0, 1.3]], tail: [-5.37, -6.9, 2.1, -.75], fin: [-5.42, -7.3, 1.97], hull: [.4, .35], prop: [-1.55, 1.45], pilot: [.185, -.38] },
  // A gun in the nose and one behind the pilot, each with its man; you go from one to the other. The propellers turn out on the wings, so none stands before a gun
  caudron_r4: { ...LEWIS, guns: [{ at: [-2.96, 0, -.95], aft: true }, { at: [2.14, 0, -.88] }], arc: Math.PI, wings: [[.59, -1.16, 10.55, -1.5, 0, .5], [.49, -1.01, 9.8, .85, 0, 0]], tail: [-6.51, -8.31, 2.2, -.14], fin: [-6.31, -9.24, 1.5], hull: [.4, .5], prop: [1.286, 0], pilot: [-1.46, -.545] },
  aviatik: { ...PARA, guns: [{ at: [-.82, 0, -.68], aft: true }], arc: 1.15, wings: [[.65, -1.22, 6.25, -1.26, 2, .5], [.58, -1.29, 5.7, .44, 2, 0]], tail: [-4.24, -5.87, 1.66, -.22], fin: [-3.94, -6.29, 1.16], hull: [.38, .4], prop: [1.56, 1.4], pilot: [-1.57, -.42] },
  // 1915 and 1916. The Lewis still had the small drum of 47 rounds
  fb5: { ...LEWIS, rounds: 47, drums: 6, guns: [{ at: [1.55, 0, -.62] }], arc: 1.5, wings: [[.55, -1.13, 5.57, -1.37, 1.2, 1.3], [.55, -1.13, 5.57, .46, 1.2, 0]], tail: [-4.15, -5.7, 1.95, -.52], fin: [-4.7, -6.17, 1.28], hull: [.38, .36], prop: [-1.32, 1.275], pilot: [.15, -.38] },
  morane_l: { ...LEWIS, rounds: 47, drums: 5, guns: [{ at: [-1.71, 0, -.72], aft: true }], arc: Math.PI, wings: [[.59, -1.19, 5.6, -1.12, 0, .4]], tail: [-4.11, -4.91, 1.65, -.1], fin: [-4.62, -5.38, .72], hull: [.37, .44], prop: [1.5, 1.3], pilot: [-.51, -.44] },
  morane_bb: { ...LEWIS, rounds: 47, drums: 5, guns: [{ at: [-2.06, 0, -.76], aft: true }], arc: Math.PI, wings: [[.59, -.89, 4.33, -1, 0, .4], [.37, -1.05, 4.33, .38, 1, 0]], tail: [-4.26, -5.06, 1.5, -.09], fin: [-4.77, -5.54, .72], hull: [.35, .45], prop: [1.44, 1.3], pilot: [-.96, -.49] },
  albatros_c1: { ...PARA, guns: [{ at: [-2.61, 0, -.76], aft: true }], arc: Math.PI, wings: [[.59, -1.21, 6.54, -1.22, 2, .5], [.59, -1.21, 5.64, .44, 2, 0]], tail: [-3.66, -5.76, 1.88, -.2], fin: [-4.16, -6.26, 1.16], hull: [.4, .42], prop: [1.47, 1.4], pilot: [-1.16, -.42] },
  roland: { ...PARA, guns: [{ at: [-1.98, 0, -1.34], aft: true }], arc: Math.PI, wings: [[.92, -.5, 5.17, -.98, 1.5, 0], [.02, -1.4, 5.17, .36, 1.5, 0]], tail: [-3.48, -5.05, 1.44, -.3], fin: [-3.68, -5.53, 1.18], hull: [.4, .98], prop: [1.81, 1.375], pilot: [-.58, -1.05] },
  // The coast of 1917. The W.12's fin hangs below the tailplane, so the man behind sees over everything
  brandenburg_w12: { ...PARA, guns: [{ at: [-2.85, 0, -.97], aft: true }], arc: Math.PI, wings: [[.7, -1.1, 5.6, -1.2, 1, .4], [.48, -1.32, 5.25, .5, 1.5, 0]], tail: [-4.94, -6.91, 1.75, -.73], fin: [-5.13, -7.23, .7], hull: [.42, .55], prop: [2.35, 1.4], pilot: [-1.4, -.55] },
  short_184: { ...LEWIS, guns: [{ at: [-2.55, 0, -.68], aft: true }], arc: Math.PI, wings: [[.55, -1.13, 9.68, -1.06, 1.75, 0], [.5, -1.02, 9.68, .62, 1.75, 0]], tail: [-6.45, -8.7, 2.2, -.28], fin: [-6.35, -9.51, 1.3], hull: [.43, .42], prop: [2.8, 1.5], pilot: [-1.1, -.44] },
};
// The pilot's own gun, for the two whose crews here have none: R.E.8, one Vickers outside on the left; D.F.W., one Spandau. Only the player gets it, so that the
// balance of every older mission stays as it was. The number of rounds is an ESTIMATE
export const PILOTS_GUN = {
  re8: { rounds: 400, gun: { n: 1, y: .44, z: -.4, x: 1.2, rate: .11, up: -5 } },
  dfw: { rounds: 500, gun: { n: 1, y: .2, z: -.417, x: 1.3, rate: .11, up: -5 } },
};
export const HIGH = 1.3, LOW = -.85;                                           // how far a gun goes up and down, in radians (ESTIMATE)

// A direction in the aircraft's axes from the gun's own angles. az: 0 is straight back for a gun that faces aft, straight ahead for one in the nose, and grows to the gunner's right.
export const point = (az, el, aft) => { const c = Math.cos(el), s = aft ? -1 : 1; return [s * c * Math.cos(az), s * c * Math.sin(az), -Math.sin(el)]; };
export const angles = (d, aft) => { const s = aft ? -1 : 1, L = Math.hypot(...d) || 1; return [Math.atan2(s * d[1], s * d[0]), Math.asin(clamp(-d[2] / L))]; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// What of his own aircraft stands before the muzzle: 'tail', 'wing', 'propeller', 'body', 'pilot', or nothing
export function blocked(type, at, d) {
  const T = POSTS[type], hit = x => { const t = (x - at[0]) / d[0]; return t > .45 ? [at[1] + d[1] * t, at[2] + d[2] * t] : null; };
  const flat = ([a, b, half, z, up = 0, gap = 0]) => {                          // does the line pass through this wing or tailplane?
    for (const s of [-1, 1]) { const k = -Math.tan(up * Math.PI / 180) * s, den = d[2] - k * d[1]; if (Math.abs(den) < 1e-6) continue; const t = (z + k * at[1] - at[2]) / den; if (t < .25) continue; const x = at[0] + d[0] * t, y = at[1] + d[1] * t; if (y * s >= 0 && x < a + .05 && x > b - .05 && Math.abs(y) < half + .1 && Math.abs(y) > gap) return true; } return false;
  };
  if (flat(T.tail)) return 'tail';
  if (Math.abs(d[1]) > 1e-6) { const t = (0 - at[1]) / d[1]; if (t > .3) { const x = at[0] + d[0] * t, z = at[2] + d[2] * t; if (x < T.fin[0] && x > T.fin[1] && -z < T.fin[2]) return 'tail'; } }
  for (const x of [T.fin[0], (T.fin[0] + T.fin[1]) / 2, T.fin[1]]) { const q = hit(x); if (q && Math.abs(q[0]) < .07 && -q[1] < (x === T.fin[0] ? .45 * T.fin[2] : T.fin[2])) return 'tail'; }
  for (const w of T.wings) if (flat(w)) return 'wing';
  { const q = hit(T.prop[0]); if (q && Math.hypot(...q) < T.prop[1]) return 'propeller'; }
  { const q = hit(T.pilot[0]); if (q && Math.abs(q[0]) < .3 && -q[1] < -T.pilot[1] + .5 && q[1] < .4) return 'pilot'; }
  for (let t = .5; t < 4; t += .25) { const x = at[0] + d[0] * t, y = at[1] + d[1] * t, z = at[2] + d[2] * t; if (x < 1.9 && x > -6 && Math.abs(y) < T.hull[0] * (x < -2 ? Math.max(.1, 1 + (x + 2) * .22) : 1) && z > -T.hull[1] * (x < -2.6 ? .8 : 1) && z < .5 && !(type === 'fe2b' && x < -1.4)) return 'body'; }
  return null;
}

// One gunner, in the player's aircraft. While on is false the battle's own gunner works the gun and this only counts his rounds; when it is true, you do.
export class Gunner {
  constructor(a) {
    const T = POSTS[a.type]; Object.assign(this, { a, T, on: false, trigger: false, az: 0, el: .12, rounds: T.rounds, drums: T.drums, reload: 0, cool: 0, heat: 0, fired: 0, hits: 0, block: null, turn: [0, 0] });
  }
  get gun() { const { guns } = this.T; return guns.length < 2 ? guns[0] : guns[Math.abs(this.az) > 1.75 ? 1 : 0]; }
  get aft() { return !!this.T.guns[0].aft; }
  get spent() { return this.rounds <= 0 && this.drums <= 0; }
  // The way the gun points, in the aircraft's axes
  get way() { return point(this.az, this.el, this.aft); }
  // Swing it. x, y: how fast, -1 to 1, right and up. A man on a ring takes about two seconds to go half way round (ESTIMATE)
  swing(x, y, dt, brisk = 1) {
    const k = Math.min(1, dt * 11), T = this.turn; T[0] += (x * 1.9 * brisk - T[0]) * k; T[1] += (y * 1.25 * brisk - T[1]) * k;
    this.az = wrap(this.az + T[0] * dt / Math.max(.45, Math.cos(this.el))); if (this.T.arc < 3) this.az = clamp(this.az, -this.T.arc, this.T.arc); this.el = clamp(this.el + T[1] * dt, LOW, HIGH);
  }
  // Take hold of the gun where the other man left it, pointing at whatever he was watching
  take(on) { const a = this.a; this.on = on; this.trigger = false; this.turn = [0, 0]; if (on && a.aim) { [this.az, this.el] = angles(a.aim, this.aft); this.el = clamp(this.el, LOW, HIGH); } if (!on) { a.aim = null; a.mark = null; a.gt = .4; } }
  // Where to point to hit this one, as angles, and how far off the gun is now
  lead(f) {
    const a = this.a, m = toWorld(a.q, this.gun.at).map((k, i) => k + a.pos[i]), R = dist(m, f.pos), t = R / 745 * (1 + .3 * R / 745), w = f.pos.map((k, i) => k + (f.v[i] - a.v[i]) * t - m[i] - (i === 2 ? G / 2 * t * t : 0)), d = a.local(w.map((k, i) => k + a.pos[i])), L = Math.hypot(...d), [az, el] = angles(d, this.aft), g = this.way;
    return { az, el, R, off: Math.acos(clamp((d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / L)) };
  }
  // Help for the hands: near the right place the gun settles towards it, as long as you are not pulling it away. It never fires for you
  steady(f, x, y, dt) {
    if (!f || f.out) { this.last = null; return; } const q = this.lead(f); if (q.R > 420 || q.off > .2) { this.last = null; return; }
    const near = (1 - q.off / .2) * Math.min(1, (420 - q.R) / 120), da = wrap(q.az - this.az), de = q.el - this.el, was = this.last; this.last = [q.az, q.el, f];
    if (was?.[2] === f) { const follow = .8 * near; this.az = wrap(this.az + wrap(q.az - was[0]) * follow * (x * da < 0 ? .4 : 1)); this.el = clamp(this.el + (q.el - was[1]) * follow * (y * de < 0 ? .4 : 1), LOW, HIGH); }
    const k = Math.min(1, dt * 2.1 * near); if (x * da >= 0) this.az = wrap(this.az + da * k); if (y * de >= 0) this.el = clamp(this.el + de * k, LOW, HIGH);
  }
  // One step. Returns true when the battle's own gunner must keep his hands off
  step(b, dt) {
    const a = this.a, T = this.T; this.cool -= dt; this.heat = Math.max(0, this.heat - dt * .25);
    if (this.reload > 0) { this.reload -= dt; if (this.reload <= 0) { this.reload = 0; this.drums--; this.rounds = T.rounds; b.events.push({ kind: 'drum on', a }); } } else if (this.rounds <= 0 && this.drums > 0) this.reload = T.change;
    if (!this.on) return this.reload > 0 || this.spent;
    a.aim = this.way; a.mark = null; const g = this.gun; this.block = blocked(a.type, g.at, a.aim); if (!this.trigger || this.block || this.reload || this.cool > 0 || this.rounds <= 0) return true;
    this.cool = T.rate; this.rounds--; this.fired++; this.heat = Math.min(1, this.heat + .07); const m = toWorld(a.q, g.at).map((k, i) => k + a.pos[i]), j = () => (b.rand() - .5) * 2 * (.006 + .008 * this.heat), d = [a.aim[0] + j(), a.aim[1] + j(), a.aim[2] + j()], w = toWorld(a.q, d);
    b.guns.shoot(m.map((k, i) => k + w[i] * .6), w.map((k, i) => k * 745 + a.v[i]), a, this.rounds % 3 === 0); a.flash = .03; b.events.push({ kind: 'shot', by: a, swung: true }); return true;
  }
  // The battle's own gunner has fired one
  spend() { if (this.rounds > 0) { this.rounds--; this.fired++; } }
}

// Puts a crew in the player's two-seater. Called for every aircraft the player gets
export function crew(a) {
  if (!POSTS[a.type]) return; a.crew = new Gunner(a); const g = PILOTS_GUN[a.type]; if (g) { a.t = { ...a.t, ...g }; a.rounds = g.rounds; }
}

// The other man flies while you are at the gun. Tell him to turn, climb or dive; otherwise he follows the course, and swings her when somebody sits behind
export class Relief {
  constructor(a) { this.a = a; const g = a.gLimit; this.p = new Pilot(a, .6); a.gLimit = g; this.held = null; this.t = 0; }
  begin() { const a = this.a; this.psi = a.psi; this.alt = a.alt; this.held = null; this.t = 0; }
  // x, y: what you tell him, right and up, -1 to 1. course: where the work is, [north, east, height], or nothing
  step(b, dt, x, y, course, floor) {
    const a = this.a, s = a.stick; if (a.dead || a.crashed) return; this.t += dt; if (b.avoid?.(a, floor)) return;
    if (x) { this.psi = a.psi + x * 1.1; this.held = 6; } if (y) { this.alt = clamp(a.alt + y * 90, floor + 120, 5200); this.held = 6; } if (this.held > 0) this.held -= dt; else if (course) { this.psi = Math.atan2(course[1] - a.pos[1], course[0] - a.pos[0]); this.alt = course[2] ?? this.alt; }
    this.alt = Math.max(this.alt, floor + 120); const chased = !(this.held > 0) && b.trouble?.get(a), sway = chased && !this.calm ? .45 * Math.sin(this.t * 1.05) : 0, psi = this.psi + sway, far = 900;
    this.p.go([a.pos[0] + Math.cos(psi) * far, a.pos[1] + Math.sin(psi) * far, -(a.alt + clamp((this.alt - a.alt) * (y ? 3 : 1.4), -260, 160))], dt, floor); if (x) s.roll = clamp((x * .85 - a.phi) * 1.8); if (a.speed * 3.6 < a.t.vne * .75) a.throttle = this.easy && !chased ? clamp(.7 + (36 - a.speed) * .08, .3, 1) : 1;
  }
}
export const seats = type => !!POSTS[type];
