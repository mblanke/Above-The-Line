// The Arras front as it stood at the time the page was loaded for (artois.js). Pure numbers, so tests can use it too.
// Positions are real (places.js). The front line is traced past villages each side is known to have held, good to a few hundred metres.
// Heights are a model, not a survey: Vimy Ridge's 145 m and La Brayelle's 30 m are published, the rest are estimates until IGN heights are built (Tools/terrain/arras.py); then stream.js answers instead.
import { PLACES as ARTOIS } from './places.js';
import { FLANDERS, SOMME, VERDUN, TURN } from './region.js';
import * as AR from './artois.js';
import { whole } from './pieces.js';
import { REAL, FADE, MOTORWAY } from './lines.js';
// The other fronts, Flanders 1917, the Somme and Verdun (region.js): the same questions, answered from flanders/land.js, somme/land.js or verdun/land.js. Null over Arras
export const FL = FLANDERS ? await import('./flanders/land.js') : SOMME ? await import('./somme/land.js') : VERDUN ? await import('./verdun/land.js') : null;
const PLACES = FL ? FL.PLACES : ARTOIS, HERE = FL || AR;
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const SIZE = FL ? FL.SIZE : 50000, CELL = 125, ORIGIN = FL ? FL.ORIGIN : [50.32, 2.8];
export const KN = 111230; const KE = 111320 * Math.cos(ORIGIN[0] * Math.PI / 180);
export const placed = (from, lat, lon) => [(lat - from[0]) * KN, (lon - from[1]) * (111320 * Math.cos(from[0] * Math.PI / 180))];      // metres north and east of a point, as at Arras
// The same on the map that is loaded, whose up is not always north (TURN in region.js)
const CT = Math.cos(TURN), ST = Math.sin(TURN);
export const place = TURN ? (lat, lon) => { const [n, e] = placed(ORIGIN, lat, lon); return [n * CT - e * ST, e * CT + n * ST]; } : (lat, lon) => placed(ORIGIN, lat, lon);
export const TOWNS = PLACES.map(([name, a, b, size]) => ({ name, at: place(a, b), size })), town = name => { const t = TOWNS.find(t => t.name === name); if (!t) { if (FL) return [0, 0]; throw Error('No such place: ' + name); } return t.at; };          // the Arras campaigns are read but not flown over Flanders
export const FIELDS = FL ? Object.fromEntries(Object.entries(FL.FIELDS).map(([k, p]) => [k, place(...p)])) : { filescamp: place(50.3156, 2.5471), brayelle: place(50.3656, 3.0353), roucourt: place(50.3345, 3.14) };

