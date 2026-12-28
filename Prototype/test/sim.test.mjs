import test from 'node:test'; import assert from 'node:assert/strict';
import { Aircraft, Guns, Pilot, rng, clamp, dist, sightline } from '../game/sim.js';
import { Battle } from '../game/battle.js';
import { begin, fixes, wrong } from '../game/repair.js';
import { felt } from '../game/handling.js';
import { KeyStick, aimAt } from '../game/keys.js';
const DT = 1 / 120, D = Math.PI / 180;

function level(type, alt, secs = 120) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 165); let ig = 0;
  for (let i = 0; i < secs / DT; i++) {
    const e = alt - a.alt; ig = clamp(ig + e * DT * .0004, -.2, .2);
    const th = clamp(.006 * e + .02 * a.v[2] + ig, -.25, .25);
    a.stick.pitch = clamp(3 * (th - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT);
  }
  assert.ok(Math.abs(a.alt - alt) < 15, 'held altitude'); return a;
}
function climb(type, top) {
  let best = Infinity;
  for (const kmh of [100, 105, 110, 115]) {
    const a = new Aircraft(type, [0, 0, -20], 0, kmh); let ig = .08, t = 0;
    while (a.alt < top && t < 2000) {
      const ias = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559), e = ias - kmh; ig = clamp(ig + e * DT * .0008, -.35, .35);
      a.stick.pitch = clamp(3 * (clamp(.008 * e + ig, -.4, .4) - a.th)); a.stick.roll = clamp(-2 * a.phi); a.step(DT); t += DT;
    }
    best = Math.min(best, t);
  }
  return best;
}
export function duel(seed, sA, sB, secs, tA = 'albatros', tB = 'camel', stop = true) {
  const r = rng(seed), a = new Aircraft(tA, [0, 0, -1200], r() * 6, 150), b = new Aircraft(tB, [900, 300, -1200], r() * 6, 150);
  const g = new Guns(r), pa = sA === null ? null : new Pilot(a, sA, r), pb = sB === null ? null : new Pilot(b, sB, r);
  let tail = 0, t = 0;
  for (; t < secs; t += DT) {
    pa?.think(b, DT); if (pb) pb.think(a, DT); else { b.stick.roll = clamp((35 * D * Math.sign(Math.sin(t / 12)) - b.phi) * 1.5); b.stick.pitch = clamp((.03 - b.th) * 2, -.3, .3); }
    for (const p of [a, b]) { p.step(DT); g.fire(p); p.ground(0); }
    g.step(DT, [a, b]);
    const x = b.local(a.pos), y = a.local(b.pos);
    if (x[0] < 0 && y[0] > 0 && Math.hypot(y[1], y[2]) < y[0] * .35 && dist(a.pos, b.pos) < 250) tail += DT;
    if (stop && (a.out || b.out)) break;
  }
  return { a, b, tail, t };
}
const near = (x, y, p, n) => assert.ok(Math.abs(x / y - 1) < p, `${n}: ${x.toFixed(1)} vs ${y}`);

