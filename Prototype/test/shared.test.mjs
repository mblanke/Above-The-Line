// Two people in one fight, on lines from very good to awful, and with a friend whose game sends rubbish
import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, TwoGames } from './twogames.mjs';
import { BIG, FLYABLE, Line, MOST, packSky, readSky, readWord, tidy } from '../game/friendly.js';
import { Shared, lay } from '../game/shared.js';
import { dist, rng } from '../game/sim.js';

const quantile = (l, q) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)];
// Flies it; gives back how far from the truth each saw the other, in metres
function flown(o, secs) {
  const g = new TwoGames(o),
    off = [];
  const done = g.go(secs, () => {
    const [a, b] = g.runs;
    if (g.t % 50 || !a.going || !b.going || a.over || b.over) return;
    for (const [mine, his] of [[a, b], [b, a]]) if (!mine.me.crashed) off.push(dist(mine.me.pos, his.friend.pos));
  });
  return { g, off, done, a: g.runs[0], b: g.runs[1] };
}

for (const [name, median, most] of [['home', 0.1, 0.5], ['town', 0.1, 0.5], ['ocean', 0.3, 1], ['awful', 0.5, 2]])
  test(`line "${name}": each sees the other where he is, and both games tell of the same fight`, () => {
    for (const mode of ['against', 'together']) {
      const { g, off, a, b } = flown({ line: LINES[name], seed: 3, plan: { mode, foes: 4, mates: mode === 'against' ? 2 : 1 } }, 120);
      assert.ok(off.length > 200 && quantile(off, 0.5) < median && quantile(off, 0.99) < most, `${mode}: median ${quantile(off, 0.5)}, 99 of 100 ${quantile(off, 0.99)} m`);
      assert.ok(Math.abs(a.b.t - b.b.t) < 1.5, `${a.b.t} ${b.b.t}`);
      assert.equal(a.over?.won, b.over?.won);
      for (const [i, p] of a.b.planes.entries()) if (Math.abs(a.b.t - b.b.t) < 0.2 && p.age > 1) assert.equal(p.type, b.b.planes[i].type);
      for (const n of g.bytes) assert.ok(n / a.b.t < 30000, `${n / a.b.t} bytes a second`);
    }
  });

test('duels end, and the one who won is told so', () => {
  let ended = 0;
  for (const seed of [2, 5, 10]) {
    const { done, a, b } = flown({ seed, plan: { mode: 'against' } }, 400);
    if (!done) continue;
    ended++;
    assert.equal(a.over.won, b.over.won);
    const won = [a.report().head, b.report().head].sort();
    if (a.over.won !== 'none') assert.deepEqual(won.map(h => h === 'You won').sort(), [false, true]);
  }
  assert.ok(ended >= 1);
});

test('a slow computer and a fast one fly the same fight', () => {
  const { off, a, b } = flown({ fps: [24, 144], seed: 4, plan: { mode: 'against' } }, 60);
  assert.ok(quantile(off, 0.99) < 5, String(quantile(off, 0.99)));
  assert.ok(Math.abs(a.b.t - b.b.t) < 1);
});

test('a pause stops both, and leaving ends it for both', () => {
  const g = new TwoGames({ seed: 3 });
  g.go(10);
  const [a, b] = g.runs;
  a.hold(true);
  g.ends[0].stopped = true;
  g.go(1);
  const t = b.b.t;
  g.go(5);
  assert.equal(b.b.t, t);
  assert.match(b.order, /Anna has stopped/);
  a.hold(false);
  g.ends[0].stopped = false;
  g.go(5);
  assert.ok(b.b.t > t + 4);
  a.abandon();
  g.go(4);
  assert.equal(b.over.why, 'quit');
  assert.equal(b.report().head, 'Broken off');
  assert.ok(b.done);
});

test('games of different versions do not fly together', () => {
  const g = new TwoGames({ seed: 3 });
  g.runs[0].sum++;
  g.go(5);
  assert.equal(g.runs[1].report().head, 'Not the same game');
  assert.equal(g.runs[0].report().head, 'Not the same game');
  assert.ok(g.runs.every(r => r.done && !r.b.t));
});

