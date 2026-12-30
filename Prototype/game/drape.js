// Which way cloth faces once it has been drawn along by a moving arm.
// The graphics card turns each corner's facing with the bones it hangs on. That is right on a sleeve or a back, but not between the two: the cloth of an armpit is pulled out into a new shape, and
// kept its old facing it is lit like a hollow, with dark smears and pale splinters under a raised arm and in a bent elbow. So for those corners the facing is worked out from where the cloth really is.
// Only the corners that hang on more than one part of an arm, only on men seen close by, and only while an arm is raised or bent.
const PARTS = [['clavicle', 'shoulder01'], ['upperarm01'], ['upperarm02'], ['lowerarm00'], ['lowerarm01'], ['lowerarm02']];
const smooth = x => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
const plans = new WeakMap(),
  YIELD = 8192;
export const planned = geo => plans.get(geo);

// What stays the same for every man in this coat: the corners concerned, their triangles, and which way they face at rest by their triangles alone. For the right arm and for the left.
// In pieces (pieces.js): a coat has some 48,000 corners. A coat that nobody planned is left as the card lights it
export function* plan(geo, names) {
  if (plans.has(geo)) return plans.get(geo);
  const P = geo.attributes.position.array,
    N = geo.attributes.normal.array,
    I = geo.index.array,
    B = geo.attributes.skinIndex.array,
    W = geo.attributes.skinWeight.array,
    n = P.length / 3,
    both = [],
    key = new Array(n);
  for (let v = 0; v < n; v++) {
    key[v] =
      (Math.round(P[v * 3] * 2e4) + 4e4) * 1e10 + (Math.round(P[v * 3 + 1] * 2e4) + 4e4) * 1e5 + Math.round(P[v * 3 + 2] * 2e4) + 4e4;
    if (v % YIELD === YIELD - 1) yield;
  }
  for (const side of ['.R', '.L']) {
    const part = names.map(b => (b.endsWith(side) ? PARTS.findIndex(q => q.some(x => b.startsWith(x))) + 1 : 0)),
      mixed = new Uint8Array(n),
      touched = new Set();
    for (let v = 0; v < n; v++) {
      let first = -1;
      for (let k = v * 4; k < v * 4 + 4; k++)
        if (W[k] > 2) {
          const p = part[B[k]];
          if (first < 0) first = p;
          else if (p !== first) mixed[v] = 1;
        }
      if (mixed[v]) touched.add(key[v]);
      if (v % YIELD === YIELD - 1) yield;
    }
    // Corners that lie in one place and face alike are one: the cloth runs on there
    const at = new Map(),
      same = new Int32Array(n).fill(-1),
      used = [],
      T = [],
      who = i => {
        if (same[i] >= 0) return same[i];
        let l = at.get(key[i]);
        if (!l) at.set(key[i], (l = []));
        for (const j of l) {
          const a = used[j];
          if (N[a * 3] * N[i * 3] + N[a * 3 + 1] * N[i * 3 + 1] + N[a * 3 + 2] * N[i * 3 + 2] > 0) return (same[i] = j);
        }
        l.push(used.length);
        same[i] = used.length;
        used.push(i);
        return same[i];
      };
    for (let t = 0; t < I.length; t += 3) {
      if (touched.has(key[I[t]]) || touched.has(key[I[t + 1]]) || touched.has(key[I[t + 2]]))
        T.push(who(I[t]), who(I[t + 1]), who(I[t + 2]));
      if (t % 12288 === 12285) yield;
    }
    const own = [];
    for (let v = 0; v < n; v++) if (mixed[v] && same[v] >= 0) own.push(v);
    const q = {
      used: Int32Array.from(used),
      T: Uint32Array.from(T),
      own: Int32Array.from(own),
      same: Int32Array.from(own, v => same[v]),
      P,
      B,
      W,
      N,
      spot: new Float32Array(used.length * 3),
      face: new Float32Array(used.length * 3),
    };
    used.forEach((v, j) => {
      for (const c of [0, 1, 2]) q.spot[j * 3 + c] = P[v * 3 + c];
    });
    facing(q);
    q.rest = q.face.slice();
    both.push(q);
    yield;
  }
  plans.set(geo, both);
  return both;
}
function facing({ T, spot: p, face: f }) {
  f.fill(0);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3,
      b = T[t + 1] * 3,
      c = T[t + 2] * 3,
      x1 = p[b] - p[a],
      y1 = p[b + 1] - p[a + 1],
      z1 = p[b + 2] - p[a + 2],
      x2 = p[c] - p[a],
      y2 = p[c + 1] - p[a + 1],
      z2 = p[c + 2] - p[a + 2],
      x = y1 * z2 - z1 * y2,
      y = z1 * x2 - x1 * z2,
      z = x1 * y2 - y1 * x2;
    f[a] += x;
    f[a + 1] += y;
    f[a + 2] += z;
    f[b] += x;
    f[b + 1] += y;
    f[b + 2] += z;
    f[c] += x;
    f[c + 1] += y;
    f[c + 2] += z;
  }
  for (let i = 0; i < f.length; i += 3) {
    const l = Math.sqrt(f[i] ** 2 + f[i + 1] ** 2 + f[i + 2] ** 2) || 1;
    f[i] /= l;
    f[i + 1] /= l;
    f[i + 2] /= l;
  }
}
// How much an arm has to be raised or bent before it matters: 0 up to 15 degrees, 1 from 40
export const much = deg => smooth((deg - 15) / 25);

