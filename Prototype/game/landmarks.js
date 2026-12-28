// Buildings the pilots steered by, as they stood in April 1917. Positions are in towns.js (SIGHTS).
// Arras cathedral: 116 m long, 28 m wide, transept 56 m, vaults 32 m (structurae.net); roofless since the shelling of 1915.
// Arras town hall: its 75 m belfry fell in October 1914 (arraspaysdartois.com); what was left is estimated.
// Mont-Saint-Éloi: abbey towers cut from about 53 m to 44 m by shelling (roadstothegreatwar-ww1.blogspot.com).
// Douai: belfry of 46 m, whole (Wikipedia, Hôtel de Ville, Douai). The detail on all four is drawn from their style, not from plans.
import * as THREE from 'three';
import { canvas } from './models.js';
import { hash, height } from './country.js';
import { SIGHTS } from './towns.js';

const stoneMap = () => { const t = canvas(256, 256, g => { g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 13) for (let x = -(y / 13 % 2) * 16; x < 256; x += 32) { const v = 196 + hash(x + 300, y) * 50 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 24})`; g.fillRect(x, y, 31, 12); } for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(70,58,44,.10)'; g.fillRect(hash(i, 2) * 256, hash(i, 3) * 200, 2 + hash(i, 4) * 9, 20 + hash(i, 5) * 60); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// Collects solid pieces in metres: x along the building, z across it, y up from the ground
class Mason {
  constructor(seed) { this.T = []; this.U = []; this.seed = seed; this.n = 0; }
  r() { return hash(this.seed, ++this.n * 1.37); }
  face(a, b, c, d) { const flat = Math.abs(a[1] - c[1]) < 1e-6, u = p => flat ? [p[0] / 7, p[2] / 7] : [(Math.abs(a[0] - b[0]) > Math.abs(a[2] - b[2]) ? p[0] : p[2]) / 7, p[1] / 7]; for (const p of [a, b, c, a, c, d]) { this.T.push(...p); this.U.push(...u(p)); } }
  // A block; top may be four heights, one for each corner, for a broken edge
  box(x0, x1, y0, y1, z0, z1) { const [a, b, c, d] = Array.isArray(y1) ? y1 : [y1, y1, y1, y1], A = [x0, a, z0], B = [x1, b, z0], C = [x1, c, z1], D = [x0, d, z1], g = p => [p[0], y0, p[2]]; this.face(D, C, B, A); this.face(g(D), g(C), C, D); this.face(g(B), g(A), A, B); this.face(g(C), g(B), B, C); this.face(g(A), g(D), D, A); }
  // A wall with a window in each bay, between two points; top(i) gives the height at each end of bay i
  wall(ax, az, bx, bz, { bay = 8, thick = 1.6, sill = 4, head = 14, pier = .28, top }) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / bay)), along = Math.abs(bx - ax) > Math.abs(bz - az), put = (p, q, y0, y1) => { const h = Array.isArray(y1) ? y1 : [y1, y1], t = thick / 2, s = (bx - ax + bz - az) > 0 ? 1 : -1; if (Math.max(...h) <= y0) return; if (along) this.box(ax + Math.min(p * s, q * s), ax + Math.max(p * s, q * s), y0, s > 0 ? [h[0], h[1], h[1], h[0]] : [h[1], h[0], h[0], h[1]], az - t, az + t); else this.box(ax - t, ax + t, y0, s > 0 ? [h[0], h[0], h[1], h[1]] : [h[1], h[1], h[0], h[0]], az + Math.min(p * s, q * s), az + Math.max(p * s, q * s)); };
    for (let i = 0; i < n; i++) { const w = L / n, p = i * w, q = p + w, a = top(i / n, i), b = top((i + 1) / n, i + 1), m = Math.min(a, b), o = w * pier; if (m > head + 1.5) { put(p, p + o, -3, a); put(q - o, q, -3, b); put(p + o, q - o, -3, sill); put(p + o, q - o, head, [a, b]); } else { put(p, p + o, -3, a); put(q - o, q, -3, b); put(p + o, q - o, -3, Math.min(sill, m)); } }
  }
  // Fallen stone: tilted blocks thrown over an oval
  rubble(x, z, lx, lz, h, count) { for (let i = 0; i < count; i++) { const a = this.r() * 6.283, q = Math.sqrt(this.r()), px = x + Math.cos(a) * q * lx, pz = z + Math.sin(a) * q * lz, s = 1 + this.r() * 3.2, y = h * (1 - q * q) * (.5 + this.r() * .7); this.box(px - s, px + s, -2, [0, 1, 2, 3].map(() => Math.max(.2, y * (.6 + this.r() * .8))), pz - s * .8, pz + s * .8); } }
  tower(x, z, w, floors, { top, thick = 1.5, pier = .3 }) { const h = w / 2; let y = 0; floors.forEach(([H, gap], i) => { const Y = y + H, last = i === floors.length - 1, o = { bay: w, thick, sill: y + H * gap, head: Y - H * (last ? .42 : .16), pier, top: last ? top : () => Y }; const base = this.box; if (i) this.box = (a, b, c, d, e, f) => base.call(this, a, b, c < 0 ? y : c, d, e, f); this.wall(x - h, z - h, x + h, z - h, o); this.wall(x + h, z - h, x + h, z + h, o); this.wall(x - h, z + h, x + h, z + h, o); this.wall(x - h, z - h, x - h, z + h, o); this.box = base; if (!last) this.box(x - h - .5, x + h + .5, Y - .6, Y, z - h - .5, z + h + .5); y = Y; }); return y; }
  cone(x, z, y0, y1, r, sides = 4, turn = Math.PI / 4) { for (let i = 0; i < sides; i++) { const p = k => [x + Math.cos(turn + k / sides * 6.283) * r, y0, z - Math.sin(turn + k / sides * 6.283) * r], a = p(i), b = p(i + 1); this.T.push(...a, ...b, x, y1, z); this.U.push(0, 0, 1, 0, .5, (y1 - y0) / 7); } }
  // A pitched roof along x
  gable(x0, x1, z0, z1, y0, y1) { const m = (z0 + z1) / 2; this.face([x0, y0, z1], [x1, y0, z1], [x1, y1, m], [x0, y1, m]); this.face([x1, y0, z0], [x0, y0, z0], [x0, y1, m], [x1, y1, m]); for (const [x, a, b] of [[x1, z1, z0], [x0, z0, z1]]) { this.T.push(x, y0, a, x, y0, b, x, y1, m); this.U.push(0, 0, 1, 0, .5, 1); } }
  mesh(material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.T, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); return new THREE.Mesh(g, material); }
}

const BUILD = {
  cathedral(s) {
    const jag = (lo, hi, k) => (f, i) => { const v = hash(i + k, 7.7); return v < .22 ? lo * .45 : lo + (hi - lo) * hash(i * 3 + k, 2.2); };
    for (const z of [-8, 8]) { s.wall(-56, z, -6, z, { bay: 7.2, sill: 9, head: 13, thick: 2, top: jag(16, 29, z + 20) }); s.wall(22, z, 52, z, { bay: 7.2, sill: 9, head: 13, thick: 2, top: jag(18, 30, z + 40) }); }          // the arcades of the nave and choir
    for (const z of [-14, 14]) { s.wall(-58, z, -6, z, { bay: 7.4, sill: 4, head: 11, top: jag(9, 14, z + 60) }); s.wall(22, z, 56, z, { bay: 7.4, sill: 4, head: 11, top: jag(10, 14, z + 80) }); }      // aisles
    for (const x of [-6, 22]) for (const e of [-1, 1]) s.wall(x, e * 14, x, e * 28, { bay: 7, sill: 7, head: 17, thick: 2, top: jag(19, 29, x + e * 5 + 100) }); for (const z of [-28, 28]) s.wall(-6, z, 22, z, { bay: 9.3, sill: 6, head: 19, thick: 2.2, top: jag(23, 31, z + 130) });   // transept
    s.wall(-58, -14, -58, 14, { bay: 9.3, sill: 5, head: 17, thick: 2.6, top: f => 17 + 11 * Math.sin(f * 3.14) }); s.wall(56, -8, 56, 8, { bay: 5.4, sill: 6, head: 15, thick: 2, top: jag(17, 25, 160) });
    for (const x of [-6, 22]) for (const z of [-8, 8]) s.box(x - 2, x + 2, -3, [27, 24, 29, 26].map(v => v + s.r() * 4), z - 2, z + 2); s.rubble(8, 0, 13, 20, 5, 46); s.rubble(-32, 0, 24, 7, 3.6, 44); s.rubble(38, 0, 14, 7, 3.4, 24); s.rubble(8, 0, 40, 34, 1.4, 60);
  },
  townhall(s) { const j = k => (f, i) => 2 + hash(i + k, 5.1) ** 2 * 13; s.wall(-22, 8, 22, 8, { bay: 5.5, sill: 2, head: 6.5, thick: 1.4, top: j(1) }); s.wall(-22, -8, 22, -8, { bay: 5.5, sill: 2, head: 6.5, thick: 1.4, top: j(30) }); s.wall(-22, -8, -22, 8, { bay: 5.3, sill: 2, head: 6.5, top: j(60) }); s.wall(22, -8, 22, 8, { bay: 5.3, sill: 2, head: 6.5, top: j(90) }); s.box(-6, 4, -3, [15, 9, 6, 12], -17, -8); s.rubble(-1, -12, 15, 11, 7, 60); s.rubble(0, 0, 22, 9, 2.6, 46); },
  abbey(s) {
    [[-10.6, [[13, .42], [13, .25], [18, .28]], [44, 40, 42, 38]], [10.6, [[13, .42], [13, .25], [16.5, .28]], [39, 42.5, 38.5, 41]]].forEach(([z, floors, top], k) => { let i = 0; s.tower(0, z, 9.5, floors, { thick: 1.7, pier: .27, top: () => top[(i++) % 4] - (hash(i, k) < .3 ? 3 : 0) }); for (const [x, y] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) s.box(x * 4.9 - 1.1, x * 4.9 + 1.1, -3, 26 + hash(x + y, k) * 13, z + y * 4.9 - 1.1, z + y * 4.9 + 1.1); });
    s.wall(0, -5.8, 0, 5.8, { bay: 4.7, sill: 1, head: 9, thick: 2, top: f => 15 - 3 * Math.sin(f * 3.1) }); s.rubble(-9, 0, 8, 12, 1.6, 26);
  },
  // The Cloth Hall of Ypres: two long arcaded wings with a square belfry in the middle, burnt in November 1914 and shelled ever since
  clothhall(s) {
    const jag = (lo, hi, k) => (f, i) => { const v = hash(i + k, 6.3); return v < .3 ? lo * .3 : lo + (hi - lo) * hash(i * 3 + k, 4.4); };
    for (const [x0, x1, lo, k] of [[-64, -8, 7, 1], [8, 64, 4, 40]]) { s.wall(x0, 12, x1, 12, { bay: 4.7, sill: 1, head: 5.5, thick: 1.6, pier: .3, top: jag(lo, 15, k) }); s.wall(x0, -10, x1, -10, { bay: 4.7, sill: 1, head: 5.5, thick: 1.6, pier: .3, top: jag(lo * .6, 11, k + 20) }); }
    for (const x of [-64, 64]) s.wall(x, -10, x, 12, { bay: 5.5, sill: 2, head: 8, thick: 1.6, top: jag(6, 17, x + 90) }); for (const x of [-64, -30, 30, 64]) s.box(x - 1.6, x + 1.6, -3, [18, 21, 16, 19].map(v => v + s.r() * 4 - Math.abs(x) * .06), 10.4, 13.6);
    let i = 0; s.tower(0, 2, 14, [[13, .4], [12, .3], [14, .3]], { thick: 2.6, pier: .3, top: () => [38, 25, 33, 28][(i++) % 4] }); for (const [x, y, h] of [[-1, -1, 36], [-1, 1, 41], [1, -1, 27], [1, 1, 33]]) s.box(x * 7 - 1.6, x * 7 + 1.6, -3, [h, h - 3, h + 1, h - 2], 2 + y * 7 - 1.6, 2 + y * 7 + 1.6);
    s.rubble(-36, 0, 26, 9, 2.6, 60); s.rubble(36, 0, 26, 9, 3.2, 70); s.rubble(0, 14, 12, 7, 4, 30); s.rubble(0, 0, 66, 24, 1.3, 70);
  },
  // Saint Martin's beside it: the stump of the west tower, the bare walls of nave and transept
  saintmartin(s) {
    const jag = (lo, hi, k) => (f, i) => { const v = hash(i + k, 8.9); return v < .3 ? lo * .35 : lo + (hi - lo) * hash(i * 3 + k, 1.7); }; let i = 0;
    s.tower(-40, 0, 13, [[12, .35], [11, .3], [12, .3]], { thick: 2.4, pier: .32, top: () => [34, 27, 20, 31][(i++) % 4] }); for (const z of [-6.5, 6.5]) s.wall(-33, z, 40, z, { bay: 7, sill: 7, head: 11, thick: 1.6, top: jag(9, 21, z + 20) }); for (const z of [-14, 14]) s.wall(-33, z, 5, z, { bay: 7, sill: 3, head: 8, top: jag(4, 10, z + 60) });
    for (const x of [5, 18]) for (const e of [-1, 1]) s.wall(x, e * 7, x, e * 25, { bay: 6, sill: 5, head: 13, thick: 1.8, top: jag(9, 20, x + e * 5 + 100) }); for (const z of [-25, 25]) s.wall(5, z, 18, z, { bay: 6.5, sill: 5, head: 14, thick: 2, top: jag(15, 25, z + 130) });
    s.rubble(-12, 0, 24, 8, 3, 50); s.rubble(12, 0, 9, 18, 3.4, 40); s.rubble(30, 0, 12, 8, 2.8, 26); s.rubble(0, 0, 46, 28, 1.2, 50);
  },
  belfry(s, slate) {
    const y = s.tower(0, 0, 10, [[11, .4], [10, .3], [9, .3]], { thick: 1.8, pier: .32, top: () => 30 }); s.box(-6, 6, y - .6, y + 1.6, -6, 6);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { s.box(x * 5.2 - 1.3, x * 5.2 + 1.3, y - 4, y + 4.5, z * 5.2 - 1.3, z * 5.2 + 1.3); slate.cone(x * 5.2, z * 5.2, y + 4.5, y + 10.5, 2.1, 8, 0); } slate.cone(0, 0, y + 1.6, y + 10, 6.4); s.box(-1.5, 1.5, y + 6, y + 10.6, -1.5, 1.5); slate.cone(0, 0, y + 10.6, y + 16, 2.4, 8, 0);
    for (const e of [-1, 1]) { const a = e > 0 ? 5 : -39, b = a + 34; for (const z of [-6, 6]) s.wall(a, z, b, z, { bay: 4.9, sill: 2.2, head: 8.6, thick: 1.2, top: () => 11 }); for (const x of [a + .6, b - .6]) s.wall(x, -6, x, 6, { bay: 6, sill: 3, head: 8.6, thick: 1.2, top: () => 11 }); slate.gable(a - .4, b + .4, -7, 7, 11, 19.5); }
  },
};

export function landmarks() {
  const map = stoneMap(), stone = c => new THREE.MeshStandardMaterial({ map, color: c, roughness: .95, side: THREE.DoubleSide }), roof = new THREE.MeshStandardMaterial({ color: 0x565a5f, roughness: .7, side: THREE.DoubleSide }), all = new THREE.Group();
  SIGHTS.forEach(({ build, at: [n, e], turn, color }, i) => { const s = new Mason(i + 3), t = new Mason(i + 30), g = new THREE.Group(); BUILD[build](s, t); g.add(s.mesh(stone(color))); if (t.T.length) g.add(t.mesh(roof)); g.position.set(e, height(n, e), -n); g.rotation.y = turn; g.updateMatrixWorld(true); all.add(g); }); return all;
}
