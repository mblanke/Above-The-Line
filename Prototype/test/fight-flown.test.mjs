// Whole fights from the fight builder, flown by a stand-in (about a minute)
import test from 'node:test'; import assert from 'node:assert/strict';
import { Fight, START } from '../game/fight.js'; import { Pilot, dist, rng } from '../game/sim.js'; import { ground } from '../game/battle.js';
// A stand-in flies the fight until it ends. After 15 minutes he has had enough and flies away, which must end it too
function fly(plan, seed, limit = 600) {
  const r = rng(seed), m = new Fight(plan, r), p = new Pilot(m.me, .75, r), took = performance.now(); let foe = null, low = 1e9; for (let i = 0; i < limit * 120 && !m.done; i++) { if (i % 120 === 0 || foe?.out || foe?.left) foe = m.foesLeft.sort((a, b) => dist(a.pos, m.me.pos) - dist(b.pos, m.me.pos))[0]; const g = ground(m.me.pos[0], m.me.pos[1]); if (m.told || m.b.t > 900) p.go([m.me.pos[0], m.me.pos[1] - 3000, m.me.pos[2]], 1 / 120, g); else if (foe) p.think(foe, 1 / 120, g); else p.go([m.me.pos[0], m.me.pos[1] + 500, -1500], 1 / 120, g); m.step(1 / 120); m.b.take(); if (i === 0) low = Math.min(...m.b.planes.map(a => a.alt - ground(a.pos[0], a.pos[1]))); }
  return { m, low, ms: (performance.now() - took) / m.b.t };
}
test('fights end, with a report that adds up', () => {
  const plans = [START, { ...START, theirs: [{ type: 'dfw', n: 2, skill: '.6' }], start: 'hunt' }, { ...START, mine: 'albatros_d3', ours: [{ type: 'albatros_d3', n: 3, skill: '.97' }], theirs: [{ type: 'be2c', n: 2, skill: '.25' }, { type: 'fe2b', n: 2, skill: '.6' }], height: '1300' }, { ...START, ours: [{ type: 'camel', n: 5, skill: '.97' }], theirs: [{ type: 'albatros_d2', n: 1, skill: '.25' }], waves: '3' }], how = [];
  for (const [i, p] of plans.entries()) for (let s = 0; s < 3; s++) { const { m } = fly(p, 40 + s + i * 9, 1200), r = m.report(); assert.ok(m.done, `plan ${i} seed ${s} still going after 20 minutes, ${m.foesLeft.length} left`); assert.ok(r.rows.length); if (!m.me.crashed) assert.equal(m.wave, m.waves); how.push(`${i}: ${m.me.crashed ? 'down, ' + m.me.cause : r.text} ${Math.round(m.b.t)} s`); } console.log(how.join('\n'));
  assert.ok(how.some(h => !/down,/.test(h)), 'nobody ever won');
});
// Two against one, veterans hit you about as often as aces do (18.5 and 18.1 a minute here): only one against one are aces clearly better, which sim.test.mjs checks.
// What this page has to get right is that the choice reaches the pilots. 48 fights a level: with 24, the same handling gave anything from 1.8 to 5.1 hits a minute from green pilots
// The stand-in gives up after 15 minutes. A lone pursuer can then take over five minutes to be shaken off, low down in snow, hence 25 minutes
test('fights at night and in bad weather end too', () => {
  const how = []; for (const [hour, weather, height] of [['night', 'clear', '1300'], ['dark', 'clear', '1300'], ['noon', 'rain', '1300'], ['dusk', 'snow', '500'], ['morning', 'fog', '500'], ['evening', 'storm', '4000']]) { const { m } = fly({ ...START, hour, weather, height }, 70, 1500); how.push(`${hour} ${weather}: ${m.me.crashed ? 'down, ' + m.me.cause : m.report().text} ${Math.round(m.b.t)} s, ${m.b.planes.reduce((n, a) => n + a.hitsMade, 0)} hits`); assert.ok(m.done, how.at(-1)); } console.log(how.join('\n'));
});
test('green pilots are a far gentler fight than veterans or aces', () => {
  const N = 48, hits = skill => { let n = 0, t = 0; for (let s = 0; s < N; s++) { const { m } = fly({ ...START, ours: [], theirs: [{ type: 'dr1', n: 2, skill }] }, 300 + s, 240); n += m.enemies.reduce((k, a) => k + a.hitsMade, 0); t += m.b.t; } return n / t * 60; }, l = ['.25', '.6', '.97'].map(hits); console.log(`hits you take in a minute, alone against two: green ${l[0].toFixed(1)}, veterans ${l[1].toFixed(1)}, aces ${l[2].toFixed(1)}`); assert.ok(Math.min(l[1], l[2]) > l[0] * 2);
});
test('twelve against twelve is worked out faster than it is flown', () => { const { ms } = fly({ ...START, ours: [{ type: 'camel', n: 11, skill: '.6' }], theirs: [{ type: 'd7', n: 12, skill: '.6' }] }, 9, 40); console.log(`${ms.toFixed(0)} ms of work for each second of a 24-aircraft fight`); assert.ok(ms < 500); });
