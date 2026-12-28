// Which crop stands in which field, and where the shell holes are: pure numbers and flat colours, so that the painter in land-worker.js can use them too
import { hash, noise, SIZE, front, scar, belt, torn, PIT, pit, FIELDS, FL, OLD, waste } from './country.js';
import { CROPS as SUMMER } from './flanders/shore.js';
export const F = 470, blocks = size => Math.ceil(size / 2 / F) + 2, G = blocks(SIZE), WIDE = 20;                  // block size in metres, blocks each side of the middle, points kept for each block
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), pack = c => { const [r, g, b] = c.map(v => Math.max(0, Math.min(255, Math.round(v)))); return r * 65536 + g * 256 + b; }, css = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
// April 1917. Layer in the close-up pictures, share under leaf, how common, colours of leaf and earth. Which field holds what is invented
export const LOAM = ['#6f5b44', '#64513b', '#7a6750', '#8a785e', '#5b4a37'].map(rgb), WEEDS = rgb('#726e50');
export const CROPS = (FL && !FL.DRY ? SUMMER : FL?.CROPS || [
  { layer: 0, cover: .86, odds: .2, leaf: ['#667040', '#5d6c3b', '#717545'] },             // pasture and clover
  { layer: 1, cover: .66, odds: .27, leaf: ['#5f7a3a', '#6a8040', '#54703a'] },            // winter wheat, a hand high
  { layer: 2, cover: 0, odds: .23, leaf: ['#8b8060'] },                                    // fresh plough
  { layer: 3, cover: .3, odds: .16, leaf: ['#a0935f', '#aa9b6c'] },                        // last year's stubble
  { layer: 0, cover: .86, odds: .14, leaf: ['#7a7553', '#857d5e', '#706e4e'] },            // left to weeds
]).map(c => ({ ...c, leaf: c.leaf.map(rgb) }));
// The flying fields are turf, kept short: no rows, no strips. Half their size north and east, and how round the corners are
export const TURF = { leaf: rgb('#63703e'), earth: rgb('#6f6046'), half: [310, 430], round: 60 }, vec = c => `vec3(${c.map(v => ((v / 255) ** 2.2).toFixed(4)).join(', ')})`;
const corner = (i, j) => [(j + (hash(i, j) - .5) * .62) * F, (i + (hash(j, i + 40) - .5) * .62) * F], mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// One block of country: its corners, and the long strips it is cut into
export const block = (() => { const kept = new Map(); return (i, j) => {
  const key = i * 4096 + j; let k = kept.get(key); if (k) return k; const A = corner(i, j), B = corner(i + 1, j), C = corner(i + 1, j + 1), D = corner(i, j + 1), turn = noise(i / 3.3 + 20, j / 3.3) > .5, m = 3 + Math.floor(hash(i + 7, j) * hash(j, i + 3) * 13), strips = []; let t = 0;
  // near the lines nobody has sown for two years: the fields run together under weeds
  const n = (A[0] + C[0]) / 2, e = (A[1] + C[1]) / 2, wild = Math.max(waste(n, e) * 1.3, 0, Math.min(1, 1.25 - belt(n, e) / (1500 + 3200 * torn(n))));
  for (let q = 0; q < m; q++) {
    const u = q === m - 1 ? 1 : t + (1 - t) / (m - q) * (.55 + hash(i * 17 + q, j) * .9), s = hash(i * 13 + q, j * 7 + 5), v = hash(j * 11 + q, i * 3 + 2); let o = hash(i * 5 + q, j * 9 + 1), c = 0; while (c < CROPS.length - 1 && (o -= CROPS[c].odds) > 0) c++; if (hash(q + i, j * 3) < wild * 1.1) c = 4;
    const K = CROPS[c], tone = .9 + v * .2, earth = blend(LOAM[Math.floor(s * LOAM.length)], LOAM[0], wild * .5).map(x => x * tone), leaf = blend(K.leaf[Math.floor(v * K.leaf.length)], WEEDS, wild * .75).map(x => x * (.92 + s * .16)); strips.push({ from: t, to: u, layer: K.layer, seed: s * .98, earth, leaf, mean: blend(earth, leaf, K.cover) }); t = u;
  }
  k = { A, B, C, D, turn, strips }; kept.set(key, k); return k;
}; })();

