import test from 'node:test'; import assert from 'node:assert/strict';
import { Fight, HEIGHTS, HOURS, MACHINES, MOST, PLACES, SKILLS, START, STARTS, WAVES, WEATHERS, describe, surprise, tidy, title, total, unarmed, warnings } from '../game/fight.js'; import { TYPES, dist, rng } from '../game/sim.js'; import { ground } from '../game/battle.js'; import { climb } from './ceiling.mjs';
test('every aircraft in the game can be chosen, on either side', () => {
  assert.deepEqual(Object.keys(MACHINES).sort(), Object.keys(TYPES).sort()); for (const type of Object.keys(MACHINES)) { const m = new Fight({ ...START, mine: type, ours: [], theirs: [{ type, n: 2, skill: '.6' }] }, rng(1)); assert.equal(m.me.type, type); assert.equal(m.foesLeft.length, 2); assert.notEqual(m.foesLeft[0].side, m.me.side); for (let i = 0; i < 600; i++) m.step(1 / 120); }
});
test('the ceilings on the page are the ones this flight model has', () => { for (const [k, q] of Object.entries(MACHINES)) { const c = climb(k, q.ceil); assert.ok(c > .2 && c < .8, `${k} climbs ${c.toFixed(2)} m/s at ${q.ceil} m`); } });
test('damaged or foreign saves become a fight that can be flown', () => {
  for (const bad of [null, 3, 'x', {}, { mine: 'constructor', theirs: [] }, { theirs: 'no', ours: [null, { type: 'zeppelin' }] }, { mine: 'spad', ours: [{ type: 'spad', n: 99 }, { type: 'camel', n: 4 }], theirs: [{ type: 'd7', n: -4, skill: 9 }, { type: 'dr1', n: 50 }], height: 1e9, hour: 'teatime' }]) { const p = tidy(bad); assert.ok(total(p, 'ours') <= MOST && total(p, 'theirs') <= MOST && total(p, 'theirs') >= 1); assert.deepEqual(tidy(p), p); new Fight(p, rng(2)); assert.ok(describe(p) && title(p)); }
});
test('everybody starts clear of the ground and of each other, wherever and however it begins', () => {
  const full = [{ type: 'fe2b', n: 5, skill: '.6' }, { type: 'dfw', n: 3, skill: '.6' }, { type: 'dr1', n: 4, skill: '.6' }]; for (const [place] of PLACES) for (const [start] of STARTS) for (const height of ['500', '5000']) { const m = new Fight({ ...START, place, start, height, ours: [{ type: 'camel', n: 6, skill: '.6' }, { type: 'be2c', n: 5, skill: '.6' }], theirs: full }, rng(3)), P = m.b.planes; assert.equal(P.length, 24); for (const a of P) { assert.ok(a.alt - ground(a.pos[0], a.pos[1]) > 120, `${place} ${start} ${height}`); for (const b of P) if (a !== b) assert.ok(dist(a.pos, b.pos) > 25, `${place} ${start}: ${dist(a.pos, b.pos).toFixed(0)} m apart`); } }
});
test('the pilots you chose are the pilots you get', () => { for (const [skill] of SKILLS) for (const a of new Fight({ ...START, theirs: [{ type: 'dr1', n: 6, skill }] }, rng(1)).foesLeft) assert.ok(Math.abs(a.brain.skill - skill) <= .16); });
test('the start is what the page promised', () => {
  const at = start => { const m = new Fight({ ...START, start }, rng(4)), f = m.foesLeft[0]; return { up: m.me.alt - f.alt, ahead: m.me.local(f.pos)[0], seen: f.local(m.me.pos)[0], R: dist(f.pos, m.me.pos) }; };
  const e = at('even'), a = at('above'), b = at('below'), h = at('hunt'), d = at('hunted'); assert.ok(Math.abs(e.up) < 1 && e.ahead > 1500 && e.seen > 1500); assert.ok(Math.abs(a.up - 400) < 1 && Math.abs(b.up + 400) < 1); assert.ok(h.ahead > 400 && h.seen < -400 && h.up > 100); assert.ok(d.ahead < -400 && d.seen > 400);
});
test('more flights arrive, with the guns filled', () => {
  const m = new Fight({ ...START, waves: '3' }, rng(5)); for (let w = 1; w <= 3; w++) { assert.equal(m.wave, w); m.me.rounds = 3; for (const a of m.foesLeft) { a.dead = true; a.crashed = true; } for (let i = 0; i < 700 && !m.done && m.wave === w; i++) m.step(1 / 120); if (w < 3) { assert.equal(m.me.rounds, m.me.t.rounds); assert.equal(m.foesLeft.length, 3); assert.ok(m.b.take().some(e => e.kind === 'word')); } } assert.ok(m.done); assert.equal(m.enemies.length, 9);
});
test('from behind, they fly on until you come close or fire', () => {
  const m = new Fight({ ...START, ours: [], start: 'hunt' }, rng(6)), f = m.foesLeft[0], way = f.psi; for (let i = 0; i < 600; i++) { m.me.pos = [f.pos[0] - 500 * Math.cos(way), f.pos[1] - 500 * Math.sin(way), f.pos[2] - 200]; m.step(1 / 120); } assert.ok(m.unaware && !f.brain.foe && Math.abs(f.psi - way) < .1); m.me.trigger = true; for (let i = 0; i < 240; i++) m.step(1 / 120); assert.ok(!m.unaware && f.brain.foe === m.me);
});
test('a surprise is always a fair ask', () => { for (let s = 0; s < 300; s++) { const p = surprise(rng(s)); assert.deepEqual(tidy(p), p); assert.ok(!unarmed(p.mine)); assert.deepEqual(warnings(p), []); } });
test('every choice has words, and new hours and weathers need only a row', () => { for (const l of [HOURS, WEATHERS]) for (const q of l) { assert.equal(q.length, 4); assert.equal(typeof q[3], 'object'); } for (const l of [SKILLS, HEIGHTS, PLACES, STARTS, WAVES]) for (const q of l) assert.ok(q[1]); });

