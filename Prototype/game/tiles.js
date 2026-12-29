// Makes one tile of ground: 257 x 257 heights in centimetres above -100 m. Starts from measured heights if they are on
// disk, otherwise from the modelled country, then digs the trenches and shell holes into it. No graphics, so it runs in a worker.
import { grid, CELL, SIZE, noise, front, scar, belt, torn, WORKS, works, sap, rear, place, saps, gap, lean, PIT, pit, RIVERS, FIELDS, FL, seaward, flooded, beach, inPond } from './country.js';
import { thin } from './thin.js';
import { levelOf, agree, shoreline, meet } from './pools.js';
export const FULL = 257, sizeOf = k => 128 * 2 ** k;
const M = SIZE / CELL + 1, cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function smooth(g, n, e) { // the 125 m country, rounded so that it has no creases
  const u = Math.max(0, Math.min(M - 1.001, (e + SIZE / 2) / CELL)), v = Math.max(0, Math.min(M - 1.001, (SIZE / 2 - n) / CELL)), i = Math.floor(u), j = Math.floor(v), x = u - i, y = v - j, I = [Math.max(0, i - 1), i, i + 1, Math.min(M - 1, i + 2)], r = q => { const o = Math.max(0, Math.min(M - 1, q)) * M; return cub(g[o + I[0]], g[o + I[1]], g[o + I[2]], g[o + I[3]], x); };
  return cub(r(j - 1), r(j), r(j + 1), r(j + 2), y);
}
// Is there anything finer than 4 m to see here? The front, or a rear trench line
const B = rear.flatMap(t => t.lines.map(l => l.filter((_, i) => i % 12 === 0)));
export function rich(k, i, j) { const S = sizeOf(k), n = (j + .5) * S, e = (i + .5) * S, R = S * .75; for (let q = -1; q <= 1; q++) if (belt(n + q * S / 2, e) < 1300 + R) return true; if (k < 1) return false; for (const l of B) for (const [a, b] of l) if (Math.abs(a - n) < R + 420 && Math.abs(b - e) < R + 420) return true; return false; }

