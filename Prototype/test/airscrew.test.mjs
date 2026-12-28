import test from 'node:test';
import assert from 'node:assert/strict';
import { cover } from '../game/airscrew.js';

test('a turning propeller hides much at the hub and little farther out', () => {
  assert.ok(cover(.05) > .5); assert.ok(cover(.6) > .05 && cover(.6) < .15); assert.ok(cover(.98) < .03);
  for (const r of [.2, .5, .8]) assert.ok(Math.abs(cover(r, 4) / cover(r, 2) - 2) < 1e-9, 'four blades hide twice as much as two');
});
