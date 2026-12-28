// Nobody may stay stuck in a lesson: a pupil who is late on the keys still gets through all nine, and the instructor starts out as strict as before
import test from 'node:test'; import assert from 'node:assert/strict';
import { clumsy } from './clumsy-pupil.mjs'; import { School, LESSONS } from '../game/school.js'; import { rng } from '../game/sim.js';
for (const l of LESSONS) test(`a clumsy pupil passes "${l.id}" on both sides`, () => { for (const side of ['sixty', 'jasta']) { const r = clumsy(l.id, side, 1); assert.ok(r.passed, `${side}: step ${r.run.i + 1} after ${Math.round(r.t)} s, ${r.run.me.cause || r.run.text}`); } });
test('the instructor asks for less only after 20 seconds in one step, and never less than a third', () => {
  const run = new School('controls', 'sixty', 'keys', rng(1)); run.i = 0; const at = s => { run.spent = [s]; return run.slack; };
  assert.equal(at(0), 1); assert.equal(at(20), 1); assert.equal(at(40), 2); assert.equal(at(600), 3); run.i = 1; assert.equal(run.slack, 1);
});
