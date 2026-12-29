import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { columns, lanes, trains, train, gone, along, hiding, LONG, HALT, STRIDE } from '../game/traffic.js';
import { front, ground } from '../game/country.js';
import { Columns } from '../game/columns.js';
import { Tape, Replay } from '../game/recorder.js';
import { Battle } from '../game/battle.js';
import { rng } from '../game/sim.js';

const spot = (c, k, t) => { const l = c.lane.line, i = Math.min(l.count - 1, Math.floor(along(c, c.units[k][1], gone(c.lane, t)) / STRIDE)); return [l.n[i], l.e[i]]; };
test('every column keeps to its own side of the lines', () => {
  assert.ok(columns.length > 600 && lanes.length > 60);
  for (const c of columns) for (const t of [0, 900, 3600]) { const [n, e] = spot(c, 0, t); assert.ok(c.lane.side === 'A' ? e < front(n) - 1700 : e > front(n) + 2500, 'a column in the front line'); }
});
test('no two columns share the same piece of road', () => {
  const at = new Map(); let clash = 0;
  for (const c of columns) for (let k = 0; k < c.units.length; k++) {
    const l = c.lane.line, s = along(c, c.units[k][1], gone(c.lane, 5000)) / STRIDE, i = Math.min(l.count - 2, Math.floor(s)), f = s - i, o = c.lane.off * c.lane.way, n = l.n[i] + (l.n[i + 1] - l.n[i]) * f - Math.sin(l.turn[i]) * o, e = l.e[i] + (l.e[i + 1] - l.e[i]) * f + Math.cos(l.turn[i]) * o;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of at.get(`${Math.round(n / 3) + a},${Math.round(e / 3) + b}`) || []) if (q[2] !== c && Math.hypot(q[0] - n, q[1] - e) < 1.5) clash++;
    const id = `${Math.round(n / 3)},${Math.round(e / 3)}`; at.set(id, [...(at.get(id) || []), [n, e, c]]);
  }
  const all = columns.reduce((a, c) => a + c.units.length, 0); console.log(`${columns.length} columns, ${all} units, ${clash} touching`); assert.equal(clash, 0);
});
test('trains stay on their line, keep a railway pace, and never turn sharply', () => {
  assert.ok(trains.some(q => q.kind === 'hospital') && trains.some(q => q.side === 'C'));
  for (const q of trains) {
    let was = null; for (let t = 0; t < 2 * (q.T + 200); t += 5) { const p = train(q, t); assert.ok(p.s >= q.a - 1 && p.s <= q.b + 1); if (was && was.way === p.way) assert.ok(Math.abs(p.s - was.s) < 5 * 9); was = p; }
    for (let i = Math.ceil(q.a / STRIDE) + 10; i < q.b / STRIDE - 10; i++) { const d = q.line.turn[i + 10] - q.line.turn[i - 10]; assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 1.4, `line bends back on itself at ${q.line.n[i]}, ${q.line.e[i]}`); }
    assert.ok(Math.abs(q.cars.reduce((a, [k]) => a + LONG[k] + 0.5, 0) - q.long) < 0.01);
  }
});

