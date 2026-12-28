// What a man on foot cannot walk through. No graphics here, so Node can test it.
// Nobody lists the walls by hand: every triangle that stands between shin and head height is cut there and laid flat, as lines on a plan. Whatever is built on a field is solid by itself.
// The plan is in the world's own x (east) and z (south), metres.
const CELL = 1, KEY = (i, j) => i * 73856093 ^ j * 19349663;
export const SHIN = 0.32, HEAD = 1.7;

export class Solids {
  constructor() {
    this.grid = new Map();
    this.known = new Set();
    this.count = 0;
  }
  // One upright, from a to b as seen from above
  line(ax, az, bx, bz) {
    const q = v => Math.round(v * 50), a = `${q(ax)},${q(az)}`, b = `${q(bx)},${q(bz)}`, id = a < b ? a + b : b + a;
    if (this.known.has(id)) return;
    this.known.add(id);
    this.count++;
    const s = [ax, az, bx, bz];
    for (let i = Math.floor(Math.min(ax, bx) / CELL); i <= Math.floor(Math.max(ax, bx) / CELL); i++)
      for (let j = Math.floor(Math.min(az, bz) / CELL); j <= Math.floor(Math.max(az, bz) / CELL); j++) {
        const k = KEY(i, j), l = this.grid.get(k);
        l ? l.push(s) : this.grid.set(k, [s]);
      }
  }
  box(x, z, w, d, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn), p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + (a * c + b * s) / 2, z + (b * c - a * s) / 2]);
    p.forEach((a, i) => this.line(...a, ...p[(i + 1) % 4]));
  }
  post(x, z, r) {
    for (let i = 0; i < 8; i++) this.line(x + r * Math.cos(i * 0.7854), z + r * Math.sin(i * 0.7854), x + r * Math.cos((i + 1) * 0.7854), z + r * Math.sin((i + 1) * 0.7854));
  }
  // pos: x, y, z of each corner; index: or null; m: the 16 numbers of a matrix, or null; ground(x, z): how high the grass is there
  triangles(pos, index, m, ground, lo = SHIN, hi = HEAD) {
    const n = index ? index.length : pos.length / 3, P = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let t = 0; t < n; t += 3) {
      for (let c = 0; c < 3; c++) {
        const i = (index ? index[t + c] : t + c) * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2], o = P[c];
        if (m) {
          o[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
          o[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          o[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        } else {
          o[0] = x;
          o[1] = y;
          o[2] = z;
        }
      }
      const [a, b, c] = P, g = ground((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3), low = g + lo, top = g + hi;
      if (Math.min(a[1], b[1], c[1]) > top || Math.max(a[1], b[1], c[1]) < low) continue;
      this.flat(cut(cut(P, 1, low), -1, -top));
    }
  }
  flat(p) {
    if (p.length < 2) return;
    let far = -1, a = p[0], b = p[1];
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const d = (p[i][0] - p[j][0]) ** 2 + (p[i][2] - p[j][2]) ** 2;
        if (d > far) [far, a, b] = [d, p[i], p[j]];
      }
    const L = Math.sqrt(far) || 1, wide = Math.max(...p.map(q => Math.abs((q[0] - a[0]) * (b[2] - a[2]) - (q[2] - a[2]) * (b[0] - a[0])) / L));
    if (wide < 0.03) return this.line(a[0], a[2], b[0], b[2]);
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length];
      this.line(q[0], q[2], r[0], r[2]);
    });
  }
  // Where a round man of radius r ends up when he stands at x, z: beside the wall and not in it
  push(x, z, r) {
    let deep = 0;
    for (let turn = 0; turn < 6; turn++) {
      deep = 0;
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
        for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
          for (const [ax, az, bx, bz] of this.grid.get(KEY(i, j)) || []) {
            const ux = bx - ax, uz = bz - az, L = ux * ux + uz * uz, k = L ? Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / L)) : 0, dx = x - ax - ux * k, dz = z - az - uz * k, d = Math.hypot(dx, dz);
            if (d >= r || d < 1e-6) continue;
            deep = Math.max(deep, r - d);
            x += (dx / d) * (r - d);
            z += (dz / d) * (r - d);
          }
      if (deep < 0.002) break;
    }
    return [x, z, deep];
  }
  // One walk of (dx, dz), in steps too short to jump a wall. others: [x, z, r] of men and lorries. Where there is no room he stays where he was
  walk(x, z, dx, dz, r, others = []) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.4)));
    for (let i = 0; i < n; i++) {
      let nx = x + dx / n, nz = z + dz / n;
      for (const [ox, oz, or] of others) {
        const d = Math.hypot(nx - ox, nz - oz), m = r + or;
        if (d < m && d > 1e-6) {
          nx = ox + ((nx - ox) / d) * m;
          nz = oz + ((nz - oz) / d) * m;
        }
      }
      const [px, pz, deep] = this.push(nx, nz, r);
      if (deep > 0.03 || Math.hypot(px - x, pz - z) > r) continue;
      x = px;
      z = pz;
    }
    return [x, z];
  }
}
// Keeps the part of a polygon where s * y >= h
function cut(p, s, h) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], da = s * a[1] - h, db = s * b[1] - h;
    if (da >= 0) out.push(da === 0 && db < 0 ? a : [...a]);
    if (da >= 0 !== db >= 0) {
      const k = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    }
  }
  return out;
}
