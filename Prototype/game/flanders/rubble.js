// What lies between the ruins of the shelled towns: heaps of brick, stumps of wall, brick dust and plaster.
// UNSOURCED: that the streets were kept open and the plots lay full of brick is the usual look of such towns; where each heap lies is invented, by dice that depend on the place alone.
// No three.js here: the painter uses it too, and that also works in the background
import { hash } from '../country.js';

const CELL = 24; // metres
export const SHELLED = 0.5; // towns hit at least this hard have it

// Heaps and stumps of wall for a town as towns.js lays it out. harm 4 is a heap, 3 a house with its walls broken down, like the ruins themselves. covered: true where a landmark stands
export function litter(P, covered) {
  const map = new Map(),
    put = (n, e, o) => {
      const k = Math.floor(n / CELL) + ':' + Math.floor(e / CELL);
      (map.get(k) || map.set(k, []).get(k)).push(o);
    },
    near = function* (n, e) {
      const i = Math.floor(n / CELL),
        j = Math.floor(e / CELL);
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) yield* map.get(i + a + ':' + (j + b)) || [];
    };
  for (const h of P.homes) put(h.n, h.e, { n: h.n, e: h.e, r: Math.min(h.long, h.deep) / 2 });
  for (const s of P.streets)
    for (let i = 1; i < s.p.length; i++) {
      const [a, b] = [s.p[i - 1], s.p[i]],
        m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
      for (let q = 0; q <= m; q++) {
        const n = a[0] + ((b[0] - a[0]) * q) / m,
          e = a[1] + ((b[1] - a[1]) * q) / m;
        put(n, e, { n, e, r: s.w / 2 + 0.8 });
      }
    }
  const out = [];
  for (const h of P.homes) {
    if (h.harm < 3) continue;
    for (let i = 0; i < 3; i++) {
      const u = k => hash(h.id * 3.1 + i * 7.7 + k, h.n + k * 1.9);
      if (u(1) > (h.harm === 4 ? 0.8 : 0.6)) continue;
      // behind the house as often as beside it
      const a = u(2) * 6.283,
        d = Math.max(h.long, h.deep) / 2 + 1 + u(3) * 9,
        n = h.n + Math.sin(a) * d,
        e = h.e + Math.cos(a) * d,
        wall = u(4) < 0.3,
        long = wall ? 4 + u(5) * 7 : 2.5 + u(5) ** 2 * 6,
        deep = wall ? 1.3 : long * (0.6 + u(6) * 0.4),
        r = wall ? long * 0.3 : long * 0.45;
      if (covered({ n, e }) || Math.hypot(n - P.church.at[0], e - P.church.at[1]) < 16 * P.church.big) continue;
      let free = true;
      for (const q of near(n, e)) if (Math.hypot(q.n - n, q.e - e) < q.r + r) free = false;
      if (!free) continue;
      put(n, e, { n, e, r });
      // a stump stands square to its house, a heap anyhow
      out.push({
        n,
        e,
        turn: wall ? h.turn + (u(7) < 0.5 ? 0 : Math.PI / 2) : u(7) * 6.283,
        long,
        deep,
        tall: wall ? 1.6 + u(8) * 2 : 2.6,
        id: h.id + 0.1 + i * 0.2,
        harm: wall ? 3 : 4,
      });
    }
  }
  return out;
}

const DUST = ['#80685a', '#87705f', '#75604f', '#8d7768'],
  PALE = ['#a89d8c', '#57483f'];
// Brick dust round every broken house and heap, with a little plaster and soot. X, Y: from metres to the picture; k: its points per metre. fine: the sharp picture
export function dust(g, X, Y, k, P, fine) {
  const spot = (h, r, colours, a, i) => {
    g.globalAlpha = a;
    g.fillStyle = colours[Math.floor(hash(h.id, 51 + i) * colours.length)];
    g.beginPath();
    g.arc(X(h.e + (hash(h.id, 61 + i) - 0.5) * r), Y(h.n + (hash(h.id, 71 + i) - 0.5) * r), r * k, 0, 7);
    g.fill();
  };
  for (const h of P.homes) if (h.harm > 1) spot(h, h.long * 1.5, DUST, 0.42, 0);
  if (!fine) return;
  for (const h of P.homes) if (h.harm > 1) spot(h, h.long * 0.8, DUST, 0.5, 1);
  for (const h of P.homes) if (h.harm > 1 && hash(h.id, 81) < 0.3) spot(h, 3 + hash(h.id, 82) * 4, PALE, 0.4, 2);
  for (const h of P.litter) spot(h, h.long * 0.8, DUST, 0.55, 3);
}
