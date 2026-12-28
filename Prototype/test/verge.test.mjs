import { whole } from '../game/pieces.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { hedges, willows, edges } from '../game/verge.js';
import { TOWNS, RIVERS, away, front, torn } from '../game/country.js';
import { reach } from '../game/towns.js';

const dice = () => { let s = 131; return () => (s = s * 16807 % 2147483647) / 2147483647; };

test('hedges stand round the villages, not in their streets and not in the shelled ground', () => {
  const t = TOWNS.find(t => Math.abs(t.at[1] - front(t.at[0])) > 6000), got = whole(hedges([t], reach, false, dice()));
  assert.ok(got.length > 100, `only ${got.length} bushes round ${t.name}`);
  for (const [n, e] of got) { const d = Math.hypot(n - t.at[0], e - t.at[1]); assert.ok(d > reach(t) * .3 && d < reach(t) + 500, `${t.name}: a hedge ${d | 0} m out`); assert.ok(Math.abs(e - front(n)) > 1200 * torn(n)); }
});
test('willows stand on the bank, not in the water', () => {
  const got = willows(true, dice()); assert.ok(got.length > 200);
  const wet = got.filter(([n, e]) => RIVERS.some(v => away(n, e, v.bank) < Math.max(v.w, 9) / 2 + .5)); assert.ok(wet.length < got.length * .02, `${wet.length} of ${got.length} in the water`);
});
test('every strip of every field has an edge', () => { for (const [i, j] of [[0, 0], [9, -4], [-20, 13]]) for (const { p, q } of edges(i, j)) assert.ok([...p, ...q].every(Number.isFinite)); });
