// The early war: its aircraft against published figures, and two campaigns that are complete, sourced and honest about where they are flown
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Aircraft, TYPES, clamp } from '../game/sim.js'; import '../game/pioneers.js'; import { DOUAI, LIVERIES } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { fresh, settle } from '../game/campaign.js';
import { dayOf } from '../game/news.js'; import { FITS } from '../game/cockpits.js'; import { MACHINES } from '../game/fight.js'; import { engineOf, gunOf } from '../game/synth.js';
const DT = 1 / 120, NEW = ['fokker_e1', 'fokker_e4', 'bristol_scout', 'halberstadt', 'fb5', 'morane_l', 'albatros_c1', 'roland'], near = (x, y, n, p = .05) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 130); let ig = 0;
  for (let i = 0; i < 90 / DT; i++) { const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2); a.stick.pitch = clamp(3 * (clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); }
  assert.ok(Math.abs(a.alt - alt) < 15, type + ' held height'); return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity; for (const kmh of [80, 85, 90, 95, 100, 105, 110, 120]) { const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 1500) { const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35); a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT; } best = Math.min(best, t); } return best;
}
// type: [height, km/h, height, seconds], with the sources in docs/early-war.md
const BOOK = { fokker_e1: [50, 130, 1000, 420], fokker_e4: [50, 170, 1000, 240], bristol_scout: [50, 151, 3048, 1110], halberstadt: [50, 150, 1000, 240], fb5: [1500, 113, 1500, 960], morane_l: [50, 125, 1000, 480], albatros_c1: [50, 132, 1000, 585], roland: [50, 165, 1000, 390] };
for (const [k, [h, v, top, s]] of Object.entries(BOOK)) test(`${TYPES[k].name} flies to the published figures within 5%`, () => { near(level(k, h), v, `${k} at ${h} m`); near(climb(k, top), s, `${k} to ${top} m`); });
test('every new aircraft has a model, a cockpit, an engine, a gun and a place in the fight builder', () => {
  const planes = JSON.parse(fs.readFileSync(new URL('../game/planes.json', import.meta.url))); for (const k of NEW) { assert.ok(planes[k] && FITS[k] && MACHINES[k], k); assert.ok(engineOf(k), k); assert.ok(gunOf({ type: k, side: MACHINES[k].side, rounds: 1 }), k); assert.ok(TYPES[k].rounds || TYPES[k].gunner, k); }
  assert.equal(TYPES.be2c_bomb.gunner, undefined); assert.equal(planes.be2c_bomb.guns.length, 0); assert.ok(TYPES.be2c.gunner, 'the ordinary B.E. keeps her observer');
});
for (const C of [DOUAI, HAWKER]) test(`${C.name} is complete: people, sources, dates, cockpits`, () => {
  const idx = id => C.missions.findIndex(m => m.id === id), parts = C.parts.map(p => idx(p.start)); assert.deepEqual(parts, [...parts].sort((a, b) => a - b)); assert.equal(parts[0], 0); assert.ok(idx(C.vacancy) > 9); assert.equal(new Set(C.missions.map(m => m.id)).size, C.missions.length); let last = -Infinity;
  C.missions.forEach((d, i) => {
    assert.ok(d.flight.includes(d.lead) && d.flight.every(m => C.roster.includes(m)), d.id); assert.ok(d.where && d.fact && d.brief && d.src.length && d.src.every(k => C.sources[k]), d.id); assert.ok(['documented', 'reconstructed', 'generated'].includes(d.tag), d.id); if (d.moved) assert.match(d.moved, /off the \w+ edge of our map/, d.id);
    for (const [n, e] of [...d.points, d.foeAt]) assert.ok(Math.abs(n) < 21000 && Math.abs(e) < 19000, d.id); assert.ok(dayOf(d.date) >= last, d.id + ' comes in order'); last = dayOf(d.date); for (const t of [d.ride || C.type, ...d.foes.map(f => f[0])]) assert.ok(TYPES[t] && FITS[t], `${d.id} ${t}`); if (C.side === 'C') assert.ok(d.form, d.id + ': without it the enemy flies to the wrong side of the lines');
    const part = C.parts.findLast((_, k) => parts[k] <= i); for (const m of d.flight) { assert.ok(part.men.includes(m), `${m} is not in the part of ${d.id}`); if (part.until?.[m]) assert.ok(i < idx(part.until[m]), `${m} had gone by ${d.id}`); if (part.since?.[m]) assert.ok(i >= idx(part.since[m]), `${m} had not come by ${d.id}`); }
  });
  for (const m of C.roster) { assert.ok(C.skill[m], m); assert.ok(!C.livery[m] || LIVERIES[C.livery[m]], m); } for (const [name, url] of Object.values(C.sources)) assert.ok(name && /^https:/.test(url)); for (const k of Object.keys(C.sources)) assert.ok(C.missions.some(m => m.src.includes(k)), k + ' is never used');
});
test('eight victories were enough for the Pour le Mérite in January 1916, and everything comes once', () => {
  const s = fresh('Test'), win = { fate: 'home', ok: true, claims: [{ what: 'B.E.2c', ok: true }], lost: [], wards: null }, won = []; for (let i = 0; i < 20; i++) { const n = settle(s, win, DOUAI).won || []; if (n.some(w => w.id === 'merit')) assert.equal(s.victories, 8); won.push(...n.map(w => w.id)); }
  for (const id of ['iron2', 'iron1', 'house', 'merit', ...DOUAI.steps.map(q => q.id)]) assert.equal(won.filter(w => w === id).length, 1, `${id} in ${won}`);
});
