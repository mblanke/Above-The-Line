// Merges changes to the shared game files. Set it up once per clone, from the project folder: npm --prefix Prototype install; node Prototype/merge.mjs setup
// From then on `git merge origin/main` uses it for every .js file in Prototype/game. It lays out all three versions the same way first, so a branch
// started before the files were laid out one statement a line still merges. What clashes by line it tries again word by word, and only then leaves markers.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Files that are kept laid out by Prettier (npm run format)
export const LAID_OUT = ['battle.js', 'campaign.js', 'fx.js', 'game.js', 'land.js', 'models.js', 'sim.js', 'sky.js'];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function threeWay(dir, texts, names) {
  const files = texts.map((t, i) => (writeFileSync(join(dir, 'part' + i), t), join(dir, 'part' + i)));
  const r = spawnSync('git', ['merge-file', '-p', '--diff3', ...names.flatMap(n => ['-L', n]), ...files], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status === null || r.status < 0 || r.status > 127) throw new Error(r.stderr || 'git merge-file failed');
  return { text: r.stdout, clashes: r.status };
}
const split = t => (t.match(/\n|[^\S\n]+|[\w$]+|[^\w\s$]/gu) ?? []).map(w => (w === '\n' ? '⏎' : w) + '\n').join('');
const join1 = t => t.split('\n').slice(0, -1).map(w => (w === '⏎' ? '\n' : w)).join('');

if (process.argv[2] === 'setup') {
  git('config', 'merge.atl.name', 'Above the Lines');
  git('config', 'merge.atl.driver', `node "${fileURLToPath(import.meta.url).replaceAll('\\', '/')}" %A %O %B %P`);
  console.log('Ready. git merge now uses Prototype/merge.mjs for the game files.');
} else if (process.argv.length > 5) {
  const [ours, base, theirs, path] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), 'atl-merge-'));
  try {
    let texts = [ours, base, theirs].map(f => readFileSync(f, 'utf8'));
    if (LAID_OUT.includes(basename(path))) {
      const { format } = await import('prettier'), { default: options } = await import('./prettier.config.mjs');
      // When both branches took in the same third one, "before" can hold git's own markers and will not parse: it is then used as it is
      texts = await Promise.all(texts.map(t => format(t, { ...options, parser: 'babel' }).catch(() => t)));
    }
    const names = ['this branch', 'before', 'the other branch'], lines = threeWay(dir, texts, names);
    // Word by word only from a clean "before": one with markers in it holds both sides already, and would quietly drop what only one of them has
    const words = lines.clashes && !/^<{7}/m.test(texts[1]) && !texts.some(t => t.includes('⏎')) ? threeWay(dir, texts.map(split), names) : null;
    writeFileSync(ours, words && !words.clashes ? join1(words.text) : lines.text);
    process.exitCode = words ? +(words.clashes > 0) : +(lines.clashes > 0);
  } finally {
    rmSync(dir, { recursive: true });
  }
}
