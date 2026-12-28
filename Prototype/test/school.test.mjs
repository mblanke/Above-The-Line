// Can every lesson be passed by someone who does what the instructor says, with nothing but the keys? And does the instructor notice mistakes?
import test from 'node:test'; import assert from 'node:assert/strict';
import { LESSONS, CONTROLS, BOOKS } from '../game/school.js';
import { KEYS } from '../game/controls.js';
import { fly, PUPIL } from './pupil.mjs';
const D = Math.PI / 180;

test('the school teaches from take-off to deflection shooting, with sources for what it says about the past', () => {
  const ids = LESSONS.map(l => l.id); assert.ok(ids.indexOf('takeoff') < ids.indexOf('stall') && ids.indexOf('stall') < ids.indexOf('spin') && ids.indexOf('guns') < ids.indexOf('deflection'));
  for (const l of LESSONS) for (const s of Object.values(l.then || {})) assert.ok(BOOKS[s[1]]?.[1].startsWith('https://'), l.id);
  for (const [k, c] of Object.entries(CONTROLS)) assert.ok(c.text || KEYS.some(q => q.keys.includes(c.code)), `${k} is a key in controls.js`);
  for (const l of LESSONS) for (const s of l.steps) if (Array.isArray(s.keys)) for (const k of s.keys) assert.ok(k === '+' || CONTROLS[k], k);
});
for (const l of LESSONS) test(`${l.id}: a willing pupil passes with the keys`, () => {
  for (const side of ['sixty', 'jasta']) { const N = l.id === 'fight' ? 5 : 1; let won = 0; for (let seed = 1; seed <= N; seed++) {
    const { run, m, lines } = fly(l.id, side, PUPIL[l.id], { seed }); const ok = run.result?.passed; won += !!ok; console.log(side, seed, ok ? 'passed' : `NOT passed at step ${run.i + 1}: ${m.cause || run.text}`, run.b.t.toFixed(0) + ' s', 'tries', run.tries, (run.result?.rows || []).map(x => x.join(' ')).join('; '), process.env.TALK ? [...lines] : ''); }
    assert.ok(won >= (l.id === 'fight' ? 3 : N), `${l.id} ${side}: ${won} of ${N}`); }
});

// ---------- pupils who get it wrong ----------
const says = (r, re, what) => assert.ok([...r.lines].some(l => re.test(l)), `${what}: ${[...r.lines].join(' | ')}`);
test('the instructor notices the usual mistakes', () => {
  says(fly('controls', 'sixty', () => ({ roll: -1 }), { secs: 3 }), /That is left/, 'the wrong key');
  says(fly('controls', 'sixty', r => r.i < 4 ? PUPIL.controls(r) : { pitch: -.5 }, { secs: 30 }), /pushes the nose down/, 'the wrong way up');
  says(fly('takeoff', 'jasta', r => ({ throttle: 1, roll: r.i === 1 ? .5 : 0 }), { secs: 14 }), /Swinging right/, 'swinging');
  says(fly('takeoff', 'sixty', r => { r.me.forgive = false; return { throttle: 1, pitch: r.me.rolling ? r.i > 1 ? 1 : 0 : 1 }; }, { secs: 60 }), /Too steep|Too slow/, 'climbing too steeply'); // forgiving flying lowers the nose in time, so this mistake is only there without it
  says(fly('turns', 'sixty', r => ({ roll: (47 * D - r.me.phi) * 2, pitch: r.i ? -.25 : 0 }), { secs: 14 }), /Pull|pull|height/, 'banking without pulling');
  says(fly('landing', 'sixty', r => ({ throttle: r.i ? .9 : .3, roll: -r.me.phi * 2 }), { secs: 60 }), /high|fast/i, 'too much engine');
  says(fly('stall', 'sixty', r => r.i < 2 ? PUPIL.stall(r) : { pitch: 1, throttle: 1 }, { secs: 20 }), /Let go of the stick/, 'still pulling');
  says(fly('spin', 'jasta', r => r.i < 5 ? PUPIL.spin(r) : { pitch: 1, yaw: r.way, throttle: 0 }, { secs: 60 }), /other pedal/, 'the wrong pedal');
});
test('the instructor says which way the shots go: behind a turning target, and over or under a straight one', () => {
  const at = (id, off) => fly(id, 'sixty', r => { if (id === 'guns' && r.i < 2) { r.skip(); r.skipped = false; } const f = r.foe, m = r.me; r.hits = 0;      // held in place beside him, sighting where it is told to
    if (id === 'guns') { m.pos = [f.pos[0] - 100, f.pos[1], f.pos[2]]; f.q = [1, 0, 0, 0]; f.v = [33, 0, 0]; } else { m.pos = [f.pos[0] - f.v[1] * 3, f.pos[1] + f.v[0] * 3, f.pos[2]]; }
    const R = Math.hypot(...f.pos.map((k, i) => k - m.pos[i])), d = f.pos.map((k, i) => (k - m.pos[i]) / R), psi = Math.atan2(d[1], d[0]), th = Math.asin(-d[2]) + off, c = Math.cos(th / 2), s = Math.sin(th / 2), e = Math.cos(psi / 2), g = Math.sin(psi / 2); m.q = [c * e, -s * g, s * e, c * g]; m.v = [Math.cos(psi) * 40, Math.sin(psi) * 40, 0]; m.w = [0, 0, 0]; m.attitude(); m.jam = 0; m.heat = 0; return { fire: r.b.t % 1.2 < .7 }; }, { secs: 7 });
  says(at('deflection', 0), /behind him. Aim further ahead/, 'aiming straight at a crossing target'); says(at('guns', .05), /over him. Aim lower/, 'too high'); says(at('guns', -.05), /under him. Aim higher/, 'too low');
});
test('too low, too long and lost targets are put right, and a crash ends the lesson', () => {
  const low = fly('turns', 'sixty', r => ({ pitch: (-.35 - r.me.th) * 4, roll: -r.me.phi * 2, throttle: .3 }), { secs: 60 }); assert.ok(low.run.tries >= 1 && !low.m.crashed && low.run.up > 200, `${low.run.tries} ${low.run.up}`); says(low, /back up/, 'too low');
  const long = fly('landing', 'jasta', r => ({ roll: -r.me.phi * 2, throttle: r.i ? .8 : .3, pitch: (.02 - r.me.th) * 5 }), { secs: 150 }); assert.ok(long.run.tries >= 1); says(long, /Too long/, 'too long');
  const lost = fly('guns', 'sixty', r => ({ roll: r.i && r.stepT < 25 && r.turned < 3 ? (50 * D - r.me.phi) * 2 : -r.me.phi * 2, pitch: r.me.phi > .3 ? .5 : 0, look: r.i === 0 }), { secs: 90 }); says(lost, /comes again/, 'a lost target');
  const crash = fly('takeoff', 'sixty', r => r.i < 3 ? PUPIL.takeoff(r) : { pitch: -1, throttle: 1 }, { secs: 90 }); assert.ok(crash.m.crashed && crash.run.done && !crash.run.result.passed);
});
test('skipping a step leaves the lesson out of the log book', () => { const { run } = fly('controls', 'sixty', r => { r.skip(); }, { secs: 10 }); assert.ok(run.result.skipped && !run.result.passed && run.done); });
