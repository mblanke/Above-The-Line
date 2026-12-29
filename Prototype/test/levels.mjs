// What each difficulty level does to the same pilot: a stand-in flies the campaign missions at every level, with the same seeds. Prints a table; a few minutes on several cores.
// node test/levels.mjs [flights of each mission, 4] [skill of the stand-in, .7]   LEVELS=easy,normal and ONLY=mission,ids narrow it down; FROM=4 takes the seeds after the first four
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { availableParallelism } from 'node:os';
import { Mission, SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js'; import { Pilot, rng } from '../game/sim.js'; import { drive, nearest } from '../game/command.js'; import { LEVELS, apply, ease } from '../game/level.js';
const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23], DT = 1 / 60, [N, skill] = isMainThread ? [+process.argv[2] || 4, +process.argv[3] || .7] : workerData;
function fly(war, def, id, seed) {
  const o = LEVELS[id], r = rng(seed), m = new Mission(def, r, {}, false, ease(o), war), p = new Pilot(m.me, skill, r); apply(m, o); let look = 0, foe = null;
  while (!m.done && m.b.t < 920) { if ((look -= DT) < 0) { look = 1; foe = nearest(m); } drive(m, p, foe, DT); m.step(DT); m.b.take(); }
  const d = m.done, me = m.me, at = me.lastHit?.side && me.lastHit.side !== me.side; return { id, won: !!d?.ok, down: d?.fate !== 'home', dead: d?.fate === 'killed' || d?.fate === 'prisoner', claims: d?.claims.length || 0, hit: !!at, broke: !!me.broken, stuck: !d };
}
if (!isMainThread) parentPort.on('message', ([w, d, id, seed]) => parentPort.postMessage(fly(WARS[w], WARS[w].missions[d], id, seed)));
else {
  const ids = process.env.LEVELS?.split(',') || Object.keys(LEVELS), only = process.env.ONLY?.split(','), jobs = []; WARS.forEach((war, w) => war.missions.forEach((d, i) => { if (!only || only.includes(d.id)) for (let s = 1, from = +process.env.FROM || 0; s <= N; s++) for (const id of ids) jobs.push([w, i, id, (from + s) * 31]); }));
  const got = []; let next = 0; await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise((done, bad) => { const w = new Worker(new URL(import.meta.url), { workerData: [N, skill] }), more = () => next < jobs.length ? w.postMessage(jobs[next++]) : (w.terminate(), done()); w.on('error', bad); w.on('message', r => { got.push(r); more(); }); more(); })));
  console.log(`A stand-in of skill ${skill}, ${jobs.length / ids.length} flights a level`); const pc = (l, k) => (l.filter(q => q[k]).length / l.length * 100).toFixed(0).padStart(4) + ' %';
  for (const id of ids) { const l = got.filter(q => q.id === id); console.log(id.padEnd(8), 'job done', pc(l, 'won'), '  shot down or crashed', pc(l, 'down'), '  killed or captured', pc(l, 'dead'), '  brought down', (l.reduce((s, q) => s + q.claims, 0) / l.length).toFixed(2), '  wings lost', pc(l, 'broke'), '  never ended', l.filter(q => q.stuck).length); }
}
