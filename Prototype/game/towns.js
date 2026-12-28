// Where the streets, houses and churches of each town stand. Town positions are real (places.js); street plans are invented in the
// manner of the country: villages strung along their lanes with yards behind, towns packed round a square. No graphics here.
import { TOWNS, hash, noise, front, gap, torn, place, FL, PAST, APRIL, scar, oldTorn } from './country.js';
import { LENS_HIT, OLDLINE } from './artois.js';
import { SHELLED, litter } from './flanders/rubble.js';
// Landmarks drawn one by one in landmarks.js. church: it stands in place of the town's church; clear: half length and half width kept free of houses.
// Places and directions are measured: the abbey towers and Arras belfry from IGN laser heights, the rest from IGN BD TOPO
export const SIGHTS = FL ? FL.SIGHTS.map(s => ({ ...s, at: place(...s.at) })) : [{ build: 'cathedral', town: 'Arras', church: true, at: [-3007, -1785], turn: -.621, clear: [62, 32], color: 0xd9ceb6 }, { build: 'townhall', town: 'Arras', at: [-3206, -1636], turn: -.621 + Math.PI / 2, clear: [28, 22], color: 0xc9bda6 }, { build: 'abbey', town: 'Mont-Saint-Éloi', at: place(50.34972, 2.69282), turn: -.826, clear: [16, 24], color: 0xe3dac4 }, { build: 'belfry', town: 'Douai', at: place(50.367717, 3.080497), turn: -.264, clear: [42, 14], color: 0xcfc3aa }];
const covered = h => SIGHTS.some(q => { const n = h.n - q.at[0], e = h.e - q.at[1], c = Math.cos(q.turn), s = Math.sin(q.turn); return Math.abs(e * c + n * s) < q.clear[0] + 4 && Math.abs(n * c - e * s) < q.clear[1] + 4; });
// How far from the line a place lies, in widths of the shelled belt; an earlier line counts as well, a little less
const beside = (n, e) => { let x = Math.abs(gap(n, e)) / (900 + 2400 * torn(n)); for (const was of PAST) x = Math.min(x, .05 + Math.abs(e - was(n)) / (900 + 2400 * (was(n) === scar(n) ? oldTorn(n) : .4))); return x; };
export const reach = t => 130 + t.size * 170, ruined = t => { if (FL?.HIT[t.name]) return FL.HIT[t.name]; if (t.name === 'Arras') return .18; if (t.name === 'Lens') return .06 + LENS_HIT; if (blown(t)) return .85; const x = beside(...t.at); return x < 1 ? 1 - .5 * x : 0; };
/* How badly a house is hit: 0 whole, 1 roof broken open, 2 burnt out with its walls standing, 3 walls broken down, 4 a heap of brick.
   The rule is a guess that follows what is known: worst beside the line; in Arras worst round the squares, which were shelled in
   October 1914, round the station and on the side towards the line; and villages between the old and the new German line blown up
   by the Germans themselves when they went back in March 1917. See docs/ground-life.md */
