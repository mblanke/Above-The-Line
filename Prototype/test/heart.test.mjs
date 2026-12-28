import test from 'node:test'; import assert from 'node:assert/strict';
import { heart } from '../game/heart.js'; import { Mission, SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { lineOf } from '../game/when.js'; import { LINE } from '../game/region.js'; import { front } from '../game/country.js';
test('the sharp land holds the start and the whole route of every mission', () => {
  for (const war of [SIXTY, JASTA, LAFAYETTE]) for (const d of war.missions.filter(d => lineOf(d.date) === LINE)) { const m = new Mission(d, () => .5, {}, false, 1, war), c = heart(m); for (const p of [m.me.pos, ...d.points.map(p => [p[0], front(p[0]) + p[1]])]) assert.ok(Math.abs(p[0] - c[0]) < 5500 && Math.abs(p[1] - c[1]) < 5500, `${d.id} ${p.map(Math.round)} from ${c.map(Math.round)}`); }
});
test('a flight with no goal stays in reach of its field', () => { const at = [5000, 15000]; const c = heart({ me: { pos: at }, b: {} }); assert.ok(Math.hypot(c[0] - at[0], c[1] - at[1]) <= 3000); });
