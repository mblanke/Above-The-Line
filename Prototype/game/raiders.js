// The giants that came at night: airships and heavy bombers, their gunners, the searchlights that look for them, and the bombs they drop.
// Rules only, no graphics: giants.js draws them, raids.js holds the missions. Sources and what is guessed: docs/raids.md.
import { Battle, ground } from './battle.js';
import { TYPES, G, air, clamp, dist, euler, toBody, toWorld } from './sim.js';

const mix = (a, b, t) => a + (b - a) * t, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ---------- aircraft ----------
// Weight, area, speed and power are published (docs/raids.md); handling and breaking loads are ESTIMATES.
// Two or four propellers are worked out as one with the same pull. boxes: where bullets count, in metres forward, right and down of the middle
Object.assign(TYPES, {
  // Flown alone, with one Lewis gun fixed to fire steeply upwards. The angle and the size of the drums are ESTIMATES
  be2c_night: { ...TYPES.be2c, hpPerRpm: TYPES.be2c.hpPerRpm * 1.1, name: 'B.E.2c night fighter', big: 1.1, m: 850, gunner: undefined, rounds: 97, drums: 2, gun: { n: 1, y: 0, z: -1.05, x: .5, rate: .11, up: 0, elev: .87 } },
  // clda, the ailerons, is an ESTIMATE large enough to roll out of a turn: with less the long wings hold them in it
  gotha: {
    name: 'Gotha G.V', S: 89.5, b: 23.7, c: 2.3, m: 3975, I: [43000, 22000, 62000], big: 2.6,
    cd0: .068, ki: .45, cma: -.5, cmq: -14, cmde: -.9, cnb: .06, clda: .15, clp: -.45, D: 3.15, rotor: 40, spins: false, hpPerRpm: .371, idle: .25,
    gUlt: 4.5, gNeg: -1.8, vne: 210, rounds: 0, qMax: .28, pMax: .3, cruise: 125 / 3.6,
    boxes: [['bow', 2.9, 4.4, 0, .5, -.6, .6], ['crew', 1.3, 2.4, 0, .5, -.7, .7], ['tank', -1.1, 1.2, 0, .55, -.3, .9], ['stern', -3, -1.8, 0, .5, -.7, .7], ['tail', -8, -3, 0, .4, -.4, .8], ['tail', -7.8, -5.4, 0, 2.1, -.5, 0], ['engine0', -2, 1.2, -2.6, -1.65, -.5, .55], ['engine1', -2, 1.2, 1.65, 2.6, -.5, .55], ['wing', -1.7, .9, 0, 11.5, -1.6, -1.15], ['wing', -1.7, .8, 0, 10.8, .6, 1.05]],
    posts: [{ zone: 'bow', at: [3.5, 0, -.75], see: l => l[0] > -.1 * l[3] && l[2] < .5 * l[3] }, { zone: 'stern', at: [-2.4, 0, -.75], see: l => l[0] < .25 * l[3] && l[2] < .35 * l[3] }, { zone: 'stern', at: [-2.6, 0, .9], low: true, see: l => l[0] < -.35 * l[3] && l[2] > .1 * l[3] && Math.abs(l[1]) < .5 * l[3] }],
  },
  staaken: {
    name: 'Zeppelin-Staaken giant', S: 332, b: 42.2, c: 4.4, m: 11848, I: [470000, 210000, 650000], big: 4.6,
    cd0: .036, ki: .45, cma: -.5, cmq: -14, cmde: -.9, cnb: .06, clda: .2, clp: -.45, D: 4.95, rotor: 200, spins: false, hpPerRpm: 1.225, idle: .25,
    gUlt: 3.8, gNeg: -1.6, vne: 190, rounds: 0, qMax: .16, pMax: .18, cruise: 112 / 3.6,
    boxes: [['bow', 5.8, 7.6, 0, .9, -.5, 1.8], ['crew', 3, 5.6, 0, 1, -.9, 1.9], ['tank', -1.6, 2.8, 0, 1, -.5, 2], ['stern', -4.6, -2.8, 0, 1, -.8, 2], ['tail', -13, -4.6, 0, .7, -.4, 1.2], ['tail', -13, -10.5, 0, 4.4, -2.4, 0], ['engine0', .1, 2.6, -5.4, -3.8, -.7, .8], ['engine1', .1, 2.6, 3.8, 5.4, -.7, .8], ['engine2', -3.4, .1, -5.4, -3.8, -.7, .8], ['engine3', -3.4, .1, 3.8, 5.4, -.7, .8], ['wing', -3, 1.6, 0, 20.5, -2.6, -2], ['wing', -3, 1.6, 0, 20.5, 1.5, 2.05]],
    posts: [{ zone: 'bow', at: [6.6, 0, -.6], see: l => l[0] > -.1 * l[3] && l[2] < .5 * l[3] }, { zone: 'stern', at: [-3.8, .4, -1], see: l => l[0] < .3 * l[3] && l[2] < .35 * l[3] }, { zone: 'stern', at: [-3.8, -.4, -1], see: l => l[0] < .3 * l[3] && l[2] < .2 * l[3] }, { zone: 'stern', at: [-4, 0, 2.1], low: true, see: l => l[0] < .1 * l[3] && l[2] > .1 * l[3] }],
  },
});
const EIGHT = { gotha: 'the Gotha', staaken: 'the giant' }; export const called = a => EIGHT[a.type] || a.t?.name || a.name;

