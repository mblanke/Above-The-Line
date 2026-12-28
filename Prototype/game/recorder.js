// The mission recorder. Tape keeps what happened in a fight; Replay plays it back as if it were the fight itself,
// so the same drawing, effects and sound code shows it, from any angle and at any speed.
import { pose as nightPose } from './raiders.js';
import { Aircraft, G, TYPES, air, clamp } from './sim.js';

export const HZ = 30, F = 27;
const EVERY = 120 / HZ, Q = 4, BLOCK = 1 << 14, LONGEST = 25 * 60;                            // a picture of the sky 30 times a second; floats for each aircraft and balloon
export const FLAG = { dead: 1, crashed: 2, landed: 4, burns: 8, reload: 16, aim: 32, dry: 64, gone: 128 };

export class Tape {
  constructor(run) {
    const b = this.battle = run.b; this.me = run.me; this.def = run.def; this.goals = run.goals; this.wind = [...air.wind]; this.planes = b.planes; this.balloons = [...b.balloons, ...b.kites, ...(b.ships || [])]; this.t0 = b.t;
    this.frames = []; this.shots = []; this.events = []; this.moments = []; this.block = null; this.used = 0; this.live = []; this.n = 0; this.length = 0; this.full = false;
    const shoot = b.guns.shoot; b.guns.shoot = (...a) => { shoot.apply(b.guns, a); const q = b.guns.list.at(-1); if (q.tracer && !this.full) { const s = { t: this.now, p: [...q.p], v: [...q.v], life: q.life }; this.shots.push(s); this.live.push([q, s]); } }; this.sample();
  }
  get now() { return this.battle.t - this.t0; }
  // Everything that happened in this step. Aircraft and balloons are kept by number, because the replay has its own
  note(events) {
    if (this.full) return; const t = this.now, who = a => a && (a.balloon ? this.balloons.indexOf(a) - 1000 : this.planes.indexOf(a));
    for (const e of events) { const k = { ...e, t }; for (const f of ['a', 'by', 'q']) if (e[f]) k[f] = who(e[f]); if (e.kind === 'crash') k.was = [...(e.was || e.a.was || e.a.v)]; this.events.push(k); if (e.kind === 'down') this.moments.push({ t, name: `${e.a.pilot ? e.a.pilot + ', ' : ''}${TYPES[e.a.type].name}`, mine: e.by === this.me && e.a !== this.me, me: e.a === this.me, a: k.a, by: k.by }); else if (e.kind === 'balloon' && e.q.burning > 0 && !e.q.taped) { e.q.taped = true; this.moments.push({ t, name: 'Balloon', mine: e.q.by === this.me, a: k.q, by: this.planes.indexOf(e.q.by) }); }
      else if (e.kind === 'alight') { const q = this.balloons.find(q => q.airship && q.burning > 0 && !q.taped); if (q) { q.taped = true; this.moments.push({ t, name: q.name || 'Airship', mine: q.by === this.me, a: who(q), by: this.planes.indexOf(q.by) }); } } }
  }
  step() {
    if (this.full) return; this.length = this.now; if (this.length > LONGEST) { this.full = true; return; }
    const L = this.live; let n = 0; for (let i = 0; i < L.length; i++) { const [q, s] = L[i]; if (q.life > 0) L[n++] = L[i]; else s.life = this.now - s.t; } L.length = n;
    if (++this.n % EVERY === 0) this.sample();
  }
  // Runs while you fly, so it makes as little as it can for the browser to clear away: the numbers go straight into one long block, and a new block is made only every few seconds
  sample() {
    const P = this.planes, B = this.balloons, size = P.length * F + B.length * Q;
    if (!this.block || this.used + size > this.block.length) { this.block = new Float32Array(Math.max(BLOCK, size)); this.used = 0; }
    const d = this.block, start = this.used; let i = start;
    for (let j = 0; j < P.length; j++) {
      const a = P[j], s = a.surf, p = a.pos, q = a.q, v = a.v, m = a.aim;
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = q[0]; d[i + 4] = q[1]; d[i + 5] = q[2]; d[i + 6] = q[3]; d[i + 7] = v[0]; d[i + 8] = v[1]; d[i + 9] = v[2];
      d[i + 10] = a.rpm; d[i + 11] = a.throttle; d[i + 12] = s.a; d[i + 13] = s.e; d[i + 14] = s.r; d[i + 15] = a.hp.engine; d[i + 16] = a.fire; d[i + 17] = a.broken; d[i + 18] = a.stress; d[i + 19] = a.rounds; d[i + 20] = a.drums; d[i + 21] = a.reload || a.top?.reload || 0; d[i + 22] = a.fell || 0;
      d[i + 23] = (a.dead ? FLAG.dead : 0) | (a.crashed ? FLAG.crashed : 0) | (a.landed ? FLAG.landed : 0) | (a.burns ? FLAG.burns : 0) | (m ? FLAG.aim : 0) | (a.dry ? FLAG.dry : 0) | (a.man ? FLAG.gone : 0);
      if (m) { d[i + 24] = m[0]; d[i + 25] = m[1]; d[i + 26] = m[2]; } i += F;
    }
    for (let j = 0; j < B.length; j++) { const q = B[j]; d[i] = q.pos[0]; d[i + 1] = q.pos[1]; d[i + 2] = q.pos[2]; d[i + 3] = q.burning; i += Q; }
    this.used = i; this.frames.push({ t: this.now, n: P.length, d: d.subarray(start, i), x: this.battle.snap?.() });
  }
}

