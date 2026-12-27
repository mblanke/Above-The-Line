// Gathers what the Windows app ships into App/stage: the game exactly as it is in Prototype/game, plus three.js, so nothing
// comes from the internet. Run again after any change to the game. The files in Prototype/game are never changed from here.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.join(HERE, '../Prototype/game'), OUT = path.join(HERE, 'stage');
const CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@([\d.]+)\//g;

export function offline(html) {
  return html.replace(CDN, './vendor/three/')
    .replace(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '')       // the game's own font files are used when it has them
    .replace('</body>', '<script type="module" src="./app-menu.js"></script></body>');
}
// Anything the page would load from elsewhere. Links the player clicks are fine
export function outside(name, text) {
  const found = []; const rules = name.endsWith('.html') ? [/<(?:script|img|link|audio|video|source|iframe)\b[^>]*?(?:src|href)="(https?:)?\/\/[^"]+"/g, /"three[^"]*":\s*"https?:[^"]+"/g, /url\(["']?https?:[^)]+\)/g] : name.endsWith('.css') ? [/url\(["']?https?:[^)]+\)/g, /@import[^;]*https?:[^;]+/g] : [/\bfrom\s*['"]https?:[^'"]+/g, /\bimport\s*\(?\s*['"]https?:[^'"]+/g, /\bfetch\(\s*[`'"]https?:[^`'"]+/g];
  for (const r of rules) for (const m of text.matchAll(r)) found.push(`${name}: ${m[0].slice(0, 120)}`); return found;
}

function stage() {
  const root = path.join(path.dirname(createRequire(import.meta.url).resolve('three')), '..'), have = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  fs.rmSync(OUT, { recursive: true, force: true }); fs.cpSync(GAME, OUT, { recursive: true }); const page = path.join(OUT, 'index.html'), html = fs.readFileSync(page, 'utf8');
  for (const [, v] of html.matchAll(CDN)) if (v !== have) throw new Error(`The game asks for three.js ${v}, but App has ${have}. Set the same version in App/package.json.`);
  fs.writeFileSync(page, offline(html)); fs.copyFileSync(path.join(HERE, 'shell/app-menu.js'), path.join(OUT, 'app-menu.js'));
  // three.js: the main file, and each add-on the game reaches, with whatever those need
  const done = new Set(), queue = ['build/three.module.min.js'], take = f => { if (!done.has(f)) queue.push(f); };
  const files = fs.readdirSync(OUT, { recursive: true }).map(String).filter(f => /\.(js|mjs|css|html)$/.test(f));
  for (const f of files) for (const [, a] of fs.readFileSync(path.join(OUT, f), 'utf8').matchAll(/['"]three\/addons\/([^'"]+\.js)['"]/g)) take('examples/jsm/' + a);
  while (queue.length) {
    const f = queue.pop(); if (done.has(f)) continue; done.add(f); const text = fs.readFileSync(path.join(root, f), 'utf8'), to = path.join(OUT, 'vendor/three', f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text);
    for (const [, a] of text.matchAll(/(?:from|import)\s*['"](\.[^'"]+)['"]/g)) take(path.posix.join(path.posix.dirname(f), a)); for (const [, a] of text.matchAll(/from\s*['"]three\/addons\/([^'"]+)['"]/g)) take('examples/jsm/' + a);
  }
  fs.copyFileSync(path.join(root, 'LICENSE'), path.join(OUT, 'vendor/three/LICENSE'));
  const bad = files.flatMap(f => outside(f, fs.readFileSync(path.join(OUT, f), 'utf8'))); if (bad.length) throw new Error('The game would need the internet:\n' + bad.join('\n'));
  console.log(`Staged ${files.length} game files and ${done.size} of three.js ${have}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) stage();