// What a bullet does to a big aeroplane. u, w: where it was and is, in the aircraft's own axes. Returns the part it hit
// A bullet goes through cloth and may reach something solid behind it
function struck(u, w, by, rand) {
  const a = this, T = a.t; let part = null, cloth = null; const L = Math.hypot(w[0] - u[0], w[1] - u[1], w[2] - u[2]), n = Math.max(6, Math.ceil(L / .4));
  for (let k = 0; k <= n && !part; k++) { const f = k / n, x = u[0] + (w[0] - u[0]) * f, y = u[1] + (w[1] - u[1]) * f, z = u[2] + (w[2] - u[2]) * f; for (const [zone, x0, x1, y0, y1, z0, z1] of T.boxes) { const s = zone.startsWith('engine') ? y : Math.abs(y); if (x > x0 && x < x1 && s > y0 && s < y1 && z > z0 && z < z1 ) { if (zone === 'wing' || zone === 'tail') cloth ||= zone; else { part = zone; break; } } } }
  part ||= cloth && rand() < .5 ? cloth : null; if (!part) return null; const h = a.hp, was = a.out, r = rand(); a.alarm = 14;
  if (part === 'wing') { h.spar = Math.max(.05, h.spar - (T.posts.length > 3 ? .017 : .013)); if (h.spar < .06 && !was && rand() < .12) a.snap(rand() < .5 ? -1 : 1, 'Wing shot through'); } else if (part === 'tail') h.controls = Math.max(.15, h.controls - .02);
  else if (part.startsWith('engine')) { const i = +part[6]; a.motors[i] = Math.max(0, a.motors[i] - .07 - r * .08); h.engine = a.motors.reduce((s, v) => s + v, 0) / a.motors.length; if (!a.fire && r < .03 + (1 - a.motors[i]) * .05) { a.fire = .01; a.cause ||= 'An engine set alight'; } }
  else if (part === 'tank') { h.fuel = Math.max(0, h.fuel - .035); if (!a.fire && r < .03 + (1 - h.fuel) * .08) { a.fire = .01; a.cause ||= 'Petrol tanks set alight'; } }
  else if (part === 'crew') { if (r < .4) { h.pilot -= T.posts.length > 3 ? .16 : .26; if (h.pilot <= 0) a.kill('Pilot shot'); } }
  else { const p = a.posts.find(p => p.zone === part && !p.gone); if (p && r < .3) p.gone = true; }
  a.lastHit = by; if (!was && a.out) { by.kills++; a.downedBy = by; } return part;
}