const at = (hour, weather, more = {}) => ({ ...START, hour, weather, ...more });
test('at night the sides start close, clear of each other, and by moonlight they find each other', () => {
  for (const [hour] of HOURS) for (const [weather] of WEATHERS) for (const [start] of STARTS) { const m = new Fight(at(hour, weather, { start, ours: [{ type: 'camel', n: 5, skill: '.6' }], theirs: [{ type: 'dr1', n: 6, skill: '.6' }] }), rng(7)), P = m.b.planes; for (const a of P) for (const b of P) if (a !== b) assert.ok(dist(a.pos, b.pos) > 25, `${hour} ${weather} ${start}: ${dist(a.pos, b.pos).toFixed(0)} m apart`); assert.equal(m.def.hour, hour === 'dark' ? 'night' : hour); }
  const m = new Fight(at('night', 'clear'), rng(8)), R = dist(m.me.pos, m.foesLeft[0].pos); assert.ok(R < 530, `${R} m apart`); let met = false; for (let i = 0; i < 20 * 120 && !met; i++) { m.step(1 / 120); met = m.b.brains.some(b => b.foe); } assert.ok(met, 'nobody found anybody in 20 seconds of moonlight');
});
test('the page says when the fight is in the cloud, above it or in the dark, and is right', () => {
  for (const [weather] of WEATHERS) for (const [height] of HEIGHTS) for (const [start] of STARTS) { const p = at('noon', weather, { height, start }), m = new Fight(p, rng(9)), W = m.b.weather.now, h = m.me.alt, w = warnings(p).join(' '); assert.equal(/inside it/.test(w), W.cover > 1 && h > W.foot && h < W.top, `${weather} ${height} ${start}: ${w}`); } assert.match(warnings(at('night', 'clear')).join(), /At night/); assert.match(warnings(at('dark', 'clear')).join(), /look for each other/);
});

test('choosing rain, snow or a storm brings a fight above the cloud down to where it falls', async () => {
  const { under, START } = await import('../game/fight.js');
  for (const weather of ['rain', 'snow', 'storm']) assert.equal(under({ ...START, weather, height: '2500' }).height, '500');
  assert.equal(under({ ...START, weather: 'cloud', height: '2500' }).height, '2500');
});
