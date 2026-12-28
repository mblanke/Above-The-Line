import test from 'node:test'; import assert from 'node:assert/strict';
import { Mission, MISSIONS, SIXTY, fresh, settle, ROSTER } from '../game/campaign.js'; import { JASTA, LIVERIES } from '../game/jasta.js';  import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { Pilot, rng } from '../game/sim.js'; import { drive, nearest } from '../game/command.js';
const DT = 1 / 60;
// A stand-in for the player: a fair pilot who follows the order on the screen (drive, in command.js)
export function autoplay(def, seed, skill = .7, lost = {}, war = SIXTY) {
  const r = rng(seed), m = new Mission(def, r, lost, false, 1, war), p = new Pilot(m.me, skill, r); let look = 0, foe = null;
  while (!m.done && m.b.t < 920) { if ((look -= DT) < 0) { look = 1; foe = nearest(m); } drive(m, p, foe, DT); m.step(DT); m.b.take(); } return m;
}
for (const war of [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS].filter(w => !process.env.WAR || w.id === process.env.WAR)) test(`every ${war.name} mission can be flown to an end, and won`, { timeout: 6e5 }, () => {
  const N = +process.env.N || 8, only = process.env.ONLY, hard = []; for (const d of war.missions.filter(d => !only || only.split(',').includes(d.id))) { let ok = 0, dead = 0, pow = 0, claims = 0, lost = 0, stuck = 0, T = 0, weakBreak = 0; for (let s = 1; s <= N; s++) { const m = autoplay(d, s * 31, .7, {}, war), r = m.done; if (!r) { stuck++; continue; } ok += r.ok; dead += r.fate === 'killed'; pow += r.fate === 'prisoner'; claims += r.claims.length; lost += r.lost.length; T += r.time; weakBreak += !!m.me.broken; }
    console.log(d.id.padEnd(9), 'won', ok, 'killed', dead, 'prisoner', pow, 'stuck', stuck, 'claims', (claims / N).toFixed(1), 'flight lost', (lost / N).toFixed(1), 'of', d.flight.length, 'min', (T / N / 60).toFixed(1), 'broke', weakBreak); assert.equal(stuck, 0, d.id + ' never ended'); if (ok < Math.max(1, Math.floor(N * .2))) hard.push(d.id + ' ' + ok + ' of ' + N); }
  assert.deepEqual(hard, [], 'too hard');
});
test('the month adds up', () => {
  const s = fresh(); const win = { fate: 'home', ok: true, claims: [{ what: 'Albatros D.III', ok: true }], lost: ['Cock'], wards: null }; settle(s, win); const n = settle(s, win); settle(s, win); assert.equal(s.grade, 1); assert.ok(n.length); assert.equal(s.lost.Cock, 'corps');
  settle(s, { ...win, claims: [{ what: 'Albatros D.III', ok: false }], lost: [] }); assert.equal(s.victories, 3); assert.equal(s.claims, 4); settle(s, { fate: 'killed', ok: false, claims: [], lost: [] }); assert.equal(s.past.length, 1); assert.equal(s.rank, 0); assert.equal(s.day, 5);
  for (const d of MISSIONS) { for (const m of d.flight) assert.ok(ROSTER.includes(m), m); assert.ok(d.fact && d.src.length && ['documented', 'reconstructed', 'generated'].includes(d.tag)); }
});
test('Jasta 11 is complete', () => {
  for (const d of JASTA.missions) { assert.ok(d.flight.includes(d.lead) && d.flight.every(m => JASTA.roster.includes(m) || m in JASTA.skill), d.id); assert.ok(d.fact && d.src.length && d.src.every(k => JASTA.sources[k]), d.id); assert.ok(['documented', 'reconstructed', 'generated'].includes(d.tag)); for (const [n, e] of d.points) assert.ok(Math.abs(n) < 21000 && Math.abs(e) < 19000, d.id); }
  for (const m of JASTA.roster) assert.ok(LIVERIES[JASTA.livery[m]], m); const s = fresh(), win = { fate: 'home', ok: true, claims: [{ what: 'B.E.2c', ok: true }], lost: [] }; assert.ok(settle(s, win, JASTA).some(n => /Iron Cross, Second/.test(n)));
});
