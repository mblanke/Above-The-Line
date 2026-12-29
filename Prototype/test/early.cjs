// A button pressed before the world is there: kept, and pressed again by itself. node test/early.cjs [free|camp]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), id = process.argv[2] || 'camp', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ channel: process.env.BROWSER || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 1500, height: 900 } })).newPage(), errs = []; p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message)); let bad = 0; const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'OK' : 'FAIL', n, x); };
  await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); });
  await p.route('**/fonts.g*/**', r => r.abort());
  const S = (f, v) => p.evaluate(f, v), up = () => S(() => document.getElementById('curtain').classList.contains('on'));
  await p.goto(`http://localhost:${srv.address().port}/?ground=2`, { waitUntil: 'commit' }); await p.locator('#contents [data-sheet=famous]').click(); await p.locator('[data-page=famous] [data-sheet=raids]').click(); await p.waitForFunction(() => !document.querySelector('[data-page=raids]').hidden); say('a page asked for that early opens', true); await p.locator('#' + id).click();
  say('pressed before the world is there', await S(() => !document.body.classList.contains('ready'))); say('the dark page is up', await up());
  await p.waitForFunction(id => !document.getElementById('curtain').classList.contains('on') && (id === 'free' ? document.body.dataset.mode === 'fly' : document.getElementById('enlistgo')?.checkVisibility()), id); say('it goes on by itself', true);
  if (id !== 'free') { await p.locator('#enlistgo').click(); await p.waitForFunction(() => !document.getElementById('brief').hidden || [...document.querySelectorAll('button')].some(b => b.textContent === 'Skip' && b.checkVisibility())); }
  if (id !== 'free') { await p.waitForFunction(() => window.atl); await p.waitForTimeout(4000); const at = () => S(() => window.atl.land.at().join()), was = await at(); await p.locator('#fly').click(); await p.waitForFunction(() => document.body.dataset.mode === 'fly' && !document.getElementById('curtain').classList.contains('on')); say('the ground was laid out while the orders were read', was === await at(), was); }
  say('no errors', !errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
