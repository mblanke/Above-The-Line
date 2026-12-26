// Makes ground tiles off the main thread, so flying stays smooth
import { makeTile, meshOf } from './tiles.js';
import { setGrid } from './country.js';
onmessage = async ({ data: d }) => { if (d.grid) return setGrid(d.grid); let h = null, g = null; try { h = await makeTile(d.k, d.i, d.j, d.base, d.measured); if (h && d.st) g = meshOf(h, d.k, d.st); } catch { h = null; } postMessage({ id: d.id, h, g }, [h, g?.P, g?.Q].filter(Boolean).map(a => a.buffer)); };
