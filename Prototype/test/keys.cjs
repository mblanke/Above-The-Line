// Can the whole game be flown from the keyboard? node test/keys.cjs <outdir>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: (process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']) }); let bad = 0;
  for (const workers of [true]) {
    const errs = [], p = await (await b.newContext({ viewport: { width: 1100, height: 640 } })).newPage(); p.setDefaultTimeout(150000); if (!workers) await p.addInitScript(() => { window.Worker = class { constructor() { throw Error('blocked'); } }; }); p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
    
    const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'OK' : 'FAIL', n, x); }, S = f => p.evaluate(f), until = (f, ms = 90000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
    await p.goto(`http://localhost:${srv.address().port}/?ground=4`); await p.waitForSelector('body.ready'); await p.screenshot({ path: `${out}/keys_menu.png` });
    say('starts on the campaign button', await S(() => document.activeElement.id === 'camp')); for (let k = 0; k < 40 && !await S(() => document.activeElement.id === 'free'); k++) await p.keyboard.press('ArrowDown');
    say('down arrow reaches Just fly', await S(() => document.activeElement.id === 'free')); await p.waitForTimeout(600); await p.keyboard.press('Enter'); say('Enter starts it', await until(() => document.body.dataset.mode === 'fly' && window.atl.run.b.t > .2));
    await p.screenshot({ path: `${out}/keys_fly.png` }); say('keys are shown', await S(() => !document.getElementById('keys').hidden));
    await p.mouse.move(1000, 80); const t0 = await S(() => window.atl.run.b.t); await until(`window.atl.run.b.t > ${t0 + .4}`); say('pointer does not steer', await S(() => Math.abs(window.atl.me.stick.roll) + Math.abs(window.atl.me.stick.pitch) < .01));
    await p.keyboard.down('ArrowRight'); const rolled = await until(() => window.atl.me.phi > .5); await p.keyboard.up('ArrowRight'); say('right arrow banks right', rolled); say('letting go centres the stick', await until(() => Math.abs(window.atl.me.stick.roll) < .03));
    await p.keyboard.down('KeyS'); say('S pulls up', await until(() => window.atl.me.nz > 1.8)); await p.keyboard.up('KeyS'); await p.keyboard.press('Digit4'); say('4 sets the throttle', await S(() => window.atl.me.throttle === .4));
    await p.keyboard.down('Space'); say('Space fires', await until(() => window.atl.me.rounds < window.atl.me.t.rounds)); await p.keyboard.up('Space');
    await p.keyboard.press('Escape'); say('Escape pauses', await S(() => !document.getElementById('pause').hidden)); await p.screenshot({ path: `${out}/keys_pause.png` }); await p.keyboard.press('Escape'); say('and again flies on', await S(() => document.getElementById('pause').hidden));
    say('no errors', !errs.length, errs.slice(0, 3)); await p.close();
  } await b.close(); srv.close(); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