// How far the edges of the fields are pushed about, so that they are not ruled with a ruler: the same sum as in the shader below
export const wobble = (() => { const fr = x => x - Math.floor(x), hs = (x, y) => { let a = fr(x * .1031), b = fr(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }, ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
  return (n, e) => [(ns(n / 17 + 40, e / 17 + 40) - .5) * 3.4 + (ns(n / 4.1, e / 4.1) - .5) * .9, (ns(e / 17, n / 17) - .5) * 3.4 + (ns(e / 4.1 + 9, n / 4.1 + 9) - .5) * .9]; })();
// The flying fields as flat colour. Drawn again after the roads: the surveyed road past Filescamp would run across the grass, because the field's exact outline is not known
export function turf(g, X, Y) {
  g.globalAlpha = 1;
  g.fillStyle = css(blend(TURF.earth, TURF.leaf, .86)); for (const [n, e] of Object.values(FIELDS)) { const [h, w] = TURF.half, k = X(1) - X(0); g.beginPath(); g.roundRect(X(e - w), Y(n + h), w * 2 * k, h * 2 * k, TURF.round * k); g.fill(); }
}
// The same fields as flat colour, for the pictures seen from far off
export function* paintFields(g, X, Y, n0, e0, size) {
  for (let j = Math.floor(n0 / F) - 1; j <= (n0 + size) / F + 1; j++, yield) for (let i = Math.floor(e0 / F) - 1; i <= (e0 + size) / F + 1; i++) {
    const { A, B, C, D, turn, strips } = block(i, j), [a, b, c, d] = turn ? [A, B, C, D] : [B, C, D, A];
    for (const s of strips) { g.fillStyle = g.strokeStyle = css(s.mean); g.lineWidth = 1; g.beginPath(); [mixp(a, b, s.from), mixp(a, b, s.to), mixp(d, c, s.to), mixp(d, c, s.from)].forEach(([n, e], z) => z ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))); g.closePath(); g.fill(); g.stroke(); }
  }
  turf(g, X, Y);
}
// Shell holes for the part of the front being fought over: place in their square, size, and whether they hold water
export const ROWS = 1024, ACROSS = 320;
// Work in pieces (pieces.js): the numbers for the holes round a place, and the row they begin with
export function* holes(n, e = front(n)) {
  const line = Math.abs(e - scar(n)) < Math.abs(e - front(n)) ? scar : front;          // the belt you are nearer to
  const d = new Uint8Array((ACROSS + 1) * ROWS * 4), i0 = Math.floor(n / PIT) - ROWS / 2; for (let i = 0; i < ROWS; i++) { if (!(i & 7)) yield; const m = (i + i0) * PIT, f = line(m), j0 = Math.floor((OLD ? Math.max(Math.min(e, Math.max(f, OLD.to(m)) - 1200), Math.min(f, OLD.from(m) + 1200)) : f) / PIT) - ACROSS / 2, r = i * (ACROSS + 1) * 4; d[r] = (j0 + 32768) >> 8; d[r + 1] = (j0 + 32768) & 255; for (let j = 0; j < ACROSS; j++) { const p = pit(i + i0, j + j0); if (!p) continue; const o = r + (j + 1) * 4; d[o] = (p.e / PIT - j - j0) * 255; d[o + 1] = (p.n / PIT - i - i0) * 255; d[o + 2] = Math.min(255, p.r * 28); d[o + 3] = p.wet ? 255 : 128; } } return [d, i0];
}
