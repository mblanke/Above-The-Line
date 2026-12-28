// A fight with no story always has a way out: beaten men are let go, and one that settles nothing can be ended with a key, but not to dodge a crash
import test from 'node:test'; import assert from 'node:assert/strict';
import { Fight, START } from '../game/fight.js'; import { LONG, FAR, forget, leave, letGo, report, why } from '../game/leave.js'; import { rng } from '../game/sim.js';
const make = (n = 2) => new Fight({ ...START, ours: [], theirs: [{ type: 'dr1', n, skill: '.6' }] }, rng(3));
test('at the start there is no way out; after four minutes there is', () => { const m = make(); assert.equal(why(m), ''); assert.equal(leave(m), false); m.b.t = LONG + 1; assert.equal(why(m), 'Nobody is winning'); m.since = LONG; assert.equal(why(m), '', 'a new flight starts the clock again'); });
test('out of rounds, a failing engine, or men who have had enough: at once', () => {
  const a = make(); a.me.hp.engine = .3; assert.equal(why(a), 'Engine failing'); const b = make(); for (const q of b.foesLeft) q.brain.quit = true; assert.equal(why(b), 'They have had enough'); b.foesLeft[0].brain.quit = false; assert.equal(why(b), '');
  const c = make(1); c.foesLeft[0].brain.quit = true; assert.equal(why(c), 'He has had enough'); assert.ok(leave(c)); assert.ok(c.done && c.broke); assert.equal(report(c).head, 'You broke away'); assert.match(report(c).text, /^He had had enough\. One of them was still flying\.$/); assert.equal(c.report().head, 'You broke away');
});
test('never out of a fire, a spin, a lost wing or the last metres', () => { for (const bad of [{ fire: 1 }, { spin: 1 }, { broken: 1 }, { crashed: true }]) { const m = make(); m.b.t = 999; Object.assign(m.me, bad); assert.equal(why(m), '', Object.keys(bad)[0]); } const m = make(); m.b.t = 999; m.me.pos = [m.me.pos[0], m.me.pos[1], 60]; m.me.attitude(); assert.equal(why(m), ''); });
test('a man who flies home, or is gone for good, no longer counts, and nobody chases him', () => {
  const m = make(3), [a, b, c] = m.foesLeft, me = m.me.pos; a.brain.quit = true; a.pos = [me[0] + 2000, me[1], me[2]]; b.pos = [me[0] + FAR + 500, me[1], me[2]]; c.pos = [me[0] + 2000, me[1], me[2]]; forget(m.b); letGo(m); assert.ok(a.left && b.left && !c.left); assert.deepEqual(m.b.foes(m.me), [c]);
  c.dead = true; assert.equal(report(m).text, 'One is down. Two got away.');
});
