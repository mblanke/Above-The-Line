// People: MakeHuman bodies and faces (public domain) in uniforms cut and hung as cloth by Tools/people. This file loads them, moves their bones and lights them.
// A man stands on the origin, faces +z and is about 1.8 m tall. His own left is +x. Lengths are metres.
//   await load(['british_officer'], ['aldous']);            // or load() for everyone
//   const f = new Figure('british_officer', { face: 'aldous', lod: 0 }); scene.add(f.group);
//   f.rest(); f.arm(1, new THREE.Vector3(.2, 1.4, .4), { pole, fingers, palm, grip: 'pinch' }); f.look(yaw, pitch); f.apply();
import * as THREE from 'three';
import { ease, turn, whole } from './pieces.js';
import { HEAD, PULLED, plan as cutting } from './drape.js';
import * as sleeve from './sleeve.js';

export const KITS = ['german_officer', 'british_officer', 'british_mechanic', 'german_mechanic'], FLYERS = ['british_flyer', 'german_flyer'], FACES = ['aldous', 'bern', 'carl', 'dirk', 'emil', 'fenn', 'gus', 'hob'], MOVES = ['blink', 'smile', 'raise', 'frown', 'speak', 'left', 'up'];
const V = (...q) => new THREE.Vector3(...q), Q = () => new THREE.Quaternion(), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180, at = f => new URL('./people/' + f, import.meta.url), store = {}, going = {};
const once = (k, f) => going[k] ||= f().then(v => store[k] = v).catch(e => { delete going[k]; throw e; });