test('Camel matches the JSBSim model within 2%', () => {
  const s = level('camel', 50), h = level('camel', 3048);
  console.log('camel', (s.speed * 3.6).toFixed(1), s.power.toFixed(1), (h.speed * 3.6).toFixed(1), climb('camel', 3048).toFixed(0));
  near(s.speed * 3.6, 193, .02, 'sea-level speed'); near(s.power, 132.5, .02, 'power'); near(h.speed * 3.6, 179.5, .02, 'speed at 3048 m'); near(climb('camel', 3048), 658.7, .02, 'climb');
});
test('Albatros is plausible', () => { const s = level('albatros', 1000); console.log('albatros', (s.speed * 3.6).toFixed(1), s.power.toFixed(0), climb('albatros', 1000).toFixed(0)); near(s.speed * 3.6, 186, .05, 'speed'); });
test('nose drops turning right, rises turning left', () => {
  const f = y => { const a = new Aircraft('camel', [0, 0, -1000]); a.assist = false; a.w[2] = y; a.step(DT); return a.w[1]; };
  assert.ok(f(.5) < f(0) && f(-.5) > f(0));
});
test('a diving Albatros loses its wing, and level flight never breaks one', () => {
  const a = new Aircraft('albatros', [0, 0, -2500]); let warned = 0;
  for (let i = 0; i < 40 / DT && !a.broken; i++) { a.stick.pitch = clamp((-1.2 - a.th) * 2); a.stick.roll = clamp(-2 * a.phi); a.step(DT); if (a.stress > .75) warned += DT; }
  console.log('broke at', (a.speed * 3.6).toFixed(0), 'warning s', warned.toFixed(1)); assert.ok(a.broken && warned > 1);
  assert.equal(level('albatros', 1000).broken, 0);
});
test('Albatros gets on a novice tail unaided', () => { let ok = 0, k = 0; for (let s = 1; s <= 12; s++) { const d = duel(s, .6, null, 180); if (d.tail > 3) ok++; if (d.b.out) k++; } console.log('on tail', ok, 'kills', k, 'of 12'); assert.ok(ok >= 10); });
test('skill decides duels, and nobody flies into the ground', () => {
  let hi = 0, lo = 0, crash = 0, none = 0; const why = {};
  for (let s = 1; s <= 30; s++) { const d = duel(100 + s, .3, .95, 300); if (d.a.out) hi++; if (d.b.out) lo++; if (!d.a.out && !d.b.out) none++; for (const p of [d.a, d.b]) { if (p.cause) why[p.cause] = (why[p.cause] || 0) + 1; if (p.crashed && !p.lastHit) crash++; } }
  console.log('good Camel wins', hi, 'poor Albatros wins', lo, 'undecided', none, 'unforced crashes', crash, why); assert.ok(hi > lo * 1.5 && crash <= 1);
});
test('each enemy level beats the one below it', () => {
  for (const [x, y] of [[.97, .6], [.6, .25]]) {
    let up = 0, down = 0;
    for (let s = 1; s <= 40; s++) {
      const r = rng(s * 13), a = new Aircraft('albatros', [1600, 900, -1380], 3.7), b = new Aircraft('albatros', [0, 0, -1380], .55), g = new Guns(r), p = new Pilot(a, x, r), q = new Pilot(b, y, r);
      for (let t = 0; t < 300 && !a.out && !b.out; t += DT) { p.think(b, DT); q.think(a, DT); for (const k of [a, b]) { k.step(DT); g.fire(k); k.ground(0); } g.step(DT, [a, b]); }
      if (b.out && !a.out) up++; else if (a.out && !b.out) down++;
    }
    console.log(x, 'beats', y, up, '-', down); assert.ok(up > down * 1.4);
  }
});
test('bullets go where the sight points', () => {
  for (const type of ['camel', 'albatros', 'nieuport', 'albatros_d3', 'se5a', 'd7']) for (const R of [80, 120, 180]) {
    const a = new Aircraft(type, [0, 0, -1000], 0, 150), g = new Guns(() => .5), eye = .85; a.trigger = true; a.q = [1, 0, 0, 0]; a.v = [42, 0, 0]; g.fire(a); const b = g.list[0]; let t = 0, prev;
    while (b.p[0] - 42 * t < R) { prev = [...b.p, t]; g.step(DT, []); t += DT; if (!g.list.length) break; } const f = (R - (prev[0] - 42 * prev[3])) / ((b.p[0] - 42 * t) - (prev[0] - 42 * prev[3])), z = -(prev[2] + (b.p[2] - prev[2]) * f) - 1000, want = eye + sightline(type, eye) * R;
    assert.ok(Math.abs(z - want) < .45, `${type} at ${R} m is ${(z - want).toFixed(2)} m off the sight`);
  }
});
test('villages stand on the side that held them on 8 April 1917, and the ridge is a ridge', async () => {
  const { town, front, height, place, MISSIONS } = { ...await import('../game/country.js'), ...await import('../game/campaign.js') };
  for (const v of ['Souchez', 'Neuville-Saint-Vaast', 'Roclincourt', 'Arras', 'Beaurains', 'Hénin-sur-Cojeul', 'Croisilles', 'Écoust-Saint-Mein', 'Loos-en-Gohelle']) { const [n, e] = town(v); assert.ok(e < front(n), v + ' was British'); }
  for (const v of ['Lens', 'Liévin', 'Givenchy-en-Gohelle', 'Thélus', 'Tilloy-lès-Mofflaines', 'Neuville-Vitasse', 'Héninel', 'Bullecourt', 'Vimy', 'Monchy-le-Preux']) { const [n, e] = town(v); assert.ok(e > front(n), v + ' was German'); }
  const top = height(...place(50.3795, 2.7735)), foot = height(...place(50.383, 2.80)); assert.ok(Math.abs(top - 145) < 8, 'Hill 145 is ' + top); assert.ok(top - foot > 55, 'the drop to the plain is ' + (top - foot));
  for (const m of MISSIONS) for (const [n] of m.points) assert.ok(Math.abs(n) < 12000, m.id);
});

