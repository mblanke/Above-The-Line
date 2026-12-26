// A two-minute check: does the game start and fly, with and without background workers? node test/smoke.cjs <outdir>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  for (const workers of [true, false]) {
    const errs = [], p = await (await b.newContext({ viewport: { width: 1100, height: 640 } })).newPage(); p.setDefaultTimeout(150000); if (!workers) await p.addInitScript(() => { window.Worker = class { constructor() { throw Error('blocked'); } }; }); p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
    const t = Date.now(); await p.goto(`http://localhost:${srv.address().port}/?ground=4`); await p.waitForSelector('body.ready'); const ready = Date.now() - t; await p.click('#duel'); await p.waitForTimeout(6000); const at = await p.evaluate(() => ({ t: window.atl.run.b.t, alt: window.atl.run.me.alt })); await p.screenshot({ path: `${out}/smoke${workers ? '' : '_noworkers'}.png` });
    const ok = !errs.length && at.t > .2; if (!ok) bad++; console.log(ok ? 'OK' : 'FAIL', workers ? 'workers' : 'no workers', 'ready in', ready, 'ms, flying at', JSON.stringify(at), errs.slice(0, 3)); await p.close();
  } await b.close(); srv.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