test('whatever is chosen fits the packet and the two agree on it', () => {
  for (const mode of ['against', 'together'])
    for (const [foes, mates] of [[8, 3], [1, 0]]) {
      const g = new TwoGames({ plan: { mode, foes, mates }, host: FLYABLE[0], guest: FLYABLE.at(-1) }),
        [a, b] = g.runs;
      assert.equal(a.sum, b.sum);
      assert.ok(a.b.planes.length <= MOST);
      assert.ok(packSky(a.b.planes, () => true, 1).length < BIG - 100);
      assert.equal(a.me, a.b.planes[b.b.planes.indexOf(b.friend)]);
    }
});

test('a friend whose game sends rubbish cannot break mine', () => {
  const dice = rng(8);
  const g = new TwoGames({
    seed: 6,
    plan: { mode: 'together', foes: 3 },
    spoil: b => {
      if (dice() < 0.5) return b;
      if (dice() < 0.2) return b.slice(0, Math.floor(dice() * b.length));
      for (let n = 1 + dice() * 12; n > 0; n--) b[Math.floor(dice() * b.length)] = Math.floor(dice() * 256);
      return b;
    },
  });
  const [a] = g.runs;
  g.go(60);
  const fine = p => [...p.pos, ...p.v, ...p.q, ...Object.values(p.hp), p.speed, p.throttle].every(Number.isFinite);
  assert.ok(a.b.planes.every(fine));
  assert.ok(a.going);
});

test('bytes and words of any kind are dropped or put right', () => {
  const dice = rng(9);
  let heard = 0;
  const line = new Line({ send() {}, hear: () => heard++, sky: b => readSky(b), host: true, now: () => 1e4 });
  for (let i = 0; i < 20000; i++) line.take(Uint8Array.from({ length: Math.floor(dice() * 300) }, () => dice() * 256));
  assert.ok(line.early.size <= 300);
  for (const w of [null, 7, 'x', [], {}, { k: 'constructor' }, { k: '__proto__' }, { k: 'hit' }, { k: 'hit', u: [1, 2, NaN], v: [0, 0, 0] }, { k: 'hit', u: [1e9, 0, 0], v: [0, 0, 0] }]) assert.equal(readWord(w), null);
  const p = readWord({ k: 'start', id: 1e99, seed: 'a', host: 'gotha', guest: '__proto__', plan: { foes: 1e9, mates: -4, foe: 'x', place: '<img>', hour: {} } });
  assert.deepEqual([p.host, p.guest, p.plan.foes, p.plan.mates, p.id], ['camel', 'camel', 8, 0, 1e9]);
  assert.deepEqual(tidy({ ...p.plan }), p.plan);
  const me = readWord({ k: 'me', name: '<b>Tom</b>\u202e\n' + 'x'.repeat(900), mine: 'zeppelin' });
  assert.ok(me.name.length < 60 && !/[<>\n\u202e]/.test(me.name), me.name);
  lay(p.plan, p.host, p.guest);
});

test('the friend can hurt me only as fast as guns fire, and only what is mine', () => {
  const g = new TwoGames({ seed: 6, plan: { mode: 'together', foes: 3 } }),
    [a, b] = g.runs;
  g.go(5);
  let done = 0;
  const harm = b.harm;
  b.harm = (...x) => (done++, harm(...x));
  const hit = { k: 'hit', id: 1, body: true, x: -0.5, u: [0, 0, 0], v: [0, 0, 0] },
    i = b.b.planes.indexOf(b.me),
    foe = b.b.planes.indexOf(b.enemies[0]);
  for (let k = 0; k < 500; k++) b.hear({ ...hit, a: k % 2 ? foe : 200, by: foe }); // his own aircraft to look after, and nobody's
  b.step(1 / 120);
  assert.equal(done, 0);
  for (let k = 0; k < 500; k++) b.hear({ ...hit, a: i, by: foe });
  b.step(1 / 120);
  assert.ok(done > 0 && done <= 60, String(done));
  assert.ok(a.going);
});
