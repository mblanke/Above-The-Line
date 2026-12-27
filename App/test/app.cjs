// Starts the real app, flies, plugs in a pretend X56, and proves that nothing left the machine. node test/app.cjs [outdir] [path to the built exe]
// On a machine with no graphics card set ATL_SOFTWARE=1; on Linux run it under xvfb-run
const { _electron } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const out = path.resolve(process.argv[2] || 'out/test'), exe = process.argv[3]; const root = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
(async () => {
  fs.mkdirSync(out, { recursive: true }); const data = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-app-')), ground = path.join(data, 'land/ground'); fs.mkdirSync(ground, { recursive: true });
  // A picture with the game held still, or a slow machine never finds a quiet moment to take it
  const shot = async (p, f) => { await p.evaluate(() => { const go = window.requestAnimationFrame; window.requestAnimationFrame = g => { window.held = g; return 0; }; window.free = () => { window.requestAnimationFrame = go; go(window.held); }; }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, f) }); await p.evaluate(() => window.free()); };
  fs.writeFileSync(path.join(data, 'app.json'), JSON.stringify({ full: !process.env.ATL_SOFTWARE }));
  const start = () => _electron.launch({ ...exe ? { executablePath: path.resolve(exe), args: root } : { executablePath: require('electron'), args: [path.join(__dirname, '..'), ...root] }, env: { ...process.env, ATL_DATA: data, ATL_TERRAIN: '' }, timeout: 60000 });
  let app = await start(), page = await app.firstWindow(); const wrong = [], outside = []; const watch = p => { p.on('pageerror', e => wrong.push(e.message)); p.on('request', r => { if (!/^(atl|blob|data):/.test(r.url())) outside.push(r.url()); }); }; watch(page); page.setDefaultTimeout(120000);
  // The processor draws the picture on a machine with no card: a small window and light ground keep that quick enough to test
  if (process.env.ATL_SOFTWARE) { await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 600)); await page.evaluate(() => { localStorage.setItem('atl', JSON.stringify({ detail: '4' })); location.reload(); }); await page.waitForLoadState('domcontentloaded'); }
  const until = (p, f) => p.waitForFunction(f, null, { polling: 250, timeout: 120000 }), ready = () => document.body?.classList.contains('ready') && !!document.querySelector('#appbox .note')?.textContent; await until(page, ready);
  const net = await page.evaluate(() => fetch('https://example.com').then(() => 'reached', () => 'refused')); assert.equal(net, 'refused'); outside.length = 0;
  console.log('card:', await page.evaluate(() => document.getElementById('card').textContent)); console.log('app:', await page.evaluate(() => document.querySelector('#appbox .note').textContent)); await shot(page, 'menu.png');
  // The X56, as two devices. Only the readings are pretend
  await page.evaluate(() => {
    const pad = (id, axes, n, index) => ({ id, axes, index, mapping: '', connected: true, buttons: Array.from({ length: n }, () => ({ pressed: false, value: 0 })) });
    window.S = pad('X56 H.O.T.A.S. Stick (Vendor: 0738 Product: 2221)', [0, 0, 0, 0, 0, 0, 0, 0, 0, 9 / 7], 17, 0); window.T = pad('X56 H.O.T.A.S. Throttle (Vendor: 0738 Product: a221)', [-1, -1, 0, 0, 0, 0, 0, 0], 36, 1); navigator.getGamepads = () => [S, T, null, null]; dispatchEvent(new Event('gamepadconnected'));
  });
  assert.equal(await page.evaluate(() => document.querySelector('[name=control]:checked').value), 'stick'); assert.match(await page.evaluate(() => document.getElementById('learnsay').textContent), /stick and throttle found/);
  await page.evaluate(() => document.getElementById('free').click()); await until(page, () => document.body.dataset.mode === 'fly' && atl.me.throttle > .95);
  const before = await page.evaluate(() => ({ thr: atl.me.throttle, roll: atl.me.stick.roll })); await page.evaluate(() => { S.axes[0] = .6; T.axes[0] = .2; S.buttons[0].pressed = true; }); await until(page, () => atl.me.stick.roll > .3 && atl.me.trigger); const after = await page.evaluate(() => ({ thr: atl.me.throttle, roll: atl.me.stick.roll, trigger: atl.me.trigger }));
  console.log('stick', before, after); assert.ok(before.thr > .95 && Math.abs(before.roll) < .05); assert.ok(after.roll > .15 && after.trigger); assert.ok(Math.abs(after.thr - .397) < .02); await shot(page, 'flight.png');
  // Settings survive a restart, and a ground folder is found
  await page.evaluate(() => atlApp.full(false)); await app.close(); fs.writeFileSync(path.join(data, 'app.json'), JSON.stringify({ full: false, ground: path.dirname(ground) })); fs.writeFileSync(path.join(ground, 'index.json'), JSON.stringify({ cells: 256, root: 9, levels: { 9: [-1, 1, -1, 1] } }));
  for (const i of [-1, 0]) for (const j of [-1, 0]) { fs.mkdirSync(path.join(ground, '9/' + i), { recursive: true }); const h = new Uint16Array(257 * 257).fill(17000); fs.writeFileSync(path.join(ground, `9/${i}/${j}.bin`), Buffer.from(h.buffer)); }
  app = await start(); page = await app.firstWindow(); watch(page); page.setDefaultTimeout(120000); await until(page, ready); const s = await page.evaluate(async () => ({ ...await atlApp.state(), measured: atl.stream.measured, control: document.querySelector('[name=control]:checked').value })); console.log('second start', s);
  assert.equal(s.ground, ground); assert.equal(s.measured, true); assert.equal(s.full, false); assert.equal(s.control, 'stick'); await app.close();
  assert.deepEqual(outside, []); assert.deepEqual(wrong, []); fs.rmSync(data, { recursive: true, force: true }); console.log('PASS');
})().catch(e => { console.error(e); process.exit(1); });
