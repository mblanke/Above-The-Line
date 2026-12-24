// node Models/make.cjs <slug...|all> [--glb] : builds, checks and draws specs. Exit 1 if any fails.
const fs = require('fs'), path = require('path'), http = require('http'); const here = __dirname;
let pw; try { pw = require('playwright'); } catch { console.error('Run: npm i -D playwright three@0.170.0 && npx playwright install chromium'); process.exit(2); }
const three = [path.join(here, 'node_modules/three'), process.env.THREE_DIR].filter(Boolean).find(p => fs.existsSync(p)); if (!three) { console.error('three.js not found: npm i in Models/'); process.exit(2); }
const args = process.argv.slice(2), glb = args.includes('--glb'), all = fs.readdirSync(path.join(here, 'specs')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort(); let want = args.filter(a => !a.startsWith('--')); if (want.includes('all')) want = all;
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u.startsWith('/three/') ? path.join(three, u.slice(7)) : path.join(here, 'kit', u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.setDefaultTimeout(180000); p.on('pageerror', e => console.error('page:', e.message)); await p.goto(`http://localhost:${srv.address().port}/sheet.html`); await p.waitForFunction('window.ready');
  let bad = 0; const sum = []; fs.mkdirSync(path.join(here, 'out/sheets'), { recursive: true }); fs.mkdirSync(path.join(here, 'out/glb'), { recursive: true });
  for (const s of want) { let r; try { const spec = JSON.parse(fs.readFileSync(path.join(here, 'specs', s + '.json'), 'utf8')); if (spec.slug !== s) throw new Error(`slug "${spec.slug}" does not match the file name`); r = await p.evaluate(([a, g]) => window.make(a, g), [spec, glb]); } catch (e) { r = { ok: false, errors: [e.message.split('\n')[0]], notes: [], table: [] }; }
    if (r.png) fs.writeFileSync(path.join(here, 'out/sheets', s + '.jpg'), Buffer.from(r.png.split(',')[1], 'base64')); if (r.glb) fs.writeFileSync(path.join(here, 'out/glb', s + '.glb'), Buffer.from(r.glb, 'base64'));
    if (!r.ok) bad++; sum.push([s, r.ok]); console.log(`${r.ok ? 'PASS' : 'FAIL'} ${s}  ${r.table.map(t => `${t.k} ${t.pct > 0 ? '+' : ''}${t.pct}%`).join('  ')}  ${r.tris || 0} tris${r.errors.map(e => '\n     x ' + e).join('')}${r.notes.map(e => '\n     . ' + e).join('')}`); }
  console.log(`${sum.length - bad} of ${sum.length} pass. Drawings: Models/out/sheets`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
