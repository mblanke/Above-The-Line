import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LEVELS, PARTS, FOES, OWN, aim, apply, choose, ease, hone, levelName, levelOf, tidy } from '../game/level.js';
import { Mission, SIXTY } from '../game/campaign.js'; import { Balloon, Battle } from '../game/battle.js'; import { Aircraft, Guns, rng } from '../game/sim.js'; import { KeyStick, mark } from '../game/keys.js'; import { Famous, FAMOUS } from '../game/famous.js';
test('every level is made of settings that exist, and is recognised again', () => { for (const [id, L] of Object.entries(LEVELS)) { for (const k in PARTS) assert.ok(PARTS[k][L[k]], id + ' ' + k); assert.equal(levelOf(choose({}, id)), id); assert.equal(levelName(choose({}, id)), L.name); } });
test('settings from before there were levels keep their meaning', () => {
  assert.equal(levelOf(tidy({})), 'normal'); assert.equal(levelOf(tidy({ foes: 'real', life: 'again' })), 'normal');
  const old = tidy({ foes: 'easy', life: 'one' }); assert.equal(ease(old), .55); assert.equal(old.life, 'one'); assert.equal(old.harm, 'fair'); assert.equal(levelName(old), OWN); assert.equal(levelOf(tidy({ ...LEVELS.brutal, harm: 'fair' })), 'brutal');
  assert.equal(levelOf(tidy({ foes: 'constructor', harm: 7, help: null, life: 'x' })), 'normal');
});
test('each level has better enemies than the one before, and nobody is better than perfect', () => {
  for (const s of [.2, .4, .6, .82, .98, 1]) { const l = Object.values(FOES).map(f => hone(s, f.ease)); for (let i = 1; i < l.length; i++) assert.ok(l[i] >= l[i - 1], `${s}: ${l}`); assert.ok(l.at(-1) <= 1); } assert.equal(hone(.47, 1), .47);
});
// On purpose no longer true of your own hits and of enemies near you (29 December 2026); this flight ends before the first shot
test('normal changes nothing in a flight before the fighting starts', () => {
  const fly = set => { const m = new Mission(SIXTY.missions[1], rng(5), {}, false, 1, SIXTY); if (set) apply(m, LEVELS.normal); for (let i = 0; i < 1800; i++) m.step(1 / 60); return m.b.planes.map(p => [...p.pos, ...Object.values(p.hp)]); }; assert.deepEqual(fly(true), fly(false));
});
// The same hits, in the same places, on two aircraft that differ only in the level
test('hits hurt less on the kinder levels, yours count for more, and equal means equal', () => {
  const left = (frail, punch = 1) => { const a = new Aircraft('nieuport', [0, 0, -1000]), by = new Aircraft('albatros_d3', [0, 0, -1000]), g = new Guns(() => .4); a.frail = frail; by.punch = punch; let n = 0; while (!a.dead && n < 50) { g.damage(a, true, -.5, by); n++; } return n; };
  assert.equal(left(1), 3); assert.equal(left(.8), 4); assert.equal(left(.4), 8); assert.ok(left(1, 1.5) < 3); const g = new Guns(() => .4), a = new Aircraft('nieuport', [0, 0, -1000]); g.damage(a, true, -.5, { hitsMade: 0, kills: 0 }); assert.ok(a.hp.pilot < 1 && a.hp.pilot > .6);
});
test('only brutal takes the forgiving hand away, and only the player is touched', () => {
  for (const [id, L] of Object.entries(LEVELS)) { const b = new Battle(rng(1)), me = b.add({ type: 'camel', side: 'A', player: true, at: [0, 0, 1000] }), foe = b.add({ type: 'dr1', side: 'C', at: [500, 0, 1000] }), brain = foe.brain.skill; apply({ b, me }, L); assert.equal(me.forgive, id !== 'brutal'); assert.deepEqual([foe.frail, foe.punch, foe.forgive, foe.brain.skill], [1, 1, false, brain]); }
});
test('a famous fight takes its enemies from the level, not its friends', () => {
  const id = Object.keys(FAMOUS)[0], skills = L => { const r = new Famous(id, rng(3)); apply(r, L, true); return r.b.brains.map(q => [q.ac.side === r.me.side, q.skill]); }, n = skills(LEVELS.normal), e = skills(LEVELS.easy); assert.ok(n.some(q => !q[0])); n.forEach(([ours, s], i) => ours ? assert.equal(e[i][1], s) : assert.ok(e[i][1] < s));
});
test('help with aiming can be halved or left out', () => {
  const pull = help => { const me = new Aircraft('camel', [0, 0, -1000]), foe = new Aircraft('dr1', [150, 12, -1000]), k = new KeyStick(); let o; for (let i = 0; i < 5; i++) o = k.step(0, 0, me, foe, 1 / 60, help); return o; }; const [one, half, none] = [1, .5, 0].map(pull); assert.ok(one[0] > 0); assert.ok(half[0] > 0 && half[0] < one[0]); assert.deepEqual(none, [0, 0, 0]); assert.equal(aim(LEVELS.brutal), 0);
});
test('the kinder the level, the wider your rounds count and the sooner the help begins; brutal has neither', () => {
  const of = id => { const b = new Battle(rng(1)), me = b.add({ type: 'camel', side: 'A', player: true, at: [0, 0, 1000] }); apply({ b, me }, LEVELS[id]); return me; }, [easy, gentle, normal, hard, brutal] = Object.keys(LEVELS).map(of);
  assert.deepEqual([easy, gentle, normal, hard, brutal].map(a => a.wide), [4, 3, 2, 1, 1]); assert.ok(normal.reach[0] > hard.reach[0]); assert.ok(hard.reach[0] >= brutal.reach[0]);
  // a round that passes 1.2 m beside the body
  const near = wide => { const by = new Aircraft('camel', [0, 0, -1000]), f = new Aircraft('dr1', [100, 0, -1000]), g = new Guns(() => .99); by.side = 'A'; f.side = 'C'; by.wide = wide; f.pos = [100, 0, -1000]; g.shoot([85, -1.2, -999.8], [745, 0, 0], by); for (let i = 0; i < 6; i++) g.step(1 / 60, [f], null); return by.hitsMade; }; assert.equal(near(1), 0); assert.equal(near(4), 1);
});
test('the keys help you aim at a balloon too, the enemy one, when it is nearer your nose than anybody', () => {
  const me = new Aircraft('camel', [0, 0, -1000]), q = new Balloon(400, 20, 1000, 'C'), own = new Balloon(400, 0, 1000, 'A'), foe = new Aircraft('dr1', [0, 300, -1000]); me.side = 'A';
  assert.equal(mark(me, foe, [own]), foe); const m = mark(me, foe, [own, q]); assert.equal(m.pos, q.pos); const k = new KeyStick(); me.reach = [600, .6]; let o; for (let i = 0; i < 5; i++) o = k.step(0, 0, me, m, 1 / 60, 1); assert.ok(o[0] > 0); q.burning = 1; assert.equal(mark(me, foe, [q]), foe);
});
test('the page has a place for every choice', () => { const h = fs.readFileSync(new URL('../game/index.html', import.meta.url), 'utf8'); for (const id of ['level', 'levelsay', 'say-level', 'blevel', ...Object.keys(PARTS)]) assert.equal(h.split(`id="${id}"`).length, 2, id); });
