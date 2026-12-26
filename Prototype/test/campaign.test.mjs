import test from 'node:test'; import assert from 'node:assert/strict';
import { Mission, MISSIONS, SIXTY, fresh, settle, ROSTER } from '../game/campaign.js'; import { JASTA, LIVERIES } from '../game/jasta.js'; import { Pilot, rng, clamp } from '../game/sim.js'; import { ground, west } from '../game/battle.js';
const DT = 1 / 60;
// A stand-in for the player: a fair pilot who follows the order on the screen
export function autoplay(def, seed, skill = .7, lost = {}, war = SIXTY) {
  const r = rng(seed), m = new Mission(def, r, lost, false, 1, war), p = new Pilot(m.me, skill, r); let look = 0, foe = null;
  while (!m.done && m.b.t < 920) {
    const me = m.me, fl = ground(me.pos[0], me.pos[1]); if ((look -= DT) < 0) { look = 1; foe = m.foesLeft.filter(f => Math.hypot(...f.pos.map((k, i) => k - me.pos[i])) < (m.home ? 450 : 900)).sort((a, b) => Math.hypot(...a.pos.map((k, i) => k - me.pos[i])) - Math.hypot(...b.pos.map((k, i) => k - me.pos[i])))[0]; }
    if (!me.crashed && !(!me.dead && m.b.avoid(me, fl))) { const q = m.b.balloons.find(q => !q.out); if (foe && !foe.out) p.think(foe, DT, fl); else if (q && !m.home) { const R = Math.hypot(...q.pos.map((k, i) => k - me.pos[i])); if (R < 60) q.skip = m.b.t + 9; if (q.skip > m.b.t) p.go([me.pos[0] + 900, me.pos[1] - 300 * m.dir, -1100], DT, fl); else p.think({ pos: q.pos, v: [0, 0, 0], out: false, speed: 0, nz: 1, phi: 0, local: () => [-1, 0, 0] }, DT, fl); } else p.go(m.b.dodge(me) || m.target || me.pos, DT, fl); }
    m.step(DT); m.b.take();
  }
  return m;
}
for (const war of [SIXTY, JASTA].filter(w => !process.env.WAR || w.id === process.env.WAR)) test(`every ${war.name} mission can be flown to an end, and won`, { timeout: 6e5 }, () => {
  const N = +process.env.N || 8, only = process.env.ONLY; for (const d of war.missions.filter(d => !only || only.split(',').includes(d.id))) { let ok = 0, dead = 0, pow = 0, claims = 0, lost = 0, stuck = 0, T = 0, weakBreak = 0; for (let s = 1; s <= N; s++) { const m = autoplay(d, s * 31, .7, {}, war), r = m.done; if (!r) { stuck++; continue; } ok += r.ok; dead += r.fate === 'killed'; pow += r.fate === 'prisoner'; claims += r.claims.length; lost += r.lost.length; T += r.time; weakBreak += !!m.me.broken; }
    console.log(d.id.padEnd(9), 'won', ok, 'killed', dead, 'prisoner', pow, 'stuck', stuck, 'claims', (claims / N).toFixed(1), 'flight lost', (lost / N).toFixed(1), 'of', d.flight.length, 'min', (T / N / 60).toFixed(1), 'broke', weakBreak); assert.equal(stuck, 0, d.id + ' never ended'); assert.ok(ok >= Math.max(1, Math.floor(N * .2)), d.id + ' is too hard: ' + ok + ' of ' + N); }
});
test('the month adds up', () => {
  const s = fresh(); const win = { fate: 'home', ok: true, claims: [{ what: 'Albatros D.III', ok: true }], lost: ['Cock'], wards: null }; settle(s, win); settle(s, win); const n = settle(s, win); assert.equal(s.rank, 1); assert.ok(n.length); assert.equal(s.lost.Cock, 'corps');
  settle(s, { ...win, claims: [{ what: 'Albatros D.III', ok: false }], lost: [] }); assert.equal(s.victories, 3); assert.equal(s.claims, 4); settle(s, { fate: 'killed', ok: false, claims: [], lost: [] }); assert.equal(s.past.length, 1); assert.equal(s.rank, 0); assert.equal(s.day, 5);
  for (const d of MISSIONS) { for (const m of d.flight) assert.ok(ROSTER.includes(m), m); assert.ok(d.fact && d.src.length && ['documented', 'reconstructed', 'generated'].includes(d.tag)); }
});
test('Jasta 11 is complete', () => {
  for (const d of JASTA.missions) { assert.ok(d.flight.includes(d.lead) && d.flight.every(m => JASTA.roster.includes(m)), d.id); assert.ok(d.fact && d.src.length && d.src.every(k => JASTA.sources[k]), d.id); assert.ok(['documented', 'reconstructed', 'generated'].includes(d.tag)); for (const [n, e] of d.points) assert.ok(Math.abs(n) < 13000 && Math.abs(e) < 19000, d.id); }
  for (const m of JASTA.roster) assert.ok(LIVERIES[JASTA.livery[m]], m); const s = fresh(), win = { fate: 'home', ok: true, claims: [{ what: 'B.E.2c', ok: true }], lost: [] }; assert.ok(settle(s, win, JASTA).some(n => /Iron Cross, Second/.test(n)));
});