test('keys: a tap is small, holding goes to the stop, and the help settles on an enemy near the sight', () => {
  const me = new Aircraft('nieuport', [0, 0, -1200], 0, 150), K = new KeyStick(); let x = 0; for (let i = 0; i < 6; i++) [x] = K.step(1, 0, me, null, DT); assert.ok(x > .05 && x < .25, 'tap'); for (let i = 0; i < 60; i++) [x] = K.step(1, 0, me, null, DT); assert.equal(x, 1);
  const miss = help => { const a = new Aircraft('nieuport', [0, 0, -1200], 0, 150), f = new Aircraft('albatros_d3', [170, 14, -1206], 0, 146), k = new KeyStick(); a.assist = f.assist = true; let s = 0, n = 0; for (let t = 0; t < 10; t += DT) { const [r, p, y] = k.step(0, 0, a, f, DT, help); a.stick.roll = r; a.stick.pitch = p; a.stick.yaw = y; a.throttle = f.throttle = .8; a.step(DT); f.step(DT); if (t > 4) { const q = aimAt(a, f); s += q.off * q.R; n++; } } return s / n; };
  assert.ok(miss(true) < 3 && miss(false) > 5, `${miss(true)} ${miss(false)}`);
  const back = new Aircraft('albatros_d3', [-150, 0, -1200], 0, 150); assert.deepEqual(new KeyStick().step(0, 0, me, back, DT, true), [0, 0, 0], 'never turns towards one behind');
});

test('wheels: every machine you can fly takes off within 350 m and can be landed, and a hard arrival is a crash', () => {
  const g = () => 0, gear = { rest: .2, sit: 1.6, tail: 1.6 };
  for (const type of ['nieuport', 'albatros_d3', 'camel', 'albatros', 'dr1', 'se5a', 'd7']) {
    const a = new Aircraft(type, [0, 0, -1.6], 0, 0); a.gear = gear; a.v = [0, 0, 0]; a.rolling = true; a.throttle = 0; a.rpm = 450; let t = 0, up = 0; const go = () => { a.step(DT); t += DT; return a.wheels(g, DT); };
    while (t < 4) go(); assert.ok(a.speed < 1.5, `${type} creeps at ${a.speed}`); a.throttle = 1;
    while (t < 120 && a.alt < 100) { a.stick.pitch = a.rolling ? (a.speed > 25 ? .6 : 0) : clamp((.09 - a.th) * 3); a.stick.roll = clamp(-2 * a.phi); if (go() === 'up') up ||= a.pos[0]; } assert.ok(up > 80 && up < 350, `${type} ran ${up} m`); a.throttle = 0;
    while (t < 300 && !(a.rolling && a.speed < .8) && !a.crashed) { const want = a.alt > 9 ? clamp((a.speed - 29) * .03 - .03, -.18, .05) : clamp(.02 + (9 - a.alt) * .02, -.05, .2); a.stick.pitch = a.rolling ? 0 : clamp((want - a.th) * 4); a.stick.roll = a.rolling ? 0 : clamp(-2 * a.phi); go(); } assert.ok(a.rolling && !a.crashed, `${type} landed: ${a.cause}`);
  }
  const b = new Aircraft('camel', [0, 0, -30], 0, 150); b.gear = gear; b.v[2] = 12; for (let i = 0; i < 600 && !b.crashed; i++) { b.stick.pitch = -.3; b.step(DT); b.wheels(g, DT); } assert.ok(b.crashed && !b.landed);
});