export class Replay {
  constructor(tape) {
    this.tape = tape; this.replay = true; this.rate = 1; this.def = tape.def; this.goals = tape.goals; this.at = 0; this.e = 0; this.s = 0; air.wind = [...tape.wind];
    this.all = tape.planes.map(a => Object.assign(Object.create(Aircraft.prototype), { type: a.type, t: a.t, m: a.m, side: a.side, pilot: a.pilot, livery: a.livery, pos: [0, 0, 0], q: [1, 0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], surf: { a: 0, e: 0, r: 0 }, hp: { engine: 1, fuel: 1, pilot: 1, spar: 1, controls: 1 }, stick: { pitch: 0, roll: 0, yaw: 0 }, jam: 0, nz: 1, black: 0, dead: false, crashed: false, landed: false, broken: 0, cause: '' }));
    this.me = this.all[tape.planes.indexOf(tape.me)]; this.bags = tape.balloons.map(q => ({ home: q.home, pos: [...q.pos], side: q.side, burning: 0, balloon: true, free: q.free, model: q.model, L: q.L, psi: q.psi, get out() { return this.burning > 0; } }));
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
    const T = this.tape.frames, t = this.b.t; this.tape.battle.fleet?.pose(t + this.tape.t0); let i = clamp(first(T, t) - 1, 0, T.length - 1); const A = T[i], B = T[Math.min(i + 1, T.length - 1)], h = B.t - A.t, k = h > 0 ? clamp((t - A.t) / h, 0, 1) : 0, k2 = k * k, k3 = k2 * k;
    this.b.planes = this.all.slice(0, A.n); for (let j = A.n; j < this.all.length; j++) if (this.all[j].look3d) this.all[j].look3d.group.visible = false;
    for (let j = 0; j < A.n; j++) {
      const a = this.all[j], x = A.d, y = B.d, o = j * F, mix = n => x[o + n] + (y[o + n] - x[o + n]) * k; let same = 0; for (let n = 3; n < 7; n++) same += x[o + n] * y[o + n]; const sign = same < 0 ? -1 : 1, f = x[o + 23]; a.was = a.v;
      const jump = Math.hypot(y[o] - x[o], y[o + 1] - x[o + 1], y[o + 2] - x[o + 2]) > 20;
      a.pos = [0, 1, 2].map(n => jump ? x[o + n] : (2 * k3 - 3 * k2 + 1) * x[o + n] + (k3 - 2 * k2 + k) * h * x[o + 7 + n] + (3 * k2 - 2 * k3) * y[o + n] + (k3 - k2) * h * y[o + 7 + n]); if (f & FLAG.crashed) a.pos = [x[o], x[o + 1], x[o + 2]];
      const q = [3, 4, 5, 6].map(n => x[o + n] * (1 - k) + y[o + n] * sign * k), L = Math.hypot(...q) || 1; a.q = q.map(v => v / L); a.v = [mix(7), mix(8), mix(9)]; a.speed = Math.hypot(...a.v);
      a.rpm = mix(10); a.throttle = x[o + 11]; a.surf.a = mix(12); a.surf.e = mix(13); a.surf.r = mix(14); a.hp.engine = x[o + 15]; a.fire = x[o + 16]; a.broken = x[o + 17]; a.stress = x[o + 18]; a.rounds = x[o + 19]; a.drums = x[o + 20]; a.reload = x[o + 21]; a.fell = x[o + 22];
      a.dead = !!(f & FLAG.dead); a.crashed = !!(f & FLAG.crashed); a.landed = !!(f & FLAG.landed); a.burns = !!(f & FLAG.burns); a.dry = !!(f & FLAG.dry); a.man = !!(f & FLAG.gone); a.aim = f & FLAG.aim ? [mix(24), mix(25), mix(26)] : null; a.attitude();
    }
    if (A.x) nightPose(this.b, A.x, B.x, k); this.bags.forEach((q, j) => { if (q.airship) return; const o = A.n * F + j * Q, p = B.n === A.n ? B.d : A.d; q.pos = [0, 1, 2].map(n => A.d[o + n] + (p[o + n] - A.d[o + n]) * k); q.burning = A.d[o + 3]; if (q.free && Math.abs(p[o] - A.d[o]) + Math.abs(p[o + 1] - A.d[o + 1]) > .05) q.psi = Math.atan2(p[o + 1] - A.d[o + 1], p[o] - A.d[o]); });
  }
}
// The first entry later than t in a list that is in order of time
function first(list, t) { let lo = 0, hi = list.length; while (lo < hi) { const m = lo + hi >> 1; list[m].t <= t ? lo = m + 1 : hi = m; } return lo; }
