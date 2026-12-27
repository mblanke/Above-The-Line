import test from 'node:test'; import assert from 'node:assert/strict';
import { Battle } from '../game/battle.js'; import { Pilot, air, rng, dist } from '../game/sim.js'; import { Signals, ORDERS, NEAR, FAR, CARTRIDGES } from '../game/signals.js'; import { KEYS } from '../game/controls.js';
const DT = 1 / 60;
// You and three men; four enemies `gap` metres ahead. Your aircraft flies straight unless given a pilot
function flight(seed = 1, { gap = 6000, foes = 4, men = 3, high = 1550 } = {}) {
  air.wind = [0, 0]; const r = rng(seed), b = new Battle(r); b.flak = () => {}; const me = b.add({ type: 'nieuport', side: 'A', player: true, pilot: 'You', at: [0, 0, 1500], heading: Math.PI / 2 });
  for (let i = 0; i < men; i++) b.add({ type: 'nieuport', side: 'A', pilot: 'ABC'[i], skill: .6, at: [-45 * (i + 1), -40, 1500], heading: Math.PI / 2, lead: me, slot: [-45 * (i + 1), i % 2 ? 40 : -40, -8] });
  let lead = null; for (let i = 0; i < foes; i++) { const a = b.add({ type: 'albatros_d3', side: 'C', skill: .5, at: [60 * i, gap, high], heading: -Math.PI / 2, lead, slot: [-45 * i, 40, -8], sees: 9e3 }); lead ||= a; }
  const run = { b, me, lead: me }, s = new Signals(run), p = new Pilot(me, .6, r); return { b, me, s, r, p, run, go(secs, fly = 'level') { for (let i = 0; i < secs / DT; i++) { if (!me.out) { if (fly === 'level') p.go([me.pos[0], me.pos[1] + 900, -1500], DT, 0, 38); else fly(p); if (this.safe) { for (const k in me.hp) me.hp[k] = 1; me.fire = 0; } if (this.ease) me.throttle = Math.min(me.throttle, this.ease); } b.step(DT); this.seen?.push(...b.events); b.take(); } } };
}
test('every order has a key of its own, on the one list of keys', () => { const all = KEYS.flatMap(k => k.keys); assert.equal(new Set(all).size, all.length); for (const o of Object.values(ORDERS)) assert.ok(KEYS.some(k => k.keys.includes(o.key) && k.does === o.does)); });
test('men close by answer a signal by rocking their wings, and no light is spent', () => {
  const f = flight(1, { foes: 0 }); f.seen = []; f.go(6); f.s.give('close'); let bank = 0; for (let i = 0; i < 240; i++) { f.go(DT); bank = Math.max(bank, ...f.s.men.map(m => Math.abs(m.ac.phi))); }
  assert.ok(f.s.men.every(m => m.order === 'close')); assert.equal(f.s.lights, CARTRIDGES); assert.ok(bank > .15, 'wings rocked ' + bank); assert.ok(f.seen.some(e => e.kind === 'word' && /answer/.test(e.text)));
});
test('far off they see only a light, and beyond that nothing', () => {
  for (const [away, sees, order] of [[NEAR + 500, true, 'cover'], [FAR + 800, false, 'usual']]) { const f = flight(2, { foes: 0, men: 1 }); f.s.men[0].ac.pos[0] -= away; f.seen = []; f.s.give('cover'); f.go(3); assert.equal(f.s.lights, CARTRIDGES - 2); assert.equal(f.s.men[0].order, order); assert.equal(f.seen.filter(e => e.kind === 'light').length, sees ? 2 : 1); assert.ok(f.seen.some(e => sees ? /answers/.test(e.text) : /not seen/.test(e.text))); }
});
test('attack: two go for the man you point out, the third for his friends', () => {
  const f = flight(3, { gap: 900 }), T = f.b.planes.filter(p => p.side === 'C')[2]; f.s.give('attack', T); f.go(3); const on = f.s.men.filter(m => m.q.foe === T).length; assert.equal(on, 2); assert.ok(f.s.men.every(m => m.q.foe));
});
test('cover me: the man who is after you comes before a nearer one who is not', () => {
  const f = flight(7, { gap: 5000, foes: 2, men: 1 }), [hunter, other] = f.b.planes.filter(p => p.side === 'C'), man = f.s.men[0]; f.s.give('cover'); f.go(2); assert.equal(man.order, 'cover');
  hunter.pos = [f.me.pos[0] - 60, f.me.pos[1] - 420, f.me.pos[2]]; hunter.brain.foe = f.me; other.pos = [man.ac.pos[0] + 250, man.ac.pos[1], man.ac.pos[2]]; other.brain.foe = null; assert.equal(f.b.choose(man.q), hunter); f.me.pos[1] += 4000; f.me.pos[0] += 4000; assert.equal(f.b.choose(man.q), null, 'nobody is followed far from you');
});
test('close up: they leave the fight and come back to you', () => {
  const f = flight(4, { gap: 900, high: 1250 }); f.safe = true; f.go(12);          // you are not hurt: this is about the others, and nobody flies into you
  const foes = f.b.planes.filter(p => p.side === 'C'); for (const p of foes) p.brain.quit = true; for (let i = 0; i < 5 && f.s.men.some(m => !m.ac.out && !m.q.quit && m.order !== 'close'); i++) { f.s.give('close'); f.go(3.5); }                     // a man in a fight may miss it: signal again
  f.ease = .55; f.go(155);              // at 45 m/s against your 35, a kilometre takes two minutes, and the fight may have carried them a little further
  for (const m of f.s.men) if (!m.ac.out && !m.q.quit) assert.ok(dist(m.ac.pos, f.me.pos) < 250, `${m.name} is ${dist(m.ac.pos, f.me.pos) | 0} m away`);
});
test('flat out they cannot catch you, and you are told so', () => { const f = flight(4, { foes: 0 }); for (const m of f.s.men) m.ac.pos[0] -= 700; f.seen = []; f.s.give('close'); f.go(9); assert.ok(f.seen.some(e => /Ease back/.test(e.text))); });
test('go home, and a change of mind', () => { const f = flight(5, { foes: 0 }); f.go(4); f.s.give('home'); f.go(14); assert.ok(f.s.men.every(m => m.ac.pos[1] < f.me.pos[1] - 300)); f.s.give('close'); f.go(3); assert.ok(f.s.men.every(m => m.q.lead === f.me && !m.q.goHome)); });
test('somebody else leads: you cannot give orders, and nothing in the battle changes', () => { const b = new Battle(rng(1)), lead = b.add({ type: 'nieuport', side: 'A', pilot: 'Binnie', at: [0, 0, 1500] }), me = b.add({ type: 'nieuport', side: 'A', player: true, at: [-50, 0, 1500] }), s = new Signals({ b, me, lead }); assert.match(s.give('close'), /Binnie is leading/); assert.ok(!Object.hasOwn(b, 'choose') && !Object.hasOwn(b, 'step')); });