// ---------- the front line, north to south ----------
const traced = list => { const LINE = list.map(p => place(...p)).reverse(); return n => {
  if (n <= LINE[0][0]) return LINE[0][1]; if (n >= LINE.at(-1)[0]) return LINE.at(-1)[1]; let i = 1; while (LINE[i][0] < n) i++;
  const p = k => LINE[Math.max(0, Math.min(LINE.length - 1, k))], [a, b, c, d] = [p(i - 2), p(i - 1), p(i), p(i + 1)], h = c[0] - b[0], t = (n - b[0]) / h, m1 = (c[1] - a[1]) / (c[0] - a[0]) * h, m2 = (d[1] - b[1]) / (d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2 + 26 * Math.sin(n / 210) + 14 * Math.sin(n / 77);
}; };
export const front = traced(HERE.FRONTLINE);                                       // east coordinate of no man's land
// On the Somme the line runs almost east for long stretches. There "metres east of the front" is far more than metres from the front, so whatever is laid out beside the line asks these.
// Elsewhere, and in every flight plan, east is good enough. SLOPE: metres east for each metre north; ROAD: metres along the line, both every 20 m from south to north
const BEND = FL?.SLANT ? (() => { const a = -SIZE / 2 - 3000, N = Math.ceil((SIZE + 6000) / 20) + 1, slope = new Float32Array(N), road = new Float32Array(N); for (let i = 0; i < N; i++) { const n = a + i * 20; slope[i] = Math.max(-7, Math.min(7, (front(n + 260) - front(n - 260)) / 520)); road[i] = i ? road[i - 1] + 20 * Math.hypot(1, (slope[i] + slope[i - 1]) / 2) : 0; } return { a, N, slope, road }; })() : null;
const bent = (list, n) => { const u = Math.max(0, Math.min(BEND.N - 1.001, (n - BEND.a) / 20)), i = Math.floor(u); return list[i] + (list[i + 1] - list[i]) * (u - i); };
export const lean = n => BEND ? Math.hypot(1, bent(BEND.slope, n)) : 1;                   // how much farther east than from the line
export const gap = (n, e) => (e - front(n)) / lean(n);                                      // metres from the middle of no man's land; below 0 on the British side
export const beside = (n, o) => { if (!BEND) return [n, front(n) + o]; const c = bent(BEND.slope, n), L = Math.hypot(1, c); return [n - o * c / L, front(n) + o / L]; };          // o metres from the line, straight out from it
export const stretch = n => BEND ? bent(BEND.road, n) : n;                                  // metres along the line, and back to metres north
export const norths = s => { if (!BEND) return s; let a = 0, b = BEND.N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (BEND.road[m] > s) b = m; else a = m; } return BEND.a + 20 * (a + Math.max(0, Math.min(1, (s - BEND.road[a]) / (BEND.road[b] - BEND.road[a])))); };
// Ground that was fought over and left behind (the Somme): 0 to 1, by how much of it is still bare earth. OLD: metres east at which it begins and ends on this latitude
const straight = p => { const q = p.map(a => place(...a)).reverse(); return n => { let i = 1; while (i < q.length - 1 && q[i][0] < n) i++; const [a, b] = [q[i - 1], q[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (n - a[0]) / (b[0] - a[0]))); }; };
export const OLD = FL?.WASTE ? { how: FL.WASTE.how, from: straight(FL.WASTE.from), to: FL.WASTE.to ? straight(FL.WASTE.to) : front } : null;
export const waste = (n, e) => { if (!OLD) return 0; const a = e - OLD.from(n); if (a < 0) return 0; const b = OLD.to(n) - e; return b < 0 ? 0 : OLD.how * Math.min(1, a / 400, b / 200 + .5); };
export const torn = n => { const lat = ORIGIN[0] + n / KN; if (FL) { const T = FL.TORN; let i = 1; while (i < T.length - 1 && T[i][0] < lat) i++; const [a, b] = [T[i - 1], T[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (lat - a[0]) / (b[0] - a[0]))); } return AR.torn(lat); };   // how badly shelled
// The line of the two years before the battle of Arras. Where the armies had moved on from it, its craters and trenches stayed. Until then, and over Flanders, it is the front itself
export const scar = !FL && AR.OLDLINE ? traced(AR.OLDLINE) : front;
export const scarred = scar === front ? torn : n => Math.abs(scar(n) - front(n)) < 30 ? torn(n) : AR.oldTorn(ORIGIN[0] + n / KN);
export const oldTorn = n => AR.oldTorn(ORIGIN[0] + n / KN);
export const belt = (n, e) => scar === front ? Math.abs(gap(n, e)) : Math.min(Math.abs(e - front(n)), Math.abs(e - scar(n)));          // metres to the nearer of the two
export const PAST = FL ? [] : AR.PAST.map(traced);                                 // every line before this one: the villages on them were ruined already
export const APRIL = FL ? front : traced(AR.APRIL);

// ---------- sea and floods (Flanders only) ----------
const FLOODS = FL ? FL.flooding(place) : [];
export const seaward = (n, e) => FL ? n - FL.shore(e) : -1e9;                                    // metres out from the shore; below 0 on land
export const flooded = (n, e) => FL ? FL.depth(FLOODS, noise, n, e) : -1e9;                       // metres inside the water; below 0 it is dry
export const drowned = (n, e) => FL ? seaward(n, e) > 0 || flooded(n, e) > 0 : false;
// How far a point lies from a line on the map, in metres
const seg = (n, e, p) => { let best = 1e9; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / (x * x + y * y))), d = Math.hypot(n - a[0] - x * t, e - a[1] - y * t); if (d < best) best = d; } return best; };
export const away = seg;
// The ponds of the Somme valley and the moat of Ypres: does this point lie in one? Rings after the first are islands
const PONDS = FL?.PONDS || [];
export const inPond = (q, n, e) => { if (n < q.n0 || n > q.n1 || e < q.e0 || e > q.e1) return false; let odd = false; for (const p of q.rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (a > n !== c > n && e < (d - b) * (n - a) / (c - a) + b) odd = !odd; } return odd; };
export const ponded = (n, e) => PONDS.some(q => inPond(q, n, e));
export const dryland = (n, e, r = 0) => !FL || seaward(n, e) < -r && flooded(n, e) < -Math.min(r, 80) && !ponded(n, e) && !mouth(n, e, r);
// Within r metres of the Yser where it runs out over the beach, 80 m wide?
export const mouth = (n, e, r = 0) => { const v = RIVERS[MOUTH]; return !!v && seaward(n, e) > -3500 && away(n, e, v.p) < v.w / 2 + r; };
// Open sand, where neither a trench nor the men in it stay
export const beach = (n, e) => !!FL && seaward(n, e) > -120;