// ---------- airships ----------
// hull: distance from the nose and radius, in metres, from the drawings in Models/specs. cars: [from, to, right, down, half width, half height, engines in it].
// posts: gun positions, forward, right and down of the middle of the hull. top: how high she goes when chased (ESTIMATE, set within reach of a B.E.2c: the real ones often simply climbed away)
const low = l => l[2] > -.05 * l[3], high = l => l[2] < .12 * l[3], astern = l => l[0] < -.1 * l[3];
export const SHIPS = {
  sl11: {
    name: 'SL 11', maker: 'Schütte-Lanz', L: 174, R: 10.05, kmh: 92, pace: [.9, 1], top: 3560, engines: 4, bags: 16,
    hull: [[0, .4], [.7, 1.5], [2.1, 2.9], [5.2, 5], [12.2, 7.4], [20.9, 9], [34.8, 9.9], [52.2, 10.05], [73.1, 10], [95.7, 9.55], [116.6, 8.54], [135.7, 6.93], [153.1, 4.72], [165.3, 2.6], [171.4, 1.1], [174, .2]],
    cars: [[28, 40, 0, 12.3, 1.3, 1.4, 0], [50, 58, 0, 12.3, 1.2, 1.2, 1], [82, 90, 5.8, 10.3, 1.1, 1.2, 1], [82, 90, -5.8, 10.3, 1.1, 1.2, 1], [110, 119, 0, 11.4, 1.2, 1.2, 1]],
    posts: [{ at: [67, .5, -10], see: high }, { at: [67, -.5, -10], see: high }, { at: [57, 1.2, 11.7], see: low }, { at: [57, -1.2, 11.7], see: low }, { at: [-27, 1.1, 11], see: low }, { at: [-27, -1.1, 11], see: low }],
  },
  l31: {
    name: 'L 31', maker: 'Zeppelin', L: 196.5, R: 11.95, kmh: 100, pace: [.82, .93], top: 3980, engines: 6, bags: 19,
    hull: [[0, .48], [.8, 1.67], [2.4, 3.2], [5.9, 5.5], [11.8, 7.9], [19.6, 9.9], [29.5, 11.2], [41.3, 11.95], [88.4, 11.95], [121.8, 11.83], [141.5, 11.1], [159.2, 9.56], [174.9, 7.17], [186.7, 4.54], [193.5, 2], [196.5, .24]],
    cars: [[29, 43, 0, 14.1, 1.4, 1.5, 1], [92, 100, 7.2, 11.9, 1.1, 1.2, 1], [92, 100, -7.2, 11.9, 1.1, 1.2, 1], [133, 147, 0, 13.7, 1.4, 1.5, 3]],
    posts: [{ at: [76, .6, -11.2], see: high }, { at: [76, -.6, -11.2], see: high }, { at: [74, 0, -11.3], see: high }, { at: [67, 1.3, 13.5], see: low }, { at: [67, -1.3, 13.5], see: low }, { at: [2, 8.2, 11.9], see: l => low(l) && l[1] > 0 }, { at: [2, -8.2, 11.9], see: l => low(l) && l[1] < 0 }, { at: [-42, 1.3, 13], see: low }, { at: [-42, -1.3, 13], see: low }, { at: [-97, 0, 0], see: astern }],
  },
};
export const girth = (t, x) => { const H = t.hull; if (x <= 0 || x >= t.L) return 0; let i = 1; while (H[i][0] < x) i++; const [a, p] = H[i - 1], [b, q] = H[i]; return mix(p, q, (x - a) / (b - a)); };

