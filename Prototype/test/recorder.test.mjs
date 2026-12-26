import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Mission, SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { Pilot, rng } from '../game/sim.js'; import { Tape, Replay } from '../game/recorder.js';
import { TOWNS } from '../game/country.js'; import { plan, setHouses } from '../game/towns.js';
test('the recorder plays a mission back as it was flown', () => {
  for (const [war, id] of [[JASTA, 6], [SIXTY, SIXTY.missions.findIndex(m => m.job === 'balloon')]]) {
    const r = rng(5), m = new Mission(war.missions[id], r, {}, false, 1, war), tape = new Tape(m), p = new Pilot(m.me, .8, r), seen = []; let calls = 0;
    for (let i = 0; i < 120 * 240 && !m.done; i++) { const foe = m.b.planes.find(q => q.side !== m.me.side && !q.out), bag = m.b.balloons.find(q => !q.out); if (foe) p.think(foe, 1 / 120, 60); else if (bag) { p.go(bag.pos, 1 / 120, 60); m.me.trigger = Math.hypot(...bag.pos.map((k, j) => k - m.me.pos[j])) < 350; } m.step(1 / 120); const news = m.b.take(); calls += news.length; tape.note(news); tape.step(); if (i % 1200 === 600) seen.push({ t: tape.now, at: m.b.planes.map(q => [...q.pos]) }); }
    const film = new Replay(tape); for (const s of seen) { film.seek(s.t); assert.equal(film.b.planes.length, s.at.length); s.at.forEach((at, j) => assert.ok(Math.hypot(...at.map((k, n) => k - film.all[j].pos[n])) < .6, `${war.id} aircraft ${j} at ${s.t}`)); }
    film.seek(0); let heard = 0; while (!film.ended) { film.step(1 / 60); for (const e of film.b.take()) { heard++; for (const f of ['a', 'by', 'q']) if (f in e && e[f] != null) assert.equal(typeof e[f], 'object'); if (e.kind === 'hit') assert.ok(e.a); } } assert.equal(heard, calls);
  }
});
test('every town has its real houses, and none is out of reach', () => {
  setHouses(JSON.parse(fs.readFileSync(new URL('../game/houses.json', import.meta.url)))); let all = 0; for (const t of TOWNS) { const P = plan(t); assert.ok(P.real, t.name); all += P.homes.length; for (const h of P.homes) assert.ok(Number.isFinite(h.n + h.e + h.turn) && h.long > 2 && h.long < 40 && Math.hypot(h.n - t.at[0], h.e - t.at[1]) < 4600, t.name); } assert.ok(all > 140000, String(all)); setHouses(null);
});
