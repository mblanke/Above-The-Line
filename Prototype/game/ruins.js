// The houses, whole and after shelling: holed roofs, burnt-out walls, broken shells and heaps of brick.
// Every shape is one unit long, deep and tall and is stretched to fit a real house, like those in buildings.js. What must not
// stretch (the thickness of a wall, a beam, a loose brick) is kept beside it in metres, as `off`, and added after the stretching.
// How badly each house is hit is decided in towns.js. The shapes are drawn from the usual look of such ruins, not from any one house.
import * as THREE from 'three';
import { hash } from './country.js';

const BRICK = 0, INSIDE = 1, WOOD = 2, RUBBLE = 3, TILE = 4, CORE = 5, STONE = 6, FRONT = 7, BARN = 8;          // what a face is made of
const NOMINAL = [10, 1, 8];                                                      // the house the shapes are drawn for, metres; height is set by the storeys
const RISE = 3.1, WALL = .38;

class Builder {
  constructor(seed, storeys, M = null) { this.P = []; this.O = []; this.N = []; this.K = []; this.seed = seed; this.count = 0; this.M = M || [NOMINAL[0], storeys * RISE, NOMINAL[2]]; this.skin = M ? STONE : BRICK; this.core = M ? STONE : CORE; }
  r() { return hash(this.seed * 13.7 + 1, ++this.count * 1.31); }
  tri(a, b, c, n, k) { for (const v of [a, b, c]) { this.P.push(v[0], v[1], v[2]); this.O.push(v[3] || 0, v[4] || 0, v[5] || 0); this.N.push(...n); this.K.push(k); } }
  quad(a, b, c, d, n, k) { this.tri(a, b, c, n, k); this.tri(a, c, d, n, k); }
  metres(v) { return [v[0] * this.M[0] + (v[3] || 0), v[1] * this.M[1] + (v[4] || 0), v[2] * this.M[2] + (v[5] || 0)]; }
  // A quad whose normal comes from its own corners
  slab(a, b, c, d, k) { const [A, B, C] = [a, b, c].map(v => this.metres(v)), u = B.map((x, i) => x - A[i]), w = C.map((x, i) => x - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; this.quad(a, b, c, d, n.map(x => x / l), k); }
  // A block in metres round a point of the house, turned every way: a loose brick, a lump of wall
  lump(at, size, k, turn = [this.r() * 6, this.r() * 6, this.r() * 6]) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)), v = new THREE.Vector3(), put = (x, y, z) => { v.set(x * size[0], y * size[1], z * size[2]).applyMatrix4(m); return [at[0], at[1], at[2], v.x + (at[3] || 0), v.y + (at[4] || 0), v.z + (at[5] || 0)]; };
    for (const s of [1, -1]) { this.slab(put(-.5 * s, -.5, .5 * s), put(.5 * s, -.5, .5 * s), put(.5 * s, .5, .5 * s), put(-.5 * s, .5, .5 * s), k); this.slab(put(.5 * s, -.5, .5 * s), put(.5 * s, -.5, -.5 * s), put(.5 * s, .5, -.5 * s), put(.5 * s, .5, .5 * s), k); }
    this.slab(put(-.5, .5, .5), put(.5, .5, .5), put(.5, .5, -.5), put(-.5, .5, -.5), k);
  }
  // A beam between two points of the house, w metres thick
  beam(a, b, w = .16, k = WOOD) {
    const A = new THREE.Vector3(...this.metres(a)), B = new THREE.Vector3(...this.metres(b)), d = B.clone().sub(A).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > .9) u.set(1, 0, 0); const s = new THREE.Vector3().crossVectors(d, u).normalize().multiplyScalar(w / 2), t = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(w * .6);
    const at = (q, i, j) => [q[0], q[1], q[2], (q[3] || 0) + s.x * i + t.x * j, (q[4] || 0) + s.y * i + t.y * j, (q[5] || 0) + s.z * i + t.z * j]; for (const [i, j, p, q] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.slab(at(a, i, j), at(a, p, q), at(b, p, q), at(b, i, j), k);
  }
  /* A wall standing on one side of the house. side: 0 front (+z), 1 right (+x), 2 back, 3 left, or a cross wall inside at x.
     Cut into courses about 40 cm high and pieces about as wide; what stands is decided piece by piece, so breaks run in steps, as brick breaks */
  wall(side, { top, holes = [], windows = [], fine = true, cross = null }) {
    const long = side % 2 === 0, L = long ? this.M[0] : this.M[2], H = this.M[1], step = fine ? .42 : 1.5, rise = fine ? .36 : 1.3, us = new Set([0, 1]), vs = new Set([0, 1]);
    for (let i = 1, n = Math.round(L / step); i < n; i++) us.add(i / n); for (let i = 1, n = Math.round(H * 1.8 / rise); i <= n; i++) vs.add(i / n * 1.8); for (const w of windows) { us.add(w[0]).add(w[1]); vs.add(w[2]).add(w[3]); }
    const tidy = (s, gap) => { const keep = new Set([0, 1, ...windows.flatMap(w => s === us ? [w[0], w[1]] : [w[2], w[3]])]), out = []; for (const x of [...s].sort((a, b) => a - b)) { if (out.length && x - out.at(-1) < gap) { if (keep.has(x) && !keep.has(out.at(-1))) out[out.length - 1] = x; else if (!keep.has(x)) continue; else if (x - out.at(-1) > 1e-6) out.push(x); } else out.push(x); } return out; };
    const U = tidy(us, step * .45 / L), V = tidy(vs, rise * .45 / H), nu = U.length - 1, nv = V.length - 1, solid = new Uint8Array(nu * nv);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = (U[i] + U[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2; let on = v < top(u) + (fine ? (hash(i + this.seed * 5, j + side * 9) - .5) * .5 / H : 0); if (on && !long && v > 1) on = v < 1 + .78 * (1 - Math.abs(u - .5) * 2); else if (on && v > 1) on = false; for (const w of windows) if (u > w[0] && u < w[1] && v > w[2] && v < w[3]) on = false; for (const [x, y, r] of holes) if (Math.hypot((u - x) * L, (v - y) * H) < r * (.8 + .4 * hash(i * 3, j + this.seed))) on = false; solid[j * nu + i] = on ? 1 : 0; }
    const s = side < 2 ? 1 : -1, T = WALL, inward = cross == null ? -s : -1, at = (u, v, deep) => { const y = v < 0 ? v : v; return long ? [(u - .5) * s, y, .5 * s, 0, 0, deep * T * inward] : cross == null ? [.5 * s, y, (.5 - u) * s, deep * T * inward, 0, 0] : [cross, y, (.5 - u) * .93, deep * T * inward, 0, 0]; }, face = long ? [0, 0, s] : cross == null ? [s, 0, 0] : [1, 0, 0], back = face.map(x => -x), along = long ? [s, 0, 0] : cross == null ? [0, 0, -s] : [0, 0, -1], outside = cross == null ? this.skin : INSIDE;
    const S = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && solid[j * nu + i];
    // whole pieces joined into as few faces as possible
    const done = new Uint8Array(nu * nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (!S(i, j) || done[j * nu + i]) continue; let w = 1, h = 1; while (S(i + w, j) && !done[j * nu + i + w]) w++; grow: while (j + h < nv) { for (let x = i; x < i + w; x++) if (!S(x, j + h) || done[(j + h) * nu + x]) break grow; h++; } for (let y = j; y < j + h; y++) for (let x = i; x < i + w; x++) done[y * nu + x] = 1;
      const v0 = j ? V[j] : -.6, a = U[i], b = U[i + w], v1 = V[j + h]; this.quad(at(a, v0, 0), at(b, v0, 0), at(b, v1, 0), at(a, v1, 0), face, outside); if (fine) this.quad(at(b, v0, 1), at(a, v0, 1), at(a, v1, 1), at(b, v1, 1), back, INSIDE); }
    if (!fine) return;
    // the broken edges, where the brick shows
    for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const under = S(i, j - 1), over = S(i, j); if (!!under === !!over || j === 0) continue; let w = 1; while (i + w < nu && !!S(i + w, j - 1) === !!under && !!S(i + w, j) === !!over) w++; const a = U[i], b = U[i + w], v = V[j]; if (under) this.quad(at(a, v, 0), at(b, v, 0), at(b, v, 1), at(a, v, 1), [0, 1, 0], this.core); else this.quad(at(a, v, 1), at(b, v, 1), at(b, v, 0), at(a, v, 0), [0, -1, 0], this.core); i += w - 1; }
    for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) { const l = S(i - 1, j), r = S(i, j); if (!!l === !!r) continue; let h = 1; while (j + h < nv && !!S(i - 1, j + h) === !!l && !!S(i, j + h) === !!r) h++; const u = U[i], a = V[j], b = V[j + h]; if (l) this.quad(at(u, a, 0), at(u, a, 1), at(u, b, 1), at(u, b, 0), along, this.core); else this.quad(at(u, a, 1), at(u, a, 0), at(u, b, 0), at(u, b, 1), along.map(x => -x), this.core); j += h - 1; }
  }
  // A bank of brick and plaster filling the house and spilling out of it. tall: metres
  bank(tall, spread, fine, off = [0, 0]) {
    const N = fine ? 12 : 5, h = (i, j) => { const x = (i / N - .5) * 2, z = (j / N - .5) * 2, q = Math.max(Math.abs(x), Math.abs(z)), c = Math.hypot(x - off[0], z - off[1]); if (i % N === 0 || j % N === 0) return -.9; return Math.max(-.5, tall * (1.05 - c * .8) * (.45 + hash(i * 3.1 + this.seed, j * 1.7) * .75) - (q > .7 ? .3 : 0)); }, at = (i, j) => [(i / N - .5) * spread, 0, (j / N - .5) * spread, 0, h(i, j), 0];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); if (h(i, j) < -.4 && h(i, j + 1) < -.4 && h(i + 1, j + 1) < -.4 && h(i + 1, j) < -.4) continue; if ((i + j) % 2) { this.slab(a, b, c, c, RUBBLE); this.slab(a, c, d, d, RUBBLE); } else { this.slab(b, c, d, d, RUBBLE); this.slab(b, d, a, a, RUBBLE); } }
    if (!fine) return; for (let i = 0; i < 64; i++) { const a = this.r() * 6.283, q = Math.sqrt(this.r()) * .6 * spread, x = Math.cos(a) * q, z = Math.sin(a) * q, i0 = Math.round((x / spread + .5) * N), j0 = Math.round((z / spread + .5) * N), s = .14 + this.r() ** 4 * .75; this.lump([x, 0, z, 0, Math.max(.03, i0 < 0 || j0 < 0 || i0 > N || j0 > N ? 0 : h(i0, j0) * .92), 0], [s * 1.6, s * .7, s], this.r() < .7 ? CORE : INSIDE); }
    for (let i = 0; i < 7; i++) { const a = this.r() * 6.283, x = (this.r() - .5) * spread * .7, z = (this.r() - .5) * spread * .7, l = .12 + this.r() * .22, y = tall * .55; this.beam([x, 0, z, 0, y * this.r(), 0], [x + Math.cos(a) * l, 0, z + Math.sin(a) * l, 0, y + this.r() * 1.6, 0], .1 + this.r() * .12); }
  }
  // Roof timbers, and the tiles left on them. left(u, v) says whether a tile is still there: u along the ridge, v from eaves to ridge
  roof(left, timber, fine) {
    const y0 = .95, y1 = 1.8, e = .54, l = .515, pt = (s, u, v, up = 0) => [(u - .5) * 2 * l, y0 + (y1 - y0) * v, e * s * (1 - v), 0, up, up * s * .7], nu = fine ? 26 : 8, nv = fine ? 12 : 4;
    for (const s of [1, -1]) {
      const T = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && left(s, (i + .5) / nu, (j + .5) / nv), n = s > 0 ? 1 : 0;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (!T(i, j)) continue; let w = 1; while (T(i + w, j)) w++; const a = pt(s, i / nu, j / nv, .1), b = pt(s, (i + w) / nu, j / nv, .1), c = pt(s, (i + w) / nu, (j + 1) / nv, .1), d = pt(s, i / nu, (j + 1) / nv, .1); n ? this.slab(a, b, c, d, TILE) : this.slab(b, a, d, c, TILE); if (!fine) { i += w - 1; continue; } const k = q => [q[0], q[1], q[2], 0, .02, 0]; n ? this.slab(k(b), k(a), k(d), k(c), WOOD) : this.slab(k(a), k(b), k(c), k(d), WOOD); i += w - 1; }
      const R = fine ? 15 : 0; for (let i = 0; i <= R && R; i++) { const u = i / R, f = timber(s, u); if (f > .1) this.beam(pt(s, u, 0), pt(s, u, f), .13); } if (R) for (let j = 1; j < 9; j += 2) for (let i = 0; i < R; i++) if (Math.min(timber(s, i / R), timber(s, (i + 1) / R)) > j / 9 && hash(i + s * 7, j + this.seed) < .8) this.beam(pt(s, i / R, j / 9, .06), pt(s, (i + 1) / R, j / 9, .06), .06);
    }
  }
  chimney(x, h, fine) { const w = .42, d = .75, at = (i, j, y, k = 1) => [x, y, 0, i * w * k, 0, j * d * k], seg = fine ? 3 : 1; for (let q = 0; q < seg; q++) { const a = -.1 + (h + .1) * q / seg, b = -.1 + (h + .1) * (q + 1) / seg, k = q > 0 ? .8 : 1; for (const [i, j, p, r] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) this.slab(at(i, j, a, k), at(p, r, a, k), at(p, r, b, k), at(i, j, b, k), CORE); this.slab(at(-1, 1, b, k), at(1, 1, b, k), at(1, -1, b, k), at(-1, -1, b, k), CORE); } }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['off', this.O, 3], ['normal', this.N, 3], ['stuff', this.K, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; }
}