const OLD = [[50.262, 2.79], [50.245, 2.76], [50.207, 2.683], [50.178, 2.648], [50.139, 2.638], [50.1, 2.65], [50.07, 2.66]].map(p => place(...p)), oldLine = n => { for (let i = 1; i < OLD.length; i++) if (n >= OLD[i][0]) return OLD[i - 1][1] + (OLD[i][1] - OLD[i - 1][1]) * Math.max(0, (OLD[i - 1][0] - n) / (OLD[i - 1][0] - OLD[i][0])); return OLD.at(-1)[1]; };
export const blown = t => !FL && !!OLDLINE && t.at[0] < OLD[0][0] && t.at[1] > oldLine(t.at[0]) && t.at[1] < APRIL(t.at[0]) - 300 && t.name !== 'Bapaume';
const SQUARE = place(50.2912, 2.777), STATION = place(50.2868, 2.7817), bell = (n, e, q, r) => Math.exp(-((n - q[0]) ** 2 + (e - q[1]) ** 2) / (r * r));
function hitAt(t, n, e) {
  if (FL?.HIT[t.name]) return FL.HIT[t.name];
  if (t.name === 'Arras') return .1 + .5 * bell(n, e, SQUARE, 330) + .42 * bell(n, e, STATION, 380) + .3 * Math.max(0, Math.min(1, (e + 1700) / 1500)); if (t.name === 'Lens') return LENS_HIT + .3 * Math.max(0, Math.min(1, (2600 - e) / 1500)); if (blown(t)) return .8;
  const x = beside(n, e); return x < 1 ? 1.02 - .62 * x : 0;
}
export function harm(t, n, e, id) { const s = hitAt(t, n, e); if (!s) return 0; const x = s + (noise(n / 55 + 3, e / 55) - .5) * .55 + (hash(id * 1.9 + 4, n) - .5) * .42; return x > .84 ? 4 : x > .62 ? 3 : x > .46 ? 2 : x > .3 ? 1 : 0; }
const plans = new Map(); let real = {};
// Houses where houses really stand (houses.json, from IGN BD TOPO; see docs/terrain-runbook.md). Without that file every town keeps its invented plan
export function setHouses(d) { real = d?.places || {}; plans.clear(); }
function surveyed(t, d) {
  const raw = atob(d.h), v = new DataView(new ArrayBuffer(raw.length)), k = TOWNS.indexOf(t) + 1, hurt = ruined(t), homes = []; for (let i = 0; i < raw.length; i++) v.setUint8(i, raw.charCodeAt(i)); const [n0, e0] = t.at, S = t.size;
  for (let i = 0; i + 12 <= raw.length; i += 12) { const g = j => v.getInt16(i + j * 2, true) / 10, id = i / 12 + 1, u = hash(k + id, 5), long = g(2), deep = g(3); homes.push({ n: n0 + g(0), e: e0 + g(1), turn: g(4) / 1000, long, deep, tall: Math.max(2.6, Math.min(11, g(5) * .92)), id, barn: S < 1.3 && long > 10 && u > .62 }); }
  if (d.x) for (const id of d.x) homes[id - 1] = null; const stay = homes.filter(Boolean);          // on ground too steep for a house: Tools/terrain/steep.mjs
  const c = d.c || [0, 0, Math.PI / 2, 26], big = Math.max(.8, Math.min(2.2, (c[3] || 26) / 32)); const streets = (d.s || []).map(p => ({ p: p.map(([n, e]) => [n + n0, e + e0]), w: S > 2 ? 7 : 5 }));
  return { streets, homes: d.c ? stay.filter(h => Math.hypot(h.n - n0 - c[0], h.e - e0 - c[1]) > 15 * big) : stay, church: { at: [n0 + c[0], e0 + c[1]], turn: c[2], big }, hurt, R: reach(t), core: 0, real: true };
}
export function plan(t) {
  if (!plans.has(t)) { const P = lay(t); plans.set(t, P); if (SIGHTS.some(q => q.town === t.name)) P.homes = P.homes.filter(h => !covered(h)); if (SIGHTS.some(q => q.town === t.name && q.church)) P.church.hidden = true; for (const h of P.homes) { h.harm = harm(t, h.n, h.e, h.id); h.hurt = h.harm > 1; } if (FL && P.hurt > SHELLED) { const off = new Set(real[t.name]?.y); P.litter = litter(P, covered).filter(h => !off.has(+h.id.toFixed(1))); } } return plans.get(t);
}
function lay(t) {
  const known = real[t.name]; if (known?.h?.length > 12 * 16) return surveyed(t, known); const k = TOWNS.indexOf(t) + 1, R = reach(t), h = i => hash(k * 3.7, i * 1.3), at = (a, q, o = 0) => [t.at[0] + Math.sin(a) * q + Math.cos(a) * o, t.at[1] + Math.cos(a) * q - Math.sin(a) * o], streets = [], add = (p, w) => streets.push({ p, w });
  const near = TOWNS.filter(q => q !== t).sort((a, b) => Math.hypot(a.at[0] - t.at[0], a.at[1] - t.at[1]) - Math.hypot(b.at[0] - t.at[0], b.at[1] - t.at[1])), arms = []; for (const q of near) { const a = Math.atan2(q.at[0] - t.at[0], q.at[1] - t.at[1]); if (arms.every(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > .62)) arms.push(a); if (arms.length >= (t.size > 2 ? 8 : t.size > 1.2 ? 5 : 4)) break; }
  arms.forEach((a, i) => { const p = [], L = R * (.75 + h(i) * .5); for (let s = 0; s <= 8; s++) p.push(at(a, L * s / 8, Math.sin(s / 8 * 3.1) * (h(i + 20) - .5) * R * .16)); add(p, t.size > 2 ? 9 : 7); });
  const core = t.size > 2 ? R * (t.size > 4 ? .62 : .6) : 0, a0 = h(30) * 1.57; // old towns: crooked blocks inside the line of the walls
  if (core) { const step = 66, m = Math.ceil(core / step), warp = (u, v) => { const x = u + Math.sin(v / 170 + k) * 24, y = v + Math.sin(u / 150 + k * 2) * 24; return [t.at[0] + x * Math.cos(a0) - y * Math.sin(a0), t.at[1] + x * Math.sin(a0) + y * Math.cos(a0)]; }; for (let i = -m; i <= m; i++) for (const cross of [0, 1]) { const c = (i + (h(i + 90 + cross * 40) - .5) * .35) * step * (cross ? 1.45 : 1), half = Math.sqrt(Math.max(0, core * core - c * c)); if (half < 60) continue; const p = []; for (let s = -half; s <= half + 1; s += 30) p.push(cross ? warp(s, c) : warp(c, s)); add(p, i % 4 ? 5 : 8); } const w = []; for (let s = 0; s <= 40; s++) w.push(at(s / 40 * 6.283, core * 1.05)); add(w, 14); }
  else if (t.size > 1.2 || h(50) < .5) { const p = [], full = t.size > 1.2, span = full ? 6.283 : 2.4; for (let s = 0; s <= 24; s++) { const a = a0 + span * s / 24; p.push(at(a, R * .38 * (1 + .12 * Math.sin(a * 3 + k) * (full ? 1 : .4)))); } add(p, 6); }
  const taken = new Map(), G = 9, free = (n, e, r) => { const i = Math.round(n / G), j = Math.round(e / G); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of taken.get((i + a) + ':' + (j + b)) || []) if (Math.hypot(q[0] - n, q[1] - e) < r + q[2]) return false; return true; }, take = (n, e, r) => { const id = Math.round(n / G) + ':' + Math.round(e / G); (taken.get(id) || taken.set(id, []).get(id)).push([n, e, r]); };
  const church = { at: at(h(1) * 6.28, t.size > 2 ? 34 : 22), turn: Math.PI / 2 + (h(2) - .5) * .3, big: t.size > 3 ? 1.75 : t.size > 1.2 ? 1.25 : 1 }; take(...church.at, 15 * church.big); const homes = [], hurt = ruined(t); let id = 0; const clear = (n, e, w) => streets.every(s => { for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], x = b[0] - a[0], y = b[1] - a[1], u = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / (x * x + y * y || 1))); if (Math.hypot(n - a[0] - x * u, e - a[1] - y * u) < s.w / 2 + w) return false; } return true; });
  for (const s of streets) for (const side of [-1, 1]) { let gap = 8; for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L; while (gap < L) {
    id++; const u = hash(k + id, 5), v = hash(id, k + 9), dense = t.size > 2 ? .95 : t.size > 1.2 ? .8 : .62, long = t.size > 2 ? 7 + u * 5 : 9 + u * 8, deep = t.size > 2 ? 9 : 6.5 + v * 1.5, q = gap + long / 2, set = s.w / 2 + 1 + deep / 2 + (t.size > 2 ? 0 : v * 3), n = a[0] + x * q + y * side * set, e = a[1] + y * q - x * side * set, turn = Math.atan2(x, y); gap += long + (t.size > 2 ? .4 : 3 + u * 14);
    if (v > dense || !free(n, e, Math.min(long, deep) * .55) || !clear(n, e, deep * .42)) continue; take(n, e, Math.min(long, deep) * .62); const tall = t.size > 3 ? 6.5 + v * 5 : t.size > 1.2 ? 4.4 + v * 2.6 : 3 + v * 1.1; homes.push({ n, e, turn, long, deep, tall, id });
    if (t.size < 1.3 && u > .35) { const back = set + deep / 2 + 9 + v * 5, bn = a[0] + x * (q + 5) + y * side * back, be = a[1] + y * (q + 5) - x * side * back; if (free(bn, be, 6) && clear(bn, be, 5)) { take(bn, be, 7); homes.push({ n: bn, e: be, turn: turn + (u > .7 ? 1.571 : 0), long: 13 + v * 9, deep: 7.5, tall: 3.6, id: id + .5, barn: true }); } }
  } gap -= L; } }
  return { streets, homes, church, hurt, R, core };
}
