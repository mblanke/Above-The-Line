// The map on the briefing table, drawn in the manner of a 1917 trench map: heights as brown lines, houses in black, one side's trenches blue
// and the other's red, a square to the kilometre, and your orders on top in crayon. Everything under the crayon is the game's own ground:
// real rivers, roads, railways and houses (IGN), the traced front line (country.js), and the trench lines the game digs, which are drawn to pattern, not surveyed.
import { TOWNS, RIVERS, ROADS, RAILS, WOODS, TRENCHES, WORKS, FIELDS, front, ground, dugout, hash } from './country.js';
import { plan } from './towns.js';
import { TURN } from './region.js';
import { windFrom } from './talk.js';

const INK = '#2a2620', BROWN = '#a0713c', WATER = '#5b8794', BLUE = '#27508f', RED = '#b4291f', WOOD = '#6f7d4c';
const STOCK = { A: ['#e9dfc2', '#d9cba4'], C: ['#dcdcc6', '#c6c8ac'] };
const FACE = '"Old Standard TT", "Times New Roman", serif';

// What part of the front to show: the route, the lines, and some room round them
export function frame(def, west) {
  if (def.view) return { ...def.view, route: [] };
  const N = [...def.points, ...(def.balloons || [])].map(q => q[0]), n0 = (Math.min(...N) + Math.max(...N)) / 2, deep = Math.max(...def.points.map(q => q[1])), span = Math.max(...N) - Math.min(...N);
  const S = Math.max(7200, (deep + 2600) * 1.16, span * 1.7), mid = deep > 3500 ? S / 2 - 1700 : 300;
  const start = west ? [def.points[0][0] - 500, front(def.points[0][0]) + (def.from ?? -1900) - 400] : [def.points[0][0] + 400, front(def.points[0][0]) + def.points[0][1] + (def.run ? def.run - 300 : 2600)];
  return { n0, e0: front(n0) + mid, S, route: [...(def.way ? def.way.map(([n, e]) => [n, front(n) + e]) : [start]), ...def.points.map(([n, e]) => [n, front(n) + e])] };
}
// Height lines by marching squares
function contours(at, cols, rows, level, line) {
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = at[j * cols + i], b = at[j * cols + i + 1], c = at[(j + 1) * cols + i + 1], d = at[(j + 1) * cols + i], p = [];
    if (a > level !== b > level) p.push([i + (level - a) / (b - a), j]); if (b > level !== c > level) p.push([i + 1, j + (level - b) / (c - b)]);
    if (d > level !== c > level) p.push([i + (level - d) / (c - d), j + 1]); if (a > level !== d > level) p.push([i, j + (level - a) / (d - a)]);
    for (let k = 0; k + 1 < p.length; k += 2) line(p[k], p[k + 1]);
  }
}
// How far the houses of a town reach to either side of its middle, leaving out the furthest tenth
const wide = new Map(), extent = t => { if (!wide.has(t)) { const d = plan(t).homes.map(h => Math.abs(h.e - t.at[1])).sort((a, b) => a - b); wide.set(t, d.length > 9 ? d[Math.floor(d.length * .9)] : 160); } return Math.min(1500, wide.get(t)); };
// side: 'A' British, 'C' German. what: the word beside the red circle
// bare: without your orders on it, for the planning table, which draws its own. Returns where things are on the paper
export function drawMap(canvas, def, side, what, bare = false) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, u = W / 1000, west = side === 'A', F = frame(def, west), M = 26 * u, w = W - 2 * M, X = e => W / 2 + (e - F.e0) / F.S * w, Y = n => H / 2 - (n - F.n0) / F.S * w, px = w / F.S;
  const half = F.S / 2, tall = half * (H - 2 * M) / w, inside = (n, e, r = 0) => Math.abs(n - F.n0) < tall + r && Math.abs(e - F.e0) < half + r, own = west ? -1 : 1;
  const trace = p => { g.beginPath(); p.forEach(([n, e], i) => i ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))); }, seen = p => p.some(([n, e]) => inside(n, e, 2500));
  g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = g.lineCap = 'round'; const [paper, edge] = STOCK[side] || STOCK.A; g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.rect(M, M, w, H - 2 * M); g.clip();

  // heights, every ten metres
  const step = 9 * u, cols = Math.ceil(w / step) + 1, rows = Math.ceil((H - 2 * M) / step) + 1, at = new Float32Array(cols * rows); let lo = 1e9, hi = -1e9;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h = ground(F.n0 + tall - j * step / px, F.e0 - half + i * step / px); at[j * cols + i] = h; lo = Math.min(lo, h); hi = Math.max(hi, h); }
  for (let L = Math.ceil(lo / 10) * 10; L <= hi; L += 10) { g.strokeStyle = BROWN; g.globalAlpha = L % 50 ? .5 : .85; g.lineWidth = (L % 50 ? .9 : 1.7) * u; g.beginPath(); contours(at, cols, rows, L + .013, (a, b) => { g.moveTo(M + a[0] * step, M + a[1] * step); g.lineTo(M + b[0] * step, M + b[1] * step); }); g.stroke(); } g.globalAlpha = 1;

  // woods, each a patch of small tree marks
  for (const o of WOODS) { if (!inside(...o.at, 1600)) continue; g.save(); g.translate(X(o.at[1]), Y(o.at[0])); g.rotate(-o.t); g.beginPath(); g.ellipse(0, 0, o.l * px, o.w * px, 0, 0, 7); g.fillStyle = WOOD; g.globalAlpha = .28; g.fill(); g.clip(); g.globalAlpha = .8; g.strokeStyle = WOOD; g.lineWidth = 1.1 * u; g.beginPath(); const s = 11 * u; for (let y = -o.w * px; y < o.w * px; y += s) for (let x = -o.l * px; x < o.l * px; x += s) { const a = x + (hash(x, y) - .5) * s, b = y + (hash(y, x) - .5) * s; g.moveTo(a + 2.6 * u, b); g.arc(a, b, 2.6 * u, 0, 5); } g.stroke(); g.restore(); }
  // water, roads and rails
  for (const r of RIVERS) if (seen(r.p)) { trace(r.p); g.strokeStyle = WATER; g.lineWidth = (r.w > 12 ? 4.6 : 2.4) * u; g.stroke(); }
  for (const [c, l] of [[INK, 3.6], [paper, 1.9]]) for (const p of ROADS) if (seen(p)) { trace(p); g.strokeStyle = c; g.lineWidth = l * u; g.stroke(); }
  for (const p of RAILS) if (seen(p)) { trace(p); g.strokeStyle = INK; g.lineWidth = 1.7 * u; g.stroke(); g.lineCap = 'butt'; g.lineWidth = 6 * u; g.setLineDash([1.3 * u, 9 * u]); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; }
  // every house that the game knows
  g.fillStyle = INK; const near = TOWNS.filter(t => inside(...t.at, 900)); for (const t of near) for (const h of plan(t).homes) { if (!inside(h.n, h.e)) continue; const a = Math.max(h.long * px, 1.5 * u), b = Math.max(h.deep * px, 1.3 * u); g.save(); g.translate(X(h.e), Y(h.n)); g.rotate(h.turn - Math.PI / 2); g.fillRect(-a / 2, -b / 2, a, b); g.restore(); }

  // the squares
  g.strokeStyle = INK; g.globalAlpha = .3; g.lineWidth = u; g.beginPath(); for (let e = Math.ceil((F.e0 - half) / 1000) * 1000; e < F.e0 + half; e += 1000) { g.moveTo(X(e), M); g.lineTo(X(e), H - M); } for (let n = Math.ceil((F.n0 - tall) / 1000) * 1000; n < F.n0 + tall; n += 1000) { g.moveTo(M, Y(n)); g.lineTo(W - M, Y(n)); } g.stroke(); g.globalAlpha = 1;
  // none of these lines had been occupied before 1917 (the work on the Hindenburg Line began in September 1916)
  const REAR = /19(15|16)/.test(def.date || '') ? [] : TRENCHES.filter(t => !t.old).map(t => ({ ...t, p: t.p.filter(([n, e]) => e > front(n) - 300) })).filter(t => t.p.length > 1);          // what had been taken is no longer theirs
  // both trench systems, and the lines behind the German one
  const q0 = Math.floor((F.n0 - tall) / 25), q1 = Math.ceil((F.n0 + tall) / 25); for (const o of WORKS) { g.strokeStyle = Math.sign(o) === own ? BLUE : RED; g.lineWidth = (Math.abs(o) < 100 ? 2.6 : 1.5) * u; g.beginPath(); for (let q = q0; q <= q1; q++) { const [n, e] = dugout(o, q); q === q0 ? g.moveTo(X(e), Y(n)) : g.lineTo(X(e), Y(n)); } g.stroke(); }
  for (const t of REAR) if (seen(t.p)) { trace(t.p); g.strokeStyle = west ? RED : BLUE; g.lineWidth = 2.2 * u; g.stroke(); g.lineWidth = 7 * u; g.lineCap = 'butt'; g.setLineDash([1.6 * u, 7 * u]); g.globalAlpha = .6; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.lineCap = 'round'; }

  // names: never two on top of each other, and none under the crayon
  const used = [], room = (x, y, a, b) => { if (x < M + 4 * u || x + a > W - M - 4 * u || y < M + 4 * u || y + b > H - M - 4 * u || used.some(q => x < q[0] + q[2] && q[0] < x + a && y < q[1] + q[3] && q[1] < y + b)) return false; used.push([x, y, a, b]); return true; };
  const print = (t, x, y, halo = paper) => { g.strokeStyle = halo; g.lineWidth = 5 * u; g.globalAlpha = .82; g.strokeText(t, x, y); g.globalAlpha = 1; g.fillText(t, x, y); };
  const goals = (bare ? [] : def.balloons || def.points).map(([n, off]) => [X(front(n) + off), Y(n)]), R = (bare ? [] : F.route).map(([n, e]) => [X(e), Y(n)]), foot = 74 * u; used.push([0, H - M - foot, (TURN ? 360 : 300) * u, foot], [W - M - 190 * u, H - M - foot, 190 * u, foot], [0, M, 190 * u, 44 * u], [W - M - 190 * u, M, 190 * u, 44 * u], ...(TURN ? [[W - M - 150 * u, M, 150 * u, 168 * u]] : []));
  for (const [x, y] of goals) used.push([x - 34 * u, y - 34 * u, 68 * u, 68 * u]);
  for (let i = 1; i < R.length; i++) for (let k = 0; k <= 12; k++) used.push([R[i - 1][0] + (R[i][0] - R[i - 1][0]) * k / 12 - 13 * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * k / 12 - 15 * u, 26 * u, 26 * u]);
  // the objective's own label goes on first, so that nothing pushes it out
  const beside = def.job === 'look' && !bare ? def.points.map(([n, off]) => TOWNS.find(t => Math.hypot(t.at[0] - n, t.at[1] - front(n) - off) < 60)?.name || what) : goals.map(() => what), hand = `${27 * u}px "Special Elite", "Courier New", monospace`, notes = []; g.font = hand;
  goals.forEach(([x, y], i) => { const L = g.measureText(beside[i]).width, right = x + 42 * u, left = x - 42 * u - L, spots = [[right, y], [left, y], [x - L / 2, y - 48 * u], [x - L / 2, y + 62 * u]]; const s = spots.find(([a, b]) => room(a, b - 22 * u, L, 32 * u)); if (s) notes.push([beside[i], ...s]); });
  const done = new Set(def.job === 'look' ? beside : []); for (const t of near.sort((a, b) => b.size - a.size)) {
    if (done.has(t.name)) continue; const z = (t.size > 3 ? 30 : t.size > 1.7 ? 24 : t.size > 1.2 ? 20 : 17.5) * u, name = t.size > 3 ? t.name.toUpperCase() : t.name; g.font = `${t.size > 1.7 ? 700 : 400} ${z}px ${FACE}`; g.fillStyle = INK; const L = g.measureText(name).width, x = X(t.at[1]), y = Y(t.at[0]), r = extent(t) * px + 5 * u;
    const s = [[x + r, y + z * .3], [x - r - L, y + z * .3], [x - L / 2, y - r - z * .2], [x - L / 2, y + r + z * .8], [x - L / 2, y + z * .3]].find(([a, b]) => room(a - 2 * u, b - z * .8, L + 4 * u, z * 1.05)); if (s) print(name, ...s);
  }
  // rivers and trench lines are named along their course
  const along = (p, name, colour) => { g.font = `italic 400 ${19 * u}px ${FACE}`; g.fillStyle = colour; const L = g.measureText(name).width; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], x = X(m[1]), y = Y(m[0]); if (!inside(...m, -500) || !room(x - L / 2, y - L * .4, L, L * .8)) continue; let k = Math.atan2(Y(b[0]) - Y(a[0]), X(b[1]) - X(a[1])); if (k > Math.PI / 2) k -= Math.PI; if (k < -Math.PI / 2) k += Math.PI; g.save(); g.translate(x, y); g.rotate(k); print(name, -L / 2, -7 * u); g.restore(); return; } };
  for (const r of RIVERS) if (seen(r.p)) along(r.p, r.name, '#2f5f6e'); for (const t of REAR) if (seen(t.p)) along(t.p, t.name, west ? RED : BLUE);

  // crayon: strokes laid twice, a little out of true
  const crayon = (p, c, l) => { g.strokeStyle = c; for (const k of [0, 1]) { g.globalAlpha = k ? .45 : .72; g.lineWidth = l * u * (k ? 1.35 : 1); g.beginPath(); p.forEach(([x, y], i) => { const a = x + (hash(i, k + 1) - .5) * 3 * u, b = y + (hash(i, k + 5) - .5) * 3 * u; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); } g.globalAlpha = 1; };
  const way = []; for (let i = 1; i < R.length; i++) { const [a, b] = [R[i - 1], R[i]], n = 14, bend = Math.hypot(b[0] - a[0], b[1] - a[1]) * .05; for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, s = Math.sin(t * Math.PI) * bend; way.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - s]); } }
  if (!bare) { const last = way.at(-1), stop = way.filter(p => Math.hypot(p[0] - last[0], p[1] - last[1]) > 32 * u); g.setLineDash([20 * u, 13 * u]); crayon(stop, BLUE, 5); g.setLineDash([]);
  const tip = stop.at(-1), from = stop.at(-3) || stop[0]; if (tip && from !== tip) { const k = Math.atan2(tip[1] - from[1], tip[0] - from[0]); for (const s of [-1, 1]) crayon([tip, [tip[0] - Math.cos(k + s * .5) * 22 * u, tip[1] - Math.sin(k + s * .5) * 22 * u]], BLUE, 5); }
  crayon([[R[0][0] - 9 * u, R[0][1] - 9 * u], [R[0][0] + 9 * u, R[0][1] + 9 * u]], BLUE, 5); crayon([[R[0][0] - 9 * u, R[0][1] + 9 * u], [R[0][0] + 9 * u, R[0][1] - 9 * u]], BLUE, 5);
  }
  for (const [x, y] of goals) { const c = []; for (let k = 0; k <= 30; k++) { const a = k / 30 * 6.9 - 1, r = (28 + k * .13) * u; c.push([x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r * .94]); } crayon(c, RED, 5); }
  g.font = hand; g.fillStyle = RED; for (const [t, x, y] of notes) print(t, x, y + 4 * u);

  // who holds which side; the wind; a scale
  const box = (x, y, a, b) => { g.fillStyle = paper; g.fillRect(x, y, a, b); g.strokeStyle = INK; g.lineWidth = u; g.strokeRect(x, y, a, b); }; g.font = `700 ${23 * u}px ${FACE}`; for (const [t, c, right] of [[west ? 'Our lines' : 'Enemy lines', west ? BLUE : RED, false], [west ? 'Enemy lines' : 'Our lines', west ? RED : BLUE, true]]) { const L = g.measureText(t).width + 24 * u, x = right ? W - M - L : M; box(x, M, L, 38 * u); g.fillStyle = c; g.fillText(t, x + 12 * u, M + 26 * u); }
  { const L = (TURN ? 330 : 270) * u, y = H - M - 62 * u, a = (30 + Math.min(14, def.wind || 0) * 5) * u; box(M, y, L, 62 * u); g.fillStyle = INK; g.strokeStyle = INK; g.font = `400 ${20 * u}px ${FACE}`; const kmh = Math.round(Math.abs(def.wind || 0) * 3.6), back = (def.wind || 0) < 0; g.fillText(kmh ? `Wind ${kmh} km/h from the ${TURN ? windFrom([0, back ? -1 : 1]) : back ? 'east' : 'west'}` : 'No wind', M + 14 * u, y + 25 * u); if (kmh) { const x0 = M + 14 * u, x1 = x0 + a, yy = y + 43 * u, [s, t] = back ? [x1, x0] : [x0, x1], k = back ? 1 : -1; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(s, yy); g.lineTo(t, yy); g.moveTo(t + k * 12 * u, yy - 7 * u); g.lineTo(t, yy); g.lineTo(t + k * 12 * u, yy + 7 * u); g.stroke(); } }
  { const km = 1000 * px, y = H - M - 46 * u, L = 2 * km + 60 * u, x = W - M - L; box(x, y - 16 * u, L, 62 * u); g.fillStyle = INK; g.fillRect(x + 18 * u, y + 28 * u, km, 7 * u); g.strokeStyle = INK; g.lineWidth = u; g.strokeRect(x + 18 * u, y + 28 * u, 2 * km, 7 * u); g.font = `400 ${18 * u}px ${FACE}`; g.textAlign = 'center'; ['0', '1', '2 km'].forEach((t, i) => g.fillText(t, x + 18 * u + i * km, y + 18 * u)); g.textAlign = 'left'; }
  // up is not north on this map: an arrow says where north is
  if (TURN) { const x = W - M - 82 * u, y = M + 104 * u, r = 34 * u; g.save(); g.translate(x, y); g.fillStyle = paper; g.globalAlpha = .85; g.beginPath(); g.arc(0, 0, r * 1.32, 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = g.fillStyle = INK; g.lineWidth = u; g.stroke(); g.rotate(TURN); g.beginPath(); g.moveTo(0, -r); g.lineTo(9 * u, r * .75); g.lineTo(0, r * .45); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -r); g.lineTo(-9 * u, r * .75); g.lineTo(0, r * .45); g.closePath(); g.stroke(); g.translate(0, -r * 1.68); g.rotate(-TURN); g.font = `700 ${22 * u}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = paper; g.beginPath(); g.arc(0, 0, 14 * u, 0, 7); g.fill(); g.fillStyle = INK; g.fillText('N', 0, 0); g.restore(); }
  g.restore();
  // creases where it has been folded, and the printed border
  for (const [x0, y0, x1, y1] of [[W / 3, 0, W / 3, H], [W * 2 / 3, 0, W * 2 / 3, H], [0, H / 2, W, H / 2]]) { const dx = x1 === x0 ? 1 : 0, r = 16 * u, k = g.createLinearGradient(x0 - r * dx, y0 - r * (1 - dx), x0 + r * dx, y0 + r * (1 - dx)); k.addColorStop(0, '#5a432000'); k.addColorStop(.49, '#5a432030'); k.addColorStop(.51, '#fffbe858'); k.addColorStop(1, '#fffbe800'); g.fillStyle = k; g.fillRect(x0 - r * dx, y0 - r * (1 - dx), dx ? 2 * r : W, dx ? H : 2 * r); }
  g.strokeStyle = INK; g.lineWidth = 2.4 * u; g.strokeRect(M, M, w, H - 2 * M); g.lineWidth = u; g.strokeRect(M - 6 * u, M - 6 * u, w + 12 * u, H - 2 * M + 12 * u);
  const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72); v.addColorStop(0, edge + '00'); v.addColorStop(1, edge + 'b0'); g.globalCompositeOperation = 'multiply'; g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  return { X, Y, N: y => F.n0 - (y - H / 2) * F.S / w, E: x => F.e0 + (x - W / 2) * F.S / w, u, M, W, H };
}
