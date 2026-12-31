// The sleeve round a bending elbow.
// Bones cannot bend a sleeve: between two of them the cloth ends in a point or a hose, however it is shared out. So the elbow was bent once as real cloth (Tools/people/sleeve.py): a wool sleeve on an arm,
// folded from straight to 150 degrees, and its shape kept every ten. Each corner of a coat near an elbow knows its place on that sleeve, how far along the arm and how far round it, and the graphics card
// puts it where the cloth lay at the angle the arm has now. Further up and down the arm the bones take over again.
import * as THREE from 'three';

const V = (...q) => new THREE.Vector3(...q),
  smooth = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
// As in sleeve.py: how far the piece reaches from the joint, how far its middle lies on the inside of the bone, and how the cloth turns with the elbow
const BACK = -0.2, FORE = 0.16, SHIFT = 0.01, SOFT = 0.05, SIZE = 0.2, STEP = 10;
// Where the bones hand over: on the upper arm, on the inside of it (where the coat joins the sleeve, 10 to 12 cm above the elbow) and on the forearm (above the cuff)
const UP = [-0.165, -0.1], PIT = [-0.1, 0], DOWN = [0.105, 0.15];
const tables = { at: { value: null }, to: { value: null }, n: { value: new THREE.Vector3(96, 97, 15) } };

export function read(buffer) {
  const [nx, ny, nz] = new Uint32Array(buffer, 0, 4), count = nx * ny * nz * 4,
    make = from => {
      const t = new THREE.Data3DTexture(new Uint16Array(buffer, from, count), nx, ny, nz);
      t.format = THREE.RGBAFormat;
      t.type = THREE.HalfFloatType;
      t.minFilter = t.magFilter = THREE.LinearFilter;
      t.wrapS = THREE.RepeatWrapping;
      t.needsUpdate = true;
      return t;
    };
  tables.at.value = make(16);
  tables.to.value = make(16 + count * 2);
  tables.n.value.set(nx, ny, nz);
}

// The left arm as it hangs at rest: the joint, the way of the upper arm and of the forearm, the hinge, and the inside of the arm above and below
let kept;
const arm = B => {
  if (kept) return kept;
  const j = n => B.J[B.id[n + '.L']], at = j('lowerarm01').clone(), a = at.clone().sub(j('upperarm01')).normalize(), b = j('wrist').clone().sub(at).normalize(), n = V().crossVectors(a, b).normalize();
  return (kept = { at, a, b, n, ia: V().crossVectors(n, a), ib: V().crossVectors(n, b), bent: a.angleTo(b) });
};
// Where a place at rest lies on the sleeve: metres along it from the joint, and turns round it. Both arms alike, the right one mirrored
const d = V(), way = V(), inn = V();
function place(B, x, y, z) {
  const A = arm(B);
  d.set(Math.abs(x), y, z).sub(A.at);
  let s = d.dot(A.a) + d.dot(A.b) > 0 ? d.dot(A.b) : d.dot(A.a);
  for (let k = 0; k < 4; k++) {
    const t = A.bent * smooth(-SOFT, SOFT, s), c = Math.cos(t), e = Math.sin(t);
    way.copy(A.a).multiplyScalar(c).addScaledVector(A.ia, e);
    inn.copy(A.ia).multiplyScalar(c).addScaledVector(A.a, -e);
    s = d.dot(way);
  }
  const u = d.dot(inn) - SHIFT, v = d.dot(A.n);
  return [s, Math.atan2(v, u) / (2 * Math.PI), Math.hypot(u, v)];
}
// Below the armpit all of the sleeve follows. Above it only what hangs on the arm alone; held: how much of a corner that is
const share = (s, on, held) => Math.max(on ? smooth(PIT[0], PIT[1], s) : 0, smooth(UP[0], UP[1], s) * smooth(0.7, 0.98, held)) * (1 - smooth(DOWN[0], DOWN[1], s));