export async function makeTile(k, i, j, base, measured) {
  let mark = null; const S = sizeOf(k), c = S / 256, z = new Float32Array(FULL * FULL), north = (j + 1) * S, west = i * S;
  if (measured) { const h = await (FL && !k ? halved(base, i, j) : surveyed(base, k, i, j)); if (!h) return null; const F = FL ? [] : mown(S, c, north, west); for (const [o, t, y] of F) h[o] = Math.round(h[o] + (Math.max(0, (y + 100) * 100) - h[o]) * t); if (k > 3 && !FL) return h; for (let o = 0; o < z.length; o++) z[o] = h[o] / 100 - 100; }
  else { const g = grid(); for (let y = 0, o = 0; y < FULL; y++) { const n = north - y * c; for (let x = 0; x < FULL; x++, o++) { const e = west + x * c; z[o] = Math.abs(n) < SIZE / 2 && Math.abs(e) < SIZE / 2 ? smooth(g, n, e) + (noise(n / 47, e / 47) - .5) * .7 : smooth(g, n, e); } } if (FL && !FL.DRY) dunes(z, S, c, north, west); }
  if (measured && FL && !FL.DRY) sand(z, S, c, north, west);
  if (k < 4) { const wet = banks(S, c, north, west), was = wet.length ? z.slice() : null; mark = new Int8Array(FULL * FULL); dig(z, k, S, c, north, west, mark); for (const [o, t] of wet) { z[o] += (was[o] - z[o]) * t; mark[o] *= 1 - t; } }
  if (FL && !FL.DRY) drown(z, mark, S, c, north, west, measured);
  if (FL?.LEVEL && k < 5) await still(z, mark, S, c, north, west, base, measured);
  const h = new Uint16Array(FULL * FULL); for (let o = 0; o < h.length; o++) h[o] = Math.max(0, Math.min(65535, Math.round((z[o] + 100) * 100))); if (mark) h.mark = mark; return h;
}
async function surveyed(base, k, i, j) { const r = await fetch(`${base}${k}/${i}/${j}.bin`); if (!r.ok) return null; const b = await r.arrayBuffer(); return b.byteLength === FULL * FULL * 2 ? new Uint16Array(b) : null; }
// The moat of Ypres: every stretch lies at one level, asked of the same heights whichever tile is being made, so that neighbours agree
let levels = null;
function pooled(base, measured) {
  return levels ||= (async () => {
    const g = measured ? null : grid(), S = sizeOf(3), c = S / 256, got = new Map(), all = [];
    for (const q of FL.PONDS) {
      if (measured) for (let i = Math.floor(q.e0 / S); i <= Math.floor(q.e1 / S); i++) for (let j = Math.floor(q.n0 / S); j <= Math.floor(q.n1 / S); j++) if (!got.has(i + ',' + j)) got.set(i + ',' + j, await surveyed(base, 3, i, j));
      all.push(levelOf(q, inPond, (n, e) => { if (g) return smooth(g, n, e); const i = Math.floor(e / S), j = Math.floor(n / S), h = got.get(i + ',' + j); return h ? h[Math.round(((j + 1) * S - n) / c) * FULL + Math.round((e - i * S) / c)] / 100 - 100 : null; }));
    }
    return agree(FL.PONDS, all);
  })().catch(e => { levels = null; throw e; });
}
async function still(z, mark, S, c, north, west, base, measured) {
  const near = new Map(); let all = null;
  for (const [i, q] of FL.PONDS.entries()) for (const [o, d] of shoreline(q, S, c, north, west, FULL)) { all ||= await pooled(base, measured); if (all[i] === null) break; if (!(near.get(o)?.[0] <= d)) near.set(o, [d, all[i]]); }
  for (const [o, [d, l]] of near) { z[o] = meet(z[o], l, d); if (mark && d < 4) mark[o] = 0; }
}
// Flanders is measured every metre. Where trenches need a point every half metre, the ones between are the mean of their neighbours
async function halved(base, i, j) {
  const a = await surveyed(base, 1, i >> 1, j >> 1); if (!a) return null; const h = new Uint16Array(FULL * FULL), x0 = (i & 1) * 128, y0 = (1 - (j & 1)) * 128;
  for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) { const p = (y0 + (y >> 1)) * FULL + x0 + (x >> 1), r = x & 1, d = (y & 1) * FULL; h[o] = Math.round((a[p] + a[p + r] + a[p + d] + a[p + d + r]) / 4); } return h;
}
// Flanders: the belt of dunes, on modelled ground only
function dunes(z, S, c, north, west) {
  if (Math.min(seaward(north - S, west), seaward(north - S, west + S)) > 0 || Math.max(seaward(north, west), seaward(north, west + S)) < -1600) return;
  for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) z[o] += FL.dune(noise, -seaward(north - y * c, west + x * c), north - y * c, west + x * c);
}
// The beach of today has furrows and driven tracks in it: from the sea to the first dunes it becomes one even slope
function sand(z, S, c, north, west) {
  if (Math.max(seaward(north, west), seaward(north, west + S / 2), seaward(north, west + S)) < -300) return;
  for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) { const d = -seaward(north - y * c, west + x * c); if (d < 0 || d > 150) continue; const t = Math.min(1, (150 - d) / 60); z[o] += (.9 + d * .02 - z[o]) * t * t * (3 - 2 * t); }
}
// The sea and the floods lie level, whatever was dug or measured there, and the beach runs down to the one.
// Where the ground is measured, the sea walls of today are cut down to a slope of 6 in 100
function drown(z, mark, S, c, north, west, measured) {
  const RAMP = measured ? 260 : 80, look = Math.min(256, Math.max(1, Math.ceil(S / 250))); let sea = false; for (let q = 0; q <= look && !sea; q++) sea = seaward(north, west + S * q / look) > -RAMP - 150;          // the shore bends between the corners of a tile
  const ring = FL.flooding(place).some(({ box: [a, b, u, v] }) => north > a && north - S < b && west < v && west + S > u); if (!sea && !ring) return;
  for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) {
    const n = north - y * c, e = west + x * c, d = sea ? -seaward(n, e) : 1e9; if (measured && d < RAMP) z[o] = Math.min(z[o], 1.5 + Math.max(0, d) * .06); if (d < 80) { const t = Math.max(0, d / 80); z[o] = FL.SEA + (Math.max(z[o], .9) - FL.SEA) * t * t * (3 - 2 * t); if (mark) mark[o] *= t; continue; }
    if (ring) { const w = flooded(n, e); if (w > -14) { const t = Math.min(1, (w + 14) / 14); z[o] += (FL.POLDER - z[o]) * t; if (mark) mark[o] *= 1 - t; } }
  }
}
// The flying field at La Brayelle was open grass. The heights measured there today hold ditches up to 2.7 m deep and banks of 2 m made after the war, one of them 15 m from where you start.
// So the field lies on an even surface fitted to the measured heights (powers of the distance from its middle, in units of 500 m), and runs into them over 130 m round its edge.
// Filescamp keeps the measured heights: it lies on a real slope and has no such ditches
const EVEN = { brayelle: [31.0193, -3.3313, .693, .4351, .0044, -.0883, 1.5379, 1.0963, -1.5088, -2.1477, -.0438, -1.5203, .6732, .6326, 1.8493] };
export function even(name, n, e) { const u = (n - FIELDS[name][0]) / 500, v = (e - FIELDS[name][1]) / 500; let y = 0, q = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) y += EVEN[name][q++] * u ** i * v ** j; return y; }
// Points of a tile that lie on such a field: [point, share, height]
function mown(S, c, north, west) {
  const out = [], H = [330, 450], EDGE = 130; if (!FL) for (const name in EVEN) { const [N, E] = FIELDS[name], y0 = Math.max(0, Math.ceil((north - N - H[0] - EDGE) / c)), y1 = Math.min(256, Math.floor((north - N + H[0] + EDGE) / c)), x0 = Math.max(0, Math.ceil((E - H[1] - EDGE - west) / c)), x1 = Math.min(256, Math.floor((E + H[1] + EDGE - west) / c));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const n = north - y * c, e = west + x * c, d = Math.hypot(Math.max(0, Math.abs(n - N) - H[0]), Math.max(0, Math.abs(e - E) - H[1])) / EDGE; if (d < 1) out.push([y * FULL + x, 1 - d * d * (3 - 2 * d), even(name, n, e)]); } } return out;
}
// Points on a river and its banks, where nothing is dug: [point, share]
function banks(S, c, north, west) {
  const best = new Map(); for (const r of RIVERS) { const p = r.bank, W = Math.max(r.w, 9) / 2 + 1, R = W + 5; for (let q = 1; q < p.length; q++) { const [a, b] = [p[q - 1], p[q]], n0 = Math.min(a[0], b[0]) - R, n1 = Math.max(a[0], b[0]) + R, e0 = Math.min(a[1], b[1]) - R, e1 = Math.max(a[1], b[1]) + R; if (n1 < north - S || n0 > north || e1 < west || e0 > west + S) continue; const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y || 1;
    for (let v = Math.max(0, Math.ceil((north - n1) / c)); v <= Math.min(256, (north - n0) / c); v++) for (let u = Math.max(0, Math.ceil((e0 - west) / c)); u <= Math.min(256, (e1 - west) / c); u++) { const n = north - v * c, e = west + u * c, t = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / L)), d = Math.hypot(n - a[0] - x * t, e - a[1] - y * t), s = Math.min(1, (R - d) / 5), o = v * FULL + u; if (s > (best.get(o) || 0)) best.set(o, s); } } } return [...best];
}
// mark: what the digging left at each point, for the colour of the ground. Above 0, thrown-up earth; below 0, trodden mud; -127, standing water
function dig(z, k, S, c, north, west, mark) {
  const box = (n0, n1, e0, e1, f) => { const y0 = Math.max(0, Math.ceil((north - n1) / c)), y1 = Math.min(256, Math.floor((north - n0) / c)), x0 = Math.max(0, Math.ceil((e0 - west) / c)), x1 = Math.min(256, Math.floor((e1 - west) / c)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) f(y * FULL + x, north - y * c, west + x * c); };
  // shell holes: a bowl with a low lip of thrown earth
  const s0 = Math.floor((north - S) / PIT) - 1, s1 = Math.floor(north / PIT) + 1, t0 = Math.floor(west / PIT) - 1, t1 = Math.floor((west + S) / PIT) + 1; let near = false, holed = false; for (let q = 0; q <= 4; q++) for (const line of [front, scar]) { const m = north - S * q / 4, f = line(m), w = 2600 * lean(m); if (f > west - w && f < west + S + w) { holed = true; if (line === front) near = true; } }
  if (holed) for (let a = s0; a <= s1; a++) for (let b = t0; b <= t1; b++) { const p = pit(a, b); if (!p || p.r < c * .9) continue; const R = p.r * 2.05, deep = Math.min(2.6, p.r * .5); box(p.n - R, p.n + R, p.e - R, p.e + R, (o, n, e) => { const turn = Math.atan2(n - p.n, e - p.e) + p.r * 9, d = Math.hypot(n - p.n, e - p.e) / p.r / (1 + .13 * Math.sin(turn * 2) + .08 * Math.sin(turn * 3 + 2)); if (d < 1) { const pool = p.wet && p.r > 2 && d < .62; z[o] -= deep * (1 - (pool ? .384 : d * d)) - deep * .18 * d; mark[o] = pool ? -127 : 84 * d - 60; } else if (d < 1.7) { z[o] += deep * .18 * (1.7 - d) / .7; mark[o] = Math.max(mark[o], 100 * (1.7 - d) / .7); } }); }
  if (c > 2) return; const W = Math.max(1.15, c * .75), lip = W + 2.6, depth = c > 1 ? 1.2 : 2;
  const cut = new Float32Array(FULL * FULL).fill(99), run = p => { for (let q = 1; q < p.length; q++) { const [a, b] = [p[q - 1], p[q]], n0 = Math.min(a[0], b[0]) - lip, n1 = Math.max(a[0], b[0]) + lip, e0 = Math.min(a[1], b[1]) - lip, e1 = Math.max(a[1], b[1]) + lip; if (n1 < north - S || n0 > north || e1 < west || e0 > west + S) continue; const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y || 1; box(n0, n1, e0, e1, (o, n, e) => { const t = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / L)), d = Math.hypot(n - a[0] - x * t, e - a[1] - y * t); if (d < cut[o]) cut[o] = d; }); } };
  if (near) { for (const o of WORKS) run(works(o, north - S, north)); const [q0, q1] = saps(north - S, north); for (let q = q0; q <= q1; q++) run(sap(q)); }
  for (const t of rear) for (const l of t.lines) run(l);
  // on the open beach no trench lasts: it peters out where the sand begins
  if (FL && !FL.DRY && seaward(north, west + S / 2) > -400 - S) for (let y = 0, o = 0; y < FULL; y++) for (let x = 0; x < FULL; x++, o++) if (cut[o] < lip && beach(north - y * c, west + x * c)) cut[o] = 99;
  for (let o = 0; o < z.length; o++) { const d = cut[o]; if (d < W) { z[o] -= depth * Math.min(1, (W - d) / (W * .3)); mark[o] = -80; } else if (d < lip) { const q = Math.sin((d - W) / (lip - W) * Math.PI); z[o] += .55 * q; mark[o] = Math.max(mark[o] < -100 ? 0 : mark[o], 50 + 77 * q); } }
}