export class Airship {
  constructor(type, at, heading, route = []) {
    const t = SHIPS[type]; Object.assign(this, { type, t, name: t.name, L: t.L, R: t.R, side: 'C', airship: true, balloon: true, pos: [at[0], at[1], -at[2]], psi: heading, th: 0, phi: 0, speed: t.kmh / 3.6, want: at[2], route: route.map(p => [...p]), burning: 0, seat: 0, reach: 0, hits: 0, alarm: 0, lit: 0, out: false, crashed: false, load: 0, turning: 0 });
    this.bags = Array.from({ length: t.bags }, () => ({ holes: 0, mix: 0 })); this.cars = t.cars.map(c => ({ power: 1, engines: c[6] })); this.posts = t.posts.map(p => ({ ...p, wait: 1, n: 0, side: 'C', type: 'zeppelin', pilot: '', hitsMade: 0, kills: 0, t: {} })); this.home = [at[0], at[1]]; this.v = [0, 0, 0]; this.point();
  }
  get alt() { return -this.pos[2]; }
  get lift() { return 1 - this.bags.reduce((s, b) => s + Math.min(1, b.holes / 260), 0) / this.bags.length; }
  get power() { return this.cars.reduce((s, c) => s + c.power * c.engines, 0) / this.t.engines; }
  point() { this.q = euler(this.phi, this.th, this.psi); }
  local(p) { return toBody(this.q, [p[0] - this.pos[0], p[1] - this.pos[1], p[2] - this.pos[2]]); }
  // A place on the ship, given forward, right and down of her middle, in the world
  at(p) { return toWorld(this.q, p).map((k, i) => k + this.pos[i]); }
  // Metres from a point to the skin; less than nothing means inside
  gap(p) { const l = this.local(p), x = clamp(this.L / 2 - l[0], 0, this.L), over = Math.max(0, Math.abs(l[0]) - this.L / 2); return Math.hypot(Math.max(0, Math.hypot(l[1], l[2]) - girth(this.t, x)), over) || Math.hypot(l[1], l[2]) - girth(this.t, x); }
  // Hydrogen burns only where it has met the air. A few holes along the whole ship do nothing; a drum into one place lets out enough to catch.
  // That is what Leefe Robinson found with his third drum. How many hits it takes is an ESTIMATE
  hit(p, rand) {
    if (this.crashed) return false; const l = this.local(p), x = this.L / 2 - l[0]; if (x < 0 || x > this.L) return false;
    for (let i = 0; i < this.cars.length; i++) { const c = this.t.cars[i]; if (x > c[0] && x < c[1] && Math.abs(l[1] - c[2]) < c[4] && Math.abs(l[2] - c[3]) < c[5]) { this.alarm = 60; this.hits++; if (c[6]) this.cars[i].power = Math.max(0, this.cars[i].power - .035); const post = this.posts.find(q => !q.gone && Math.hypot(q.at[0] - l[0], q.at[1] - l[1]) < 5); if (post && rand() < .12) post.gone = true; return true; } }
    if (Math.hypot(l[1], l[2]) > girth(this.t, x)) return false; this.alarm = 60; this.hits++; if (this.burning) return true;
    const n = this.bags.length, i = Math.min(n - 1, x / this.L * n | 0), b = this.bags[i]; b.holes++; b.mix = Math.min(1.4, b.mix + .046); for (const k of [i - 1, i + 1]) if (this.bags[k]) this.bags[k].mix += .012;
    const ripe = clamp((b.mix - .5) / .5, 0, 1); if (rand() < .0004 + .085 * ripe * ripe) this.light(this.L / 2 - x); const gun = this.posts.find(q => !q.gone && dist(q.at, l) < 3); if (gun && rand() < .3) gun.gone = true; return true;
  }
  light(x) { if (this.burning) return; this.burning = .01; this.seat = clamp(x, -this.L * .46, this.L * .46); this.out = true; }
  // How far the fire has run from where it began
  spread(t = this.burning) { return t ? 2 + 2 * t + .2 * t * t : 0; }
  step(dt) {
    if (this.crashed) { this.burning += dt; return; } const t = this.t; this.alarm = Math.max(0, this.alarm - dt); for (const b of this.bags) b.mix = Math.max(0, b.mix - dt * (.009 + .011 * b.mix));
    let climb = 0, V = t.kmh / 3.6 * t.pace[this.alarm ? 1 : 0] * Math.cbrt(Math.max(.02, this.power));       // she cruises until somebody shoots at her (pace: ESTIMATES)
    if (this.burning) {
      this.burning += dt; const g = this.spread(), ago = this.spread(Math.max(0, this.burning - 3)), fore = clamp(this.seat + ago, -this.L / 2, this.L / 2), aft = clamp(this.seat - ago, -this.L / 2, this.L / 2), gone = this.reach = (fore - aft) / this.L; if (g < 0) return;
      // the end that has lost its gas goes down first, and she falls by the tail or by the nose
      const heavy = -clamp((fore + aft) / 2 / (this.L * .3), -1, 1) * gone * (1.35 - gone * .5); this.th += (heavy * 1.15 - this.th) * Math.min(1, dt * .16); this.turning += (gone * .05 - this.turning) * dt * .4; this.psi += this.turning * dt; this.phi += Math.sin(this.burning * .3) * .012 * dt; V *= Math.max(.12, 1 - gone * 1.2); this.fall = (this.fall || 0) + (gone * 34 - (this.fall || 0)) * Math.min(1, dt * .28); climb = -this.fall; this.speed += (V - this.speed) * Math.min(1, dt * .3);
    } else {
      const lost = clamp((.93 - this.lift) / .25, 0, 1), up = this.alarm ? 4.6 : 2; const ceiling = Math.min(t.top, this.alarm ? t.top : this.want); climb = clamp((ceiling - this.alt) * .05, -2, up) * (1 - lost) - lost * 7; this.speed += (V - this.speed) * Math.min(1, dt * .08);
      const p = this.route[0]; let to = this.psi; if (p) { to = Math.atan2(p[1] - this.pos[1], p[0] - this.pos[0]); if (Math.hypot(p[0] - this.pos[0], p[1] - this.pos[1]) < 220) { this.route.shift(); if (p[2] === 'bombs') this.load = this.stick || 0; } }
      const swing = this.alarm && !p?.[2] ? .35 * Math.sin((this.weave = (this.weave || 0) + dt) * .12) : 0, w = clamp(turnTo(this.psi, to + swing) * .25, -.022, .022); this.turning += (w - this.turning) * Math.min(1, dt * .25); this.psi += this.turning * dt; this.th += (clamp(climb / Math.max(8, this.speed) * .7, -.16, .16) - this.th) * Math.min(1, dt * .25); this.phi += (-this.turning * 1.5 - this.phi) * Math.min(1, dt * .3);
    }
    this.v = [Math.cos(this.psi) * this.speed, Math.sin(this.psi) * this.speed, -climb]; for (let i = 0; i < 3; i++) this.pos[i] += (this.v[i] + (air.wind[i] || 0)) * dt; this.point();
    const tip = Math.sin(Math.abs(this.th)) * this.L / 2 * .9, end = this.at([this.th > 0 ? -this.L * .45 : this.L * .45, 0, 0]), floor = Math.max(ground(this.pos[0], this.pos[1]) + tip, ground(end[0], end[1])) + this.R * (this.burning ? .5 : 1);
    if (this.alt < floor) { if (!this.burning) { this.light(0); this.pos[2] = -floor; return; } this.crashed = true; this.v = [0, 0, 0]; this.speed = 0; }
  }
}

