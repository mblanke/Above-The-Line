// The painter: draws the sharp pictures of the ground away from the game, so that new land can be laid out in flight without a stop.
// It answers with bare rows, lowest first, the way the graphics card takes them, and with a smaller picture of where something covers the fields
import { FLANDERS } from './region.js';

// The game's modules may wait for a file of their own (Flanders), so questions are taken in before they are ready
const load = async () => {
  const [painting, crops, towns, pieces] = await Promise.all([import('./painting.js'), import('./crops.js'), import('./towns.js'), import('./pieces.js')]);
  const r = await fetch(new URL(FLANDERS ? './flanders/houses.json' : './houses.json', import.meta.url)).catch(() => null);
  towns.setHouses(r?.ok ? await r.json().catch(() => null) : null);
  return { ...painting, ...crops, ...pieces };
};
const ready = load();
let easel = null;

// thin: colours multiplied by their cover, as the card wants a picture that is partly clear
function rows(g, px, thin) {
  const d = g.getImageData(0, 0, px, px).data,
    out = new Uint8Array(d.length),
    w = px * 4;
  for (let y = 0; y < px; y++) out.set(d.subarray(y * w, y * w + w), (px - 1 - y) * w);
  if (thin)
    for (let i = 3; i < out.length; i += 4) {
      const a = out[i];
      if (a === 255) continue;
      for (let c = i - 3; c < i; c++) out[c] = (out[c] * a + 127) / 255;
    }
  return out;
}

onmessage = async ({ data: { id, n, e, px, small } }) => {
  try {
    const { pair, holes, whole } = await ready;
    const board = s => new OffscreenCanvas(s, s).getContext('2d', { willReadFrequently: true });
    easel ||= [board(px), board(px), board(small)];
    const [top, sharp, mask] = easel;
    whole(pair(top, sharp, n, e));
    mask.clearRect(0, 0, small, small);
    mask.drawImage(top.canvas, 0, 0, small, small);
    const m = mask.getImageData(0, 0, small, small).data,
      cover = new Uint8Array(small * small);
    for (let i = 0; i < cover.length; i++) cover[i] = m[i * 4 + 3];
    const near = rows(sharp, px, false),
      over = rows(top, px, true),
      dug = whole(holes(n, e));
    postMessage({ id, near, over, cover, dug }, [near.buffer, over.buffer, cover.buffer, dug[0].buffer]);
  } catch (e) {
    postMessage({ id, lost: String(e) });
  }
};
