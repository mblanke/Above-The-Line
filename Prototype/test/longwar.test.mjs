// The long war: every day can be flown, nothing ever ends or gets stuck, where you fly matters, and saved careers go on. TELL=1 prints how the wars went
import test from 'node:test'; import assert from 'node:assert/strict';
import { LONG_A, LONG_C, SECTORS, SHIPS, chance, date, pick, reward, sectorOf, threat } from '../game/longwar.js'; import { fresh, settle, Mission, SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js';
import { flown, muster, pool, tally } from '../game/command.js'; import { christen, flight, aftermath } from '../game/rivals.js'; import { compile, situation, usual } from '../game/planning.js'; import { missing, title } from '../game/ranks.js'; import { TYPES, rng } from '../game/sim.js';
const WARS = [LONG_A, LONG_C], begin = (C, k = 1) => { const s = fresh('Test'); s.salt = k; C.follow(s); s.front.seed = k * 1000; s.front.orders = []; C.key = ''; C.follow(s); return s; };
// One flight with dice for the result
function day(C, s, r, p, choose = () => 0, more = {}) {
  C.follow(s); pick(C, s, choose(r)); const d = flight(C, s), ok = r() < p, res = { fate: r() < .15 ? 'wounded' : 'home', ok, claims: r() < p * .5 ? [{ what: 'x', ok: true }] : [], life: { foes: [], saved: [], helped: [], men: r() < .4 ? { A: 1 } : {} }, lost: d.flight.filter(() => r() < .1), wards: null, sortie: null, ...more };
  settle(s, res, C); tally(s, C, d.flight, res.lost); const says = C.turn(s, res, d); christen(s, C, d.date); muster(s, C); if (s.front.offer) reward(C, s, ['machines', 'men', 'rest'][r() * 3 | 0]); return { d, says };
}
test('two hundred flights and no end: three orders every day, on the map, with men and aircraft that exist', () => {
  for (const C of WARS) { const s = begin(C, 5), r = rng(5); for (let i = 0; i < 200; i++) {
    C.follow(s); assert.equal(C.missions.length, s.day + 1); assert.equal(s.front.turn, s.day); assert.equal(s.front.orders.length, 3);
    for (const d of s.front.orders) { assert.equal(d.tag, 'made'); assert.equal(d.sector, sectorOf(d.points[0][0])); assert.ok(d.stake && d.title && d.where && d.date === date(i)); assert.ok(TYPES[d.ride]); for (const f of d.foes) { assert.ok(TYPES[f[0]], f[0]); assert.ok(f[2] > .2 && f[2] <= .85); } if (!d.duel) { assert.ok(d.flight.length); for (const m of d.flight) assert.ok(!s.lost[m], m); } for (const [n] of [...d.points, d.foeAt]) assert.ok(Math.abs(n) < 14000); }
    assert.equal(new Set(s.front.orders.map(d => d.sector)).size, 3, 'each at another piece of the front'); assert.ok(pool(s, C).length >= 6); for (const h of s.front.hold) assert.ok(h >= -5 && h <= 5); assert.ok(s.front.foe >= 0 && s.front.foe <= 10 && s.front.stock >= 1); assert.ok(threat(C, s.front) && chance(s.front)); assert.doesNotMatch(JSON.stringify(s.front.news) + JSON.stringify(s.front.orders), /undefined|NaN/);
    day(C, s, r, .6, q => q() * 3 | 0); }
    assert.equal(s.day, 200); assert.ok(JSON.stringify(s).length < 90000, 'the saved war stays small'); assert.equal(missing(s, C), null, title(s, C)); assert.deepEqual(s.front.had, SHIPS[C.side].map(q => q[0])); }
});
test('the choice matters: whoever goes where it counts wins clearly more, and a poor pilot still wins some', () => {
  const run = (C, p, choose) => { let w = 0, n = 0; for (let k = 1; k <= 4; k++) { const s = begin(C, k), r = rng(k * 7); for (let i = 0; i < 90; i++) day(C, s, r, p, choose); w += s.front.won; n += s.front.won + s.front.lost; } return w / n; };
  for (const C of WARS) { const there = run(C, .85, () => 0), away = run(C, .85, r => 1 + (r() * 2 | 0)), poor = run(C, .55, () => 0); if (process.env.TELL) console.log(C.id, there.toFixed(2), away.toFixed(2), poor.toFixed(2)); assert.ok(there > away + .1, `${there} ${away}`); assert.ok(poor > .25, `${poor}`); }
});
test('the war is plain data, the same after it is saved and read again, and the historical campaigns do not know about it', () => {
  for (const C of WARS) { const s = begin(C, 3), r = rng(3); for (let i = 0; i < 9; i++) day(C, s, r, .6); const a = JSON.stringify(s.front), q = JSON.parse(JSON.stringify(s)); C.follow(q); assert.equal(JSON.stringify(q.front), a); assert.deepEqual(flight(C, q), flight(C, s)); }
  assert.ok(!SIXTY.endless && !JASTA.endless); assert.equal(SIXTY.missions.length, 21); const s = fresh('Test'); settle(s, { fate: 'home', ok: true, claims: [], lost: [], sortie: { made: true, date: 'x' } }); assert.equal(s.day, 0); assert.equal(s.front, undefined);
});
test('a flight you planned yourself counts like an order, and the men lost on it are gone', () => {
  for (const C of WARS) { const s = begin(C, 4); s.rank = 3; delete s.grade; C.follow(s); muster(s, C); const q = situation(C, s), d = compile(C, s, { ...usual(C, s, q), own: true }, q); s.sortie = d; assert.equal(d.date, date(0)); assert.equal(d.ride, C.type); const m = d.flight[0], res = { fate: 'home', ok: true, claims: [], lost: [m], sortie: d }; const at = sectorOf(d.points[0][0]), before = s.front.hold[at]; settle(s, res, C); tally(s, C, d.flight, [m], [], true); C.turn(s, res, d); assert.equal(s.day, 1); assert.equal(s.front.turn, 1); assert.equal(s.lost[m], 'd0'); assert.ok(s.front.hold[at] > before - .1); }
});
test('arriving as a leader or a commander works too', () => { for (const C of WARS) for (const rank of [2, 3]) { const s = begin(C, 2); s.rank = rank; delete s.grade; assert.ok(title(s, C)); assert.equal(C.ladder[s.grade].level, rank); } });
test('one life: another pilot takes over and the war goes on where it was', () => { const s = begin(LONG_A, 6), r = rng(6); for (let i = 0; i < 6; i++) day(LONG_A, s, r, .7); const turn = s.front.turn; day(LONG_A, s, r, 1, () => 0, { fate: 'killed' }); assert.ok(s.heir); assert.equal(s.front.turn, turn + 1); assert.equal(s.rank, 0); });
test('orders flown by a stand-in to the end, and the rest of the game can work with the result', () => {
  for (const C of WARS) { const s = begin(C, 2); for (let i = 0; i < 3; i++) { C.follow(s); pick(C, s, i); const d = flight(C, s), [leader, ...men] = d.flight, it = flown(Mission, d, C, { leader, men, skill: {}, seed: 4 + i }); let q, t = 0; do { q = it.next(); if (!q.done) t = q.value; } while (!q.done); assert.ok(t < 918, `${d.kind} got stuck`); settle(s, q.value, C); aftermath(s, C, q.value, d); tally(s, C, d.flight, q.value.lost); C.turn(s, q.value, d); } assert.equal(s.day, 3); }
});
