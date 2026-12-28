// What moves behind the lines, and when: columns on the real roads and trains on the real railways. No graphics, so tests can use it.
// Everything is a fixed timetable: where a wagon is depends only on the time, so a replay shows the same traffic as the flight.
// The roads and railways are surveyed (lines.js). Which column is where is invented; how they are made up is in docs/ground-life.md.
import { ROADS, RAILS, SIZE, FL, front, hash } from './country.js';

const EDGE = SIZE / 2 - 300, STEP = 8;

// A road or railway as points every 8 m, so that finding a place on it is a look-up
export class Line {
  constructor(p) {
    const s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.L = s.at(-1);
    this.count = Math.floor(this.L / STEP) + 1;
    this.n = new Float32Array(this.count);
    this.e = new Float32Array(this.count);
    for (let i = 0, j = 1; i < this.count; i++) {
      while (j < p.length - 1 && s[j] < i * STEP) j++;
      const f = (i * STEP - s[j - 1]) / (s[j] - s[j - 1] || 1);
      this.n[i] = p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f;
      this.e[i] = p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f;
    }
    // take the kinks out, or a long wagon would jump round them
    for (let k = 0; k < 4; k++) for (const a of [this.n, this.e]) for (let i = 1, was = a[0]; i < this.count - 1; i++) [was, a[i]] = [a[i], (was + 2 * a[i] + a[i + 1]) / 4];
    this.turn = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      const a = Math.max(0, i - 1), b = Math.min(this.count - 1, i + 1);
      this.turn[i] = Math.atan2(this.e[b] - this.e[a], this.n[b] - this.n[a]);
    }
    this.h = new Float32Array(this.count);
    this.seen = new Int32Array(this.count).fill(-1); // which state of the ground each height was read from
  }
  // Stretches that keep(n, e) allows, longer than `least`: [[from, to], ...] in metres along the line
  stretches(keep, least) {
    const out = [];
    let a = -1;
    for (let i = 0; i <= this.count; i++) {
      const ok = i < this.count && Math.abs(this.n[i]) < EDGE && Math.abs(this.e[i]) < EDGE && keep(this.n[i], this.e[i], i);
      if (ok && a < 0) a = i;
      else if (!ok && a >= 0) {
        if ((i - 1 - a) * STEP > least) out.push([a * STEP, (i - 1) * STEP]);
        a = -1;
      }
    }
    return out;
  }
}
export const STRIDE = STEP;

// What a column is made of: [kind, metres to the next one, how many], in marching order
const run = (kind, gap, n) => Array.from({ length: n }, () => [kind, gap]);
const COLUMNS = {
  A: {
    foot: [
      [4, h => [['rider', 6], ...run('four', 1.9, 30 + h * 24), ['gap', 9], ...run('four', 1.9, 30 + h * 20), ['wagon', 13], ['cooker', 13], ['cart', 11]]], // two companies with their cooker and wagons
      [4, h => run('wagon', 13, 6 + h * 16)],
      [2, h => [['rider', 6], ...run('gun', 19, 6), ...run('wagon', 13, 3 + h * 5)]], // a field battery on the move
      [1.6, h => run('mule', 4.2, 12 + h * 24)],
      [1.2, h => [['rider', 5], ...run('pair', 3.6, 16 + h * 34)]], // cavalry
    ],
    motor: [
      [5, h => run('lorry', 23, 8 + h * 18)],
      [1.5, h => run('bus', 23, 6 + h * 12)],
      [2, h => run('ambulance', 23, 2 + h * 5)],
      [2, () => [['car', 23]]],
    ],
  },
  C: {
    foot: [
      [3, h => [['rider', 6], ...run('four', 1.9, 28 + h * 24), ['wagon', 13], ['cooker', 13]]],
      [5, h => run('wagon', 13, 4 + h * 9)],
      [1.6, h => [['rider', 6], ...run('gun', 19, 4), ...run('wagon', 13, 3)]],
    ],
    motor: [
      [3, h => run('lorry', 23, 4 + h * 8)],
      [1.5, () => [['car', 23]]],
    ],
  },
};
export const PACE = { foot: 1.35, motor: 4.4 }; // m/s: three miles an hour, and the ten that lorries in convoy kept to
const pick = (list, u) => {
  let q = u * list.reduce((a, l) => a + l[0], 0);
  for (const [w, f] of list) if ((q -= w) <= 0) return f;
  return list.at(-1)[1];
};

export const roads = ROADS.map(p => new Line(p));
export const rails = RAILS.map(p => new Line(p));
/* A lane is one direction of one stretch of road. Everything in it goes at the same pace, and what leaves at one end comes in
   again at the other. columns: {id, lane, at, long, units: [[kind, metres behind the head], ...]} */
