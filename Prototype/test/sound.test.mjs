// The sounds are worked out, so they can be measured: right beat, clean joins, nothing broken.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as S from '../game/synth.js'; import { TYPES } from '../game/sim.js';
const R = 24000;
// Strength of one frequency
const tone = (d, f) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += d[i] * Math.cos(2 * Math.PI * f * i / R); b += d[i] * Math.sin(2 * Math.PI * f * i / R); } return Math.hypot(a, b) / d.length; };
test('every engine beats at half its cylinders for each turn', () => { for (const kind in S.ENGINES) for (const rpm of [900, 1250]) { const d = S.engine(R, kind, rpm), f = S.firing(kind, rpm), here = tone(d, f); for (const off of [.87, 1.13]) assert.ok(here > 3 * tone(d, f * off), `${kind} at ${rpm}`); } });
test('a Mercedes at 1,400 turns fires 70 times a second, a Le Rhône at 1,200 fires 90', () => { assert.equal(S.firing('mercedes', 1400), 70); assert.equal(S.firing('rhone', 1200), 90); });
test('loops join without a click', () => { for (const [n, d] of [...Object.keys(S.ENGINES).map(k => [k, S.engine(R, k, 900)]), ...['buffet', 'flap', 'roll', 'flames', 'barrage'].map(k => [k, S[k](R)])]) { let most = 0; for (let i = 1; i < d.length; i++) most = Math.max(most, Math.abs(d[i] - d[i - 1])); assert.ok(Math.abs(d[0] - d.at(-1)) <= most * 1.05, n); } });
test('every sound is finite, fits, and ends in silence', () => { const one = { ...Object.fromEntries(Object.keys(S.GUNS).map(g => [g, S.shot(R, g, 1)])), crack: S.crack(R), shell: S.shell(R), fragments: S.fragments(R), strike: S.strike(R, 2), smash: S.smash(R, 2), backfire: S.backfire(R), creak: S.creak(R), cock: S.handle(R, S.COCK), drum: S.handle(R, S.DRUM) }; for (const [n, d] of Object.entries(one)) { assert.ok(d.every(v => Math.abs(v) <= 1), n); assert.ok(Math.abs(d.at(-1)) < .01, n + ' ends'); } });
test('every aircraft has an engine and a gun', () => { for (const type in TYPES) { assert.ok(S.ENGINES[S.engineOf(type, TYPES[type].spins)], type); assert.ok(S.GUNS[S.gunOf({ type, side: 'A', rounds: 1 })], type); } assert.equal(S.gunOf({ type: 'nieuport', side: 'A' }), 'lewis'); assert.equal(S.gunOf({ type: 'albatros_d3', side: 'C' }), 'spandau'); assert.equal(S.gunOf({ type: 'dfw', side: 'C' }, true), 'parabellum'); });
test('every piece of music is there', () => { const at = new URL('../game/music/', import.meta.url), list = JSON.parse(fs.readFileSync(new URL('tracks.json', at))); for (const k of ['film_dawn', 'film_lines', 'film_evening', 'theme', 'sixty', 'jasta', 'circus', 'lafayette', 'fa62', 'sq24', 'stalk', 'fight', 'blaze', 'home', 'lost', 'honour']) { assert.ok(list[k].length > 20, k); assert.ok(fs.statSync(new URL(list[k].file, at)).size > 2e5, k); } });
test('the list holds every sound the game asks for', () => { for (const k of ['wind', 'buffet', 'flap', 'roll', 'flames', 'barrage', ...Object.keys(S.GUNS), 'crack', 'shell', 'fragments', 'strike', 'smash', 'wreck', 'backfire', 'creak', 'cock', 'drum', 'jam', ...Object.keys(S.ENGINES).map(e => 'engine ' + e)]) assert.ok(S.LIST[k]?.[1].length, k); assert.equal(S.LIST.wind[1].length, 2); });
test('every screen of every campaign asks for a piece that exists', async () => {
  const { music } = await import('../game/music.js'), { SIXTY } = await import('../game/campaign.js'), { JASTA } = await import('../game/jasta.js'), { LAFAYETTE } = await import('../game/lafayette.js'), { DOUAI } = await import('../game/douai.js'), { HAWKER } = await import('../game/hawker.js'), { CIRCUS } = await import('../game/circus.js'), fs = await import('node:fs');
  const list = JSON.parse(fs.readFileSync(new URL('../game/music/tracks.json', import.meta.url))), asked = [], scene = music.scene; music.scene = n => asked.push(n);
  try { for (const war of [SIXTY, JASTA, LAFAYETTE, DOUAI, HAWKER, CIRCUS]) for (const card of ['brief', 'tale', 'debrief', 'end', 'ending']) for (const won of [true, false]) music.card(card, war.id, won); } finally { music.scene = scene; }
  assert.equal(asked.length, 12 * 5); for (const n of asked) { assert.ok(list[n], n); assert.ok(fs.existsSync(new URL('../game/music/' + list[n].file, import.meta.url)), list[n].file); }
});
test('each campaign has a piece of its own', async () => { const { music } = await import('../game/music.js'), src = fs.readFileSync(new URL('../game/game.js', import.meta.url), 'utf8'), ids = src.match(/const CAMPAIGNS = \{(.*?)\}/)[1].match(/(\w+):/g).map(k => k.slice(0, -1)); assert.deepEqual([...music.own].sort(), ids.sort()); });
test('the three layers of the fight are equally long, so they stay together', () => { const T = JSON.parse(fs.readFileSync(new URL('../game/music/tracks.json', import.meta.url))); assert.equal(T.stalk.length, T.fight.length); assert.equal(T.blaze.length, T.fight.length); });
test('the music follows the fight', async () => {
  const { music } = await import('../game/music.js'), { scene, blend } = music, log = [];
  music.scene = n => { music.want = n; log.push(n); }; music.blend = () => log.push(music.mood);
  const fly = (secs, near, o) => { log.length = 0; for (let t = 0; t < secs; t += .08) music.fight(near, .08, o); return [...log]; };
  try {
    music.want = null; music.calm(); assert.deepEqual(fly(20, 5000), [], 'nobody about'); assert.deepEqual(fly(6, 1400), ['fight'], 'in sight: only the heartbeat'); assert.deepEqual(fly(3, 500), [1]); assert.deepEqual(fly(1, 200, { hot: true }), [], 'one burst is not a crisis');
    assert.deepEqual(fly(3, 200, { hot: true }), [2]); assert.deepEqual(fly(15, 900), [1], 'they draw off'); assert.deepEqual(fly(4, 200), []); assert.deepEqual(fly(20, 1e5), ['clear'], 'all down: a major chord, once');
    assert.deepEqual(fly(6, 1400), ['fight']); assert.deepEqual(fly(20, 1e5), [null], 'nobody fought: it only fades'); fly(6, 1400); assert.deepEqual(fly(1, 1400, { gone: true }), [null], 'you are down yourself');
  } finally { Object.assign(music, { scene, blend, want: null }); music.calm(); }
});
