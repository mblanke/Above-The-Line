// Plays the prototype in a headless browser and takes pictures. Usage: node test/shots.cjs <outdir>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = path.join(__dirname, '../node_modules/three/build');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const open = async (o) => { const c = await b.newContext(o), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message)); await p.route('**/cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(three, path.basename(new URL(r.request().url()).pathname))) })); await p.route('**/fonts.g*/**', r => r.abort()); await p.goto(url); await p.waitForSelector('body.ready', { timeout: 120000 }); return p; };
  const p = await open({ viewport: { width: 1280, height: 760 } }); await p.waitForTimeout(6000); await p.screenshot({ path: out + '/1menu.png' });
  await p.click('#duel'); await p.waitForTimeout(5000); await p.screenshot({ path: out + '/2cockpit.png' });
  await p.keyboard.press('KeyC'); await p.evaluate(() => { const { me, foe } = window.atl; foe.pos = [me.pos[0] + 40, me.pos[1] + 9, me.pos[2] - 3]; foe.q = [...me.q]; foe.v = [...me.v]; }); await p.keyboard.down('Space'); await p.waitForTimeout(2500); await p.screenshot({ path: out + '/3chase.png' }); await p.keyboard.up('Space');
  console.log(await p.evaluate(() => { const { me, foe } = window.atl; return JSON.stringify({ rounds: me.rounds, hits: me.hitsMade, v: me.speed * 3.6, alt: me.alt, foe: foe.cause }); }));
  await p.evaluate(() => { window.atl.me.pos[2] = -160; window.atl.me.pos[1] = 150; }); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/4low.png' });
  await p.evaluate(() => { window.atl.me.snap(1, 'Test'); }); await p.waitForTimeout(3000); await p.screenshot({ path: out + '/5broken.png' });
  await p.evaluate(() => { window.atl.me.pos[2] = -5; }); await p.waitForSelector('#end:not([hidden])', { timeout: 180000 }); await p.screenshot({ path: out + '/6end.png' });
  await p.close(); const m = await open({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await m.waitForTimeout(3000); await m.screenshot({ path: out + '/7phone.png' }); await m.tap('#duel'); await m.waitForTimeout(4000); await m.screenshot({ path: out + '/8phonefly.png' });
  console.log('errors', errs.filter(e => !/ERR_FAILED/.test(e))); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
