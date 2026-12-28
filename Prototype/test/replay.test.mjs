// The director and the bouts are worked out from the tape alone. Real missions are flown by a stand-in pilot, then checked without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { Mission, SIXTY } from '../game/campaign.js';
import { JASTA } from '../game/jasta.js';
import { Pilot, rng } from '../game/sim.js';
import { Tape, Replay } from '../game/recorder.js';
import { Bouts, CAMERAS, cutAt, direct, pace } from '../game/replay.js';

function fly(war, i, seed, secs = 240) {
  const r = rng(seed), m = new Mission(war.missions[i], r, {}, false, 1, war), tape = new Tape(m), p = new Pilot(m.me, 0.9, r);
  for (let n = 0; n < 120 * secs && !m.done; n++) {
    const foe = m.b.planes.filter(q => q.side !== m.me.side && !q.out).sort((a, b) => Math.hypot(...a.pos.map((k, j) => k - m.me.pos[j])) - Math.hypot(...b.pos.map((k, j) => k - m.me.pos[j])))[0], bag = m.b.balloons.find(q => !q.out);
    if (foe) p.think(foe, 1 / 120, 60);
    else if (bag) { p.go(bag.pos, 1 / 120, 60); m.me.trigger = Math.hypot(...bag.pos.map((k, j) => k - m.me.pos[j])) < 350; }
    m.step(1 / 120);
    tape.note(m.b.take());
    tape.step();
  }
  return tape;
}
const flights = [[JASTA, 2, 2], [JASTA, 6, 5], [SIXTY, SIXTY.missions.findIndex(m => m.job === 'balloon'), 5]].map(([w, i, s]) => [`${w.id} ${w.missions[i].id || i}`, fly(w, i, s)]);

test('the director covers the whole flight, one cut after the other', () => {
  const views = new Set(CAMERAS.map(c => c.view));
  for (const [name, tape] of flights) {
    const { cuts, scenes } = direct(tape), film = new Replay(tape);
    assert.ok(Math.abs(cuts[0].t) < 1e-6 && Math.abs(cuts.at(-1).end - tape.length) < 1e-6, name);
    cuts.forEach((c, i) => {
      assert.ok(i === 0 || Math.abs(c.t - cuts[i - 1].end) < 0.02, `${name}: a hole at ${c.t}`);
      assert.ok(c.end - c.t > 0.3 && c.end - c.t < 16, `${name}: a cut of ${c.end - c.t} s at ${c.t}`);
      assert.ok(views.has(c.view) && c.view !== 9 && c.view !== 5);
      film.seek(c.t);
      assert.ok(film.b.planes.includes(film.who(c.who)), `${name}: follows someone who is not there yet, at ${c.t}`);
      if (c.view === 4) assert.ok(film.who(c.foe)?.pos, name);
    });
    for (const s of scenes) assert.ok(s.end > s.t && s.end <= tape.length + 1e-6);
    assert.equal(cutAt(cuts, tape.length * 0.5), cuts.find(c => c.t <= tape.length * 0.5 && c.end > tape.length * 0.5));
    console.log(name, `${tape.length.toFixed(0)} s, ${tape.moments.length} down, ${cuts.length} cuts, ${scenes.length} scenes of ${scenes.reduce((n, s) => n + s.end - s.t, 0).toFixed(0)} s`);
  }
});
test('everyone who went down near you is in the picture when it happens', () => {
  let n = 0;
  for (const [name, tape] of flights) {
    const { cuts } = direct(tape);
    for (const m of tape.moments.filter(m => (m.mine || m.me) && m.t > 1 && m.t < tape.length - 1)) {
      const c = cutAt(cuts, m.t);
      n++;
      assert.ok(c.who === m.a || c.foe === m.a, `${name}: ${m.name} at ${m.t}`);
    }
  }
  assert.ok(n, 'nobody went down, so nothing was checked');
});
test('time slows round the moment and nowhere else', () => {
  const c = { slow: [10, 12] };
  assert.equal(pace(c, 5), 1);
  assert.ok(Math.abs(pace(c, 11) - 0.32) < 1e-9);
  assert.equal(pace(c, 13), 1);
  assert.equal(pace({}, 11), 1);
  for (let t = 9; t < 13; t += 1 / 60) assert.ok(Math.abs(pace(c, t) - pace(c, t + 1 / 60)) < 0.06);
});
test('the opponent is the one shots pass between', () => {
  const b = new Bouts({ events: [{ kind: 'hit', t: 10, a: 3, by: 0 }, { kind: 'hit', t: 14, a: 0, by: 5 }, { kind: 'balloon', t: 40, q: -999, by: 0 }, { kind: 'hit', t: 60, a: 0 }] });
  assert.equal(b.at(0, 8), 3);
  assert.equal(b.at(0, 13), 5);
  assert.equal(b.at(3, 11), 0);
  assert.equal(b.at(0, 25), null);
  assert.equal(b.at(0, 39), -999);
});
