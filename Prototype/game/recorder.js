// The mission recorder. Tape keeps what happened in a fight; Replay plays it back as if it were the fight itself,
// so the same drawing, effects and sound code shows it, from any angle and at any speed.
import { pose as nightPose } from './raiders.js';
import { Aircraft, G, TYPES, air, clamp } from './sim.js';

const EVERY = 4, F = 27, Q = 4, LONGEST = 25 * 60;                            // a picture of the sky 30 times a second; floats for each aircraft and balloon
const FLAG = { dead: 1, crashed: 2, landed: 4, burns: 8, reload: 16, aim: 32, dry: 64 };

export class Tape {
  constructor(run) {
    const b = this.battle = run.b; this.me = run.me; this.def = run.def; this.goals = run.goals; this.wind = [...air.wind]; this.planes = b.planes; this.balloons = [...b.balloons, ...b.kites, ...(b.ships || [])]; this.t0 = b.t;
    this.frames = []; this.shots = []; this.events = []; this.moments = []; this.live = []; this.n = 0; this.length = 0; this.full = false;
    const shoot = b.guns.shoot; b.guns.shoot = (...a) => { shoot.apply(b.guns, a); const q = b.guns.list.at(-1); if (q.tracer && !this.full) { const s = { t: this.now, p: [...q.p], v: [...q.v], life: q.life }; this.shots.push(s); this.live.push([q, s]); } }; this.sample();
  }
  get now() { return this.battle.t - this.t0; }
  // Everything that happened in this step. Aircraft and balloons are kept by number, because the replay has its own
  note(events) {
    if (this.full) return; const t = this.now, who = a => a && (a.balloon ? this.balloons.indexOf(a) - 1000 : this.planes.indexOf(a));
    for (const e of events) { const k = { ...e, t }; for (const f of ['a', 'by', 'q']) if (e[f]) k[f] = who(e[f]); if (e.kind === 'crash') k.was = [...(e.was || e.a.was || e.a.v)]; this.events.push(k); if (e.kind === 'down') this.moments.push({ t, name: `${e.a.pilot ? e.a.pilot + ', ' : ''}${TYPES[e.a.type].name}`, mine: e.by === this.me && e.a !== this.me, me: e.a === this.me }); else if (e.kind === 'balloon' && e.q.burning > 0 && !e.q.taped) { e.q.taped = true; this.moments.push({ t, name: 'Balloon', mine: e.q.by === this.me }); } }
  }
  step() {
    if (this.full) return; this.length = this.now; if (this.length > LONGEST) { this.full = true; return; }
    this.live = this.live.filter(([q, s]) => q.life > 0 || (s.life = this.now - s.t, false)); if (++this.n % EVERY === 0) this.sample();
  }
  sample() {
    const P = this.planes, B = this.balloons, d = new Float32Array(P.length * F + B.length * Q); let i = 0;
    for (const a of P) {
      const s = a.surf, h = a.hp, m = a.aim || [0, 0, 0], flag = (a.dead ? FLAG.dead : 0) | (a.crashed ? FLAG.crashed : 0) | (a.landed ? FLAG.landed : 0) | (a.burns ? FLAG.burns : 0) | (a.aim ? FLAG.aim : 0) | (a.dry ? FLAG.dry : 0);
      d.set([...a.pos, ...a.q, ...a.v, a.rpm, a.throttle, s.a, s.e, s.r, h.engine, a.fire, a.broken, a.stress, a.rounds, a.drums, a.reload || a.top?.reload || 0, a.fell || 0, flag, ...m], i); i += F;
    }
    for (const q of B) { d.set([...q.pos, q.burning], i); i += Q; } this.frames.push({ t: this.now, n: P.length, d, x: this.battle.snap?.() });
  }
}

