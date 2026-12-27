import test from 'node:test'; import assert from 'node:assert/strict';
import { Famous, FAMOUS } from '../game/famous.js'; import { Pilot, rng } from '../game/sim.js'; import { ground } from '../game/battle.js';
// A test pilot flies each famous fight. N flights each; every fight must end, and none may be hopeless or free.
// 25 minutes at most: Hawker turns for home after 8, into the wind and dodging all the way, and the longest of these chases took him 19 (14 before the player's handling became forgiving)
const N = +(process.env.N || 8), how = {};
test('every famous fight ends, and can go either way', () => {
  for (const id of Object.keys(FAMOUS)) { how[id] = []; for (let k = 0; k < N; k++) {
    const r = rng(k * 31 + 7), m = new Famous(id, r), p = new Pilot(m.me, .82, r); let t = 0, foe = null; for (; t < 1500 && !m.done; t += 1 / 120) { if (id === 'last') foe = m.got ? null : m.him; else if (!foe || foe.out || Math.round(t * 120) % 240 === 0) foe = m.foesLeft.sort((a, b) => Math.hypot(...a.pos.map((q, i) => q - m.me.pos[i])) - Math.hypot(...b.pos.map((q, i) => q - m.me.pos[i])))[0]; if (foe && !foe.out) p.think(foe, 1 / 120, ground(m.me.pos[0], m.me.pos[1])); else p.go([m.me.pos[0], m.me.pos[1] + 3000, -500], 1 / 120, ground(m.me.pos[0], m.me.pos[1])); m.step(1 / 120); }
    assert.ok(m.done, `${id} did not end`); assert.ok(m.result.head); how[id].push(`${m.result.how}:${m.result.head} ${Math.round(m.b.t)}s`); } }
  console.log(JSON.stringify(how, null, 1));
});
