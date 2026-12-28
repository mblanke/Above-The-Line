import test from 'node:test';
import assert from 'node:assert/strict';
import { Jump, able, bail, choice, doomed, had, iso, landing, settled, since } from '../game/jump.js';
import { Battle } from '../game/battle.js';
import { Mission, SIXTY } from '../game/campaign.js';
import { JASTA } from '../game/jasta.js';
import { LEVELS, apply, levelOf, tidy } from '../game/level.js';
import { front, ground } from '../game/country.js';
import { Tape, Replay } from '../game/recorder.js';
import { air, rng } from '../game/sim.js';

const still = { wind: [0, 0], floor: () => 0 };
const from = (high, o = {}) => new Jump({ pos: [0, 0, -high], v: [50, 0, 0], ...still, ...o });
const settle = (r, me) => {
  for (let i = 0; i < 60 * 900 && !settled(r.b, me.man); i++) r.b.step(1 / 60);
};

test('an open canopy brings a man down at 7 to 9 m/s, a shut one does not save him', () => {
  const j = from(1000),
    s = from(1000, { works: false });
  assert.ok(j.sink > 7 && j.sink < 9, String(j.sink));
  assert.ok(j.land > 100 && j.land < 150, String(j.land));
  assert.ok(s.sink > 35, String(s.sink));
  assert.ok(Math.abs(j.when(1e6).pos[2]) < 0.2);
});
test('too low and it has no time to open, from 150 m it has', () => {
  for (const h of [3, 10, 15]) assert.ok(from(h).hit > 11, `${h} m: ${from(h).hit}`);
  assert.ok(from(150).hit < 9);
});
test('he drifts with the wind', () => {
  const j = from(800, { wind: [0, 6] });
  assert.ok(Math.abs(j.at[1] / j.land - 6) < 0.3, String(j.at[1] / j.land));
});
test('only Germans, and only from April 1918, had one', () => {
  assert.equal(iso('6 April 1917, 07:30'), '1917-04-06');
  assert.equal(iso('nonsense'), '');
  assert.ok(had('C', '21 April 1918'));
  assert.ok(!had('C', '31 March 1918') && !had('A', '21 April 1918') && !had('C', '6 April 1917'));
  assert.ok(had('C', undefined, 'd7') && !had('C', undefined, 'albatros_d3'));
});
test('off Brutal nobody dies under a parachute, however low; on Brutal a shut one kills', () => {
  for (const high of [15, 40, 300])
    for (const luck of [0, 0.5, 0.99]) for (const side of ['A', 'C']) assert.ok(landing(from(high), side, { luck }).alive);
  assert.equal(landing(from(900, { works: false }), 'C', { real: true }).fate, 'killed');
  assert.equal(landing(from(900), 'C', { real: true, luck: 0 }).alive, true);
});
test('which side of the lines decides what becomes of him', () => {
  const at = east => landing({ at: [0, front(0) + east], sink: 8, hit: 8, works: true }, 'A', { luck: 0.9 });
  assert.equal(at(-4000).fate, 'landed');
  assert.equal(at(100).fate, 'landed');
  assert.equal(at(5000).fate, 'prisoner');
});
test('the levels say who has one, and an old Brutal setting stays Brutal', () => {
  const { chute, ...old } = LEVELS.brutal;
  assert.equal(chute, 'real');
  assert.equal(levelOf(tidy({ ...old })), 'brutal');
  for (const id of ['easy', 'gentle', 'normal', 'hard']) assert.equal(LEVELS[id].chute, 'all');
  const kit = (war, id) => {
    const m = new Mission(war.missions[1], rng(5), {}, false, 1, war);
    apply(m, LEVELS[id]);
    return m.me.chute.on;
  };
  assert.deepEqual([kit(SIXTY, 'normal'), kit(SIXTY, 'brutal'), kit(JASTA, 'brutal')], [true, false, false]);
});
test('a jump ends the mission alive, the aircraft is lost, and the career hears of it', () => {
  const m = new Mission(SIXTY.missions[1], rng(5), {}, false, 1, SIXTY);
  apply(m, LEVELS.normal);
  for (let i = 0; i < 120; i++) m.step(1 / 60);
  assert.ok(able(m.me));
  bail(m.b, m.me, { luck: 0 });
  assert.ok(m.me.out && !able(m.me));
  settle(m, m.me);
  assert.ok(since(m.b, m.me.man) > m.me.man.jump.land);
  m.me.crashed = true;
  for (let i = 0; i < 60 * 30 && !m.done; i++) m.step(1 / 60);
  assert.ok(m.done);
  const r = m.done;
  assert.ok(r, 'a report');
  assert.equal(r.fate, m.me.man.fate);
  assert.equal(r.jumped, true);
  assert.match(r.cause, /parachute/);
});
const shotUp = chutes => {
  const b = new Battle(rng(2));
  b.add({ type: 'camel', side: 'A', player: true, at: [0, 0, 2000] });
  for (let i = 0; i < 12; i++) b.add({ type: 'd7', side: 'C', at: [3000 + i * 150, 0, 2500] });
  b.add({ type: 'camel', side: 'A', at: [-2000, 0, 2500] });
  b.chutes = chutes;
  for (const a of b.planes) if (a !== b.player) a.fire = 1;
  for (let i = 0; i < 300; i++) b.step(1 / 60);
  return b.planes.filter(a => a.man);
};
test('computer pilots jump only on a day when they could, and never an Allied one', () => {
  assert.equal(shotUp(false).length, 0);
  const men = shotUp(true);
  assert.ok(men.length >= 5 && men.length <= 12, String(men.length));
  assert.ok(men.every(a => a.side === 'C'));
});
test('a sound aircraft is not called lost, a burning one is', () => {
  const b = new Battle(rng(1)),
    a = b.add({ type: 'camel', side: 'A', player: true, at: [0, 0, 1000] });
  assert.ok(!doomed(a));
  a.fire = 1;
  assert.ok(doomed(a));
  a.fire = 0;
  a.broken = 1;
  a.forgive = false;
  assert.ok(doomed(a) && !choice(a));
  a.forgive = true; // here a lost wing can be flown down: his choice
  assert.ok(!doomed(a) && choice(a));
});
test('both men leave a two-seater, one after the other', () => {
  const b = new Battle(rng(1)),
    a = b.add({ type: 'bristol', side: 'A', player: true, at: [0, 0, 1000] });
  bail(b, a);
  const e = b.events.find(q => q.kind === 'jump');
  assert.equal(e.jumps.length, 2);
  assert.ok(e.jumps[1].wait > 0);
});
test('a replay knows who jumped and when', () => {
  const m = new Mission(SIXTY.missions[1], rng(5), {}, false, 1, SIXTY),
    tape = new Tape(m);
  const go = n => {
    for (let i = 0; i < n; i++) {
      m.b.step(1 / 60);
      tape.note(m.b.take());
      tape.step();
    }
  };
  go(120);
  bail(m.b, m.me);
  go(300);
  const film = new Replay(tape);
  film.seek(1);
  assert.ok(!film.all[m.b.planes.indexOf(m.me)].man);
  film.seek(5);
  assert.ok(film.all[m.b.planes.indexOf(m.me)].man);
  assert.equal(tape.events.filter(e => e.kind === 'jump').length, 1);
  assert.ok(air && ground);
});
