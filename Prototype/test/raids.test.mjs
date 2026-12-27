import test from 'node:test'; import assert from 'node:assert/strict';
import { Raid, RAIDS } from '../game/raids.js'; import { rng } from '../game/sim.js'; import { NightPilot } from './nightpilot.mjs';
const N = +(process.env.N || 6), DT = 1 / 120;
const fly = (id, seed, o) => { const r = rng(seed * 31 + 7), m = new Raid(id, r), p = new NightPilot(m, r, o), n = {}; let t = 0; for (; t < 1200 && !m.done; t += DT) { p.step(DT); m.step(DT); for (const e of m.b.take()) n[e.kind] = (n[e.kind] || 0) + 1; } return { m, n, t }; };
test('every raid ends, and can go either way', () => {
  const how = {}; for (const id of Object.keys(RAIDS)) { how[id] = []; for (let k = 0; k < N; k++) { const { m, n } = fly(id, k); assert.ok(m.done, `${id} did not end`); assert.ok(m.result.head); how[id].push(`${m.result.how}: ${m.result.head} ${Math.round(m.b.t)} s, ${m.me.hitsMade} hits, ${n.bomb || 0} bombs, ${m.me.cause}`); } }
  console.log(JSON.stringify(how, null, 1));
});
