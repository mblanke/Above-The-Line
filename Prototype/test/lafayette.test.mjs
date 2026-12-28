// The Escadrille Lafayette: its aircraft against published figures, and a campaign that is complete, sourced and honest about where it is flown
import test from 'node:test'; import assert from 'node:assert/strict';
import { Aircraft, TYPES, clamp } from '../game/sim.js'; import { LAFAYETTE as L, LIVERIES } from '../game/lafayette.js'; import { fresh, settle } from '../game/campaign.js';
import { CUTTINGS } from '../game/cuttings.js'; import { edition, dayOf } from '../game/news.js'; import { FITS } from '../game/cockpits.js';
const DT = 1 / 120, near = (x, y, n, p = .05) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 140); let ig = 0;
  for (let i = 0; i < 90 / DT; i++) { const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2); a.stick.pitch = clamp(3 * (clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); }
  assert.ok(Math.abs(a.alt - alt) < 15, type + ' held height'); return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity; for (const kmh of [85, 90, 95, 100, 105, 110]) { const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 1500) { const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35); a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT; } best = Math.min(best, t); } return best;
}
test('Nieuport 11, Fokker E.III, Morane P and LVG C.II fly to the published figures within 5%', () => {
  near(level('nieuport11', 2000), 162, 'Nieuport 11 at 2,000 m (Davilla & Soltan)'); near(climb('nieuport11', 2000), 510, 'Nieuport 11 to 2,000 m (Davilla & Soltan)'); near(climb('nieuport11', 3000), 900, 'Nieuport 11 to 3,000 m (Davilla & Soltan)');
  near(level('fokker_e3', 50), 140, 'Fokker E.III at sea level'); near(climb('fokker_e3', 1000), 300, 'Fokker E.III to 1,000 m (Grosz)'); near(climb('fokker_e3', 2000), 720, 'Fokker E.III to 2,000 m (Kondratyev)');
  near(level('morane', 2000), 155.8, 'Morane P at 2,000 m (Davilla & Soltan)'); near(climb('morane', 3000), 950, 'Morane P to 3,000 m (Davilla & Soltan)'); near(level('lvg', 50), 130, 'LVG C.II at sea level');
});
test('the campaign is complete: people, paint, sources, dates, cockpits', () => {
  const parts = L.parts.map(p => L.missions.findIndex(m => m.id === p.start)); assert.deepEqual(parts, [...parts].sort((a, b) => a - b)); assert.equal(parts[0], 0); assert.ok(L.missions.some(m => m.id === L.vacancy)); let last = -Infinity;
  for (const d of L.missions) {
    assert.ok(d.flight.includes(d.lead) && d.flight.every(m => L.roster.includes(m)), d.id); assert.ok(d.fact && d.src.length && d.src.every(k => L.sources[k]), d.id); assert.ok(['documented', 'reconstructed', 'generated'].includes(d.tag), d.id);
    assert.ok(d.where && /far off our map/.test(d.moved), d.id + ' says where it really was'); for (const [n, e] of d.points) assert.ok(Math.abs(n) < 21000 && Math.abs(e) < 19000, d.id); assert.ok(dayOf(d.date) >= last, d.id + ' comes in order'); last = dayOf(d.date); assert.ok(TYPES[d.ride || L.type] && FITS[d.ride || L.type], d.id);
    const i = L.missions.indexOf(d), part = L.parts.findLast((_, k) => parts[k] <= i), idx = id => L.missions.findIndex(m => m.id === id); for (const m of d.flight) { if (part.until?.[m]) assert.ok(i < idx(part.until[m]), `${m} had gone by ${d.id}`); if (part.since?.[m]) assert.ok(i >= idx(part.since[m]), `${m} had not come by ${d.id}`); }
  }
  for (const m of L.roster) { assert.ok(LIVERIES[L.livery[m]], m); assert.ok(L.skill[m], m); } for (const [name, url] of Object.values(L.sources)) assert.ok(name && /^https:/.test(url));
});
test('medals and stripes come one at a time and only once', () => {
  const s = fresh('Test'), win = { fate: 'home', ok: true, claims: [{ what: 'Fokker E.III', ok: true }], lost: [], wards: null }, won = []; for (let i = 0; i < 9; i++) won.push(...(settle(s, win, L).won || []).map(w => w.id || w));
  for (const id of ['croix', 'militaire', 'legion', 'galon1', 'galon2', 'galon4']) assert.equal(won.filter(w => w === id).length, 1, `${id} in ${won}`); assert.ok(!won.includes('galon3'), 'the lead falls vacant only after de Laage\'s death');
});
test('cuttings from home: credited, never early, each printed once, and no claim to have read the articles', () => {
  const seen = new Map(); L.missions.forEach((m, i) => { const e = edition(L.missions, i, 'F'); for (const n of e?.items || []) { assert.ok(!seen.has(n), n.head); seen.set(n, m.id); assert.ok(Date.parse(n.on) <= dayOf(m.date), `${n.head} before ${m.date}`); if (!n.cable) assert.ok(dayOf(m.date) - Date.parse(n.on) >= 9 * 864e5, n.head + ' crossed the sea too fast'); } });
  assert.equal(seen.size, CUTTINGS.length, CUTTINGS.filter(n => !seen.has(n)).map(n => n.head) + ' never printed'); for (const n of CUTTINGS) { assert.match(n.on, /^191[67]-\d\d-\d\d$/); assert.match(n.url, /^https:\/\//); assert.ok(n.from && n.text); }
});