// ---------- reading the files ----------
// screen colour to light, for each of the 256 steps
const LIGHT = Uint16Array.from({ length: 256 }, (_, i) => { const v = i / 255; return (v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * 65535; });
const KIND = { uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array, int16: Int16Array, float32: Float32Array };
const read = f => once(f, async () => { const r = await fetch(at(f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); const [b, B] = await Promise.all([r.arrayBuffer(), bones()]); await turn(); return ease(unpack(b, B, +(f.match(/_(?:officer|mechanic|early|bluse)_([01])\.bin$/)?.[1] ?? -1) + 1), 25); });
// In pieces, because a man is 48,000 corners
function* unpack(b, B, coat) {
  const n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), get = k => { const [t, , o, c] = h[k]; return new KIND[t](b, 4 + n + o, c); }, g = new THREE.BufferGeometry(), box = get('box'), p = get('position'), P = new Float32Array(p.length), rest = i => i % 24576 === 24575;
  for (let c = 0; c < 3; c++) { const from = box[c], by = (box[c + 3] - from) / 65535; for (let i = c; i < p.length; i += 3) P[i] = from + p[i] * by; } yield;
  const c = get('color'), C = new Uint16Array(c.length); for (let i = 0; i < c.length; i++) C[i] = LIGHT[c[i]]; yield;
  const I = get('skinIndex'), W = get('skinWeight'); yield* elbows(I, W, B, P); if (!h.uv) { yield* pits(P, I, W, B); yield* chest(P, I, W, B); if (coat) yield* armhole(P, I, W, get('normal'), get('index')); }
  let q = { P, N: get('normal'), C, L: get('look'), I, W, index: get('index') };
  // cloth near an elbow lies as the sleeve does that was bent for it (sleeve.js), and is made fine enough to (coat: 1 for the near one, 2 for the coarser)
  if (coat) { q.T = yield* sleeve.tube(B, P, q.index); yield; for (let k = 0; k < 3; k++) { const E = sleeve.mark(B, q.P, q.I, q.W, q.T); yield; q = yield* sleeve.finer({ P: [q.P, 3], N: [q.N, 3], C: [q.C, 3], L: [q.L, 4], T: [q.T, 1], I: [q.I, 4], W: [q.W, 4] }, q.index, Uint8Array.from(q.T, (_, i) => E[i * 4 + 2] > 0), coat > 1 ? .014 : .01); } g.setAttribute('elbow', new THREE.BufferAttribute(sleeve.mark(B, q.P, q.I, q.W, q.T), 4)); yield; }
  g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(q.C, 3, true)); g.setAttribute('look', new THREE.BufferAttribute(q.L, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(q.I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(q.W, 4, true)); if (h.uv) g.setAttribute('uv', new THREE.BufferAttribute(get('uv'), 2, true)); g.setIndex(new THREE.BufferAttribute(q.index, 1));
  // what a face can do: for each move the corners it shifts, and how far
  if (h.at_blink) { g.morphTargetsRelative = true; g.morphAttributes.position = []; for (const k of MOVES) { yield; const D = new Float32Array(p.length), at = get('at_' + k), by = get('by_' + k); at.forEach((v, i) => { for (const c of [0, 1, 2]) D[v * 3 + c] = by[i * 3 + c] * 2e-6; }); g.morphAttributes.position.push(new THREE.BufferAttribute(D, 3)); } }
  g.boundingSphere = ROOM; g.boundingBox = new THREE.Box3(V(-1, -.1, -1), V(1, 2.1, 1)); return g;
}
// Cloth drawn half by the upper arm and half by the forearm falls in towards the joint when the arm is folded: a sleeve like a cut pipe. So there is one bone more, that turns half as far as the elbow,
// and the cloth goes from the upper arm to that one and from there to the forearm. Its name begins with lowerarm, for all who ask by name which cloth is an arm's
const HALF = 'lowerarm00';
// How much of the cloth goes with the forearm follows from where it lies, counted from the joint. The model's own shares change over 5 cm too far down the forearm, and evenly: that bends like a hose. Here the
// change is short on the inside of the arm, so that both halves of the sleeve stay full until they meet in a fold, and longer round the outside
function* elbows(I, W, B, P) {
  const E = SIDE.map(s => { const j = n => B.J[B.id[n + s]], a = j('lowerarm01').clone().sub(j('upperarm01')).normalize(), b = j('wrist').clone().sub(j('lowerarm01')).normalize(), n = V().crossVectors(a, b).normalize(), along = a.add(b).normalize(); return { at: j('lowerarm01'), along, inner: V().crossVectors(n, along).normalize(), half: B.id[HALF + s], up: ['upperarm02', 'upperarm01'].map(n => B.id[n + s]), low: ['lowerarm01', 'lowerarm02'].map(n => B.id[n + s]) }; }), d = V();
  for (let v = 0; v < I.length; v += 4) {
    if (v % 24576 === 0) yield; const e = E[P[v / 4 * 3] > 0 ? 1 : 0]; if (d.fromArray(P, v / 4 * 3).sub(e.at).lengthSq() > .0324) continue;
    const u = [0, 0], l = [0, 0], rest = []; for (let k = v; k < v + 4; k++) { const i = I[k], w = W[k]; if (!w) continue; const x = e.up.indexOf(i), y = e.low.indexOf(i); if (x >= 0) u[x] += w; else if (y >= 0) l[y] += w; else rest.push([i, w]); }
    const a = u[0] + u[1], b = l[0] + l[1], all = a + b; if (!all) continue;
    const wide = WIDE[0] + (WIDE[1] - WIDE[0]) * cl(.5 - d.dot(e.inner) / .09, 0, 1), x = cl(.5 + d.dot(e.along) / (2 * wide), 0, 1), t = x * x * (3 - 2 * x), half = 2 * Math.min(t, 1 - t);
    // what is not the forearm's is the upper arm's, and in between the bone halfway takes over from both
    const q = [[e.half, half], ...e.up.map((i, k) => [i, Math.max(0, 1 - 2 * t) * (a ? u[k] / a : 1 - k)]), ...e.low.map((i, k) => [i, Math.max(0, 2 * t - 1) * (b ? l[k] / b : 1 - k)])].map(([i, w]) => [i, w * all]).concat(rest).filter(c => c[1] > .5).sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = q.reduce((n, c) => n + c[1], 0); let left = 255; for (let k = 3; k >= 0; k--) { const w = k ? Math.round((q[k]?.[1] ?? 0) / sum * 255) : left; I[v + k] = q[k]?.[0] ?? 0; W[v + k] = w; left -= w; }
  }
}
// How far to either side of the joint the change reaches, inside and outside the arm
const WIDE = [.03, .05];
// Where the shoulder turns, on his left. The model has it 4 cm lower, in the armpit, which left 25 cm of upper arm on a forearm of 26: too short beside the chest, and a raised arm grew out of the ribs
const SHOULDER = [.176, 1.418, .012];
// Where the sleeve meets the side, low under the shoulder, cloth that is shared out between chest and arm spans from the belt to the elbow like a bat's wing as soon as the arm is raised. A coat rides up there
// instead. So the armpit has a bone of its own, which hollow() draws up towards the shoulder. PIT: where it is on a man at rest, on his left, and how far it reaches
const PIT = [.158, 1.215, .012], REACH = .075;
function* pits(P, I, W, B) {
  for (let v = 0; v < P.length / 3; v++) {
    if (v % 24576 === 24575) yield; const x = Math.abs(P[v * 3]), d = ((x - PIT[0]) ** 2 + ((P[v * 3 + 1] - PIT[1]) / 1.25) ** 2 + ((P[v * 3 + 2] - PIT[2]) / 1.5) ** 2) / REACH ** 2; if (d > 3.5) continue; const low = cl((P[v * 3 + 1] - 1.085) / .06, 0, 1), w = Math.round(255 * .92 * Math.exp(-d) * low * low * (3 - 2 * low)); /* not the belt, that stays where it is */ if (w < 3) continue;
    // the weakest of the four makes room
    const q = [0, 1, 2, 3].map(k => [I[v * 4 + k], W[v * 4 + k]]).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = q[0][1] + q[1][1] + q[2][1], out = q.map(e => [e[0], Math.floor(e[1] / sum * (255 - w))]); out[0][1] += 255 - w - out[0][1] - out[1][1] - out[2][1]; out.push([B.id['pit' + SIDE[P[v * 3] > 0 ? 1 : 0]], w]);
    out.sort((a, b) => b[1] - a[1]).forEach((e, k) => { I[v * 4 + k] = e[0]; W[v * 4 + k] = e[1]; });
  }
}
// The breast of a coat stays where it is when the arm goes up, and with it the pocket: from its outer edge round to the side of the chest the cloth follows the sleeve more and more. A shorter change than that folds it
function* chest(P, I, W, B) {
  const arm = SIDE.map(s => new Set(['upperarm01', 'upperarm02', 'lowerarm00', 'pit'].map(n => B.id[n + s]))), body = B.id.spine01, step = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  for (let v = 0; v < P.length / 3; v++) {
    if (v % 24576 === 24575) yield; const x = Math.abs(P[v * 3]), y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x > .23 || y < 1.05 || y > 1.4 || z < -.03) continue;
    const less = (1 - step(.09, .155, x - z * .4)) * step(-.03, .02, z) * step(1.05, 1.12, y) * (1 - step(1.32, 1.4, y)), mine = arm[P[v * 3] > 0 ? 1 : 0]; let free = 0, to = -1, low = v * 4; for (let k = v * 4; k < v * 4 + 4; k++) { if (mine.has(I[k])) { const q = Math.round(W[k] * less); W[k] -= q; free += q; } if (I[k] === body && W[k]) to = k; if (W[k] < W[low]) low = k; }
    if (!free) continue; if (to < 0) { to = low; if (W[to]) { free += W[to]; W[to] = 0; } I[to] = body; } W[to] += free;
  }
}
// Unpacked beside the game, not at the moment the graphics card asks for it: eight faces took most of a second
const picture = (f, colour = true) => once(f, async () => { const r = await fetch(at(f)); if (!r.ok) throw new Error(`${f}: ${r.status}`); const t = new THREE.Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' })); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; });
// The faces that have come, for whoever hands them to the graphics card before they are needed
export const faces = () => Object.values(store).filter(t => t?.isTexture);
const bones = () => once('bones', async () => { const d = await (await fetch(at('bones.json'))).json(); for (const s of SIDE) { const e = d.names.indexOf('lowerarm01' + s); d.names.push(HALF + s); d.parent.push(d.names.indexOf('upperarm02' + s)); d.at.push(d.at[e]); d.end.push(d.end[e]); } for (const s of SIDE) { const p = [s === '.L' ? PIT[0] : -PIT[0], PIT[1], PIT[2]]; d.names.push('pit' + s); d.parent.push(d.names.indexOf('spine01')); d.at.push(p); d.end.push(p); } for (const s of SIDE) { const u = d.names.indexOf('upperarm01' + s), x = s === '.L' ? 1 : -1; d.at[u] = d.end[d.names.indexOf('shoulder01' + s)] = [x * SHOULDER[0], SHOULDER[1], SHOULDER[2]]; } d.id = Object.fromEntries(d.names.map((n, i) => [n, i])); d.J = d.at.map(q => V(...q)); d.E = d.end.map(q => V(...q)); return d; });
// Fetches what these men need. lods: 0 for close by, 1 for a few metres away, 2 for a field full of men (body and face in one piece)
// extra: small meshes worn over a uniform on the same bones, such as galon_sergent, the same at every distance
const cut = () => once('sleeve', async () => { const r = await fetch(at('sleeve.bin')); if (!r.ok) throw new Error(`sleeve.bin: ${r.status}`); sleeve.read(await r.arrayBuffer()); return true; });
export const load = (kits = KITS, faces = FACES, lods = [0, 1], extra = []) => Promise.all([bones(), cut(), ...extra.map(k => read(k + '.bin')), ...kits.flatMap(k => lods.map(l => read(`${k}_${l}.bin`))), ...faces.flatMap(f => lods.some(l => l < 2) ? [picture(`face_${f}.webp`), picture(`relief_${f}.webp`, false), ...lods.filter(l => l < 2).map(l => read(`head_${f}_${l}.bin`))] : [])]);

// Where the sleeve is set in, a deep crease runs down the front and the back of a hanging arm, and the pull changes from chest to arm within a centimetre of it. Raise the arm, and the cloth on one side is drawn out
// while the other keeps its crumple, a dark square. So round the armhole each corner takes a share of the pull of those beside it, again and again, until it changes evenly along the cloth. ROUND: how often
const ROUND = 16;
function* armhole(P, I, W, N, index) {
  const n = P.length / 3, at = new Int32Array(n).fill(-1), same = new Map(), first = [], much = [], step = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  for (let v = 0; v < n; v++) {
    const x = Math.abs(P[v * 3]), y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < .115 || x > .24 || y < 1.18 || y > 1.38) continue; const m = step(.115, .145, x) * (1 - step(.2, .24, x)) * step(1.18, 1.25, y) * (1 - step(1.31, 1.38, y)); if (!m) continue;
    const key = Math.round(P[v * 3] * 5000) * 1e9 + Math.round(y * 5000) * 3e4 + Math.round(z * 5000); let k = same.get(key); if (k === undefined) { same.set(key, k = first.length); first.push(v); much.push(m); } at[v] = k;
  }
  yield; const c = first.length, edges = new Map(), id = new Map(); for (let t = 0; t < index.length; t += 3) { const q = [at[index[t]], at[index[t + 1]], at[index[t + 2]]]; if (q[0] < 0 && q[1] < 0 && q[2] < 0) continue; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3]; if (a >= 0 && b >= 0 && a !== b) { const k = a < b ? a * c + b : b * c + a; edges.set(k, (edges.get(k) || 0) + 1); } } }
  yield; const beside = first.map(() => []), rim = new Set(), cells = new Map(), cell = (v, o) => [0, 1, 2].map(k => Math.round(P[v * 3 + k] / .004) + o[k]).join(); for (const [k, many] of edges) { const a = Math.floor(k / c), b = k % c; beside[a].push(b); beside[b].push(a); if (many === 1) rim.add(a).add(b); }
  // a seam has two rims that only lie side by side: tie each corner to the nearest one across, or the seam would open
  for (const i of rim) { const k = cell(first[i], [0, 0, 0]); cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]); } const tie = [];
  for (const i of rim) { let best = .004, to = -1; const v = first[i] * 3; for (let o = 0; o < 27; o++) for (const j of cells.get(cell(first[i], [o % 3 - 1, Math.floor(o / 3) % 3 - 1, Math.floor(o / 9) - 1])) || []) { if (j === i || beside[i].includes(j)) continue; const w = first[j] * 3, d = Math.hypot(P[v] - P[w], P[v + 1] - P[w + 1], P[v + 2] - P[w + 2]); if (d < best && N[v] * N[w] + N[v + 1] * N[w + 1] + N[v + 2] * N[w + 2] > 0) { best = d; to = j; } } if (to >= 0) tie.push([i, to]); }
  for (const v of first) for (let k = v * 4; k < v * 4 + 4; k++) if (W[k] && !id.has(I[k])) id.set(I[k], id.size);
  yield; const M = id.size, names = [...id.keys()], from = new Int32Array(c + 1), list = new Int32Array(edges.size * 2); beside.forEach((q, i) => { list.set(q, from[i]); from[i + 1] = from[i] + q.length; });
  let now = new Float32Array(c * M), next = now.slice(); first.forEach((v, i) => { for (let k = v * 4; k < v * 4 + 4; k++) if (W[k]) now[i * M + id.get(I[k])] += W[k]; }); const sum = new Float32Array(M);
  for (let r = 0; r < ROUND; r++) {
    for (let i = 0; i < c; i++) { const a = from[i], e = from[i + 1], w = e > a ? much[i] * .6 : 0, h = w / (e - a || 1); sum.fill(0); for (let j = a; j < e; j++) for (let b = 0, o = list[j] * M; b < M; b++) sum[b] += now[o + b]; for (let b = 0, o = i * M; b < M; b++) next[o + b] = now[o + b] * (1 - w) + sum[b] * h; }
    for (const [i, j] of tie) for (let b = 0; b < M; b++) next[i * M + b] = next[j * M + b] = (next[i * M + b] + next[j * M + b]) / 2;
    [now, next] = [next, now]; if (r % 8 === 7) yield;
  }
  // the four that pull hardest
  const four = first.map((_, i) => { const q = names.map((b, k) => [b, now[i * M + k]]).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = q.reduce((s, e) => s + e[1], 0); let left = 255; for (let k = q.length - 1; k > 0; k--) left -= q[k][1] = Math.round(q[k][1] / sum * 255); q[0][1] = left; return q; });
  for (let v = 0; v < n; v++) if (at[v] >= 0) for (let k = 0; k < 4; k++) { const e = four[at[v]][k]; I[v * 4 + k] = e ? e[0] : 0; W[v * 4 + k] = e ? e[1] : 0; }
}