test('handling: a turn holds its bank, a stall can be flown out of, and a spin stops when asked', async () => {
  const { spin, handsOff } = await import('./handling.mjs');
  for (const type of ['nieuport', 'albatros_d3', 'camel', 'albatros', 'dr1', 'se5a']) for (const side of [-1, 1]) {
    // key over, then pull and keep pulling: the bank stays, the wings keep flying
    const a = new Aircraft(type, [0, 0, -1200], 0, 160); let lo = 9, hi = 0, gone = 0; for (let t = 0; t < 25; t += DT) { a.stick.roll = t < 1.1 ? side : 0; a.stick.pitch = t > 1.1 ? 1 : 0; a.step(DT); if (t > 2.5) { lo = Math.min(lo, Math.abs(a.phi)); hi = Math.max(hi, Math.abs(a.phi)); gone = Math.max(gone, a.gone); } }
    assert.ok(hi - lo < 18 * D && gone < .3, `${type} bank wandered ${((hi - lo) / D).toFixed(0)} degrees, stalled ${gone}`);
    // assisted: full back and full pedal spins it, letting go brings it out in one piece
    const b = new Aircraft(type, [0, 0, -2500], 0, 120); let span = 0; b.throttle = 0; for (let t = 0; t < 20 && b.speed > 28; t += DT) { b.stick.pitch = clamp((.05 - b.th) * 3 + b.v[2] * .1); b.step(DT); } for (let t = 0; t < 7; t += DT) { b.throttle = t < 1 ? 0 : 1; b.stick.pitch = 1; b.stick.yaw = side; b.step(DT); if (b.spin === side) span += DT; } assert.ok(span > 1.5, `${type} would not spin, ${span}`);
    const h = b.alt; b.stick.pitch = b.stick.yaw = 0; for (let t = 0; t < 12; t += DT) b.step(DT); assert.ok(!b.broken && !b.spin && Math.abs(b.phi) < .3 && b.th > -.2 && h - b.alt < 350, `${type} came out badly: ${h - b.alt} m, bank ${b.phi}, nose ${b.th}`);
    const s = spin(type, side); assert.ok(s.out < 3, `${type} took ${s.out} s to stop spinning`);
  }
  for (const type of ['nieuport', 'albatros_d3']) { const h = handsOff(type); assert.ok(Math.abs(h.bank) < 20 && Math.abs(h.pitch) < 15, `${type} hands off ${h.bank} ${h.pitch}`); }
});
test('rough air shakes it but does not throw it about', async () => {
  const { air } = await import('../game/sim.js'), a = new Aircraft('nieuport', [0, 0, -500], 0, 150); let lo = 9, hi = -9, l = 9, r = -9; air.rough = .7;
  try { for (let t = 0; t < 60; t += DT) { a.step(DT); if (t > 3) { lo = Math.min(lo, a.nz); hi = Math.max(hi, a.nz); l = Math.min(l, a.phi); r = Math.max(r, a.phi); } } } finally { air.rough = 0; }
  console.log('load in rough air', lo.toFixed(2), hi.toFixed(2)); assert.ok(hi - lo > .08 && hi - lo < .9 && Math.abs(a.phi) < .35 && r - l > 2 * D, `the wings rock ${((r - l) / D).toFixed(1)} degrees`);
});
test('assisted: letting go of the keys in a spin brings it out, although the stick takes a moment to centre', () => {
  for (const type of ['nieuport', 'albatros_d3', 'camel', 'dr1']) for (const side of [-1, 1]) for (const held of [3.2, 4, 5.3]) {
    const a = new Aircraft(type, [0, 0, -2500], 0, 105); a.throttle = 0; let p = 0, y = 0; const go = (P, Y) => { p += (P - p) * DT * 14; y += (Y - y) * DT * 6; a.stick.pitch = p; a.stick.yaw = y; a.step(DT); };
    for (let t = 0; t < held; t += DT) go(1, side); const h = a.alt; for (let t = 0; t < 12; t += DT) go(0, 0); assert.ok(!a.broken && !a.spin && Math.abs(a.phi) < .3 && a.th > -.25 && h - a.alt < 350, `${type} ${side} ${held}: ${(h - a.alt).toFixed(0)} m, bank ${a.phi.toFixed(2)}, nose ${a.th.toFixed(2)}`);
  }
});

