import test from 'node:test'; import assert from 'node:assert/strict';
import { Aircraft, Guns, Pilot, clamp, rng } from '../game/sim.js'; import { Battle } from '../game/battle.js';
// The later machines: S.E.5a and Fokker D.VII against published figures (docs/fm-types.md), the S.E.5a's two guns, and whether the fights are fair
const DT = 1 / 120, near = (x, y, p, n) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 165); let ig = 0;
  for (let i = 0; i < 100 / DT; i++) { const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2); a.stick.pitch = clamp(3 * (clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); }
  assert.ok(Math.abs(a.alt - alt) < 15, 'held height'); return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity; for (const kmh of [105, 110, 115, 120, 125]) { const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 1500) { const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35); a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT; } best = Math.min(best, t); } return best;
}
test('S.E.5a and Fokker D.VII fly to the published figures within 5%', () => {
  const s = [level('se5a', 50), level('se5a', 3048), climb('se5a', 3048)], d = [level('d7', 50), climb('d7', 3000)]; console.log('se5a', s.map(Math.round), 'd7', d.map(Math.round));
  near(s[0], 217, .05, 'S.E.5a at sea level (Mason)'); near(s[1], 203, .05, 'S.E.5a at 10,000 ft (Green and Swanborough)'); assert.ok(s[2] > 620 && s[2] < 795, 'S.E.5a to 10,000 ft lies between Mason and Green: ' + s[2]);
  near(d[0], 189, .05, 'D.VII at sea level (Herris, Profile 25)'); near(d[1], 829, .05, 'D.VII to 3,000 m (Flugsport 1919)');
});
test('S.E.5a fires a Vickers and a Lewis, changes drums, and keeps the Lewis when the Vickers jams', () => {
  const b = new Battle(rng(3)), a = b.add({ type: 'se5a', side: 'A', player: true, at: [0, -3000, 1500] }); let top = 0, own = 0, jams = 0, changes = 0, was = 0;
  a.trigger = true; b.flak = () => {};
  for (let i = 0; i < 90 / DT; i++) { if (a.jam) { jams++; a.jam = 0; } a.stick.roll = clamp(-2 * a.phi); a.stick.pitch = clamp((.03 - a.th) * 2); b.step(DT); for (const e of b.take()) if (e.kind === 'shot') e.top ? top++ : own++; if (a.top.reload && !was) changes++; was = a.top.reload; }
  assert.equal(top, 388); assert.equal(own + jams, 400, 'a jam costs one round'); assert.equal(changes, 3); assert.ok(a.spent);
  const c = new Aircraft('se5a', [0, 0, -1000]), g = new Guns(() => .5); c.trigger = true; c.jam = 1; assert.ok(!g.fire(c) && g.fireTop(c)); assert.ok(!g.fireTop(new Aircraft('camel', [0, 0, -1000])));
});
test('S.E.5a: the Lewis crosses the Vickers at the sight, 120 m ahead', () => {
  const a = new Aircraft('se5a', [0, 0, -1000], 0, 150), g = new Guns(() => .5); a.trigger = true; a.q = [1, 0, 0, 0]; a.v = [42, 0, 0]; g.fire(a); g.fireTop(a); let t = 0; while (g.list[0].p[0] - 42 * t < 120) { g.step(DT, []); t += DT; }
  assert.ok(Math.abs(g.list[0].p[2] - g.list[1].p[2]) < .15, `${g.list[0].p[2]} ${g.list[1].p[2]}`);
});
// Ten minutes, not five: before tactics.js, 13 of the 30 fights with the S.E.5a that ended did so because somebody flew into the ground. Pilots who no longer do that need longer to settle it
test('equal pilots: the D.VII can win and lose against the Camel and the S.E.5a, and does not fly itself into the ground', () => {
  for (const [x, y] of [['d7', 'camel'], ['d7', 'se5a']]) { let up = 0, down = 0, fell = 0;
    for (let s = 1; s <= 40; s++) { const b = new Battle(rng(s * 17)); b.flak = () => {}; const q = b.add({ type: x, side: 'C', skill: .7, at: [0, 3000, 1500], heading: s, sees: 9e3 }), p = b.add({ type: y, side: 'A', skill: .7, at: [700, 3300, 1500], heading: s * 2, sees: 9e3 }); while (b.t < 600 && !q.out && !p.out) b.step(DT); if (p.out && !q.out) up++; else if (q.out && !p.out) down++; if (q.crashed && !q.lastHit && !q.downedBy) fell++; }
    console.log(x, 'against', y, up, '-', down, 'unforced', fell); assert.ok(up + down >= 15 && Math.min(up, down) >= 3, `${x} ${y} ${up}-${down}`); assert.equal(fell, 0); }
});