// Windows and doors of one wall, by storey: [left, right, bottom, top] as shares of the wall
function openings(storeys, bays, door, attic) {
  const out = []; for (let f = 0; f < storeys; f++) for (let b = 0; b < bays; b++) { const m = (b + .5) / bays, w = .052 * (4 / bays) ** .5; if (f === 0 && door && b === Math.floor(bays / 2)) out.push([m - w, m + w, 0, .72 / storeys]); else out.push([m - w * .95, m + w * .95, (f + .3) / storeys, (f + .82) / storeys]); }
  if (attic) out.push([.44, .56, 1.12, 1.36]); return out;
}
export const KINDS = ['holed', 'burnt', 'shell', 'heap'];          // harm 1 to 4 in towns.js
/* One ruin. kind: 'holed' (roof broken open), 'burnt' (no roof, walls standing), 'shell' (walls broken down) or 'heap'.
   fine: with every brick edge and beam, for close by; otherwise the same outline in few faces */
export function ruin(kind, storeys, seed, fine = true) {
  const B = new Builder(seed, storeys), H = B.M[1], q = i => hash(seed * 3.3 + i, 6.1), ring = (t, o) => { t = ((t % 1) + 1) % 1; const n = 14, x = t * n, i = Math.floor(x), f = x - i, a = hash((i % n) + seed * 17, o), b = hash(((i + 1) % n) + seed * 17, o); return a + (b - a) * f * f * (3 - 2 * f); }, start = [0, .28, .5, .78], span = [.28, .22, .28, .22];
  const depth = kind === 'holed' ? () => 9 : kind === 'burnt' ? t => 1.9 - Math.max(0, ring(t, 2) - .62) * 3.4 : kind === 'shell' ? t => .1 + ring(t, 2) ** 1.7 * 1.55 : t => Math.max(.02, ring(t, 2) * .5 - .12) / storeys ** .6, wins = [openings(storeys, 4, true), openings(storeys, 2, false, true), openings(storeys, 4, true), openings(storeys, 2, false, true)];
  for (let s = 0; s < 4; s++) { const n = kind === 'heap' ? 0 : kind === 'holed' ? (q(s + 40) < .45 ? 1 : 0) : 1 + Math.floor(q(s + 40) * 2.2), holes = Array.from({ length: n }, (_, i) => [.12 + q(s * 5 + i + 50) * .76, .2 + q(s * 5 + i + 60) * .7, .55 + q(s * 5 + i + 70) * 1.1]); B.wall(s, { top: u => depth(start[s] + u * span[s]), windows: wins[s], holes, fine }); }
  if (kind !== 'heap') { const x = (q(1) - .5) * .4; B.wall(1, { cross: x, top: u => (kind === 'holed' ? .98 : (kind === 'burnt' ? .5 : .15) + ring(u * .4 + .1, 9) * .75), windows: [[.42, .55, 0, .68 / storeys]], fine }); }
  if (fine && kind !== 'heap') for (let f = 1; f < storeys + (kind === 'burnt' ? .5 : 0); f++) for (let i = 0; i < 9; i++) { const x = (i + .5) / 9 - .5, w = hash(i + seed * 3, f); if (w > (kind === 'holed' ? .97 : kind === 'burnt' ? .5 : .26)) continue; const y = f / storeys - .02; w < .15 && kind !== 'holed' ? B.beam([x, y, -.47], [x + .04, .05, .2 + w], .17) : B.beam([x, y, -.47], [x, y, .47], .17); }
  if (kind === 'holed') { const cx = .2 + q(5) * .6, cs = q(6) < .5 ? 1 : -1, r = .17 + q(7) * .15, patch = (s, u, v) => { const d = Math.hypot((u - cx) * (s === cs ? 1 : 1.3), (v - (s === cs ? .55 : .95)) * .42) / r; return d < .8 + ring(u * 2.3 + v, 11) * .7 || hash(Math.floor(u * 13) + seed, Math.floor(v * 6) + s * 5) < .1; }; B.roof((s, u, v) => !patch(s, u, v), (s, u) => { const d = Math.abs(u - cx) / r; return s === cs && d < .45 ? .25 + d * .3 : 1; }, fine); B.chimney(-.44, 2.02, fine); if (q(8) < .5) B.chimney(.44, 1.95, fine); if (fine) for (let i = 0; i < 16; i++) { const s = .2 + B.r() * .35; B.lump([(B.r() - .5) * 1.1, 0, .5 * cs, 0, .1, cs * (.3 + B.r() * 1.6)], [s * 1.4, s * .5, s], B.r() < .5 ? CORE : TILE); } }
  if (kind === 'burnt') { if (fine) { B.roof(() => false, (s, u) => hash(Math.round(u * 15) + seed, s) < .3 ? hash(u * 9, seed) : 0, true); } B.chimney(-.44, 1.6 + q(9) * .4, fine); B.bank(.7 + q(10) * .5, 1.12, fine, [q(11) - .5, .2]); }
  if (kind === 'shell') { if (q(12) < .6) B.chimney(q(13) < .5 ? -.44 : .44, .9 + q(9) * .9, fine); B.bank(1.3 + q(10) * .8, 1.45, fine, [(q(11) - .5) * .8, (q(14) - .5) * .8]); }
  if (kind === 'heap') B.bank(1.5 + q(10) * .9, 1.55, fine, [(q(11) - .5) * .6, (q(14) - .5) * .6]);
  return B.done();
}

