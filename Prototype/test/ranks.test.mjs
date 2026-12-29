// The ladder: promotions from the first missions to the last ones without a single patrol, no long wait, and careers saved before it keep what they had
import test from 'node:test'; import assert from 'node:assert/strict';
import { SIXTY, fresh, settle } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { LAFAYETTE } from '../game/lafayette.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { CIRCUS } from '../game/circus.js'; import { N23 } from '../game/n23.js';
import { ahead, grade, missing, title } from '../game/ranks.js'; import { rng } from '../game/sim.js';
const WARS = [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS, N23], day = (ok, wins = 0) => ({ fate: 'home', ok, claims: Array.from({ length: wins }, () => ({ what: 'x', ok: true })), lost: [], wards: null });
// chance: that he does the job; down: that he brings somebody down
const career = (war, chance, down, seed) => { const s = fresh('Test'), r = rng(seed), at = []; war.missions.forEach((_, i) => { const n = settle(s, day(r() < chance, r() < down ? 1 : 0), war); for (const q of n.won) if (war.ladder.includes(q)) at.push(i + 1); }); return { s, at }; };
test('every ladder is whole', () => {
  for (const { ladder: L, id } of WARS) { assert.equal(new Set(L.map(q => q.id)).size, L.length); for (const w of [0, 1, 2, 3]) assert.equal(L.filter(q => q.was === w).length, 1, `${id} ${w}`); assert.ok(L.every((q, i) => !i || q.level >= L[i - 1].level && q.flights && q.wins && q.say && q.about)); assert.equal(L.filter(q => q.post).length, 1); assert.ok(L.every(q => q.was === undefined || q.level === q.was)); }
});
test('a good pilot is promoted from the first missions to the last, and never waits long', () => {
  for (const war of WARS) { const { s, at } = career(war, 1, 1, 1), gaps = at.map((n, i) => n - (at[i - 1] || 0)), n = war.missions.length; if (process.env.TELL) console.log(war.id, n, at.join(' '), title(s, war)); assert.equal(at.length, war.ladder.length - 1, `${war.id} reaches the top`); assert.ok(at[0] <= 2); assert.ok(Math.max(...gaps) <= 5, `${war.id} ${at}`); assert.ok(n - at.at(-1) <= 3, `${war.id} ${at}`); }
});
test('an ordinary pilot, who does two jobs in three and wins one fight in three, gets command', () => {
  for (const war of WARS) { let boss = 0, top = 0; for (let i = 0; i < 200; i++) { const { s } = career(war, .67, .33, i * 7 + 1); boss += s.rank === 3; top += s.grade === war.ladder.length - 1; } if (process.env.TELL) console.log(war.id, 'command', boss / 2, '% top', top / 2, '%'); assert.ok(boss > 160, `${war.id} ${boss} of 200`); }
});
test('careers saved before the ladder keep their rank and go on', () => {
  for (const war of WARS) for (const rank of [0, 1, 2, 3]) { const s = { v: 1, name: 'Test', rank, day: 5, victories: 6, claims: 6, flights: 12, medals: [], lost: {}, past: [], log: [{ id: 'x', ok: true }], rep: 0 }, g = grade(s, war); assert.equal(war.ladder[g].was, rank); assert.ok(ahead(s, war)); settle(s, day(true, 1), war); assert.ok(s.rank >= rank && s.grade >= g); assert.ok(s.grade <= g + 1); }
});
test('the bar never runs over, and says so at the top', () => {
  for (const war of WARS) { const s = fresh('Test'); for (let i = 0; i < 60; i++) { const m = missing(s, war); if (m) assert.ok(m.part >= 0 && m.part <= 1); if (s.day < war.missions.length) settle(s, day(i % 2 === 0, i % 3 ? 0 : 2), war); else break; } while (missing(s, war)) { s.sortie = null; settle(s, { ...day(true, 1), sortie: { ride: war.type } }, war); } assert.match(ahead(s, war), /top/); }
});
