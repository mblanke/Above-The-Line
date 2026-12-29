// What stands up out of the ground: tussocks in the pastures, rough grass and dead stalks along the field edges and
// roads, reeds along the water. Only near you, a few hundred metres round, because from higher up nobody could see it.
// Also says where the hedges and pollard willows go; trees.js draws those. Which plant stands where is invented.
import * as THREE from 'three';
import { block, wobble, F } from './crops.js';
import { RIVERS, belt, waste, torn, hash, noise, dryland, seaward, mouth, ponded } from './country.js';
import { weathered } from './wet.js';

const CELL = 40;            // metres; one cell is planted at a time
const MOST = 300;           // plants in one cell at most
const TUSSOCK = 0, STALKS = 1, REEDS = 2, NETTLES = 3;
const key = (i, j) => (i + 4096) * 8192 + (j + 4096);
const cellOf = (n, e) => key(Math.floor(n / CELL), Math.floor(e / CELL));

// Points every `step` metres along a line, moved sideways by `off`: [n, e, how far along, how many]
function* along([a, b], [c, d], step, off = 0) {
  const L = Math.hypot(c - a, d - b);
  for (let s = step / 2, i = 0; s < L; s += step, i++) yield [a + (c - a) * s / L + (d - b) / L * off, b + (d - b) * s / L - (c - a) / L * off, i];
}
// The edges of the strips in one block of fields, as they are drawn on the ground
export function edges(i, j) {
  const { A, B, C, D, turn, strips } = block(i, j), [a, b, c, d] = turn ? [A, B, C, D] : [B, C, D, A], mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  return [...strips.map(s => ({ p: mix(a, b, s.to), q: mix(d, c, s.to), leaf: s.leaf })), { p: a, q: b, leaf: strips[0].leaf }];
}

// Hedges round the small pastures at the edge of a village. Returns [n, e, height, 0..1, kind] for trees.js
// Work in pieces (pieces.js)
export function* hedges(towns, reach, low, r) {
  const out = [];
  for (const t of towns) {
    const R = reach(t), [n, e] = t.at, far = R + 130 + 90 * t.size;
    for (let j = Math.floor((n - far) / F) - 1; j <= (n + far) / F + 1; j++) for (let i = Math.floor((e - far) / F) - 1; i <= (e + far) / F + 1; i++) for (const [k, { p, q }] of edges(i, j).entries()) {
      if (hash(i * 31 + k, j * 17 + 3) > .55) continue; yield;
      for (const [a, b, s] of along(p, q, low ? 6 : 3)) {
        const D = Math.hypot(a - n, b - e) + (noise(a / 160, b / 160) - .5) * 240; if (D < R * .8 || D > far || belt(a, b) < 1300 * torn(a) || waste(a, b) > .3 || !dryland(a, b, 100) || noise(s / 6 + k * 7, i + j * 3) < .24) continue;
        const [x, y] = wobble(a, b), v = r(); out.push(v < .025 ? [a - x, b - y, 7 + r() * 5, r()] : [a - x, b - y, 1.5 + r() * 1.3, r(), 5]);
      }
    }
  }
  return out;
}
// Pollard willows along the rivers, with scrub between them
export function willows(low, r) {
  const out = []; for (const v of RIVERS) { const W = Math.max(v.w, 9) / 2; for (let i = 1; i < v.bank.length; i++) for (const side of [-1, 1]) for (const [a, b] of along(v.bank[i - 1], v.bank[i], low ? 40 : 11, side * (W + 4.5))) { if (noise(a / 170 + side * 9, b / 170) < .42) continue; const u = r(), x = (r() - .5) * 5, y = (r() - .5) * 5; if (seaward(a, b) > -170 || mouth(a + x, b + y, 1) || ponded(a + x, b + y)) continue; if (u < .5) out.push([a + x, b + y, 5 + r() * 2.5, r(), 4]); else if (u < .72) out.push([a + x, b + y, 1.4 + r() * 1.8, r(), 5]); } }
  return out;
}

