// The elbow is drawn from a sleeve that was bent as cloth (Tools/people/sleeve.py). What is drawn must be a round elbow at the joint, and the coat must lie on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
const real = globalThis.fetch;
globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(await readFile(new URL(u))) : real(u));
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1 });
const { load, Figure } = await import('../game/people.js');

const file = await readFile(new URL('../game/people/sleeve.bin', import.meta.url)), buf = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const [NP, NS, NA] = new Uint32Array(buf, 0, 3), at = Float32Array.from(new Uint16Array(buf, 16, NP * NS * NA * 4), THREE.DataUtils.fromHalfFloat), BACK = -0.2, FORE = 0.16, S = j => BACK + ((FORE - BACK) * j) / (NS - 1);
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// Where the cloth lies, in metres from the joint: the upper arm along x, the forearm bending towards y. As the vertex program works it out
const cloth = (k, j, i) => { const o = ((k * NS + j) * NP + ((i + NP) % NP)) * 4, t = ((k * 10 * Math.PI) / 180) * ease((S(j) + 0.05) / 0.1), x = at[o] * 0.2 + S(j), y = at[o + 1] * 0.2, c = Math.cos(t), s = Math.sin(t); return new THREE.Vector3(x * c - y * s, x * s + y * c, at[o + 2] * 0.2); };
const row = s => Math.round(((s - BACK) / (FORE - BACK)) * (NS - 1));

test('the bent sleeve has a round elbow at the joint, at every angle', () => {
  for (let k = 0; k < 15; k++) {
    // over the point of the elbow, from 8 cm above the joint to 8 cm below it
    const line = []; for (let j = row(-0.08); j <= row(0.08); j++) line.push(cloth(k, j, NP / 2));
    const turn = line.slice(4, -4).map((p, n) => p.clone().sub(line[n]).angleTo(line[n + 8].clone().sub(p)) * 57.3), sharp = Math.max(...turn);
    assert.ok(sharp < 62, `${k * 10} degrees: turns ${sharp.toFixed(0)} within 3 cm, a point`);
    const tip = Math.min(...line.map(p => p.length()));
    assert.ok(tip > 0.025 && tip < 0.06, `${k * 10} degrees: elbow ${(tip * 1000).toFixed(0)} mm from the joint`);
    for (const s of [-0.12, -0.06, 0, 0.06, 0.12]) { let round = 0; for (let i = 0; i < NP; i++) round += cloth(k, row(s), i).distanceTo(cloth(k, row(s), i + 1)); assert.ok(round > 0.26 && round < 0.42, `${k * 10} degrees, ${s}: ${(round * 100).toFixed(0)} cm round`); }
  }
});
test('the sleeve moves evenly from one angle to the next', () => {
  for (let k = 1; k < 15; k++) { let most = 0; for (let j = 0; j < NS; j++) for (let i = 0; i < NP; i++) { const o = (j * NP + i) * 4, a = (k * NS * NP) * 4 + o, b = ((k - 1) * NS * NP) * 4 + o; most = Math.max(most, Math.hypot(at[a] - at[b], at[a + 1] - at[b + 1], at[a + 2] - at[b + 2]) * 0.2); } assert.ok(most < 0.03, `${k * 10} degrees: ${(most * 1000).toFixed(0)} mm`); }
});
for (const kit of ['german_officer', 'british_officer', 'british_mechanic', 'german_mechanic'])
  test(`${kit}: the coat lies on the sleeve`, async () => {
    await load([kit], ['aldous'], [0, 1]);
    for (const lod of [0, 1]) {
      const f = new Figure(kit, { face: 'aldous', lod }), g = f.coat.geometry, B = f.plan.B, E = g.attributes.elbow, P = g.attributes.position, I = g.index.array, d = new THREE.Vector3();
      // Round the elbow the whole sleeve must lie on it, inside as well as outside: once the inside was left to the bones and tore. Seen from the hinge, in eight parts
      const J = n => B.J[B.id[n + '.L']], a = J('lowerarm01').clone().sub(J('upperarm01')).normalize(), n = new THREE.Vector3().crossVectors(a, J('wrist').clone().sub(J('lowerarm01'))).normalize(), i = new THREE.Vector3().crossVectors(n, a), part = Array(8).fill(0), loose = [];
      let worst = 0; const seen = new Set();
      for (let v = 0; v < P.count; v++) {
        d.fromBufferAttribute(P, v); if (d.x < 0) continue; d.sub(J('lowerarm01')); const s = d.dot(a), r = Math.hypot(d.dot(i), d.dot(n)); if (s < -0.005 || s > 0.03 || r > 0.066) continue;
        if (E.getZ(v) > 0.95) part[Math.floor((Math.atan2(d.dot(n), d.dot(i)) / Math.PI + 1) * 4) % 8]++; else loose.push(s);
      }
      assert.ok(part.every(q => q > 1), `${lod}: round the elbow ${part}`); assert.equal(loose.length, 0, `${lod}: ${loose.length} corners by the elbow left to the bones`);
      // no triangle may be wide: a fold would be cut off. The coarser coat is only seen from 3 m and further
      for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (!q.every(v => E.getZ(v) > 0.99)) continue; for (let c = 0; c < 3; c++) { const a = q[c], b = q[(c + 1) % 3]; worst = Math.max(worst, Math.abs(E.getX(a) - E.getX(b))); seen.add(a); } }
      console.log(kit, lod, 'on the sleeve', seen.size, 'widest', (worst * 1000).toFixed(1), 'mm'); assert.ok(worst < (lod ? 0.02 : 0.016), `${lod}: ${worst}`);
    }
  });
