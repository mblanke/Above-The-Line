import test from 'node:test'; import assert from 'node:assert/strict';
import { Aircraft, Pilot, rng, dist } from '../game/sim.js'; import { ACES, HABITS, Fighter, SUN, match } from '../game/tactics.js'; import { Weather } from '../game/weather.js'; import { Battle, front } from '../game/battle.js'; import { MISSIONS } from '../game/campaign.js'; import { JASTA } from '../game/jasta.js'; import { FAMOUS } from '../game/famous.js'; import '../game/pioneers.js';
const DT = 1 / 60, N = +(process.env.N || 12), HI = -1500;
// Four against four. `clever` says which sides use the new pilots; the others fly as they did before tactics.js, with the same eyesight, so that only the flying is compared
export function fight(seed, [ta, tb], clever, skill = .7, secs = 240) {
  const r = rng(seed * 91 + 5), b = new Battle(r), e = front(0) + 100, turn = seed % 2 ? 1 : -1; b.flak = () => {};
  for (const [type, side, d] of [[ta, 'A', -1], [tb, 'C', 1]]) { let lead = null; for (let i = 0; i < 4; i++) { const a = b.add({ type, side, skill, sees: 5000, at: [d * turn * 550 + i * 45, e + d * 500 + i * 40, 1500], heading: d * turn > 0 ? 3.9 : .8, lead, slot: [-45 * i, 45, -8] }); lead ||= a; if (!clever.includes(side)) { const q = a.brain, p = new Pilot(a, skill, r); Object.assign(p, { lead: q.lead, slot: q.slot, route: [], look: q.look, foe: null, sees: 5000, seen: new Map(), notices: Fighter.prototype.notices, habits: { eyes: 1, loyal: 0 } }); a.brain = p; b.brains[b.brains.indexOf(q)] = p; } } }
  while (b.t < secs) { b.step(DT); b.take(); } const lost = s => b.planes.filter(p => p.side === s && p.out).length; return { a: lost('A'), c: lost('C'), dug: b.planes.filter(p => /Flew into/.test(p.cause) && !p.lastHit).length };
}
// Each side flies each aircraft in turn, so that a better aircraft helps neither. Luck swamps a few dozen fights, so this one takes 100 and runs apart: npm run test:pilots (about 3 minutes)
test('against the old pilots at equal skill, the new ones lose fewer than they shoot down', { skip: !process.env.FIGHTS && 'npm run test:pilots' }, () => {
  let us = 0, them = 0, dug = 0; for (let s = 1; s <= +process.env.FIGHTS; s++) for (const [x, y] of [['albatros_d3', 'nieuport'], ['nieuport', 'albatros_d3']]) { const f = fight(s, [x, y], 'A'); us += f.a; them += f.c; dug += f.dug; }
  console.log('new lost', us, 'old lost', them, '| flew into the ground', dug); assert.ok(us < them, `${us} against ${them}`);
});
test('nobody can fight what he has not seen, and the tail and the sun hide things', () => {
  const at = (pos, sun) => { let n = 0; for (let s = 0; s < 400; s++) { const a = new Aircraft('nieuport', [0, 0, HI]), f = new Aircraft('albatros_d3', pos), b = new Fighter(a, .6, rng(s)); n += b.notices(f, sun); } return n / 400; };
  const ahead = at([600, 0, HI]), below = at([-600, 0, HI + 200]), glare = at([600, 0, HI], [1, 0, 0]); console.log('seen in one look: ahead', ahead, 'behind and below', below, 'in the sun', glare); assert.ok(ahead > below * 3 && ahead > glare * 2.5);
  const b = new Battle(rng(3)); b.flak = () => {}; const e = front(0), a = b.add({ type: 'nieuport', side: 'A', at: [0, e, 1500] }), f = b.add({ type: 'albatros_d3', side: 'C', at: [-600, e, 1300] }); assert.equal(b.choose(a.brain), null); a.brain.seen.set(f, 0); assert.equal(b.choose(a.brain), f);
});
test('the sun stands where the sky draws it', () => { for (const s of Object.values(SUN)) assert.ok(Math.abs(Math.hypot(...s) - 1) < 1e-9 && s[2] < 0); assert.ok(SUN.early[1] > .9 && SUN.evening[1] < -.9 && SUN.noon[0] < 0, 'east at dawn, west in the evening, south at noon'); });
test('every ace has a source, real habits, and a flight to fly in', () => {
  const men = new Set([...MISSIONS, ...JASTA.missions].flatMap(m => [...m.flight, ...m.foes.map(f => f[1])]).concat(['McCudden', 'Rhys-Davids'])); assert.ok(FAMOUS.voss);
  for (const [who, a] of Object.entries(ACES)) { assert.ok(men.has(who), who); assert.ok(a.src.length && a.src.every(s => s[1].startsWith('https://')) && ['documented', 'reconstructed'].includes(a.tag), who); for (const k of Object.keys(a.habits)) assert.ok(k in HABITS, k); }
});
// The same Albatros and the same skill, flown with different habits. `range` is how far off he starts to shoot: nine shots in ten are fired from nearer. What the source says about a man has to show in what he does
test('the aces fly differently', () => {
  const fly = who => { const range = [], did = {}; for (let s = 1; s <= N; s++) { const r = rng(s * 17), b = new Battle(r); b.flak = () => {}; const e = front(0); b.add({ type: 'albatros_d3', side: 'C', pilot: who, skill: .8, sees: 5000, at: [0, e + 900, 1800], heading: -1.5 }); b.add({ type: 'nieuport', side: 'A', skill: .55, sees: 5000, at: [0, e - 300, 1500], heading: -1.5, route: [[0, e - 3000, 1500]] }); const me = b.planes[0], him = b.planes[1]; while (b.t < 150 && !me.out && !him.out) { b.step(DT); for (const q of b.take()) if (q.kind === 'shot' && q.by === me) range.push(dist(me.pos, him.pos)); if (me.brain.foe) did[me.brain.plan] = (did[me.brain.plan] || 0) + DT; } } range.sort((x, y) => x - y); return { range: range[range.length * .9 | 0] || 0, ...did }; };
  const all = Object.fromEntries(['', 'Richthofen', 'Lothar v. Richthofen', 'McCudden', 'Rhys-Davids'].map(k => [k || 'nobody', fly(k)])); for (const [k, v] of Object.entries(all)) console.log(k.padEnd(22), Object.entries(v).map(([p, x]) => `${p} ${x.toFixed(0)}`).join('  '));
  assert.ok(all.Richthofen.range < all['Lothar v. Richthofen'].range && all['Rhys-Davids'].range < all['Lothar v. Richthofen'].range, 'who fires close'); assert.ok(all.Richthofen.stalk > 10 && !all['Lothar v. Richthofen'].stalk, 'who picks his moment'); assert.ok(!all['Lothar v. Richthofen'].zoom, 'who never leaves');
});
test('Lothar plays dead, once somebody has been behind him for long enough, and is left alone', () => {
  let shams = 0; for (let s = 1; s <= N && !shams; s++) { const b = new Battle(rng(s)); b.flak = () => {}; const e = front(0), l = b.add({ type: 'albatros_d3', side: 'C', pilot: 'Lothar v. Richthofen', skill: .8, sees: 5000, at: [0, e, 2200] }), f = b.add({ type: 'nieuport', side: 'A', skill: .6, sees: 5000, at: [-140, e, 2200] }); for (; b.t < 120 && !l.out && !f.out;) { b.step(DT); if (l.brain.sham > 0) { shams++; b.trouble = new Map(); f.brain.seen.set(l, b.t); assert.equal(b.choose(f.brain), null); break; } } } assert.ok(shams, 'never did it');
});
test('a faster, wider-turning machine is known for what it is', () => { const m = match('albatros_d3', 'nieuport'); assert.ok(m.turn < 1 && m.fast > 1); });
test('nobody is dazzled by a sun that has set, or that is behind an unbroken layer of cloud', () => {
  const glare = (def, alt) => { const b = new Battle(rng(1)); b.weather = new Weather(def); return b.glare({ alt }); };
  for (const h in SUN) assert.deepEqual(glare({ hour: h }, 1500), SUN[h]); for (const h of ['dawn', 'dusk', 'night']) assert.equal(glare({ hour: h }, 1500), null);
  assert.equal(glare({ hour: 'noon', weather: 'overcast' }, 600), null); assert.deepEqual(glare({ hour: 'noon', weather: 'overcast' }, 4000), SUN.noon);
});
// An Eindecker is no faster than the B.E.2c it follows. It used to sit 290 m behind for five minutes, the sight on him, and never fire
test('a pilot who cannot get close to a two-seater shoots from where he is', () => {
  const b = new Battle(rng(7)); b.flak = () => {}; b.open = true; const t = b.add({ type: 'be2c', side: 'A', job: 'work', skill: .5, at: [0, 0, 1500], kmh: 125, route: [[20000, 0, 1500]] }), f = b.add({ type: 'fokker_e1', side: 'C', skill: .55, at: [-500, 0, 1500], kmh: 140, sees: 5000 });
  let first = 0; while (b.t < 90 && !first) { b.step(1 / 60); if (b.take().some(e => e.kind === 'shot' && e.by === f)) first = b.t; } assert.ok(first, `no shot in 90 s, ${Math.round(dist(f.pos, t.pos))} m behind`);
});