// A house nobody has hit: walls whose windows and doors are drawn in metres by the surface below, a roof, chimneys
export function house(barn = false, chimneys = !barn) {
  const B = new Builder(3, 1), k = barn ? BARN : FRONT, D = -.6; for (const s of [1, -1]) { B.quad([-.5 * s, D, .5 * s], [.5 * s, D, .5 * s], [.5 * s, 1, .5 * s], [-.5 * s, 1, .5 * s], [0, 0, s], k); B.quad([.5 * s, D, .5 * s], [.5 * s, D, -.5 * s], [.5 * s, 1, -.5 * s], [.5 * s, 1, .5 * s], [s, 0, 0], k); B.tri([.5 * s, 1, .5 * s], [.5 * s, 1, -.5 * s], [.5 * s, 1.78, 0], [s, 0, 0], k); }
  for (const s of [1, -1]) { const pt = (x, v) => [x * s, .95 + .85 * v, .5 * s * (1 - v), .25 * x * 2 * s, .06, .32 * s * (1 - v)]; B.slab(pt(-.5, 0), pt(.5, 0), pt(.5, 1), pt(-.5, 1), TILE); } if (chimneys) for (const x of [-.44, .42]) B.chimney(x, 2.02, false); return B.done();
}
// A village church: the roofless nave, and what is left of its tower. Stone, not brick
export function churchRuin(part, seed, fine = true) {
  const tower = part === 'tower', B = new Builder(seed, 1, tower ? [7.5, 22, 7.5] : [26, 8, 11]), q = i => hash(seed * 3.3 + i, 6.1), bays = tower ? [[.36, .64, .1, .24], [.4, .6, .42, .52], [.25, .45, .72, .9], [.55, .75, .72, .9]] : Array.from({ length: 6 }, (_, i) => [(i + .5) / 6 - .032, (i + .5) / 6 + .032, .24, .82]);
  const top = tower ? (s, u) => Math.min(.99, .42 + q(1) * .2 + .38 * hash(seed, s) + (hash(Math.floor(u * 5) + s * 5, seed) - .5) * .2) : (s, u) => { const f = s % 2 ? .75 + q(s) : .35 + hash(Math.floor(u * 9) + s * 11, seed) * .8; return f; };
  for (let s = 0; s < 4; s++) B.wall(s, { top: u => top(s, u), windows: tower || s % 2 === 0 ? bays : [[.4, .6, 0, .5]], holes: [[q(s + 9), .3 + q(s + 4) * .5, 1 + q(s) * 1.4]], fine });
  if (tower) { B.bank(2.2, 1.7, fine, [.3, 0]); return B.done(); }
  for (const z of [-.2, .2]) for (let i = 0; i < 5; i++) { const x = (i + 1) / 6 - .5, h = .2 + q(i + z * 50 + 30) * .75; B.beam([x, -.05, z], [x, h, z], .7, STONE); if (i && q(i + z * 9) < .4) B.beam([x, .9, z], [x - 1 / 6, .9, z], .6, STONE); } B.bank(1.6, 1.12, fine, [(q(20) - .5), 0]); return B.done();
}

