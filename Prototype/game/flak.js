// Fire from the ground at aircraft: anti-aircraft batteries, flaming onions round the balloons, and machine guns in the trenches.
// Shells take time to arrive and burst where you would have been. Fly straight and each salvo comes closer; turn, climb or dive and they start again.
import { front, ground } from './country.js';
import { POSTS, barrel } from './batteries.js';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), west = p => p[1] < front(p[0]);
export const REACH = 5500;                                                      // metres along the ground
const NEST = side => ({ side, nest: true, balloon: true, hitsMade: 0, kills: 0, t: {} });          // whoever is behind a ground gun; counted like a balloon, so no pilot gets the credit

export class Flak {
  constructor(b) { this.b = b; this.wait = b.archie; this.shells = []; this.balls = []; this.aim = new Map(); this.nests = { A: NEST('A'), C: NEST('C') }; this.rattle = 1; this.t = 0; this.queue = []; }
  step(dt) { this.t += dt; this.salvo(dt); this.onions(dt); this.trenches(dt); }
  post(p) { let best = null, low = REACH; for (const q of POSTS) { if (q.side === p.side) continue; const d = Math.hypot(q.n - p.pos[0], q.e - p.pos[1]); if (d < low) { low = d; best = q; } } return best; }
  salvo(dt) {
    const b = this.b, r = b.rand; for (const s of this.shells) if (this.t >= s.t) { s.done = true; this.burst(s); } this.shells = this.shells.filter(s => !s.done);
    if ((this.wait -= dt) > 0) return; this.wait = 3 + r() * 5;
    const seen = b.planes.filter(p => !p.crashed && p.alt > 350 && west(p.pos) !== (p.side === 'A') && (!b.weather || b.weather.spotted(p)) && !b.foes(p).some(f => dist(f.pos, p.pos) < 220)); if (!seen.length) return;
    const p = seen[r() * seen.length | 0], q = this.post(p); if (!q) return; const R = Math.hypot(q.n - p.pos[0], q.e - p.pos[1], p.alt), T = 1 + R / 480, any = () => (r() - .5) * 2;
    let a = this.aim.get(p); const v = p.v, turned = !a || this.t - a.t > 30 || Math.hypot(v[0] - a.v[0], v[1] - a.v[1], (v[2] - a.v[2]) * 1.5) > 9; if (turned) this.aim.set(p, a = { off: [any(), any(), any()], close: 1 }); else { a.close = Math.max(.7, a.close * .85); a.off = a.off.map(k => k * .6 + any() * .4); } a.t = this.t; a.v = [...v];
    const wild = (105 + p.alt * .065) * Math.max(.55, (b.wild || 1) * a.close * (b.charted ? Math.max(.7, Math.min(1.5, Math.hypot(q.n - p.pos[0], q.e - p.pos[1]) / 2400)) : 1)); // on a flight you planned, a battery you pass close by shoots better
    for (let g = 0; g < q.guns; g++) { const late = r() * .7, at = p.pos.map((k, i) => k + v[i] * (T + late) + a.off[i] * wild * (i === 2 ? .6 : 1) + any() * 24); this.shells.push({ t: this.t + T + late, at, p }); b.events.push({ kind: 'aagun', at: barrel(q, g), side: q.side, to: at }); }
  }
  burst({ at, p }) {
    const b = this.b, floor = -ground(at[0], at[1]) - 60; at[2] = Math.min(at[2], floor); const near = p.crashed ? 1e4 : dist(at, p.pos); b.bursts.push(at); if (b.bursts.length > 50) b.bursts.shift(); b.events.push({ kind: 'archie', at, side: p.side, near });
    for (const a of b.planes) { if (a.crashed || a.side !== p.side) continue; const R = dist(at, a.pos); if (R >= 14) continue; b.events.push({ kind: 'torn', a, from: a.local(at) }); a.lean += Math.sign(a.local(at)[1]) * 5; const f = a.takes; a.hp.spar = Math.max(0, a.hp.spar - .25 * f); a.hp.controls *= 1 - .2 * f; if (b.rand() < .3) a.hp.engine *= 1 - .4 * f; if (R < 6 && (f >= 1 || b.rand() < f)) a.kill('Direct hit by anti-aircraft fire'); }
  }
  // Strings of ten burning balls, from the German guns that guarded balloons. They reach about 1,500 m
  onions(dt) {
    const b = this.b, r = b.rand; for (const q of [...b.balloons, ...(b.kites || [])]) {
      if (q.out && q.burning > 6) continue; q.guard = (q.guard ?? r() * 2) - dt; if (q.guard > 0) continue; q.guard = .4; const p = b.planes.find(p => p.side !== q.side && !p.out && p.alt < 1500 && Math.hypot(p.pos[0] - q.home[0], p.pos[1] - q.home[1]) < 1000); if (!p) continue;
      const from = [q.home[0] + (r() - .5) * 320, q.home[1] + (r() - .5) * 320]; from.push(-ground(...from) - 2);
      if (q.side === 'C' && r() < .5) { q.guard = 4 + r() * 4; this.string(from, p, .12); } else { q.guard = 2 + r() * 3; this.rounds(from, p, 9, .11); }
    }
    for (const s of this.queue) if (this.t >= s.t) { s.gone = true; if (s.ball) { this.balls.push({ p: [...s.from], v: s.v, life: 5, to: s.to }); b.events.push({ kind: 'onions', at: s.from, v: s.v }); } else { const d = s.to.pos.map((k, i) => k + s.to.v[i] * s.T - s.from[i]), L = Math.hypot(...d) || 1; b.guns.shoot([...s.from], d.map((k, i) => (k / L + s.err[i]) * 745), this.nests[s.side], s.n % 2 === 0); if (s.n % 4 === 0) b.events.push({ kind: 'mg', at: s.from }); } } this.queue = this.queue.filter(s => !s.gone);
    for (const o of this.balls) { const from = o.p; o.life -= dt; o.v[2] += 9.8 * dt; o.p = o.p.map((k, i) => k + o.v[i] * dt); const a = o.to; if (a.crashed) continue; const m = from.map((k, i) => (k + o.p[i]) / 2); if (Math.min(dist(o.p, a.pos), dist(m, a.pos)) < 3.5) { o.life = 0; a.hp.spar = Math.max(0, a.hp.spar - .12 * a.takes); if (r() < .1 * a.takes && !a.fire) { a.fire = .01; a.cause ||= 'Set alight by flaming onions'; } b.events.push({ kind: 'hit', a, p: [...a.pos], body: true }); } } this.balls = this.balls.filter(o => o.life > 0);
  }
  string(from, p, wide) { const r = this.b.rand, V = 330, T = dist(from, p.pos) / V, e = [0, 0, 0].map(() => (r() - .5) * 2 * wide), d = p.pos.map((k, i) => k + p.v[i] * T - from[i] - (i === 2 ? 4.9 * T * T : 0)), L = Math.hypot(...d) || 1; for (let i = 0; i < 10; i++) this.queue.push({ ball: true, t: this.t + i * .14, from, to: p, v: d.map((k, j) => (k / L + e[j] + (r() - .5) * .012) * V) }); }
  rounds(from, p, n, wide) { const r = this.b.rand, T = dist(from, p.pos) / 640, side = p.side === 'A' ? 'C' : 'A'; for (let i = 0; i < n; i++) this.queue.push({ t: this.t + i * .12, from, to: p, T, side, n: i, err: [0, 0, 0].map(() => (r() - .5) * 2 * wide) }); }
  // Fly low over the enemy's trenches and the machine guns open up
  trenches(dt) {
    if ((this.rattle -= dt) > 0) return; const b = this.b, r = b.rand; this.rattle = .8 + r() * 1.6; const p = b.planes.filter(p => !p.out && !p.rolling && west(p.pos) !== (p.side === 'A') && Math.abs(p.pos[1] - front(p.pos[0])) < 1800 && p.alt - ground(p.pos[0], p.pos[1]) < 380); if (!p.length) return;
    const q = p[r() * p.length | 0], s = q.side === 'A' ? 1 : -1, n = q.pos[0] + (r() - .5) * 600, lines = [95, 200, 350, 620, 1150], e = front(n) + s * lines.reduce((a, k) => Math.abs(front(n) + s * k - q.pos[1]) < Math.abs(front(n) + s * a - q.pos[1]) ? k : a); const from = [n, e, -ground(n, e) - 1.5]; if (dist(from, q.pos) < 750) this.rounds(from, q, 6 + (r() * 6 | 0), .1);
  }
}
