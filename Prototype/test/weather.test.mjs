import test from 'node:test'; import assert from 'node:assert/strict';
import { HOURS, WEATHERS, Weather, conditions, fogged, heavens, moment } from '../game/weather.js';
import { Aircraft, rng } from '../game/sim.js'; import { Battle } from '../game/battle.js'; import { JASTA } from '../game/jasta.js';
const DT = 1 / 60, turn = (a, b) => Math.abs(((a - b + 1.5) % 1) - .5), at = (n, e, alt) => ({ pos: [n, e, -alt] });

// date, GMT, sun: bearing in turns and height in radians, moon the same, lit part. Worked out for Arras with PyEphem 4 (a separate program) and written down here
const ALMANAC = [['1917-04-09', '05:30', .226, .042, .67, -.033, .97], ['1917-04-07', '20:00', .833, -.249, .34, .141, .997], ['1917-09-23', '18:00', .76, -.053, .529, .239, .449],
  ['1916-11-23', '14:00', .596, .218, .657, .026, .043], ['1918-05-19', '22:30', .948, -.315, .65, .415, .696], ['1917-04-21', '05:00', .204, .026, .213, .118, .004]];
test('sun and moon stand where an almanac puts them, to better than a degree', () => {
  for (const [d, t, sa, sh, ma, mh, lit] of ALMANAC) { const [h, m] = t.split(':').map(Number), s = heavens(moment(d, h + m / 60)); assert.ok(turn(s.sun[0], sa) < .003, `${d} sun bearing`); assert.ok(Math.abs(s.sun[1] - sh) < .006, `${d} sun height`); assert.ok(turn(s.moon[0], ma) < .005, `${d} moon bearing`); assert.ok(Math.abs(s.moon[1] - mh) < .012, `${d} moon height ${s.moon[1]} ${mh}`); assert.ok(Math.abs(s.lit - lit) < .02, `${d} phase`); }
});
test('every weather at every hour gives complete numbers, and the names in a mission are known', () => {
  for (const w of Object.keys(WEATHERS)) for (const h of Object.keys(HOURS)) { const c = conditions({ weather: w, hour: h, date: '9 April 1917' }); for (const [k, v] of Object.entries(c)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${w} ${h} ${k}`); assert.ok(c.top > c.foot && c.sees > 50 && c.sees <= c.day); }
  for (const d of JASTA.missions) if (d.weather) assert.ok(WEATHERS[d.weather], d.id);
});
test('at night a dark aircraft is lost beyond a few hundred metres, a lit one is not', () => {
  const see = (moon, R, lit) => { const w = new Weather({ hour: 'night', moon, cover: 0 }), a = at(0, 0, 1000), p = { ...at(R, 0, 1000), lit }; return w.sight(a, p); };
  assert.ok(see(0, 90)); assert.ok(!see(0, 200)); assert.ok(see(1, 400)); assert.ok(!see(1, 900)); assert.ok(see(0, 3000, 1)); assert.ok(new Weather({ cover: 0 }).sight(at(0, 0, 1000), at(6000, 0, 1000)));
});
test('cloud and fog hide an aircraft, clear air does not', () => {
  const w = new Weather({ weather: 'rain' }), mid = (w.now.foot + w.now.top) / 2 - 60; assert.ok(w.through([0, 0, -mid], [600, 0, -mid]) < .05, 'inside the layer'); assert.ok(w.through([0, 0, -300], [600, 0, -300]) > .95, 'below it');
  const f = new Weather({ weather: 'fog' }), low = f.now.lid - 60; assert.ok(f.through([0, 0, -low], [900, 0, -low]) < .1, 'in fog'); assert.ok(f.through([0, 0, -900], [3000, 0, -900]) > .95, 'above it'); assert.ok(fogged(f.now, 5, 6) > fogged(f.now, 5, 600), 'looking up is clearer');
});
test('a pilot goes to look where a close enemy went out of sight, never after one he can still see', () => {
  const w = new Weather({ weather: 'rain' }), a = at(0, 0, 500), p = at(400, 0, 500); assert.ok(w.sight(a, p)); assert.equal(w.lost(a), null, 'still in sight');
  p.pos = [400, 0, -(w.now.foot + 350)]; w.t = 1; w.sight(a, p); w.t = 4; assert.ok(!w.sight(a, p)); assert.deepEqual(w.lost(a), [400, 0, -500]); w.t = 40; assert.equal(w.lost(a), null, 'gives up after half a minute');
  const far = at(2500, 0, 500), c = new Weather({ cover: 0 }), b = at(0, 0, 500); assert.ok(c.sight(b, far)); far.pos = [90000, 0, -500]; c.t = 5; c.sight(b, far); assert.equal(c.lost(b), null, 'too far off to be worth it');
});
test('ice builds in freezing cloud, takes lift and power, and melts lower down', () => {
  const w = new Weather({ weather: 'snow' }), a = new Aircraft('albatros_d3', [0, 0, -(w.now.foot + 300)], 0, 150), hold = [...a.pos]; for (let t = 0; t < 120; t += DT) { a.pos = [...hold]; w.touch(a, DT, () => 1); } assert.ok(a.ice > .3 && a.ice <= 1, 'ice ' + a.ice); assert.ok(a.choke < .93);
  const warm = new Weather({ weather: 'cloud' }); a.pos = [0, 0, -100]; for (let t = 0; t < 60; t += DT) warm.touch(a, DT, () => 1); assert.equal(a.ice, 0);
});
test('a settled weather goes through unchanged, and one seed gives one storm', () => {
  const c = conditions({ weather: 'storm' }); assert.equal(conditions(c), c); const run = () => { const b = new Battle(rng(5)); b.weather = new Weather({ weather: 'storm' }); const l = []; for (let i = 0; i < 6000; i++) { b.weather.step(DT, [at(0, 0, 500)], b.rand); if (b.weather.bolt && l.at(-1) !== b.weather.bolt) l.push(b.weather.bolt); } return l; };
  const a = run(); assert.ok(a.length >= 4 && a.length < 25, a.length + ' bolts'); assert.deepEqual(a, run());
});
