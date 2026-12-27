// The men who keep the aircraft flying, many at a time. A figure is posed once for each thing a man does, thinned to three weights for near, middle and far, and drawn as copies that glide between two poses.
// crewman() is the one place that asks for a figure: any figure with `group`, `body`, `rest()` and `reach()` will do (see figures.js).
import * as THREE from 'three';
import { Figure } from './figures.js';

const V = (...q) => new THREE.Vector3(...q), step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const crewman = kit => kit === 'british' || kit === 'german' ? new Figure(kit, { look: { hair: '#4a3524' } }) : new Figure(kit, { officer: false, cap: 'side', look: { hair: '#3d2c20', skin: '#b07c5e' } });

// ---------- what a man can do ----------
// arms: a hand to each point, [right, left], in the man's own space (+z ahead, his left +x). hip, knee: [right, left] in radians. lean: from the hips, forwards
const both = (x, y, z, out = [-.6, -1, -.2]) => [[-x, y, z, ...out], [x, y, z, -out[0], out[1], out[2]]], walk = i => { const a = i / 8 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = v => .1 + .85 * Math.max(0, v) ** 1.3; return { hip: [s * .42 + .04, -s * .42 + .04], knee: [k(c), k(-c)], swing: -s * .36, lean: .05 }; };
const POSE = {
  rest: {}, shift: { lean: .03, turn: .14, hip: [0, .1], knee: [0, .16] }, back: { arms: both(.05, .99, -.16, [-1, -.2, -.5]) }, back2: { arms: both(.05, 1, -.16, [-1, -.2, -.5]), turn: -.16, hip: [.09, 0], knee: [.15, 0] },
  hips: { arms: both(.17, 1.07, .06, [-1, .1, -.3]) }, hips2: { arms: both(.17, 1.07, .06, [-1, .1, -.3]), turn: .2, lean: .06 }, wave: { arms: [[-.34, 2, .12, -1, -.2, 0], null] }, wave2: { arms: [[-.62, 1.86, .12, -1, -.4, 0], null], turn: .06 },
  up: { arms: both(.13, 1.95, .4, [-1, -.3, 0]), hip: [.22, -.12], knee: [.12, .05], lean: .06 }, down: { arms: both(.14, 1.12, .42, [-1, -.3, 0]), hip: [-.5, .35], knee: [.35, .5], lean: .42, turn: .3 },
  work: { arms: [[-.16, 1.34, .4, -1, -.7, 0], [.12, 1.26, .42, 1, -.8, 0]], lean: .1 }, work2: { arms: [[-.08, 1.42, .4, -1, -.7, 0], [.15, 1.23, .43, 1, -.8, 0]], lean: .15, turn: .08 }, high: { arms: [[-.15, 1.78, .42, -.5, -1, 0], [.12, 1.7, .44, .5, -1, 0]], hip: [.1, -.1] }, high2: { arms: [[-.06, 1.84, .42, -.5, -1, 0], [.14, 1.68, .44, .5, -1, 0]], hip: [.1, -.1], turn: .08 },
  kneel: { arms: [[-.14, 1.12, .44, -1, -.6, 0], [.12, 1.08, .46, 1, -.6, 0]], hip: [.02, 1.5], knee: [1.55, 1.5], lean: .4 }, kneel2: { arms: [[-.05, 1.2, .44, -1, -.6, 0], [.15, 1.06, .46, 1, -.6, 0]], hip: [.02, 1.5], knee: [1.55, 1.5], lean: .46, turn: .1 },
  hold: { arms: [[-.1, 1.42, .46, -1, -.7, 0], [.12, 1.42, .46, 1, -.7, 0]], hip: [.14, -.12], knee: [.1, 0] }, sit: { arms: both(.12, 1.02, .38, [-1, -.4, -.3]), hip: [1.45, 1.5], knee: [1.4, 1.62], lean: .1 }, sit2: { arms: [[-.12, 1.02, .38, -1, -.4, -.3], [.04, 1.34, .3, 1, -.4, 0]], hip: [1.45, 1.5], knee: [1.4, 1.62], lean: .02, turn: .15 },
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['walk' + i, walk(i)])),
};
const CLIP = { stand: ['rest', 'shift'], easy: ['back', 'back2'], watch: ['hips', 'hips2'], wave: ['wave', 'wave2'], swing: ['up', 'down'], work: ['work', 'work2'], high: ['high', 'high2'], kneel: ['kneel', 'kneel2'], hold: ['hold', 'hold'], sit: ['sit', 'sit2'], ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['walk' + i, ['walk' + i, 'walk' + (i + 1) % 8]])) };
export const STRIDE = 1.5, CELLS = [.014, .034, .075], REACH = [16, 60, 900];

