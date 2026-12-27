// What flies off: rags of linen, snapped spars, torn bits of wing with their ribs, lumps of earth, empty cartridge cases.
// Each kind is a few irregular shapes drawn many times over. Sizes are ESTIMATES, from the parts they come from (spars about 3 x 6 cm).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './sim.js';

const ROOM = 170, MOST = 620, R = (a = 1) => (Math.random() - .5) * 2 * a, WOOD = [.25, .16, .085], RAW = [.55, .42, .26];
// Positions, a colour for each corner, and how much of the aircraft's own colour it takes (1 for cloth, 0 for wood)
function shape(p, c, t, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// A rag: linen tears along its threads, so it comes off in uneven strips and squarish patches with a frayed edge. About one metre long, lying in the xz plane
function rag(r, thin = .62) {
  const NX = 12, NZ = 7, p = [], c = [], t = [], ix = [], cx = R2(r) * .5, cz = R2(r) * .9, tw = R2(r) * .6, skew = R2(r) * .35, ph = r() * 6, fold = .05 + r() * .06, side = k => { let a = r() * .16, out = []; for (let i = 0; i <= k; i++) { if (r() < .3) a = r() * .24; out.push(Math.max(0, a + (r() - .5) * .07)); } return out; }, top = side(NX), low = side(NX), left = side(NZ), right = side(NZ);
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) { const u = i / NX, v = j / NZ, x = left[j] + (1 - left[j] - right[j]) * u - .5, z = (low[i] + (1 - low[i] - top[i]) * v - .5) * thin + x * skew * thin, edge = Math.min(i, NX - i, j, NZ - j), d = edge ? 1 : .7; p.push(x, cx * x * x + cz * z * z + tw * x * z + Math.sin(x * 9 + ph + z * 5) * fold + Math.sin(z * 14 + ph) * fold * .4 + (edge ? 0 : R2(r) * .02), z); c.push(d, d * .99, d * .95); t.push(1); if (i && j) { const b = i * (NZ + 1) + j, a = b - NZ - 1; ix.push(a - 1, a, b - 1, a, b, b - 1); } }
  for (let k = 0; k < 12; k++) { const i = Math.floor(r() * NX), o = (i * (NZ + 1) + (r() < .5 ? 0 : NZ)) * 3, m = p.length / 3, s = Math.sign(p[o + 2]) * (.04 + r() * .12); p.push(p[o], p[o + 1], p[o + 2], p[o] + .012, p[o + 1], p[o + 2], p[o] + R2(r) * .05, p[o + 1] + R2(r) * .05, p[o + 2] + s); for (let j = 0; j < 3; j++) { c.push(.75, .73, .66); t.push(.5); } ix.push(m, m + 1, m + 2); }
  return shape(p, c, t, ix);
}
const R2 = r => (r() - .5) * 2;
// A length of spar, along z, one unit long and one thick, both ends split along the grain
function spar(r, w = 1, L = 1) {
  const p = [], c = [], t = [], ix = [], cell = [[-.5, 0], [0, .5]], tri = (a, b, d, ca, cb, cd) => { const m = p.length / 3; p.push(...a, ...b, ...d); c.push(...ca, ...cb, ...cd); t.push(0, 0, 0); ix.push(m, m + 1, m + 2); }, bow = R2(r) * .9, at = (x, y, z) => [x * w, (y + bow * (z * z * 4 - .2)) * w, z * L];
  const e = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], z0 = -.27 - r() * .1, z1 = .27 + r() * .1, M = 3; for (let k = 0; k < 4; k++) { const [a, b] = [e[k], e[(k + 1) % 4]]; for (let m = 0; m < M; m++) { const s = z0 + (z1 - z0) * m / M, q = z0 + (z1 - z0) * (m + 1) / M; tri(at(...a, s), at(...a, q), at(...b, s), WOOD, WOOD, WOOD); tri(at(...b, s), at(...a, q), at(...b, q), WOOD, WOOD, WOOD); } }
  for (const [z, s] of [[z0, -1], [z1, 1]]) for (const [x0, x1] of cell) for (const [y0, y1] of [[-.5, -.18], [-.18, .16], [.16, .5]]) { const far = z + s * (.03 + r() ** 1.6 * (.48 - Math.abs(z)) * 1.5), tip = at((x0 + x1) / 2 + R2(r) * .35, (y0 + y1) / 2 + R2(r) * .3, far), q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(k => at(...k, z)); for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; s > 0 ? tri(a, tip, b, WOOD, RAW, WOOD) : tri(a, b, tip, WOOD, WOOD, RAW); } }
  return shape(p, c, t, ix);
}
// A curved strip of rib with its lightening holes left out: two cap strips and a few uprights
function rib(r) { const out = [], C = 7, y = c => Math.sin(Math.PI * Math.pow(c, .7)) * .06, bar = (a, b, w) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = spar(r, w, d.length() * 1.15); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); out.push(g); }; for (let i = 0; i < C; i++) { const a = i / C, b = (i + 1) / C; bar([0, y(a) + .015, a - .5], [0, y(b) + .015, b - .5], .012); if (i < 5) bar([0, -.02, a - .5], [0, -.02, b - .5], .012); if (i % 2) bar([0, -.02, a - .5], [0, y(a) + .015, a - .5], .014); } return mergeGeometries(out); }
// A torn piece of wing: a length of spar, two or three ribs and the linen still on them
function panel(r) { const out = [], s = spar(r, .045, 1.15); s.rotateY(Math.PI / 2); s.translate(0, 0, -.12); out.push(s); for (const x of [-.3, .02, .32]) { if (r() < .2) continue; const q = rib(r), k = .55 + r() * .4; q.scale(1, 1, k); q.translate(x, -.02, (r() - .5) * .25); out.push(q); } for (const y of [.045, -.04]) { const q = rag(r, .8); q.scale(1.25, .32, 1.05); q.translate(R2(r) * .12, y, R2(r) * .1); out.push(q); } return mergeGeometries(out); }
export function clod(r) { const g = new THREE.IcosahedronGeometry(.5, 1), q = g.attributes.position, seen = {}, c = [], t = []; for (let i = 0; i < q.count; i++) { const k = [q.getX(i), q.getY(i), q.getZ(i)].map(v => v.toFixed(3)).join(), s = seen[k] ||= .62 + r() * .6; q.setXYZ(i, q.getX(i) * s, q.getY(i) * s * .75, q.getZ(i) * s); } for (let i = 0; i < q.count; i += 3) { const d = .8 + r() * .4; for (let j = 0; j < 3; j++) { c.push(d, d, d); t.push(1); } } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(t, 1)); g.computeVertexNormals(); g.setIndex([...Array(q.count).keys()]); return g; }
function round() { const g = new THREE.CylinderGeometry(.5, .5, 1, 7); g.rotateX(Math.PI / 2); g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); return g; }

