// Flanders as painting.js and crops.js need it: the crops of late summer, and sea and floods on the painted pictures.
// No three.js here, because the painter also works in the background (land-worker.js)
import { FL, noise, flooded, seaward, place as at } from '../country.js';

// July to September: ripe wheat and oats, stubble, beet, potatoes and flax, and far more pasture than round Arras. Which field holds what is invented
export const CROPS = [
  { layer: 0, cover: 0.9, odds: 0.38, leaf: ['#5f7638', '#677d3c', '#58703a'] }, // pasture
  { layer: 1, cover: 0.86, odds: 0.22, leaf: ['#a8924f', '#b29a57', '#9c8b4c'] }, // ripe wheat and oats
  { layer: 1, cover: 0.84, odds: 0.17, leaf: ['#4c6630', '#567035', '#486131'] }, // beet, potatoes, beans
  { layer: 3, cover: 0.42, odds: 0.1, leaf: ['#a99a62', '#b3a36c'] }, // stubble
  { layer: 0, cover: 0.86, odds: 0.13, leaf: ['#69703f', '#747846', '#5f6a3a'] }, // left to weeds
];

const WATER = '#75858a',
  CELL = 8;
let pools = null;
// Each flood as a small picture of its own, 8 m to the dot
function* pool() {
  if (pools) return pools;
  const all = [];
  for (const { box } of FL.flooding(at)) {
    const [s, n, w, e] = box,
      W = Math.ceil((e - w) / CELL),
      H = Math.ceil((n - s) / CELL),
      c = new OffscreenCanvas(W, H),
      g = c.getContext('2d'),
      d = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4,
          q = flooded(n - (y + 0.5) * CELL, w + (x + 0.5) * CELL);
        // reeds and drowned grass show through where it is shallow
        const s = Math.max(0, Math.min(1, (noise(n / 210 - y / 17.5, w / 210 + x / 17.5) * 0.6 + noise(n / 60 - y / 5, w / 60 + x / 5) * 0.4 - 0.5) * 6)) * (q < 45 ? 1 : 0.62);
        d.data.set([0x75 - 14 * s, 0x85 - 12 * s, 0x8a - 44 * s, Math.max(0, Math.min(255, 128 + (q / CELL) * 160))], o);
      }
      if (y % 6 === 0) yield;
    }
    g.putImageData(d, 0, 0);
    all.push({ c, n, w, wide: W * CELL, tall: H * CELL });
  }
  return (pools = all);
}
export function* paintWater(g, X, Y, k, n0, e0, size) {
  for (const p of yield* pool()) if (p.n > n0 && p.n - p.tall < n0 + size && p.w < e0 + size && p.w + p.wide > e0) g.drawImage(p.c, X(p.w), Y(p.n), p.wide * k, p.tall * k);
  if (Math.max(seaward(n0 + size, e0), seaward(n0 + size, e0 + size)) < -200) return;
  const edge = off => {
    g.beginPath();
    for (let e = e0 - 300; e <= e0 + size + 300; e += 120) g.lineTo(X(e), Y(FL.shore(e) + off));
  };
  edge(-45);
  g.strokeStyle = '#c9b78d';
  g.lineWidth = 95 * k;
  g.stroke();
  edge(0);
  g.lineTo(X(e0 + size + 300), Y(n0 + size + 40000));
  g.lineTo(X(e0 - 300), Y(n0 + size + 40000));
  g.closePath();
  g.fillStyle = WATER;
  g.fill();
}
