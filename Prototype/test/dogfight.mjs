// How a dogfight goes for a person, on the keys and on a stick: how often he gets a shot, how many land, how long nothing happens, how often the marked enemy changes, who hits him unseen. No graphics.
// node test/dogfight.mjs [fights of each, 12] [levels, easy,normal,hard]   HAND=keys,stick narrows it down
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Fight, START } from '../game/fight.js';
import { ground } from '../game/battle.js';
import { aimAt } from '../game/keys.js';
import { Eye, KeyStick } from '../game/keys.js';
import { LEVELS, aim, apply } from '../game/level.js';
import { clamp, dist, rng } from '../game/sim.js';
import { Clumsy } from './clumsy.mjs';

const DT = 1 / 60;
// Somebody with a flight stick: he sees everything a third of a second late, his hand is never quite steady, he turns towards the enemy and then tries to hold the sight on him
class Hand {
  constructor(me, rand) {
    Object.assign(this, { me, rand, seen: [], t: 0, next: 0, stick: [0, 0], shaky: [0, 0], held: 0, fire: false, help: new KeyStick() });
  }
  step(foe, dt, help) {
    const me = this.me;
    this.t += dt;
    if (me.crashed) return;
    me.throttle = 1;
    if ((this.next -= dt) < 0) {
      this.next = 0.07;
      this.shaky = this.shaky.map(k => k * 0.8 + (this.rand() - 0.5) * 0.12);
      this.seen.push({ t: this.t, up: me.alt - ground(me.pos[0], me.pos[1]), sink: me.v[2], phi: me.phi, a: foe && aimAt(me, foe) , l: foe && me.local(foe.pos) });
    }
    while (this.seen.length > 1 && this.seen[1].t <= this.t - 0.3) this.seen.shift();
    const s = this.seen[0];
    let x = 0, y = 0;
    this.fire = false;
    if (s && s.up < 220 && s.sink > 4) { x = clamp(-s.phi * 1.2); y = Math.abs(s.phi) < 1.2 ? 0.8 : 0; }
    else if (s?.a) {
      const lean = Math.atan2(s.a.right, s.a.up);
      if (s.a.off > 0.2 || s.l[0] < 0) { x = clamp(Math.atan2(s.l[1], -s.l[2]) * 1.1); y = Math.abs(lean) < 1 ? 0.9 : 0.1; }
      else { this.held = clamp(this.held + s.a.up * dt * 5, -0.3, 0.8); x = clamp(s.a.right * 5); y = clamp(s.a.up * 4 + this.held); }
      this.fire = s.a.R < 350 && s.a.off < 0.07;
    } else x = clamp(-s.phi);
    x = clamp(x + this.shaky[0]); y = clamp(y + this.shaky[1]);
    let z = 0;
    if (!process.env.OLD) [x, y, z] = this.help.steady(x, y, me, foe, dt, help);
    const k = Math.min(1, dt * 14);
    this.stick[0] += (x - this.stick[0]) * k; this.stick[1] += (y - this.stick[1]) * k;
    me.stick.roll = this.stick[0]; me.stick.pitch = this.stick[1]; me.stick.yaw += (z - me.stick.yaw) * Math.min(1, dt * 6);
    me.trigger = this.fire;
  }
}
// The enemy the game marks: the nearest to the middle of the view, seen from straight ahead (hud() in game.js)
const off = (me, p) => { const l = me.local(p.pos); return l[0] > 0 ? Math.min(3, Math.hypot(l[1], l[2]) / l[0] / 0.7) : 3; };
function plain(me, foes) {
  let low = 1e9, f = null;
  for (const p of foes) {
    const s = off(me, p) + dist(p.pos, me.pos) / 700;
    if (s < low) { low = s; f = p; }
  }
  return f;
}
const PLANS = [['1 on 1', 0, 1, '.6'], ['2 on 2', 1, 2, '.6'], ['4 on 4', 3, 4, '.6']];
export function fly(plan, hand, id, seed, secs = 240) {
  const [, n, m, skill] = plan, o = LEVELS[id], r = rng(seed), pair = seed % 2 ? ['camel', 'albatros'] : ['albatros_d3', 'nieuport'];
  const run = new Fight({ ...START, mine: pair[0], ours: n ? [{ type: pair[0], n, skill: '.6' }] : [], theirs: [{ type: pair[1], n: m, skill }], height: '1300', weather: 'clear' }, r), me = run.me, b = run.b;
  apply(run, o, true); me.assist = true;
  const p = hand === 'keys' ? new Clumsy(me, rng(seed + 5), { late: 0.32, hold: 0.16 }) : new Hand(me, rng(seed + 5));
  const L = { T: 0, front: 0, close: 0, swaps: 0, shots: 0, hits: 0, taken: 0, blind: 0, bursts: 0, first: 0, gap: 0, wing: 0 }; const eye = new Eye(); let foe = null, gap = 0, was = me.rounds, struck = 0;
  while (!run.done && b.t < secs && !me.out) {
    const foes = run.foesLeft.filter(q => dist(q.pos, me.pos) < 3200), next = process.env.OLD ? plain(me, foes) : eye.pick(me, foes, p => off(me, p), DT);
    if (next !== foe) { if (foe && !foe.out && !foe.left) L.swaps++; foe = next; }
    hand === 'keys' ? p.step(foe, null, DT, aim(o)) : p.step(foe, DT, aim(o)); me.trigger = p.fire && !!foe;
    if (me.jam && r() < DT / 2) me.jam = 0;
    run.step(DT);
    if (foe) { const a = aimAt(me, foe); if (a.off < 0.3 && a.R < 400) { L.front += DT; gap = 0; } else { gap += DT; L.gap = Math.max(L.gap, gap); } if (a.R < 400) L.close += DT; }
    for (const e of b.take()) {
      if (e.kind === 'shot' && e.by === me) L.shots++;
      if (e.kind === 'hit' && e.a === me) { L.taken++; const h = me.lastHit; if (h && me.local(h.pos)[0] < 0) L.blind++; }
      if (e.kind === 'hit' && e.a !== me && e.a.lastHit === me) { L.first ||= b.t; }
    }
    L.T += DT;
  }
  L.hits = me.hitsMade; L.kills = me.kills; L.down = me.out ? 1 : 0; L.won = !me.out && !run.foesLeft.length ? 1 : 0; return { plan: plan[0], hand, id, ...L };
}
if (!isMainThread) { if (workerData?.dogfight) parentPort.on('message', ([i, hand, id, s]) => parentPort.postMessage(fly(PLANS[i], hand, id, s))); }
else if (process.argv[1]?.endsWith('dogfight.mjs')) {
  const N = +process.argv[2] || 12, ids = (process.argv[3] || 'easy,normal,hard').split(','), hands = (process.env.HAND || 'keys,stick').split(','), jobs = [], got = [];
  for (const id of ids) for (const h of hands) PLANS.forEach((_, i) => { for (let s = 1; s <= N; s++) jobs.push([i, h, id, s * 17]); });
  let next = 0;
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((done, bad) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { dogfight: true } }), more = () => next < jobs.length ? w.postMessage(jobs[next++]) : (w.terminate(), done());
    w.on('error', bad); w.on('message', q => { got.push(q); more(); }); more();
  })));
  const line = (name, l) => { const T = l.reduce((a, q) => a + q.T, 0) / 60, sum = k => l.reduce((a, q) => a + q[k], 0), f = l.filter(q => q.first).map(q => q.first).sort((a, b) => a - b);
    console.log(name.padEnd(24), `won ${(sum('won') / l.length * 100).toFixed(0).padStart(3)}% down ${(sum('down') / l.length * 100).toFixed(0).padStart(3)}%  kills ${(sum('kills') / l.length).toFixed(2)}  first hit ${(f[f.length >> 1] || 0).toFixed(0).padStart(3)} s (${l.length - f.length} never)  before you ${(sum('front') / T / 0.6).toFixed(0).padStart(2)}%  near ${(sum('close') / T / 0.6).toFixed(0).padStart(2)}%  shots/min ${(sum('shots') / T).toFixed(0).padStart(3)}  hits/min ${(sum('hits') / T).toFixed(1)} (${(sum('hits') / (sum('shots') || 1) * 100).toFixed(1)}%)  taken/min ${(sum('taken') / T).toFixed(1)}, from behind ${(sum('blind') / (sum('taken') || 1) * 100).toFixed(0)}%  mark changes/min ${(sum('swaps') / T).toFixed(1)}  longest without a chance ${(sum('gap') / l.length).toFixed(0)} s  lasts ${(T * 60 / l.length).toFixed(0)} s`); };
  for (const id of ids) for (const h of hands) for (const [n] of PLANS) line(`${id} ${h} ${n}`, got.filter(q => q.id === id && q.hand === h && q.plan === n));
}
