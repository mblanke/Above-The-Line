// The cloth of a raised arm must be lit by the way it lies: no corner may be told to face away from its own triangles
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
const real = globalThis.fetch;
globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(await readFile(new URL(u))) : real(u));
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1 });
const { load, closeup, Figure } = await import('../game/people.js');
const { along, FAR } = await import('../game/drape.js');

// The share of the cloth between chest, arm and forearm that is told to face more than 60 degrees away from how it lies
function wrong(f) {
  const g = f.coat.geometry, P = g.attributes.position, N = g.attributes.normal, B = g.attributes.skinIndex, W = g.attributes.skinWeight, I = g.index.array, names = f.plan.B.names, M = f.skeleton.boneMatrices, m = new THREE.Matrix4(), V = () => new THREE.Vector3();
  const put = (v, src, w) => { const p = V().fromBufferAttribute(src, v), out = V(); for (let k = 0; k < 4; k++) { const h = W.getComponent(v, k); if (h) { m.fromArray(M, B.getComponent(v, k) * 16); out.addScaledVector(w ? p.clone().applyMatrix4(m) : p.clone().transformDirection(m), h); } } return out; };
  // What the vertex program in drape.js does
  const p1 = g.attributes.pull1, p2 = g.attributes.pull2, facing = v => {
    if (!p1) return put(v, N, false).normalize();
    const at = put(v, P, true), out = along(N.getX(v), N.getY(v), N.getZ(v)).map((q, j) => {
      const e = new THREE.Vector3(...q), o = V(); for (let k = 0; k < 4; k++) { const h = W.getComponent(v, k); if (!h) continue; m.fromArray(M, B.getComponent(v, k) * 16); o.addScaledVector(e.clone().transformDirection(m), h).addScaledVector(V().fromBufferAttribute(P, v).applyMatrix4(m).sub(at), (j ? p2 : p1).getComponent(v, k) * FAR); } return o; });
    return out[0].cross(out[1]).normalize();
  };
  let all = 0, bad = 0;
  for (let t = 0; t < I.length; t += 3) {
    const own = [I[t], I[t + 1], I[t + 2]]; if (!own.some(v => { const q = [0, 1, 2, 3].filter(k => W.getComponent(v, k) > 0.05).map(k => names[B.getComponent(v, k)]); return q.some(n => /arm0.*R$/.test(n)) && q.some(n => /^(spine|clav|shoulder|lowerarm00|pit)/.test(n)); })) continue;
    const [a, b, c] = own.map(v => put(v, P, true)), n = b.sub(a).cross(c.sub(a)), area = n.length(); if (area < 1e-9) continue; n.normalize();
    for (const v of own) { all += area; if (facing(v).dot(n) < 0.5) bad += area; }
  }
  return bad / all;
}
for (const kit of ['german_officer', 'british_officer'])
  test(`${kit}: a raised arm is lit as it lies`, async () => {
    await load([kit], ['aldous'], [0]);
    const show = () => { const f = new Figure(kit, { face: 'aldous' }); f.salute(1); f.apply(); return f; };
    const before = wrong(show()); await closeup(kit); const f = show(), after = wrong(f);
    console.log(kit, 'cloth lit wrongly:', (before * 100).toFixed(1), '% without,', (after * 100).toFixed(1), '% with');
    assert.ok(after < before / 3, `${after} against ${before}`);
    // and arms down, the cloth faces as it was made to
    const rest = new Figure(kit, { face: 'aldous' }); rest.apply(); assert.ok(wrong(rest) < 0.02, `at rest ${wrong(rest)}`);
  });
