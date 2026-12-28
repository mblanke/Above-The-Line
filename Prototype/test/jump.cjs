// Leaves an aircraft by parachute with the real key and photographs every part of it. node test/jump.cjs <outdir> [burn|two|mission]
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '../game'),
  out = process.argv[2] || '.',
  which = process.argv[3] || 'burn',
  SIZE = (process.env.SIZE || '1280x720').split('x').map(Number),
  three = path.join(__dirname, '../node_modules/three'),
  TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html' };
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
      r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const b = await chromium.launch({
      executablePath: process.env.CHROMIUM || undefined,
      args: process.env.GPU
        ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])]
        : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    }),
    p = await (await b.newContext({ viewport: { width: SIZE[0], height: SIZE[1] } })).newPage(),
    errs = [];
  p.setDefaultTimeout(200000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text()));
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/cdn.jsdelivr.net/**', r => {
    const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js');
    r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) });
  });
  const mine = which === 'two' ? 'bristol' : 'nieuport';
  await p.addInitScript(
    m => localStorage.setItem('atl', JSON.stringify({ mine: m, size: '1', control: 'keys', keysFirst: 1, detail: '4' })),
    mine,
  );
  await p.goto(`http://localhost:${srv.address().port}/?ground=4`);
  await p.waitForSelector('body.ready', { state: 'attached', timeout: 60000 }).catch(async e => {
    await p.screenshot({ path: out + '/stuck.png' });
    console.log('not ready:', errs.join(' / '), await p.evaluate(() => document.body.className));
    process.exit(1);
  });
  if (which === 'mission') {
    // a campaign mission, to see that the report and the career hear of it
    await p.evaluate(() => {
      const a = window.atl;
      a.war = {
        v: 1,
        name: 'Test Pilot',
        rank: 0,
        day: 1,
        victories: 2,
        claims: 2,
        flights: 3,
        medals: [],
        lost: {},
        past: [],
        log: [],
        rep: 5,
      };
      a.brief();
    });
    for (const id of ['fly', 'ofly']) await p.evaluate(id => window.atl.run.def || document.getElementById(id).click(), id);
    await p.waitForFunction(() => window.atl.run.def && window.atl.run.b.t > 0);
  } else await p.evaluate(() => document.getElementById('duel').click());
  await p.waitForFunction(() => window.atl.run.b.t > 0.1);
  await p.evaluate(() => window.atl.canopies.ready());
  await p.evaluate(burn => {
    const a = window.atl;
    a.me.pos[2] -= 500;
    for (const q of a.run.b.planes) if (q !== a.me) q.pos[0] += 9000;
    if (burn) a.me.fire = 1;
  }, which === 'burn');
  const shot = async n => {
    // the camera eases into its place frame by frame, and frames are slow here
    await p.evaluate(() => {
      const a = window.atl,
        m = a.me.man;
      if (m) for (let i = 0; i < 60; i++) a.canopies.camera(1 / 20, a.run.b, a.me, [0, 0], 0);
    });
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${n}.png` });
    console.log(
      n,
      JSON.stringify(
        await p.evaluate(() => {
          const a = window.atl,
            m = a.me.man;
          return {
            t: +a.run.b.t.toFixed(1),
            man: m && { fate: m.fate, land: +m.jump.land.toFixed(1), sink: +m.jump.sink.toFixed(1), cause: m.cause },
            say: document.getElementById('say').textContent,
            alt: document.getElementById('alt').textContent,
            order: document.getElementById('order').textContent,
            box: !document.getElementById('bail').hidden,
          };
        }),
      ),
    );
  };
  const play = s => p.evaluate(s => window.atl.play(s, 1 / 30), s);
  await play(0.5);
  await shot('1-prompt');
  // a short press must do nothing
  await p.keyboard.down('Backspace');
  await play(0.2);
  await p.keyboard.up('Backspace');
  await play(0.1);
  if (await p.evaluate(() => !!window.atl.me.man)) errs.push('a tap was enough to jump');
  await p.keyboard.down('Backspace');
  await play(0.45);
  await shot('2-holding');
  await play(1.2);
  await p.keyboard.up('Backspace');
  if (!(await p.evaluate(() => !!window.atl.me.man))) errs.push('holding the key did not make him jump');
  await shot('3-out');
  await play(1);
  await shot('4-opening');
  await play(3);
  await shot('5-under-it');
  await play(6);
  await shot('6-watching');
  await p.evaluate(() => window.atl.canopies.look());
  await play(1);
  await shot('7-own-eyes');
  await p.evaluate(() => window.atl.canopies.look());
  await p.evaluate(() => {
    const m = window.atl.me.man,
      b = window.atl.run.b;
    m.ahead += Math.max(0, m.jump.land - 8 - (b.t - m.from + m.ahead));
  });
  await play(2);
  await shot('8-low');
  await play(7);
  await shot('9-down');
  await play(2);
  await shot('10-canopy-falls');
  await play(12);
  if (which !== 'mission') await shot('11-end');
  console.log(
    'end:',
    await p.evaluate(() =>
      [document.getElementById('endt').textContent, document.getElementById('endc').textContent, window.atl.mode].join(' | '),
    ),
  );
  if (which === 'mission') {
    await p.evaluate(() => (window.atl.hold = false));
    await p.waitForFunction(() => document.getElementById('dt').textContent, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/12-report.png` });
    const r = await p.evaluate(() => ({
      head: document.getElementById('dt').textContent,
      mode: document.body.dataset.mode,
      day: window.atl.war.day,
      flights: window.atl.war.flights,
      last: window.atl.war.log.at(-1),
    }));
    console.log('report:', JSON.stringify(r));
    if (!/parachute/i.test(r.head)) errs.push('the report does not speak of the parachute');
    console.log(errs.length ? 'FAIL ' + errs.join(' / ') : 'OK, no errors');
    await b.close();
    process.exit(errs.length ? 1 : 0);
  }
  if (!/parachute/i.test(await p.textContent('#endt'))) errs.push('the last page does not speak of the parachute');
  // and once more as a film: he must be there at the right moment, and the aircraft empty
  await p.evaluate(() => {
    const a = window.atl;
    a.watch('end');
    const e = a.tape.events.find(q => q.kind === 'jump');
    a.seek(e.t + 6);
    a.run.playing = false;
    a.camera9(4);
  });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/12-film.png` });
  const film = await p.evaluate(() => ({ man: window.atl.me.man, shown: window.atl.canopies.pool.filter(c => c.group.visible).length }));
  console.log('film:', JSON.stringify(film));
  if (!film.man || film.shown !== (which === 'two' ? 2 : 1)) errs.push('the film does not show the jump');
  console.log(errs.length ? 'FAIL ' + errs.slice(0, 5).join(' / ') : 'OK, no errors');
  await b.close();
  srv.close();
  process.exit(errs.length ? 1 : 0);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
