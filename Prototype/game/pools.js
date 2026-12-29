// Lays the water of a moat level. A survey measures the walls of today and the water of the day it was flown, and its shores never quite match the map,
// so without this the water would climb the banks. Each stretch between two dams gets one level; the ground beside it is cut or raised to meet it at the shore.
const REACH = 16, // how far from the shore the ground is still changed, metres
  OVER = 2.5; // the painted water runs this far past the line on the map

// The level of one stretch: what most of the heights in the middle of it lie at. read(n, e): the height before anything was dug
export function levelOf(q, inside, read) {
  const all = [];
  for (const step of [6, 3, 1.5]) {
    for (let n = q.n0; n <= q.n1; n += step)
      for (let e = q.e0; e <= q.e1; e += step) {
        // well away from the shore, or a slanting bank would lift it
        const mid = [-1, 0, 1].every(a => [-1, 0, 1].every(b => inside(q, n + a * step, e + b * step)));
        if (!mid) continue;
        const z = read(n, e);
        if (z !== null) all.push(z);
      }
    if (all.length > 24) break;
  }
  if (!all.length) return null;
  all.sort((a, b) => a - b);
  return all[Math.floor(all.length * 0.35)];
}
// The map cuts one water into pieces at every bridge. Pieces that touch and lie within half a metre of each other are one water, and get the level of the biggest; where the step is larger there is a dam
export function agree(ponds, levels) {
  const size = q => (q.n1 - q.n0) * (q.e1 - q.e0),
    touch = (p, q) =>
      p.n0 <= q.n1 + 1 &&
      q.n0 <= p.n1 + 1 &&
      p.e0 <= q.e1 + 1 &&
      q.e0 <= p.e1 + 1 &&
      p.rings.some(r => r.some(([a, b]) => q.rings.some(s => s.some(([n, e]) => Math.hypot(a - n, b - e) < 1.5)))),
    out = levels.slice(),
    done = new Set(),
    order = ponds.map((_, i) => i).sort((a, b) => size(ponds[b]) - size(ponds[a]));
  for (const first of order) {
    if (done.has(first) || out[first] === null) continue;
    const todo = [first];
    done.add(first);
    while (todo.length) {
      const i = todo.pop();
      out[i] = out[first];
      for (const j of order)
        if (!done.has(j) && touch(ponds[i], ponds[j]) && (levels[j] === null || Math.abs(levels[j] - out[first]) < 0.5)) {
          done.add(j);
          todo.push(j);
        }
    }
  }
  return out;
}
// How far every point near the shore lies from it, in metres: below 0 in the water. [place in the tile, distance]
export function* shoreline(q, S, c, north, west, FULL) {
  if (q.n1 + REACH + OVER < north - S || q.n0 - REACH - OVER > north || q.e1 + REACH + OVER < west || q.e0 - REACH - OVER > west + S)
    return;
  const far = REACH + OVER,
    near = new Map(),
    row = n => Math.round((north - n) / c),
    y0 = Math.max(0, Math.floor((north - q.n1 - far) / c)),
    y1 = Math.min(FULL - 1, Math.ceil((north - q.n0 + far) / c));
  for (const p of q.rings)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[j],
        x = p[i][0] - a,
        y = p[i][1] - b,
        L = x * x + y * y || 1;
      for (let v = Math.max(y0, row(Math.max(a, p[i][0]) + far) - 1); v <= Math.min(y1, row(Math.min(a, p[i][0]) - far) + 1); v++)
        for (
          let u = Math.max(0, Math.floor((Math.min(b, p[i][1]) - far - west) / c));
          u <= Math.min(FULL - 1, Math.ceil((Math.max(b, p[i][1]) + far - west) / c));
          u++
        ) {
          const n = north - v * c - a,
            e = west + u * c - b,
            t = Math.max(0, Math.min(1, (n * x + e * y) / L)),
            d = Math.hypot(n - x * t, e - y * t),
            o = v * FULL + u;
          if (d < far && !(near.get(o) <= d)) near.set(o, d);
        }
    }
  for (let v = y0; v <= y1; v++) {
    // where this row of points crosses the shore: between the first and the second crossing lies water, and so on
    const n = north - v * c,
      at = [];
    for (const p of q.rings)
      for (let i = 0, j = p.length - 1; i < p.length; j = i++)
        if (p[i][0] > n !== p[j][0] > n) at.push(p[i][1] + ((p[j][1] - p[i][1]) * (n - p[i][0])) / (p[j][0] - p[i][0]));
    at.sort((a, b) => a - b);
    for (let u = Math.max(0, Math.floor((q.e0 - far - west) / c)); u <= Math.min(FULL - 1, Math.ceil((q.e1 + far - west) / c)); u++) {
      const e = west + u * c,
        o = v * FULL + u,
        d = near.get(o) ?? far;
      let odd = false;
      for (const x of at) if (x < e) odd = !odd;
      if (odd) yield [o, -d];
      else if (d < far) yield [o, d];
    }
  }
}
// The height of the ground d metres from the shore of water at this level, z being what was measured
export function meet(z, level, d) {
  const up = d - OVER;
  if (up <= 0) return level;
  // from the shore the bank climbs no steeper than 1 in 1 and never dips to the water; past REACH the ground is as it was
  const t = Math.min(1, up / REACH),
    most = level + 0.25 + up + t ** 4 * 60,
    least = level + Math.min(0.45, up * 0.25) - t ** 4 * 60;
  return Math.max(least, Math.min(most, z));
}
