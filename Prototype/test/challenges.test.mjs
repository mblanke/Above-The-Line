// The challenges: the course can be flown, the scores and medals add up, and each one ends
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, GATE, challenge, clock, course, medalOf, wave } from '../game/challenges.js';
import { enter, tidy } from '../game/arcade.js';
import { rng } from '../game/sim.js';
import { fly } from './challenges.mjs';

test('the gates follow the river, with bends an aeroplane can take', () => {
  const G = course();
  assert.ok(G.length >= 12 && G.length <= 20, `${G.length} gates`);
  for (let i = 1; i < G.length; i++) {
    const [a, b] = [G[i - 1], G[i]],
      far = Math.hypot(b.n - a.n, b.e - a.e),
      turn = Math.abs(Math.atan2(Math.sin(b.psi - a.psi), Math.cos(b.psi - a.psi)));
    assert.ok(far > 300 && far < 520, `gate ${i} is ${far} m on`);
    // at 190 km/h and 45 degrees of bank a circle has a radius of 285 m
    assert.ok(turn < far / 285, `gate ${i} turns ${turn}`);
  }
});
test('a stand-in finishes the race, and a missed gate costs three seconds', () => {
  const r = fly('race', 0.8, 3, 200);
  assert.ok(r.score > 60 && r.missed === 0, `${r.score}, ${r.missed} missed`);
  assert.equal(medalOf('race', r.score), 0);
  const q = challenge('race', { rand: rng(1) }),
    g = q.gates[0];
  q.me.pos = [g.n - Math.sin(g.psi) * 90, g.e + Math.cos(g.psi) * 90, -(g.base + 20)];
  q.step(1 / 120);
  assert.equal(q.missed, 1);
  assert.ok(Math.abs(q.time - GATE.late) < 0.1);
});
test('the balloons can all be burnt, and it takes six', () => {
  const r = fly('balloons', 0.95, 100, 400);
  assert.ok(r.score > 60, `score ${r.score}`);
  assert.equal(r.splits.length, 6);
});
test('ninety seconds of toy balloons', () => {
  const r = fly('gunnery', 0.95, 100, 200);
  assert.ok(r.done && r.b.t < 100);
  assert.ok(r.points >= r.burst * 10 && r.score === r.points);
});
test('the waves grow, and coming down ends it with the points you have', () => {
  for (let k = 2; k < 15; k++) assert.ok(wave(k).n >= wave(k - 1).n && wave(k).skill >= wave(k - 1).skill && wave(k).skill <= 0.95);
  const r = challenge('waves', { rand: rng(5) });
  for (let i = 0; i < 400; i++) r.step(1 / 120);
  assert.equal(r.men.length, 1);
  // badly hit, he goes down at once, and it counts as yours
  const a = r.men[0];
  a.hp.engine = 0.2;
  r.b.guns.damage(a, true, 0.8, r.me);
  assert.ok(a.dead);
  r.men[0].creditTo = r.me;
  r.step(1 / 120);
  assert.ok(r.points > 100 && !r.men);
  r.me.kill('Test');
  r.step(1 / 120);
  assert.equal(r.score, r.points);
});
test('scores are kept in order, five of them, and rubbish is thrown out', () => {
  const b = tidy({ race: { list: [120, 'x', null, 110], splits: 'no' }, waves: 7 });
  assert.deepEqual(b.race, { list: [110, 120], splits: null });
  assert.equal(enter(b, 'race', 100, [1, 2]), 0);
  assert.deepEqual(b.race.splits, [1, 2]);
  assert.equal(enter(b, 'race', 115), 2);
  enter(b, 'race', 130);
  assert.equal(enter(b, 'race', 140), -1);
  assert.equal(enter(b, 'race', null), -1);
  assert.equal(enter(b, 'waves', 0), -1);
  enter(b, 'waves', 300);
  assert.equal(enter(b, 'waves', 900), 0);
  assert.equal(clock(83.44), '1:23.4');
  assert.equal(clock(119.97), '2:00.0');
  for (const id in CHALLENGES)
    assert.deepEqual(
      CHALLENGES[id].medals.map(m => medalOf(id, m)),
      [0, 1, 2],
    );
});
