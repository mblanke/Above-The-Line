import test from 'node:test'; import assert from 'node:assert/strict';
import { Aircraft, Guns, clamp, dist, rng } from '../game/sim.js'; import { Battle } from '../game/battle.js'; import { Tape, Replay } from '../game/recorder.js';
const DT = 1 / 120;
test('a hit says where it went in and what it reached', () => {
  const r = rng(3), g = new Guns(r), by = new Aircraft('camel', [-120, 0, -1000], 0, 150), a = new Aircraft('albatros_d3', [0, 0, -1000], 0, 150), seen = new Set(); let n = 0;
  for (let i = 0; i < 600; i++) { g.shoot([-60 + r() * 8, (r() - .5) * 7, -1000 + (r() - .5)], [745, 0, 0], by, false); for (let k = 0; k < 20; k++) g.step(DT, [a], (ac, p, body, path, zone) => { n++; seen.add(zone); assert.equal(zone === 'wing', !body); for (const q of path) assert.ok(q.length === 3 && q.every(Number.isFinite)); assert.ok(dist(...path) < 8, 'one step of a bullet'); }); }
  assert.ok(n > 60); for (const z of ['wing', 'engine', 'tank', 'crew', 'tail']) assert.ok(seen.has(z), z);
});
test('the side that was shot about breaks first, and a narrow lower wing goes alone in a dive', () => {
  for (const [type, how] of [['albatros_d3', 'lower'], ['camel', 'fold']]) for (const side of [-1, 1]) { const a = new Aircraft(type, [0, 0, -3000]); a.lean = side * 4; for (let i = 0; i < 60 / DT && !a.broken; i++) { a.stick.pitch = clamp((-1.2 - a.th) * 2); a.stick.roll = clamp(-2 * a.phi); a.step(DT); } assert.equal(a.broken, side, type); assert.equal(a.how, how, type); }
});
test('a holed tank runs dry and stops the engine; a sound one does not; the film shows it', () => {
  const b = new Battle(rng(4)); b.flak = () => {}; const a = b.add({ type: 'nieuport', side: 'A', player: true, at: [0, -3000, 1500] }), c = b.add({ type: 'nieuport', side: 'A', at: [900, -3000, 1500] }), tape = new Tape({ b, me: a }); a.hp.fuel = .2; let t = 0; const fly = secs => { for (const end = t + secs; t < end; t += DT) { a.stick.pitch = clamp((.02 - a.th) * 2); a.stick.roll = clamp(-2 * a.phi); b.step(DT); tape.note(b.take()); tape.step(); } };
  fly(100); assert.ok(!a.dry); fly(40); assert.ok(a.dry && a.power === 0 && !c.dry); const film = new Replay(tape); film.seek(tape.length); assert.equal(film.all[0].dry, true); film.seek(50); assert.equal(film.all[0].dry, false);
});
