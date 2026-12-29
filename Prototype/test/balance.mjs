// Which missions are too hard or too easy: flies every mission of every campaign over the front where it happened, with two very different pilots, and prints a table.
//   careful: the stand-in of the other tests, skill .7, who never tires and never forgets the ground        clumsy: somebody in his first hour on the keys (clumsy.mjs)
// node test/balance.mjs [flights of each, 6] [level, normal]     WAR=circus,sixty and ONLY=soissons,eyes narrow it down; FROM=6 takes the seeds after the first six; OUT=file.json keeps every flight
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { WARS } from './wars.mjs'; import { frontFor } from '../game/when.js';
const N = +process.argv[2] || 6, level = process.argv[3] || 'normal', from = +process.env.FROM || 0;
if (process.env.JOB) {
  const { Mission } = await import('../game/campaign.js'), { Pilot, rng } = await import('../game/sim.js'), { drive, nearest } = await import('../game/command.js'), { LEVELS, apply, ease } = await import('../game/level.js'), { fly } = await import('./clumsy.mjs');
  const [w, i] = process.env.JOB.split(','), war = WARS[w], def = war.missions[i], DT = 1 / 60, got = [];
  const careful = seed => {
    const o = LEVELS[level], r = rng(seed), m = new Mission(def, r, {}, false, ease(o), war), p = new Pilot(m.me, .7, r); apply(m, o); let look = 0, foe = null;
    while (!m.done && m.b.t < 920) { if ((look -= DT) < 0) { look = 1; foe = nearest(m); } drive(m, p, foe, DT); m.step(DT); m.b.take(); } const d = m.done;
    return { fate: d?.fate || 'stuck', ok: !!d?.ok, T: m.b.t, claims: d?.claims.length || 0, lost: d?.lost.length || 0, cause: m.me.cause || '' };
  };
  for (let s = from + 1; s <= from + N; s++) { got.push({ who: 'careful', s, ...careful(s * 31) }); const { fate, ok, T, claims, cause } = fly(war, def, level, s * 31); got.push({ who: 'clumsy', s, fate, ok, T, claims, cause }); }
  process.stdout.write(JSON.stringify(got));
} else {
  const wars = process.env.WAR?.split(','), only = process.env.ONLY?.split(','), jobs = [], all = []; WARS.forEach((war, w) => { if (!wars || wars.includes(war.id)) war.missions.forEach((d, i) => { if (!only || only.includes(d.id)) jobs.push([w, i]); }); }); let next = 0;
  const one = ([w, i]) => new Promise((done, bad) => { const c = spawn(process.execPath, [fileURLToPath(import.meta.url), N, level], { env: { ...process.env, JOB: `${w},${i}`, ATL_FRONT: frontFor(WARS[w], WARS[w].missions[i]) }, stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', q => s += q); c.on('exit', code => code ? bad(new Error(WARS[w].missions[i].id)) : (all.push(...JSON.parse(s).map(r => ({ war: WARS[w].id, id: WARS[w].missions[i].id, n: i, ...r }))), done())); });
  await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (next < jobs.length) await one(jobs[next++]); }));
  const pc = (l, f) => String(Math.round(l.filter(f).length / l.length * 100)).padStart(4) + '%', mean = (l, f) => l.reduce((a, r) => a + f(r), 0) / l.length, part = l => `won${pc(l, r => r.ok)}  down${pc(l, r => r.fate !== 'home')}  ${(mean(l, r => r.T) / 60).toFixed(1).padStart(4)} min  shot down ${mean(l, r => r.claims).toFixed(1)}`;
  const line = (name, l) => console.log(name.padEnd(30), 'careful', part(l.filter(r => r.who === 'careful')), '   clumsy', part(l.filter(r => r.who === 'clumsy')));
  for (const [w, i] of jobs) { const d = WARS[w].missions[i]; line(`${WARS[w].id} ${d.id} ${d.job || 'patrol'}`, all.filter(r => r.war === WARS[w].id && r.id === d.id)); } for (const w of WARS) { const l = all.filter(r => r.war === w.id); if (l.length) line(`ALL ${w.id}`, l); } line('ALL', all);
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(all));
}
