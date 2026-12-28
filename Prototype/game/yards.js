// What lies between the houses: paved streets, kitchen gardens, grass plots and yards. Seen from low over a town, this is most of the picture.
// Which plot has what is invented; the streets and houses it fits between are surveyed.
import { weathered } from './wet.js';
import * as THREE from 'three';
import { canvas } from './models.js';
import { hash, height } from './country.js';
import { whole } from './pieces.js';

export const soft = (g, w, h, m) => { g.globalCompositeOperation = 'destination-out'; for (const [x0, y0, x1, y1, x, y, a, b] of [[0, 0, m, 0, 0, 0, m, h], [w, 0, w - m, 0, w - m, 0, m, h], [0, 0, 0, m, 0, 0, w, m], [0, h, 0, h - m, 0, h - m, w, m]]) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x, y, a, b); } g.globalCompositeOperation = 'source-over'; };
export const speck = (g, w, h, n, cols, a, s) => { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; const r = .6 + hash(i, 3) * s; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, r, r); } g.globalAlpha = 1; };
const PICTURE = {
  // Setts about 16 cm across, hollowed and muddied where wheels run, earth and grass along the sides instead of a ruled kerb
  street: () => canvas(512, 512, g => {
    g.fillStyle = '#7d7566'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 64; y++) for (let x = -1; x < 50; x++) { const v = 108 + hash(x + 90, y) * 40 | 0, w = 9 + hash(x, y + 40) * 1.6; g.fillStyle = `rgb(${v + 7},${v},${v - 13})`; g.fillRect(x * 10.6 + (y & 1) * 5.3, y * 8, w, 6.9); }
    for (const [x, w, a] of [[172, 62, .34], [340, 62, .34], [256, 80, .12], [70, 60, .5], [442, 60, .5]]) { const f = g.createLinearGradient(x - w, 0, x + w, 0); f.addColorStop(0, 'rgba(92,79,60,0)'); f.addColorStop(.5, `rgba(92,79,60,${a})`); f.addColorStop(1, 'rgba(92,79,60,0)'); g.fillStyle = f; g.fillRect(x - w, 0, w * 2, 512); }
    for (let k = 0; k < 90; k++) { const side = k & 1, x = side ? 512 - hash(k, 1) * 95 : hash(k, 1) * 95, y = hash(k, 2) * 512, r = 12 + hash(k, 3) * 30; for (const o of [-512, 0, 512]) { const f = g.createRadialGradient(x, y + o, 0, x, y + o, r), c = hash(k, 4) < .35 ? '98,100,64' : '122,109,86'; f.addColorStop(0, `rgba(${c},.75)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x - r, y + o - r, r * 2, r * 2); } }
    speck(g, 512, 512, 1500, ['#5d5140', '#a89d86'], .25, 5);
    g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 512; y += 4) for (const s of [0, 1]) { const w = 34 + 16 * Math.sin(y / 512 * 6.283 * 2 + s * 2) + 10 * Math.sin(y / 512 * 6.283 * 5 + s), f = g.createLinearGradient(s ? 512 : 0, 0, s ? 512 - w : w, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(.35, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(s ? 512 - w : 0, y, w, 4); }
  }),
  // Kitchen garden in April: dug earth, some rows already green, weeds and old stalks between, a trodden path
  beds: () => canvas(512, 512, g => {
    g.fillStyle = '#6b5a45'; g.fillRect(0, 0, 512, 512); speck(g, 512, 512, 7000, ['#79674f', '#5c4c39', '#857358'], .55, 6);
    for (let k = 0; k < 13; k++) { const y = 18 + k * 38, u = hash(k, 5), from = 14 + hash(k, 8) * 60, to = 498 - hash(k, 9) * 120; for (let x = from; x < to; x += 7) { const q = hash(x, k); if (q < .18) continue; const n = u > .62 ? 0 : u > .3 ? 1 : 2; g.fillStyle = n === 2 ? `rgba(${70 + q * 20 | 0},${58 + q * 16 | 0},42,.5)` : n ? `rgba(${88 + q * 30 | 0},${100 + q * 26 | 0},${58 + q * 14 | 0},.85)` : `rgba(${120 + q * 25 | 0},${108 + q * 18 | 0},${78 + q * 14 | 0},.55)`; g.beginPath(); g.ellipse(x, y + (hash(x, k + 3) - .5) * 7, 3 + q * 5, 3 + hash(x, k + 7) * 6, q * 3, 0, 7); g.fill(); } }
    for (let k = 0; k < 60; k++) { g.fillStyle = k % 3 ? 'rgba(98,102,62,.4)' : 'rgba(136,122,92,.35)'; g.beginPath(); g.ellipse(hash(k, 21) * 512, hash(k, 22) * 512, 6 + hash(k, 23) * 22, 5 + hash(k, 24) * 12, k, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(134,119,92,.55)'; g.lineWidth = 15; g.beginPath(); g.moveTo(250, 0); g.bezierCurveTo(268, 170, 240, 340, 258, 512); g.stroke(); soft(g, 512, 512, 46);
  }),
  grass: () => canvas(256, 256, g => { g.fillStyle = '#605f43'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 5200, ['#6b6a4a', '#51523a', '#77714f', '#665f47'], .6, 5); g.strokeStyle = 'rgba(134,118,86,.8)'; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 0); g.quadraticCurveTo(90, 120, 70, 256); g.stroke(); soft(g, 256, 256, 16); }),
  // Shelled plots: brick, broken plaster and boards thrown over trodden earth, with weeds and standing water
  waste: () => canvas(256, 256, g => { g.fillStyle = 'rgba(109,98,80,.5)'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 2600, ['#7f7563', '#574c3c', '#8f8778'], .6, 6); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(82,92,50,.3)'; g.beginPath(); g.ellipse(hash(i, 1) * 256, hash(i, 2) * 256, 5 + hash(i, 3) * 20, 4 + hash(i, 4) * 12, i, 0, 7); g.fill(); } for (const [x, y, r] of [[182, 170, 24]]) { g.fillStyle = 'rgba(140,128,108,.35)'; g.beginPath(); g.arc(x, y, r * 1.35, 0, 7); g.fill(); g.fillStyle = '#4a4031'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(72,72,64,.8)'; g.beginPath(); g.ellipse(x + 2, y + 2, r * .55, r * .45, .4, 0, 7); g.fill(); } for (let i = 0; i < 1700; i++) { const v = hash(i, 5), t = hash(i, 6), a = Math.hypot(hash(i, 1) - .5, hash(i, 2) - .1); if (a > .3 + v * .5) continue; g.save(); g.translate(hash(i, 1) * 256, hash(i, 2) * 256); g.rotate(v * 6); const s = 1.2 + t * t * 4.5; g.fillStyle = 'rgba(30,24,18,.5)'; g.fillRect(-s / 2 + 1, -s / 3 + 1, s, s * .6); g.fillStyle = t < .5 ? `rgb(${136 + v * 36},${102 + v * 30},${86 + v * 26})` : `rgb(${160 + v * 40},${152 + v * 36},${136 + v * 34})`; g.fillRect(-s / 2, -s / 3, s, s * .6); g.restore(); } soft(g, 256, 256, 26); }),
  yard: () => canvas(256, 256, g => { g.fillStyle = '#85775d'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 3600, ['#94866a', '#6c5f49', '#a3967a'], .6, 5); g.fillStyle = 'rgba(66,48,30,.85)'; g.beginPath(); g.ellipse(184, 78, 34, 24, .4, 0, 7); g.fill(); g.fillStyle = 'rgba(150,126,74,.7)'; for (let i = 0; i < 70; i++) g.fillRect(150 + hash(i, 6) * 66, 56 + hash(i, 7) * 44, 7, 1.6); g.fillStyle = '#74695a'; g.fillRect(18, 150, 60, 44); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(18, 194, 60, 5); soft(g, 256, 256, 16); }),
};
// Draws a flat piece as if it lay up to half a metre higher, without moving it on the screen, so that bumps smaller than its cells do not come through
export const near = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { float d = length(mvPosition.xyz), up = abs(dot(mvPosition.xyz / d, (viewMatrix * vec4(0., 1., 0., 0.)).xyz)); gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.3, min(1.6, .5 / max(up, .05)) / d)), 1.); }`); }; m.customProgramCacheKey = () => 'near'; return m; };
let made = null; const looks = () => made ||= Object.fromEntries(Object.entries(PICTURE).map(([k, f]) => { const map = f(); map.anisotropy = 8; return [k, weathered(near(new THREE.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: .97, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })))]; }));

