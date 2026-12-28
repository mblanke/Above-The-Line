import test from 'node:test';
import assert from 'node:assert/strict';
import { Solids } from '../game/solid.js';
import { lines, speak, windFrom, sir } from '../game/talk.js';

const R = 0.28,
  room = () => {
    // six metres by four, with a door a metre wide in the wall at z = 2
    const s = new Solids();
    s.line(-3, -2, 3, -2);
    s.line(-3, -2, -3, 2);
    s.line(3, -2, 3, 2);
    s.line(-3, 2, -0.5, 2);
    s.line(0.5, 2, 3, 2);
    return s;
  };
test('nobody gets through a wall, at any angle or speed', () => {
  const s = room();
  for (let a = 0; a < 360; a += 7) {
    if (Math.abs(a - 90) < 25) continue; // that way is the door
    let x = 0,
      z = 0;
    for (let i = 0; i < 40; i++) [x, z] = s.walk(x, z, Math.cos((a * Math.PI) / 180) * 0.6, Math.sin((a * Math.PI) / 180) * 0.6, R);
    assert.ok(Math.abs(x) < 3 && z > -2 && (z < 2 || Math.abs(x) < 0.5 + R), `${a} degrees ended at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
});
test('a door lets you out, and a wall lets you slide along it', () => {
  const s = room();
  assert.ok(s.walk(0, 0, 0, 5, R)[1] > 4.9, 'out through the door');
  const [x, z] = s.walk(-2, -1.5, 3, -1, R);
  assert.ok(x > 0.8 && z > -2 + R - 0.03, `slid to ${x.toFixed(2)}, ${z.toFixed(2)}`);
});
test('you walk under a high wing and over a low rope, but not through a wheel', () => {
  const slab = (y, h) => [0, y, -5, 0, y, 5, 0, y + h, 5, 0, y, -5, 0, y + h, 5, 0, y + h, -5],
    over = (y, h) => {
      const s = new Solids();
      s.triangles(slab(y, h), null, null, () => 0);
      return s.walk(-1, 0, 2, 0, R)[0];
    };
  assert.ok(over(2.1, 0.2) > 0.95, 'under the wing');
  assert.ok(over(0, 0.1) > 0.95, 'over the rope');
  assert.ok(over(0, 0.7) < 0, 'stopped by the wheel');
});
test('men are walked round, not through', () => {
  const s = new Solids();
  let x = -2,
    z = 0.05;
  for (let i = 0; i < 80; i++) {
    [x, z] = s.walk(x, z, 0.06, 0, R, [[0, 0, 0.3]]);
    assert.ok(Math.hypot(x, z) > R + 0.3 - 0.01);
  }
  assert.ok(x > 1, 'and passed');
});

const W = { type: 'Nieuport 17', spins: true, theirs: false, french: false, wind: [0, 8], hour: 6, title: 'A test', flights: 3, victories: 1, last: { ok: true }, lost: 1, foe: 'Wolff' };
test('the wind they speak of is the wind that blows', () => {
  assert.equal(windFrom([0, 8]), 'west'); // it blows towards the east
  assert.equal(windFrom([-5, 0]), 'north');
  assert.equal(windFrom([5, 5]), 'south-west');
  assert.ok(lines('own', W).some(t => t.includes('west') && t.includes('29 kilometres')));
});
test('everybody has something to say in every state of a career, and nothing is left blank', () => {
  for (const role of ['own', 'mechanic', 'pilot'])
    for (const w of [W, { ...W, theirs: true, spins: false, title: undefined, last: undefined, foe: '', lost: 0, victories: 0 }, { ...W, french: true, last: { ok: false }, flights: 1, victories: 12, wind: [0, 0] }]) {
      const l = lines(role, w);
      assert.ok(l.length >= 3, role);
      for (const t of l) assert.ok(!/undefined|null|NaN/.test(t), t);
      assert.ok(l.every(t => !t.includes('sir') || sir(w) === 'sir'), 'the right form of address');
    }
});
test('no two men say the same thing until everything has been said', () => {
  const heard = new Set(),
    n = lines('pilot', W).length,
    said = Array.from({ length: n }, (_, i) => speak({ n: i * 13.7, e: i * 5.1 }, 'pilot', { ...W, heard }));
  assert.equal(new Set(said).size, n);
});