function atlas() {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.lineCap = 'round';
  const blade = (x, h, lean, w, col) => { g.strokeStyle = col; const n = 7, at = t => [x + lean * t * t, S - h * t * (1 - .18 * t * Math.abs(lean) / 90)]; for (let i = 0; i < n; i++) { g.lineWidth = w * (1 - i / n * .82); g.beginPath(); g.moveTo(...at(i / n)); g.lineTo(...at((i + 1) / n)); g.stroke(); } return at(1); };
  const col = (lo, hi, warm = 0) => { const v = lo + r() * (hi - lo) | 0; return `rgb(${Math.min(255, v + warm * .5) | 0},${v},${v - 8 - warm * .4 | 0})`; };
  const cut = (k, f) => { g.save(); g.beginPath(); g.rect(k * S + 2, 0, S - 4, S); g.clip(); f(k * S + S / 2); g.restore(); };
  cut(TUSSOCK, x => { for (let i = 0; i < 190; i++) { const q = i / 190, o = (r() - .5) * 170; blade(x + o, (60 + r() * 150) * (1 - Math.abs(o) / 130) * (.65 + q * .35), o * .35 + (r() - .5) * 70, 4.5 + r() * 3, col(95 + q * 70, 170 + q * 80, r() < .25 ? 26 : 0)); } });
  cut(STALKS, x => { for (let i = 0; i < 100; i++) { const o = (r() - .5) * 190; blade(x + o, 40 + r() * 90, (r() - .5) * 70, 4 + r() * 3, col(110, 220, r() < .4 ? 26 : 0)); } for (let i = 0; i < 26; i++) { const [a, b] = blade(x + (r() - .5) * 150, 110 + r() * 130, (r() - .5) * 60, 3.4, col(150, 215, 34)); g.fillStyle = col(130, 200, 36); for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(a + (r() - .5) * 13, b + k * 5, 4.5, 3, r() * 3, 0, 7); g.fill(); } } });
  cut(REEDS, x => { for (let i = 0; i < 95; i++) { const q = i / 95, [a, b] = blade(x + (r() - .5) * 215, 120 + r() * 125, (r() - .5) * 46, 3.6 + r() * 2.4, col(120 + q * 40, 190 + q * 60, 30)); if (r() < .4) { g.fillStyle = col(120, 170, 30); g.beginPath(); g.ellipse(a, b + 9, 4, 13, .2, 0, 7); g.fill(); } } });
  cut(NETTLES, x => { for (let i = 0; i < 330; i++) { const o = (r() - .5) * 200, h = r() * 150 * Math.sqrt(1 - (o / 112) ** 2), q = i / 330; g.fillStyle = col(75 + q * 90, 150 + q * 100, r() < .15 ? 30 : 0); g.beginPath(); g.ellipse(x + o, S - h - 6, 11 + r() * 7, 5 + r() * 3, r() * 3, 0, 7); g.fill(); } });
  const d = g.getImageData(0, 0, S * 4, S), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 3) { p[i] = 172; p[i + 1] = 170; p[i + 2] = 158; p[i + 3] = 3; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Verge {
  // height: ground height. taken(n, e): is there a road, water, trench or house there?
  constructor(scene, height, taken, reach = 220) {
    this.height = height; this.taken = taken; this.reach = reach; this.blocks = new Map(); this.rivers = null; this.slots = new Map(); this.made = -1; this.stale = [];
    const room = Math.ceil(Math.PI * (reach / CELL + 1.2) ** 2) + 4; this.free = Array.from({ length: room }, (_, i) => room - 1 - i);
    // Four fans leaning outwards from the middle: a round clump from above as well as from the side
    const P = [], U = [], N = []; for (let k = 0; k < 4; k++) { const t = k * 1.571 + (k & 1) * .3, x = Math.cos(t), z = Math.sin(t), lean = k & 1 ? .16 : .46, high = k & 1 ? 1 : .74; for (const [a, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { const o = .05 + y * lean; P.push(a * x * .42 - z * o, y * high, a * z * .42 + x * o); U.push(a * .5 + .5, y); N.push(-z * .45 * y, 1, x * .45 * y); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    this.kind = new THREE.InstancedBufferAttribute(new Float32Array(room * MOST), 1); G.setAttribute('kind', this.kind);
    const m = weathered(new THREE.MeshStandardMaterial({ map: atlas(), alphaTest: .3, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor /* as in trees.js: the picture's alpha means smoke */ })), before = m.onBeforeCompile;
    m.onBeforeCompile = function (s, r) {
      before.call(this, s, r); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float kind; uniform float snowy;\nvoid main() {').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x = (vMapUv.x * .98 + .01 + floor(kind)) * .25;')
        // each plant has its own distance at which it sinks away, so no edge shows
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 foot = instanceMatrix[3].xyz; float own = ${reach.toFixed(1)} * (.3 + .7 * fract(kind)); transformed *= 1. - smoothstep(own * .75, own, distance(foot, cameraPosition)); transformed.y *= mix(1., smoothstep(.3, .6, length(instanceMatrix[1].xyz)), snowy); /* short grass lies under the snow */ }`);
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec2 t = vMapUv * vec2(textureSize(map, 0)); diffuseColor.a = min(1., diffuseColor.a * (1. + .35 * max(0., .5 * log2(max(dot(dFdx(t), dFdx(t)), dot(dFdy(t), dFdy(t))))))); diffuseColor.rgb *= .95 + .75 * smoothstep(0., .5, vMapUv.y); }').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    }; m.customProgramCacheKey = () => 'verge' + reach;
    const I = this.mesh = new THREE.InstancedMesh(G, m, room * MOST); I.instanceMatrix.array.fill(0); I.setColorAt(0, new THREE.Color()); I.frustumCulled = false; I.receiveShadow = true; I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); I.name = 'verge'; scene.add(I);
  }
  forget() { this.stale = [...this.slots.keys()]; }           // after the roads round you have been painted again
  // Everything that grows in one block of fields, put into cells: [n, e, kind, height, width, r, g, b, on a bank?]. Stops for breath every few plants
  *sow(i, j, cells) {
    let s = (Math.floor(hash(i, j) * 1e9) | 1), k = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647, add = q => { const c = cellOf(q[0], q[1]); (cells.get(c) || cells.set(c, []).get(c)).push(q); }, put = (n, e, kind, h, w, c, f) => { if (seaward(n, e) > -130 || ponded(n, e)) return; const [x, y] = wobble(n, e); add([n - x, e - y, kind, h, w, c[0] * f, c[1] * f, c[2] * f]); };
    const { A, B, C, D, turn, strips } = block(i, j), [a, b, c, d] = turn ? [A, B, C, D] : [B, C, D, A], straw = [142, 132, 100], green = [92, 102, 60];
    for (const [p, q, W] of this.water(i, j)) for (const side of [-1, 1]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; for (const [n, e, m] of along(p, q, .55, side * W)) { if (seaward(n, e) > -170 || ponded(n, e)) continue;          // no reeds on the beach, out in the sea or in the middle of a moat
    
      if (!(++k & 31)) yield; if (Math.floor(n / F) !== j || Math.floor(e / F) !== i) continue; const thick = noise(n / 37 + side * 5, e / 37); if (thick < .3) continue;
      const u = hash(n * 7.1, e * 3.3), w = hash(e * 5.7, n * 1.9), o = side * (w * w * 3.4 * thick - .5), f = .85 + hash(m, i) * .3; add([n + (q[1] - p[1]) / L * o, e - (q[0] - p[0]) / L * o, u < .72 ? REEDS : u < .9 ? TUSSOCK : NETTLES, u < .72 ? .9 + w * .9 * thick : .5, 1 + w * .7, ...(u < .72 ? [158, 146, 112] : [98, 106, 66]).map(v => v * f), 1]);
    } }
    for (const { p, q, leaf } of edges(i, j)) for (const [n, e, m] of along(p, q, .8)) { if (!(++k & 31)) yield; if (noise(m / 14, p[0]) < .3) continue; const z = r(), o = (r() - .5) * 1.3; put(n + o, e + (r() - .5) * 1.3, z < .5 ? TUSSOCK : z < .85 ? STALKS : NETTLES, .3 + r() * .55, .7 + r() * .6, z < .5 ? leaf : z < .85 ? straw : green, .95 + r() * .45); }
    for (const S of strips) { if (S.layer) continue; const W = Math.hypot(b[0] - a[0], b[1] - a[1]) * (S.to - S.from), n = Math.min(6000, W * F * .17), hue = S.leaf.map((v, m) => v * .55 + S.earth[m] * .45); for (let q = 0; q < n; q++) { if (!(++k & 31)) yield; const t = S.from + (S.to - S.from) * r(), v = r(), x0 = a[0] + (b[0] - a[0]) * t, y0 = a[1] + (b[1] - a[1]) * t, x1 = d[0] + (c[0] - d[0]) * t, y1 = d[1] + (c[1] - d[1]) * t, N = x0 + (x1 - x0) * v, E = y0 + (y1 - y0) * v, rough = noise(N / 19, E / 19); if (rough < .3 + r() * .3) continue; const z = r(); put(N, E, z < .88 ? TUSSOCK : z < .96 ? STALKS : NETTLES, .1 + r() * .24 * rough, .45 + r() * .75, hue, 1 + r() * .22); } }
  }
  // The stretches of river that touch a block: [from, to, half the width]
  water(i, j) {
    if (!this.rivers) { this.rivers = new Map(); for (const v of RIVERS) for (let q = 1; q < v.bank.length; q++) { const [a, b] = [v.bank[q - 1], v.bank[q]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), S = [a, b, Math.max(v.w, 9) / 2], seen = new Set(), m = Math.ceil(L / 60) + 1; for (let t = 0; t <= m; t++) for (const x of [-15, 15]) for (const y of [-15, 15]) seen.add(key(Math.floor((a[1] + (b[1] - a[1]) * t / m + x) / F), Math.floor((a[0] + (b[0] - a[0]) * t / m + y) / F))); for (const k of seen) (this.rivers.get(k) || this.rivers.set(k, []).get(k)).push(S); } }
    return this.rivers.get(key(i, j)) || [];
  }
  // Works on the blocks round a place until the time is up. True once all of them are sown
  ready(n, e, R, until) {
    for (let j = Math.floor((n - R) / F); j <= (n + R) / F; j++) for (let i = Math.floor((e - R) / F); i <= (e + R) / F; i++) { const id = key(i, j); let B = this.blocks.get(id); if (!B) { const cells = new Map(); this.blocks.set(id, B = { i, j, cells, work: this.sow(i, j, cells) }); } while (B.work) { if (B.work.next().done) B.work = null; else if (performance.now() > until) return false; } }
    return true;
  }
  plant(i, j, slot) {
    const id = key(i, j), I = this.mesh, M = I.instanceMatrix.array, K = this.kind.array, col = I.instanceColor.array, t = id % 97, lin = v => (Math.min(v, 330) / 255) ** 2.2; let o = slot * MOST; const end = o + MOST;
    const n0 = (i + .5) * CELL, e0 = (j + .5) * CELL, bi = Math.floor(e0 / F), bj = Math.floor(n0 / F), all = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) all.push(...this.blocks.get(key(bi + x, bj + y))?.cells.get(id) || []);
    const skip = all.length > MOST ? all.length / MOST : 1;
    for (let q = 0; q < all.length && o < end; q += skip) {
      const [n, e, kind, h, w, r, g, b, bank] = all[Math.floor(q)]; if (!bank && this.taken(n, e)) continue; const a = hash(n, e) * 6.283, c = Math.cos(a) * w, s = Math.sin(a) * w, m = o * 16; M[m] = c; M[m + 1] = 0; M[m + 2] = s; M[m + 3] = 0; M[m + 4] = 0; M[m + 5] = h; M[m + 6] = 0; M[m + 7] = 0; M[m + 8] = -s; M[m + 9] = 0; M[m + 10] = c; M[m + 11] = 0; M[m + 12] = e; M[m + 13] = this.height(n, e) - .03; M[m + 14] = -n; M[m + 15] = 1; K[o] = kind + .02 + .96 * (bank ? .5 + .5 * hash(e, n + t) : hash(e, n + t)); col[o * 3] = lin(r); col[o * 3 + 1] = lin(g); col[o * 3 + 2] = lin(b); o++;
    }
    M.fill(0, o * 16, end * 16); this.touch(slot);
  }
  touch(slot) { const I = this.mesh; for (const [x, k] of [[I.instanceMatrix, 16], [this.kind, 1], [I.instanceColor, 3]]) { x.addUpdateRange(slot * MOST * k, MOST * k); x.needsUpdate = true; } }
  // Called every frame. Plants the nearest missing cell first, for at most ms. True once nothing is missing
  update(n, e, up, made, ms = 1) {
    const show = up < this.reach * .85; this.mesh.visible = show; if (!show) return true;
    if (made !== this.made && !this.stale.length) { this.made = made; this.forget(); }
    const R = this.reach, a = Math.floor(n / CELL), b = Math.floor(e / CELL), D = Math.ceil(R / CELL), off = (i, j) => Math.hypot((i + .5) * CELL - n, (j + .5) * CELL - e);
    for (const [id, s] of this.slots) if (off(s.i, s.j) > R + CELL * 1.2) { this.free.push(s.slot); this.slots.delete(id); this.mesh.instanceMatrix.array.fill(0, s.slot * MOST * 16, (s.slot + 1) * MOST * 16); this.touch(s.slot); }
    let last = -1; for (const s of this.slots.values()) last = Math.max(last, s.slot); this.mesh.count = (last + 1) * MOST;
    const want = []; for (let i = a - D; i <= a + D; i++) for (let j = b - D; j <= b + D; j++) if (off(i, j) < R + CELL * .7 && !this.slots.has(key(i, j))) want.push([off(i, j), i, j]); want.sort((x, y) => x[0] - y[0]);
    // a bare start is hurried a little; after that the next blocks are sown well before you reach them
    const t0 = performance.now(), until = t0 + ms * (this.slots.size < 40 ? 5 : 1); if (this.blocks.size > 60) for (const [id, B] of this.blocks) if (Math.hypot((B.j + .5) * F - n, (B.i + .5) * F - e) > R + F * 3) this.blocks.delete(id);
    for (const [, i, j] of want) { if (!this.ready((i + .5) * CELL, (j + .5) * CELL, F, until)) return; if (!this.free.length) break; const slot = this.free.pop(); this.slots.set(key(i, j), { i, j, slot }); this.plant(i, j, slot); this.mesh.count = Math.max(this.mesh.count, (slot + 1) * MOST); if (performance.now() > until) return; }
    while (this.stale.length) { const s = this.slots.get(this.stale.pop()); if (s) this.plant(s.i, s.j, s.slot); if (performance.now() > until) return; }
    return this.ready(n, e, R + F * 1.5, until);
  }
}
