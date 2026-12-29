import test from 'node:test'; import assert from 'node:assert/strict';
import { Mission, SIXTY, fresh, settle } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js';
import { place } from '../game/command.js'; import { HOURS, compile, expect, fixed, may, settleUp, situation, usual, verdict, way, weigh } from '../game/planning.js'; import { rng } from '../game/sim.js';
const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23], chief = (war, k = 0) => { const s = fresh('Test'); s.rank = 3; s.day = place(war, war.vacancy); s.flights = 20 + k; s.sorties = k; return s; };
test('every campaign has five targets, inside the map, and the same ones each time you look', () => {
  for (const war of WARS) for (let k = 0; k < 6; k++) { const s = chief(war, k), a = situation(war, s), b = situation(war, s); assert.equal(a.targets.length, 5, war.id); assert.deepEqual(a.targets, b.targets); assert.ok(a.targets[a.wish]); assert.equal(a.beats.length, 3); for (const d of a.targets) for (const p of d.points) assert.ok(Math.abs(p[0] - a.mid) < 5600, `${war.id} ${d.kind} ${p[0] - a.mid}`); for (const h of a.beats) assert.equal(h.hours.length, 2); }
});
test('only a commander plans, and a day with a script of its own is left alone', () => { assert.ok(!may({ rank: 2 })); assert.ok(may({ rank: 3 })); assert.ok(fixed(CIRCUS.missions.find(d => d.act))); assert.ok(!fixed(SIXTY.missions[0])); });
test('the way, the hour and what is known decide what you meet', () => {
  const seen = { clear: 0, caught: 0 }; for (let k = 0; k < 12; k++) {
    const s = chief(SIXTY, k), sit = situation(SIXTY, s), base = { ...usual(SIXTY, s, sit), own: true };
    for (const hour of Object.keys(HOURS)) for (const route of ['straight', 'north', 'south']) { const p = { ...base, hour, route, way: route === 'straight' ? null : way(sit.targets[base.target], route, sit.dir) }, w = weigh(SIXTY, s, p, sit), d = compile(SIXTY, s, p, sit); assert.ok(expect(SIXTY, s, p, sit).length); assert.ok(d.packs.length <= 3); assert.equal(d.packs.filter(q => !q.wait).length, Math.min(2, w.met.length)); w.met.length ? seen.caught++ : seen.clear++; }
  } assert.ok(seen.clear > 20 && seen.caught > 20, JSON.stringify(seen));
  const s = chief(SIXTY), sit = situation(SIXTY, s), p = { ...usual(SIXTY, s, sit), own: true }, d = sit.targets[p.target], straight = [[d.points[0][0], -1900]];
  assert.ok(weigh(SIXTY, s, { ...p, hour: 'evening', way: straight }, sit).behind, 'east in the evening: the sun is behind you'); assert.ok(weigh(SIXTY, s, { ...p, hour: 'early', way: straight }, sit).blind, 'east early in the day: into the sun');
  s.edge = { know: 1 }; for (const b of situation(SIXTY, s).beats) { assert.ok(b.told); assert.ok(Math.hypot(b.at[0] - b.seen[0], b.at[1] - b.seen[1]) < 1); } s.edge = { fewer: 1 }; assert.equal(situation(SIXTY, s).beats.length, 2);
});
test('the same way at the same hour twice, and somebody waits', () => {
  const s = chief(SIXTY), sit = situation(SIXTY, s), p = { ...usual(SIXTY, s, sit), own: true }, d = compile(SIXTY, s, p, sit); assert.ok(!d.packs.some(q => q.wait)); settleUp(SIXTY, s, d, p, { ok: false }); assert.ok(compile(SIXTY, s, p, sit).packs.some(q => q.wait)); assert.ok(!compile(SIXTY, s, { ...p, hour: 'noon' }, sit).packs.some(q => q.wait));
});
test('a success helps the next two plans, and then no more', () => {
  const s = chief(SIXTY), day = { planned: true, kind: 'balloon', points: [[0, 1500]], hour: '' }; assert.ok(settleUp(SIXTY, s, day, {}, { ok: true })[0].includes('batteries')); assert.equal(s.edge.blind, 2); const quiet = { ...day, kind: 'patrol' }; settleUp(SIXTY, s, quiet, {}, { ok: false }); assert.equal(s.edge.blind, 1); settleUp(SIXTY, s, quiet, {}, { ok: false }); assert.ok(!s.edge.blind);
  settleUp(SIXTY, s, { ...day, kind: 'look', hour: 'evening' }, {}, { ok: true }); assert.ok(!s.edge.know, 'dark pictures tell nobody anything');
});
test('the way is flown point by point, on both sides, on a given day and on one of your own', () => {
  for (const war of [SIXTY, JASTA]) for (const own of [true, false]) {
    const s = chief(war), sit = situation(war, s), given = war.missions[s.day], d = own ? sit.targets[sit.wish] : given, p = { ...usual(war, s, sit), own, route: 'north', way: way(d, 'north', sit.dir) }, def = own ? compile(war, s, p, sit) : given, m = new Mission(def, rng(3), {}, true, 1, war, '', { men: [], orders: 'usual', height: 'as', way: p.way });
    assert.equal(m.way.length, 2); assert.match(m.order, /planned/); assert.ok(Math.abs(m.me.pos[0] - p.way[0][0]) < 60); const first = m.way[0]; assert.deepEqual(m.target.slice(0, 2), first.slice(0, 2)); m.me.pos = [first[0], first[1], -1300]; m.step(1 / 60); assert.equal(m.way.length, 1); assert.ok(m.extra > 0);
  }
  const m = new Mission(SIXTY.missions[3], rng(3), {}, true, 1, SIXTY, '', { men: [], orders: 'usual', height: 'as' }); assert.equal(m.way.length, 0); assert.equal(m.extra, 0);
});
test('afterwards it says how the plan held up, and the date does not move', () => {
  const s = chief(SIXTY), sit = situation(SIXTY, s), p = { ...usual(SIXTY, s, sit), own: true }, day = s.day, d = s.sortie = compile(SIXTY, s, p, sit), log = { packs: [{ told: false, met: true }], there: 90, first: { up: 420, t: 60 }, dry: false, ok: true }; assert.match(verdict(SIXTY, d, p, log).join(' '), /no report had mentioned.*400 m above.*1½ minutes/);
  settle(s, { fate: 'home', ok: true, claims: [], lost: [], sortie: d }, SIXTY); assert.equal(s.day, day); assert.equal(s.sortie, null); assert.equal(s.sorties, 1);
});