// ---------- the surfaces, painted once ----------
const S = 512;
function sheet(draw, high) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); draw(g); const d = g.getImageData(0, 0, S, S).data; for (let i = 0; i < d.length; i += 4) d[i + 3] = high ? high(d[i], d[i + 1], d[i + 2]) : (d[i] + d[i + 1] + d[i + 2]) / 3; return d; }
const specks = (g, n, cols, a, s) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const r = .6 + hash(i, 3) * s; g.fillRect(hash(i, 1) * S, hash(i, 2) * S, r, r); } g.globalAlpha = 1; };
const SHEETS = [
  g => { g.fillStyle = '#a2978a'; g.fillRect(0, 0, S, S); const h = S / 28, w = S / 9; for (let y = 0; y < 28; y++) for (let x = -1; x < 9; x++) { const v = hash((x + 9) % 9 + 3, y), u = hash(y, (x + 9) % 9 + 8); g.fillStyle = u < .1 ? `rgb(${98 + v * 28},${76 + v * 20},${68 + v * 16})` : `rgb(${140 + v * 46},${98 + v * 36},${80 + v * 32})`; g.fillRect((x + (y % 2) / 2) * w + 2, y * h + 1.5, w - 3.5, h - 3); } specks(g, 5200, ['#6d4a3c', '#c49a80', '#8d8478'], .35, 4); },
  g => { g.fillStyle = '#cfc5b2'; g.fillRect(0, 0, S, S); specks(g, 3800, ['#b7ab95', '#e0d8c8', '#a3947c'], .35, 9); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${90 + hash(i, 5) * 50},${76 + hash(i, 6) * 40},60,.13)`; g.beginPath(); g.ellipse(hash(i, 1) * S, hash(i, 2) * S, 12 + hash(i, 3) * 60, 8 + hash(i, 4) * 34, i, 0, 7); g.fill(); } g.strokeStyle = 'rgba(80,66,52,.5)'; for (let i = 0; i < 26; i++) { g.lineWidth = .7 + hash(i, 4); g.beginPath(); let x = hash(i, 7) * S, y = hash(i, 8) * S; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (hash(i, k + 9) - .5) * 50, y += hash(k, i + 9) * 30); g.stroke(); } },
  g => { g.fillStyle = '#4a4038'; g.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { const v = 34 + hash(i, 2) * 62; g.fillStyle = `rgba(${v + 9},${v + 2},${v - 6},.55)`; g.fillRect(hash(i, 1) * S - 60, hash(i, 3) * S, 60 + hash(i, 4) * 260, 1 + hash(i, 5) * 3); } },
  g => { g.fillStyle = '#6d6155'; g.fillRect(0, 0, S, S); for (let i = 0; i < 3400; i++) { const v = hash(i, 5), a = hash(i, 6) * 3.2, s = 5 + hash(i, 7) ** 2 * 26, t = hash(i, 8), b = 1.05 - .5 * (1 - i / 3400); const [r, q, p] = t < .42 ? [152 + v * 40, 118 + v * 34, 100 + v * 30] : t < .85 ? [178 + v * 40, 168 + v * 36, 150 + v * 34] : [84, 72, 62]; for (const ox of [0, S]) for (const oy of [0, S]) { const x = hash(i, 1) * S - ox + 30, y = hash(i, 2) * S - oy + 30; if (x < -40 || y < -40) continue; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(28,22,18,.55)'; g.fillRect(-s / 2 + 1.5, -s * .3 + 2.5, s + 1.5, s * .6 + 1); g.fillStyle = `rgb(${r * b},${q * b},${p * b})`; g.fillRect(-s / 2, -s * .3, s, s * .6); g.restore(); } } },
  g => { g.fillStyle = '#5b3d33'; g.fillRect(0, 0, S, S); const h = S / 10, w = S / 14; for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) { const v = hash(x + 1, y + 60), G = g.createLinearGradient(x * w, 0, (x + 1) * w, 0), k = q => `rgb(${(120 + v * 62) * q},${(84 + v * 48) * q},${(70 + v * 42) * q})`; G.addColorStop(0, k(.55)); G.addColorStop(.3, k(1.1)); G.addColorStop(.75, k(.92)); G.addColorStop(1, k(.5)); g.fillStyle = G; g.fillRect(x * w, y * h, w, h); g.fillStyle = 'rgba(24,14,10,.6)'; g.fillRect(x * w, (y + 1) * h - 4, w, 4); } specks(g, 1600, ['#6f7048', '#3f2e28', '#a88a76'], .3, 8); },
];
let art = null; const surfaces = () => { if (art) return art; const all = new Uint8Array(S * S * 4 * SHEETS.length); SHEETS.forEach((f, i) => all.set(sheet(f), S * S * 4 * i)); art = new THREE.DataArrayTexture(all, S, S, SHEETS.length); art.format = THREE.RGBAFormat; art.colorSpace = THREE.SRGBColorSpace; art.wrapS = art.wrapT = THREE.RepeatWrapping; art.minFilter = THREE.LinearMipmapLinearFilter; art.magFilter = THREE.LinearFilter; art.generateMipmaps = true; art.anisotropy = 8; art.needsUpdate = true; return art; };

const PUT = /* glsl */`attribute vec3 off; attribute float stuff; varying vec3 vM, vF, vU; flat varying vec3 vBig; flat varying float vStuff, vSeed;
  vec3 grown() { return vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); }
  float lift(float y, vec3 s) { return y > 1. ? 1. + (y - 1.) * min(1., .6 * s.z / s.y) : y; }
  vec3 inMetres(vec3 s) { return vec3(position.x, lift(position.y, s), position.z) * s + off; }\n`;
const SKIN = /* glsl */`uniform mediump sampler2DArray surfaces; varying vec3 vM, vF, vU; flat varying vec3 vBig; flat varying float vStuff, vSeed;
  float hr(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float nr(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hr(i), hr(i + vec2(1, 0)), f.x), mix(hr(i + vec2(0, 1)), hr(i + 1.), f.x), f.y); }
  float bump = 0., glass = 0.;
  // 1 inside a box of this half size, with an edge as soft as a pixel; fades out once it is smaller than one
  float inbox(vec2 p, vec2 c, vec2 h, vec2 w) { vec2 q = smoothstep(h + w, h - w, abs(p - c)); return q.x * q.y; }\n`;
export function ruinMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
    s.uniforms.surfaces = { value: surfaces() };
    s.vertexShader = s.vertexShader.replace('void main() {', PUT + 'void main() {').replace('#include <beginnormal_vertex>', 'vec3 big = grown(); vec3 objectNormal = normal * big; vF = normal; vStuff = stuff;').replace('#include <begin_vertex>', 'vM = inMetres(big); vec3 transformed = vM / big; vU = position; vBig = big; vSeed = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .311);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', SKIN + 'void main() {').replace('#include <color_fragment>', /* glsl */`
