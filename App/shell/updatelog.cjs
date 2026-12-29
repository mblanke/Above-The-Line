// What the app did about newer versions, for finding out later why an installed game is not the newest. It stays on this computer, in
// updates.json beside the saves, and is never sent anywhere. One line for each thing that happened; the same answer again and again is one line
// with a count, so a game left open for days fills nothing. what: started, installed (the first start of a new version), current, found, waiting
// (a flight is on), fetched, installing (how: button or quitting), unreached, switched off
const fs = require('fs'), path = require('path'); const MOST = 100, WORDS = 200;

const read = file => { try { const x = JSON.parse(fs.readFileSync(file, 'utf8')); return Array.isArray(x) ? x.filter(l => l && typeof l === 'object') : []; } catch { return []; } };       // the first one, or a spoiled file: begin again
const alike = (a, b) => a && a.what === b.what && a.running === b.running && a.version === b.version && a.error === b.error && a.how === b.how;
function log(file, running, now = () => new Date().toISOString()) {
  const note = (what, more = {}) => {
    const line = { at: now(), running, what, ...more }; if (line.error) line.error = String(line.error).split('\n')[0].slice(0, WORDS); const all = read(file), last = all.at(-1);
    if (alike(last, line)) { last.last = line.at; last.times = (last.times || 1) + 1; } else all.push(line);
    try { const part = file + '.new'; fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(part, '[\n' + all.slice(-MOST).map(l => JSON.stringify(l)).join(',\n') + '\n]\n'); fs.renameSync(part, file); } catch { /* the game matters more than its log */ }
  };
  // At every start: is this another version than the one that ran last?
  note.start = () => { const was = read(file).findLast(l => l.running)?.running; if (was && was !== running) note('installed', { from: was }); else note('started'); };
  return note;
}
module.exports = { log, read, MOST };