export class Scraps {
  constructor(scene, ground) {
    this.ground = ground; this.bits = []; this.O = new THREE.Object3D(); this.col = new THREE.Color(); this.beat = { value: 0 }; const r = rng(77);
    const m = new THREE.MeshStandardMaterial({ roughness: .88, side: THREE.DoubleSide, vertexColors: true }), bent = s => { s.uniforms.beat = this.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tint; attribute vec2 wave; uniform float beat;').replace('#include <color_vertex>', '#ifdef USE_INSTANCING_COLOR\n vColor = color * mix(vec3(1.), instanceColor.rgb, tint);\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += wave.y * tint * (sin(beat * 23. + wave.x + position.x * 6.) * .09 + sin(beat * 37. + wave.x * 3. + position.z * 9.) * .05);'); }; m.onBeforeCompile = bent; m.customProgramCacheKey = () => 'scrap';
    const make = (...g) => g.map(q => { q.setAttribute('wave', new THREE.InstancedBufferAttribute(new Float32Array(ROOM * 2), 2)); const k = new THREE.InstancedMesh(q, m, ROOM); k.count = 0; k.frustumCulled = false; k.castShadow = k.receiveShadow = true; k.setColorAt(0, new THREE.Color()); scene.add(k); return k; });
    this.kinds = { rag: make(rag(r), rag(r, .4), rag(r, .85), rag(r, .3)), spar: make(spar(r), spar(r), spar(r)), rib: make(rib(r)), panel: make(panel(r), panel(r)), clod: make(clod(r), clod(r)), round: make(round()) };
  }
  // s: one size in metres, or [thick, thick, long]
  add(kind, p, v, s, color, life = 9) { if (this.bits.length >= MOST) this.bits.shift(); const k = this.kinds[kind]; this.bits.push({ k: k[Math.floor(Math.random() * k.length)], kind, p: p.clone(), v: v.clone(), s: Array.isArray(s) ? s : [s, s, s], c: color, t: 0, life, r: [Math.random() * 6, Math.random() * 6, R(.6)], w: [R(kind === 'clod' ? 5 : 11), R(9)], ph: Math.random() * 9, slow: { rag: 2.1, panel: .8, rib: .9, spar: .35, clod: .06 }[kind] || .25 }); }
  clear() { this.bits.length = 0; for (const l of Object.values(this.kinds)) for (const m of l) m.count = 0; }
  update(dt, wind) {
    this.beat.value = (this.beat.value + dt) % 1000; const O = this.O, all = Object.values(this.kinds).flat(); for (const m of all) m.count = 0; this.bits = this.bits.filter(b => (b.t += dt) < b.life);
    for (const b of this.bits) {
      if (!b.down) { const k = Math.exp(-b.slow * dt); b.v.x = wind[1] + (b.v.x - wind[1]) * k; b.v.z = -wind[0] + (b.v.z + wind[0]) * k; b.v.y = b.v.y * k - 9.81 * dt; if (b.kind === 'rag') { b.v.x += Math.sin(b.t * 7 + b.ph) * 5 * dt; b.v.z += Math.cos(b.t * 6 + b.ph * 2) * 5 * dt; } b.p.addScaledVector(b.v, dt); b.r[0] += b.w[0] * dt; b.r[1] += b.w[1] * dt;
        const g = this.ground(-b.p.z, b.p.x); if (b.p.y < g + .02) { if (b.kind === 'clod' && b.v.y < -3) { b.v.y *= -.25; b.v.x *= .5; b.v.z *= .5; b.p.y = g + .03; } else { b.down = true; b.p.y = g + { rag: .05, panel: .1, rib: .05, spar: b.s[0] * .5, clod: b.s[0] * .12 }[b.kind] || .01; b.r[0] = R(.12) + (b.kind === 'rag' && Math.random() < .5 ? Math.PI : 0); b.r[2] = R(.15); } } }
      const m = b.k, n = m.count; if (n >= ROOM) continue; m.count++; const end = Math.min(1, (b.life - b.t) * 2); O.position.copy(b.p); O.rotation.set(b.r[0], b.r[1], b.r[2]); O.scale.set(b.s[0] * end, b.s[1] * end, b.s[2] * end); O.updateMatrix(); m.setMatrixAt(n, O.matrix); m.setColorAt(n, this.col.set(b.c)); m.geometry.attributes.wave.setXY(n, b.ph, b.down ? 0 : 1);
    }
    for (const m of all) if (m.count) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.wave.needsUpdate = true; }
  }
}