// ---------- lines on the map ----------
const path = (...p) => p.map(q => typeof q === 'string' ? town(q) : place(...q));
export const RIVERS = FL ? FL.RIVERS.map(r => ({ ...r, real: true })) : [
  { name: 'Scarpe', w: 22, p: path([50.351, 2.52], 'Aubigny-en-Artois', [50.348, 2.63], [50.338, 2.68], 'Marœuil', [50.313, 2.742], [50.305, 2.765], [50.3, 2.785], [50.2975, 2.81], [50.2965, 2.835], [50.2985, 2.873], [50.298, 2.9], [50.3055, 2.948], [50.322, 2.98], [50.331, 3.017], [50.334, 3.05], [50.35, 3.071], [50.368, 3.085], [50.39, 3.108], [50.42, 3.14], [50.425, 3.17]) },
  { name: 'Deûle canal', w: 24, p: path([50.334, 3.05], [50.36, 3.063], [50.398, 3.05], [50.418, 3.02], [50.437, 2.975], [50.458, 2.935], [50.468, 2.895], [50.505, 2.875], [50.55, 2.88]) },
  { name: 'Souchez', w: 8, p: path([50.378, 2.69], [50.386, 2.72], [50.394, 2.742], [50.408, 2.767], [50.413, 2.8], [50.422, 2.838], [50.445, 2.89]) },
  { name: 'Cojeul', w: 8, p: path([50.216, 2.8], [50.219, 2.838], [50.236, 2.866], [50.2505, 2.885], [50.2485, 2.93], [50.262, 2.985], [50.272, 3.02]) },
  { name: 'Sensée', w: 10, p: path([50.187, 2.855], [50.2, 2.88], [50.2147, 2.905], [50.2325, 2.914], [50.2475, 2.942], [50.262, 2.985], [50.275, 3.04], [50.274, 3.1], [50.267, 3.16]) },
];
const MOUTH = RIVERS.findIndex(r => r.name === 'Yser mouth');
export const ROADS = FL ? FL.ROADS : [
  path('Arras', [50.31, 2.7855], [50.354, 2.7965], 'Vimy', [50.409, 2.829], 'Lens', [50.49, 2.812], [50.53, 2.8]), path('Arras', 'Saint-Laurent-Blangy', 'Gavrelle', 'Fresnes-lès-Montauban', [50.343, 2.99], 'Brebières', 'Lambres-lez-Douai', 'Douai'),
  path('Arras', 'Tilloy-lès-Mofflaines', 'Guémappe', 'Vis-en-Artois', 'Dury', 'Marquion', [50.172, 3.19]), path('Arras', 'Beaurains', 'Mercatel', 'Boyelles', 'Ervillers', 'Bapaume'), path('Arras', 'Sainte-Catherine', [50.3375, 2.747], 'Souchez', 'Aix-Noulette', [50.5, 2.64]),
  path('Arras', 'Dainville', 'Beaumetz-lès-Loges', [50.205, 2.5]), path('Arras', [50.316, 2.7], [50.337, 2.62], 'Savy-Berlette', [50.36, 2.46]), path('Lens', 'Sallaumines', 'Hénin-Liétard', 'Flers-en-Escrebieux', 'Douai'), path('Lens', 'Loos-en-Gohelle', 'Mazingarbe', 'Nœux-les-Mines', [50.52, 2.65]),
  path('Lens', 'Harnes', 'Carvin', [50.52, 3.0]), path('Douai', 'Cantin', 'Aubigny-au-Bac', [50.2, 3.2]), path('Thélus', 'Farbus', 'Bailleul-Sir-Berthoult', 'Gavrelle', 'Plouvain'), path('Bapaume', 'Vaulx-Vraucourt', 'Lagnicourt', 'Quéant', 'Marquion'), path('Arras', 'Roclincourt', 'Bailleul-Sir-Berthoult', 'Oppy', 'Izel-lès-Équerchin', 'Douai'),
  path('Izel-lès-Hameau', 'Hermaville', 'Aubigny-en-Artois'), path('Avesnes-le-Comte', 'Izel-lès-Hameau', 'Habarcq', 'Duisans', 'Arras'), path('Croisilles', 'Bullecourt', 'Quéant'), path('Croisilles', 'Fontaine-lès-Croisilles', 'Vis-en-Artois'), path('Feuchy', 'Monchy-le-Preux', 'Boiry-Notre-Dame', 'Dury'), path('Givenchy-en-Gohelle', 'Vimy', 'Méricourt', 'Hénin-Liétard'),
];
export const RAILS = FL ? FL.RAILS : [path('Arras', [50.294, 2.803], [50.292, 2.84], 'Fampoux', 'Biache-Saint-Vaast', 'Vitry-en-Artois', 'Corbehem', 'Douai'), path([50.294, 2.803], [50.317, 2.823], [50.342, 2.843], [50.372, 2.829], [50.4, 2.838], 'Lens', 'Hénin-Liétard', 'Douai'), path('Arras', 'Achicourt', [50.215, 2.79], 'Achiet-le-Grand'), path('Arras', 'Marœuil', 'Aubigny-en-Artois', [50.36, 2.46]), path('Lens', 'Liévin', 'Bully-les-Mines', 'Nœux-les-Mines')];
if (!FL) { for (const v of RIVERS) if (REAL.rivers[v.name]) { v.p = REAL.rivers[v.name]; v.real = true; } REAL.roads.forEach((p, i) => { if (p) ROADS[i] = p; }); REAL.rails.forEach((p, i) => { if (p) RAILS[i] = p; }); }       // surveyed lines replace the hand-traced ones
// Rounded corners for painting and digging; heights keep the plain line
const round = p => { for (let k = 0; k < 2; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p.at(-1)); p = q; } return p; }; for (const r of RIVERS) r.bank = r.real ? round(r.p) : r.p;
export const ERASE = FL ? [] : MOTORWAY.map(([a, b]) => place(a, b));          // the motorway that was already open when the photos were taken
export const SUBURBS = FL ? [] : FADE.map(([a, b, r]) => [...place(a, b), r]);          // built up since 1917: the old air photos fade out here
// Rear lines. The named ones are German. `old`: a front line that was left behind, which is drawn on the ground but not on the maps
const LEFT = scar === front ? [] : [-240, 150].flatMap(o => { const out = []; let p = []; for (let n = -SIZE / 2; n <= SIZE / 2; n += 200) { if (Math.abs(scar(n) - front(n)) > 900) p.push([n, scar(n) + o]); else if (p.length) { if (p.length > 3) out.push(p); p = []; } } if (p.length > 3) out.push(p); return out.map(p => ({ name: 'Old front line', old: true, p })); });
export const TRENCHES = [...HERE.TRENCHES.map(t => ({ name: t.name, p: path(...t.p) })), ...LEFT];
// Woods: [lat, lon, half length, half width, turn, smashed]. Named ones are real, sized by eye.
export const WOODS = (FL ? FL.WOODS : [[50.3585, 2.829, 700, 260, .5, 1], [50.3745, 2.779, 700, 330, .6, 1], [50.386, 2.783, 420, 230, .4, 1], [50.349, 2.8915, 330, 230, 0, 1], [50.2665, 2.9185, 230, 200, 0, 1], [50.2735, 2.912, 260, 160, .3, 1], [50.176, 3.12, 1500, 1000, .2, 0], [50.398, 2.71, 1100, 420, .1, 1], [50.31, 2.625, 900, 420, .4, 0], [50.362, 2.675, 1100, 480, .3, 0], [50.427, 2.665, 1500, 420, .1, 0], [50.385, 3.02, 500, 300, .5, 0], [50.46, 3.07, 1300, 900, .4, 0], [50.435, 3.17, 1300, 900, 0, 0], [50.295, 3.03, 600, 260, .3, 0], [50.4, 2.93, 330, 230, .2, 0]]).map(([a, b, l, w, t, s]) => ({ at: place(a, b), l, w, t, smashed: !!s }));
for (let i = 0; i < 260; i++) { const n = (hash(i, 71) - .5) * SIZE * .97, e = (hash(i, 72) - .5) * SIZE * .97; if (belt(n, e) > 1500 && dryland(n, e, 900) && !TOWNS.some(t => Math.hypot(t.at[0] - n, t.at[1] - e) < 500 * t.size)) WOODS.push({ at: [n, e], l: 90 + hash(i, 73) * 260, w: 60 + hash(i, 74) * 130, t: hash(i, 75) * 3.1, smashed: false }); }       // small copses, invented
export const HEAPS = (FL ? [] : ['Lens', 'Liévin', 'Avion', 'Harnes', 'Loos-en-Gohelle', 'Hénin-Liétard', 'Méricourt', 'Billy-Montigny', 'Courrières', 'Dourges', 'Oignies', 'Bully-les-Mines', 'Sallaumines', 'Hersin-Coupigny', 'Mazingarbe', 'Drocourt', 'Waziers', 'Angres']).map((t, i) => { const [n, e] = town(t), a = hash(i, 5) * 6.3, R = 750 + hash(i, 6) * 500; return { at: [n + Math.cos(a) * R, e + Math.sin(a) * R], h: 22 + hash(i, 7) * 26 }; });   // pit heaps at the mining towns: real industry, invented spots

