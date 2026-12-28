// The challenges in a browser: the page, each one in the air, starting over, the medal and the kept scores. Checks and photographs them. node test/arcade.cjs <outdir> [waves,balloons,race,gunnery]
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '../game'),
  out = process.argv[2] || '.',
  which = (process.argv[3] || 'waves,balloons,race,gunnery').split(','),
  three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p =>
    fs.existsSync(p),
  ),
  [W, H] = (process.env.SIZE || '1280x720').split('x').map(Number);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const kinds = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' },
    srv = http
      .createServer((q, r) => {
        const u = q.url.split('?')[0],
          f = path.join(root, u === '/' ? 'index.html' : u);
        if (!fs.existsSync(f)) {
          r.writeHead(404);
          return r.end();
        }
        r.writeHead(200, { 'content-type': kinds[path.extname(f)] || 'text/html' });
        r.end(fs.readFileSync(f));
      })
      .listen(0);
  const b = await chromium.launch({
    channel: process.env.BROWSER || undefined,
    executablePath: process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined),
    args: process.env.GPU
      ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])]
      : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [],
    p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +process.env.SCALE || 1 })).newPage();
  p.setDefaultTimeout(400000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 1500)));
  p.on('pageerror', e => (console.log('ERROR', e.stack), errs.push(e.stack)));
  await p.route('**/cdn.jsdelivr.net/**', r => {
    const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js');
    r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) });
  });
  await p.route('**/fonts.g*/**', r => r.abort());
  const D = process.env.DETAIL || '4';
  await p.addInitScript(
    d =>
      localStorage.getItem('atl') ||
      localStorage.setItem('atl', JSON.stringify({ side: 'sixty', detail: d, keysFirst: 1, seenKeys: 1, control: 'keys' })),
    D,
  );
  await p.goto(`http://localhost:${srv.address().port}/?ground=${D}`);
  await p.waitForSelector('body.ready');
  const S = (f, a) => p.evaluate(f, a),
    tap = s => S(s => document.querySelector(s).click(), s),
    shot = async n => {
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/${n}.png` });
    },
    need = (ok, what, x = '') => {
      console.log(ok ? 'OK' : 'WRONG', what, x);
      if (!ok) process.exitCode = 1;
    };
  await S(() => document.fonts.ready.then(() => 0));
  await tap('#contents [data-sheet=challenges]');
  need((await S(() => document.querySelectorAll('.dare').length)) === 4, 'four challenges on the page');
  await shot('page');
  for (const id of which) {
    await tap(`[data-challenge=${id}]`);
    need(
      (await S(() => window.atl.run.arcade)) === id && (await S(() => !document.querySelector('#board9').hidden)),
      `${id} starts, with its board`,
    );
    await S(id => {
      window.atl.view = 1;
      if (id === 'waves') window.atl.play(4); // until the first of them is there
    }, id);
    await p.waitForTimeout(1500);
    await shot(`${id}-1`);
    const programs = () => S(() => window.atl.sky.renderer.info.programs.length),
      had = await programs();
    await S(id => {
      const { run, me } = window.atl;
      const face = (at, psi, kmh = 170) => {
        me.pos = at;
        me.q = [Math.cos(psi / 2), 0, 0, Math.sin(psi / 2)];
        me.v = [Math.cos(psi) * (kmh / 3.6), Math.sin(psi) * (kmh / 3.6), 0];
        me.w = [0, 0, 0];
        me.attitude();
      };
      if (id === 'race') {
        const g = run.gates[1];
        face([g.n - Math.cos(g.psi) * 130, g.e - Math.sin(g.psi) * 130, -(g.base + 24)], g.psi);
      } else if (run.target) {
        const t = run.target,
          d = Math.atan2(t[1] - me.pos[1], t[0] - me.pos[0]),
          R = id === 'gunnery' ? 110 : 230;
        face([t[0] - Math.cos(d) * R, t[1] - Math.sin(d) * R, t[2] - 3], d);
      } else if (run.men) {
        const a = run.men[0];
        face([a.pos[0] - a.v[0] * 1.6, a.pos[1] - a.v[1] * 1.6, a.pos[2] - 6], a.psi);
      }
    }, id);
    await p.waitForTimeout(700);
    await shot(`${id}-2`);
    need((await programs()) === had, 'no graphics program is built in mid-flight', `${had}, ${await programs()}`);
    if (id === which[0]) {
      const t = await S(() => window.atl.run.b.t);
      await p.keyboard.press('Backspace');
      await p.waitForTimeout(200);
      need((await S(() => window.atl.run.b.t)) < t, 'Backspace starts it over at once');
    }
    await S(() => window.atl.play(3)); // something to watch again
    // a finished run, scored as a good one
    await S(id => {
      const { run } = window.atl;
      run.end({ waves: 1530, balloons: 199.4, race: 112.3, gunnery: 620 }[id], 'All done', 'That was well flown.');
      if (id === 'race') run.splits = run.gates.map((_, i) => i * 8);
      run.done = true;
    }, id);
    await p.waitForFunction(() => !document.querySelector('#end').hidden, null, { polling: 200 });
    need(
      await S(() => !!document.querySelector('#endplates .amedal:not(.m3)')),
      `${id} ends with a medal`,
      await S(() => document.querySelector('.result').innerText.replace(/\s+/g, ' ')),
    );
    need(
      await S(() => {
        const e = document.querySelector('#end');
        return e.scrollHeight <= e.clientHeight + 2;
      }),
      'its page fits',
    );
    await shot(`${id}-end`);
    if (id === 'race' || id === 'gunnery') {
      await tap('#rewatch2');
      await p.waitForFunction(() => document.body.dataset.mode === 'film' && window.atl.run.b.t > 0.2, null, { polling: 200 });
      await shot(`${id}-again`);
      need(
        await S(() => document.body.dataset.mode === 'film' && document.querySelector('#board9').hidden),
        'it can be watched again, without the board',
      );
      await tap('#filmclose');
    }
    await tap('#change');
  }
  await shot('page-after');
  await p.reload();
  await p.waitForSelector('body.ready');
  const say = await S(() => document.querySelector('#say-challenges').textContent);
  need(say === `Medals: ${which.length} of 4.`, 'the scores outlive a reload', say);
  need(!errs.length, 'no errors', errs.slice(0, 3));
  await b.close();
  srv.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