// ---------- searchlights ----------
const WIDE = .021;                                                             // half the width of a beam, about 1.2 degrees (ESTIMATE)
export class Lamp {
  constructor(n, e, seed = 0) { this.at = [n, e, ground(n, e) + 3]; this.az = seed * 2.4; this.el = 1; this.seed = seed; this.held = null; this.t = seed; this.on = 1; this.far = 9000; }
  get dir() { return [Math.cos(this.az) * Math.cos(this.el), Math.sin(this.az) * Math.cos(this.el), -Math.sin(this.el)]; }
  off(p) { const d = [p[0] - this.at[0], p[1] - this.at[1], p[2] + this.at[2]], R = Math.hypot(...d), u = this.dir; return { R, miss: Math.acos(clamp((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / R)) }; }
  step(dt, prey, rand) {
    this.t += dt; if (this.held && (this.held.gone || this.held.crashed)) this.held = null; const near = prey.map(p => [p, Math.hypot(p.pos[0] - this.at[0], p.pos[1] - this.at[1], p.pos[2] + this.at[2])]).filter(q => q[1] < 7000).sort((a, b) => b[0].lit - a[0].lit || a[1] - b[1])[0]; let az = this.seed * 2.4 + Math.sin(this.t * .11 + this.seed) * 1.4, el = .95 + .35 * Math.sin(this.t * .17 + this.seed * 3), rate = .1; this.far = 9000;
    const p = this.held || near?.[0]; if (p) {
      const s = p.L ? this.t * .05 + this.seed : 0, q = p.L ? p.at([Math.sin(s) * p.L * .22, 0, 0]) : p.pos, d = [q[0] - this.at[0], q[1] - this.at[1], -q[2] - this.at[2]], R = Math.hypot(...d); az = Math.atan2(d[1], d[0]); el = Math.atan2(d[2], Math.hypot(d[0], d[1]));
      // the crews hear roughly where she is and sweep round it; when one beam has her the rest swing in
      if (!this.held) { const w = (p.L ? .12 : .16) * (p.lit > .3 ? .35 : 1); az += w * Math.sin(this.t * .5 + this.seed * 5) / Math.max(.3, Math.cos(el)); el += w * .7 * Math.sin(this.t * .37 + this.seed * 9); rate = .16; if (this.off(q).miss < WIDE + (p.L || p.t.b) * .3 / R && rand() < dt * (p.L ? 1.6 : .9)) { this.held = p; this.grip = p.L ? 25 + rand() * 40 : 7 + rand() * 12; } } else { rate = .5; this.far = R; if ((this.grip -= dt * (p.alarm && !p.L ? 1.6 : 1)) < 0) { this.held = null; this.t += 3; } }
    }
    const k = Math.min(1, dt * 2.2), go = clamp(turnTo(this.az, az), -rate, rate), up = clamp(el - this.el, -rate, rate); this.az += go * k * 2; this.el = clamp(this.el + up * k * 2, .12, 1.5);
  }
  // How strongly this beam falls on something of this size: 0 to 1
  shine(p, size) { const { R, miss } = this.off(p); return R > 8000 ? 0 : clamp((WIDE + size / R - miss) / (WIDE * .5), 0, 1); }
}

// ---------- the battle ----------
export class NightBattle extends Battle {
  constructor(rand) { super(rand); this.ships = []; this.lamps = []; this.bombs = []; this.batteries = []; this.fell = 0; this.shellT = 1; const step = this.guns.step.bind(this.guns); this.guns.step = (dt, planes, hit, bags) => step(dt, planes, hit, [...bags, ...this.ships]); }
  ship(type, at, heading, route) { const s = new Airship(type, at, heading, route); this.ships.push(s); return s; }
  raider(o) { const a = this.add({ job: 'raid', side: 'C', sees: 0, ...o }); a.raider = true; a.lit = 0; a.alarm = 0; a.motors = Array(a.type === 'staaken' ? 4 : 2).fill(1); a.posts = a.t.posts.map(p => ({ ...p, wait: 1 + this.rand() * 2, n: 0 })); a.struck = struck; a.drops = o.drops || 0; a.brain.route = (o.route || []).map(p => [...p]); return a; }
  lights(n, e, count, wide) { for (let i = 0; i < count; i++) { const a = i / count * 6.283 + .4, r = wide * (.55 + .45 * ((i * 7) % 5) / 4); this.lamps.push(new Lamp(n + Math.cos(a) * r, e + Math.sin(a) * r, i + 1)); } }
  // Can he be seen from here in the dark? Lit up from far off; otherwise only close to, by his shape against the sky and his exhaust flames. Distances are ESTIMATES
  sees(a, p) { const R = dist(a.pos, p.pos) - (p.L || 0) * .4, dark = this.weather?.now.sees ?? 330; return R < dark * (p.L ? 5 : p.raider ? 2 : 1) || p.lit > .25 && R < 6000 || (p.flash > 0 || p.shots > 0 || p.fire > 0 || p.burning > 0) && R < 1800; }
  think(b, dt) {
    const a = b.ac; if (!a.raider) { if (a.dead || a.crashed) return; if (a.job === 'fight') return this.hunt(b, dt); return super.think(b, dt); } if (a.dead || a.crashed) return;
    const p = b.route[0], fl = ground(a.pos[0], a.pos[1]); a.alarm = Math.max(0, a.alarm - dt); if (!p) return b.go([a.pos[0], a.pos[1] + 5000, a.pos[2]], dt, fl); const off = Math.hypot(p[0] - a.pos[0], p[1] - a.pos[1]), past = off < 1600 && Math.cos(a.psi) * (p[0] - a.pos[0]) + Math.sin(a.psi) * (p[1] - a.pos[1]) < 0;       // these machines turn too wide to come back for a point they have passed
    if (off < 260 || past) { b.route.shift(); if (p[3] === 'bombs') a.load = a.drops; return; }
    // under fire he throws the big machine about as much as it will stand, unless he is on his bombing run
    const w = a.alarm && p[3] !== 'bombs' ? 450 * Math.sin((a.weave = (a.weave || 0) + dt) * .55) : 0, d = Math.hypot(p[0] - a.pos[0], p[1] - a.pos[1]) || 1, ahead = Math.min(d, 1500), to = [p[0] - a.pos[0] - (p[1] - a.pos[1]) / d * w * d / ahead, p[1] - a.pos[1] + (p[0] - a.pos[0]) / d * w * d / ahead], psi = a.psi + clamp(turnTo(a.psi, Math.atan2(to[1], to[0])) * .4, -.16, .16);       // she rolls so slowly that a steep turn swings from side to side
    b.go([a.pos[0] + Math.cos(psi) * ahead, a.pos[1] + Math.sin(psi) * ahead, -p[2] - clamp(p[2] - a.alt, -300, 300)], dt, fl); a.throttle = clamp(.62 + (a.t.cruise * (a.alarm ? 1.1 : 1) + clamp((p[2] - a.alt) * .06, 0, 6) - a.speed) * .09, .2, 1);
  }
  // Another night fighter on your side: goes for what he can see, and keeps clear of you
  hunt(b, dt) { const a = b.ac, fl = ground(a.pos[0], a.pos[1]); const f = this.planes.filter(p => p.side !== a.side && !p.out && this.sees(a, p)).sort((x, y) => dist(x.pos, a.pos) - dist(y.pos, a.pos))[0]; if (this.avoid(a, fl)) return; const me = this.player, busy = f && me && !me.out && dist(me.pos, f.pos) < 320; if (f && !busy && !f.out) return b.think(f, dt, fl); const to = b.lead && !b.lead.out ? b.lead : null; if (to) { const w = toWorld([Math.cos(to.psi / 2), 0, 0, Math.sin(to.psi / 2)], b.slot); return b.go(to.pos.map((k, i) => k + w[i] + to.v[i] * 1.2), dt, fl, to.speed); } b.go([a.pos[0] + 2000 * Math.cos(a.psi + .3), a.pos[1] + 2000 * Math.sin(a.psi + .3), a.pos[2]], dt, fl); }
  // One gun position, on an airship or a bomber. It fires only at what its gunner can see
  man(a, p, dt, spread) {
    if (p.gone || a.out || (p.wait -= dt) > 0) return; let f = null, low = 520; for (const q of this.planes) { if (q.side === a.side || q.out) continue; const R = dist(q.pos, a.pos); if (R > 700) continue; const l = a.local(q.pos).map((k, i) => k - p.at[i]), d = Math.hypot(...l); l.push(d); if (d < low && p.see(l) && (d < 210 || this.sees(a, q))) { low = d; f = q; } }
    p.mark = f; if (!f) { p.wait = .5; if (a.raider) a.aim = null; return; } p.n++; p.wait = p.n % 11 ? .11 : 1.3 + this.rand() * 1.8; const m = toWorld(a.q, p.at).map((k, i) => k + a.pos[i]), t = low / 700, aim = f.pos.map((k, i) => k + (f.v[i] - a.v[i]) * t - m[i] - (i === 2 ? 4.9 * t * t : 0)), L = Math.hypot(...aim), j = () => (this.rand() - .5) * 2 * spread * 745; if (a.raider && !p.low) a.aim = toBody(a.q, aim.map(k => k / L));
    const by = a.raider ? a : p; by.pos = a.raider ? a.pos : m; this.guns.shoot(m.map((k, i) => k + aim[i] / L * 1.5), aim.map((k, i) => k / L * 745 + a.v[i] + j()), by, p.n % 3 === 0); a.shots = .4; this.events.push({ kind: 'nightgun', at: m, to: aim.map(k => k / L) });
  }
  gunner(a, dt) { if (!a.raider) return super.gunner(a, dt); a.shots = Math.max(0, (a.shots || 0) - dt); for (const p of a.posts) this.man(a, p, dt, .1); }
  flak() {}                                                                      // the day's batteries sleep; the night's are below
  // Shells climb to where the lights have her. The crews stop when one of their own is close, as they were told to by signal rocket
  shells(dt) {
    if ((this.shellT -= dt) > 0) return; this.shellT = .35 + this.rand() * 1.1; const t = [...this.ships, ...this.planes.filter(p => p.raider)].filter(p => !p.out && !p.crashed && p.lit > .3); if (!t.length || !this.batteries.length) return; const p = t[this.rand() * t.length | 0]; if (this.planes.some(q => q.side !== p.side && !q.out && dist(q.pos, p.pos) < 800 + (p.L || 0))) return;
    const g = this.batteries[this.rand() * this.batteries.length | 0], w = p.L ? 190 : 150, at = p.pos.map((k, i) => k + p.v[i] * .4 + (this.rand() - .5) * 2 * w + (i === 2 ? 90 : 0)); this.events.push({ kind: 'nightgun', at: [g[0], g[1], -ground(...g) - 3], to: [0, 0, -1], big: true }); const near = this.player ? dist(at, this.player.pos) : 1e4; if (p.gap && p.gap(at) < 22) return; this.events.push({ kind: 'archie', at, side: p.side, near });
  }
  drop(a, dt) {
    if (!(a.load > 0) || a.out || (a.dropT = (a.dropT || 0) - dt) > 0) return; a.dropT = a.L ? .55 : .3; a.load--; const p = a.L ? a.at([this.rand() * 60 - 20, 0, a.R + 1]) : [...a.pos]; this.bombs.push({ p, v: [...a.v], big: a.L || a.type === 'staaken' ? 1.5 : 1 }); this.events.push({ kind: 'bombs away', a: a.L ? undefined : a });
  }
  step(dt) {
    super.step(dt); const prey = [...this.ships.filter(s => !s.burning), ...this.planes.filter(p => p.raider && !p.crashed && !p.dead)], me = this.player;
    for (const l of this.lamps) l.step(dt, prey, this.rand);
    for (const p of [...this.ships, ...this.planes]) { let k = 0; for (const l of this.lamps) k += l.shine(p.pos, p.L ? p.L * .4 : p.t.b * .3); k = Math.min(1, k); p.lit = (p.lit || 0) + (k - (p.lit || 0)) * Math.min(1, dt * 5); }
    for (const s of this.ships) {
      const burnt = s.burning; s.shots = Math.max(0, (s.shots || 0) - dt); s.step(dt); if (s.burning && !burnt || s.burning && !s.told) { s.told = true; s.by ||= me; this.events.push({ kind: 'alight', at: s.at([s.seat, 0, 0]) }); } if (s.crashed && !s.fallen) { s.fallen = true; this.events.push({ kind: 'ship down', at: [...s.pos] }); } this.drop(s, dt); if (!s.burning) for (const p of s.posts) this.man(s, p, dt, .19);
      for (const a of this.planes) { if (a.crashed || a.broken) continue; const gap = s.gap(a.pos); if (gap < 1.5 && !s.crashed) { a.snap(1, s.burning ? 'Flew into the burning airship' : 'Flew into the airship', 'cut'); a.kill('Flew into the airship'); this.events.push({ kind: 'snap', a, how: 'cut' }); if (!s.burning) s.alarm = 60; } else if (s.burning > 1.5 && s.burning < 40 && gap < 16 && Math.abs(s.local(a.pos)[0] - s.seat) < s.spread() + 8 && !a.fire && this.rand() < dt * 1.4) { a.fire = .01; a.cause ||= 'Caught in the burning airship'; } }
    }
    for (const a of this.planes) if (a.raider) { this.drop(a, dt); for (const q of this.planes) if (q !== a && !q.raider && !q.broken && !q.crashed && !a.crashed && a.struck && dist(q.pos, a.pos) < a.t.b * .6) { const l = a.local(q.pos); if (Math.abs(l[0]) < a.t.c && Math.abs(l[1]) < a.t.b * .5 && l[2] > -2.6 && l[2] < 2.2) for (const x of [a, q]) { x.snap(Math.sign(l[1]) || 1, 'Collided in the air', 'cut'); x.downedBy = x === a ? q : a; this.events.push({ kind: 'snap', a: x, how: 'cut' }); } } }
    for (const b of this.bombs) { b.v[2] += G * dt; for (let i = 0; i < 3; i++) { b.v[i] *= 1 - (i === 2 ? .035 : .06) * dt; b.p[i] += b.v[i] * dt; } if (-b.p[2] <= ground(b.p[0], b.p[1])) { b.done = true; this.fell++; this.events.push({ kind: 'bomb', at: [b.p[0], b.p[1], -ground(b.p[0], b.p[1])], big: b.big }); } }
    this.bombs = this.bombs.filter(b => !b.done); this.shells(dt);
  }
  // For the recorder: everything here that is not an ordinary aircraft, as plain numbers, and back again
  snap() { return Float32Array.from([...this.ships.flatMap(s => [...s.pos, s.psi, s.th, s.phi, s.burning, s.seat, s.reach || 0, s.lit, s.crashed ? 1 : 0, s.speed]), ...this.lamps.flatMap(l => [l.az, l.el, l.far, l.held ? 1 : 0]), ...this.planes.flatMap(p => [p.lit || 0])]); }
  ghosts() { return { ships: this.ships.map(s => Object.assign(Object.create(Airship.prototype), { type: s.type, t: s.t, name: s.name, L: s.L, R: s.R, side: s.side, airship: true, balloon: true, pos: [0, 0, 0], v: [0, 0, 0], cars: s.cars, posts: [], home: s.home, burning: 0, q: [1, 0, 0, 0] })), lamps: this.lamps.map(l => Object.assign(Object.create(Lamp.prototype), { at: l.at, seed: l.seed, on: 1 })) }; }
}
export function pose(b, A, B, k) {
  let o = 0; const m = (i, turn) => turn ? A[o + i] + turnTo(A[o + i], B[o + i]) * k : mix(A[o + i], B[o + i], k); if (B.length !== A.length) B = A;
  for (const s of b.ships) { s.pos = [m(0), m(1), m(2)]; s.psi = m(3, 1); s.th = m(4); s.phi = m(5); s.burning = A[o + 6] ? m(6) : 0; s.seat = B[o + 7]; s.reach = m(8); s.lit = m(9); s.crashed = !!A[o + 10]; s.speed = m(11); s.out = s.burning > 0; s.v = [Math.cos(s.psi) * s.speed, Math.sin(s.psi) * s.speed, 0]; s.point(); o += 12; }
  for (const l of b.lamps) { l.az = m(0, 1); l.el = m(1); l.far = m(2); l.held = A[o + 3] ? b.ships[0] || {} : null; o += 4; } for (const p of b.planes) p.lit = m(0) || 0, o++;
}
