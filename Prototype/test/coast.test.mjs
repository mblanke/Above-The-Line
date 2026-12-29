// The coast of Flanders: the aircraft on floats against published figures, and how ships steam, turn, are hit and go down
process.env.ATL_FRONT = process.env.ATL_FRONT || 'flanders';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { Aircraft, TYPES, clamp, rng } = await import('../game/sim.js'),
  { Battle } = await import('../game/battle.js'),
  { Blimp, Fleet, SHIPS, Ship, way } = await import('../game/flanders/ships.js'),
  { COAST } = await import('../game/flanders/coast.js'),
  { seaward } = await import('../game/country.js'),
  { fly } = await import('../game/flanders/flights.js'),
  { FITS } = await import('../game/cockpits.js'),
  { Tape, Replay } = await import('../game/recorder.js'),
  { heart } = await import('../game/heart.js'),
  { KEEL, lies, moor, water } = await import('../game/floats.js');
const DT = 1 / 120;
function level(type, alt) {
  const a = new Aircraft(type, [0, 0, -alt], 0, 130);
  let ig = 0;
  for (let i = 0; i < 90 / DT; i++) {
    const e = alt - a.alt;
    ig = clamp(ig + e * DT * 0.0004, -0.2, 0.2);
    a.stick.pitch = clamp(3 * (clamp(0.006 * e + 0.02 * a.v[2] + ig, -0.25, 0.25) - a.th));
    a.stick.roll = clamp(-2 * a.phi);
    a.step(DT);
  }
  assert.ok(Math.abs(a.alt - alt) < 15, type + ' held height');
  return a.speed * 3.6;
}
function climb(type, top) {
  let best = Infinity;
  for (const kmh of [80, 90, 100, 110]) {
    const a = new Aircraft(type, [0, 0, -20], 0, kmh);
    let ig = 0.08,
      t = 0;
    while (a.alt < top && t < 3000) {
      const e = a.speed * 3.6 * Math.sqrt((1 - 2.25577e-5 * a.alt) ** 4.2559) - kmh;
      ig = clamp(ig + e * DT * 0.0008, -0.35, 0.35);
      a.stick.pitch = clamp(3 * (clamp(0.008 * e + ig, -0.4, 0.4) - a.th));
      a.stick.roll = clamp(-2 * a.phi);
      a.step(DT);
      t += DT;
    }
    best = Math.min(best, t);
  }
  return best;
}
// type: [height, km/h, height, seconds]; the sources are in docs/coast.md
const BOOK = { sopwith_baby: [50, 161, 3048, 2100], albatros_w4: [50, 159, 1000, 300], brandenburg_w12: [50, 160, 1000, 420], short_184: [610, 142.4, 610, 515] };
for (const [k, [h, v, top, s]] of Object.entries(BOOK))
  test(`${TYPES[k].name} flies to the published figures within 5%`, () => {
    const a = level(k, h),
      c = climb(k, top);
    assert.ok(Math.abs(a / v - 1) < 0.05, `${k} ${a.toFixed(1)} km/h against ${v}`);
    assert.ok(Math.abs(c / s - 1) < 0.05, `${k} ${c.toFixed(0)} s against ${s}`);
  });