test('forgiving: the usual mistakes on the keys never break the player\'s wings, and letting go ends right way up and out of the dive', () => {
  const pull = (t, from, to) => (t > from && t < to ? 1 : 0), dive = (t, to) => (t < to ? -1 : 0);
  // seconds since the start to the keys held: roll, pitch, pedals
  const slips = {
    'pulls as hard as it goes': t => [0, pull(t, 0, 6), 0],
    'dives and hauls out': t => [0, dive(t, 9) + pull(t, 9, 14), 0],
    'dives and never stops': t => [0, dive(t, 24), 0],
    'rolls while hauling out': t => [t > 5 && t < 10 ? (t % 2 < 1 ? 1 : -1) : 0, dive(t, 5) + pull(t, 5, 10), 0],
    'rolls over and pulls': t => [t < 2 ? 1 : 0, pull(t, 2, 9), 0],
    'spins and lets go': t => [0, pull(t, 4, 11), t > 4 && t < 11 ? 1 : 0],
    'spins and hangs on': t => [0, pull(t, 4, 20), t > 4 && t < 11 ? 1 : 0],
  };
  for (const type of ['nieuport', 'albatros_d3', 'camel', 'spad', 'dr1', 'se5a', 'd7']) for (const assist of [true, false]) for (const [what, keys] of Object.entries(slips)) {
    const a = new Aircraft(type, [0, 0, -2500], 0, 155), k = new KeyStick(), s = [0, 0]; a.assist = assist; a.forgive = true;
    for (let t = 0; t < 36; t += DT) {
      const [x, y, z] = keys(t), h = k.step(x, y, a, null, DT, assist), r = DT * 14; if (what.startsWith('spins')) a.throttle = t < 7 ? 0 : 1;
      s[0] += (h[0] - s[0]) * r; s[1] += (h[1] - s[1]) * r; a.stick.roll = s[0]; a.stick.pitch = s[1]; a.stick.yaw += (z - a.stick.yaw) * DT * 6; a.step(DT);
      assert.ok(!a.broken, `${type} ${assist ? 'assisted' : 'full control'}, ${what}: ${a.cause} at ${t.toFixed(1)} s`);
      assert.ok(a.stress < .65, `${type} ${assist ? 'assisted' : 'full control'}, ${what}: the strain bar stays well clear of the red, ${a.stress.toFixed(2)} at ${t.toFixed(1)} s`);
    }
    assert.ok(!a.spin && Math.abs(a.th) < .5 && Math.abs(a.phi) < 1.2, `${type} ${assist ? 'assisted' : 'full control'}, ${what}: ends ${(a.th / D).toFixed(0)} degrees up, ${(a.phi / D).toFixed(0)} of bank`);
  }
});
// A steep dive with a wing down and the stick hauled back used to go on winding down in a steep spiral in about one start of twelve, whatever the aircraft
test('hauling back brings the player out of a steep dive, wing down or not', () => {
  const c = Math.cos, s = Math.sin; let slow = 0;
  for (const type of ['nieuport', 'albatros_d3', 'camel', 'se5a', 'd7', 'bristol']) for (const phi of [0, .3, .6, 1, 1.4]) for (const th of [-.6, -.9, -1.2, -1.4]) for (const kmh of [140, 180]) {
    const a = new Aircraft(type, [0, 0, -2000], 0, kmh); a.q = [c(phi / 2) * c(th / 2), s(phi / 2) * c(th / 2), c(phi / 2) * s(th / 2), -s(phi / 2) * s(th / 2)]; a.v = [c(th) * kmh / 3.6, 0, -s(th) * kmh / 3.6]; a.attitude(); a.forgive = true; a.stick.pitch = 1;
    let t = 0; while (t < 12 && a.th < -.1) { a.step(DT); t += DT; } assert.ok(t < 12 && !a.broken, `${type} bank ${phi} nose ${th} at ${kmh}`); slow = Math.max(slow, t);
  } console.log('longest way out', slow.toFixed(1), 's');
});
test('a pilot who stops shooting takes his foot off the rudder', () => {
  const a = new Aircraft('albatros_d3', [0, 0, -120]), f = new Aircraft('nieuport', [80, 4, -120]), p = new Pilot(a, .6, rng(1)); for (let i = 0; i < 20; i++) p.think(f, DT, 0); a.stick.yaw = .84; a.pos[2] = -90; p.think(f, DT, 0); assert.equal(a.stick.yaw, 0);
});

