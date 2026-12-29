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