// ---------- cloth, leather, metal, skin and hair: one material for a whole uniform, one for a head ----------
const NOISE = 'float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1)), f.x), f.y), f.z); }';
// A diagonal weave, 1.1 mm from ridge to ridge, broken up by the crossing threads
const TWILL = 'float tw(vec2 p) { float a = p.x * .8 + p.y; return sin(a * 5700.) * .62 + sin((p.y - p.x * .35) * 9800.) * sin(p.x * 9800.) * .38; }';
function dress(m, head) {
  m.onBeforeCompile = s => {
    if (!head) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <skinnormal_vertex>', PULLED + (store.bones ? sleeve.FACE : '')); if (store.bones) { sleeve.bind(s); s.vertexShader = sleeve.declare(s.vertexShader, store.bones).replace('#include <skinning_vertex>', '#include <skinning_vertex>' + sleeve.PLACE); } }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 look; varying vec4 vl; varying vec3 q, qn; varying float jointed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nq = position; qn = normal; vl = clamp(look, 0., 1.); jointed = 0.;\n#ifdef USE_SKINNING\njointed = 1.;\n#endif\n' + (head || !store.bones ? '' : '\n#ifdef USE_SKINNING\nif (elbow.z > 0.) vl.w = mix(vl.w, sleeveOpen * mix(.75, 1., vl.w), elbow.z);\n#endif'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vl; varying vec3 q, qn; varying float jointed; float hh = 0., flesh = 0., hair = 0., nap = 0.;\n${NOISE}\n${TWILL}`)
      // light goes a little way into skin and comes out red; cloth scatters it over the edge of the shadow
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Direct_Man(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight r) {
  RE_Direct_Physical(l, gp, gn, gv, gc, material, r); float nl = dot(gn, l.direction), a = saturate(nl); vec3 w = saturate((nl + vec3(.42, .2, .13)) / vec3(1.42, 1.2, 1.13)); r.directDiffuse += l.color * BRDF_Lambert(material.diffuseColor) * (w * w - a * a) * flesh * .75;
  r.directDiffuse += l.color * material.diffuseColor * pow(1. - saturate(dot(gn, gv)), 3.) * saturate(nl + .3) * nap * .22; }
#undef RE_Direct
#define RE_Direct RE_Direct_Man`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (head ? `
flesh = 1. - smoothstep(.1, .4, vl.z); hair = smoothstep(.6, .9, vl.z); float wide = max(length(dFdx(q)), length(dFdy(q))), seen = 1. - smoothstep(.0002, .0009, wide); hh = 0.; diffuseColor.rgb *= mix(1., .55 + .45 * vl.w, 1. - vl.w * .5);` : `
flesh = step(.1, vl.z) * step(vl.z, .3); float cloth = smoothstep(.3, .45, vl.z), leather = (1. - step(.1, vl.z)) * (1. - vl.y); nap = cloth; vec3 qw = pow(abs(normalize(qn)), vec3(8.)); qw /= qw.x + qw.y + qw.z; float wide = max(length(dFdx(q)), length(dFdy(q))), seen = 1. - smoothstep(.00012, .00042, wide), near = 1. - smoothstep(.0004, .0025, wide);
float wv = seen > 0. ? tw(q.zy) * qw.x + tw(q.xz) * qw.y + tw(q.xy) * qw.z : 0., fz = n3(q * 420.) - .5, m1 = n3(q * 23.) - .5, m2 = n3(q * 7. + 3.) - .5;
diffuseColor.rgb *= 1. + cloth * (m1 * .1 + m2 * .1 + fz * .17 * near + wv * seen * .16 * vl.z) + leather * (m1 * .3 + m2 * .25);
hh = cloth * (wv * seen * .00003 * vl.z + fz * near * .00011) + leather * near * (n3(q * 900.) * .00006 + n3(q * vec3(160., 60., 160.)) * .00025) + flesh * near * (n3(q * 1300.) * .00005 + n3(q * 480.) * .00012);
// The seam down the middle of the back is drawn, not sewn on: as a thread of triangles it broke into dashes a few metres away. Thinner than a dot it grows fainter instead. Men who are drawn as copies (crew.js) go without: their corners are already bent
float across = max(fwidth(q.x), 1e-6), back = jointed * smoothstep(.8, .85, vl.z) * step(q.z, -.02) * smoothstep(.777, .782, q.y) * (1. - smoothstep(1.455, 1.465, q.y)), groove = back * (1. - smoothstep(.0007, .0007 + max(across, .0005), abs(q.x))) * min(1., .0022 / across);
diffuseColor.rgb *= 1. - .42 * groove; hh -= back * near * .00035 * exp(-q.x * q.x / 3.2e-6);`))
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(vl.x + (n3(q * ${head ? '260.' : '60.'}) - .5) * ${head ? '.16 * flesh' : '.22 * (1. - smoothstep(.3, .45, vl.z))'}, .05, 1.);`).replace('#include <metalnessmap_fragment>', `roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .62), smoothstep(.0006, .003, length(fwidth(q)))); float metalnessFactor = ${head ? '0.' : 'vl.y'};`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
 // Cloth that is drawn out between two bones, as in the armpit of a raised arm, faces another way than its corners were told. Where the two disagree, what is really there counts, or it would be lit from behind
 { vec3 there = cross(dFdx(-vViewPosition), dFdy(-vViewPosition)); float big = length(there); if (big > 1e-14) { there /= big; normal = normalize(mix(normal, there, 1. - smoothstep(-.15, .4, dot(normal, there)))); nonPerturbedNormal = normal; } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1) * faceDirection; vec3 bent = abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); float big = length(bent); if (big > 1e-14 && dot(bent, normal) > .3 * big) normal = bent / big; }')
      .replace('#include <aomap_fragment>', 'float open = vl.w * vl.w * .75 + vl.w * .25; reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open * open; reflectedLight.directDiffuse *= mix(.55, 1., smoothstep(0., .6, vl.w)); reflectedLight.directSpecular *= smoothstep(.05, .55, vl.w); reflectedLight.indirectDiffuse += material.diffuseColor * vec3(.085, .08, .07) * (.4 + .6 * open);')
      // a button a pixel wide must not flash like a lamp: no highlight brighter than the bloom can bear, and none that is not a number
      .replace('#include <opaque_fragment>', 'outgoingLight = vec3(outgoingLight.r >= 0. ? min(outgoingLight.r, 2.2) : 0., outgoingLight.g >= 0. ? min(outgoingLight.g, 2.2) : 0., outgoingLight.b >= 0. ? min(outgoingLight.b, 2.2) : 0.);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'man' + (head ? 1 : 0); return m;
}
const mats = {}; export const light = { env: null, k: 1.1 };       // set env to the sky's reflections before the first man is made
const lit = m => { m.envMap = light.env; m.envMapIntensity = light.k; return m; };
// lot: no two bolts of cloth come out of the dye alike, nor fade alike
const LOTS = [[1, 1, 1], [.91, .94, .97], [1.09, 1.05, .98], [.99, 1.01, .92], [1.03, .98, .95]];
export const cloth = (lot = 0) => lit(mats['cloth' + lot] ||= dress(new THREE.MeshStandardMaterial({ color: new THREE.Color(...LOTS[lot]), vertexColors: true, side: THREE.DoubleSide }), false));
const skin = f => lit(mats[f] ||= dress(new THREE.MeshStandardMaterial({ vertexColors: true, map: store[`face_${f}.webp`], bumpMap: store[`relief_${f}.webp`], bumpScale: .0016, side: THREE.DoubleSide }), true));

