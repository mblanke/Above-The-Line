// Houses and trees on finer ground: only what stands where it came in is touched, and it ends up just as if all had been walked through
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Settler } from '../game/settle.js';
import { rng } from '../game/sim.js';

const SPAN = 9000;
function world() {
  const r = rng(5),
    ground = { tiles: [] },
    height = (n, e) => {
      let h = Math.sin(n / 700) * 5;
      for (const [S, i, j, up] of ground.tiles) if (e >= i * S && e < (i + 1) * S && n >= j * S && n < (j + 1) * S) h += up;
      return h;
    },
    put = (o, [n, e]) => o.position.set(e, height(n + 10, e - 10) + 2, -n), // it takes its height a little beside itself
    jobs = Array.from({ length: 12 }, () => {
      const list = Array.from({ length: 4000 }, () => [(r() - 0.5) * SPAN, (r() - 0.5) * SPAN]),
        I = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.Material(), list.length);
      list.forEach(([n, e], i) => I.setMatrixAt(i, new THREE.Matrix4().makeTranslation(e, 0, -n)));
      return { I, list, put };
    });
  const yard = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.Material());
  yard.geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      jobs[0].list.slice(0, 900).flatMap(([n, e]) => [e, 0, -n]),
      3,
    ),
  );
  yard.userData.lift = 0.1;
  jobs.push({ yard });
  return { ground, height, jobs, s: new Settler(new THREE.Object3D(), height) };
}
const right = ({ jobs, height }) => {
  for (const { I, list, yard } of jobs)
    if (yard) {
      const a = yard.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) assert.ok(Math.abs(a[i + 1] - height(-a[i + 2], a[i]) - 0.1) < 0.041);
    } else
      list.forEach(([n, e], i) =>
        assert.ok(Math.abs(I.instanceMatrix.array[i * 16 + 13] - height(n + 10, e - 10) - 2) < 0.041, `thing ${i} at ${n}, ${e}`),
      );
};
const finish = (w, ms) => {
  let k = 1;
  while (!w.s.work(w.jobs, ms)) assert.ok(k++ < 1e5);
  return k;
};

test('all is walked through once, then only what stands on new ground', () => {
  const w = world();
  finish(w, 0.2);
  right(w);
  let asked = 0;
  const h = w.s.height;
  w.s.height = (...a) => (asked++, h(...a));
  for (const j of w.jobs) if (j.put) j.put = (o, [n, e]) => (asked++, o.position.set(e, h(n + 10, e - 10) + 2, -n));
  for (const [S, i, j, up] of [
    [256, 3, -2, 1],
    [128, -9, 14, 2],
    [1024, 1, 1, -3],
    [256, -1, -1, 0.5],
  ]) {
    w.ground.tiles.push([S, i, j, up]);
    w.s.came(S, i, j);
  }
  finish(w, 0.05);
  right(w);
  assert.ok(asked > 100 && asked < 48900 * 0.12, `${asked} of 48900 looked at`);
});
test('what is sent to the graphics card holds every change', () => {
  const w = world();
  finish(w, 1e4);
  for (const j of w.jobs) (j.yard ? j.yard.geometry.attributes.position : j.I.instanceMatrix).clearUpdateRanges();
  const before = w.jobs.map(j => (j.yard ? j.yard.geometry.attributes.position : j.I.instanceMatrix).array.slice());
  w.ground.tiles.push([512, 0, 0, 4]);
  w.s.came(512, 0, 0);
  finish(w, 0.02);
  w.jobs.forEach((j, q) => {
    const a = j.yard ? j.yard.geometry.attributes.position : j.I.instanceMatrix,
      card = before[q];
    for (const { start, count } of a.updateRanges) card.set(a.array.subarray(start, start + count), start);
    assert.deepEqual(card, a.array);
  });
});
test('new ground that comes in half way through the first walk is not missed', () => {
  const w = world();
  w.s.work(w.jobs, 0.01);
  w.ground.tiles.push([1024, 0, 0, 3]);
  w.s.came(1024, 0, 0);
  finish(w, 0.05);
  right(w);
});