// Which corners belong to a sleeve. The side of the coat hangs so close to the arm, and shares its bones so far down, that neither tells them apart. But below the armpit a sleeve is a tube of its own: whatever
// can be reached from the elbow without going up to the armpit is sleeve. Corners that lie in one place are one, or a seam would stop the walk
export function* tube(B, P, index) {
  const n = P.length / 3, A = arm(B), on = new Uint8Array(n), at = new Int32Array(n).fill(-1), same = new Map(), seed = [[9, -1], [9, -1]];
  let many = 0;
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    if ((Math.abs(x) - A.at.x) ** 2 + (y - A.at.y) ** 2 + (z - A.at.z) ** 2 > 0.034) continue;
    const [s, , r] = place(B, x, y, z);
    if (s < PIT[0] || s > DOWN[1]) continue;
    const key = Math.round(x * 5000) * 1e9 + Math.round(y * 5000) * 3e4 + Math.round(z * 5000);
    let m = same.get(key);
    if (m === undefined) same.set(key, (m = many++));
    at[v] = m;
    const k = x > 0 ? 0 : 1;
    if (Math.abs(s) < 0.015 && r < seed[k][0]) seed[k] = [r, m];
  }
  yield;
  // corners that share a triangle are of one piece
  const up = Int32Array.from({ length: many }, (_, i) => i), top = i => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let t = 0; t < index.length; t += 3) {
    const a = at[index[t]], b = at[index[t + 1]], c = at[index[t + 2]];
    if (a >= 0 && b >= 0) up[top(a)] = top(b);
    if (b >= 0 && c >= 0) up[top(b)] = top(c);
    if (a >= 0 && c >= 0) up[top(a)] = top(c);
  }
  const mine = seed.filter(q => q[1] >= 0).map(q => top(q[1]));
  for (let v = 0; v < n; v++) if (at[v] >= 0 && mine.includes(top(at[v]))) on[v] = 1;
  return on;
}
// For each corner: its place on the sleeve, how much it follows the bent one (0: the bones have it), and how far it lies above the cloth. on: which corners belong to a sleeve for certain; without it all do
export function mark(B, P, I, W, on, full = 255, lift = 0) {
  const n = P.length / 3, out = new Float32Array(n * 4), A = arm(B), mine = B.names.map(q => /^(upperarm|lowerarm)/.test(q));
  for (let v = 0; v < n; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    if ((Math.abs(x) - A.at.x) ** 2 + (y - A.at.y) ** 2 + (z - A.at.z) ** 2 > 0.034) continue;
    let held = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) if (mine[I[k]]) held += W[k] / full;
    const sure = !on || on[v];
    if (!sure && held < 0.7) continue;
    const [s, turn, r] = place(B, x, y, z), w = r < 0.1 ? share(s, sure, held) : 0;
    if (w > 0) out.set([s, turn, w, lift], v * 4);
  }
  return out;
}

// The coats' threads lie 12 to 40 mm apart, too coarse for a fold. Every edge on the sleeve longer than `most` metres is halved. a: the lists of numbers a coat is made of, with how many belong to each corner
export function* finer(a, index, on, most) {
  const n = on.length, P = a.P[0], mid = new Map(), from = [], extra = [], cut = [], half = (i, j) => {
    if (!on[i] || !on[j] || Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) < most) return -1;
    const k = i < j ? i * 1e6 + j : j * 1e6 + i;
    let m = mid.get(k);
    if (m === undefined) {
      mid.set(k, (m = n + from.length / 2));
      from.push(i, j);
    }
    return m;
  };
  for (let t = 0; t < index.length; t += 3) if (on[index[t]] + on[index[t + 1]] + on[index[t + 2]] > 1) cut.push(t);
  // Each of these gives its place to the first of its parts; the others go to the end
  const first = new Uint32Array(cut.length * 3);
  cut.forEach((t, o) => {
    const i = index[t], j = index[t + 1], k = index[t + 2], p = half(i, j), q = half(j, k), r = half(k, i);
    let f;
    if (p >= 0 && q >= 0 && r >= 0) {
      f = [i, p, r];
      extra.push(p, j, q, r, q, k, p, q, r);
    } else if (p >= 0 && q >= 0) {
      f = [p, j, q];
      extra.push(i, p, q, i, q, k);
    } else if (q >= 0 && r >= 0) {
      f = [r, q, k];
      extra.push(i, j, q, i, q, r);
    } else if (p >= 0 && r >= 0) {
      f = [i, p, r];
      extra.push(p, j, k, p, k, r);
    } else if (p >= 0) {
      f = [i, p, k];
      extra.push(p, j, k);
    } else if (q >= 0) {
      f = [i, j, q];
      extra.push(i, q, k);
    } else if (r >= 0) {
      f = [i, j, r];
      extra.push(r, j, k);
    } else f = [i, j, k];
    first.set(f, o * 3);
  });
  yield;
  const more = from.length / 2, grown = {};
  for (const [name, [list, size]] of Object.entries(a)) {
    const g = (grown[name] = new list.constructor((n + more) * size));
    g.set(list);
    if (name === 'I' || name === 'W') continue;
    for (let m = 0; m < more; m++) for (let c = 0; c < size; c++) g[(n + m) * size + c] = (list[from[m * 2] * size + c] + list[from[m * 2 + 1] * size + c]) / 2;
  }
  yield;
  // a new corner hangs on the bones of the two it lies between, the four that count most
  const I = a.I[0], W = a.W[0];
  for (let m = 0; m < more; m++) {
    const sum = new Map();
    for (const v of [from[m * 2], from[m * 2 + 1]]) for (let k = v * 4; k < v * 4 + 4; k++) if (W[k]) sum.set(I[k], (sum.get(I[k]) || 0) + W[k]);
    const four = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), all = four.reduce((q, e) => q + e[1], 0);
    let left = 255;
    for (let k = four.length - 1; k >= 0; k--) {
      const w = k ? Math.round((four[k][1] / all) * 255) : left;
      grown.I[(n + m) * 4 + k] = four[k][0];
      grown.W[(n + m) * 4 + k] = w;
      left -= w;
    }
  }
  const out = new (n + more > 65535 ? Uint32Array : Uint16Array)(index.length + extra.length);
  out.set(index);
  out.set(extra, index.length);
  cut.forEach((t, o) => out.set(first.subarray(o * 3, o * 3 + 3), t));
  return { ...grown, index: out };
}