// Vertex positions and normals for a tile, thinned by `st`, with a skirt round the edge
export const rimOf = m => { const r = []; for (let x = 0; x < m; x++) r.push(x); for (let y = 1; y < m; y++) r.push(y * m + m - 1); for (let x = m - 2; x >= 0; x--) r.push((m - 1) * m + x); for (let y = m - 2; y > 0; y--) r.push(y * m); return r; };
export function meshOf(h, k, st) {
  const S = sizeOf(k), m = 256 / st + 1, c = S / 256 * st, rim = rimOf(m), N = m * m + rim.length, P = new Float32Array(N * 3), Q = new Int8Array(N * 4), drop = Math.max(6, S / 60), lift = k < 4 ? 1.25 : 2.4; let lo = 1e9, hi = -1e9;
  for (let y = 0, o = 0; y < m; y++) for (let x = 0; x < m; x++, o++) {
    const g = y * st * FULL + x * st, z = h[g] / 100 - 100; if (z < lo) lo = z; if (z > hi) hi = z; P[o * 3] = x * c; P[o * 3 + 1] = z; P[o * 3 + 2] = y * c;
    const xl = x ? g - st : g, xr = x < m - 1 ? g + st : g, yu = y ? g - st * FULL : g, yd = y < m - 1 ? g + st * FULL : g, dx = (h[xl] - h[xr]) / 100 * lift / (c * (xr - xl) / st), dz = (h[yu] - h[yd]) / 100 * lift / (c * (yd - yu) / st / FULL), L = 127 / Math.hypot(dx, 1, dz); Q[o * 4] = dx * L; Q[o * 4 + 1] = L; Q[o * 4 + 2] = dz * L; if (h.mark) Q[o * 4 + 3] = st > 2 ? Math.max(-80, h.mark[g]) : h.mark[g];          // the coarsest setting is too rough to show pools
  }
  if (FL) return thinned(P, Q, m, k, rim, drop, lo, hi);
  // the hem runs outwards under the next tile, so no hairline of sky shows between them
  for (let i = 0; i < rim.length; i++) { const o = m * m + i, r = rim[i]; const x = r % m, y = (r - x) / m, out = drop * .35; P[o * 3] = P[r * 3] + (x ? x === m - 1 ? out : 0 : -out); P[o * 3 + 1] = P[r * 3 + 1] - drop; P[o * 3 + 2] = P[r * 3 + 2] + (y ? y === m - 1 ? out : 0 : -out); for (let q = 0; q < 4; q++) Q[o * 4 + q] = Q[r * 4 + q]; } return { P, Q, lo: lo - drop, hi };
}
// Flanders is flat: only the points that show are drawn, each tile with triangles of its own, and the hem hangs from the points that are left on its rim
function thinned(P, Q, m, k, rim, drop, lo, hi) {
  const { kept, tris, name } = thin(P, Q, m, k), edge = rim.filter(o => name[o] >= 0), n = kept.length, N = n + edge.length, p = new Float32Array(N * 3), q = new Int8Array(N * 4), out = drop * .35, ix = new (N < 65536 ? Uint16Array : Uint32Array)(tris.length + edge.length * 6);
  kept.forEach((o, i) => { for (let a = 0; a < 3; a++) p[i * 3 + a] = P[o * 3 + a]; for (let a = 0; a < 4; a++) q[i * 4 + a] = Q[o * 4 + a]; }); ix.set(tris);
  edge.forEach((r, i) => { const o = n + i, x = r % m, y = (r - x) / m, a = name[r], b = name[edge[(i + 1) % edge.length]], d = n + (i + 1) % edge.length; p[o * 3] = P[r * 3] + (x ? x === m - 1 ? out : 0 : -out); p[o * 3 + 1] = P[r * 3 + 1] - drop; p[o * 3 + 2] = P[r * 3 + 2] + (y ? y === m - 1 ? out : 0 : -out); for (let u = 0; u < 4; u++) q[o * 4 + u] = Q[r * 4 + u]; ix.set([a, b, o, b, d, o], tris.length + i * 6); });
  return { P: p, Q: q, ix, lo: lo - drop, hi };
}
