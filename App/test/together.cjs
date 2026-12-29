// Two copies of the real app on one computer: they meet by a code through the app's own line and fly one fight. node test/together.cjs [outdir] [path to the built exe]
// On a machine with no graphics card set ATL_SOFTWARE=1; on Linux run it under xvfb-run. It asks the router of the network it runs in to open a port, and to shut it again: NO_ROUTER=1 leaves the router alone
const { _electron } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const out = path.resolve(process.argv[2] || 'out/test'), exe = process.argv[3], root = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const wrong = [], until = (p, f, a) => p.waitForFunction(f, a, { polling: 250, timeout: 150000 });
  async function player(name, mine) {
    const data = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-two-'));
    fs.writeFileSync(path.join(data, 'app.json'), JSON.stringify({ full: false, update: false }));
    const app = await _electron.launch({ ...(exe ? { executablePath: path.resolve(exe), args: root } : { executablePath: require('electron'), args: [path.join(__dirname, '..'), ...root] }), env: { ...process.env, ATL_DATA: data, ATL_TERRAIN: '' }, timeout: 60000 }), page = await app.firstWindow();
    page.setDefaultTimeout(150000);
    page.on('pageerror', e => wrong.push(name + ': ' + e.message));
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 600));
    await page.evaluate(o => { localStorage.setItem('atl', JSON.stringify({ detail: '4', seenKeys: 1, films: 'no', friend: o })); location.reload(); }, { name, mine, address: process.env.NO_ROUTER ? '127.0.0.1' : '' });
    await page.waitForLoadState('domcontentloaded');
    await until(page, () => document.body?.classList.contains('ready'));
    await page.evaluate(() => document.querySelector('#contents [data-sheet=friend]').click());
    return { app, page };
  }
  const [A, B] = await Promise.all([player('Anna', 'camel'), player('Bert', 'dr1')]);
  await A.page.click('#friend [data-k=open]');
  await A.page.waitForSelector('#friend .code');
  const code = await A.page.textContent('#friend .code');
  console.log('code of', code.length, 'letters:', (await A.page.innerText('#friend')).split('\n').find(l => /^It /.test(l)));
  await B.page.fill('#friend [data-k=code]', code.toLowerCase());
  await B.page.click('#friend [data-k=join]');
  await Promise.all([A, B].map(p => p.page.waitForSelector('#friend .with')));
  console.log('met');
  await A.page.click('#friend [data-k=fight]');
  await Promise.all([A, B].map(p => until(p.page, () => document.body.dataset.mode === 'fly' && atl.run.shared && atl.run.b.t > 1.5)));
  const s = await Promise.all([A, B].map(p => p.page.evaluate(() => ({ t: atl.run.b.t, me: atl.run.me.pos, friend: atl.run.friend.pos, name: atl.run.name }))));
  console.log('flying', s.map(x => x.t.toFixed(1) + ' s').join(' and '));
  assert.deepEqual(s.map(x => x.name), ['Bert', 'Anna']);
  assert.ok(Math.hypot(...s[0].friend.map((k, i) => k - s[1].me[i])) < 120);
  if (process.platform !== 'win32' || process.argv[2]) for (const [n, p] of [['host', A], ['guest', B]]) await p.page.screenshot({ path: path.join(out, `together-${n}.png`) });
  // one quits the whole game: the other is told, and his code still stands
  await B.app.close();
  await until(A.page, () => !!atl.run.over || atl.friend.state === 'open');
  assert.equal(await A.page.evaluate(() => atl.friend.state), 'open');
  console.log('the one who is left is told');
  assert.deepEqual(wrong, []);
  const t = Date.now();
  await A.app.close();
  console.log('quits in', Date.now() - t, 'ms');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