// ---------- for the graphics card ----------
const say = q => `vec3(${q.x.toFixed(6)}, ${q.y.toFixed(6)}, ${q.z.toFixed(6)})`;
export function head(B) {
  const A = arm(B), id = n => `(position.x > 0. ? ${B.id[n + '.L']}. : ${B.id[n + '.R']}.)`;
  return `attribute vec4 elbow; uniform highp sampler3D sleeveAt, sleeveTo; uniform vec3 sleeveN;
vec3 onSleeve, sleeveFace; float sleeveOpen;
#ifdef USE_SKINNING
vec2 turned(vec2 v, float t) { float c = cos(t), s = sin(t); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
void sleeve() {
  mat4 U = getBoneMatrix(${id('upperarm02')}), F = getBoneMatrix(${id('lowerarm01')}); vec3 m = vec3(position.x > 0. ? 1. : -1., 1., 1.), J = ${say(A.at)};
  mat3 a = mat3(${say(A.a)}, ${say(A.ia)}, ${say(A.n)}), b = mat3(${say(A.b)}, ${say(A.ib)}, ${say(A.n)});
  float t = acos(clamp(dot(normalize(mat3(U) * (m * a[0])), normalize(mat3(F) * (m * b[0]))), -1., 1.)), s = elbow.x;
  vec3 at = vec3(elbow.y + .5 / sleeveN.x, (clamp((s - ${BACK.toFixed(3)}) / ${(FORE - BACK).toFixed(3)}, 0., 1.) * (sleeveN.y - 1.) + .5) / sleeveN.y, (min(degrees(t) / ${STEP}., sleeveN.z - 1.) + .5) / sleeveN.z);
  vec4 q = texture(sleeveAt, at); vec3 n = normalize(texture(sleeveTo, at).xyz); q.xyz = q.xyz * ${SIZE} + vec3(s, 0., 0.) + n * elbow.w; sleeveOpen = clamp(q.w, 0., 1.);
  float up = t * smoothstep(-${SOFT}, ${SOFT}, s), low = up - t, k = smoothstep(-.08, .1, s);
  vec3 p = vec3(turned(q.xy, up), q.z), o = vec3(turned(q.xy, low), q.z), pn = vec3(turned(n.xy, up), n.z), on = vec3(turned(n.xy, low), n.z);
  onSleeve = mix((U * vec4(m * (J + a * p), 1.)).xyz, (F * vec4(m * (J + b * o), 1.)).xyz, k); sleeveFace = normalize(mix(mat3(U) * (m * (a * pn)), mat3(F) * (m * (b * on)), k));
}
#endif`;
}
export const FACE = `
#ifdef USE_SKINNING
  if (elbow.z > 0.) { sleeve(); objectNormal = normalize(mix(normalize(objectNormal), sleeveFace, elbow.z)); }
#endif`;
const LIE = `
#ifdef USE_SKINNING
  if (elbow.z > 0.) { SLEEVE transformed = mix(transformed, onSleeve, elbow.z); }
#endif`;
export const PLACE = LIE.replace('SLEEVE ', '');
const bind = s => Object.assign(s.uniforms, { sleeveAt: tables.at, sleeveTo: tables.to, sleeveN: tables.n });
export { bind };
// The declarations go behind those of the bones, which they use
const declare = (code, B) => code.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + head(B));
export { declare };
// For the shadow a coat throws: the same shape, or the sleeve would stand in the shadow of its old self
export function shade(B) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => {
    bind(s);
    s.vertexShader = declare(s.vertexShader, B).replace('#include <skinning_vertex>', '#include <skinning_vertex>' + LIE.replace('SLEEVE', 'sleeve();'));
  };
  m.customProgramCacheKey = () => 'sleeve shade';
  return m;
}
// For a badge sewn on the sleeve
export function sewn(m, B) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r);
    bind(s);
    s.vertexShader = declare(s.vertexShader, B).replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>' + FACE).replace('#include <skinning_vertex>', '#include <skinning_vertex>' + PLACE);
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => 'sewn' + (key ? key() : '');
  return m;
}