test('every seaplane has a model and a cockpit', () => {
  const planes = JSON.parse(fs.readFileSync(new URL('../game/planes.json', import.meta.url)));
  for (const k of Object.keys(BOOK)) assert.ok(planes[k] && FITS[k], k);
  assert.ok(planes.coastal, 'the airship');
});
test('a ship keeps her speed along a bend, and loses her way when she is stopped', () => {
  const w = way([[0, 0], [1000, 0], [1800, 700], [1800, 1800]]);
  for (let s = 0; s < 2600; s += 50) {
    const a = w(s),
      b = w(s + 50);
    assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - 50) < 2.5, `at ${s}`);
  }
  const s = new Ship({ kind: 'boat', side: 'C', path: [[0, 0], [9000, 0]], kmh: 36 });
  assert.ok(Math.abs(s.place(100).at[0] - 1000) < 1);
  s.hit.push({ t: 100, x: 0 }, { t: 100, x: 0 });
  assert.ok(s.out);
  assert.ok(Math.abs(s.place(400).at[0] - (1000 + 10 * SHIPS.boat.stop)) < 5);
  assert.ok(s.speed < 0.01 && s.sunk > 3 && s.list < -0.3);
});
test('a ship that turned away is still where she was, when a replay asks', () => {
  const s = new Ship({ kind: 'boat', side: 'C', path: [[0, 0], [9000, 0]], kmh: 36 }),
    was = [20, 60, 99].map(t => [...s.place(t).at]);
  s.turnAway(100, 1, 48);
  const jump = s.place(100.1).at;
  assert.ok(Math.hypot(jump[0] - 1001, jump[1]) < 4, 'no jump at the turn');
  [20, 60, 99].forEach((t, i) => s.place(t).at.forEach((k, j) => assert.ok(Math.abs(k - was[i][j]) < 0.01)));
  assert.ok(s.place(200).at[1] > 400);
});
test('all ships are at sea from beginning to end, and nobody starts in the water', () => {
  for (const id of Object.keys(COAST)) {
    const m = fly(id, rng(4)),
      f = m.b.fleet;
    assert.ok(f.ships.length >= 2, id);
    for (const s of f.ships) for (let t = 0; t < 600; t += 60) { s.place(t); assert.ok(seaward(...s.at) > 300, `${id} ship ${s.id} at ${t} s`); }
    for (const p of m.b.planes) assert.ok(p.alt > 200 || (p.rolling && seaward(p.pos[0], p.pos[1]) > 300), id); // or moored on the sea
    // laying out the ground reads run.prey as a list: an airship under that name once kept a flight from starting
    assert.ok(heart(m).every(Number.isFinite), `${id}: a middle for the ground`);
  }
});
test('ships shoot at an enemy who comes near, and leave their own side alone', () => {
  for (const side of ['A', 'C']) {
    const b = new Battle(rng(5));
    b.flak = () => {};
    const f = new Fleet(b);
    f.add({ kind: 'boat', side: 'C', path: [[45000, 0], [45000, 9000]], kmh: 20 });
    const a = b.add({ type: 'camel', side, player: true, pilot: 'You', at: [45000, 60, 400], heading: 1.57, kmh: 150 });
    let shells = 0,
      rounds = 0;
    const shoot = b.guns.shoot;
    b.guns.shoot = (...q) => { rounds++; shoot.apply(b.guns, q); };
    for (let i = 0; i < 40 * 120; i++) { a.pos = [45000, 60 + i * 0.01, -400]; b.step(DT); shells += b.take().filter(e => e.kind === 'deck gun').length; }
    assert.equal(shells > 3 && rounds > 30, side === 'A', `${side}: ${shells} shells, ${rounds} rounds`);
  }
});
test('the airship burns only after a good deal of fire, and then comes down', () => {
  const r = rng(8);
  let n = 0;
  const q = new Blimp([45000, 0, 500], 1, 'A');
  while (!q.out && n < 2000) { q.hit(q.pos, r); n++; }
  assert.ok(n > 15 && n < 400, `${n} rounds`);
  for (let i = 0; i < 60 * 60; i++) q.step(1 / 60);
  assert.ok(q.alt < 1);
});
test('a watched replay shows the ships and the airship where they were', () => {
  const m = fly('c27', rng(3)),
    tape = new Tape(m),
    at = [];
  for (let i = 0; i < 20 * 120; i++) { m.step(DT); tape.note(m.b.take()); tape.step(); if (i === 10 * 120) at.push([...m.b.fleet.ships[0].at], [...m.ship.pos]); }
  const p = new Replay(tape);
  p.seek(10);
  m.b.fleet.ships[0].at.forEach((k, j) => assert.ok(Math.abs(k - at[0][j]) < 1));
  const q = p.b.balloons.find(q => q.free);
  q.pos.forEach((k, j) => assert.ok(Math.abs(k - at[1][j]) < 3));
});
test('every seaplane leaves the water and alights on it again', () => {
  const planes = JSON.parse(fs.readFileSync(new URL('../game/planes.json', import.meta.url)));
  for (const type of Object.keys(KEEL)) {
    const low = Math.min(...planes[type].bodies.find(b => b.name === 'float').sections.map(s => s[3]));
    assert.ok(Math.abs(low + KEEL[type].keel) < 0.02, `${type}: the floats are as deep as those of the model`);
    const a = new Aircraft(type, [0, 0, -3], 0, 0),
      go = () => { a.step(DT); t += DT; return water(a, 0, DT); };
    let t = 0,
      up = 0;
    a.you = true;
    moor(a);
    a.throttle = 0;
    a.rpm = 450;
    while (t < 20) go();
    assert.ok(a.rolling && a.speed < 3.5 && Math.abs(a.alt - lies(type)) < 0.25, `${type} lies still: ${a.speed.toFixed(1)} m/s`);
    a.throttle = 1;
    const from = a.pos[0];
    while (t < 200 && a.alt < 100) {
      a.stick.pitch = a.rolling ? (a.speed > 21 ? 0.7 : 0) : clamp((0.08 - a.th) * 3);
      a.stick.roll = clamp(-2 * a.phi);
      if (go() === 'up') up ||= a.pos[0] - from;
    }
    assert.ok(up > 120 && up < 900, `${type} ran ${up.toFixed(0)} m`);
    a.throttle = 0;
    while (t < 500 && !(a.rolling && a.speed < 3.5) && !a.crashed) {
      const want = a.alt > 9 ? clamp((a.speed - 28) * 0.03 - 0.03, -0.18, 0.05) : clamp(0.02 + (9 - a.alt) * 0.02, -0.05, 0.2);
      a.stick.pitch = a.rolling ? 0 : clamp((want - a.th) * 4);
      a.stick.roll = a.rolling ? 0 : clamp(-2 * a.phi);
      go();
    }
    assert.ok(a.rolling && !a.crashed, `${type} alighted: ${a.cause}`);
  }
});
test('diving into the water is still a crash, and Graham can lie on it without the flight ending', () => {
  const a = new Aircraft('sopwith_baby', [0, 0, -40], 0, 150);
  let end = '';
  for (let i = 0; i < 1200 && !a.crashed; i++) { a.stick.pitch = -0.5; a.step(DT); end = water(a, 0, DT) || end; }
  assert.ok(a.crashed && !a.landed && end === 'crash');
  const m = fly('graham', rng(2));
  for (let i = 0; i < 60 * 120; i++) m.step(DT);
  assert.ok(!m.done && !m.result && m.me.rolling && !m.me.crashed);
  // alongside, and stopped: that is what he came for
  m.off = 1;
  m.me.pos[0] = m.boat.at[0] + 80;
  m.me.pos[1] = m.boat.at[1] + 80;
  for (let i = 0; i < 240; i++) m.step(DT);
  assert.equal(m.result?.how, 'won');
});
