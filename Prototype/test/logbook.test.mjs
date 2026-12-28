// The logbook without graphics: what is written, which moments are photographed, and what happens to the pictures of a flight that is undone
import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission, SIXTY, fresh, settle } from '../game/campaign.js';
import { JASTA } from '../game/jasta.js';
import { Pilot, TYPES, rng } from '../game/sim.js';
import { Tape } from '../game/recorder.js';
import { AUTO, adopt, caption, enter, highest, hours, lastWord, moments, remarks, totals } from '../game/logbook.js';
import { sorted } from '../game/album.js';

const home = { fate: 'home', ok: true, claims: [], lost: [], time: 1500 };
const fly = (s, r, war = SIXTY) => {
  const d = s.sortie || war.missions[s.day],
    was = { past: s.past.length, flights: s.flights },
    news = settle(s, r, war);
  return enter(s, war, d, r, was, news, { top: 2114 });
};
test('every flight is written down, with what it brought', () => {
  const s = fresh('Paul Marchand');
  const e = fly(s, { ...home, claims: [{ what: 'Albatros D.III', who: 'Festner', ok: true }, { what: 'D.F.W. C.V', ok: false }], lost: ['Hall'] });
  assert.equal(e.n, 1);
  assert.equal(e.top, 2110);
  assert.equal(e.min, 25);
  const t = remarks(e);
  assert.match(t, /Fires behind the line/);
  assert.match(t, /One Albatros D\.III, confirmed\. Festner, they tell me\./);
  assert.match(t, /One D\.F\.W\. C\.V claimed, nobody saw it\./);
  assert.match(t, /Hall did not come back\./);
  let won = [];
  for (let i = 0; i < 6; i++) won.push(...fly(s, home).won);
  assert.ok(won.includes('Flight Sergeant'), won.join());
  assert.equal(s.logbook.length, 7);
  assert.deepEqual(totals(s.logbook), { flights: 7, min: 175, sure: 1 });
  assert.equal(hours(175), '2 h 55');
  assert.ok(JSON.stringify(s.logbook).length < 7 * 600, 'small enough for a long career');
});
test('a man who is killed ends his book, and the next begins his own', () => {
  const s = fresh('Paul Marchand');
  fly(s, home);
  const e = fly(s, { ...home, fate: 'killed', ok: false });
  assert.equal(e.p, 0);
  assert.match(e.who, /Paul Marchand/);
  assert.match(lastWord(e), /Killed in action/);
  const f = fly(s, home);
  assert.equal(f.p, 1);
  assert.equal(f.n, 1);
});
test('a flight you sent others on is not yours, unless it brings you something', () => {
  const s = fresh();
  assert.equal(fly(s, { ...home, absent: true, leader: 'Hall' }), null);
});
test('an old career has its missions copied in, once', () => {
  const s = fresh();
  settle(s, home, SIXTY);
  settle(s, { ...home, fate: 'killed' }, SIXTY);
  settle(s, home, SIXTY);
  delete s.logbook;
  const l = adopt(s, SIXTY);
  assert.deepEqual(l.map(e => [e.p, e.n]), [[0, 1], [0, 2], [1, 1]]);
  assert.equal(adopt(s, SIXTY), l);
  assert.equal(adopt({}, SIXTY).length, 0);
});
test('the photographs are of real moments, in order, never more than three, and every one has words', () => {
  const kinds = {};
  for (const [war, id, seed] of [[JASTA, 6, 5], [SIXTY, 1, 6], [SIXTY, SIXTY.missions.findIndex(m => m.job === 'balloon'), 7], [JASTA, 2, 8]]) {
    const r = rng(seed), m = new Mission(war.missions[id], r, {}, false, 1, war), tape = new Tape(m), p = new Pilot(m.me, .8, r);
    for (let i = 0; i < 120 * 300 && !m.done; i++) {
      const foe = m.b.planes.find(q => q.side !== m.me.side && !q.out), bag = m.b.balloons.find(q => !q.out);
      if (foe) p.think(foe, 1 / 120, 60);
      else if (bag) { p.go(bag.pos, 1 / 120, 60); m.me.trigger = Math.hypot(...bag.pos.map((k, j) => k - m.me.pos[j])) < 350; }
      m.step(1 / 120); tape.note(m.b.take()); tape.step();
    }
    const t0 = performance.now(), l = moments(tape), ms = performance.now() - t0;
    assert.ok(l.length >= 1 && l.length <= AUTO, `${war.id} ${id}: ${l.length}`);
    assert.ok(ms < 60, `${ms} ms`);
    l.forEach((q, i) => {
      kinds[q.kind] = 1 + (kinds[q.kind] || 0);
      assert.ok(q.t >= 0 && q.t <= tape.length + .1 && (!i || q.t >= l[i - 1].t));
      const w = caption(q, tape, t => TYPES[t].name, []);
      assert.ok(w.length > 8 && !/undefined|null|NaN/.test(w), w);
    });
    const falls = tape.moments.filter(q => q.mine).length;
    assert.equal(l.filter(q => /fall|balloon/.test(q.kind)).length, Math.min(2, falls));
    assert.ok(highest(tape) > 500 && highest(tape) < 6000);
  }
  assert.ok(Object.keys(kinds).length >= 2, JSON.stringify(kinds));
});
test('pictures of a flight that was undone go, but never one the player took', () => {
  const l = [{ id: 1, book: 'sixty', flight: 'a' }, { id: 2, book: 'sixty', flight: 'b' }, { id: 3, book: 'sixty', flight: 'b', own: true }, { id: 4, book: 'jasta', flight: 'x' }, { id: 5, book: '', flight: '', own: true }];
  const q = sorted(l, 'sixty', new Set(['a']), 600);
  assert.deepEqual(q.gone, [2]);
  assert.deepEqual(q.loose.map(p => p.id), [3]);
  assert.deepEqual(sorted(l, 'sixty', new Set(['a', 'b']), 3).gone, [1, 2]);
});
test('two of one type, one claim confirmed: each photograph says its own', () => {
  const tape = { planes: [{ type: 'albatros' }, { type: 'nieuport' }, { type: 'nieuport' }], moments: [{ t: 90, mine: true, a: 2 }, { t: 40, mine: true, a: 1 }] },
    claims = [{ what: 'nieuport', ok: false }, { what: 'nieuport', ok: true }];
  assert.match(caption({ kind: 'fall', who: 1, t: 40 }, tape, t => t, claims), /Nobody else saw it/);
  assert.match(caption({ kind: 'fall', who: 2, t: 90 }, tape, t => t, claims), /Confirmed/);
});
