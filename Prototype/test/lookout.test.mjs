// The help near the ground: it saves somebody who forgot his height, and it stays out of the way of everybody else
import test from 'node:test'; import assert from 'node:assert/strict';
import { Battle, ground } from '../game/battle.js'; import { Lookout } from '../game/lookout.js'; import { air, euler } from '../game/sim.js';
const DT = 1 / 60;
// One aircraft at a height over the ground, leaning and diving; the hands do what they like
function fall(type, up, phi, th, kmh, hands, { set, help = true, secs = 14 } = {}) {
  const b = new Battle(() => .5), at = [0, 0]; b.flak = () => {}; air.wind = [0, 0]; const a = b.add({ type, side: 'A', player: true, pilot: 'You', at: [...at, ground(...at) + up], heading: 1.6, kmh }), l = new Lookout();
  a.assist = true; a.q = euler(phi, th, 1.6); const v = kmh / 3.6; a.v = [0, v * Math.cos(th), -v * Math.sin(th)]; a.attitude(); a.settle?.(); a.throttle = 1; set?.(a); let busy = 0, warned = 0;
  for (let t = 0; t < secs && !a.crashed; t += DT) { let [x, y] = hands(a, t); if (help) [x, y] = l.hands(a, x, y, DT); busy += !!l.busy; warned += l.warn; a.stick.roll += (x - a.stick.roll) * .23; a.stick.pitch += (y - a.stick.pitch) * .23; b.step(DT); b.take(); }
  return { a, busy, warned, l };
}
const TYPES = ['nieuport', 'albatros_d3', 'fokker_e3', 'dh2', 'dr1', 'camel'];
test('held over past the vertical and pulling a little (a hard pull stops the roll by itself, see lean), 220 m up: into the ground without help, saved with it', () => {
  let lost = 0; for (const t of TYPES) { const hands = a => [Math.max(-1, Math.min(1, (1.9 - a.phi) * 2)), .25]; lost += fall(t, 220, 2.3, -.2, 110, hands, { help: false }).a.crashed; const r = fall(t, 220, 2.3, -.2, 110, hands); assert.ok(!r.a.crashed, t); assert.ok(r.busy, t); } assert.ok(lost >= 4, `${lost} of 6 would have crashed`);
});
test('pushing her at the ground is warned about first, and then pulled out of', () => { for (const t of TYPES) { const r = fall(t, 420, 0, -.5, 170, () => [0, -1], { secs: 24 }); assert.ok(!r.a.crashed && r.warned && r.busy, t); } });
test('high up it never touches the stick', () => { for (const t of TYPES) { const r = fall(t, 1200, 1.4, -.4, 150, () => [.3, 1], { secs: 5 }); assert.equal(r.busy + r.warned, 0, t); } });
test('it leaves a landing alone, and a glide without an engine', () => {
  for (const set of [a => { a.throttle = .3; }, a => { a.hp.engine = 0; }]) { const r = fall('nieuport', 60, 0, -.08, 110, a => [0, 0], { set, secs: 4 }); assert.equal(r.busy + r.warned, 0); }
});
test('not on Brutal, not with Full control, not in a lesson, not with a wing gone', () => {
  for (const set of [a => { a.forgive = false; }, a => { a.assist = false; }, a => { a.lesson = true; }, a => { a.broken = 1; }]) { const r = fall('nieuport', 150, 0, -.6, 150, () => [0, 0], { set, secs: 3 }); assert.equal(r.busy, 0); }
});
test('the way home can be left out only when the work is done and nobody is near', async () => {
  const { Mission, SIXTY } = await import('../game/campaign.js'), m = new Mission(SIXTY.missions[1], () => .5); assert.equal(m.clear, false); m.home = true; for (const f of m.foesLeft) f.pos = [f.pos[0], f.pos[1] + 9000, f.pos[2]]; assert.equal(m.clear, true);
  m.me.fire = 1; assert.equal(m.clear, false); m.me.fire = 0; m.foesLeft[0].pos = [m.me.pos[0] + 900, m.me.pos[1], m.me.pos[2]]; assert.equal(m.clear, false); m.foesLeft[0].pos[1] += 9000; m.finish(); assert.equal(m.done.fate, 'home'); assert.equal(m.clear, false);
});
test('a landing somebody forgot to flare is eased onto the grass, and his own pull comes first', () => {
  const come = (type, help) => fall(type, 26, 0, -.09, 118, () => [0, 0], { set: a => { a.throttle = 0; }, help, secs: 25 }).a;
  for (const t of ['albatros_d3', 'nieuport', 'fokker_e3']) { const bare = come(t, false), eased = come(t, true); assert.ok(bare.battered, `${t} breaks up without help`); assert.ok(eased.landed && !eased.battered, `${t} is down in one piece`); }
  const l = new Lookout(), a = { v: [30, 0, 4], phi: 0, alpha: .05 }; l.up = 5; assert.equal(l.flare(a, 0, 1)[1], 1); assert.ok(l.flare(a, 0, 0)[1] > .3); assert.equal(l.flare({ ...a, alpha: .3 }, 0, 0)[1], 0);
});