// ---------- a man ----------
// The room a man takes up however he stands, arms and all. Left to itself three.js moves every corner of him to find it out, before the first picture he is in: a quarter of a second for a ceremony
export const ROOM = new THREE.Sphere(new THREE.Vector3(0, .95, .1), 1.5);
const SIDE = ['.R', '.L'], X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const basis = (a, b) => { const x = a.clone().normalize(), z = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z)); };   // x along a, z as near b as it can be
const bend = (a0, b0, a1, b1) => basis(a1, b1).multiply(basis(a0, b0).invert()), spin = (axis, deg) => Q().setFromAxisAngle(axis, deg * DEG);
// How each finger closes: degrees at its three joints, index to little finger; thumb: where its tip goes, as a place on the index finger (0 the root, 3 the tip)
const GRIPS = { easy: { f: [[16, 24, 14], [20, 28, 16], [24, 31, 18], [28, 34, 20]], close: 1, lap: 4, thumb: [.75, .02, .6] }, flat: { f: [[6, 8, 6], [6, 8, 6], [6, 8, 6], [7, 9, 6]], close: 1, lap: 11, thumb: [.6, .012, 1] }, pinch: { f: [[42, 48, 22], [50, 52, 26], [54, 56, 30], [58, 58, 32]], thumb: [2.95, .009, 1] }, pin: { f: [[42, 48, 22], [66, 78, 40], [80, 92, 50], [84, 94, 54]], thumb: [2.95, .009, 1] }, hold: { f: [[52, 58, 30], [56, 62, 34], [58, 64, 36], [60, 66, 36]], thumb: [2.2, .017, .9] },
  // The two of a handshake: the hand held out, and closed round the other man's. The second was found by trying many: palms and fingers touch and the soft of a hand gives by up to 5 mm. fan: how far each finger is moved aside; turn: the thumb, in degrees. slant: a finger that closes leans towards the thumb, the little finger most; cup: the palm hollows, so that ring and little finger come round the other hand's edge
  offer: { f: [[4, 8, 6], [5, 9, 7], [6, 10, 8], [7, 11, 9]], close: .9, turn: [14, -12, 14, 2, 12] }, clasp: { f: [[5, 41, 38.5], [14.6, 66.6, 42], [5.1, 74.4, 44.7], [17.2, 77.8, 38.1]], close: .9, fan: [-1.1, 1.8, -6.5, -7.6], turn: [50, .8, 20.8, 5.6, -.2], slant: [6, 9.8, 20, 25.3], cup: 10.5 }, fist: { f: [[70, 84, 50], [74, 86, 52], [76, 88, 52], [78, 88, 52]], thumb: [2, .016, 1] } };
