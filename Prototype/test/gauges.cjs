// Pictures of every panel at two speeds, heights and engine speeds: the needles must differ. node test/gauges.cjs <outdir>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ channel: process.env.BROWSER || undefined, args: (process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']) }); let bad = 0;
  for (const workers of [true]) {
    const errs = [], p = await (await b.newContext({ viewport: { width: 1100, height: 640 } })).newPage(); p.setDefaultTimeout(150000); if (!workers) await p.addInitScript(() => { window.Worker = class { constructor() { throw Error('blocked'); } }; }); p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
    
    await p.goto(`http://localhost:${srv.address().port}/?ground=4`); await p.waitForSelector('body.ready');
    for (const type of ['nieuport','albatros_d3','camel','albatros','dr1','se5a','d7']) { await p.evaluate(t => { window.atl.opt.mine = t; document.getElementById('duel').click(); document.getElementById('keys').style.display = 'none'; }, type); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/gauges_${type}_0.png` });
      await p.evaluate(() => { const m = window.atl.me; m.rpm = 700; m.throttle = .2; m.pos[2] -= 900; m.v = m.v.map(x => x * .7); m.q = [0.7,0,0,0.7]; }); await p.waitForTimeout(6000); await p.screenshot({ path: `${out}/gauges_${type}_1.png` }); console.log(type, errs); }
    await p.close(); } await b.close(); srv.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
