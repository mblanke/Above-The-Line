// A walk from the orders to the aircraft, with real clicks and keys: the briefing, the mess, a talk, the pause card, back to the orders, out again, up to the machine, in, and off on the mission.
// Prints what it finds and photographs each step. node test/onfoot.cjs <outdir> [sixty|jasta|lafayette] [day]    HOUR=23 WEATHER=rain look at another sky; CHROME, GPU, SIZE, SCALE and DETAIL as elsewhere
const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '../game'),
  out = process.argv[2] || '.',
  side = process.argv[3] || 'sixty',
  day = +process.argv[4] || 0,
  three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p =>
    fs.existsSync(p),
  ),
  [W, H] = (process.env.SIZE || '1280x720').split('x').map(Number),
  KIND = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http
    .createServer((q, r) => {
      const u = q.url.split('?')[0],
        f = path.join(root, u === '/' ? 'index.html' : u);
      if (!fs.existsSync(f)) return (r.writeHead(404), r.end());
      r.writeHead(200, { 'content-type': KIND[path.extname(f)] || 'text/html' });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const args = process.env.GPU
    ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])]
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  // nobody listens, and a sound card that fails (once seen on Kronos) is not what is tested here. SOUND=1 uses the real one
  if (!process.env.SOUND) args.push('--disable-audio-output');
  args.push('--enable-precise-memory-info');
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.BROWSER || undefined, args });
  let n = 0,
    memory = 'not measured';
  const errs = [],
    p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +process.env.SCALE || 1 })).newPage();
  p.setDefaultTimeout(+process.env.PATIENCE || 60000);
  p.on(
    'console',
    m =>
      m.type() === 'error' &&
      !/404|ERR_FAILED/.test(m.text()) &&
      (errs.push(m.text().slice(0, 1500)), console.log('page:', m.text().slice(0, 600))),
  );
  p.on('crash', () => {
    console.log(`WRONG the page crashed after picture ${n}, memory then:`, memory);
    process.exit(1);
  });
  p.on('pageerror', e => (errs.push(e.stack), console.log('page:', e.stack)));
  await p.route('**/cdn.jsdelivr.net/**', r => {
    const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js');
    r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) });
  });
  await p.route('**/fonts.g*/**', r => r.abort());
  await p.addInitScript(
    ([side, d]) =>
      localStorage.getItem('atl') || localStorage.setItem('atl', JSON.stringify({ side, detail: d, keysFirst: 1, control: 'keys' })),
    [side, process.env.DETAIL || '2'],
  );
  await p.goto(`http://localhost:${srv.address().port}/?ground=${process.env.DETAIL || 2}`);
  await p.waitForSelector('body.ready');

  const need = (ok, what) => {
      console.log(ok ? 'ok   ' : 'WRONG', what);
      if (!ok) process.exitCode = 1;
    },
    // without a graphics card a picture takes a second or more, so nothing is drawn but what is looked at
    shot = async name => {
      memory = await p.evaluate(() => {
        const m = performance.memory || {},
          i = atl.sky.renderer.info.memory;
        return `${Math.round(m.usedJSHeapSize / 1e6)} of ${Math.round(m.jsHeapSizeLimit / 1e6)} MB, ${i.geometries} shapes, ${i.textures} textures`;
      });
      console.log('     ', name, memory);
      await p.evaluate(() => (window.pictures = 3));
      await p.waitForFunction(() => window.pictures <= 0, null, { polling: 100, timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/${side}-${String(++n).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 92 });
    },
    tap = s => p.evaluate(s => document.querySelector(s).click(), s),
    mode = () => p.evaluate(() => document.body.dataset.mode),
    until = async m => {
      for (const t = Date.now(); (await mode()) !== m; await p.waitForTimeout(200))
        if (errs.length || Date.now() - t > 90000) throw Error(`never got to "${m}": ${errs[0] || 'too slow'}`);
    },
    lit = () => p.waitForFunction(() => !document.querySelector('#curtain').classList.contains('on'), null, { polling: 200 }),
    // time goes by without a picture for every step of it: drawn in software one picture takes a second
    pass = (secs, keys = []) =>
      p.evaluate(
        ([secs, keys]) => {
          const a = atl,
            f = a.foot,
            draw = a.sky.render;
          a.sky.render = () => {};
          for (const k of keys) f.keys[k] = true;
          for (let t = 0; t < secs && a.foot === f; t += 1 / 30) a.footFrame(1 / 30);
          for (const k of keys) delete f.keys[k];
          a.sky.render = draw;
          return [f.x, f.z];
        },
        [secs, keys],
      ),
    // stand before the man that s finds, and look at him
    before = (s, d = 1.3) =>
      p.evaluate(
        ([s, d]) => {
          const f = atl.foot,
            m = f.o.field.crew.men.find(m => new Function('m', 'f', 'return ' + s)(m, f));
          const x = m.e + Math.sin(m.face + 0.3) * d,
            z = -m.n - Math.cos(m.face + 0.3) * d;
          f.stand(x, z, Math.atan2(x - m.e, z + m.n), -0.04);
          return m.kit;
        },
        [s, d],
      );
  if (process.env.HOUR || process.env.WEATHER)
    await p.evaluate(
      ([h, w]) => {
        for (const m of atl.camp().missions) Object.assign(m, h ? { hour: +h || h } : {}, w ? { weather: w } : {});
      },
      [process.env.HOUR, process.env.WEATHER],
    );
  await p.evaluate(slow => {
    const s = atl.sky,
      draw = s.render;
    window.pictures = 0;
    s.render = (...q) => {
      if (window.pictures-- <= 0 && slow && !document.querySelector('#curtain').classList.contains('on')) return;
      return draw.apply(s, q);
    };
  }, !process.env.GPU);
  await p.evaluate(() => (document.querySelector('#who').value = 'Pilot'));
  await tap('#camp'); await p.evaluate(() => document.querySelector('#enlistgo').click());
  if (day) {
    await p.evaluate(d => {
      const w = atl.war;
      w.day = d;
      atl.war = w;
    }, day);
    await tap('.home');
    await tap('#camp'); await p.evaluate(() => document.querySelector('#enlistgo').click());
  }
  await shot('orders');
  need(
    await p.evaluate(() => !document.querySelector('#walk').hidden && document.querySelector('#fly').getBoundingClientRect().height > 20),
    'you can walk out, and you can still take off at once',
  );
  const t0 = Date.now();
  await p.click('#walk');
  await until('foot');
  await lit();
  console.log('seconds from the click to the walk', ((Date.now() - t0) / 1000).toFixed(1));
  await shot('mess');
  // programs the graphics card has to build after the page has gone: each one stops the picture for a moment
  const built = () =>
    p.evaluate(() => {
      const was = (window.known ||= new Set()),
        all = atl.sky.renderer.info.programs,
        late = all.filter(q => !was.has(q)).map(q => q.name || q.cacheKey.replace(/\s+/g, ' ').slice(-160));
      for (const q of all) was.add(q);
      return late;
    });
  await built();
  const a = await pass(0.1);
  await p.focus('#view');
  await p.keyboard.down('KeyW');
  need(await p.evaluate(() => Object.values(atl.foot.keys).some(Boolean)), 'the W key is felt');
  await p.keyboard.up('KeyW');
  const c = await pass(1.5, ['KeyW']);
  need(Math.hypot(c[0] - a[0], c[1] - a[1]) > 1, 'you walk');
  // against a wall for ten seconds: you stay in the room or leave by the door
  await p.evaluate(() => {
    const f = atl.foot;
    const q = f.mess.world(0, 0, -1);
    f.stand(q.x, q.z, f.o.field.mess.turn, 0);
  });
  await pass(6, ['KeyW']);
  need(await p.evaluate(() => atl.foot.mess.inside(atl.foot.x, atl.foot.z)), 'the walls of the mess are solid');
  await before('m.room && m.clip === "drink"');
  await pass(1);
  await p.keyboard.press('KeyE');
  await pass(1.5);
  need(await p.evaluate(() => document.querySelector('#fsay').classList.contains('on')), 'he answers: ' + (await p.textContent('#fsay')));
  await shot('talk');
  await before('m.room && m.clip === "read"', 1.7);
  await pass(1);
  await shot('reading');
  await p.keyboard.press('KeyP');
  need(await p.evaluate(() => !document.querySelector('#frest').hidden), 'P opens the pause card');
  await shot('pause');
  let late = await built();
  need(!late.length, 'nothing built late in the mess ' + late);
  await tap('#fback');
  need(await p.evaluate(() => !document.querySelector('#brief').hidden && !atl.foot), 'back to the orders');
  await shot('orders-again');
  await p.click('#walk');
  await until('foot');
  await lit();
  await built();
  await p.evaluate(() => atl.foot.place('plane'));
  await pass(1);
  await shot('your-aircraft');
  await before('f.o.field.mine.men[0] === m', 1.5);
  await pass(1);
  await p.keyboard.press('KeyE');
  await pass(1.5);
  await shot('your-mechanic');
  await p.keyboard.press('KeyP');
  await tap('#fgo');
  need(await p.evaluate(() => !!atl.foot.boarding), 'straight to the aircraft');
  await pass(2.2);
  await shot('climbing-in');
  await pass(3);
  need((await mode()) === 'fly' && (await p.evaluate(() => !atl.foot && atl.me.boot)), 'in the seat, and the men have the propeller');
  await p.waitForTimeout(1500);
  await shot('in-the-seat');
  late = await built();
  need(!late.length, 'nothing built late on the way to the seat ' + late);
  // nine seconds of the start, then the mission
  await p.evaluate(() => {
    for (let i = 0; i < 400 && atl.run.after; i++) atl.run.step(1 / 30);
  });
  await p.waitForFunction(() => atl.run?.b?.planes.length > 1, null, { polling: 300 });
  await p.waitForTimeout(4000);
  await shot('mission');
  const s = await p.evaluate(() => ({
    mode: document.body.dataset.mode,
    planes: atl.run.b.planes.length,
    close: atl.sky.close,
    roof: atl.sky.roof,
    foot: !!atl.foot,
    says: document.querySelector('#say')?.textContent,
  }));
  need(s.mode === 'fly' && s.planes > 1 && !s.foot, 'the mission begins');
  need(!s.close && s.roof === 1, 'the light of the walk is put away');
  need(!errs.length, 'no errors ' + errs.slice(0, 3).join('\n'));
  await b.close();
  srv.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
