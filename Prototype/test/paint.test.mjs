// Paint schemes: every one can be painted, every real one says where it comes from, and nothing the player saved is lost
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCHEMES, INVENTED, startsFor } from '../game/schemes.js';
import { POTS, PATTERNS, PARTS, EMPTY, isPlain, noseEnd, reach, strip } from '../game/paint.js';
import { BADGES, FACES } from '../game/badges.js';
const planes = JSON.parse(readFileSync(new URL('../game/planes.json', import.meta.url))),
  FLOWN = ['nieuport', 'albatros_d3', 'camel', 'albatros', 'dr1', 'se5a', 'd7'];
const all = [...Object.values(SCHEMES).flat(), ...INVENTED],
  ink = c => c in POTS || /^#[0-9a-f]{6}$/i.test(c);

test('schemes use only parts, colours, patterns, badges and letters that exist', () => {
  for (const { name, s } of all) {
    assert.ok(!isPlain(s), `${name} paints nothing`);
    for (const [k, v] of Object.entries(s)) {
      if (k === 'long' || !v) continue;
      for (const c of ['c', 'c2', 'c3']) if (v[c]) assert.ok(ink(v[c]), `${name}: ${k} ${c} ${v[c]}`);
      if (k === 'badge') assert.ok(BADGES[v.k], `${name}: badge ${v.k}`);
      else if (k === 'text') assert.ok(FACES[v.f] && v.t.length <= 12, `${name}: letters`);
      else {
        assert.ok(PARTS[k], `${name}: no part ${k}`);
        if (v.p) assert.ok(PATTERNS[v.p] && PARTS[k][1].includes(v.p), `${name}: ${k} cannot have ${v.p}`);
        if (v.p && v.p !== 'plain') assert.ok(v.c2, `${name}: ${k} has a pattern in one colour`);
      }
    }
  }
});
test('every real scheme names its source, and no invented one passes for real', () => {
  for (const [type, l] of Object.entries(SCHEMES))
    for (const q of l) {
      assert.ok(FLOWN.includes(type), type);
      assert.equal(q.real, 1, q.name);
      assert.ok(q.source?.[0], `${q.name} has no source`);
      if (q.source[1]) assert.match(q.source[1], /^https:/, q.name);
    }
  for (const q of INVENTED) assert.ok(!q.real, q.name);
});
test('every aircraft you can fly has schemes to start from, each name once', () => {
  for (const t of FLOWN) {
    const l = startsFor(t);
    assert.ok(l.length >= 3, `${t}: ${l.length}`);
    assert.equal(new Set(l.map(q => q.name)).size, l.length, t);
  }
});
test('national marks survive the paint on every aircraft', () => {
  const s = { ...EMPTY(), ...Object.fromEntries(Object.keys(PARTS).map(k => [k, { c: 'red' }])) };
  for (const t of FLOWN) {
    const was = JSON.stringify(planes[t]),
      { marks } = strip(planes[t], s),
      L = planes[t].livery;
    assert.equal(marks.wings.filter(w => w.up).length, [].concat(L.mark_upper || []).length, `${t} above`);
    assert.equal(marks.wings.filter(w => w.down).length, [].concat(L.mark_lower || []).length, `${t} below`);
    assert.equal(!!marks.body, !!L.fuselage_mark, `${t} fuselage`);
    assert.equal(JSON.stringify(planes[t]), was, `${t}: painting changed the aircraft's own data`);
  }
});
test('nose paint starts behind the cowl and never runs past the cockpit', () => {
  for (const t of FLOWN) {
    const X = noseEnd(planes[t]),
      far = reach(planes[t])({ long: 1 });
    assert.ok(X > 0.4 && X < 2 && far > X && far < planes[t].cockpits[0].x, `${t}: ${X} to ${far}`);
  }
});
