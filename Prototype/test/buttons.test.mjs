// What each button of the stick does, and changing it, with pretend devices shaped as the X56 on Windows
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sticks, STEPS } from '../game/stick.js'; import { readFileSync } from 'node:fs'; import { JOBS, curve, twist } from '../game/buttons.js';
const pad = (id, axes, n, mapping = '') => ({ id, axes, mapping, connected: true, buttons: Array.from({ length: n }, () => ({ pressed: false })) }), S = '0738:2221', T = '0738:a221';
const x56 = saved => { const s = pad('X56 (Vendor: 0738 Product: 2221)', [.001, 0, 0, 0, 0, -.05, 0, 0, 0, -9 / 7], 17), t = pad('X56 (Vendor: 0738 Product: a221)', [1, 1, 0, 0, 0, 0, 0, 0], 36), k = new Sticks(saved, null, () => [s, t]); s.buttons[14].pressed = true; k.begin(); k.read(); return { s, t, k, push: (d, ...is) => d.buttons.forEach((b, i) => b.pressed = is.includes(i) || d === s && i === 14) }; };
// As the setup of 2026-12-28 left it on the real one
const REAL = { roll: [S, 0, 1], pitch: [S, 1, 1], yaw: [S, 5, 1], thr: [T, 0, -1], fire: [S, 0], look: [T, 4], view: [T, 3], jam: [S, 1] };
const name = (k, id) => k.jobs().find(j => j.id === id).name;

