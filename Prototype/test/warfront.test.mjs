import test from 'node:test'; import assert from 'node:assert/strict';
import { BATTERIES, POSTS, KITES, Barrage, dayOf, fire } from '../game/batteries.js'; import { Battle, Balloon } from '../game/battle.js'; import { front, ground, works, WORKS, TOWNS } from '../game/country.js'; import { rng } from '../game/sim.js';
const plane = (o = {}) => ({ side: 'A', pos: [2000, front(2000) + 2500, -1300], v: [45, 0, 0], hp: { spar: 1, controls: 1, engine: 1, pilot: 1 }, fire: 0, crashed: false, get out() { return false; }, get alt() { return -this.pos[2]; }, kill() { this.shot = (this.shot || 0) + 1; }, local: () => [99, 99, 99], t: {}, ...o });
const fly = (b, p, secs, turn = () => p.v, dt = 1 / 30) => { const out = []; for (let t = 0; t < secs; t += dt) { p.v = turn(t); p.pos = p.pos.map((x, i) => x + p.v[i] * dt); b.flak(dt); b.guns.list.length = 0; out.push(...b.take()); } return out; };
test('guns, flak and balloons stand on their own side, clear of towns', () => {
  for (const b of [...BATTERIES, ...POSTS, ...KITES]) { assert.equal(b.e < front(b.n) ? 'A' : 'C', b.side); assert.ok(Math.abs(b.e - front(b.n)) > 1200); assert.ok(!TOWNS.some(t => Math.hypot(t.at[0] - b.n, t.at[1] - b.e) < 230)); } assert.ok(BATTERIES.length > 250 && KITES.length > 15);
});
test('the shelling follows the month: Easter Monday is the heaviest, and other years are quiet', () => {
  assert.equal(dayOf('9 April 1917'), 40); assert.equal(dayOf('30 March 1917'), 30); assert.equal(dayOf('29 April 1917, evening'), 60); assert.equal(dayOf('23 November 1916'), 0); assert.equal(dayOf('Late April 1917'), 57);
  const at = d => fire(d, 1000)[0]; assert.ok(at('2 April 1917') < at('8 April 1917') && at('8 April 1917') < at('9 April 1917') / 5 && at('23 November 1916') < at('30 March 1917'));
  let n = 0; const b = new Barrage('8 April 1917', f => { if (f.k === 'burst' && f.side === 'A') { n++; assert.ok(f.e > front(f.n) - 400, 'a British shell fell short'); } }, rng(5)); b.near(1000, 0); for (let t = 0; t < 1200; t += .1) b.step(.1); const want = at('8 April 1917') * 13 * 1200; assert.ok(Math.abs(n / want - 1) < .25, `${n} shells, wanted ${want | 0}`);
});
test('flak: fly straight and it finds you, keep turning and it does not', () => {
  const near = turn => { let hits = 0; for (let s = 1; s <= 60; s++) { const b = new Battle(rng(s * 17)), p = plane(); b.planes = [p]; hits += fly(b, p, 180, turn).filter(e => e.kind === 'archie' && e.near < 14).length; } return hits; };
  const straight = near(t => [t % 40 < 20 ? 45 : -45, 0, 0]), jink = near(t => { const h = Math.floor(t / 7) % 2 ? .8 : -.8, d = t % 40 < 20 ? 1 : -1; return [45 * Math.cos(h) * d, 45 * Math.sin(h), 0]; }); console.log('hits in 3 hours: straight', straight, 'jinking', jink); assert.ok(straight > jink * 3 && straight > 15 && straight < 120);
});
test('no flak over your own side; German balloons answer with flaming onions, British ones do not', () => {
  let b = new Battle(rng(3)), p = plane({ pos: [2000, front(2000) - 3000, -1300] }); b.planes = [p]; assert.equal(fly(b, p, 60, t => [t % 40 < 20 ? 45 : -45, 0, 0]).length, 0);
  for (const side of ['A', 'C']) { b = new Battle(rng(4)); const e = front(2000) + (side === 'A' ? -5000 : 5000); b.kites = [new Balloon(2000, e, 900, side)]; p = plane({ side: side === 'A' ? 'C' : 'A', pos: [1800, e, -900] }); b.planes = [p]; const got = fly(b, p, 40, t => t % 16 < 8 ? [45, 0, 0] : [-45, 0, 0]).map(e => e.kind); assert.equal(got.includes('onions'), side === 'C'); assert.ok(got.includes('mg')); }
});
test('machine guns in the trenches fire at low aircraft only, and no pilot is credited', () => {
  for (const [up, any] of [[150, true], [900, false]]) { const b = new Battle(rng(8)), n = 2000, e = front(n) + 200, p = plane({ pos: [n, e, -ground(n, e) - up] }); b.planes = [p]; assert.equal(fly(b, p, 20, t => [t % 8 < 4 ? 45 : -45, 0, 0]).some(e => e.kind === 'mg'), any); }
  const b = new Battle(rng(9)), a = b.add({ type: 'nieuport', side: 'A', at: [2000, front(2000) + 300, 900] }); b.flak(.01); a.downedBy = b.aa.nests.C; a.dead = true; const was = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(a), 'out'); a.dead = false; a.step = () => { a.dead = true; }; b.step(1 / 60); assert.ok(was && a.creditTo === null);
});
test('fire trenches have bays and traverses, and join up from one tile of ground to the next', () => {
  for (const o of WORKS) { const all = works(o, 0, 512).map(p => p.join()), half = works(o, 256, 512).filter(([n]) => n > 256 && n < 512).map(p => p.join()); assert.ok(half.length && half.every(p => all.includes(p)), String(o)); }
});
