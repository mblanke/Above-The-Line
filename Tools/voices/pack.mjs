// Puts the recordings into one file for each language, so the game (and the web page) has four files to fetch instead of 580: node Tools/voices/pack.mjs
// The game's list.json then says for every line where its recording begins in that file, and how many bytes it takes.
import fs from 'node:fs';
const from = new URL('recorded/', import.meta.url), to = new URL('../../Prototype/game/voices/', import.meta.url), list = JSON.parse(fs.readFileSync(new URL('list.json', from)));
fs.mkdirSync(to, { recursive: true });
for (const [lang, people] of Object.entries(list)) {
  const parts = [], where = new Map();
  let at = 0;
  const put = name => {
    if (!where.has(name)) {
      const b = fs.readFileSync(new URL(name, from));
      where.set(name, [at, b.length]);
      parts.push(b);
      at += b.length;
    }
    return where.get(name);
  };
  for (const lines of Object.values(people)) for (const key of Object.keys(lines)) lines[key] = lines[key].map(put);
  fs.writeFileSync(new URL(lang + '.mp3', to), Buffer.concat(parts));
  console.log(lang, where.size, 'recordings', at >> 10, 'KB');
}
fs.writeFileSync(new URL('list.json', to), JSON.stringify(list));