test('strain: without forgiving, as on Brutal, a long steep dive still takes the wings off', () => {
  const dive = forgive => { const a = new Aircraft('albatros_d3', [0, 0, -3000], 0, 155); a.forgive = forgive; for (let t = 0; t < 25 && !a.broken; t += DT) { a.stick.pitch = t < 5 ? -1 : 0; a.step(DT); } return a; };
  assert.ok(dive(false).broken); assert.ok(!dive(true).broken);
});
test('wings, forgiving: only ramming enemies again and again can take the player\'s wing off, and Brutal keeps the first', () => {
  // Two machines put on top of each other, `times` times. Returns the battle and the two of them
  const meet = (side, forgive, times) => {
    const b = new Battle(rng(3)), me = b.add({ type: 'albatros_d3', side: 'C', player: true, at: [0, 0, 1500] }), him = b.add({ type: 'nieuport', side, at: [0, 400, 1500] }); me.forgive = forgive;
    for (let k = 0; k < times; k++) { him.pos = me.pos.map((q, i) => q + (i === 1 ? 3 : 0)); him.v = [...me.v]; for (let t = 0; t < 4; t += DT) { b.step(DT); if (t > .5 && dist(me.pos, him.pos) < 30) him.pos[1] += 60; } } return { b, me, him };
  };
  const once = meet('A', true, 1); assert.ok(!once.me.broken && !once.him.broken && once.me.hp.spar < .8, 'one touch tears'); assert.equal(once.b.events.filter(e => e.kind === 'brush').length, 1);
  const mate = meet('C', true, 5); assert.ok(!mate.me.broken && !mate.him.broken && mate.me.hp.spar === 1, 'friends never cost a wing');
  assert.ok(meet('A', true, 3).me.broken, 'a third ram does'); assert.ok(meet('A', false, 1).me.broken, 'Brutal');
  // Wings with nothing left in them, and the worst the keys can do
  for (const assist of [true, false]) for (const type of ['nieuport', 'albatros_d3', 'camel', 'dr1', 'fokker_e3']) { const a = new Aircraft(type, [0, 0, -3000], 0, 155), k = new KeyStick(), s = [0, 0]; a.forgive = true; a.assist = assist; a.hp.spar = 0;
    for (let t = 0; t < 30; t += DT) { const h = k.step(t % 7 < 3 ? (t % 1 < .5 ? 1 : -1) : 0, t % 12 < 6 ? -1 : 1, a, null, DT, assist); s[0] += (h[0] - s[0]) * DT * 14; s[1] += (h[1] - s[1]) * DT * 14; a.stick.roll = s[0]; a.stick.pitch = s[1]; a.step(DT); assert.ok(!a.broken, `${type} ${assist}: ${a.cause}`); } }
});
test('no handling of the stick breaks sound wings where flying is forgiving', () => {
  for (const type of ['nieuport', 'albatros_d3', 'camel']) for (let k = 0; k < 4; k++) {
    const b = new Battle(rng(k + 1)), a = b.add({ type, side: 'A', player: true, pilot: 'You', at: [0, -9000, 3000], heading: 0, kmh: 170 }); a.forgive = true; a.assist = k % 2 === 0; a.throttle = 1;
    const r = rng(k * 7 + 1); for (let t = 0, next = 0; t < 60 && !a.crashed; t += 1 / 120) { if (t > next) { next = t + 1 + r() * 4; a.stick.pitch = [1, 1, -1, 0][r() * 4 | 0]; a.stick.roll = [-1, 0, 1][r() * 3 | 0]; } b.step(1 / 120); assert.equal(a.broken, 0, type + ' ' + k + ' ' + a.cause); }
  }
});
test('damage, forgiving: a key held back or over never stalls or spins the player, sound or shot about, and the hits cost little', () => {
  const TYPES3 = ['nieuport', 'camel', 'se5a', 'dr1', 'albatros_d3', 'fokker_e3'], KEYS3 = { climb: t => [0, t % 2 < 1.2 ? 1 : 0], pull: () => [0, 1], turn: t => [t < 1 ? 1 : 0, t > .7 ? 1 : 0], level: () => [0, 0] };
  for (const type of TYPES3) for (const hits of [0, 6, 12]) for (const part of hits ? [1, -.6, -2, null] : [null]) for (const [how, keys] of Object.entries(KEYS3)) {
    const a = new Aircraft(type, [0, 0, -2000], 0, 140), g = new Guns(rng(3)), k = new KeyStick(), what = `${type} ${hits} hits at ${part ?? 'the wings'}, ${how}`; a.forgive = true; a.assist = true; let gone = 0, spun = 0;
    for (let i = 0; i < hits; i++) g.damage(a, part !== null, part ?? 0, { kills: 0 });
    if (hits > 6 && part === -.6) continue; // a dozen bullets in the seat may kill
    assert.ok(!a.dead, what);
    for (let t = 0; t < 25; t += DT) { const [x, y] = keys(t), h = k.step(x, y, a, null, DT); a.stick.roll += (h[0] - a.stick.roll) * DT * 14; a.stick.pitch += (h[1] - a.stick.pitch) * DT * 14; a.step(DT); gone += a.gone > .6 ? DT : 0; spun ||= a.spin; }
    assert.ok(gone < .1 && !spun, `${what}: stalled ${gone.toFixed(1)} s`); assert.ok(a.alt > 1850, `${what}: down to ${a.alt.toFixed(0)}`);
  }
  const real = new Aircraft('camel', [0, 0, -2000], 0, 140); for (let i = 0; i < 4; i++) new Guns(rng(3)).damage(real, true, 1, { kills: 0 }); assert.ok(real.hp.engine < .65, 'without forgiving, as on Brutal and for everyone else, a hit still costs what it did');
});
test('coming down: how she meets the ground decides whether you live, not whether a wing is gone', () => {
  const drop = (sink, set = {}) => { const a = new Aircraft('camel', [0, 0, -1], 0, 100); a.you = true; a.forgive = true; a.v[2] = sink; Object.assign(a, set); a.ground(0); return a.battered ? 'hurt' : a.landed ? 'down' : 'killed'; };
  assert.deepEqual([drop(2), drop(9), drop(20)], ['down', 'hurt', 'killed']);
  assert.deepEqual([drop(2, { broken: 1 }), drop(9, { broken: 1 }), drop(2, { fire: 1 }), drop(2, { dead: true })], ['down', 'hurt', 'hurt', 'killed']);
  assert.deepEqual([drop(2, { broken: 1, forgive: false }), drop(7, { forgive: false }), drop(9, { forgive: false })], ['down', 'hurt', 'killed'], 'Brutal: a gentle landing saves you too');
  assert.equal(drop(2, { you: false, broken: 1 }), 'killed', 'everyone else as before');
});
test('a lost wing can be flown down on the keys where flying is forgiving, and hands off you are hurt but alive', () => {
  for (const type of ['nieuport', 'camel', 'se5a', 'albatros_d3']) for (const side of [-1, 1]) for (const hands of [true, false]) {
    const a = new Aircraft(type, [0, 0, -300], 0, 150), k = new KeyStick(); a.you = a.forgive = a.assist = true; a.throttle = 1; a.snap(side, 'x', 'cut'); let kx = 0, ky = 0;
    for (let i = 0; i < 36000 && !a.crashed; i++) { if (hands && i % 14 === 0) { const want = a.alt < 25 ? .06 : a.speed < 30 ? -.12 : -.04; kx = a.phi > .12 ? -1 : a.phi < -.12 ? 1 : 0; ky = a.th < want - .03 ? 1 : a.th > want + .05 ? -1 : 0; }
      const h = k.step(kx, ky, a, null, DT); a.stick.roll += (h[0] - a.stick.roll) * DT * 14; a.stick.pitch += (h[1] - a.stick.pitch) * DT * 14; a.step(DT); a.ground(0); }
    assert.ok(a.landed && (!hands || !a.battered), `${type} ${side} ${hands ? 'flown' : 'left alone'}: sink ${a.battered}`);
  }
});
test('small repairs: the worst thing first, a hit breaks it off, three in a flight and one on Brutal', () => {
  const b = new Battle(rng(4)), a = b.add({ type: 'camel', side: 'A', player: true, at: [0, -3000, 1500] }), go = s => { for (let i = 0; i < s / DT; i++) { a.stick.roll = clamp(-2 * a.phi); a.stick.pitch = clamp((.03 - a.th) * 3); b.step(DT); } return b.take().filter(e => e.kind === 'mended').map(e => e.what); };
  assert.equal(begin(a), null, 'nothing is wrong');
  a.hp.engine = .3; a.hp.fuel = .5; a.fire = .01; a.cause = 'Fuel tank set alight'; assert.equal(begin(a).id, 'fire'); assert.deepEqual(go(1), []); a.hurt = b.t; assert.deepEqual(go(.1), ['broken off']); assert.equal(fixes(a), 3); assert.ok(a.fire);
  begin(a); assert.deepEqual(go(3), ['done']); assert.ok(!a.fire && !a.cause && !a.out); assert.equal(begin(a).id, 'leak'); assert.deepEqual(go(4.1), ['done']); assert.ok(a.hp.fuel > .7);
  a.hp.engine = .3; assert.equal(begin(a).id, 'engine'); assert.deepEqual(go(5.1), ['done']); assert.ok(a.hp.engine > .6); a.hp.fuel = .2; assert.equal(wrong(a), null, 'three is all');
  a.fixed = 0; a.dry = true; assert.equal(begin(a).id, 'dry'); go(3.1); assert.ok(!a.dry); go(2); assert.ok(a.power > 60, 'the engine runs again'); a.dry = true; a.hp.fuel = 1; assert.equal(wrong(a), null, 'there is only one reserve');
  a.dry = false; a.fire = 1; a.forgive = false; a.fixed = 1; assert.equal(wrong(a), null, 'one on Brutal'); a.fixed = 0; a.broken = 1; assert.equal(wrong(a), null);
});
test('two keys held, back and over: in Assisted she turns hard at a safe bank, without shaking, and does not wind down in a spiral', () => {
  for (const type of ['nieuport', 'camel', 'se5a', 'dr1', 'albatros_d3', 'fokker_e3']) for (const way of [-1, 1]) {
    const a = new Aircraft(type, [0, 0, -2500], 0, 160), k = new KeyStick(); a.forgive = a.assist = true; let steep = 0, shook = 0, turned = 0, psi = 0;
    for (let i = 0; i < 1800; i++) { const h = k.step(way, i > 36 ? 1 : 0, a, null, DT); a.stick.roll += (h[0] - a.stick.roll) * DT * 14; a.stick.pitch += (h[1] - a.stick.pitch) * DT * 14; a.step(DT); steep = Math.max(steep, Math.abs(a.phi)); shook = Math.max(shook, felt(a)); turned += Math.atan2(Math.sin(a.psi - psi), Math.cos(a.psi - psi)); psi = a.psi; }
    assert.ok(a.alt > 2380 && a.speed < 55 && steep < 1.45 && !shook, `${type} ${way}: down to ${a.alt.toFixed(0)} m, ${(a.speed * 3.6).toFixed(0)} km/h, bank ${steep.toFixed(2)}, shaking ${shook.toFixed(2)}`); assert.ok(turned * way > 6, `${type} ${way}: turned ${turned.toFixed(1)}`);
    for (let i = 0; i < 240; i++) { a.stick.roll = way; a.stick.pitch = 0; a.step(DT); } assert.ok(Math.abs(a.phi) > 1.6 || Math.abs(a.w[0]) > .8, `${type}: without back stick she still rolls all the way`);
  }
});
