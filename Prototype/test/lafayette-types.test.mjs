// The aircraft of the Escadrille Lafayette's missions against published figures, and whether they are fitted out and flown where they belong
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Aircraft, TYPES, clamp } from '../game/sim.js'; import '../game/lafayette-types.js'; import { LAFAYETTE } from '../game/lafayette.js';
import { FITS } from '../game/cockpits.js'; import { MACHINES } from '../game/fight.js'; import { POSTS } from '../game/gunseat.js'; import { engineOf, gunOf } from '../game/synth.js';
const DT = 1 / 120, near = (x, y, n, p = .05) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 135); let ig = 0;
  for (let i = 0; i < 110 / DT; i++) { const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2); a.stick.pitch = clamp(3 * (clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); }
  assert.ok(Math.abs(a.alt - alt) < 15, type + ' held height'); return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity; for (const kmh of [80, 85, 90, 95, 100]) { const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 1500) { const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35); a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT; } best = Math.min(best, t); } return best;
}
// type: [height, km/h, height, seconds], with the sources in docs/fm-types.md. The climb of the Aviatik is an estimate
const BOOK = { farman: [2000, 135, 2000, 900], caudron_r4: [2000, 130, 2000, 1080], aviatik: [50, 142, 1000, 600] };
for (const [k, [h, v, top, s]] of Object.entries(BOOK)) test(`${TYPES[k].name} flies to the published figures within 5%`, () => { near(level(k, h), v, `${k} at ${h} m`); near(climb(k, top), s, `${k} to ${top} m`); });
test('each has a model, a cockpit, an engine, a gunner and a place in the fight builder', () => {
  const planes = JSON.parse(fs.readFileSync(new URL('../game/planes.json', import.meta.url)));
  for (const k of Object.keys(BOOK)) { const t = TYPES[k], s = planes[k]; assert.ok(s && FITS[k] && MACHINES[k] && engineOf(k), k); assert.ok(gunOf({ type: k, side: MACHINES[k].side, rounds: 1 }), k); assert.ok(t.gunner && POSTS[k], k); assert.ok(s.crew > 1, k);
    const cg = s.wings.filter(w => !w.tailplane).reduce((a, w, _, l) => a + (w.x + w.chord * .33) / l.length, 0), g = s.guns[0]; assert.ok(Math.abs(cg - g.x - t.gunner.x) < .05 && Math.abs(-g.z - t.gunner.z) < .1, `${k}'s observer stands at his gun`); }
});
test('they fly where the history has them', () => {
  const m = id => LAFAYETTE.missions.find(q => q.id === id); assert.equal(m('oberndorf').ward[0], 'farman'); assert.equal(m('photo').ward[0], 'caudron_r4'); assert.equal(m('chaulnes').foes[0][0], 'aviatik'); for (const id of ['oberndorf', 'photo', 'chaulnes']) assert.doesNotMatch(m(id).fact, /stands? in/);
});
