// The arms of the men in the medal and promotion scenes, sixty times a second through a whole scene: an elbow or a hand must not jump
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';

const real = globalThis.fetch;
globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(await readFile(new URL(u))) : real(u));
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1 });
// Badges and ribbons are painted on canvases. What is on them does not matter here
const none = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
const pen = c => new Proxy({ canvas: c, getImageData: (x, y, w, h) => none(w, h), createImageData: none, measureText: () => ({ width: 1 }) }, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: () => true });
const { Ceremony, ready } = await import('../game/awards.js');
const { LADDER } = await import('../game/ranks.js');
// Only now: pieces.js, when it finds a page, waits for its turns in a way that never lets a test end
globalThis.document ??= { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => pen(c); return c; } };

const SCENES = [['sixty', 'star1', 'A'], ['jasta', 'role2', 'C'], ['jasta', 'iron2', 'C'], ['lafayette', 'galon3', 'F']];
for (const [war, id, side] of SCENES)
  test(`no arm jumps in ${war} ${id}`, async () => {
    const theirs = side === 'C', french = side === 'F', rung = LADDER[war].find(q => q.id === id) || {};
    await ready(theirs, french, true, war);
    const w = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(30, 1.78), sky: {}, sun: new THREE.DirectionalLight(), sunDir: new THREE.Vector3(-0.8, 0.4, 0.2), flash: new THREE.PointLight(), ground: () => 0, park: () => null };
    const S = new Ceremony(w, { at: [0, 0], award: { id }, rung, theirs, french, id: war, before: [], mine: { type: 'x' }, lead: '' });
    const men = [S.me, S.co, S.men[0], S.men[4], S.men[11]], bones = ['lowerarm01.R', 'lowerarm01.L', 'wrist.R', 'wrist.L'], old = new Map(), bad = [];
    let shot = -1, since = 0;
    for (let n = 0; n < 23.4 * 60; n++) {
      S.pose(n / 60);
      const i = S.cut(n / 60)[0];
      since = i === shot ? since + 1 : 0;
      shot = i;
      men.forEach((f, m) =>
        bones.forEach(b => {
          const p = f.pos[f.id(b)].clone(), k = m + b, o = old.get(k), step = o ? p.distanceTo(o.p) : 0;
          if (since > 1 && step - o.step > 0.005) bad.push(`${(n / 60).toFixed(2)} s man ${m} ${b} ${Math.round((step - o.step) * 1000)} mm`);
          old.set(k, { p, step });
        }));
    }
    assert.deepEqual(bad, []);
  });

// A man in line whose face is just behind a raised arm looks like a man without a head
for (const [war, id, side] of [['sixty', 'star1', 'A'], ['jasta', 'iron2', 'C'], ['lafayette', 'galon1', 'F'], ['jasta', 'role2', 'C'], ['lafayette', 'galon3', 'F']])
  test(`no raised arm covers a face in ${war} ${id}`, async () => {
    const theirs = side === 'C', french = side === 'F', rung = LADDER[war].find(q => q.id === id) || {};
    await ready(theirs, french, true, war);
    const cam = new THREE.PerspectiveCamera(30, 16 / 9), w = { scene: new THREE.Scene(), cam, sky: {}, sun: new THREE.DirectionalLight(), sunDir: new THREE.Vector3(-0.8, 0.4, 0.2), flash: new THREE.PointLight(), ground: () => 0, park: () => null };
    const S = new Ceremony(w, { at: [0, 0], award: { id }, rung, theirs, french, id: war, before: [], mine: { type: 'x' }, lead: '' }), bad = new Map();
    S.group.traverse(o => o.isSkinnedMesh && assert.ok(o.boundingSphere, 'three.js would measure this man corner by corner before the first picture'));
    const seen = (f, v) => { const p = f.group.localToWorld(v.clone()), far = p.distanceTo(cam.position), q = p.project(cam), px = 1 / Math.tan((cam.fov * Math.PI) / 360) / far; return { x: q.x * cam.aspect, y: q.y, far, px }; };
    for (let t = 0; t < 23.4; t += 0.05) {
      if (![0, 3].includes(S.cut(t)[0])) continue;
      S.t = t;
      S.step(0);
      S.group.updateMatrixWorld(true);
      cam.updateMatrixWorld(true);
      for (const f of [S.me, S.co]) {
        const at = n => f.pos[f.id(n)];
        if (at('wrist.R').y < 1.1) continue; // not raised
        const E = seen(f, at('lowerarm01.R')), ends = [seen(f, at('upperarm01.R')), seen(f, at('wrist.R'))];
        S.men.forEach((m, i) => {
          const face = seen(m, m.pos[m.id('head')].clone().add(new THREE.Vector3(0, 0.07, 0.05)));
          if (face.far < E.far || Math.abs(face.x) > cam.aspect) return;
          // the whole arm, from the shoulder over the elbow to the wrist
          for (const e of ends) for (const k of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
            const d = Math.hypot(E.x + (e.x - E.x) * k - face.x, E.y + (e.y - E.y) * k - face.y) - 0.075 * E.px - 0.075 * face.px; // half a sleeve and half a face
            if (d < 0) { const key = `${f === S.me ? 'pilot' : 'officer'} over man ${i}`, o = bad.get(key) || { from: t, to: t, deep: 0 }; o.to = t; o.deep = Math.min(o.deep, d / face.px); bad.set(key, o); }
          }
        });
      }
    }
    assert.deepEqual([...bad].map(([k, o]) => `${k} ${o.from.toFixed(2)} to ${o.to.toFixed(2)} s, ${Math.round(-o.deep * 1000)} mm`), []);
  });
// export.py leaves the airmen with plain heads; flyer_head.py has to follow, and was once forgotten
test('the airmen near the camera have their fine heads', async () => {
  const { readFileSync } = await import('node:fs');
  for (const kit of ['british_flyer', 'german_flyer']) { const b = readFileSync(new URL(`../game/people/${kit}_1.bin`, import.meta.url)), h = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))); assert.ok(h.index[3] / 3 > 50000, `${kit}: ${h.index[3] / 3} triangles`); }
});
