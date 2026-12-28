// Where files come from. Two places only: the staged game, and the folder of measured ground
const fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const typeOf = f => TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';

// A file inside root, or null for anything that climbs out of it
function within(root, rel) { const f = path.resolve(root, '.' + path.sep + rel), r = path.relative(root, f); return r && !r.startsWith('..') && !path.isAbsolute(r) ? f : null; }
function locate(url, game, ground) {
  let p; try { p = decodeURIComponent(new URL(url).pathname).replace(/^\/+/, ''); } catch { return null; } if (p.includes('\0')) return null;
  // Flanders lies in a folder of its own beside the ground of Arras
  if (p.startsWith('ground-flanders/')) return ground ? within(path.join(path.dirname(ground), 'ground-flanders'), p.slice(16)) : null;
  if (p.startsWith('ground/')) return ground ? within(ground, p.slice(7)) : null; return within(game, p || 'index.html');
}
// The folder that really holds the tiles, whether the player picked it or the one above it. The same check as stream.js makes
function groundIn(dir) {
  for (const d of dir ? [dir, path.join(dir, 'ground')] : []) try { const x = JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')); if (x.cells === 256 && x.levels) return d; } catch { /* not here */ } return null;
}
function findGround(chosen, places) { for (const d of [chosen, ...places]) { const g = groundIn(d); if (g) return g; } return null; }
module.exports = { typeOf, within, locate, groundIn, findGround };
