import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
import { offline, outside } from '../stage.mjs'; const { locate, groundIn, findGround } = createRequire(import.meta.url)('../shell/files.cjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'atl-'));

test('the staged game loads nothing from the internet', () => {
  const html = fs.readFileSync(new URL('../stage/index.html', import.meta.url), 'utf8'); assert.deepEqual(outside('index.html', html), []); const map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
  assert.ok(fs.existsSync(new URL('../stage/' + map.three, import.meta.url))); assert.ok(html.includes('app-menu.js'));
});
test('an outside address in the game is caught', () => {
  assert.equal(outside('a.js', "import x from 'https://e.com/x.js'").length, 1); assert.equal(outside('a.html', '<img src="https://e.com/a.png">').length, 1); assert.equal(outside('a.html', '<a href="https://e.com">source</a>').length, 0);
  assert.equal(offline('<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">\n<body></body>').includes('googleapis'), false);
});
test('files come only from the game and the ground folder', () => {
  const g = path.resolve('/g'), t = path.resolve('/t'), at = u => locate('atl://game/' + u, g, t); assert.equal(at(''), path.join(g, 'index.html')); assert.equal(at('sim.js?v=1'), path.join(g, 'sim.js')); assert.equal(at('ground/3/1/-2.bin'), path.join(t, '3/1/-2.bin'));
  for (const u of ['..%2f..%2fetc/passwd', 'ground/..%2f..%2fsecret', 'ground/%2e%2e%5c%2e%2e%2fsecret', '%00']) { const f = at(u); assert.ok(f === null || f.startsWith(g + path.sep) || f.startsWith(t + path.sep), `${u} gave ${f}`); } assert.equal(locate('atl://game/ground/index.json', g, null), null);
});
test('the ground of Flanders lies beside that of Arras', () => {
  const g = path.resolve('/g'), t = path.resolve('/t/ground'), at = u => locate('atl://game/' + u, g, t);
  assert.equal(at('ground-flanders/3/1/-2.bin'), path.resolve('/t/ground-flanders/3/1/-2.bin'));
  for (const u of ['ground-flanders/..%2f..%2fsecret', 'ground-flanders/%2e%2e%2fground%2findex.json']) assert.equal(at(u), null);
  assert.equal(locate('atl://game/ground-flanders/index.json', g, null), null);
});
test('the ground folder is found itself or one level down, and a wrong one is refused', () => {
  const d = tmp(), g = path.join(d, 'ground'); assert.equal(groundIn(d), null); fs.mkdirSync(g); fs.writeFileSync(path.join(g, 'index.json'), '{"cells":128,"levels":{}}'); assert.equal(groundIn(d), null); fs.writeFileSync(path.join(g, 'index.json'), '{"cells":256,"levels":{"3":[0,1,0,1]}}');
  assert.equal(groundIn(d), g); assert.equal(groundIn(g), g); assert.equal(findGround(path.join(d, 'gone'), [d]), g); assert.equal(findGround(null, []), null); fs.rmSync(d, { recursive: true });
});
test('the record of how smoothly it ran takes only small flat lines and keeps the newest 200', () => {
  const { clean, add, MOST } = createRequire(import.meta.url)('../shell/smooth.cjs'), f = path.join(tmp(), 'smooth.json');
  assert.deepEqual(clean({ mean: 16.7, worst: 31, what: 'free', still: false }), { mean: 16.7, worst: 31, what: 'free', still: false });
  for (const bad of [null, 'x', [1], {}, { a: { b: 1 } }, { a: NaN }, { a: 'x'.repeat(81) }, Object.fromEntries(Array.from({ length: 81 }, (_, i) => [i, 1])), Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i, 'x'.repeat(80)]))]) assert.equal(clean(bad), null);
  for (let i = 0; i < MOST + 5; i++) add(f, { i }); const all = JSON.parse(fs.readFileSync(f, 'utf8')); assert.equal(all.length, MOST); assert.equal(all.at(-1).i, MOST + 4); fs.writeFileSync(f, '{spoiled'); assert.equal(add(f, { i: 1 }), 1);
});
