// Flanders in the terms country.js asks for: the grid of heights, the shore, the floods. Loaded only when that front is flown.
import { COAST, GROUND } from './ground.js';
import { FLOODS as FLOOD } from './front.js';
import { unpack } from '../packed.js';
export { PLACES } from './places.js';
import { RIVERS as SURVEYED } from './lines.js';
import { MOAT } from './moat.js';
export { ROADS, RAILS } from './lines.js';
export * from './front.js';

export const SIZE = 60000,
  CELL = 125,
  ORIGIN = [50.99, 2.83];
const SEA = 0,
  POLDER = 0.9; // the floods lie level at this height

export const heights = () => unpack(GROUND, SIZE / CELL + 1);

// ---------- the shore ----------
// It runs from west-south-west to east-north-east without ever turning back, so one distance north for each distance east describes it.
// Beyond the map it goes on past Gravelines and Calais on one side and Zeebrugge and Cadzand on the other, from their positions
const [FROM, STEP, NORTH] = COAST,
  KE = 111320 * Math.cos((ORIGIN[0] * Math.PI) / 180),
  FAR = [[50.87, 1.58], [50.967, 1.85], [51.005, 2.1], null, [51.335, 3.19], [51.372, 3.38], [51.4, 3.52], [51.42, 3.85]].map(
    p => p && [(p[1] - ORIGIN[1]) * KE, (p[0] - ORIGIN[0]) * 111230],
  ),
  SHORE = [...FAR.slice(0, 3), [FROM, NORTH[0]], [FROM + STEP * (NORTH.length - 1), NORTH.at(-1)], ...FAR.slice(4)];
export function shore(e) {
  const u = (e - FROM) / STEP;
  if (u >= 0 && u < NORTH.length - 1) {
    const i = Math.floor(u);
    return NORTH[i] + (NORTH[i + 1] - NORTH[i]) * (u - i);
  }
  let i = 1;
  while (i < SHORE.length - 1 && SHORE[i][0] < e) i++;
  const [a, b] = [SHORE[i - 1], SHORE[i]];
  return a[1] + ((b[1] - a[1]) * (e - a[0])) / (b[0] - a[0]);
}

// Below Nieuport the Yser is a tidal channel, and runs on over the beach. Its width there is by eye
export const RIVERS = SURVEYED.flatMap(r => {
  if (r.name !== 'Yser') return [r];
  const i = r.p.findIndex(([n, e]) => n > 14000 && n - shore(e) > -2700),
    [n, e] = r.p.at(-1);
  return [
    { ...r, p: r.p.slice(0, i + 1) },
    { ...r, name: 'Yser mouth', w: 80, p: [...r.p.slice(i), [n + 170, e - 60], [n + 420, e - 130]] },
  ];
});

export const LEVEL = true; // its water is laid level (pools.js)
// The moat of Ypres held water (Australian War Memorial P00437.020, about 1917: swans on it below the ramparts). [north, east] points of each shore, and the box they lie in
export const PONDS = MOAT.map(rings => {
  const r = rings.map(p => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]])),
    n = r[0].map(q => q[0]),
    e = r[0].map(q => q[1]);
  return { rings: r, n0: Math.min(...n), n1: Math.max(...n), e0: Math.min(...e), e1: Math.max(...e) };
});

// ---------- the floods ----------
export const flooding = place =>
  // [boxes and rings in metres]
  FLOOD.map(ring => {
    const p = ring.map(q => place(...q)),
      n = p.map(q => q[0]),
      e = p.map(q => q[1]);
    return { p, box: [Math.min(...n) - 90, Math.max(...n) + 90, Math.min(...e) - 90, Math.max(...e) + 90] };
  });
// How far inside the water a place is, in metres; below 0 it is dry. The edge wanders, and rises stand out as islands: both invented
export function depth(floods, noise, n, e) {
  // field dykes and farm tracks still stand out of the water here and there
  const u = (n * 0.94 + e * 0.34) / 310 + noise(n / 900, e / 900) * 0.8,
    v = (e * 0.94 - n * 0.34) / 230 + noise(e / 800 + 4, n / 800) * 0.8,
    near = Math.min(Math.abs(u - Math.round(u)) * 310, Math.abs(v - Math.round(v)) * 230),
    dyke = near < 14 ? (1 - near / 14) * Math.max(0, noise(n / 75 + 50, e / 75) - 0.36) * 150 : 0;
  let best = -1e9;
  for (const { p, box } of floods) {
    if (n < box[0] || n > box[1] || e < box[2] || e > box[3]) continue;
    let inside = false,
      d = 1e9;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = [p[i], p[j]],
        x = b[0] - a[0],
        y = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / (x * x + y * y)));
      d = Math.min(d, Math.hypot(n - a[0] - x * t, e - a[1] - y * t));
      if (a[0] > n !== b[0] > n && e < ((b[1] - a[1]) * (n - a[0])) / (b[0] - a[0]) + a[1]) inside = !inside;
    }
    const island = Math.max(0, noise(n / 520 + 60, e / 520 + 9) * 0.7 + noise(n / 170, e / 170 + 30) * 0.3 - 0.6) * 2200;
    best = Math.max(best, Math.min(60, (inside ? d : -d) + (noise(n / 140 + 8, e / 140) - 0.5) * 110 - island) - (inside ? dyke * 2 : 0));
  }
  return best;
}

// Dunes along the shore, up to about 15 m: the 30 m survey hardly sees them. Real as a belt, invented one by one
export const dune = (noise, d, n, e) => {
  if (d < 70 || d > 1500) return 0;
  const belt = Math.min(1, (d - 70) / 90) * Math.min(1, (1500 - d) / 700),
    a = noise(n / 95 + 5, e / 95),
    b = noise(n / 38, e / 38 + 3);
  return belt * (Math.pow(a, 1.6) * 13 + b * 3);
};
export { SEA, POLDER };
