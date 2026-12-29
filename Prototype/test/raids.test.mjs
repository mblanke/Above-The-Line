import test from 'node:test'; import assert from 'node:assert/strict';
import { Raid, RAIDS } from '../game/raids.js'; import { rng } from '../game/sim.js'; import { front } from '../game/battle.js'; import { NightPilot } from './nightpilot.mjs'; import { Airship } from '../game/raiders.js'; import { Tape, Replay } from '../game/recorder.js';
const N = +(process.env.N || 3), DT = 1 / 120;
const fly = (id, seed, o) => { const r = rng(seed * 31 + 7), m = new Raid(id, r), p = new NightPilot(m, r, o), n = {}; let t = 0; for (; t < 1200 && !m.done; t += DT) { p.step(DT); m.step(DT); for (const e of m.b.take()) n[e.kind] = (n[e.kind] || 0) + 1; } return { m, n, t }; };
test('every raid ends with a result', () => {
  const how = {}; for (const id of Object.keys(RAIDS)) { how[id] = []; for (let k = 0; k < N; k++) { const { m, n } = fly(id, k); assert.ok(m.done, `${id} did not end`); assert.ok(m.result.head); how[id].push(`${m.result.how}: ${m.result.head} ${Math.round(m.b.t)} s, ${m.me.hitsMade} hits, ${n.bomb || 0} bombs, ${m.me.cause}`); } }
  console.log(JSON.stringify(how, null, 1));
});
test('a drum into one place lights an airship far oftener than the same drum spread along her', () => {
  const lit = (type, one, rand) => { const s = new Airship(type, [0, 0, 3000], 0); for (let i = 0; i < 60; i++) { s.hit(s.at([one ? -40 + rand() * 6 : (i / 60 - .5) * s.L * .8, 0, 0]), rand); s.step(.11); } return s.burning > 0; };
  for (const type of ['sl11', 'l31']) { const r = rng(3), n = one => { let k = 0; for (let i = 0; i < 100; i++) k += lit(type, one, r); return k; }, one = n(true), all = n(false); console.log(`${type}: alight after 60 hits, ${one} of 100 in one place, ${all} of 100 spread`); assert.ok(one > 60 && all < 15, `${type} ${one} ${all}`); }
});
test('a raid plays back as it was flown, with its airship, its lights and its fire', () => {
  for (const id of ['l31', 'night']) {
    const r = rng(9), m = new Raid(id, r), p = new NightPilot(m, r), tape = new Tape(m), seen = []; for (let i = 0; i < 120 * 170 && !m.done; i++) { if (id === 'l31' && i === 120 * 60) m.her.light(-50); p.step(DT); m.step(DT); tape.note(m.b.take()); tape.step(); if (i % 1200 === 600) seen.push({ t: tape.now, planes: m.b.planes.map(q => [...q.pos]), ship: m.her && [...m.her.pos, m.her.burning], el: m.b.lamps.map(l => l.el) }); }
    const film = new Replay(tape); for (const s of seen) { film.seek(s.t); s.planes.forEach((at, j) => assert.ok(Math.hypot(...at.map((k, n) => k - film.all[j].pos[n])) < .6, `${id} aircraft ${j} at ${s.t}`)); if (s.ship) { const q = film.b.ships[0]; assert.ok(Math.hypot(...[0, 1, 2].map(n => s.ship[n] - q.pos[n])) < 1); assert.ok(Math.abs(q.burning - s.ship[3]) < .2); } s.el.forEach((el, j) => assert.ok(Math.abs(el - film.b.lamps[j].el) < .05)); assert.ok(film.b.planes.every(q => Number.isFinite(q.lit))); }
  }
});
test('a bomber that nobody attacks bombs, turns and flies home', () => {
  for (const id of ['wickford', 'giant']) { const m = new Raid(id, rng(4)), a = m.prey[0]; m.b.planes = [a]; m.b.batteries = []; const low = Math.min(a.alt, ...a.brain.route.map(p => p[2])); let t = 0; for (; t < 1500 && a.pos[1] < front(a.pos[0]) + 700; t += DT) m.b.step(DT); console.log(`${id}: home after ${Math.round(t)} s at ${Math.round(a.alt)} m, meant to be no lower than ${Math.round(low)} m`); assert.ok(t < 1500 && !a.crashed, `${id} never got home`); assert.ok(a.alt > low - 250, `${id} sank to ${Math.round(a.alt)} m`); }
});
test('a night flier who has lost a wing comes down and the raid ends', () => {
  const r = rng(7), m = new Raid('night', r), p = new NightPilot(m, r), a = m.me; for (let t = 0; t < 20; t += DT) { p.step(DT); m.step(DT); } a.snap(1, 'Collided in the air', 'cut'); let t = 0; for (; t < 1200 && !m.done; t += DT) { p.step(DT); m.step(DT); }
  console.log(`down after ${Math.round(t)} s: ${m.result.head}`); assert.ok(m.done && a.crashed, `still up at ${Math.round(a.alt)} m`); assert.equal(m.order, 'Bring her down'); assert.ok(t < 300, 'flown on with the engine running, instead of brought down');
});
test('a crippled raider that wanders about in the dark does not hold up the night', () => {
  const r = rng(5), m = new Raid('night', r), p = m.me; let t = 0, bombed = 0; m.b.batteries = []; m.b.brains.filter(b => b.ac.side === 'A').forEach(b => b.ac.crashed = true);
  for (; t < 1300 && !m.done; t += DT) { m.step(DT); p.pos = [-9000, -9000, -2500]; p.v = [40, 0, 0]; p.q = [1, 0, 0, 0]; p.w = [0, 0, 0]; for (const a of m.prey) if (!a.brain.route.some(k => k[3] === 'bombs') && !a.load) { bombed ||= t; a.brain.route = [[a.pos[0] - 3000, a.pos[1] - 100, a.alt]]; } }
  console.log(`last word after ${Math.round(t)} s, first bombs gone at ${Math.round(bombed)} s: ${m.result?.head}, ${m.result?.text}`); assert.ok(bombed && m.done, 'the night did not end'); assert.match(m.result.text, /dark has the rest/);
});
