// The films: every scene can be shown, every word of the campaigns is read, and the music fits the cuts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SIXTY } from '../game/campaign.js';
import { JASTA } from '../game/jasta.js';
import { LAFAYETTE } from '../game/lafayette.js';
import { DOUAI } from '../game/douai.js';
import { HAWKER } from '../game/hawker.js';
import { CIRCUS } from '../game/circus.js';
import { N23 } from '../game/n23.js';
import { OPENING } from '../game/opening.js';
import { attitude, beside, circle, path } from '../game/flight-paths.js';
import { scene, share } from '../game/scenes.js';

const ALL = { sixty: SIXTY, jasta: JASTA, lafayette: LAFAYETTE, fa62: DOUAI, sq24: HAWKER, circus: CIRCUS, n23: N23 },
  tracks = JSON.parse(fs.readFileSync(new URL('../game/music/tracks.json', import.meta.url))),
  long = set => set.shots.reduce((t, s) => t + s.len, 0);
const sound = film => {
  for (const set of film.sets) {
    assert.ok(set.at.length === 2 && set.weather && set.shots.length, film.name);
    assert.ok(tracks[set.music], `${film.name}: no piece ${set.music}`);
    for (const s of set.shots) assert.ok(s.len > 1.5 && typeof s.view === 'function', film.name);
  }
};

test('the opening is whole, and each piece of music lasts as long as its pictures', () => {
  sound(OPENING);
  assert.equal(OPENING.sets.length, 3);
  for (const set of OPENING.sets) assert.ok(Math.abs(long(set) - tracks[set.music].length) < 1.6, `${set.music}: ${long(set)} s of film, ${tracks[set.music].length} s of music`);
  assert.ok(OPENING.sets.at(-1).shots.at(-1).title);
});

for (const [id, C] of Object.entries(ALL))
  test(`${id}: arrival, every part and both endings can be shown, with time to read`, async () => {
    const parts = C.parts.map((p, i) => (p.text ? String(i) : null)).filter(Boolean);
    assert.ok(parts.length >= 2);
    for (const what of ['arrival', ...parts, 'end', 'dead']) {
      const film = await scene(`${id}/${what}`, ALL),
        set = film.sets[0];
      sound(film);
      for (const s of set.shots) {
        assert.ok(s.text, `${film.name}: a picture without words`);
        assert.ok(s.text.split(/\s+/).length / s.len < 2.8, `${film.name}: too fast to read: ${s.text}`);
      }
      if (parts.includes(what)) assert.equal(set.shots.map(s => s.text).join(' '), C.parts[what].text.replace(/\s+/g, ' ').trim(), `${film.name}: words lost`);
      assert.ok(long(set) > 10 && long(set) < 40, `${film.name}: ${long(set)} s`);
    }
  });

test('sentences are shared out whole', () => {
  assert.deepEqual(share('This is the S.E.5: a big engine. It climbs. It dives.', 2).join(' '), 'This is the S.E.5: a big engine. It climbs. It dives.');
  assert.deepEqual(share('Only one.', 3), ['Only one.']);
});

test('an aircraft on a path points where it goes and leans into the turn', () => {
  const p = path(1, [0, 0, 100], [40, 0, 100], [80, 0, 100], [110, 30, 100], [120, 70, 100], [120, 110, 100]);
  for (const [line, near] of [
    [p, 0.9999],
    [circle([0, 0, 600], 40, 33, { down: 7, drift: [0, 5], start: 2 }), 0.9999],
    [beside(p, 12, 3, 0.2), 0.995],
  ])
    for (let t = 0.3; t < 4; t += 0.37) {
      const a = line(t - 1e-3).at,
        b = line(t + 1e-3).at,
        way = b.map((x, i) => (x - a[i]) / 2e-3),
        { v } = line(t);
      // a wingman on the outside of a turn covers more ground than his leader, so for him it is the direction that has to be right
      assert.ok(way.reduce((k, x, i) => k + x * v[i], 0) / Math.hypot(...way) / Math.hypot(...v) > near, `t ${t}: ${v} but ${way}`);
      if (line === p) assert.ok(Math.hypot(...way.map((x, i) => x - v[i])) < 0.05);
      assert.ok(Math.abs(Math.hypot(...attitude(line(t)).q) - 1) < 1e-6);
    }
});