// Q: the plan for one arm; M: the bones' matrices, 16 numbers each; into: the facings handed to the graphics card, whole numbers; k: how much of the correction, 0 to 1
export function drape(Q, M, into, k) {
  const { used, own, same, P, B, W, N, spot, face, rest } = Q,
    R = new Float64Array(9);
  for (let j = 0; j < used.length; j++) {
    const v = used[j],
      x = P[v * 3],
      y = P[v * 3 + 1],
      z = P[v * 3 + 2];
    let a = 0,
      b = 0,
      c = 0,
      sum = 0;
    for (let q = v * 4; q < v * 4 + 4; q++) {
      const w = W[q];
      if (!w) continue;
      const m = B[q] * 16;
      sum += w;
      a += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]);
      b += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]);
      c += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]);
    }
    spot[j * 3] = a / sum;
    spot[j * 3 + 1] = b / sum;
    spot[j * 3 + 2] = c / sum;
  }
  facing(Q);
  for (let i = 0; i < own.length; i++) {
    const v = own[i],
      j = same[i] * 3,
      n = v * 3;
    R.fill(0);
    for (let q = v * 4; q < v * 4 + 4; q++) {
      const w = W[q] / 255;
      if (!w) continue;
      const m = B[q] * 16;
      R[0] += w * M[m];
      R[1] += w * M[m + 1];
      R[2] += w * M[m + 2];
      R[3] += w * M[m + 4];
      R[4] += w * M[m + 5];
      R[5] += w * M[m + 6];
      R[6] += w * M[m + 8];
      R[7] += w * M[m + 9];
      R[8] += w * M[m + 10];
    }
    // s: how the card would have the plain cloth face; g: how it does face. What turns s into g turns the fine facing, folds and all, as well
    const ax = rest[j],
      ay = rest[j + 1],
      az = rest[j + 2],
      bx = N[n],
      by = N[n + 1],
      bz = N[n + 2],
      gx = face[j],
      gy = face[j + 1],
      gz = face[j + 2];
    let sx = R[0] * ax + R[3] * ay + R[6] * az,
      sy = R[1] * ax + R[4] * ay + R[7] * az,
      sz = R[2] * ax + R[5] * ay + R[8] * az,
      nx = R[0] * bx + R[3] * by + R[6] * bz,
      ny = R[1] * bx + R[4] * by + R[7] * bz,
      nz = R[2] * bx + R[5] * by + R[8] * bz;
    const ls = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1,
      ln = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    sx /= ls;
    sy /= ls;
    sz /= ls;
    nx /= ln;
    ny /= ln;
    nz /= ln;
    const d = sx * gx + sy * gy + sz * gz;
    let tx = gx,
      ty = gy,
      tz = gz;
    if (d > -0.9) {
      const ux = sy * gz - sz * gy,
        uy = sz * gx - sx * gz,
        uz = sx * gy - sy * gx,
        e = (ux * nx + uy * ny + uz * nz) / (1 + d);
      tx = nx * d + uy * nz - uz * ny + ux * e;
      ty = ny * d + uz * nx - ux * nz + uy * e;
      tz = nz * d + ux * ny - uy * nx + uz * e;
    }
    tx = nx + (tx - nx) * k;
    ty = ny + (ty - ny) * k;
    tz = nz + (tz - nz) * k;
    // back to how the corner is at rest, since the card will turn it again
    const c0 = R[4] * R[8] - R[5] * R[7],
      c1 = R[5] * R[6] - R[3] * R[8],
      c2 = R[3] * R[7] - R[4] * R[6],
      det = R[0] * c0 + R[1] * c1 + R[2] * c2;
    if (Math.abs(det) < 1e-3) continue;
    let x = c0 * tx + c1 * ty + c2 * tz,
      y = (R[2] * R[7] - R[1] * R[8]) * tx + (R[0] * R[8] - R[2] * R[6]) * ty + (R[1] * R[6] - R[0] * R[7]) * tz,
      z = (R[1] * R[5] - R[2] * R[4]) * tx + (R[2] * R[3] - R[0] * R[5]) * ty + (R[0] * R[4] - R[1] * R[3]) * tz;
    const l = Math.sqrt(x * x + y * y + z * z) * Math.sign(det) || 1,
      full = into.BYTES_PER_ELEMENT === 1 ? 127 : 32767;
    into[n] = Math.round((x / l) * full);
    into[n + 1] = Math.round((y / l) * full);
    into[n + 2] = Math.round((z / l) * full);
  }
}