export class Replay {
  constructor(tape) {
    this.tape = tape; this.replay = true; this.rate = 1; this.def = tape.def; this.goals = tape.goals; this.at = 0; this.e = 0; this.s = 0; air.wind = [...tape.wind];
    this.all = tape.planes.map(a => Object.assign(Object.create(Aircraft.prototype), { type: a.type, t: a.t, m: a.m, side: a.side, pilot: a.pilot, livery: a.livery, pos: [0, 0, 0], q: [1, 0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], surf: { a: 0, e: 0, r: 0 }, hp: { engine: 1, fuel: 1, pilot: 1, spar: 1, controls: 1 }, stick: { pitch: 0, roll: 0, yaw: 0 }, jam: 0, nz: 1, black: 0, dead: false, crashed: false, landed: false, broken: 0, cause: '' }));
    this.me = this.all[tape.planes.indexOf(tape.me)]; this.bags = tape.balloons.map(q => ({ home: q.home, pos: [...q.pos], side: q.side, burning: 0, balloon: true, get out() { return this.burning > 0; } }));
    const night = tape.battle.ghosts?.(); if (night) this.bags.splice(-night.ships.length || 1e9, night.ships.length, ...night.ships);      // airships and searchlights play themselves
    this.b = { t: 0, ...night, weather: undefined, planes: this.all, balloons: this.bags.filter(q => !q.airship), guns: { list: [] }, events: [], take() { const e = this.events; this.events = []; return e; } }; this.pose();
  }
  get length() { return this.tape.length; } get ended() { return this.b.t >= this.length; } get foesLeft() { return []; }
  who(i) { return i == null ? i : i < 0 && i >= -1000 ? this.bags[i + 1000] : this.all[i]; }
  step(dt) {
    const b = this.b, T = this.tape; if (this.ended) return; b.t = Math.min(this.length, b.t + dt);
    for (; this.s < T.shots.length && T.shots[this.s].t <= b.t; this.s++) this.b.guns.list.push(this.round(T.shots[this.s]));
    for (const q of b.guns.list) this.fly(q, dt); b.guns.list = b.guns.list.filter(q => q.life > 0); this.pose();
    for (; this.e < T.events.length && T.events[this.e].t <= b.t; this.e++) { const e = { ...T.events[this.e] }; for (const f of ['a', 'by', 'q']) if (f in e) e[f] = this.who(e[f]); if (e.kind === 'shot' && e.by) e.by.flash = .03; b.events.push(e); }
  }
  round(s) { return { p: [...s.p], v: [...s.v], life: s.life, tracer: true }; }
  fly(q, dt) { q.v[2] += G * dt; for (let i = 0; i < 3; i++) { q.v[i] *= 1 - .55 * dt; q.p[i] += (q.v[i] + (air.wind[i] || 0)) * dt; } q.life -= dt; }
  seek(t) {
    const T = this.tape, b = this.b; b.t = clamp(t, 0, this.length); this.e = first(T.events, b.t); this.s = first(T.shots, b.t); b.events = []; b.guns.list = [];
    for (let i = this.s - 1; i >= 0 && T.shots[i].t > b.t - 1.2; i--) { const s = T.shots[i], q = this.round(s); if (s.t + s.life <= b.t) continue; for (let k = s.t; k < b.t; k += 1 / 60) this.fly(q, 1 / 60); b.guns.list.push(q); }
    for (const a of this.all) { a.trail = null; a.flash = 0; a.was = a.v; } this.pose();
  }
  // Puts every aircraft where it was at this moment, between the two nearest pictures
  pose() {
    const T = this.tape.frames, t = this.b.t; let i = clamp(first(T, t) - 1, 0, T.length - 1); const A = T[i], B = T[Math.min(i + 1, T.length - 1)], h = B.t - A.t, k = h > 0 ? clamp((t - A.t) / h, 0, 1) : 0, k2 = k * k, k3 = k2 * k;
    this.b.planes = this.all.slice(0, A.n); for (let j = A.n; j < this.all.length; j++) if (this.all[j].look3d) this.all[j].look3d.group.visible = false;
    for (let j = 0; j < A.n; j++) {
      const a = this.all[j], x = A.d, y = B.d, o = j * F, mix = n => x[o + n] + (y[o + n] - x[o + n]) * k; let same = 0; for (let n = 3; n < 7; n++) same += x[o + n] * y[o + n]; const sign = same < 0 ? -1 : 1, f = x[o + 23]; a.was = a.v;
      const jump = Math.hypot(y[o] - x[o], y[o + 1] - x[o + 1], y[o + 2] - x[o + 2]) > 20;
      a.pos = [0, 1, 2].map(n => jump ? x[o + n] : (2 * k3 - 3 * k2 + 1) * x[o + n] + (k3 - 2 * k2 + k) * h * x[o + 7 + n] + (3 * k2 - 2 * k3) * y[o + n] + (k3 - k2) * h * y[o + 7 + n]); if (f & FLAG.crashed) a.pos = [x[o], x[o + 1], x[o + 2]];
      const q = [3, 4, 5, 6].map(n => x[o + n] * (1 - k) + y[o + n] * sign * k), L = Math.hypot(...q) || 1; a.q = q.map(v => v / L); a.v = [mix(7), mix(8), mix(9)]; a.speed = Math.hypot(...a.v);
      a.rpm = mix(10); a.throttle = x[o + 11]; a.surf.a = mix(12); a.surf.e = mix(13); a.surf.r = mix(14); a.hp.engine = x[o + 15]; a.fire = x[o + 16]; a.broken = x[o + 17]; a.stress = x[o + 18]; a.rounds = x[o + 19]; a.drums = x[o + 20]; a.reload = x[o + 21]; a.fell = x[o + 22];
      a.dead = !!(f & FLAG.dead); a.crashed = !!(f & FLAG.crashed); a.landed = !!(f & FLAG.landed); a.burns = !!(f & FLAG.burns); a.dry = !!(f & FLAG.dry); a.aim = f & FLAG.aim ? [mix(24), mix(25), mix(26)] : null; a.attitude();
    }
    if (A.x) nightPose(this.b, A.x, B.x, k); this.bags.forEach((q, j) => { if (q.airship) return; const o = A.n * F + j * Q, p = B.n === A.n ? B.d : A.d; q.pos = [0, 1, 2].map(n => A.d[o + n] + (p[o + n] - A.d[o + n]) * k); q.burning = A.d[o + 3]; });
  }
}
// The first entry later than t in a list that is in order of time
function first(list, t) { let lo = 0, hi = list.length; while (lo < hi) { const m = lo + hi >> 1; list[m].t <= t ? lo = m + 1 : hi = m; } return lo; }