// ---------- the battlefield, dug the same way for the picture and for the ground itself ----------
export const WORKS = [-1150, -640, -330, -190, -95, 95, 200, 350, 620, 900];       // fire, support and reserve trenches, metres east of the middle of no man's land
export const dugout = (o, q) => { const n = q * 25; if (BEND) return beside(n, o + (noise(n / 420, o) - .5) * Math.abs(o) * .5 + (q & 1 ? 6 : -6)); return [n, front(n) + o + (noise(n / 420, o) - .5) * Math.abs(o) * .5 + (q & 1 ? 6 : -6)]; };      // point q of a trench: a kink every 25 m
// The whole of one trench between two distances north. Fire and support trenches have bays and traverses, so one shell or one raider could not rake them; the rest only wander.
// Real bays were 4 to 5 m with 3 m traverses (Smith, Trench Warfare, 1917). Here they are twice that, the least the half-metre ground can show
const BAY = 9, TRAVERSE = 6, STEP = 5.5;
const bends = (o, n0, n1) => {          // the same along a line that turns: counted in metres along it
  const p = [], P = Math.abs(o) + 80, s0 = stretch(n0 - P), s1 = stretch(n1 + P), out = (s, d) => beside(norths(s), o + (noise(s / 420, o) - .5) * Math.abs(o) * .5 + d);
  if (Math.abs(o) > 350) { for (let q = Math.floor(s0 / 25); q <= Math.ceil(s1 / 25); q++) p.push(out(q * 25, q & 1 ? 6 : -6)); return p; }
  const L = BAY + TRAVERSE, back = Math.sign(o) * STEP, w = s => (noise(s / 60, o + 3) - .5) * 14; for (let q = Math.floor(s0 / L); q <= Math.ceil(s1 / L); q++) { const s = q * L, a = w(s), b = w(s + BAY); p.push(out(s, a), out(s + BAY, b), out(s + BAY, b + back), out(s + L, w(s + L) + back)); } return p;
};
export const works = (o, n0, n1) => { if (BEND) return bends(o, n0, n1); const p = []; if (Math.abs(o) > 350) { for (let q = Math.floor(n0 / 25) - 2; q <= Math.ceil(n1 / 25) + 2; q++) p.push(dugout(o, q)); return p; } const L = BAY + TRAVERSE, back = Math.sign(o) * STEP, at = n => front(n) + o + (noise(n / 420, o) - .5) * Math.abs(o) * .5 + (noise(n / 60, o + 3) - .5) * 14; for (let q = Math.floor(n0 / L) - 2; q <= Math.ceil(n1 / L) + 2; q++) { const n = q * L, e = at(n), f = at(n + BAY); p.push([n, e], [n + BAY, f], [n + BAY, f + back], [n + L, at(n + L) + back]); } return p; };
export const saps = (n0, n1) => BEND ? [Math.floor(stretch(n0 - 1100) / 230), stretch(n1 + 1100) / 230] : [Math.floor((n0 - 700) / 230), (n1 + 700) / 230];          // which communication trenches may cross this stretch
export const sap = c => { const out = [], side = c & 1 ? -1 : 1; if (BEND) { let s = c * 230 + hash(c, 3) * 150; for (let o = 95; o < 1140; o += 45) { out.push(beside(norths(s), side * o)); s += (hash(c * 7.3, o + 45) - .5) * 64; } return out; } let n = c * 230 + hash(c, 3) * 150, o = 95; out.push([n, front(n) + side * o]); while (o < 1100) { o += 45; n += (hash(c * 7.3, o) - .5) * 64; out.push([n, front(n) + side * o]); } return out; };  // communication trenches
export const PIT = 15, pit = (i, j) => {                                                 // the shell hole in one 15 m square, if there is one
  const n = (i + hash(i + 5, j)) * PIT, x = (j + hash(i, j + 5)) * PIT, was = Math.abs(x - scar(n)) < Math.abs(x - front(n)), m = Math.min(1.1, was ? scarred(n) : torn(n)), d = belt(n, x), odds = .9 * m * Math.exp(-((d / (330 + 520 * m)) ** 2)) + .02 * (d < 2200 ? m : 0) + (OLD ? .34 * waste(n, x) : 0), luck = hash(i, j) / (FL ? FL.POUNDED : 1); if (luck > odds * 1.55 || mouth(n, x, 14)) return null; const /* guns fired at something, so holes lie in clusters */ thick = noise(i / 7 + 31, j / 7) * .65 + noise(i / 2.6, j / 2.6 + 17) * .35; if (luck > odds * Math.max(.12, Math.min(1.55, (thick - .3) * 4))) return null; const u = hash(j + 9, i); return { n, e: (j + hash(i, j + 5)) * PIT, r: 1.3 + 5.2 * u * u * u + 1.2 * u, wet: hash(i + 3, j + 3) < (FL ? FL.PUDDLES ?? .72 : .3) };
};
export const rear = TRENCHES.map(t => { const p = []; for (let i = 1; i < t.p.length; i++) { const [a, b] = [t.p[i - 1], t.p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / 32); for (let s = 0; s < m; s++) { const q = s / m, z = s % 2 ? 6 : -6, w = (noise((a[0] + (b[0] - a[0]) * q) / 500, 8) - .5) * 160; p.push([a[0] + (b[0] - a[0]) * q + z, a[1] + (b[1] - a[1]) * q + z + w]); } } return { wide: t.name === 'Hindenburg Line', lines: (t.name === 'Hindenburg Line' ? [0, 170] : [0, 110]).map(o => p.map(([n, e]) => [n, e + o])) }; });