let plan;                                                                   // what can be worked out once for all men: lengths, hinges and grips
function planned() {
  if (plan) return plan; const B = store.bones, J = n => B.J[B.id[n]], E = n => B.E[B.id[n]]; plan = { B, hand: [], grip: [{}, {}], leg: [] };
  for (const o of [0, 1]) {
    const s = SIDE[o], k = o ? 1 : -1, w = J('wrist' + s), f = J('finger3-1' + s).clone().sub(w).normalize(), a = J('finger2-1' + s).clone().sub(J('finger5-1' + s)), palm = V().crossVectors(f, a).multiplyScalar(k); palm.addScaledVector(f, -palm.dot(f)).normalize();
    plan.hand[o] = { w, f, palm, hinge: V().crossVectors(f, palm).normalize(), len1: J('upperarm01' + s).distanceTo(J('lowerarm01' + s)), len2: J('lowerarm01' + s).distanceTo(w), a: J('lowerarm01' + s).clone().sub(J('upperarm01' + s)), b: w.clone().sub(J('lowerarm01' + s)) }; const H = plan.hand[o]; H.n = V().crossVectors(H.a, H.b).normalize();
    const hip = J('upperleg01' + s), knee = J('lowerleg01' + s), foot = J('foot' + s); plan.leg[o] = { a: knee.clone().sub(hip), b: foot.clone().sub(knee) };
    for (const [name, G] of Object.entries(GRIPS)) {                        // turns for the finger bones, each on top of its parent's
      const T = {}, pos = {}; const way = n => { const d = E(`finger${n}-3${s}`).clone().sub(J(`finger${n}-1${s}`)); return d.addScaledVector(H.palm, -d.dot(H.palm)).normalize(); }, mid = way(3), thumbward = J('finger2-1' + s).clone().sub(J('finger5-1' + s)), lean = Math.sign(H.hinge.dot(thumbward) * V().crossVectors(H.palm, H.hinge).dot(H.f)); for (const n of [3, 4]) T[`metacarpal${n}${s}`] = spin(H.hinge, (G.cup || 0) * (n - 2) / 2);
      G.f.forEach((c, i) => { const d = way(i + 2), open = Math.atan2(V().crossVectors(d, mid).dot(H.palm), d.dot(mid)) / DEG; c.forEach((deg, j) => { const q = spin(G.slant ? H.hinge.clone().applyQuaternion(spin(H.palm, lean * G.slant[i])) : H.hinge, deg); if (!j) q.premultiply(spin(H.palm, open * (G.close ?? .78) + [-1, 0, .9, 1.7][i] * k * (G.lap || 0) - k * (G.fan?.[i] || 0))); T[`finger${i + 2}-${j + 1}${s}`] = q; }); });
      const chain = (n, count) => { const R = Q(), out = [J(`finger${n}-1${s}`).clone()]; let p = out[0].clone(); for (let j = 1; j <= count; j++) { const b = `finger${n}-${j}${s}`; if (T[b]) R.multiply(T[b]); const to = j < 3 ? J(`finger${n}-${j + 1}${s}`) : E(b); p = p.clone().add(to.clone().sub(J(b)).applyQuaternion(R)); out.push(p.clone()); } return { out, R }; };
      const idx = chain(2, 3).out; if (G.turn) { const [x, y, z, b, c] = G.turn; T['finger1-1' + s] = Q().setFromEuler(new THREE.Euler(x * DEG, -k * y * DEG, -k * z * DEG)); T['finger1-2' + s] = spin(H.hinge, b); T['finger1-3' + s] = spin(H.hinge, c); pos.hold = H.f.clone().multiplyScalar(.09); } else if (G.thumb) {                             // bring the thumb to the finger, a little at each joint
        const [u, off, much] = G.thumb, i = Math.min(2, Math.floor(u)), on = idx[i].clone().lerp(idx[i + 1], u - i), dir = idx[i + 1].clone().sub(idx[i]).normalize(), side = V().crossVectors(H.hinge, dir).normalize(), goal = on.addScaledVector(side, off); if (name === 'flat') goal.copy(idx[0]).lerp(idx[1], .55).addScaledVector(H.palm, .014);
        for (const j of [1, 2, 3]) T[`finger1-${j}${s}`] = Q(); for (let n = 0; n < 40; n++) for (const j of [3, 2, 1]) { const c = chain(1, 3), root = c.out[j - 1], tip = c.out[3], R = Q(); for (let i = 1; i < j; i++) R.multiply(T[`finger1-${i}${s}`]); const a = tip.clone().sub(root).normalize(), b = goal.clone().sub(root).normalize(), q = Q().slerp(Q().setFromUnitVectors(a, b), j === 1 ? .5 : .28), inv = R.clone().invert(); T[`finger1-${j}${s}`].premultiply(inv.multiply(q).multiply(R)); const lim = [46, 42, 48][j - 1] * DEG, t = T[`finger1-${j}${s}`], ang = 2 * Math.acos(cl(Math.abs(t.w), 0, 1)); if (ang > lim) t.slerp(Q(), 1 - lim / ang); }
        for (const j of [1, 2, 3]) T[`finger1-${j}${s}`].slerp(Q(), 1 - much); pos.hold = goal.clone().addScaledVector(side, -off * .5).sub(w); } else { T['finger1-2' + s] = spin(H.hinge, 6); pos.hold = H.f.clone().multiplyScalar(.09); }
      plan.grip[o][name] = { T, ...pos };
    }
  }
  return plan;
}
// How a man lifts his hand from his side to his brow, a quarter, half and three quarters of the way up: where his upper arm points and where his forearm points (out to the side, up, forward). Measured on a man in
// the Motion Capture Database of Carnegie Mellon University, clip 32_05: the elbow goes out and a little back from the first moment, so the hand stays close to him. A forearm that swings up in front looks like an offered hand
const RAISE = [[[.35, -.89, -.3], [-.03, -.57, .82]], [[.6, -.77, -.2], [-.16, -.14, .98]], [[.81, -.57, -.16], [-.35, .16, .92]]];
const OPEN = -.3, ease01 = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
// How far a mouth is open while its owner speaks: a syllable four or five times a second, no two alike, and a breath after every few words
export function syllables(t, i = 0) { const h = k => { const x = Math.sin(k * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); }, u = t * 4.6 + .6 * Math.sin(t * 1.7 + i), n = Math.floor(u), rest = h(Math.floor(t / 1.7) + 500) * 1.2 + .35, v = t % 1.7; return Math.sin(Math.PI * (u - n)) ** 1.5 * (h(n) < .16 ? .1 : .3 + .45 * h(n + 60)) * ease01((1.7 - v - rest * .35) / .12) * ease01(v / .1); }
// Which way the elbow points, k of the way from one pose of the arm to another. d, d0, d1: from the shoulder to the hand, now, at first and at last; p0, p1: where the elbow points at first and at last.
// It turns evenly round the line from shoulder to hand. Mixing the two directions instead lets it whip round where that line passes near them
function swivel(d, d0, p0, d1, p1, k) {
  const at = (p, a) => { const q = p.clone().addScaledVector(a, -p.dot(a)).normalize().applyQuaternion(Q().setFromUnitVectors(a, d)); return q.addScaledVector(d, -q.dot(d)).normalize(); };
  const a = at(p0, d0), b = at(p1, d1); return a.applyAxisAngle(d, Math.atan2(V().crossVectors(a, b).dot(d), a.dot(b)) * k);
}
export class Figure {
  constructor(kit = 'british_officer', { face = 'aldous', lod = 0, tall = 1, shadow = true, extra = [], seed = 0 } = {}) {
    const P = planned(), B = P.B, g = this.group = new THREE.Group(); g.scale.setScalar(tall); this.kit = kit; this.theirs = kit.startsWith('german'); this.plan = P;
this.bones = B.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.copy(B.J[i]); b.updateMatrixWorld(true); return b; });
    // The bones are handed over in the man's own measures. Worked out in the world's, 20 km from its middle, the cloth would jump by a millimetre and tear
    const S = this.skeleton = new THREE.Skeleton(this.bones); S.update = () => {}; S.computeBoneTexture();
    const add = (geo, m) => { const o = new THREE.SkinnedMesh(geo, m); o.boundingSphere = ROOM; o.bindMode = THREE.DetachedBindMode; o.bind(S, new THREE.Matrix4()); o.castShadow = o.receiveShadow = shadow; o.frustumCulled = false; g.add(o); return o; };
    this.coat = add(store[`${kit}_${lod}.bin`], cloth(seed % LOTS.length)); if (this.coat.geometry.attributes.elbow) this.coat.customDepthMaterial = mats.shade ||= sleeve.shade(B); for (const k of extra) add(store[k + '.bin'], cloth()); if (lod < 2 && !kit.endsWith('flyer')) this.face = add(store[`head_${face}_${lod}.bin`], skin(face));
    this.seed = seed; this.feel({ blink: 0, raise: 0 }); this.worn = []; this.move = V(); this.turns = {}; this.W = this.bones.map(Q); this.pos = B.J.map(v => v.clone()); this.rest(); this.apply();
  }
  // Something worn: place it in the group this returns, in the measures of the man at rest. It then moves with the cloth at that point
  wear(at) { const g = this.coat.geometry, P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array; let k = 0, m = 1e9; for (let i = 0; i < P.length / 3; i++) { const d = (P[i * 3] - at.x) ** 2 + (P[i * 3 + 1] - at.y) ** 2 + (P[i * 3 + 2] - at.z) ** 2; if (d < m) { m = d; k = i; } } const o = new THREE.Group(); this.group.add(o); this.worn.push({ o, at: at.clone(), i: [0, 1, 2, 3].map(q => I[k * 4 + q]), w: [0, 1, 2, 3].map(q => W[k * 4 + q] / 255) }); return o; }
  // Standing straight, arms down
  rest() { this.turns = {}; this.move.set(0, 0, 0); this.hands = ['easy', 'easy']; this.open = ['easy', 'easy']; this.close = [1, 1]; return this; }
  id(n) { return this.plan.B.id[n]; }
  // How the arms hang when nobody thinks of them: a little bent at the elbow, the hand just in front of the seam. bent: 0 to 1
  hang(o, bent = 1) { this.solve(); const s = SIDE[o], w = this.pos[this.id('wrist' + s)].clone(); return this.arm(o, w.add(V((o ? 1 : -1) * .004, .012, .03).multiplyScalar(bent)), { pole: V((o ? 1 : -1) * .55, 0, -.85) }); }
  // Turns a bone, and everything beyond it, away from how it is at rest. turn: a quaternion in the man's own axes, or [axis, degrees]
  turn(bone, q) { this.turns[bone] = q instanceof THREE.Quaternion ? q : spin(q[0], q[1]); return this; }
  // Works out where the bones are now
  solve(upto) { const { B } = this.plan; for (let i = 0; i < B.names.length; i++) { const p = B.parent[i], n = B.names[i], w = this.W[i]; if (p < 0) { w.identity(); this.pos[i].copy(B.J[i]).add(this.move); } else { w.copy(this.W[p]); this.pos[i].copy(B.J[i]).sub(B.J[p]).applyQuaternion(this.W[p]).add(this.pos[p]); } if (this.turns[n]) w.copy(this.turns[n]); else if (this.fingers?.[n]) w.multiply(this.fingers[n]); if (n === upto) break; } return this; }
  // How he feels: blink, smile, raise (his brows), frown, speak, from 0 to 1; left and up: where his eyes look, 1 is 20 degrees
  // The faces were made with narrowed eyes: OPEN is how far a lid has to rise above that for a man at his ease. Their brows sat low as well
  feel(q) { const m = this.face?.morphTargetInfluences; if (m) for (const k in q) m[MOVES.indexOf(k)] = k === 'blink' ? OPEN + (1 - OPEN) * q[k] : k === 'up' ? Math.max(-.5, q[k]) : k === 'raise' ? .3 + 1.3 * q[k] : q[k]; return this; }
  // What nobody can help doing: blinking, small steps of the eyes, a brow that lifts, lips that press together. yaw, up: degrees between his nose and what he looks at. busy: how much his eyes wander. talk: 0 to 1, he is saying something
  live(t, { yaw = 0, up = 0, busy = 1, talk = 0, smile = 0, raise = 0, frown = 0, speak = 0, ...mood } = {}) {
    if (!this.face) return this; const r = (k, n) => { const x = Math.sin((this.seed + 1) * 12.9898 + k * 78.233 + n * 37.719) * 43758.5453; return x - Math.floor(x); };
    const every = 2.6 + 2 * r(0, 0), c = Math.floor(t / every), s = t - c * every - (.2 + r(c, 1) * (every - 1.2)), lid = u => u < 0 || u > .27 ? 0 : u < .08 ? u / .08 : u < .12 ? 1 : 1 - (u - .12) / .15, shut = Math.max(lid(s), r(c, 2) < .18 ? lid(s - .34) : 0);
    const step = .7 + .9 * r(0, 3), at = n => [(r(n, 4) - .5) * (r(n, 5) < .15 ? 16 : 5) * busy, (r(n, 6) - .55) * (r(n, 5) < .15 ? 7 : 3) * busy], j = Math.floor(t / step), q = cl((t - j * step) / .045), a = at(j - 1), b = at(j), eye = i => a[i] + (b[i] - a[i]) * q;
    // once every few seconds something passes over his face: brows up, brows together, lips pressed, half a smile. Which of them, and how much, is his own
    const long = 3.4 + 2.6 * r(0, 7), n = Math.floor(t / long + r(0, 8)), u = (t / long + r(0, 8) - n) * long - r(n, 9) * (long - 2.2), over = ease01(u / .35) * (1 - ease01((u - .7 - r(n, 10)) / .6)) * (.35 + .65 * r(n, 11)) * Math.min(1, busy * 1.5), what = Math.floor((r(n, 12) * .6 + r(0, 13) * .4) * 4);
    const word = talk > 0 ? talk * syllables(t, this.seed) : 0, stress = talk > 0 ? talk * Math.max(0, Math.sin(t * 1.9 + this.seed) * Math.sin(t * .83 + 2)) : 0;
    return this.feel({ blink: shut, left: cl((yaw + eye(0)) / 20, -1.3, 1.3), up: cl((up + eye(1)) / 20, -1, .8), smile: smile + (what === 3 ? .3 : .05) * over * (1 - smile), raise: raise + (what === 0 ? .7 : 0) * over + .6 * stress, frown: frown + (what === 1 ? .4 : 0) * over, speak: speak + word - (what === 2 ? .22 : 0) * over * (talk > 0 ? 0 : 1), ...mood });
  }
  // Breathing in lifts the shoulders a little; k from -1 to 1. Before the arms are placed
  breathe(k) { this.solve('clavicle.R'); const b = this.W[this.id('spine01')]; for (const o of [0, 1]) this.turn('clavicle' + SIDE[o], b.clone().multiply(spin(Z, (o ? 1 : -1) * (.35 + .75 * k)))); return this; }
  // Leans the trunk: degrees forward and to his left, spread over the back
  lean(fwd, side = 0, twist = 0) { ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'].forEach((n, i) => { const k = (i + 1) / 5; this.turn(n, Q().setFromEuler(new THREE.Euler(fwd * DEG * k, twist * DEG * k, -side * DEG * k, 'YXZ'))); }); this.back = [fwd, side, twist]; return this; }
  // Turns the head: degrees to his left, and up
  look(yaw, up = 0, tilt = 0) { this.solve('spine01'); const b = this.W[this.id('spine01')]; ['neck01', 'neck02', 'neck03', 'head'].forEach((n, i) => { const k = [.2, .4, .6, 1][i]; this.turn(n, b.clone().multiply(Q().setFromEuler(new THREE.Euler(-up * DEG * k, yaw * DEG * k, -tilt * DEG * k, 'YXZ')))); }); return this; }
  // Brings a hand to a place. o: 0 right, 1 left. to: where the wrist goes, or where what it holds goes if hold is set. pole: which way the elbow points. fingers, palm: which way they face. k: how far along the movement is, 0 to 1. fold: the joints lead, not the hand: upper arm and forearm go the way of RAISE, and the hand stays in line with the forearm until it is nearly there. That is how a man lifts his hand to his head. by: degrees his shoulder comes forward. soft: the last part of the arm's length, .1 is a tenth, is given out more and more slowly: an arm that is pulled straight would snap when it bends again
  arm(o, to, { pole = V(o ? .6 : -.6, -1, -.35), fingers, palm, grip = 'easy', hold = false, k = 1, lift = 0, by = 0, fold = false, soft = 0 } = {}) {
    if (k <= 0) return this; const H = this.plan.hand[o], s = SIDE[o], side = o ? 1 : -1, id = n => this.id(n + s); if (lift || by) { this.solve('clavicle' + s); const b = this.W[this.id('spine01')]; this.turn('clavicle' + s, b.clone().multiply(spin(Z, side * lift * k)).multiply(spin(Y, -side * by * k))); } this.solve();
    // It sets out from where the arm is now, elbow and all, or it would jump as it begins
    const was = this.pos[id('upperarm01')].clone(), hang = this.W[id('wrist')].clone(), from = this.pos[id('wrist')].clone().sub(was), el = this.pos[id('lowerarm01')].clone().sub(was), a0 = el.clone(), b0 = from.clone().sub(el); el.addScaledVector(from, -el.dot(from) / from.lengthSq()).normalize(); delete this.turns['shoulder01' + s]; this.solve();
    const S = this.pos[id('upperarm01')], base = this.W[id('shoulder01')].clone(); from.add(S);
    const R = fingers ? bend(H.f, H.palm, fingers, palm) : null, G = this.plan.grip[o][grip], goal = to.clone(); if (hold && R) goal.sub(G.hold.clone().applyQuaternion(R));
    const d0 = from.clone().sub(S).normalize(), d1 = goal.clone().sub(S).normalize(), W = fold ? goal.clone() : from.lerp(goal, k); if (!fold) W.addScaledVector(pole.clone().normalize(), .05 * Math.sin(Math.PI * k)); const d = V().subVectors(W, S), L = d.length(), max = (H.len1 + H.len2) * .998, near = max * (1 - soft * k), D = L > near && soft ? near + (max - near) * (1 - Math.exp((near - L) / (max - near))) : Math.min(L, max); d.normalize(); W.copy(S).addScaledVector(d, D);
    const c = cl((H.len1 ** 2 + D * D - H.len2 ** 2) / (2 * H.len1 * D), -1, 1), out = swivel(d, d0, el, d1, pole, fold ? 1 : ease01(k)), E = S.clone().addScaledVector(d, c * H.len1).addScaledVector(out, Math.sqrt(1 - c * c) * H.len1), a = E.clone().sub(S), b = W.clone().sub(E), n = V().crossVectors(a, b).normalize();
    if (fold && k < 1) { const c = this.W[this.id('spine01')], way = (q, end) => { const l = [q[0], ...RAISE.map(e => V(side * e[end][0], e[end][1], e[end][2]).normalize().applyQuaternion(c)), q[1]].map(v => v.clone().normalize()), i = Math.min(3, Math.floor(k * 4)), t = k * 4 - i, u = 1 - t, [a, b, d] = [1, 2, 3].map(j => l[j - 1].clone().addScaledVector(l[j], -2).add(l[j + 1])), sum = (x, y, z) => a.clone().multiplyScalar(x).addScaledVector(b, y).addScaledVector(d, z).multiplyScalar(6 / 56), M = [V(), sum(15, -4, 1), sum(-4, 16, -4), sum(1, -4, 15), V()];   // a cubic spline: speed and acceleration run on through the keys
      return l[i].clone().multiplyScalar(u).addScaledVector(l[i + 1], t).addScaledVector(M[i], (u * u * u - u) / 6).addScaledVector(M[i + 1], (t * t * t - t) / 6).normalize(); };
      a.copy(way([a0, a], 0)).multiplyScalar(H.len1); b.copy(way([b0, b], 1)).multiplyScalar(H.len2); n.crossVectors(a, b).normalize(); }
    const U = bend(H.a, H.n, a, n), F = bend(H.b, H.n, b, n), swing = Q().setFromUnitVectors(H.a.clone().applyQuaternion(base).normalize(), a.clone().normalize()).multiply(base); this.turn('shoulder01' + s, base.clone().slerp(swing, .12)); this.turn('upperarm01' + s, swing.clone().slerp(U, .45)); this.turn('upperarm02' + s, U); this.turn('lowerarm01' + s, F);
    const hand = R ? F.clone().slerp(R, 1).normalize() : F, h = R && fold ? F.clone().slerp(hand, ease01((k - .5) / .5)) : R && k < 1 ? Q().copy(hang).premultiply(Q()).slerp(hand, cl(k * 1.15)) : hand, rel = F.clone().invert().multiply(h), ax = H.b.clone().normalize(), tw = Q().set(ax.x, ax.y, ax.z, 0), dot = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; tw.set(ax.x * dot, ax.y * dot, ax.z * dot, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
    this.turn('lowerarm01' + s, F.clone().multiply(Q().slerp(tw, .22))); this.turn('lowerarm02' + s, F.clone().multiply(Q().slerp(tw, .68))); this.turn('wrist' + s, h); this.hands[o] = grip; this.close[o] = fold ? ease01(k / .05) : cl(k * 1.5); return this;
  }
  // Puts a foot (its ankle) somewhere; knee: which way the knee points; toe: degrees it turns out; heel: degrees it lifts
  leg(o, to, { knee = V(0, 0, 1), toe = 0, heel = 0 } = {}) {
    const H = this.plan.leg[o], s = SIDE[o], id = n => this.id(n + s); this.solve(); const S = this.pos[id('upperleg01')], l1 = H.a.length(), l2 = H.b.length(), d = to.clone().sub(S), D = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); const c = cl((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), out = knee.clone().addScaledVector(d, -knee.dot(d)).normalize(), a = d.clone().multiplyScalar(c * l1).addScaledVector(out, Math.sqrt(1 - c * c) * l1), b = d.clone().multiplyScalar(D).sub(a);
    const U = bend(H.a, Z, a, out.clone().addScaledVector(d, .001)), F = bend(H.b, Z, b, out), base = this.W[id('pelvis')]; this.turn('upperleg01' + s, base.clone().slerp(U, .8)); this.turn('upperleg01' + s, U); this.turn('upperleg02' + s, U); this.turn('lowerleg01' + s, F); this.turn('lowerleg02' + s, F); this.turn('foot' + s, spin(Y, (o ? 1 : -1) * toe).multiply(spin(X, heel))); return this;
  }
  // A place on the man (measured at rest, near this bone) as it is now, in his own axes
  now(v, bone = 'spine01') { this.solve(); const i = this.id(bone); return v.clone().sub(this.plan.B.J[i]).applyQuaternion(this.W[i]).add(this.pos[i]); }
  // The armpit lies halfway between what the chest and what the arm would make of it, and the higher the arm, the nearer to the shoulder
  hollow() { for (const s of SIDE) { const at = n => this.id(n + s), i = at('pit'), a = at('upperarm01'), up = at('upperarm02'), c = this.id('spine01'), J = this.plan.B.J, there = b => J[i].clone().sub(J[b]).applyQuaternion(this.W[b]).add(this.pos[b]), H = this.plan.hand[s === '.L' ? 1 : 0].a, high = H.clone().applyQuaternion(this.W[up]).angleTo(H.clone().applyQuaternion(this.W[c])) / DEG; this.pos[i].copy(there(c)).lerp(there(a), .5).lerp(this.pos[a], .3 * ease01((high - 15) / 75)); this.W[i].slerpQuaternions(this.W[c], this.W[a], .5); } }
  // A bent elbow is not round: the tip of the bone stands out at the back of it, and the sleeve lies over that
  point() { for (const o of [0, 1]) { const s = SIDE[o], H = this.plan.hand[o], i = this.id(HALF + s), a = H.a.clone().normalize().applyQuaternion(this.W[this.id('upperarm02' + s)]), b = H.b.clone().normalize().applyQuaternion(this.W[this.id('lowerarm01' + s)]); this.pos[i].addScaledVector(a.sub(b), .009); } }
  // Hands the pose to the bones that are drawn
  apply() {
    const { B, grip } = this.plan; for (const o of [0, 1]) { const T = grip[o][this.hands[o]].T, E = grip[o][this.open[o]].T; for (const n in { ...E, ...T }) (this.fingers ||= {})[n] = (E[n] || Q()).clone().slerp(T[n] || Q(), this.close[o]); }
    this.solve(); for (const s of SIDE) this.W[this.id(HALF + s)].slerpQuaternions(this.W[this.id('upperarm02' + s)], this.W[this.id('lowerarm01' + s)], .5); this.point(); this.hollow(); const M = this.skeleton.boneMatrices, m = new THREE.Matrix4(), one = V(1, 1, 1), v = V(); for (let i = 0; i < B.names.length; i++) { const w = this.W[i]; v.copy(B.J[i]).applyQuaternion(w).negate().add(this.pos[i]); m.compose(v, w, one).toArray(M, i * 16); } this.skeleton.boneTexture.needsUpdate = true;
    for (const r of this.worn) { const q = Q().set(0, 0, 0, 0), a = V(), first = this.W[r.i[0]]; r.i.forEach((i, k) => { const w = this.W[i], h = r.w[k] * (w.dot(first) < 0 ? -1 : 1); if (!r.w[k]) return; q.set(q.x + w.x * h, q.y + w.y * h, q.z + w.z * h, q.w + w.w * h); a.addScaledVector(v.copy(r.at).sub(B.J[i]).applyQuaternion(w).add(this.pos[i]), r.w[k]); }); q.normalize(); r.o.quaternion.copy(q); r.o.position.copy(a).sub(v.copy(r.at).applyQuaternion(q)); } return this;
  }
  // Shakes hands with a man .74 m in front of him who does the same. m: the place halfway between them in the world, 1.06 m above the ground; s: seconds since the first of them moved; end: when they let go; first: he is the one who holds out his hand.
  // The hands come together open and a little apart, meet, and only then close. The times were tried against each other too: never more of one hand in the other than while they hold. Returns how far his arm is out, 0 to 1
  handshake(m, s, end = 3.6, first = false) {
    const go = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, k = go(first ? s / 1.05 : (s - .22) / .9) * (1 - go((s - end - .42) / .95)), met = go((s - 1.043) / .775) * (1 - go((s - end) / .3)), shut = go((s - 1.3) / .54) * (1 - go((s - end) / .19)), side = go((s - .912) / .56) * (1 - go((s - end - .422) / .216)); if (k <= 0) return 0;
    const u = s - 1.75, up = u > 0 ? .021 * Math.sin(u * 11) * go(u / .2) * (1 - go((u - .7) / 1.1)) : 0, turn = v => v.applyAxisAngle(Y, 20 * DEG), at = turn(V(-.0051 - .012 * (1 - side), 0, -.0846 - .06 * (1 - met))), d = 28.9 * DEG, w = -15 * DEG, r = 2.3 * DEG;
    const c = this.group.worldToLocal(m.clone()).add(at); c.y += .0239 + up; this.arm(0, c, { fingers: turn(V(Math.sin(w), -Math.sin(d), Math.cos(d) * Math.cos(w)).normalize()), palm: turn(V(Math.cos(r), Math.sin(r), -Math.sin(w))), pole: V(-.45, -1, -.5), grip: shut > 0 ? 'clasp' : 'offer', k }); if (shut > 0) { this.open[0] = 'offer'; this.close[0] = shut; } return k;
  }
  // The military salute. The British one: palm to the front, the finger at the cap. The German: palm down
  // fore: the elbow a little to the front, for a man who is seen from behind: straight out to the side it looks like a sleeve with no hand
  salute(k, fore = false) {
    if (k <= 0) return this; const head = this.id('head'); this.solve(); const g = this.theirs, tip = V(...(g ? [-.1, 1.658, .108] : [-.1, 1.668, .104])).sub(this.plan.B.J[head]).applyQuaternion(this.W[head]).add(this.pos[head]), f = g ? V(.85, .42, -.02).normalize() : V(.84, .47, -.06).normalize(), palm = g ? V(.35, -.72, .42) : V(.08, -.3, 1), R = f.clone().multiplyScalar(.186);
    return this.arm(0, tip.sub(R), { fingers: f, palm, pole: fore ? V(-.95, -.45, .3) : g ? V(-1, -.5, -.1) : V(-1, -.4, -.2), grip: 'flat', lift: 2, k, fold: true });
  }
}

// For men seen close by with an arm raised: works out beforehand what drape.js needs. Alongside load, and done before they are drawn
// Reckoned by a worker, so that no picture waits for it; where none is allowed, here and in pieces
let tailor = null, orders = {};
const reckon = g => new Promise(done => {
  const here = () => ease(cutting(sewn(g)), 25).then(done); if (!globalThis.Worker || tailor === false) return here();
  try {
    if (!tailor) { tailor = new Worker(new URL('./drape-worker.js', import.meta.url), { type: 'module' }); tailor.onmessage = ({ data: d }) => { orders[d.id]?.done(d.pulls); delete orders[d.id]; }; tailor.onerror = () => { tailor.terminate(); tailor = false; const left = Object.values(orders); orders = {}; for (const o of left) o.here(); }; }
    const id = g.uuid; orders[id] = { done, here }; tailor.postMessage({ id, cloth: sewn(g) });
  } catch { tailor = false; here(); }
});
const sewn = g => ({ P: g.attributes.position.array, N: g.attributes.normal.array, I: g.index.array, B: g.attributes.skinIndex.array, W: g.attributes.skinWeight.array });
export const closeup = (...kits) => Promise.all(kits.map(k => going['pulls_' + k] ||= read(k + '_0.bin').then(async g => { const [a, b] = await reckon(g); g.setAttribute('pull1', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('pull2', new THREE.BufferAttribute(b, 4, true)); })));

// ---------- where things sit on a coat ----------
// The front of the coat as a map of depths, and its top as a map of heights, 1.5 mm to a cell
const S = .0015, maps = {};
const relief = (kit, how) => maps[kit + how] || whole(mapping(kit, how));
// In pieces (pieces.js), for whoever wants it ready ahead of time
export function* mapping(kit, how) {
    if (maps[kit + how]) return maps[kit + how];
  const g = store[`${kit}_0.bin`], P = g.attributes.position.array, I = g.index.array, W = g.attributes.skinIndex.array, B = store.bones, bad = new Set(B.names.flatMap((n, i) => /^(head|neck|lowerarm|wrist|finger|meta|lowerleg|foot)/.test(n) ? [i] : [])), [u0, v0, nu, nv] = how === 'front' ? [-.24, .75, 320, 520] : [-.24, -.16, 320, 220], D = new Float32Array(nu * nv).fill(-9), a = 0, b = how === 'front' ? 1 : 2, c = 3 - b;
    for (let t = 0; t < I.length; t += 3) { if (t % 6144 === 6141) yield; const [i, j, k] = [I[t], I[t + 1], I[t + 2]]; if (bad.has(W[i * 4]) || bad.has(W[j * 4])) continue; const q = [i, j, k].map(n => [(P[n * 3 + a] - u0) / S, (P[n * 3 + b] - v0) / S, P[n * 3 + c]]), den = (q[1][1] - q[2][1]) * (q[0][0] - q[2][0]) + (q[2][0] - q[1][0]) * (q[0][1] - q[2][1]); if (Math.abs(den) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(q[0][1], q[1][1], q[2][1]))); y <= Math.min(nv - 1, Math.max(q[0][1], q[1][1], q[2][1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(q[0][0], q[1][0], q[2][0]))); x <= Math.min(nu - 1, Math.max(q[0][0], q[1][0], q[2][0])); x++) { const l = ((q[1][1] - q[2][1]) * (x - q[2][0]) + (q[2][0] - q[1][0]) * (y - q[2][1])) / den, m = ((q[2][1] - q[0][1]) * (x - q[2][0]) + (q[0][0] - q[2][0]) * (y - q[2][1])) / den, n = 1 - l - m; if (l < -1e-4 || m < -1e-4 || n < -1e-4) continue; const z = l * q[0][2] + m * q[1][2] + n * q[2][2]; if (z > D[y * nu + x]) D[y * nu + x] = z; } }
    return maps[kit + how] ||= (u, v) => { const x = cl((u - u0) / S, 0, nu - 1.001), y = cl((v - v0) / S, 0, nv - 1.001), i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, d = (p, q) => D[q * nu + p]; return (d(i, j) * (1 - f) + d(i + 1, j) * f) * (1 - h) + (d(i, j + 1) * (1 - f) + d(i + 1, j + 1) * f) * h; };
}
// The point on the front of a coat at x, y, and which way the cloth faces there; wide: over how many metres that is judged
export function front(kit, x, y, lift = 0, wide = .008) { const f = relief(kit, 'front'), n = V(-(f(x + wide, y) - f(x - wide, y)) / (2 * wide), -(f(x, y + wide) - f(x, y - wide)) / (2 * wide), 1).normalize(); return { at: V(x, y, f(x, y)).addScaledVector(n, lift), n }; }
// The highest cloth between two heights: what a rigid thing hung there would lie on
export function top(kit, x, z, lift = 0, wide = .008) { const f = relief(kit, 'top'), n = V(-(f(x + wide, z) - f(x - wide, z)) / (2 * wide), 1, -(f(x, z + wide) - f(x, z - wide)) / (2 * wide)).normalize(); return { at: V(x, f(x, z), z).addScaledVector(n, lift), n }; }

// A man frozen in his pose as one plain mesh, for drawing many at once: new THREE.InstancedMesh(frozen(fig), cloth(), 40)
export function frozen(fig) {
  const g = fig.coat.geometry, at = g.attributes.position, no = g.attributes.normal, n = at.count, out = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), W = g.attributes.skinWeight, I = g.attributes.skinIndex, M = fig.skeleton.boneMatrices;
  // Plain numbers all the way: with a vector for every corner this was the longest single wait before a flight
  const A = at.array, B = no.array, ka = at.normalized ? THREE.MathUtils.denormalize(1, A) : 1, kb = no.normalized ? THREE.MathUtils.denormalize(1, B) : 1, w4 = W.array, i4 = I.array, kw = W.normalized ? THREE.MathUtils.denormalize(1, w4) : 1;
  for (let i = 0, c = 0; i < n; i++, c += 3) {
    const x = A[c] * ka, y = A[c + 1] * ka, z = A[c + 2] * ka, u = B[c] * kb, v = B[c + 1] * kb, t = B[c + 2] * kb; let a = 0, b = 0, d = 0, e = 0, f = 0, h = 0;
    for (let k = i * 4; k < i * 4 + 4; k++) {
      const w = w4[k] * kw; if (!w) continue; const o = i4[k] * 16, nx = M[o] * u + M[o + 4] * v + M[o + 8] * t, ny = M[o + 1] * u + M[o + 5] * v + M[o + 9] * t, nz = M[o + 2] * u + M[o + 6] * v + M[o + 10] * t, l = w / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      a += w * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); b += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); d += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); e += nx * l; f += ny * l; h += nz * l;
    }
    const l = Math.sqrt(e * e + f * f + h * h) || 1; P[c] = a; P[c + 1] = b; P[c + 2] = d; N[c] = e / l; N[c + 1] = f / l; N[c + 2] = h / l;
  }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', g.attributes.color); out.setAttribute('look', g.attributes.look); out.setIndex(g.index); return out;
}

