// The made-up patrols: they count for rank, never move the date, kill no real man, stay on the map and can be won. Old saved careers go on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Mission, SIXTY, fresh, settle } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js';
import { board, patrol, today } from '../game/patrols.js'; import { ahead } from '../game/ranks.js'; import { flown, muster, tally } from '../game/command.js'; import { front } from '../game/country.js';
const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23], win = (sortie, more = {}) => ({ fate: 'home', ok: true, claims: [{ what: 'Albatros D.III', ok: true }], lost: [], wards: null, sortie, ...more });

test('three patrols a day, the same until one is flown, all labelled as made up and on the map', () => {
  for (const war of WARS) for (let day = 0; day <= war.missions.length; day++) for (const rank of [0, 2, 3]) {
    const s = fresh('Test'); s.day = day; s.rank = rank; const l = board(war, s); assert.deepEqual(board(war, s), l); assert.equal(new Set(l.map(d => d.kind)).size, 3);
    for (const d of l) { assert.equal(d.tag, 'made'); assert.ok(d.made && d.flight.length && !d.src.length); for (const f of d.foes) assert.equal(f[1], '', 'no enemy with a name'); for (const [n, e] of [...d.points, d.foeAt]) { assert.ok(Math.abs(n) < 14000, `${war.id} ${d.kind} ${n}`); assert.ok(e > -4000 && e < 9000); } assert.doesNotThrow(() => JSON.parse(JSON.stringify(d))); }
    s.sorties = 1; assert.notDeepEqual(board(war, s), l);
  }
});
test('patrols alone take a new pilot to flight commander, and the date does not move', () => {
  for (const war of WARS) { const s = fresh('Test'), day = s.day; for (let i = 0; i < 12; i++) { s.sortie = board(war, s)[0]; assert.equal(today(war, s), s.sortie); settle(s, win(s.sortie), war); assert.equal(s.sortie, null); } assert.equal(s.rank, 2); assert.equal(s.day, day); assert.equal(s.flights, 12); assert.equal(s.victories, 12); assert.equal(s.log.length, 0); assert.ok(s.medals.length); assert.match(ahead(s, war), /Next: .*(You need|post is free from)/); assert.equal(today(war, s), war.missions[day]); }
});
test('no real man dies in a made-up patrol: he rests, and is fit again after others have flown', () => {
  const s = fresh('Test'); muster(s, SIXTY); s.sortie = board(SIXTY, s)[0]; const m = s.sortie.flight[0], d = s.sortie; settle(s, win(d, { lost: [m] }), SIXTY); tally(s, SIXTY, d.flight, [m], [], true); assert.equal(s.lost[m], undefined); assert.ok(s.men[m].tired >= 3); assert.ok(!board(SIXTY, s).some(q => q.flight.includes(m))); for (let i = 0; i < 2; i++) tally(s, SIXTY, [], []); assert.ok(s.men[m].tired < 3);
});
test('wounded keeps everything; one life starts again', () => {
  const s = fresh('Test'); for (let i = 0; i < 3; i++) settle(s, win(null)); const v = s.victories; settle(s, win(null, { fate: 'wounded', claims: [] })); assert.equal(s.victories, v); assert.ok(s.grade >= 1); assert.equal(s.past.length, 0); settle(s, win(null, { fate: 'killed' })); assert.equal(s.rank, 0); assert.equal(s.grade, 0); assert.equal(s.past.length, 1);
});
test('a career saved before patrols existed goes on', () => {
  const s = JSON.parse('{"v":1,"name":"Test","rank":1,"day":4,"victories":2,"claims":3,"flights":4,"medals":[],"lost":{"Cock":"bower"},"past":[],"log":[],"rep":3}'); assert.equal(today(SIXTY, s), SIXTY.missions[4]); assert.match(ahead(s, SIXTY), /^Next: Captain\. You need/); const d = board(SIXTY, s)[0]; assert.ok(!d.flight.includes('Cock')); for (let i = 0; i < 4; i++) settle(s, win(d)); settle(s, win(null)); assert.equal(s.rank, 2); assert.equal(s.day, 5);
});
test('one patrol of each kind, flown by a stand-in to its end', () => {
  for (const kind of ['patrol', 'escort', 'intercept', 'balloon', 'look', 'strafe']) { const s = fresh('Test'); s.day = 5; const d = patrol(SIXTY, s, kind, 77); assert.ok(front(d.points[0][0]) !== undefined); const [leader, ...men] = d.flight, it = flown(Mission, d, SIXTY, { leader, men, skill: {}, seed: 4 }); let q, t = 0; do { q = it.next(); if (!q.done) t = q.value; } while (!q.done); assert.ok(t < 918, `${kind} got stuck`); assert.ok(q.value.fate); }
});
