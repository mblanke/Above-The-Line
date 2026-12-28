// The instruments agree with the flight model, stay on their boards and do not cover each other
import test from 'node:test';
import assert from 'node:assert/strict';
import { FITS, readings, swing, cockpitSources } from '../game/cockpits.js';
import { Aircraft, TYPES, sightline } from '../game/sim.js';
import '../game/pioneers.js';
import '../game/later-types.js';
import '../game/lafayette-types.js'; import '../game/early-types.js';
import { eyeLevel } from '../game/models.js';
import { readFileSync } from 'node:fs';
const planes = JSON.parse(readFileSync(new URL('../game/planes.json', import.meta.url)));

test('every aircraft has its own fit, with a source', () => {
  for (const t of Object.keys(TYPES)) { assert.ok(FITS[t], t); assert.ok(cockpitSources(t).every(s => s?.[1].startsWith('https://')), t); }
  const looks = Object.values(FITS).map(f => JSON.stringify([f.dials, f.board, f.stick])); assert.equal(new Set(looks).size, looks.length);
});
test('needles move with speed, height, engine and fuel', () => {
  for (const t of Object.keys(TYPES)) {
    const a = new Aircraft(t, [0, 0, -500], 0, 110), b = new Aircraft(t, [0, 0, -3500], 1, 190); a.rpm = 700; a.throttle = .1; b.rpm = 1300; b.m = b.t.m * .9; b.hp.fuel = .5;
    const A = readings(a), B = readings(b); for (const d of FITS[t].dials) if (d.max) { const move = Math.abs(swing(d, A) - swing(d, B)); assert.ok(move > .25, `${t} ${d.of} moved ${move.toFixed(2)} rad`); }
  }
});
test('dials read true: 100 mph, 2 km, 1200 revolutions', () => {
  const half = (d, v) => -2.3 + 4.6 * (v - d.min) / (d.max - d.min), a = new Aircraft('camel', [0, 0, 0], 0, 160.9); a.rpm = 1200; const r = readings(a), of = k => FITS.camel.dials.find(d => d.of === k);
  assert.ok(Math.abs(swing(of('spd'), r) - half(of('spd'), 100)) < .01); assert.ok(Math.abs(swing(of('rpm'), r) - half(of('rpm'), 12)) < .001);
  const b = new Aircraft('albatros_d3', [0, 0, -2000]); const h = FITS.albatros_d3.dials.find(d => d.of === 'alt'); assert.ok(Math.abs(swing(h, readings(b)) - half(h, 2)) < .001);
});
test('dials do not overlap or hang off the board', () => {
  for (const [t, f] of Object.entries(FITS)) f.dials.forEach((d, i) => {
    if (f.board) { assert.ok(Math.abs(d.x) + d.r * 1.1 <= f.board.w / 2 + .012, `${t} ${d.of} off the side`); assert.ok(d.y + d.r <= f.board.top && d.y - d.r >= f.board.top - f.board.h, `${t} ${d.of} off the top or bottom`); }
    for (const e of f.dials.slice(i + 1)) assert.ok(Math.hypot(d.x - e.x, d.y - e.y) > (d.r + e.r) * 1.06, `${t} ${d.of} covers ${e.of}`);
  });
});
test('no top wing stands in front of the gun sight', () => {
  for (const t of Object.keys(TYPES)) { const s = planes[t], pilot = s.cockpits.filter(q => q.faces !== 'aft').at(-1), eye = eyeLevel(s, pilot); assert.ok(eye > pilot.z + .1, `${t} sits too low`);
    for (const w of s.wings.filter(q => !q.tailplane && q.x < pilot.x)) for (const x of [w.x, w.x + w.chord]) { const line = eye + sightline(t, eye) * (pilot.x - x); assert.ok(line < w.z - .07 || line > w.z + .12, `${t}: ${w.name} wing at ${w.z}, line of sight at ${line.toFixed(2)}`); } }
});
