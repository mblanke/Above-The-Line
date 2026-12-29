// The newspapers print real, dated, credited news, never before it happened, and the list of controls matches the code
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { NEWS, credit, edition, dayOf, told, headline } from '../game/news.js'; import { SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { CIRCUS } from '../game/circus.js'; import { DOUAI } from '../game/douai.js'; import { HAWKER } from '../game/hawker.js'; import { EARLY_A, EARLY_C } from '../game/earlynews.js'; import { N23 } from '../game/n23.js'; import { KEYS } from '../game/controls.js';

test('every item says which paper printed it and where to read it', () => { for (const n of [...NEWS.A, ...NEWS.C]) { assert.match(n.on, /^191[5-8]-\d\d-\d\d$/); assert.match(n.from, /191[5-8]$/); assert.match(n.url, /^https:\/\//); assert.ok(n.head && n.text); } });
test('no paper prints news from the future, and none prints the same thing twice', () => {
  const used = new Set(); for (const [C, least] of [[SIXTY, 17], [JASTA, 16], [HAWKER, 12], [CIRCUS, 18], [DOUAI, 11], [N23, 11]]) { const seen = new Set(); let papers = 0; C.missions.forEach((m, i) => { const e = edition(C.missions, i, C.side); if (!e) return; papers++; for (const n of e.items) { assert.ok(Date.parse(n.on) <= dayOf(m.date) + 864e5, `${n.head} in the paper after ${m.date}`); assert.ok(!seen.has(n), n.head); seen.add(n); used.add(n); } }); assert.ok(papers >= least, `${C.name || C.id}: ${papers} papers`); }
  for (const n of [...NEWS.A, ...NEWS.C]) assert.ok(used.has(n), `never printed: ${n.head}`);
});
test('two flights on one day share one paper', () => { const i = JASTA.missions.findIndex(m => m.id === 'six'); assert.equal(edition(JASTA.missions, i, 'C'), null); assert.ok(edition(JASTA.missions, i + 1, 'C')); });
test('a mission without news, or without a date, has no paper', () => { assert.equal(edition([{ date: '3 June 1918' }], 0, 'A'), null); assert.equal(edition([{ date: 'some time' }], 0, 'A'), null); });
test('the report says what happened', () => { const t = told({ title: 'X' }, { ok: true, fate: 'home', lost: ['Hall'], claims: [{ what: 'SPAD', ok: true }, { what: 'SPAD', ok: false }] }).join(' '); assert.match(t, /One victory is confirmed: SPAD\./); assert.match(t, /Hall/); });
test('every key on the Controls page is one the game listens to', () => { const src = ['game.js', 'keys.js', 'signals.js'].map(f => fs.readFileSync(new URL('../game/' + f, import.meta.url), 'utf8')).join(''); for (const k of KEYS) for (const c of k.keys) assert.ok(src.includes(c) || (/^Digit/.test(c) && src.includes('Digit\\d')), c); });
test('no item is credited to a later paper without saying when its news was sent', () => { for (const n of [...NEWS.A, ...NEWS.C]) { const printed = Date.parse(n.from.match(/\d+ \w+ \d{4}$/)[0] + ' UTC'); assert.ok(printed >= Date.parse(n.on), n.head); if (printed > Date.parse(n.on) && !/chronicle/.test(n.from)) assert.match(credit(n), /^News of .*, printed in /); } });

test('a German headline of the new years says what it means, and a mistake of the time is put right', () => { for (const n of EARLY_C) assert.ok(n.en, n.head); const w = EARLY_A.filter(n => n.wrong); assert.ok(w.some(n => /Boelcke lived until 28 October/.test(n.wrong))); });
test('your own pilot makes the headline on a day that deserves it', () => {
  const got = k => ({ fate: 'home', claims: [...Array(k).fill({ what: 'B.E.2c', ok: true }), { what: 'B.E.2c', ok: false }] }), who = 'Leutnant Paul Marchand';
  assert.equal(headline(got(1), who, 1), `First victory for ${who}`); assert.equal(headline(got(2), who, 6), `Fifth victory for ${who}`); assert.equal(headline(got(2), who, 9), `Two in one flight for ${who}`); assert.equal(headline(got(1), who, 7), `Another victory for ${who}`);
  assert.equal(headline(got(0), who, 5), ''); assert.equal(headline(got(1), '', 1), ''); assert.equal(headline({ ...got(0), fate: 'wounded' }, who, 0), `${who} wounded`); assert.equal(headline({ ...got(1), fate: 'killed' }, who, 1), `${who} killed`);
});
