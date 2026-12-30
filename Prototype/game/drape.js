// Which way cloth faces once a moving arm has drawn it out.
// The graphics card turns each corner's facing with the bones it hangs on. That is right on a sleeve or a back, but not between the two: the cloth of an armpit is pulled into a new shape, and with
// its old facing it is lit like a hollow, with dark smears and pale splinters. What is missing is how fast the pull of each bone changes from one corner to the next. That never changes, so it is
// worked out once and handed over with the cloth (pull1, pull2); PULLED, in the vertex program, then finds the true facing for any pose. The game itself has nothing to do for it in a picture.
export const FAR = 64; // pulls are kept as shares of this, per metre

// Two directions along the cloth, worked out the same way here and in the vertex program
export function along(x, y, z) {
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  x /= l;
  y /= l;
  z /= l;
  const [a, b, c] = Math.abs(y) > 0.7 ? [0, z, -y] : [-z, 0, x],
    m = Math.sqrt(a * a + b * b + c * c);
  const u = [a / m, b / m, c / m];
  return [u, [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]]];
}
export const HEAD = 'attribute vec4 pull1, pull2;';
// Stands in for the chunk skinnormal_vertex. objectNormal comes in as it is at rest
export const PULLED = `
#ifdef USE_SKINNING
  mat3 blend = mat3(boneMatX) * skinWeight.x + mat3(boneMatY) * skinWeight.y + mat3(boneMatZ) * skinWeight.z + mat3(boneMatW) * skinWeight.w;
  vec3 n0 = normalize(objectNormal), a0 = normalize(abs(n0.y) > .7 ? vec3(0., n0.z, -n0.y) : vec3(-n0.z, 0., n0.x)), b0 = cross(n0, a0); vec4 p0 = vec4(position, 1.);
  vec3 px = (boneMatX * p0).xyz, py = (boneMatY * p0).xyz, pz = (boneMatZ * p0).xyz, pw = (boneMatW * p0).xyz, at = px * skinWeight.x + py * skinWeight.y + pz * skinWeight.z + pw * skinWeight.w;
  // A coat that nobody planned has no pulls, and the card fills in (0, 0, 0, 1). A real one never reaches 1
  float known = pull1.w > .995 ? 0. : ${FAR}.;
  mat4x3 apart = mat4x3(px - at, py - at, pz - at, pw - at);
  vec3 a1 = blend * a0 + apart * pull1 * known, b1 = blend * b0 + apart * pull2 * known, plain = blend * n0, drawn = cross(a1, b1);
  objectNormal = length(drawn) > .05 ? normalize(drawn) : normalize(plain);
#endif
`;

// Works out pull1 and pull2 for a coat, in pieces (pieces.js): it has some 48,000 corners
export function* plan(geo) {
  if (geo.pulls) return geo.pulls;
  const P = geo.attributes.position.array,
    N = geo.attributes.normal.array,
    I = geo.index.array,
    B = geo.attributes.skinIndex.array,
    W = geo.attributes.skinWeight.array,
    n = P.length / 3,
    REST = 16383;
  // Corners that lie in one place and face alike are one: the cloth runs on there
  const at = new Map(),
    same = new Int32Array(n);
  let count = 0;
  for (let v = 0; v < n; v++) {
    const key =
      (Math.round(P[v * 3] * 2e4) + 4e4) * 1e10 + (Math.round(P[v * 3 + 1] * 2e4) + 4e4) * 1e5 + Math.round(P[v * 3 + 2] * 2e4) + 4e4;
    let l = at.get(key),
      k = -1;
    if (!l) at.set(key, (l = []));
    for (const j of l) if (N[j * 3] * N[v * 3] + N[j * 3 + 1] * N[v * 3 + 1] + N[j * 3 + 2] * N[v * 3 + 2] > 0) k = same[j];
    l.push(v);
    same[v] = k < 0 ? count++ : k;
    if (v % REST === REST - 1) yield;
  }
  // For each of them, up to eight bones and how their pull changes: the mean of the triangles round it, the large ones counting most
  const K = 8,
    who = new Int16Array(count * K).fill(-1),
    G = new Float32Array(count * K * 3),
    sum = new Float32Array(count);
  const slot = (c, b) => {
    for (let k = c * K; k < c * K + K; k++) {
      if (who[k] === b) return k;
      if (who[k] < 0) {
        who[k] = b;
        return k;
      }
    }
    return -1;
  };
  for (let v = 0; v < n; v++) for (let k = v * 4; k < v * 4 + 4; k++) if (W[k]) slot(same[v], B[k]);
  yield;
  const bones = new Int16Array(12),
    pull = new Float32Array(36);
  for (let t = 0; t < I.length; t += 3) {
    let m = 0;
    for (let c = 0; c < 3; c++)
      for (let k = I[t + c] * 4, e = k + 4; k < e; k++)
        if (W[k]) {
          let q = 0;
          while (q < m && bones[q] !== B[k]) q++;
          if (q === m) {
            bones[m++] = B[k];
            pull[q * 3] = pull[q * 3 + 1] = pull[q * 3 + 2] = 0;
          }
          pull[q * 3 + c] = W[k] / 255;
        }
    const a = I[t] * 3,
      b = I[t + 1] * 3,
      c = I[t + 2] * 3,
      x1 = P[b] - P[a],
      y1 = P[b + 1] - P[a + 1],
      z1 = P[b + 2] - P[a + 2],
      x2 = P[c] - P[a],
      y2 = P[c + 1] - P[a + 1],
      z2 = P[c + 2] - P[a + 2];
    const e = x1 * x1 + y1 * y1 + z1 * z1,
      f = x1 * x2 + y1 * y2 + z1 * z2,
      g = x2 * x2 + y2 * y2 + z2 * z2,
      d = e * g - f * f,
      area = Math.sqrt(Math.max(d, 0));
    if (d > 1e-18) {
      for (let c = 0; c < 3; c++) sum[same[I[t + c]]] += area;
      if (m > 1)
        for (let q = 0; q < m; q++) {
          const u = pull[q * 3 + 1] - pull[q * 3],
            w = pull[q * 3 + 2] - pull[q * 3],
            r = (u * g - w * f) / d,
            s = (w * e - u * f) / d;
          for (let c = 0; c < 3; c++) {
            const k = slot(same[I[t + c]], bones[q]);
            if (k >= 0) {
              G[k * 3] += (r * x1 + s * x2) * area;
              G[k * 3 + 1] += (r * y1 + s * y2) * area;
              G[k * 3 + 2] += (r * z1 + s * z2) * area;
            }
          }
        }
    }
    if (t % 24576 === 24573) yield;
  }
  const one = new Int16Array(n * 4),
    two = new Int16Array(n * 4);
  for (let v = 0; v < n; v++) {
    const c = same[v],
      [a, b] = along(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
    for (let k = 0; k < 4; k++) {
      if (!W[v * 4 + k] || !sum[c]) continue;
      const g = slot(c, B[v * 4 + k]) * 3;
      if (g < 0) continue;
      const put = q =>
        Math.round(Math.max(-0.99, Math.min(0.99, (G[g] * q[0] + G[g + 1] * q[1] + G[g + 2] * q[2]) / sum[c] / FAR)) * 32767);
      one[v * 4 + k] = put(a);
      two[v * 4 + k] = put(b);
    }
    if (v % REST === REST - 1) yield;
  }
  return (geo.pulls = [one, two]);
}