// ---------- from one figure to light copies ----------
// Points close together on the same piece become one: the one nearest their middle, so that it can be followed from pose to pose
function thin(fig, cell) {
  const keep = [], tris = [], col = [], p = V(), c = new THREE.Color(); fig.group.updateMatrixWorld(true); let id = 0;
  fig.group.traverse(o => {
    if (!o.isMesh) return; id++; const P = o.geometry.attributes.position, C = o.geometry.attributes.color, I = o.geometry.index, n = P.count, box = new Map(), of = new Int32Array(n), tint = o.material.color; const A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(A, i * 3); const k = ((Math.floor(p.x / cell) + 200) * 400 + Math.floor(p.y / cell) + 50) * 400 + Math.floor(p.z / cell) + 200; let b = box.get(k); if (!b) box.set(k, b = { m: [0, 0, 0], n: 0, l: [] }); b.m[0] += p.x; b.m[1] += p.y; b.m[2] += p.z; b.n++; b.l.push(i); }
    for (const b of box.values()) { let best = 0, low = 1e9; for (const i of b.l) { const d = (A[i * 3] - b.m[0] / b.n) ** 2 + (A[i * 3 + 1] - b.m[1] / b.n) ** 2 + (A[i * 3 + 2] - b.m[2] / b.n) ** 2; if (d < low) { low = d; best = i; } } for (const i of b.l) of[i] = keep.length; keep.push([o, best]); if (C) c.fromBufferAttribute(C, best); else c.set('#fff'); c.multiply(tint); if (o.material.metalness > .5) c.multiplyScalar(.6); col.push(c.r, c.g, c.b); }
    const N = I ? I.count : n; for (let i = 0; i < N; i += 3) { const a = of[I ? I.getX(i) : i], b = of[I ? I.getX(i + 1) : i + 1], d = of[I ? I.getX(i + 2) : i + 2]; if (a !== b && b !== d && a !== d) tris.push(a, b, d); }
  }); return { keep, tris, col };
}
const turnX = (q, y0, z0, a) => { const c = Math.cos(a), s = Math.sin(a), y = q.y - y0, z = q.z - z0; q.y = y0 + y * c + z * s; q.z = z0 + z * c - y * s; };
// The figure's legs are one stiff piece, so hips and knees are bent here
function bend(q, r, o) {
  const i = r.x > 0 ? 1 : 0, h = o.hip?.[i] || 0, k = o.knee?.[i] || 0; if (r.y < 1.02 && !r.arm) { if (r.y < .6) turnX(q, .5, 0, -k * step(.57, .43, r.y)); turnX(q, .93, 0, h * step(1.0, .84, r.y)); }
  if (r.arm || r.y > .86) { const w = r.arm ? 1 : step(.86, 1.06, r.y); if (o.lean) turnX(q, .95, 0, -o.lean * w); if (o.turn) { const a = o.turn * w, c = Math.cos(a), s = Math.sin(a), x = q.x; q.x = x * c + q.z * s; q.z = q.z * c - x * s; } }
}
function strike(fig, o) {
  fig.rest(); if (o.swing) fig.arms.forEach((q, i) => q.a.rotateX(o.swing * (i ? -1 : 1))); (o.arms || []).forEach((t, i) => t && fig.reach(i, V(...t.slice(0, 3)), 1, t.slice(3))); fig.group.updateMatrixWorld(true);
}
function taken(fig, T, rest, o) { strike(fig, o); const P = new Float32Array(T.keep.length * 3), q = V(); let low = 9; T.keep.forEach(([m, i], j) => { q.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld); bend(q, rest[j], o); if (q.y < low) low = q.y; q.toArray(P, j * 3); }); for (let i = 1; i < P.length; i += 3) P[i] -= low; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(T.tris); g.computeVertexNormals(); return g; }
const glide = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pos2, nor2; attribute float iMix;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, nor2, iMix) + vec3(0., 1e-5, 0.));').replace('#include <begin_vertex>', 'vec3 transformed = mix(position, pos2, iMix);'); }; m.customProgramCacheKey = () => 'glide'; return m; };
const KITS = {}; let skin, dark;
function kitOf(kit) {
  return KITS[kit] ||= (() => { const fig = crewman(kit); strike(fig, {}); const arms = new Set(); for (const q of fig.arms) q.a.traverse(o => arms.add(o)); const L = CELLS.map(c => { const T = thin(fig, c), rest = T.keep.map(([m, i]) => { const r = V().fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld); r.arm = arms.has(m); return r; }); return { T, rest, made: {}, col: new THREE.Float32BufferAttribute(T.col, 3), index: null }; });
    const pose = (l, n) => L[l].made[n] ||= taken(fig, L[l].T, L[l].rest, POSE[n]); return { size: L.map(l => l.T.tris.length / 3), clip(l, name) { const [a, b] = CLIP[name].map(n => pose(l, n)), g = new THREE.BufferGeometry(); g.setIndex(a.index); g.setAttribute('position', a.attributes.position); g.setAttribute('normal', a.attributes.normal); g.setAttribute('pos2', b.attributes.position); g.setAttribute('nor2', b.attributes.normal); g.setAttribute('color', L[l].col); return g; } }; })();
}

