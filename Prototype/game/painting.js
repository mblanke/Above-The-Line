// Paints the ground as it looks from the air: fields, roads, water, streets and trenches. No three.js here, because the painter also works in the background (land-worker.js)
import { hash, noise, front, torn, TOWNS, FIELDS, RIVERS, ROADS, RAILS, WOODS, WORKS, sap, saps, beside, works, rear, FL } from './country.js';
import { paintWater } from './flanders/shore.js';
import { plan, reach } from './towns.js';
import { dust } from './flanders/rubble.js';
import { paintFields, turf } from './crops.js';

export const NEAR = 15000,
  seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
  // each wood, road and town has dice of its own, so a tree stands where it stood whichever ground it is laid out with
  dice = (a, b) => seeded(1 + Math.floor(hash(a, b) * 2e9));

// Fields come from crops.js, worked out from their place on the ground, so the sharp and coarse pictures agree. over: leave them out, and paint only what lies on top
export function* paint(g, px, cn, ce, size, fine, over = false) {
  const k = px / size,
    X = e => (e - ce + size / 2) * k,
    Y = n => (cn + size / 2 - n) * k,
    n0 = cn - size / 2,
    e0 = ce - size / 2;
  if (over) g.clearRect(0, 0, px, px);
  else yield* paintFields(g, X, Y, n0, e0, size);
  const line = (p, w, c, a = 1, dash) => {
    g.strokeStyle = c;
    g.globalAlpha = a;
    g.lineWidth = Math.max(0.9, w * k);
    g.setLineDash(dash || []);
    g.beginPath();
    p.forEach(([n, e], i) => (i ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))));
    g.stroke();
    g.globalAlpha = 1;
    g.setLineDash([]);
  };
  const bend = p => {
    const out = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.max(2, Math.round(L / 180)),
        x = -(b[1] - a[1]) / L,
        y = (b[0] - a[0]) / L;
      for (let s = 1; s <= m; s++) {
        const t = s / m,
          o = Math.sin(t * Math.PI) * 90 * (noise((a[0] + (b[0] - a[0]) * t) / 330, (a[1] + (b[1] - a[1]) * t) / 330) - 0.5) * 2;
        out.push([a[0] + (b[0] - a[0]) * t + x * o, a[1] + (b[1] - a[1]) * t + y * o]);
      }
    }
    return out;
  };
  g.lineJoin = g.lineCap = 'round';
  for (const r of RIVERS) {
    const p = (r.water = r.real || r.name.includes('canal') ? r.bank : r.water || bend(r.p));
    line(p, r.w * 14, '#5f6d42', 0.4);
    line(p, r.w * 6, '#56663f', 0.5);
    line(p, Math.max(r.w, fine ? 9 : 16), '#75858a');
    yield;
  }
  for (const t of TOWNS) {
    const near = TOWNS.filter(q => q !== t)
      .map(q => [Math.hypot(q.at[0] - t.at[0], q.at[1] - t.at[1]), q])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    for (const [, q] of near) line(bend([t.at, q.at]), 5, '#a89e80', 0.8);
    yield;
  }
  for (const p of ROADS) {
    line(p, 13, '#687048', 0.6);
    line(p, 8, '#c4bca2');
    yield;
  }
  for (const p of RAILS) {
    line(p, 12, '#6a6157');
    if (fine) line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
  }
  for (const w of WOODS) {
    const [n, e] = w.at,
      r = dice(n, e);
    if (Math.abs(n - cn) > size / 2 + w.l || Math.abs(e - ce) > size / 2 + w.l) continue;
    yield;
    g.save();
    g.translate(X(e), Y(n));
    g.rotate(-w.t);
    g.fillStyle = w.smashed ? '#5f553b' : '#39492b';
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.3,
        q = Math.sqrt(r());
      g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(Math.cos(a) * q * w.l * 0.85 * k, Math.sin(a) * q * w.w * 0.85 * k, w.l * 0.24 * k, w.w * 0.26 * k, 0, 0, 7);
      g.fill();
    }
    g.restore();
  }
  for (const t of TOWNS) {
    const [n, e] = t.at,
      R = reach(t) * 1.3;
    if (Math.abs(n - cn) > size / 2 + R || Math.abs(e - ce) > size / 2 + R) continue;
    yield;
    const P = plan(t);
    if (P.core) {
      g.fillStyle = '#7b7163';
      g.globalAlpha = 0.92;
      g.beginPath();
      g.arc(X(e), Y(n), P.core * 1.06 * k, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.3;
    g.fillStyle = P.litter ? '#74685b' : P.hurt > 0.3 ? '#8f8776' : t.size > 2 ? '#7d7264' : '#5f6640';
    if (P.real) {
      g.globalAlpha = 0.2;
      for (const h of P.homes) {
        g.beginPath();
        g.arc(X(h.e), Y(h.n), (t.size > 2 ? 34 : 27) * k, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.3;
    }
    for (const h of P.homes) {
      g.beginPath();
      g.arc(X(h.e), Y(h.n), (t.size > 2 ? 13 : 21) * k, 0, 7);
      g.fill();
    }
    if (P.litter) dust(g, X, Y, k, P, fine);
    else if (fine) {
      g.fillStyle = '#9b9182';
      g.globalAlpha = 0.38;
      for (const h of P.homes)
        if (h.harm > 1)
          for (const [w, o] of [
            [0.95, 0],
            [0.6, 5],
          ]) {
            g.beginPath();
            g.arc(X(h.e + (hash(h.id, 41) - 0.5) * o), Y(h.n + (hash(h.id, 42) - 0.5) * o), h.long * w * k, 0, 7);
            g.fill();
          }
    }
    g.globalAlpha = 1;
    for (const q of P.streets) line(q.p, q.w, P.hurt > 0.3 ? '#9d9482' : '#a89d85', 0.9);
    if (fine)
      for (const h of P.homes)
        if (h.barn) {
          g.fillStyle = 'rgba(120,104,78,.7)';
          g.beginPath();
          g.arc(X(h.e), Y(h.n), 9 * k, 0, 7);
          g.fill();
        }
  }
  if (fine)
    for (const o of [-150, 60, -60, 150]) {
      const p = [];
      for (let q = Math.floor(n0 / 25); q <= (n0 + size) / 25; q++) p.push(beside(q * 25, o + (noise(q / 9, o) - 0.5) * 26));
      line(p, 9, '#4d3a28', 0.4);
    }
  for (const f of Object.values(FIELDS)) {
    g.fillStyle = '#6f7d48';
    g.globalAlpha = 0.3;
    for (let i = 0; i < 6; i++) {
      const w = 860 - i * 14,
        h = 620 - i * 14;
      g.beginPath();
      g.roundRect(X(f[1] - w / 2), Y(f[0] + h / 2), w * k, h * k, 60 * k);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  const Q0 = Math.floor((n0 - 60) / 25),
    Q1 = Math.ceil((n0 + size + 60) / 25),
    dig = (p, a = 1) => {
      if (fine) line(p, 10, '#cdc6b2', 0.55 * a);
      line(p, 3.4, '#2c2418', 0.95 * a);
    };
  for (const o of WORKS) {
    if (!fine && Math.abs(o) !== 95 && Math.abs(o) !== 640) continue;
    dig(works(o, Q0 * 25, Q1 * 25));
    yield;
  }
  if (fine) {
    const [c0, c1] = saps(n0, n0 + size);
    for (let c = c0; c < c1; c++, yield) dig(sap(c), 0.8);
  }
  for (const t of rear)
    for (const q of t.lines) {
      line(q, t.wide ? 40 : 14, '#6f6248', 0.3);
      dig(q, fine ? 1 : 0.6);
      yield;
    }
  for (const r of RIVERS) line(r.water, Math.max(r.w, fine ? 9 : 16), '#75858a');
  // the ponds of a river valley, with a belt of reeds and willows round them
  const ponds = (FL?.PONDS || []).filter(q => q.n1 > n0 - 40 && q.n0 < n0 + size + 40 && q.e1 > e0 - 40 && q.e0 < e0 + size + 40);
  for (const [w, c, a] of [
    [44, '#55623a', 0.55],
    [0, '#75858a', 1],
  ])
    for (const q of ponds) {
      g.beginPath();
      for (const p of q.rings) {
        p.forEach(([n, e], i) => (i ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))));
        g.closePath();
      }
      g.setLineDash([]);
      g.globalAlpha = a;
      if (w) {
        g.strokeStyle = c;
        g.lineWidth = w * k;
        g.lineJoin = 'round';
        g.stroke();
      } else {
        g.fillStyle = c;
        g.fill('evenodd');
      }
      g.globalAlpha = 1;
    }
  yield;
  for (const p of ROADS) line(p, 6, '#c4bca2');
  if (FL && !FL.DRY) yield* paintWater(g, X, Y, k, n0, e0, size);
  turf(g, X, Y);
  if (fine)
    for (const p of RAILS) {
      line(p, 9, '#6a6157');
      line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
    } // water over the diggings, bridges over the water
}
// The sharp pair for the square round a place: what lies on the fields by itself, and all of it together
export function* pair(top, sharp, n, e) {
  const px = sharp.canvas.width,
    k = px / NEAR;
  yield* paint(top, px, n, e, NEAR, true, true);
  yield* paintFields(
    sharp,
    x => (x - e + NEAR / 2) * k,
    y => (n + NEAR / 2 - y) * k,
    n - NEAR / 2,
    e - NEAR / 2,
    NEAR,
  );
  sharp.drawImage(top.canvas, 0, 0);
}
