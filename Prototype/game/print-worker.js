// Shrinks one photograph to its print and packs it as a JPEG, away from the page: doing that held the page up
self.onmessage = async ({ data: { id, dots, cw, ch, w, h } }) => {
  try {
    const all = new Uint8ClampedArray(dots.buffer),
      full = new OffscreenCanvas(cw, ch),
      out = new OffscreenCanvas(w, h),
      g = out.getContext('2d', { willReadFrequently: true });
    for (let i = 3; i < all.length; i += 4) all[i] = 255;
    full.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(all, cw, ch), 0, 0);
    g.imageSmoothingQuality = 'high';
    g.translate(0, h); // the graphics card counts its rows from the bottom
    g.scale(1, -1);
    g.drawImage(full, 0, 0, w, h);
    self.postMessage({ id, blob: await out.convertToBlob({ type: 'image/jpeg', quality: 0.88 }) });
  } catch (e) {
    self.postMessage({ id, bad: String(e) });
  }
};
