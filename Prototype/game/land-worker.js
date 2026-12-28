// The painter: draws the sharp pictures of the ground away from the game, so that new land can be laid out in flight without a stop.
// It answers with bare rows, lowest first, the way the graphics card takes them, and with a smaller picture of where something covers the fields
import { NEAR, pair } from './painting.js';
import { holes } from './crops.js';
import { setHouses } from './towns.js';
import { whole } from './pieces.js';

const houses = fetch(new URL('./houses.json', import.meta.url))
  .then(r => (r.ok ? r.json() : null))
  .catch(() => null)
  .then(setHouses);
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
    await houses;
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
      dug = whole(holes(n));
    postMessage({ id, near, over, cover, dug }, [near.buffer, over.buffer, cover.buffer, dug[0].buffer]);
  } catch (e) {
    postMessage({ id, lost: String(e) });
  }
};
