// Flies a mission with a stand-in pilot, watches it again and photographs every camera. The page's clock is stepped by hand, so it is quick without a graphics card.
// node test/replay.cjs <outdir>    DAY=6 W=1280 H=760 GROUND=4
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 760) } })).newPage(), errs = [], bad = [];
  p.setDefaultTimeout(240000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); });
  // The clock moves only when step() is called
  await p.addInitScript(() => { const real = window.requestAnimationFrame.bind(window); let q = [], T = 0; window.held = true; const run = () => { const l = q; q = []; for (const f of l) f(T); }; window.requestAnimationFrame = f => { q.push(f); return q.length; }; const loop = () => { if (!window.held) { T += 16.7; run(); } real(loop); }; real(loop); window.step = (n, ms = 1000 / 30) => { const sky = window.atl?.sky, draw = sky?.render; T ||= performance.now(); for (let i = 0; i < n; i++) { T += ms; if (sky) sky.render = i < n - 1 ? () => {} : draw; run(); } }; });  // only the last picture is drawn
  await p.goto(`http://localhost:${srv.address().port}/?ground=${process.env.GROUND || 4}`); await p.waitForSelector('body.ready');
  const check = (ok, what) => { console.log(ok ? 'ok  ' : 'BAD ', what); if (!ok) bad.push(what); }, shot = n => p.screenshot({ path: `${out}/${n}.jpg`, quality: 90 });
  const flown = await p.evaluate(async d => {
    const A = window.atl, { JASTA } = await import("./jasta.js"); A.opt.side = "jasta"; let n = 1; Math.random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    // until the stand-in shoots someone down, but not for ever
    for (let k = 1; k < 9; k++) {
      n = k * 7919; A.fly(JASTA.missions[d]); const r = A.run, brain = new A.Pilot(A.me, 0.98), off = q => Math.hypot(...q.pos.map((k, i) => k - A.me.pos[i])); let more = 14;
      A.skip(200, (me, dt) => { const foe = r.b.planes.filter(q => q.side !== me.side && !q.out).sort((x, y) => off(x) - off(y))[0]; if (foe) brain.think(foe, dt, 60); if (A.tape.moments.some(m => m.mine) && (more -= dt) < 0) r.done ||= { fate: 'home', claims: [], lost: [], fired: 0, hit: 0, time: 0 }; });
      if (A.tape.moments.some(m => m.mine) && !A.tape.moments.some(m => m.me)) break; // not a collision
    }
    A.watch('end'); return { length: A.tape.length, moments: A.tape.moments, scenes: A.reel.plan.scenes, cuts: A.reel.plan.cuts.length, mb: A.tape.frames.reduce((s, f) => s + f.d.byteLength, 0) / 1e6 };
  }, +(process.env.DAY || 6)); console.log(JSON.stringify(flown));
  const state = () => p.evaluate(() => { const A = window.atl, on = document.querySelector('#cams [aria-pressed=true]'); return { t: A.run.b.t, on: on?.textContent, cam: A.cam.position.toArray(), me: A.run.all.indexOf(A.me), playing: A.run.playing, finite: A.cam.position.toArray().every(Number.isFinite) }; });
  const m = flown.moments.find(m => m.mine) || flown.moments[0];
  await p.evaluate(() => window.step(2)); check(/Director/.test((await state()).on), 'opens with the director');
  // the director, through the first fall
  for (const [i, d] of [-7, -4, -1.4, 0.2, 3, 6].entries()) { await p.evaluate(t => { window.atl.seek(t); window.atl.run.playing = true; window.step(3, 20); document.getElementById('film').hidden = true; }, m.t + d); await shot('director' + i); check((await state()).finite, `director at ${d} s`); }
  await p.evaluate(() => { document.getElementById('film').hidden = false; });
  await p.evaluate(t => { window.atl.seek(t); window.atl.run.playing = true; window.step(100, 33); }, m.t - 6); check(await p.evaluate(() => document.body.classList.contains('watching')), 'the bar leaves a playing film alone'); await p.mouse.move(300, 200); await p.evaluate(() => window.step(1)); check(await p.evaluate(() => !document.body.classList.contains('watching')), 'and comes back when the mouse moves');
  // every camera on the same moment
  await p.evaluate(t => { window.atl.seek(t); window.atl.run.playing = false; }, m.t - 1.2);
  for (const k of [2, 3, 4, 5, 6, 7]) { await p.keyboard.press('Digit' + k); await p.evaluate(() => window.step(12)); await shot('camera' + k); const s = await state(); check(s.on.startsWith(k) && s.finite, 'camera ' + s.on); }
  const from = await state(); await p.keyboard.down('KeyW'); await p.evaluate(() => window.step(10)); await p.keyboard.up('KeyW'); const to = await state(), went = Math.hypot(...to.cam.map((v, i) => v - from.cam[i])); check(went > 9 && went < 17, `the free camera moved ${went.toFixed(1)} m in a third of a second`);
  await p.evaluate(() => window.step(5)); check(Math.hypot(...(await state()).cam.map((v, i) => v - to.cam[i])) < 0.01, 'and stopped');
  // one picture at a time
  const t0 = (await state()).t; await p.keyboard.press('Period'); const t1 = (await state()).t; await p.keyboard.press('Comma'); const t2 = (await state()).t; check(Math.abs(t1 - t0 - 1 / 30) < 1e-6 && Math.abs(t2 - t0) < 1e-6, 'one picture on and one back');
  // names and paths
  await p.keyboard.press('Digit6'); await p.keyboard.press('KeyL'); await p.evaluate(() => { window.atl.orbit.r = 90; window.atl.orbit.el = 0.5; window.step(4); }); await shot('paths'); await p.keyboard.press('KeyH'); await shot('paths-clear'); await p.keyboard.press('KeyH'); await p.keyboard.press('KeyL');
  // the highlights play every scene and stop
  await p.keyboard.press('KeyV'); const times = await p.evaluate(() => { const A = window.atl, seen = []; let n = 0, real = A.sky.render; A.sky.render = () => {}; while (A.run.playing && n++ < 12000) { window.step(1, 50); seen.push(A.run.b.t); } A.sky.render = real; return seen; });
  check(times.every(t => flown.scenes.some(s => t >= s.t - 0.3 && t <= s.end + 0.3)), 'highlights stay inside the scenes'); check(times.at(-1) >= flown.scenes.at(-1).end - 0.3, `and reach the last one, after ${(times.length / 20).toFixed(0)} s`);
  // how long the work of a jump and of a picture takes, without the drawing
  console.log(await p.evaluate(t => { const A = window.atl, ms = f => { const a = performance.now(); f(); return +(performance.now() - a).toFixed(1); }; return { jump: [t, t + 5, t + 1].map(k => ms(() => A.seek(k))) }; }, m.t));
  await p.keyboard.press('Escape'); check(await p.evaluate(() => document.body.dataset.mode === 'card' && document.getElementById('film').hidden), 'Done closes it');
  // and the next flight starts with a flight's camera
  await p.evaluate(async () => { window.atl.fly((await import("./jasta.js")).JASTA.missions[0]); window.step(2); }); check(await p.evaluate(() => document.body.dataset.mode === 'fly' && document.getElementById('film').hidden && Math.hypot(...window.atl.cam.position.toArray().map((v, i) => v - window.atl.me.look3d.group.position.toArray()[i])) < 5), 'the next flight is seen from the cockpit');
  // an airship at night, brought down after ten seconds: she is in the list, and every camera can look at her
  const ship = await p.evaluate(() => { const A = window.atl; A.raid('sl11'); const her = A.run.b.ships[0]; let t = 0; A.skip(24, (me, dt) => { if ((t += dt) > 10 && !her.burning) { her.burning = 0.01; her.by = A.me; } }); A.watch('end'); const m = A.tape.moments[0]; A.seek(m.t - 1); const ok = []; for (const v of [9, 0, 1, 4, 2, 3, 5]) { A.camera9(v); window.step(2); ok.push(A.cam.position.toArray().every(Number.isFinite)); } A.camera9(9); A.seek(m.t + 4); A.run.playing = true; document.getElementById('film').hidden = true; window.step(3); return { name: m.name, a: m.a, ok, cut: A.reel.cut, foe: !!A.foe?.airship, paths: (() => { A.reel.tags = true; const a = performance.now(); window.step(1); return performance.now() - a; })() }; }); await shot('airship'); check(ship.foe && ship.ok.every(Boolean), 'airship ' + JSON.stringify(ship));
  console.log('errors', errs.slice(0, 5)); await b.close(); srv.close(); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
