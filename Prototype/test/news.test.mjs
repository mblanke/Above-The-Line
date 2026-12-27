// The newspapers print real, dated, credited news, never before it happened, and the list of controls matches the code
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { NEWS, edition, dayOf, told } from '../game/news.js'; import { SIXTY } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { KEYS } from '../game/controls.js';

test('every item says which paper printed it and where to read it', () => { for (const n of [...NEWS.A, ...NEWS.C]) { assert.match(n.on, /^1917-\d\d-\d\d$/); assert.match(n.from, /1917$/); assert.match(n.url, /^https:\/\//); assert.ok(n.head && n.text); } });
test('no paper prints news from the future, and none prints the same thing twice', () => {
  for (const C of [SIXTY, JASTA]) { const seen = new Set(); let papers = 0; C.missions.forEach((m, i) => { const e = edition(C.missions, i, C.side); if (!e) return; papers++; for (const n of e.items) { assert.ok(Date.parse(n.on) <= dayOf(m.date) + 864e5, `${n.head} in the paper after ${m.date}`); assert.ok(!seen.has(n), n.head); seen.add(n); } }); assert.ok(papers >= 9, `${C.name}: ${papers} papers`); assert.equal(seen.size, NEWS[C.side].length, `${C.name}: ${NEWS[C.side].filter(n => !seen.has(n)).map(n => n.head)} never printed`); }
});
test('two flights on one day share one paper', () => { const i = JASTA.missions.findIndex(m => m.id === 'six'); assert.equal(edition(JASTA.missions, i, 'C'), null); assert.ok(edition(JASTA.missions, i + 1, 'C')); });
test('a mission without news, or without a date, has no paper', () => { assert.equal(edition([{ date: '3 June 1918' }], 0, 'A'), null); assert.equal(edition([{ date: 'some time' }], 0, 'A'), null); });
test('the report says what happened', () => { const t = told({ title: 'X' }, { ok: true, fate: 'home', lost: ['Hall'], claims: [{ what: 'SPAD', ok: true }, { what: 'SPAD', ok: false }] }).join(' '); assert.match(t, /One victory is confirmed: SPAD\./); assert.match(t, /Hall/); });
test('every key on the Controls page is one the game listens to', () => { const src = ['game.js', 'keys.js', 'signals.js'].map(f => fs.readFileSync(new URL('../game/' + f, import.meta.url), 'utf8')).join(''); for (const k of KEYS) for (const c of k.keys) assert.ok(src.includes(c) || (/^Digit/.test(c) && src.includes('Digit\\d')), c); });
