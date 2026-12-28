import test from 'node:test'; import assert from 'node:assert/strict'; import { Smooth } from '../game/smooth.js';
test('an even flight and one with a stop read differently', () => {
  const s = new Smooth(); for (let i = 0; i < 1200; i++) s.note(16.7, 5); let l = s.line({ how: 'x' }); assert.deepEqual([l.middle, l.most, l.over20, l.own, l.how, l.worst], [17, 17, 0, 5, 'x', '']);
  s.note(140, 120); s.note(30, 4); l = s.line(); assert.deepEqual(l.worst, '140/120@20 30/4@20'); assert.deepEqual([l.over20, l.over34, l.over50], [2, 1, 1]);
  assert.equal(s.clear().line(), null);
});
test('a sleeping computer is no choppy flight, and the line stays small', () => { const s = new Smooth(); s.note(9e5); assert.equal(s.away, 1); for (let i = 0; i < 9000; i++) s.note(20 + i % 300, 3); assert.ok(JSON.stringify(s.line()).length < 1000); assert.equal(s.worst.length, 6); assert.ok(Object.values(s.line()).every(v => typeof v !== 'object')); });
