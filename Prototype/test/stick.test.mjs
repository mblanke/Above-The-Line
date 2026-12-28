// Flight sticks, with pretend devices shaped as Chromium reports them on Windows
import test from 'node:test'; import assert from 'node:assert/strict';
import { Sticks, STEPS, nameOf } from '../game/stick.js';

const pad = (id, axes, buttons = 20, mapping = '') => ({ id, axes, mapping, connected: true, buttons: Array.from({ length: buttons }, () => ({ pressed: false })) });
const AT_REST = -9 / 7;                                                        // the X56 hat counts 1 to 8, so it most likely rests at 0, below its range; other sticks rest above it
const x56 = () => { const s = pad('X56 H.O.T.A.S. Stick (Vendor: 0738 Product: 2221)', [0, 0, 0, 0, 0, 0, 0, 0, 0, AT_REST], 17), t = pad('X56 H.O.T.A.S. Throttle (Vendor: 0738 Product: a221)', [1, 1, 0, 0, 0, 0, 0, 0], 36); return { s, t, all: [t, null, s, null] }; };
const near = (a, b, e = .02) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

test('an X56 flies without any setup, stick and throttle as two devices in either order', () => {
  const { s, t, all } = x56(); for (const list of [all, [s, t]]) { const k = new Sticks(null, null, () => list); s.axes[0] = .5; s.axes[1] = -.25; s.axes[5] = 1; t.axes[0] = -1; const q = k.read(); near(q.roll, .5); near(q.pitch, -.25); near(q.yaw, 1); near(q.thr, 1); assert.equal(q.fire, false); s.buttons[0].pressed = true; assert.equal(k.read().fire, true); s.buttons[0].pressed = false; }
});
const run = (k, n, have = null) => { const got = []; for (let i = 0; i < n; i++) { const v = k.read(1 / 60, have).thr; if (v !== null) got.push(have = v); } return got; };
test('the throttle lever takes hold at the start of a flight and when moved, and otherwise leaves the keys alone', () => {
  const { t, all } = x56(), k = new Sticks(null, null, () => all); near(k.read().thr, 0); assert.equal(k.read().thr, null); t.axes[0] = .99; assert.equal(k.read().thr, null); t.axes[0] = -.5; near(run(k, 60).at(-1), .76); assert.equal(k.read().thr, null, 'at rest again'); k.begin(); near(k.read().thr, .76);
  t.axes[0] = t.axes[1] = 0; k.begin(); assert.equal(k.read().thr, null);      // a lever not heard from must not jump to half
});
test('the power follows the lever without steps, although the lever itself comes in steps and trembles', () => {
  const { t, all } = x56(), k = new Sticks(null, null, () => all); k.read(); let last = 0, most = 0, back = 0;
  for (let i = 0; i < 120; i++) { const at = Math.min(1, Math.floor(i / 6) / 15); t.axes[0] = t.axes[1] = 1 - 2 * at + (i % 2 ? .003 : -.003); const v = k.read(1 / 60, last).thr ?? last; most = Math.max(most, v - last); back = Math.max(back, last - v); last = v; }
  assert.equal(last, 1, 'full power at the stop'); assert.ok(most < 1 / 15 / 3, `largest step ${most}, where the lever itself jumps by 1 / 15`); assert.equal(back, 0, 'never back while pushing forward');
  t.axes[0] = -.2; run(k, 90, 1); const still = []; for (let i = 0; i < 200; i++) { t.axes[0] = -.2 + (i % 3 - 1) * .004; still.push(k.read().thr); } assert.ok(still.every(v => v === null), 'a tremble moves nothing');
  t.axes[0] = .97; assert.equal(run(k, 90, .6).at(-1), 0, 'and idle at the other');
});
test('either lever of the X56 works, and a key pressed meanwhile is taken over smoothly', () => {
  const { t, all } = x56(), k = new Sticks(null, null, () => all); near(k.read().thr, 0); t.axes[1] = -1; near(run(k, 60, 0).at(-1), 1); t.axes[0] = .2; near(run(k, 60, 1).at(-1), .4);
  t.axes[0] = .1; const v = k.read(1 / 60, 1).thr; assert.ok(v > .8 && v < 1, 'glides from where the key put it'); near(run(k, 60, v).at(-1), .45);
});
test('one press turns the lever round, and it stays so', () => {
  const { t, all } = x56(), k = new Sticks(null, null, () => all); near(k.power(), 0); assert.match(k.flip(), /round/); near(k.power(), 1); near(k.read().thr, 1); assert.equal(k.read().fire, false);
  const later = new Sticks(JSON.parse(JSON.stringify(k.saved)), null, () => all); near(later.read().thr, 1); t.axes[1] = .98; t.axes[1] = -1; near(run(later, 60, 1).at(-1), 0); later.flip(); near(later.power(), 1); assert.match(new Sticks(null, null, () => []).flip(), /No throttle/);
});
test('the hat looks around, and a hat not heard from yet does not', () => {
  const { s, all } = x56(), k = new Sticks(null, null, () => all); s.axes[9] = 0; assert.equal(k.read().glance, 0); s.axes[9] = AT_REST; assert.equal(k.read().glance, 0);
  const at = d => { s.axes[9] = d * 2 / 7 - 1; return k.read().glance; }; assert.equal(at(0), 0); assert.ok(at(2) < -1, 'right'); assert.ok(at(6) > 1, 'left'); assert.ok(at(4) > 2.5, 'behind');
  s.axes[9] = AT_REST; assert.equal(k.read().glance, 0, 'let go'); s.axes[9] = 9 / 7; assert.equal(k.read().glance, 0, 'a hat that rests above its range');
});
test('a held button changes the view once', () => { const { s, all } = x56(), k = new Sticks(null, null, () => all); s.buttons[2].pressed = true; assert.equal(k.read().view, true); assert.equal(k.read().view, false); });
test('a standard gamepad and settings from older versions still work', () => {
  const g = pad('Xbox 360 Controller (XInput STANDARD GAMEPAD)', [.4, .3, .2, 0], 17, 'standard'), k = new Sticks(null, null, () => [g]), q = k.read(); near(q.roll, .4); near(q.yaw, .2); assert.equal(q.thr, null); g.buttons[7].pressed = true; assert.equal(k.read().fire, true); g.buttons[12].pressed = true; assert.equal(k.read().nudge, 1);
  const o = pad('Old stick (Vendor: 046d Product: c215)', [.1, .2, 0, -.8]), old = new Sticks(null, { roll: [1, -1], thr: [3, -1] }, () => [o]).read(); near(old.roll, -.2); near(old.thr, .912);
});
test('setting up by moving each control: reversed axes, two devices, a stick still held over, and the hat ignored', () => {
  const { s, t, all } = x56(), k = new Sticks(null, null, () => all); s.axes[0] = .01; assert.match(k.teach(), /right/);
  s.axes[9] = -1; assert.equal(k.lesson(.02), null, 'the hat is not an axis'); s.axes[9] = AT_REST;
  s.axes[0] = -.9; assert.match(k.lesson(.02), /back/); assert.equal(k.lesson(.02), null); s.axes[0] = 0; assert.equal(k.lesson(.02), null, 'letting go is not an answer');
  s.axes[1] = 1; assert.match(k.lesson(.02), /pedal/); s.axes[1] = 0; s.axes[5] = -1; assert.match(k.lesson(.02), /throttle right back/); s.axes[5] = 0;
  for (let i = 0; i < 40; i++) assert.equal(k.lesson(.02), null); t.axes[1] = -1; let said = null; for (let i = 0; i < 30; i++) assert.equal(k.lesson(.02), null, 'not while the lever has only just stopped'); for (let i = 0; i < 100 && !said; i++) said = k.lesson(.02); assert.match(said, /forward/); t.axes[1] = 1; assert.match(k.lesson(.02), /trigger/);
  for (const [i, next] of [[4, /watch/], [6, /view/], [7, /jam/], [8, /thumb stick/]]) { s.buttons[i].pressed = true; assert.match(k.lesson(.02), next); s.buttons[i].pressed = false; k.lesson(.02); }
  s.axes[3] = .9; assert.match(k.lesson(.02), /up/); s.axes[3] = 0; k.lesson(.02); s.axes[4] = -.9; assert.match(k.lesson(.02), /^Set/); s.axes[4] = 0;
  assert.deepEqual(k.saved, { gx: ['0738:2221', 3, 1], gy: ['0738:2221', 4, -1], roll: ['0738:2221', 0, -1], pitch: ['0738:2221', 1, 1], yaw: ['0738:2221', 5, -1], thr: ['0738:a221', 1, 1], fire: ['0738:2221', 4], look: ['0738:2221', 6], view: ['0738:2221', 7], jam: ['0738:2221', 8] });
  const later = new Sticks(JSON.parse(JSON.stringify(k.saved)), null, () => [s, t]); s.axes[0] = -1; near(later.read().roll, 1); near(later.read().thr ?? 1, 1);
});
test('skipping everything keeps the usual layout; no device says so', () => {
  const { all } = x56(), k = new Sticks(null, null, () => all); k.teach(); for (let i = 0; i < STEPS.length && k.learn; i++) k.skip(); assert.equal(k.saved, null); assert.equal(k.learn, null); near(k.read().thr, 0);
  assert.match(new Sticks(null, null, () => [null, null]).teach(), /No stick/); assert.equal(nameOf('0738-2221-X56 Stick'), '0738:2221');
});
test('the setup does not take a throttle that is heard for the first time for a stick being moved', () => {
  // As it happened on the real X56: nothing from the throttle until it is touched, and then its levers stand at 151 of 1023 with a switch held down
  const { s, t, all } = x56(), k = new Sticks(null, null, () => all); s.axes[0] = s.axes[1] = .001; t.axes.fill(0); assert.match(k.teach(), /right/); assert.equal(k.lesson(.02), null);
  t.axes = [-.705, -.705, -1, -1, 0, 0, 1, 1]; t.buttons[22].pressed = true; for (let i = 0; i < 20; i++) assert.equal(k.lesson(.02), null, 'nothing was moved');
  s.axes[5] = .75; s.axes[0] = 1; assert.match(k.lesson(.02), /back/); assert.deepEqual(k.learn.out.roll, ['0738:2221', 0, 1], 'the one moved furthest, although the hand twists the stick a little'); s.axes[0] = s.axes[5] = 0; k.lesson(.02);
  s.axes[1] = 1; assert.match(k.lesson(.02), /pedal/); assert.deepEqual(k.learn.out.pitch, ['0738:2221', 1, 1]); s.axes[1] = 0; k.lesson(.02); k.skip(); k.skip();
  assert.match(STEPS[k.learn.i][2], /trigger/); assert.equal(k.lesson(.02), null, 'the switch was down before'); k.begin(); assert.equal(k.learn, null, 'taking off ends a setup left half done');
});
test('settings that put flying on the X56 throttle are thrown away, and a setup can be undone', () => {
  const bad = { roll: ['0738:a221', 0, -1], pitch: ['0738:a221', 1, -1], yaw: ['0738:a221', 2, -1], thr: ['0738:a221', 3, 1], fire: ['0738:2221', 0], look: ['0738:a221', 4], view: ['0738:a221', 3], jam: ['0738:a221', 22] };
  const { s, t, all } = x56(), k = new Sticks(bad, null, () => all); assert.equal(k.saved, null); s.axes[0] = .5; t.axes[0] = -1; const q = k.read(); near(q.roll, .5); near(q.pitch, 0); near(q.thr, 1); assert.match(k.now(), /stick 50 % right\. Rudder in the middle\. Throttle 100 %/);
  const good = { roll: ['0738:2221', 0, -1] }, u = new Sticks(good, null, () => all); u.teach(); u.learn.out = { roll: ['0738:2221', 3, 1] }; u.learn.i = STEPS.length - 1; assert.match(u.skip(), /^Set/); assert.equal(u.saved.roll[1], 3); u.undo(); assert.deepEqual(u.saved, good); u.undo(); assert.equal(u.saved, null);
});
test('a throttle first heard in mid-flight is glided to', () => { const { t, all } = x56(), k = new Sticks(null, null, () => all); t.axes.fill(0); assert.equal(k.read(1 / 60, 1).thr, null); t.axes[0] = t.axes[1] = 1; assert.ok(k.read(1 / 60, 1).thr > .9); near(run(k, 60, 1).at(-1), 0); });
test('the little thumb stick of the X56 only looks around', () => { const { s, all } = x56(), k = new Sticks(null, null, () => all); s.axes[3] = 1; s.axes[4] = -1; s.buttons[3].pressed = true; const q = k.read(); assert.deepEqual(q.gaze, [1, 1, true]); assert.equal(q.roll, 0); assert.equal(q.pitch, 0); assert.equal(q.yaw, 0); assert.equal(q.jam, false); });
