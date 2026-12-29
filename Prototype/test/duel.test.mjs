import test from 'node:test'; import assert from 'node:assert/strict';
import { Duel, ring, state } from '../game/duel.js'; import { Eye, KeyStick, aimAt } from '../game/keys.js'; import { Battle } from '../game/battle.js'; import { Aircraft, Guns, rng } from '../game/sim.js'; import { LEVELS, apply } from '../game/level.js'; import { Fighter } from '../game/tactics.js';
const at = (type, pos) => new Aircraft(type, pos), front = me => p => { const l = me.local(p.pos); return l[0] > 0 ? Math.min(3, Math.hypot(l[1], l[2]) / l[0] / .7) : 3; };
test('the marked enemy stays marked when another crosses the view, and changes when you really turn to another', () => {
  const me = at('camel', [0, 0, -1000]), a = at('dr1', [300, 20, -1000]), b = at('dr1', [300, 60, -1000]), e = new Eye(), v = front(me); assert.equal(e.pick(me, [a, b], v, 1 / 60), a);
  for (let i = 0; i < 240; i++) { b.pos = [280, 60 * Math.cos(i / 20), -1000]; assert.equal(e.pick(me, [a, b], v, 1 / 60), a); }
  a.pos = [-300, 0, -1000]; b.pos = [250, 0, -1000]; let n = 0; while (e.pick(me, [a, b], v, 1 / 60) !== b && n < 200) n++; assert.ok(n > 20 && n < 120, String(n)); assert.equal(e.pick(me, [a], v, 1 / 60), a, 'one who is gone is dropped at once');
});
test('a stick gets the same help as the keys, small movements get finer near the sight, and the stop still means everything', () => {
  const me = at('camel', [0, 0, -1000]), foe = at('dr1', [150, 12, -1000]), k = new KeyStick(); let o; for (let i = 0; i < 5; i++) o = k.steady(0, 0, me, foe, 1 / 60, 1); assert.ok(o[0] > .05, String(o)); assert.deepEqual(k.steady(.4, -.3, me, foe, 1 / 60, 0), [.4, -.3, 0]);
  foe.pos = [150, 0, -1000]; k.clear(); assert.ok(k.steady(-1, 0, me, foe, 1 / 60, 1)[0] < -.75); foe.pos = [-150, 0, -1000]; assert.deepEqual(k.steady(.4, .2, me, foe, 1 / 60, 1), [.4, .2, 0]);
});
test('a burst with the sight on the ring hits him, though he crosses', () => {
  const me = at('camel', [0, 0, -1000]), foe = at('dr1', [200, -10, -1000]); me.side = 'A'; foe.side = 'C'; me.ring = true; me.v = [45, 0, 0]; foe.v = [40, 12, 0]; const q = ring(me, foe); assert.ok(q.pos[1] > foe.pos[1] + 2);
  const d = q.pos.map((k, i) => k - me.pos[i]), L = Math.hypot(...d), g = new Guns(() => .5); g.shoot([...me.pos], d.map((k, i) => k / L * 745 + me.v[i]), me); let best = 1e9; for (let i = 0; i < 60; i++) { g.step(1 / 120, []); foe.pos = foe.pos.map((k, j) => k + foe.v[j] / 120); if (g.list[0]) best = Math.min(best, Math.abs(g.list[0].p[0] - foe.pos[0]) < 8 ? Math.hypot(g.list[0].p[1] - foe.pos[1], g.list[0].p[2] - foe.pos[2]) : 1e9); } assert.ok(best < 1.2, `${best} m off`);
  me.ring = false; assert.equal(ring(me, foe), null);
});
test('ring, warning and easier enemies follow the level, and brutal has none of them', () => {
  for (const [id, L] of Object.entries(LEVELS)) { const b = new Battle(rng(1)), me = b.add({ type: 'camel', side: 'A', player: true, at: [0, 0, 1000] }); b.add({ type: 'dr1', side: 'C', at: [-150, 0, 1000], skill: .9 }); apply({ b, me }, L); assert.equal(me.ring, !/hard|brutal/.test(id), id); assert.equal(me.slack > 0, id !== 'brutal', id);
    b.trouble = new Map([[me, b.planes[1]]]); const d = new Duel(); let said = 0; for (let i = 0; i < 600; i++) said += d.step(b, me, 1 / 60); assert.equal(said, id === 'brutal' ? 0 : 1, id); }
});
test('an enemy eases out of a turn now and then, only for the player and only where the level says so', () => {
  const n = slack => { const a = at('dr1', [0, 0, -1000]), foe = at('camel', [-150, 0, -1000]), f = new Fighter(a, .6, rng(3)); foe.slack = slack; let s = 0; for (let i = 0; i < 3600; i++) s += f.slips(foe, 150, [-150, 0, 0], 1 / 60); return s / 60; }; assert.equal(n(undefined), 0); assert.equal(n(0), 0); assert.ok(n(1) > 6 && n(1) < 16, String(n(1)));
});
test('what is wrong with him is said in words', () => { const a = at('dr1', [0, 0, -1000]); assert.equal(state(a), ''); a.hp.engine = .5; assert.equal(state(a), 'smoking'); a.fire = 1; assert.equal(state(a), 'on fire'); });
