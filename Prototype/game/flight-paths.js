// How an aircraft moves in a film: it follows a smooth line through chosen points, and banks and pulls the way that line asks of it.
// Pure numbers, so that the tests can use it too. Places are [north, east, height]; attitudes are the quaternions of sim.js.
const G = 9.81;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => {
  const L = Math.hypot(...a) || 1;
  return a.map(k => k / L);
};

// A line through the sky. every: seconds from one point to the next. The line passes close to its points, not through them (a uniform cubic B-spline), so speed and bank never jump
export function path(every, ...points) {
  const last = points.length - 1,
    point = i => {
      if (i < 0) return points[0].map((k, j) => k + (points[1][j] - k) * i);
      if (i > last) return points[last].map((k, j) => k + (k - points[last - 1][j]) * (i - last));
      return points[i];
    };
  return t => {
    const u = t / every,
      i = Math.floor(u),
      f = u - i,
      P = [point(i - 1), point(i), point(i + 1), point(i + 2)],
      mix = (a, b, c, d, k) => [0, 1, 2].map(j => (P[0][j] * a + P[1][j] * b + P[2][j] * c + P[3][j] * d) * k);
    return {
      at: mix((1 - f) ** 3, 3 * f ** 3 - 6 * f * f + 4, -3 * f ** 3 + 3 * f * f + 3 * f + 1, f ** 3, 1 / 6),
      v: mix(-((1 - f) ** 2), 3 * f * f - 4 * f, -3 * f * f + 2 * f + 1, f * f, 0.5 / every),
      a: mix(1 - f, 3 * f - 2, 1 - 3 * f, f, 1 / every ** 2),
    };
  };
}

// The same line, flown beside: right and up in metres, seen from above, and late in seconds
export const beside =
  (line, right = 0, up = 0, late = 0) =>
  t => {
    const q = line(t - late),
      L = Math.hypot(q.v[0], q.v[1]) || 1;
    return { ...q, at: [q.at[0] - (q.v[1] / L) * right, q.at[1] + (q.v[0] / L) * right, q.at[2] + up] };
  };

// Straight and level from a place, bearing in radians, metres a second, climb in metres a second
export const straight =
  (at, bearing, speed, climb = 0) =>
  t => {
    const v = [Math.cos(bearing) * speed, Math.sin(bearing) * speed, climb];
    return { at: at.map((k, i) => k + v[i] * t), v, a: [0, 0, 0] };
  };

// Round and round to the right: middle, radius in metres, speed. down: metres a second lost; drift: the wind, metres a second north and east; start: seconds round the ring ahead
export const circle =
  (mid, R, speed, { down = 0, drift = [0, 0], start = 0 } = {}) =>
  t => {
    const w = speed / R,
      u = (t + start) * w,
      [c, s] = [Math.cos(u), Math.sin(u)];
    return { at: [mid[0] + R * c + drift[0] * t, mid[1] + R * s + drift[1] * t, mid[2] - down * t], v: [-R * w * s + drift[0], R * w * c + drift[1], -down], a: [-R * w * w * c, -R * w * w * s, 0] };
  };

// The attitude that flies such a line: the nose along it, the lift where the turn needs it. roll: radians more to the right than that; nose: radians the nose stands above the line
export function attitude({ v, a }, roll = 0, nose = 0.035) {
  const x = unit([v[0], v[1], -v[2]]),
    pull = [a[0], a[1], -a[2] - G],
    along = dot(pull, x),
    lift = pull.map((k, i) => k - along * x[i]),
    nz = Math.hypot(...lift) / G,
    z = unit(lift.map(k => -k)),
    y = cross(z, x);
  // columns x, y, z to a quaternion [w, x, y, z]
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]],
    tr = m[0] + m[4] + m[8];
  let q;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s];
  } else if (m[0] > m[4] && m[0] > m[8]) {
    const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
    q = [(m[7] - m[5]) / s, s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s];
  } else if (m[4] > m[8]) {
    const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
    q = [(m[2] - m[6]) / s, (m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s];
  } else {
    const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
    q = [(m[3] - m[1]) / s, (m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4];
  }
  const by = (p, o) => [
    p[0] * o[0] - p[1] * o[1] - p[2] * o[2] - p[3] * o[3],
    p[0] * o[1] + p[1] * o[0] + p[2] * o[3] - p[3] * o[2],
    p[0] * o[2] - p[1] * o[3] + p[2] * o[0] + p[3] * o[1],
    p[0] * o[3] + p[1] * o[2] - p[2] * o[1] + p[3] * o[0],
  ];
  if (roll) q = by(q, [Math.cos(roll / 2), Math.sin(roll / 2), 0, 0]);
  if (nose) q = by(q, [Math.cos(nose / 2), 0, Math.sin(nose / 2), 0]);
  return { q, nz };
}