test('every job has its own button on an X56, and each press is told once', () => {
  const { s, k, push } = x56(), m = k.map(), used = JOBS.filter(j => m[j.id] && j.id !== 'guard').map(j => m[j.id].join()); assert.equal(new Set(used).size, used.length); for (const j of ['attack', 'free', 'close', 'cover', 'home', 'drop', 'gunner', 'sight', 'chute', 'guard']) assert.ok(m[j], j);
  for (const [i, id] of [[6, 'attack'], [7, 'free'], [8, 'close'], [9, 'cover'], [11, 'home'], [12, 'gunner'], [13, 'drop'], [10, 'sight'], [2, 'view'], [4, 'jam']]) { push(s, i); assert.deepEqual(k.read().did, [id]); assert.deepEqual(k.read().did, []); push(s); assert.deepEqual(k.read().did, []); }
});
test('the parachute needs two buttons at once, both pressed in this flight', () => {
  const { s, k, push } = x56(); push(s, 5); assert.equal(k.read().jump, false, 'the lever alone'); push(s, 3); assert.equal(k.read().jump, false, 'the thumb stick alone'); push(s, 0, 1, 2, 4, 5, 6, 7, 8); assert.equal(k.read().jump, false); push(s, 3, 5); assert.equal(k.read().jump, true); push(s, 5); assert.equal(k.read().jump, false);
  push(s, 3, 5); k.begin(); for (let i = 0; i < 300; i++) assert.equal(k.read().jump, false, 'held since before the flight'); push(s, 3); k.read(); push(s, 3, 5); assert.equal(k.read().jump, false, 'the other was never let go'); push(s); k.read(); push(s, 3, 5); assert.equal(k.read().jump, true);
  k.clear('guard'); push(s); k.read(); push(s, 5); assert.equal(k.read().jump, false, 'with one button there is no jumping by stick');
});
test('a switch left on does nothing at the start of a flight, nor when its device is first heard', () => {
  const { t, k, push } = x56({ drop: [T, 20], chute: [T, 21], guard: [T, 22] }); push(t, 20, 21, 22); k.begin(); let q = k.read(); assert.deepEqual(q.did, []); assert.equal(q.jump, false);
  const quiet = x56({ drop: [T, 20], chute: [T, 21], guard: [T, 22] }); quiet.t.axes.fill(0); quiet.k.begin(); quiet.k.read(); quiet.t.axes[0] = 1; quiet.push(quiet.t, 20, 21, 22); q = quiet.k.read(); assert.deepEqual(q.did, []); assert.equal(quiet.k.read().jump, false);
  quiet.push(quiet.t); quiet.k.read(); quiet.push(quiet.t, 20); assert.deepEqual(quiet.k.read().did, ['drop']);
});
test('settings from the first setup keep their buttons and gain the new jobs', () => {
  const { s, t, k, push } = x56(REAL); assert.equal(name(k, 'jam'), 'A'); assert.equal(name(k, 'view'), 'throttle button 4'); assert.equal(name(k, 'attack'), 'H1 up'); push(s, 1); assert.deepEqual(k.read().did, ['jam']); push(s); push(t, 4); assert.equal(k.read().look, true);
  const o = x56({ jam: [S, 6] }).k; assert.equal(name(o, 'jam'), 'H1 up'); assert.equal(name(o, 'attack'), '', 'a button does one thing: the one the player chose');
});
test('any button can be given any job by pressing it, and the one that loses it is named', () => {
  const { s, t, k, push } = x56(REAL); assert.ok(k.choose('drop')); assert.equal(k.wanted(), null, 'the mode switch is down already'); push(s, 1); const got = k.wanted(); assert.deepEqual([got.k, got.name, got.taken], ['drop', 'A', ['jam']]); assert.equal(name(k, 'jam'), ''); assert.equal(k.read().did.length, 0, 'the press that chose it is not used'); push(s); k.read(); push(s, 1); assert.deepEqual(k.read().did, ['drop']);
  push(s); k.choose('jam'); push(t, 7); assert.equal(k.wanted().name, 'throttle button 8'); const later = new Sticks(JSON.parse(JSON.stringify(k.saved)), null, k.get); assert.equal(name(later, 'drop'), 'A'); assert.equal(name(later, 'jam'), 'throttle button 8');
  later.clear('drop'); assert.equal(name(later, 'drop'), ''); later.reset(); assert.equal(name(later, 'drop'), 'H2 left'); assert.equal(name(later, 'jam'), 'D'); assert.deepEqual(later.map().thr, REAL.thr, 'the axes stay');
  k.choose('photo'); k.choose(null); push(s, 4); assert.equal(k.wanted(), null); assert.equal(new Sticks(null, null, () => []).choose('fire'), false);
});
test('looking ahead may share its button with half of the parachute', () => { const { k, push, s } = x56(); k.choose('guard'); push(s, 3); assert.deepEqual(k.wanted().taken, []); assert.equal(name(k, 'ahead'), 'thumb stick, pressed'); k.choose('chute'); push(s); k.wanted(); push(s, 3); assert.deepEqual(k.wanted().taken, ['guard'], 'but not both halves on one'); });
test('a new setup keeps the buttons it does not ask about', () => {
  const { s, k, push } = x56({ ...REAL, drop: [S, 2], cover: null, photo: [S, 4] }); k.teach(); k.learn.out = { roll: [S, 0, 1], jam: [S, 4] }; k.learn.i = STEPS.length - 1; k.skip(); assert.equal(name(k, 'drop'), 'B'); assert.equal(name(k, 'cover'), ''); assert.equal(name(k, 'jam'), 'D'); assert.notEqual(name(k, 'photo'), 'D', 'the button just used goes to the setup');
});
test('one press ends the pause, and the press that began it does not', () => { const { s, k, push } = x56({ pause: [S, 2] }); push(s, 2); assert.deepEqual(k.read().did, ['pause']); assert.equal(k.tapped('pause'), false); push(s); assert.equal(k.tapped('pause'), false); push(s, 2); assert.equal(k.tapped('pause'), true); assert.deepEqual(k.read().did, []); });
test('the feel: calm turns less for a small movement, all reach the full, and a resting twist is nothing', () => {
  assert.ok(curve(.3, 'calm') < curve(.3) && curve(.3) < curve(.3, 'quick')); for (const f of ['calm', 'normal', 'quick']) { assert.equal(curve(1, f), 1); assert.equal(curve(-1, f), -1); assert.equal(curve(.04, f), 0); let last = -1; for (let v = -1; v <= 1; v += .01) { const now = curve(v, f); assert.ok(now >= last - 1e-9); last = now; } }
  for (const raw of [1934, 1969, 2046]) assert.equal(twist(raw / 4095 * 2 - 1), 0, 'the rest positions read on the real one'); assert.equal(twist(.2, 1), 0, 'a hand banking hard twists a little'); assert.equal(twist(1, 1), 1);
});
test('no two parts of the page share a name', () => { const ids = [...readFileSync(new URL('../game/index.html', import.meta.url), 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []); });
