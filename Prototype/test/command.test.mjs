// The rules of command: who can fly, what an order does, and what happens to a squadron you do not fly with. Run with npm test
import test from 'node:test'; import assert from 'node:assert/strict';
import { Mission, SIXTY, fresh, settle } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js'; import { air } from '../game/sim.js';
import { COMMAND, WORN, errand, flown, muster, place, plan, pool, refill, report, tally, wanted } from '../game/command.js';
const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23], boss = (war, day = place(war, war.vacancy)) => { const s = fresh('Test'); s.rank = COMMAND; s.day = day; s.rep = 6; muster(s, war); return s; }, finish = g => { let q; do q = g.next(); while (!q.done); return q.value; };
const flight = (o = {}) => ({ fate: 'home', ok: true, claims: [], lost: [], others: 0, wards: null, time: 300, fired: 0, hits: 0, ...o });

test('every day of both wars has enough men, all alive, none twice, and a plan that can fly', () => {
  for (const war of WARS) for (let day = 0; day < war.missions.length; day++) { const s = boss(war, day), all = pool(s, war).map(m => m.name), p = plan(s, war); assert.ok(all.length >= 8, `${war.id} ${day}: ${all.length} men`); assert.equal(new Set(all).size, all.length); assert.ok(!all.includes('Richthofen')); assert.ok(p.men.length && p.men.length <= p.seats); assert.ok(p.men.every(m => all.includes(m) && !p.away.includes(m))); }
});
test('the dead stay dead, and new men are numbered, never named', () => {
  const s = boss(SIXTY), gone = pool(s, SIXTY)[0].name; tally(s, SIXTY, [gone], [gone]); muster(s, SIXTY); assert.ok(!pool(s, SIXTY).some(m => m.name === gone)); assert.ok(s.extra.every(m => /^New pilot \d+$/.test(m)));
});
test('flying wears men out and rest brings them back', () => {
  const s = boss(SIXTY), a = pool(s, SIXTY)[0].name, now = () => pool(s, SIXTY).find(m => m.name === a), first = now().skill; for (let i = 0; i < WORN + 2; i++) tally(s, SIXTY, [a], []); assert.ok(now().worn); assert.ok(now().skill < first); assert.ok(!plan(s, SIXTY).men.includes(a), 'the plan leaves a worn-out man at home'); for (let i = 0; i < 3; i++) tally(s, SIXTY, [], []); assert.ok(!now().worn); assert.ok(now().skill > first, 'and he has learnt something');
});
test('a flight leader who has done enough gets the squadron when the post falls vacant, not before', () => {
  for (const war of WARS) for (const [late, rank] of [[-3, 2], [2, 3]]) { const s = fresh('Test'); Object.assign(s, { rank: 2, grade: war.ladder.findIndex(q => q.post) - 1, mark: { flights: 5, good: 3 }, victories: 6, claims: 6, flights: 12, day: place(war, war.vacancy) + late }); settle(s, flight(), war); assert.equal(s.rank, rank, `${war.id} ${late}`); }
});
test('staying down brings you no flight and no victory, and the men still count', () => {
  const s = boss(JASTA), day = s.day, p = plan(s, JASTA), [leader, ...men] = p.men, r = finish(flown(Mission, JASTA.missions[day], JASTA, { leader, men, skill: {}, seed: 4 })); settle(s, { ...r, absent: true }, JASTA); assert.equal(s.day, day + 1); assert.equal(s.flights, 0); assert.equal(s.victories, 0); assert.equal(s.rank, COMMAND, 'a dead deputy does not end your career');
});
test('the second flight obeys, reports, and gives the same answer after a reload', () => {
  for (const war of WARS) { const s = boss(war), p = refill(s, war, { ...plan(s, war), second: 'escort' }), [leader, ...men] = p.away, wind = air.wind, fly = () => finish(flown(Mission, errand(war, s.day, 'escort'), war, { leader, men, skill: {}, seed: 11 })), a = fly(), b = fly(); assert.deepEqual({ ok: a.ok, lost: a.lost, all: a.all }, { ok: b.ok, lost: b.lost, all: b.all }); assert.equal(air.wind, wind, 'the wind of the mission on the screen is left alone'); const text = report(s, war, 'escort', wanted(s, war), a); assert.match(text, new RegExp(`^${leader.replace(/\./g, '\\.')}'s flight`)); assert.ok(a.lost.every(m => s.lost[m])); assert.equal(s.unit || 0, a.all.length); }
});
test('an order changes how far your men look for trouble', () => { const sees = orders => new Mission(SIXTY.missions[2], () => .5, {}, true, 1, SIXTY, '', { men: ['A', 'B'], orders, height: 'as', skill: {} }).b.brains[0].sees; assert.ok(sees('close') < sees('usual') && sees('usual') < sees('free')); });