const stage = () => {
  const cam = new THREE.PerspectiveCamera(60, 1.7), w = new Columns(new THREE.Scene(), { add() {} }, new THREE.Vector3(0.4, 0.7, 0.3), false), b = new Battle(rng(4)), run = { b, def: { date: '9 April 1917' } }; w.begin(run);
  const c = columns.find(c => c.lane.side === 'C' && c.units.filter(u => u[0] === 'lorry').length > 5), over = (w, t = w.now) => { const [n, e] = spot(c, 2, t); cam.position.set(e, ground(n, e) + 120, -n); cam.lookAt(e + 1, ground(n, e), -n); cam.updateMatrixWorld(); w.update(1 / 60, cam, 1, null); };
  return { cam, w, b, run, c, over };
};
const bullet = (q, side) => ({ p: [-q.z, q.x, -q.y], v: [0, 0, 0], life: 1, by: { side } });
test('a column under fire stops and scatters, a lorry burns, and your own side is safe', () => {
  const { w, b, c, over } = stage(); over(w); const q = w.near.find(q => q.c === c && q.kind === 'lorry'); assert.ok(q, 'the column is in reach');
  assert.equal(w.shoot([bullet(q, 'C')], false).length, 0);
  const news = w.shoot(Array.from({ length: 8 }, () => bullet(q, 'A')), false); assert.deepEqual(news.map(e => [e.halt, e.out]), [[true, false], [false, true]]);
  const t = w.now, was = gone(c.lane, t); assert.equal(gone(c.lane, t + HALT - 1), was); assert.ok(gone(c.lane, t + HALT + 10) > was + 20); assert.ok(hiding(c, t + 5) >= 0 && hiding(c, t + HALT + 1) < 0);
  assert.equal(w.shoot([bullet(q, 'A')], true).length, 0, 'a film must not add hits of its own');
});
test('a watched replay stops the same column at the same moment', () => {
  const { w, b, run, c, over } = stage(); b.add({ type: 'nieuport', side: 'A', at: [2000, front(2000), 900] }); b.t = 12; run.me = b.planes[0]; run.goals = []; const tape = Object.assign(new Tape(run), { hour: w.late });
  b.t = 20; over(w); const q = w.near.find(q => q.c === c && q.kind === 'lorry'); tape.note(w.shoot(Array.from({ length: 8 }, () => bullet(q, 'A')), false)); b.t = 60; tape.step(); const late = w.now, want = gone(c.lane, late), out = [...w.down];
  const film = new Replay(tape); w.begin(film); film.b.t = 48; assert.equal(w.now, late); assert.equal(gone(c.lane, late), want); assert.deepEqual([...w.down], out);
  film.b.t = 2; assert.equal(hiding(c, w.now), -1);
});
test('drawing the traffic is quick', () => {
  const { w, over } = stage(); for (let i = 0; i < 20; i++) over(w); const t0 = performance.now(); for (let i = 0; i < 200; i++) over(w); const ms = (performance.now() - t0) / 200; console.log('ms a frame on this machine:', ms.toFixed(2)); assert.ok(ms < 6);
});

// Columns far off are not worked out anew for every picture. Against a second one that forgets everything, nothing may be missing or visibly out of place
test('columns far off keep their places for a moment, by less than a point of the picture', () => {
  const { cam, w, b, over } = stage(), plain = new Columns(new THREE.Scene(), { add() {} }, new THREE.Vector3(0.4, 0.7, 0.3), false); plain.begin(w.run); over(w);
  const read = v => Object.entries(v.lots).filter(([, l]) => l.I.count).map(([id, l]) => [id, l.I.count, l.I.instanceMatrix.array.slice(0, l.I.count * 16)]); let worst = 0, drawn = 0, odd = 0, even = 0;
  for (let f = 0; f < 240; f++) {
    b.t += 1 / 60; cam.position.x += f === 120 ? 2500 : 0.8; cam.updateMatrixWorld();      // half way the picture cuts to another place
    w.update(1 / 60, cam, 0); const a = read(w); for (const c of columns) { c.kept = c.held; c.held = null; c.rest = [c.idle, c.leap]; c.idle = -1; } plain.update(1 / 60, cam, 0); const p = read(plain); for (const c of columns) { c.held = c.kept; [c.idle, c.leap] = c.rest; }
    // at the edge of sight one may come or go a moment late
    const P = new Map(p.map(q => [q[0], q])), sum = v => v.reduce((k, q) => k + q[1], 0); assert.ok(Math.abs(sum(a) - sum(p)) <= 0.02 * sum(p) + 1, `${sum(a)} drawn, not ${sum(p)}, in picture ${f}`);
    for (const [id, n, A] of a) { const B = P.get(id)?.[2]; if (B?.length !== A.length) { odd++; continue; } even++; drawn = Math.max(drawn, n); for (let i = 0; i < n * 16; i += 16) worst = Math.max(worst, Math.hypot(A[i + 12] - B[i + 12], A[i + 13] - B[i + 13], A[i + 14] - B[i + 14]) / Math.hypot(B[i + 12] - cam.position.x, B[i + 14] - cam.position.z)); }
  }
  console.log(`columns: up to ${drawn} of a kind, at most ${(worst * 1000).toFixed(2)} thousandths of the distance out of place`); assert.ok(even > odd * 5, `${odd} of ${odd + even} lists differ`); assert.ok(drawn > 50 && worst < 0.0006);
});
