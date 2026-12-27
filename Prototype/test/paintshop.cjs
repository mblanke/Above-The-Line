// Works the paint shop like a player: opens it, paints, undoes, saves, flies in the paint, and photographs each step.
// node test/paintshop.cjs <outdir> [width height]   CHROME=/path/to/chromium if Playwright's own browser is not installed
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'),
  out = process.argv[2] || '.',
  width = +(process.argv[3] || 1500),
  height = +(process.argv[4] || 900),
  small = width < 700;
const three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p =>
  fs.existsSync(p),
);
const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http
    .createServer((q, r) => {
      const u = q.url.split('?')[0],
        f = path.join(root, u === '/' ? 'index.html' : u);
      if (!fs.existsSync(f)) {
        r.writeHead(404);
        return r.end();
      }
      r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/html' });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const gpu = ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])],
    soft = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const b = await chromium.launch({
    channel: process.env.BROWSER || undefined,
    executablePath: process.env.CHROME || undefined,
    args: process.env.GPU ? gpu : soft,
  });
  const errs = [],
    context = await b.newContext({ viewport: { width, height }, ...(small ? { hasTouch: true } : {}) }),
    p = await context.newPage();
  let bad = 0;
  p.setDefaultTimeout(120000);
  p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
  p.on('pageerror', e => errs.push(e.message));
  await context.route('**/cdn.jsdelivr.net/**', r => {
    const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js');
    r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) });
  });
  const say = (n, ok, x = '') => {
      if (!ok) bad++;
      console.log(ok ? 'OK' : 'FAIL', n, x);
    },
    S = (f, a) => p.evaluate(f, a),
    // Frames are made one at a time, so that a slow machine is tested as well as a fast one
    still = () => S(() => (window.requestAnimationFrame = () => 0)),
    look = (n = 1) =>
      S(n => {
        for (let i = 0; i < 14; i++) window.atl.shop.step(0.5);
        window.atl.sky.fresh = 1;
        for (let i = 0; i < n; i++) window.atl.shopFrame(0.02);
      }, n),
    shot = async n => {
      await look();
      await p.screenshot({ path: `${out}/${n}.png` });
    },
    click = async (...l) => {
      for (const q of l) await S(q => document.querySelector('#shop ' + q).click(), q);
    },
    kept = t => S(t => JSON.parse(JSON.stringify(window.atl.locker.opt.paint[t] || null)), t),
    // the name of the paint the aircraft on the grass is wearing
    worn = () => S(() => window.atl.shop.plane.livery);
  const url = `http://localhost:${srv.address().port}/?ground=4`;
  await p.goto(url);
  await p.waitForSelector('body.ready');
  await still();
  say('the cover has a way in', await S(() => !!document.querySelector('#paint')?.offsetParent));
  await S(() => document.querySelector('#paint').click());
  await p.waitForFunction(() => window.atl.shop);
  await p.selectOption('#shoptype', 'camel');
  await look(2);
  say('an unpainted aircraft stays as issued', !(await S(() => window.atl.locker.livery('camel'))));
  await click('[data-tab=body]', '[data-pot=yellow]', '[data-chip=checks]');
  await shot('1-checks');
  const first = await worn();
  say('paint reaches the aircraft', first?.startsWith('shop'), first);
  await click('[data-tab=badge]', '[data-badge=swallow]');
  await shot('2-badge');
  say('a badge makes a new coat', (await worn()) !== first);
  await click('[data-act=undo]');
  await look();
  say('undo takes the badge off again', (await worn()) === first && !(await kept('camel')).s.badge);
  await click('[data-tab=text]');
  await p.fill('#shop .words input', 'Åse');
  await shot('3-letters');
  say('letters are kept', (await kept('camel')).s.text.t === 'Åse');
  if (!small) {
    await click('[data-tab=struts]');
    await look();
    const at = await S(() => {
      const { group, cg } = window.atl.shop.plane.look3d;
      const v = group.localToWorld(group.position.clone().set(0, 0, 3.4 - cg)).project(window.atl.cam);
      return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
    });
    await p.mouse.click(...at);
    const tab = await S(() => window.atl.shop.tab);
    say('clicking the fuselage opens the fuselage', tab === 'body', tab);
  }
  await click('[data-act=luck]');
  await shot('4-surprise');
  const last = await worn();
  say('Surprise me paints something else', last !== first && last?.startsWith('shop'));
  await S(() => document.querySelector('[data-act=fly]').click());
  const up = await S(() => ({ mode: document.body.dataset.mode, type: window.atl.me.type, livery: window.atl.me.livery }));
  say('Fly it takes off in the paint', up.mode === 'fly' && up.type === 'camel' && up.livery === last, JSON.stringify(up));
  await p.goto(url);
  await p.waitForSelector('body.ready');
  await still();
  say('the paint is still there after a restart', (await S(() => window.atl.locker.ready.then(() => window.atl.locker.livery('camel')))) === last);
  say('no errors', !errs.length, errs.slice(0, 4));
  await b.close();
  srv.close();
  process.exit(bad);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