// The man in a cockpit, his head's middle at the origin, facing -z like the aircraft. gunner: he stands to a gun. Two meshes, for near and far; null until load(FLYERS, [], [1, 2]) is done
const seated = {};
export function flyer(theirs, gunner = false) {
  const kit = theirs ? 'german_flyer' : 'british_flyer', key = kit + gunner; if (!store[`${kit}_1.bin`] || !store[`${kit}_2.bin`] || !store.bones) return null;
  seated[key] ||= [1, 2].map(lod => {
    const f = new Figure(kit, { lod }); f.lean(gunner ? 8 : -3).look(0, gunner ? 2 : 3); for (const o of [0, 1]) { const s = o ? 1 : -1; gunner ? f.arm(o, V(s * .1, 1.44, .46), { fingers: V(-s * .2, .05, 1), palm: V(-s, -.3, 0), pole: V(s * .8, -1, -.2), grip: 'fist' }) : f.arm(o, V(o ? .17 : .03, o ? 1.12 : 1.08, .36), { fingers: V(-s * .1, -.1, 1), palm: V(-s, -.2, 0), pole: V(s * .12, -1, -.4), grip: 'fist' }); }
    f.apply(); const g = frozen(f), P = g.attributes.position.array, I = g.index.array, keep = [], low = gunner ? .98 : 1.1; for (let i = 0; i < I.length; i += 3) if (Math.max(P[I[i] * 3 + 1], P[I[i + 1] * 3 + 1], P[I[i + 2] * 3 + 1]) > low) keep.push(I[i], I[i + 1], I[i + 2]); g.setIndex(keep); const h = f.now(V(0, 1.655, .045), 'head'); g.translate(-h.x, -h.y, -h.z); g.rotateY(Math.PI);
    // the model was measured with a sky much too closed in by helmet and goggles: a face 36 % open, where the same skin on a bare head has 87 %. Opened up here, and the skin made as fair as theirs
    { const L = g.attributes.look = g.attributes.look.clone(), C = g.attributes.color = g.attributes.color.clone(); for (let i = 0; i < L.count; i++) { const made = L.getZ(i), flesh = made > .1 && made < .3; L.setW(i, Math.min(1, flesh ? .62 + L.getW(i) * .7 : .3 + L.getW(i) * .85)); if (flesh) C.setXYZ(i, Math.min(1, C.getX(i) * 1.25), Math.min(1, C.getY(i) * 1.6), Math.min(1, C.getZ(i) * 1.7)); } }
    // the rim of the cockpit is 27 cm below his eyes: what is lower is drawn in, or the shoulders would come through the side of a narrow aircraft, and left out where nobody can see it
    for (let i = 0; i < P.length; i += 3) { const k = cl((-.225 - P[i + 1]) / .04, 0, 1), sq = (v, m) => v + (m * Math.tanh(v / m) - v) * k; P[i] = sq(P[i], .16); P[i + 2] = sq(P[i + 2], .2); }
    g.setIndex(keep.filter((_, i) => { const t = i - i % 3; return Math.max(P[keep[t] * 3 + 1], P[keep[t + 1] * 3 + 1], P[keep[t + 2] * 3 + 1]) > -.31; })); g.computeBoundingSphere(); f.skeleton.dispose(); return g;
  });
  return seated[key].map((g, i) => { const m = new THREE.Mesh(g, cloth()); m.castShadow = m.receiveShadow = true; m.visible = !i; return m; });
}