// Finds the free ground behind each house, once for each town. Kept on the plan
function* plots(P, size, wet) {
  if (P.plots) return P.plots; const used = new Set(), G = 2, key = (n, e) => Math.round(n / G) * 65536 + Math.round(e / G), put = (n, e, turn, long, deep) => { const c = Math.cos(turn), s = Math.sin(turn); for (let x = -long / 2; x <= long / 2 + .1; x += Math.min(G, long / 2)) for (let z = -deep / 2; z <= deep / 2 + .1; z += Math.min(G, deep / 2)) used.add(key(n + x * s - z * c, e + x * c + z * s)); }, free = (n, e, turn, long, deep) => { const c = Math.cos(turn), s = Math.sin(turn); for (const x of [-.5, 0, .5]) for (const z of [-.5, -.25, 0, .25, .5]) if (used.has(key(n + x * long * s - z * deep * c, e + x * long * c + z * deep * s))) return false; return true; };
  let k = 0; for (const h of P.homes) { put(h.n, h.e, h.turn, h.long, h.deep); if (!(++k & 63)) yield; } for (const s of P.streets) for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0; q <= L; q += 3) used.add(key(a[0] + (b[0] - a[0]) * q / (L || 1), a[1] + (b[1] - a[1]) * q / (L || 1))); }
  const out = []; for (const h of P.homes) { if (!(++k & 31)) yield; const u = hash(h.id, 12.7), v = hash(h.id, 3.9), long = Math.max(7, Math.min(16, h.long * (.9 + u * .3))), c = Math.cos(h.turn), s = Math.sin(h.turn); let got = false; for (const deep of [34 + v * 8, 22 + v * 6, 13 + v * 4, 7]) { if (got) break; for (const side of u < .5 ? [1, -1] : [-1, 1]) { const q = side * (h.deep / 2 + deep / 2 + .4), n = h.n - q * c, e = h.e + q * s; if (!free(n, e, h.turn, long * .72, deep * .8)) continue; got = true; put(n, e, h.turn, long, deep); out.push({ n, e, turn: h.turn, long, deep, kind: h.harm > 1 && u < .9 ? 'waste' : size > 2 && v > .55 ? 'yard' : u < .42 ? 'beds' : u < .75 ? 'grass' : 'yard', tree: v < (h.harm > 2 ? .06 : .4) ? 3.5 + u * 5 : 0, id: h.id }); break; } } }
  const dry = []; for (const p of out) { if (!(++k & 31)) yield; if (!wet(p.n, p.e, p.deep / 2 + 6)) dry.push(p); }
  return P.plots = dry;
}
// Many pieces in one mesh, each cut into cells of about 5 m whose corners sit on the ground, so that nothing sinks into a rise or hangs over a dip.
// A piece is [n, e, turn, long, deep, shade]: long along its turn, deep across it
export const drape = (...a) => whole(draping(...a));
function* draping(list, look, lift, cell = 5) {
  let nv = 0, ni = 0; const cut = list.map(p => { const a = Math.max(1, Math.ceil(p[3] / cell)), b = Math.max(1, Math.ceil(p[4] / cell)); nv += (a + 1) * (b + 1); ni += a * b * 6; return [a, b]; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), ix = new Uint32Array(ni); let v = 0, q = 0;
  for (const [k, [n, e, turn, long, deep, shade = 1]] of list.entries()) { if (!(k & 63)) yield;
    const [a, b] = cut[k], c = Math.cos(turn), s = Math.sin(turn), v0 = v, w = a + 1, dx = long / a, dz = deep / b;
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++, v++) { const x = i * dx - long / 2, z = j * dz - deep / 2, N = n + x * s - z * c, E = e + x * c + z * s; pos[v * 3] = E; pos[v * 3 + 1] = height(N, E) + lift; pos[v * 3 + 2] = -N; uv[v * 2] = i / a; uv[v * 2 + 1] = 1 - j / b; col.fill(shade, v * 3, v * 3 + 3); }
    const y = (i, j) => pos[(v0 + j * w + i) * 3 + 1];
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(a, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(b, j + 1), sx = (y(i1, j) - y(i0, j)) / ((i1 - i0) * dx), sz = (y(i, j1) - y(i, j0)) / ((j1 - j0) * dz), l = Math.hypot(sx, 1, sz), o = (v0 + j * w + i) * 3; nor[o] = -(sx * c + sz * s) / l; nor[o + 1] = 1 / l; nor[o + 2] = (sx * s - sz * c) / l; }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const o = v0 + j * w + i; ix[q++] = o; ix[q++] = o + w; ix[q++] = o + 1; ix[q++] = o + 1; ix[q++] = o + w; ix[q++] = o + w + 1; }
  }
  const g = new THREE.BufferGeometry(); for (const [k, x, d] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.BufferAttribute(x, d)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const m = new THREE.Mesh(g, look); m.userData.lift = lift; return m;
}
// Work in pieces (pieces.js)
export function* yards(towns, plan, gardens, wet = () => false) {
  const look = looks(), lists = { beds: [], grass: [], yard: [], waste: [] }, runs = [], out = new THREE.Group(), trees = [];
  for (const t of towns) { yield; const P = plan(t); for (const s of P.streets) for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 13)); if (L < 2) continue; for (let k = 0; k < n; k++) runs.push([a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n, Math.atan2(b[0] - a[0], b[1] - a[1]), L / n + 1.2, s.w * 1.45]); } if (gardens) for (const p of yield* plots(P, t.size, wet)) { lists[p.kind].push(p); if (p.tree) trees.push([p.n + (hash(p.id, 6) - .5) * p.deep * .5, p.e + (hash(p.id, 8) - .5) * p.long * .5, p.tree, hash(p.id, 9)]); } }
  // the street picture runs along its height, so the piece is laid crosswise
  const S = yield* draping(runs.map(([n, e, turn, L, w]) => [n, e, turn + Math.PI / 2, w, L]), look.street, .1, 7); S.renderOrder = 1; out.add(S);
  for (const [k, l] of Object.entries(lists)) if (l.length) out.add(yield* draping(l.map(p => [p.n, p.e, p.turn, p.long, p.deep, .8 + hash(p.id, 15) * .35]), look[k], .07));
  for (const o of out.children) { o.receiveShadow = true; o.frustumCulled = false; } out.trees = trees; return out;
}