#ifdef USE_COLOR
      vec3 tint = vColor.rgb;
#else
      vec3 tint = vec3(1.);   // a kind of ruin of which none stands here has no colours, and is still made ready
#endif
      float k = floor(vStuff + .5); vec3 an = abs(vF); vec2 uv = an.y > .75 ? vM.xz : an.x > an.z ? vM.zy : vM.xy; uv += vSeed * 7.; float away = length(vViewPosition);
      float big = nr(uv * .55 + vSeed * 31.) * .6 + nr(uv * 1.7) * .4, streak = nr(vec2(uv.x * 1.9, uv.y * .22 + vSeed * 9.)); vec3 c; float h;
      if (k > 6.5) { vec4 b = texture(surfaces, vec3(uv / 2.1, 0.)), p = texture(surfaces, vec3(uv / 3.3, 1.)); bool side = an.x > an.z; float len = side ? vBig.z : vBig.x, x = ((side ? vU.z : vU.x) + .5) * len, floors = max(1., floor(vBig.y / 2.75)), rise = vBig.y / floors, bays = max(1., floor(len / 2.7)), wide = len / bays, y = vM.y, lv = floor(y / rise), bay = floor(x / wide);
        float lime = k > 7.5 ? .25 : .5; lime = smoothstep(.47, .54, big * .5 + vSeed - .02 + (lime - .5)); c = mix(mix(b.rgb, vec3(b.a), .3) * mix(vec3(1.), tint * 1.35, .55), p.rgb * tint * 1.2, lime); h = mix(b.a * .5, .55 + p.a * .1, lime); vec2 q = vec2(x - (bay + .5) * wide, y - lv * rise), w = vec2(fwidth(x), fwidth(y)) * .7 + .004; float who = hr(vec2(bay + vSeed * 57., lv + 3.));
        if (vU.y < 1. && vU.y > 0.) { if (k < 7.5) { bool door = !side && lv < .5 && bay == floor(bays * .5); float on = side ? step(.55, vSeed + who * .3) : 1.; vec2 mid = door ? vec2(0., 1.05) : vec2(0., rise * .55), hs = door ? vec2(.5, 1.05) : vec2(.47, min(.78, rise * .27)); float open = inbox(q, mid, hs, w) * on, frame = inbox(q, mid, hs + .11, w) * on - open; vec3 paint = vSeed < .3 ? vec3(.07, .11, .095) : vSeed < .6 ? vec3(.3, .28, .24) : vec3(.11, .07, .05);
              c = mix(c, vec3(.55, .51, .44), frame * .8); if (!door && who > .15) c = mix(c, paint, (inbox(q, mid + vec2(hs.x + .28, 0.), vec2(.23, hs.y), w) + inbox(q, mid - vec2(hs.x + .28, 0.), vec2(.23, hs.y), w)) * on * step(1.1, wide * .5 - .1)); float bars = max(1. - smoothstep(.02, .03 + w.x, abs(q.x)), 1. - smoothstep(.02, .03 + w.y, abs(q.y - mid.y - .2))); vec3 pane = door ? paint * .8 : mix(vec3(.035, .04, .045), vec3(.5, .47, .4), bars * .8 + step(.8, who) * .35); c = mix(c, pane, open); glass = door ? 0. : open * (1. - bars); h = mix(h, .2, open); }
          else { float d = inbox(vec2(x - len * .4, y), vec2(0., 1.5), vec2(1.5, 1.5), w) * (side ? 0. : 1.); c = mix(c, texture(surfaces, vec3(vec2(y, x) / 1.6, 2.)).rgb * 1.5, d); }
          c *= 1. - .3 * smoothstep(.3, .0, vBig.y - y); }
        c *= mix(1., .45, smoothstep(.62, .5, y) * step(.4, vSeed)) * (.82 + big * .36); float drip = nr(vec2(uv.x * 2.3, uv.y * .3)); c *= 1. - .3 * smoothstep(.55, .9, drip); }
      else if (k > 5.5) { vec4 b = texture(surfaces, vec3(uv / vec2(4.6, 7.5), 0.)), p = texture(surfaces, vec3(uv / 3.3, 1.)); c = mix(vec3(b.a), p.rgb, .5) * tint * 1.55; h = b.a * .5; }
      else if (k < .5 || k > 4.5) { vec4 b = texture(surfaces, vec3(uv / 2.1, 0.)); c = mix(b.rgb, vec3(b.a), .25) * mix(vec3(1.), tint * 1.4, .4); h = b.a * .5;
        if (k < .5) { vec4 p = texture(surfaces, vec3(uv / 3.3, 1.)); float on = smoothstep(.46, .53, big + (vSeed - .5) * .5 - b.a * .1); c = mix(c, p.rgb * tint * 1.25, on); h = mix(h, .55 + p.a * .15, on); c *= 1. - .35 * smoothstep(1.2, .0, vM.y); }
        else c = mix(c, vec3(.42, .36, .3), .28); }
      else if (k < 1.5) { vec4 p = texture(surfaces, vec3(uv / 3.3, 1.)), b = texture(surfaces, vec3(uv / 2.1, 0.)); float on = smoothstep(.36, .43, big), room = hr(floor(vec2(vSeed * 91., vM.y / 3.1))); vec3 paper = room < .3 ? vec3(.62, .68, .66) : room < .55 ? vec3(.82, .68, .55) : vec3(.86, .82, .72); c = mix(b.rgb * .8, p.rgb * paper, on); h = mix(b.a * .5, .6, on); }
      else if (k < 2.5) { vec4 b = texture(surfaces, vec3(uv / 1.6, 2.)); c = b.rgb * (.7 + vSeed * .6); h = b.a * .4; }
      else if (k < 3.5) { vec4 b = texture(surfaces, vec3(uv / 3.6, 3.)), b2 = texture(surfaces, vec3(mat2(.8, .6, -.6, .8) * uv / 6.1, 3.)); c = mix(b.rgb, b2.rgb, .35) * mix(vec3(1.), tint, .3) * (.72 + big * .6); c = mix(c, vec3(dot(c, vec3(.33))) * vec3(1.06, 1., .9), .4); h = b.a; c = mix(c, vec3(.16, .17, .075), smoothstep(.62, .8, nr(uv * .8 + 5.)) * .45); }
      else { vec4 b = texture(surfaces, vec3(uv / vec2(3.1, 2.), 4.)); float w = hr(vec2(vSeed * 113., 2.)); vec3 pal = w < .34 ? vec3(.34, .155, .1) : w < .56 ? vec3(.29, .19, .145) : w < .84 ? vec3(.15, .16, .18) : vec3(.2, .15, .115); c = pal * (.9 + (vSeed - .5) * .5) * (.25 + b.a * 1.75) * (.75 + big * .5); c = mix(c, vec3(.2, .21, .1), smoothstep(.6, .85, nr(uv * .5 + 9.)) * .4); h = b.a * .7; }
      if (k < 1.5) { float soot = smoothstep(.55, .85, streak) * step(.45, vSeed); c *= 1. - soot * .62; }
      diffuseColor.rgb = c; bump = h * smoothstep(110., 25., away);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .2, glass);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec3 g = sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2) * .03; normal = normalize(abs(det) * normal - g); }`);
  }; m.customProgramCacheKey = () => 'ruin'; return m;
}
export function ruinShadow() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', PUT + 'void main() {').replace('#include <begin_vertex>', 'vec3 big = grown(); vM = inMetres(big); vF = vU = vBig = vec3(0.); vStuff = 0.; vSeed = 0.; vec3 transformed = vM / big;'); }; m.customProgramCacheKey = () => 'ruin'; return m; }

/* Swaps the plain ruins near you for the finely broken ones, a few hundred at a time.
   Every plain ruin keeps its place in its own mesh; while its fine twin stands, it is shrunk to nothing */
export class Close {
  constructor(home, far, material, shadow, stand, reach = 520, most = 420) {
    this.far = far; this.stand = stand; this.reach = reach; this.most = most; this.at = null; this.made = -1; this.now = []; this.grid = new Map(); this.O = new THREE.Object3D(); this.wait = 0;
    this.near = far.map(({ fine, I }) => { const m = new THREE.InstancedMesh(fine, material, Math.max(1, Math.min(most, I.count))); m.setColorAt(0, new THREE.Color()); m.count = 0; m.frustumCulled = false; m.customDepthMaterial = shadow; home.add(m); return m; });
    far.forEach(({ list }, k) => list.forEach((h, i) => { const id = Math.floor(h.n / 250) + ':' + Math.floor(h.e / 250); (this.grid.get(id) || this.grid.set(id, []).get(id)).push([h, k, i]); }));
  }
  update(n, e, made) {
    this.wait--; if (this.at && Math.hypot(this.at[0] - n, this.at[1] - e) < 90 && (made === this.made || this.wait > 0)) return; this.at = [n, e]; this.made = made; this.wait = 40;
    const got = [], R = Math.ceil(this.reach / 250), a = Math.floor(n / 250), b = Math.floor(e / 250), O = this.O, C = this.c ||= new THREE.Color(), dirty = new Set(); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const q of this.grid.get((a + i) + ':' + (b + j)) || []) { const d = Math.hypot(q[0].n - n, q[0].e - e); if (d < this.reach) got.push([d, ...q]); }
    if (got.length > this.most) { got.sort((x, y) => x[0] - y[0]); got.length = this.most; }
    const was = this.now; for (const q of was) q[1].close = false; for (const q of got) q[1].close = true;
    const set = (k, h, i) => { O.rotation.set(0, 0, 0); this.stand(O, h); O.updateMatrix(); this.far[k].I.setMatrixAt(i, O.matrix); dirty.add(this.far[k].I); }; for (const [, h, k, i] of was) if (!h.close) set(k, h, i); for (const m of this.near) m.count = 0;
    for (const [, h, k, i] of got) { const m = this.near[k]; if (m.count >= m.instanceMatrix.count) { h.close = false; set(k, h, i); continue; } h.close = false; O.rotation.set(0, 0, 0); this.stand(O, h); O.updateMatrix(); h.close = true; m.setMatrixAt(m.count, O.matrix); this.far[k].I.getColorAt(i, C); m.setColorAt(m.count++, C); set(k, h, i); }
    for (const I of dirty) I.instanceMatrix.needsUpdate = true; for (const m of this.near) if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.now = got;
  }
}
