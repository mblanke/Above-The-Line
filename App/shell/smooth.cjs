// A small record of how smoothly each flight ran. It stays on this computer, in smooth.json beside the saves, and is never sent anywhere
const fs = require('fs'), path = require('path'); const MOST = 200, BIG = 2048;

// What the page may hand over: a plain, flat object of numbers, yes or no, and short words. Anything else is refused
function clean(line) {
  if (!line || typeof line !== 'object' || Array.isArray(line)) return null; const all = Object.entries(line); if (!all.length || all.length > 80) return null;
  for (const [k, v] of all) if (k.length > 40 || !(typeof v === 'boolean' || typeof v === 'number' && Number.isFinite(v) || typeof v === 'string' && v.length <= 80)) return null; const text = JSON.stringify(line); return Buffer.byteLength(text) <= BIG ? JSON.parse(text) : null;
}
function add(file, line) {
  let old = []; try { const x = JSON.parse(fs.readFileSync(file, 'utf8')); if (Array.isArray(x)) old = x; } catch { /* the first one, or a spoiled file: begin again */ }
  const all = [...old, line].slice(-MOST), part = file + '.new'; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(part, '[\n' + all.map(l => JSON.stringify(l)).join(',\n') + '\n]\n'); fs.renameSync(part, file); return all.length;
}
module.exports = { clean, add, MOST };