// ---------- height ----------
// The same, but only as far as `most`: stretches of 12 pieces that lie farther off are not looked at. Laying out the ground asks this 800,000 times
const boxes = new Map(); export const within = (n, e, p, most) => {
  let list = boxes.get(p), best = 1e9; if (!list) { list = []; for (let i = 0; i < p.length - 1; i += 12) { const q = p.slice(i, i + 13), a = q.map(v => v[0]), b = q.map(v => v[1]); list.push([Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b), q]); } boxes.set(p, list); }
  for (const [n0, n1, e0, e1, q] of list) if (n > n0 - most && n < n1 + most && e > e0 - most && e < e1 + most) best = Math.min(best, seg(n, e, q)); return best;
};
const SPOT = [[50.316, 2.547, 138], [50.278, 2.53, 142], [50.36, 2.53, 105], [50.45, 2.55, 85], [50.49, 2.65, 38], [50.52, 2.8, 26], [50.46, 2.79, 58], [50.433, 2.828, 40], [50.42, 2.75, 72], [50.41, 2.9, 44], [50.414, 2.965, 30], [50.49, 2.96, 24], [50.45, 3.05, 25], [50.366, 3.035, 30], [50.371, 3.079, 24], [50.33, 3.15, 42], [50.38, 3.15, 20], [50.35, 2.95, 46], [50.35, 2.89, 56], [50.33, 2.89, 58], [50.34, 2.85, 66], [50.32, 2.8, 98], [50.34, 2.755, 98], [50.35, 2.69, 104], [50.32, 2.69, 88], [50.293, 2.775, 70], [50.262, 2.72, 98], [50.24, 2.66, 112], [50.264, 2.8, 92], [50.284, 2.838, 88], [50.255, 2.835, 98], [50.27, 2.892, 98], [50.25, 2.95, 62], [50.235, 2.8, 95], [50.2, 2.79, 108], [50.21, 2.88, 84], [50.225, 2.89, 92], [50.192, 2.928, 88], [50.15, 2.9, 116], [50.104, 2.85, 122], [50.13, 2.7, 135], [50.16, 2.6, 142], [50.18, 2.98, 80], [50.19, 3.05, 72], [50.13, 3.05, 98], [50.16, 3.15, 66], [50.24, 3.02, 78], [50.25, 3.12, 45], [50.3, 3.0, 55], [50.31, 3.09, 46], [50.54, 2.55, 30], [50.54, 3.12, 28]].map(([a, b, h]) => [...place(a, b), h]);
const CREST = path([50.398, 2.762], [50.3795, 2.7735], [50.366, 2.79], [50.355, 2.806], [50.343, 2.823], [50.325, 2.843]), TOPS = [122, 143, 134, 130, 116, 100], LORETTE = path([50.401, 2.719], [50.404, 2.69], [50.402, 2.66]);
function rough(n, e) {
  let s = 0, w = 0; for (const [a, b, h] of SPOT) { const q = 1 / (((n - a) ** 2 + (e - b) ** 2) / 1e6 + .7) ** 1.7; s += q * h; w += q; } let z = s / w;
  // Vimy Ridge: easy slope on the British side, steep drop on the German side
  let best = 1e9, side = 1, top = 0; for (let i = 1; i < CREST.length; i++) { const [a, b] = [CREST[i - 1], CREST[i]], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y), t = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / (L * L))), d = Math.hypot(n - a[0] - x * t, e - a[1] - y * t); if (d < best) { best = d; side = Math.sign((e - a[1]) * -x + (n - a[0]) * y) || 1; top = TOPS[i - 1] + (TOPS[i] - TOPS[i - 1]) * t; } }
  const east = side > 0, k = Math.exp(-((best / (east ? 620 : 2100)) ** 2)); if (east) z = Math.min(z, z + (62 - z) * .75 * Math.exp(-(((best - 1500) / 1300) ** 2))); z += (top - z) * k;
  const l = seg(n, e, LORETTE); z += (163 - z) * Math.exp(-((l / 620) ** 2));
  const m = Math.hypot(n - town('Monchy-le-Preux')[0], e - town('Monchy-le-Preux')[1]); z += (110 - z) * Math.exp(-((m / 900) ** 2));
  z += (noise(n / 1300 + 9, e / 1300) - .5) * 13 + (noise(n / 520, e / 520 + 4) - .5) * 4;
  for (const r of RIVERS) { const W = r.w > 12 ? 620 : 380, d = within(n, e, r.p, W * 3); if (d > W * 3) continue; const bed = r.name === 'Scarpe' ? 24 + 38 * Math.max(0, Math.min(1, (3050 - e + 9000) / 15000)) + Math.max(0, -e - 4000) / 1000 * 2.2 : z - (r.w > 12 ? 4 : 13); z += (Math.min(z, bed) - z) * Math.exp(-((d / W) ** 2)); }
  return z;
}
const M = SIZE / CELL + 1; let GRID = null;
export function* gridding() { if (GRID) return GRID; if (FL) return (GRID = FL.heights()); const g = new Float32Array(M * M); for (let j = 0; j < M; j++, yield) for (let i = 0; i < M; i++) g[j * M + i] = rough(SIZE / 2 - j * CELL, i * CELL - SIZE / 2); return (GRID ||= g); }
export const grid = () => GRID || whole(gridding());       // rows run north to south, like the drawn mesh
export const setGrid = g => { GRID = g; };
export const live = { height: null };                                               // set when measured ground is on disk
export const height = (n, e) => {
  const real = live.height && live.height(n, e); if (real != null) return real;                                                  // the same triangles the screen draws, so wheels meet the ground
  const g = grid(), u = Math.max(0, Math.min(M - 1.001, (e + SIZE / 2) / CELL)), v = Math.max(0, Math.min(M - 1.001, (SIZE / 2 - n) / CELL)), i = Math.floor(u), j = Math.floor(v), x = u - i, y = v - j, k = j * M + i, a = g[k], b = g[k + M], c = g[k + M + 1], d = g[k + 1];
  return x + y <= 1 ? a + x * (d - a) + y * (b - a) : c + (1 - x) * (b - c) + (1 - y) * (d - c);
};
export const ground = (n, e) => Math.abs(n) < SIZE / 2 && Math.abs(e) < SIZE / 2 ? height(n, e) : FL && seaward(n, e) > 0 ? 0 : 20;
