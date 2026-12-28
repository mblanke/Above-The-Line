// The aircraft of 1917 and 1918 against published figures, and whether they are fitted out and flown where they belong
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Aircraft, Guns, TYPES, clamp } from '../game/sim.js'; import '../game/later-types.js'; import { CIRCUS } from '../game/circus.js'; import { JASTA } from '../game/jasta.js';
import { FITS } from '../game/cockpits.js'; import { MACHINES } from '../game/fight.js'; import { POSTS } from '../game/gunseat.js'; import { engineOf, gunOf } from '../game/synth.js';
const DT = 1 / 120, near = (x, y, n, p = .05) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 165); let ig = 0;
  for (let i = 0; i < 110 / DT; i++) { const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2); a.stick.pitch = clamp(3 * (clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); }
  assert.ok(Math.abs(a.alt - alt) < 15, type + ' held height'); return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity; for (const kmh of [95, 105, 115, 125]) { const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 1500) { const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35); a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT; } best = Math.min(best, t); } return best;
}
// type: [height, km/h, height, seconds], with the sources in docs/fm-types.md
const BOOK = { dh5: [3048, 164, 1981, 415], nieuport28: [2000, 198, 2000, 330], spad13: [2000, 218, 2000, 280], fk8: [50, 153, 1981, 924], dh9: [3048, 176, 3048, 1110], breguet: [50, 195, 3000, 990] };
for (const [k, [h, v, top, s]] of Object.entries(BOOK)) test(`${TYPES[k].name} flies to the published figures within 5%`, () => { near(level(k, h), v, `${k} at ${h} m`); near(climb(k, top), s, `${k} to ${top} m`); });
test('each has a model, a cockpit, an engine, guns and a place in the fight builder', () => {
  const planes = JSON.parse(fs.readFileSync(new URL('../game/planes.json', import.meta.url)));
  for (const k of Object.keys(BOOK)) { const t = TYPES[k], s = planes[k]; assert.ok(s && FITS[k] && MACHINES[k] && engineOf(k), k); assert.ok(gunOf({ type: k, side: 'A', rounds: 1 }), k); assert.ok(t.rounds > 0, k); assert.equal(!!t.gunner, !!POSTS[k], k); assert.equal(s.crew, t.gunner ? 2 : 1, k);
    const cg = s.wings.filter(w => !w.tailplane).reduce((a, w, _, l) => a + (w.x + w.chord * .33) / l.length, 0), nose = s.guns.filter(g => !g.aft); for (const y of t.gun.side || [t.gun.y]) assert.ok(nose.some(g => Math.abs((g.y || 0) - y) < .02), `${k}: a gun stands at ${y}`); assert.ok(nose.some(g => Math.abs(-g.z - t.gun.z) < .07), k);
    if (t.gunner) { const g = s.guns.find(q => q.aft); assert.ok(Math.abs(cg - g.x - t.gunner.x) < .05 && Math.abs(-g.z - t.gunner.z) < .05, `${k}'s observer stands at his gun`); } }
});
test('guns that stand on one side fire from that side', () => {
  for (const [k, y] of [['nieuport28', [-.42, -.14]], ['breguet', [-.32]], ['spad13', [-.15, .15]]]) { const a = new Aircraft(k, [0, 0, -1000], 0, 160), g = new Guns(() => .5), at = new Set(); g.shoot = m => at.add(+(m[1] - a.pos[1]).toFixed(2)); a.phi = 0; a.trigger = true; for (let i = 0; i < 4; i++) { a.cool = 0; g.fire(a); } assert.deepEqual([...at].sort((p, q) => p - q), y, k); }
});
test('they fly where they belong, and nothing stands in for them any more', () => {
  const day = (C, id) => C.missions.find(m => m.id === id).foes.map(f => f[0]), has = (C, id, t) => assert.ok(day(C, id).includes(t), `${id} has no ${t}`);
  has(CIRCUS, 'hundred', 'fk8'); has(CIRCUS, 'soissons', 'breguet'); has(CIRCUS, 'soissons', 'spad13'); has(CIRCUS, 'villers', 'spad13'); has(CIRCUS, 'americans', 'nieuport28');
  const later = JASTA.missions; has({ missions: later }, 'bourlonwood', 'dh5'); has({ missions: later }, 'fokker', 'dh9'); for (const C of [CIRCUS, JASTA]) for (const m of C.missions) assert.doesNotMatch(m.fact, /stands? in for/, m.id);
});