export class Crew {
  constructor(scene) { this.group = new THREE.Group(); scene.add(this.group); this.men = []; this.sets = {}; skin ||= glide(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); dark ||= glide(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); }
  // at: [north, east]; face: bearing in radians
  add(kit, at, face, clip = 'stand', o = {}) { const i = this.men.length, m = { kit, n: at[0], e: at[1], face, clip, t: i * 1.7 % 6, rate: .5 + i * .37 % .5, tall: .95 + i * .37 % .09, lift: 0, mix: null, tint: .82 + i * .29 % .3, on: true, ...o }; this.men.push(m); return m; }
  clear() { this.men = []; }
  set(kit, l, clip) { const k = kit + l + clip; return this.sets[k] ||= (() => { const g = kitOf(kit).clip(l, clip), I = new THREE.InstancedMesh(g, skin, 48), mix = new THREE.InstancedBufferAttribute(new Float32Array(48), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iMix', mix); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.setColorAt(0, new THREE.Color()); I.customDepthMaterial = dark; I.castShadow = l < 2; I.receiveShadow = l < 2; I.frustumCulled = false; I.mix = mix; I.count = 0; this.group.add(I); return I; })(); }
  // Makes the shapes that a list of clips will need, so that none is made in flight
  ready(kits, clips) { for (const k of kits) for (const c of clips.flatMap(c => c === 'walk' ? Object.keys(CLIP).filter(q => q.startsWith('walk')) : c)) for (const l of [0, 1, 2]) this.set(k, l, c); }
  draw(dt, cam, ground) {
    for (const k in this.sets) this.sets[k].count = 0; const M = this.M ||= new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(), Y = V(0, 1, 0), c = new THREE.Color();
    for (const m of this.men) {
      if (!m.on) continue; m.t += dt * m.rate; p.set(m.e, 0, -m.n); const d = Math.hypot(cam.position.x - p.x, cam.position.z - p.z, 0); if (d > REACH[2]) continue; const l = d < REACH[0] ? 0 : d < REACH[1] ? 1 : 2; p.y = ground(m.n, m.e) + m.lift - .01; let clip = m.clip, mix = m.mix ?? .5 - .5 * Math.cos(m.t * 2.2);
      if (clip === 'walk') { const f = ((m.gone || 0) / STRIDE % 1) * 8; clip = 'walk' + Math.floor(f); mix = f % 1; } const I = this.set(m.kit, l, clip); if (I.count >= 48) continue; q.setFromAxisAngle(Y, Math.PI - m.face); s.setScalar(m.tall); I.setMatrixAt(I.count, M.compose(p, q, s)); I.setColorAt(I.count, c.setScalar(m.tint)); I.mix.array[I.count++] = mix;
    }
    for (const k in this.sets) { const I = this.sets[k]; I.visible = I.count > 0; if (I.count) { I.instanceMatrix.needsUpdate = I.mix.needsUpdate = I.instanceColor.needsUpdate = true; } }
  }
  get weight() { return Object.fromEntries(Object.entries(KITS).map(([k, v]) => [k, v.size])); }
}
// Moves a man along a path of points; returns true at the end
export function stroll(m, path, speed, dt, loop = false) {
  m.leg ??= 0; let go = speed * dt; if (m.wait > 0) { m.wait -= dt; m.clip = m.idle || 'stand'; return false; } while (go > 0) { const t = path[m.leg]; if (!t) { if (loop) { m.leg = 0; continue; } m.clip = m.idle || 'stand'; return true; } const dn = t[0] - m.n, de = t[1] - m.e, d = Math.hypot(dn, de), a = Math.atan2(de, dn); if (d > .05) { let q = a - m.face; q = Math.atan2(Math.sin(q), Math.cos(q)); m.face += q * Math.min(1, dt * 7); } if (d <= go) { m.n = t[0]; m.e = t[1]; go -= d; m.gone = (m.gone || 0) + d; m.leg++; if (t[2]) { m.wait = t[2]; if (t[3] !== undefined) m.idle = t[3]; return false; } } else { m.n += dn / d * go; m.e += de / d * go; m.gone = (m.gone || 0) + go; go = 0; } m.clip = 'walk'; } return false;
}
// For looking at them: every clip side by side (test/model.cjs)
export function lineup(kit, l = 0) { const s = new THREE.Group(), C = new Crew(s), names = ['stand', 'easy', 'watch', 'wave', 'swing', 'work', 'high', 'kneel', 'hold', 'sit', 'walk', 'walk']; names.forEach((n, i) => { const m = C.add(kit, [i < 6 ? 0 : -2.2, (i % 6 - 2.5) * 1.15], 2.7, n, { mix: n === 'swing' ? 0 : i % 2 }); if (n === 'walk') m.gone = i * .4; }); REACH[0] = l === 0 ? 99 : -1; REACH[1] = l === 1 ? 99 : l === 0 ? 99 : -1; C.draw(0, { position: V() }, () => 0); console.error(JSON.stringify(C.weight)); return s; }
