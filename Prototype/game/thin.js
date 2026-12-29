// Draws flat ground with few triangles. A tile's square is halved again and again into right-angled triangles, and only
// where leaving a point out would show: in the height, in the light on the slope, or in the colour of dug earth. After the
// method of Evans, Kirkpatrick and Townsend (right-triangulated irregular networks). No graphics, so it runs in a worker.

// What may be lost at a level: height in metres (under half a picture point at 1440 lines from where that level is first drawn),
// the lean of the ground as the light sees it, and the share of dug earth
export const SLACK = { height: k => 0.03 * 2 ** k, lean: k => (k < 4 ? 0.09 : 0.12), mark: 0.12 };

// The corners of every triangle there can be, for a square of m points a side: made once, from the whole square down
const plans = new Map();
function plan(m) {
  let p = plans.get(m);
  if (p) return p;
  const s = m - 1,
    all = s * s * 2 - 2,
    at = new Uint16Array(all * 4);
  for (let i = 0; i < all; i++) {
    let id = i + 2,
      ax = 0,
      ay = 0,
      bx = 0,
      by = 0,
      cx = 0,
      cy = 0;
    if (id & 1) bx = by = cx = s;
    else ax = ay = cy = s;
    while ((id >>= 1) > 1) {
      const mx = (ax + bx) >> 1,
        my = (ay + by) >> 1;
      if (id & 1) {
        bx = ax;
        by = ay;
        ax = cx;
        ay = cy;
      } else {
        ax = bx;
        ay = by;
        bx = cx;
        by = cy;
      }
      cx = mx;
      cy = my;
    }
    at[i * 4] = ax;
    at[i * 4 + 1] = ay;
    at[i * 4 + 2] = bx;
    at[i * 4 + 3] = by;
  }
  plans.set(m, (p = { s, all, inner: all - s * s, at }));
  return p;
}

// P: three numbers a point, Q: four (lean and mark). Gives the points kept (their old numbers) and the triangles between them
export function thin(P, Q, m, k) {
  const { s, all, inner, at } = plan(m),
    miss = new Float32Array(m * m),
    H = 1 / SLACK.height(k),
    L = 1 / (127 * SLACK.lean(k)),
    M = 1 / (127 * SLACK.mark);
  for (let i = all - 1; i >= 0; i--) {
    const ax = at[i * 4],
      ay = at[i * 4 + 1],
      bx = at[i * 4 + 2],
      by = at[i * 4 + 3],
      mx = (ax + bx) >> 1,
      my = (ay + by) >> 1,
      a = ay * m + ax,
      b = by * m + bx,
      o = my * m + mx,
      q = o * 4,
      u = a * 4,
      v = b * 4;
    let e = Math.max(
      miss[o],
      Math.abs((P[a * 3 + 1] + P[b * 3 + 1]) / 2 - P[o * 3 + 1]) * H,
      Math.abs((Q[u] + Q[v]) / 2 - Q[q]) * L,
      Math.abs((Q[u + 2] + Q[v + 2]) / 2 - Q[q + 2]) * L,
      Math.abs((Q[u + 3] + Q[v + 3]) / 2 - Q[q + 3]) * M,
    );
    if (i < inner) {
      // a triangle is kept whole only if everything inside it may be
      const cx = mx + my - ay,
        cy = my + ax - mx;
      e = Math.max(e, miss[((ay + cy) >> 1) * m + ((ax + cx) >> 1)], miss[((by + cy) >> 1) * m + ((bx + cx) >> 1)]);
    }
    miss[o] = e;
  }
  const name = new Int32Array(m * m).fill(-1),
    kept = [],
    tris = [],
    point = (x, y) => {
      const o = y * m + x;
      if (name[o] < 0) name[o] = kept.push(o) - 1;
      return name[o];
    },
    walk = (ax, ay, bx, by, cx, cy) => {
      const mx = (ax + bx) >> 1,
        my = (ay + by) >> 1;
      if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && miss[my * m + mx] > 1) {
        walk(cx, cy, ax, ay, mx, my);
        walk(bx, by, cx, cy, mx, my);
      } else tris.push(point(ax, ay), point(bx, by), point(cx, cy));
    };
  walk(0, 0, s, s, s, 0);
  walk(s, s, 0, 0, 0, s);
  return { kept, tris, name };
}
