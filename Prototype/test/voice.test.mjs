// What is said aloud: the right words, by the right man, and not too often.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import { CALLS, aloud } from '../game/voicelines.js'; import { voice } from '../game/voice.js'; import { sound } from '../game/sound.js'; import { where } from '../game/signals.js'; import { lines } from '../game/talk.js';
test('every place an enemy can be has a call', () => { const me = { pos: [0, 0, -1000], psi: 0 }; for (let a = 0; a < 6.28; a += .1) for (const up of [-400, 0, 400]) { const k = 'enemy ' + where(me, { pos: [Math.cos(a) * 900, Math.sin(a) * 900, -1000 - up] }); assert.ok(CALLS[k], k); } });
test('what is heard leaves out names, numbers and rank', () => {
  assert.equal(aloud('The Sopwith Camel is ready, Captain. Tanks full, guns loaded. Climb in when you like.', 'Captain'), 'She is ready. Tanks full, guns loaded. Climb in when you like.');
  assert.equal(aloud('The wind is in the west, 29 kilometres an hour. Mind it when you turn, sir.'), 'The wind is in the west. Mind it when you turn, sir.'); assert.equal(aloud('That is 7 now, sir. We are keeping count in here.'), 'That is another one, sir. We are keeping count in here.');
});
test('whatever a man on the ground says is on the list to record', () => {
  const all = new Set(JSON.parse(execFileSync('node', [new URL('../../Tools/voices/lines.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')])).map(l => l.who + '|' + l.key));
  for (const call of ['sir', 'Herr Leutnant', 'Captain Marchand']) for (const wind of [[0, 1], [5, 5], [-9, 3]]) for (const last of [null, { ok: false }]) for (const role of ['own', 'mechanic', 'pilot'])
    for (const t of lines(role, { type: 'Fokker Dr.I', spins: true, call, surname: 'Marchand', wind, hour: 6, title: 'A "quiet" day', flights: 1, victories: 12, last, lost: true, foe: 'Sous-lieutenant Nungesser' })) { const k = (role === 'pilot' ? 'mate1' : 'mechanic') + '|' + aloud(t, call); assert.ok(all.has(k), k); }
});
test('one voice at a time, the pressing one first, and nobody repeats himself', () => {
  const played = [], keep = { play: voice.play, ctx: sound.ctx }; sound.ctx = { currentTime: 100 }; voice.list = { en: Object.fromEntries(['mate1', 'mate2', 'you'].map(w => [w, Object.fromEntries(Object.keys(CALLS).map(k => [k, [k]]))])) }; voice.play = (f, { weight }) => { played.push(f); voice.now = { weight, at: sound.ctx.currentTime, s: { stop() {} } }; };
  try {
    assert.ok(voice.call('got')); sound.ctx.currentTime += .1; assert.ok(!voice.call('tail'), 'not in the first moment'); sound.ctx.currentTime += .5; assert.ok(voice.call('tail'), 'danger cuts in'); assert.ok(!voice.call('lost')); voice.now = null; assert.ok(!voice.call('tail'), 'said already'); sound.ctx.currentTime += 20; assert.ok(voice.call('tail')); assert.deepEqual(played, ['got', 'tail', 'tail']);
    voice.on = false; voice.now = null; assert.ok(!voice.call('scouts')); voice.on = true; voice.quiet = true; assert.ok(!voice.call('scouts'), 'a lesson'); voice.quiet = false; voice.lang = 'xx'; assert.ok(!voice.call('scouts'), 'no recording: silence');
  } finally { Object.assign(voice, { play: keep.play, now: null, list: null, last: {}, on: true, lang: 'en' }); sound.ctx = keep.ctx; }
});
test('each squadron has its own voices', async () => {
  const { LAFAYETTE } = await import('../game/lafayette.js'), { N23 } = await import('../game/n23.js'), of = (...a) => { voice.side(...a, true); return voice.lang; };
  assert.deepEqual([of(null, false), of({ id: 'sixty' }, false), of(LAFAYETTE, false), of(N23, false), of({ id: 'jasta' }, true)], ['en', 'en', 'us', 'fr', 'de']); of(null, false); voice.quiet = false;
  assert.equal(aloud('Up since three, mon ami. They fly better if you warm the oil first.', 'mon ami', true), 'Up since three, sir. They fly better if you warm the oil first.');
});
test('a wingman near you warns you, one far away or an enemy does not', () => {
  const said = [], call = voice.call, at = (n, side, more) => ({ pos: [n, 0, 0], side, ...more }), me = at(0, 'A'); voice.call = (k, n) => { said.push([k, n]); return true; };
  try { assert.ok(!voice.warn(me, [me, at(100, 'C')])); assert.ok(!voice.warn(me, [me, at(1300, 'A'), at(50, 'A', { out: true })])); assert.ok(voice.warn(me, [me, at(100, 'C'), at(600, 'A')])); assert.deepEqual(said, [['tail', 2]]); } finally { voice.call = call; }
});
test('every recording on the list is there', () => {
  const at = new URL('../game/voices/', import.meta.url), f = new URL('list.json', at); if (!fs.existsSync(f)) return;
  for (const [lang, people] of Object.entries(JSON.parse(fs.readFileSync(f)))) { const all = fs.readFileSync(new URL(lang + '.mp3', at)); for (const l of Object.values(people)) for (const [key, takes] of Object.entries(l)) for (const [from, size] of takes) assert.ok(size > 800 && from + size <= all.length && (all.toString('latin1', from, from + 3) === 'ID3' || all[from] === 255), lang + ' ' + key); }
  const L = JSON.parse(fs.readFileSync(f)); for (const lang of ['en', 'us', 'de', 'fr']) for (const { who, key } of JSON.parse(execFileSync('node', [new URL('../../Tools/voices/lines.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')]))) assert.ok(L[lang][who]?.[key]?.length, `${lang} ${who} ${key}: record it (docs/voices.md)`); });