export const lanes = [], columns = [];
// Two surveyed roads often share a stretch on their way out of a town. Only the first of them carries traffic there
const used = new Set(), cell = (n, e) => Math.round(n / 24) * 10007 + Math.round(e / 24);
const taken = line => {
  const both = Array.from(line.n, (n, i) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => used.has(cell(n + a * 24, line.e[i] + b * 24)))));
  for (let i = 0, a = 0; i <= both.length; i++) if (!both[i]) {
    if (i - a < 14) both.fill(false, a, i); // a crossing is not a shared stretch
    a = i + 1;
  }
  line.n.forEach((n, i) => used.add(cell(n, line.e[i])));
  return both;
};
roads.forEach((line, r) => {
  const both = taken(line);
  for (const side of ['A', 'C'])
    for (const [a, b] of line.stretches((n, e, i) => !both[i] && (side === 'A' ? e - front(n) < -1800 : e - front(n) > 2600), 1500))
      for (const way of [1, -1])
        for (const sort of ['foot', 'motor']) {
          const lane = { line, side, a, b, way, sort, halts: [], v: PACE[sort], off: sort === 'foot' ? 3.9 : 1.25, P: b - a }, key = r * 97 + a * 0.13 + (way > 0 ? 0 : 11) + (sort === 'foot' ? 0 : 5);
          lanes.push(lane);
          let at = hash(key, 1) * 900, k = 0;
          while (at < lane.P) {
            const u = hash(key, ++k + 10), mid = way > 0 ? a + at : b - at, i = Math.min(line.count - 1, Math.floor(mid / STEP)), d = Math.abs(line.e[i] - front(line.n[i])), busy = side === 'A' ? (d < 12000 ? 1 : 2.4) : 3.4;
            const units = [];
            let q = 0;
            for (const [kind, gap] of pick(COLUMNS[side][sort], u)(hash(key + 3, k))) {
              if (kind !== 'gap') units.push([kind, q]);
              q += gap;
            }
            if (at + q > lane.P) break;
            columns.push({ id: columns.length, lane, at: at + q, long: q, units, struck: [] });
            at += q + (sort === 'foot' ? 260 : 700) * busy * (0.5 + hash(key + 7, k) * 1.4);
          }
        }
});
// How far the columns of a lane have come by time t. When one is attacked the whole lane stops for a while, so none runs into the next
export const HALT = 75;
export function gone(lane, t) {
  let lost = 0;
  for (const h of lane.halts) if (t > h) lost += Math.min(HALT, t - h);
  return lane.v * (t - lost);
}
export const halted = (lane, t) => lane.halts.some(h => t >= h && t < h + HALT);
// Seconds since a column was last attacked, while its men are still off the road; otherwise -1
export const hiding = (c, t) => {
  for (const h of c.struck) if (t >= h && t < h + HALT) return t - h;
  return -1;
};
// Metres along the road of a unit `back` metres behind the head
export const along = (c, back, went) => {
  const { a, b, way, P } = c.lane, x = (((c.at - back + went) % P) + P) % P;
  return way > 0 ? a + x : b - x;
};

// ---------- trains ----------
// Each line works to and fro: up to the railhead, a stop, and back. The engine is always in front
const some = (kind, n) => Array(Math.floor(n)).fill(kind);
const TRAINS = {
  supply: h => ['engine', 'tender', ...some('van', 14 + h * 12), ...some('open', 6 + h * 6), 'van'],
  guns: h => ['engine', 'tender', 'van', ...some('open', 20 + h * 8), 'van'],
  troops: h => ['engine', 'tender', 'coach', ...some('van', 26 + h * 8), 'coach'],
  hospital: () => ['engine', 'tender', ...some('ward', 11)],
};
export const LONG = { engine: 10.6, tender: 6.6, van: 8.2, open: 7.6, coach: 13.2, ward: 16.4 }; // over the buffers
const SERVICES = FL
  ? FL.SERVICES
  : [
    [0, 'C', d => d > 8000, 3], // Vitry to Douai
    [1, 'C', d => d > 7000, 3], // Hénin-Liétard to Douai
    [3, 'A', d => d < -4200, 5], // west of Arras to Savy and beyond: the line that fed the battle
    [4, 'A', d => d < -4200, 2], // Bully to Nœux-les-Mines
  ];
export const RUN = 7.5, REST = 150; // m/s and s
export const trains = [];
SERVICES.forEach(([r, side, keep, n], i) => {
  const line = rails[r], best = line.stretches((q, e) => keep(e - front(q)), 2500).sort((x, y) => y[1] - y[0] - (x[1] - x[0]))[0];
  if (!best) return;
  for (let k = 0; k < n; k++) {
    const h = hash(i * 7 + k, 77), u = hash(i + 3, k * 5 + 1), kind = side === 'A' ? ['guns', 'hospital', 'supply', 'troops', 'supply'][(k + (n < 3 ? 2 : 0)) % 5] : u < 0.6 ? 'supply' : 'troops', cars = [];
    let q = 0;
    for (const c of TRAINS[kind](h)) {
      const half = LONG[c] / 2 + 0.25;
      cars.push([c, q + half]);
      q += half * 2;
    }
    const long = q, a = best[0] + 20, b = best[1] - 20, T = (b - a - long) / RUN;
    trains.push({ id: trains.length, line, side, kind, cars, long, a, b, T, stop: Infinity, late: (k / n) * 2 * (T + REST) });
  }
});
// Where the head of a train is and which way it goes: {s, way, v}. It gathers speed and slows over about 400 m
export function train(q, t) {
  if (t > q.stop) t = q.stop + 14 * (1 - Math.exp((q.stop - t) / 14)); // its engine is hit: it rolls to a stand
  const C = 2 * (q.T + REST), x = (((t + q.late) % C) + C) % C, back = x >= q.T + REST, y = back ? x - q.T - REST : x, D = q.b - q.a - q.long, far = q.T, up = Math.min(110, far / 3), top = D / (far - up);
  const go = y < up ? (top * y * y) / (2 * up) : y < far - up ? top * (y - up / 2) : y < far ? D - (top * (far - y) ** 2) / (2 * up) : D, v = y < up ? (top * y) / up : y < far - up ? top : y < far ? (top * (far - y)) / up : 0;
  return back ? { s: q.b - q.long - go, way: -1, v } : { s: q.a + q.long + go, way: 1, v };
}
