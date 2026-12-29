// The rules that keep a mission from being empty or hopeless: docs/difficulty.md, "Even missions". The tables themselves come from balance.mjs and balance-single.mjs, which take minutes
import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission } from '../game/campaign.js';
import { mark } from '../game/keys.js';
import { dist, rng } from '../game/sim.js';
import { WARS } from './wars.mjs';
const make = (war, id, ease = 1) => {
  const w = WARS.find(w => w.id === war);
  return new Mission(w.missions.find(m => m.id === id), rng(7), {}, false, ease, w);
};
const run = (m, s) => {
  const said = [];
  for (let i = 0; i < s * 60 && !m.done; i++) {
    m.step(1 / 60);
    said.push(...m.b.take());
  }
  return said;
};

test('a machine without a gun in front does not turn for home because that gun is empty', () => {
  const m = make('fa62', 'guard'),
    bare = m.b.brains.filter(b => !b.ac.t.rounds);
  assert.ok(bare.length);
  run(m, 3);
  for (const b of bare) assert.ok(!b.quit, b.ac.type);
  assert.ok(m.b.brains.some(b => b.ac.side === m.foe && !b.quit), 'somebody is still coming');
});
test('a two-seater shot up badly enough goes home, and that counts as stopped', () => {
  const m = make('circus', 'soissons'),
    f = m.prey[0];
  run(m, 1);
  assert.ok(!f.turned);
  f.lastHit = m.me;
  f.hp.engine = 0.5;
  f.hp.spar = 0.5;
  const said = run(m, 1);
  assert.ok(f.turned);
  assert.ok(said.some(e => e.kind === 'word' && /going home/.test(e.text)));
});
test('once the work is done they let you go one by one, but not on Hard', () => {
  const left = ease => {
    const m = make('sixty', 'bower', ease);
    run(m, 1);
    m.home = true;
    m.homeAt = -1e3;
    const n = m.foesLeft.filter(f => f.job === 'fight').length;
    assert.ok(n > 1);
    for (let i = 0; i < 40; i++) m.letGo(m.b.t + i);
    const quits = m.foesLeft.filter(f => f.brain.quit).length;
    assert.equal(quits, n, 'all of them in the end');
    const h = make('sixty', 'bower', ease);
    run(h, 1);
    h.home = true;
    h.homeAt = -1e3;
    let calls = 0;
    h.letGo = () => calls++;
    h.step(1 / 60);
    return calls;
  };
  assert.equal(left(1), 1);
  assert.equal(left(1.45), 0);
});
test('scouts who turn up late come to where you are', () => {
  const m = make('circus', 'udet');
  run(m, 2);
  m.late = m.b.t - 1;
  run(m, 0.1);
  const near = Math.min(...m.foesLeft.map(f => Math.hypot(f.pos[0] - m.me.pos[0], f.pos[1] - m.me.pos[1])));
  assert.ok(near > 600 && near < 1300, String(near));
});
test('the smoke you are sent to fire into can be aimed at like a balloon, and takes more rounds on Hard', () => {
  const m = make('sixty', 'roeux'),
    g = m.still[0],
    me = m.me;
  assert.ok(g);
  me.pos = [g.pos[0] - 500, g.pos[1], g.pos[2] - 60];
  me.v = [45, 0, 5];
  assert.equal(mark(me, null, m.still)?.pos, g.pos);
  assert.equal(m.need, 12); // a Nieuport has one gun: half the rounds in each pass (until 29 December 2026 it was 20 for everybody, and a beginner needed a quarter of an hour)
  assert.equal(make('circus', 'udet').need, 20);
  assert.equal(make('sixty', 'roeux', 1.45).need, 30);
  g.seen = true;
  assert.equal(m.still.length, 0);
});
test('the more rear guns there are, the wider each one shoots, and on Hard they all shoot straight', () => {
  const wild = ease => Math.max(...make('jasta', 'six', ease).prey.map(f => f.wild || 1));
  assert.ok(wild(1) > 1.5);
  assert.equal(wild(1.45), 1);
});
