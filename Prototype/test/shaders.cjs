// Does the graphics card have to build anything in the middle of a fight? Each program built late stops the picture for a moment. node test/shaders.cjs   PAIR=fokker_e4,fb5 does it with two other aircraft
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ channel: process.env.BROWSER || undefined, executablePath: process.env.CHROME || undefined, args: (process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']) }); let bad = 0;
  const errs = [], p = await (await b.newContext({ viewport: { width: 800, height: 450 } })).newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 600)));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/?ground=4`); await p.waitForSelector('body.ready'); await p.evaluate(pair => pair ? window.atl.built({ mine: pair[0], ours: [], theirs: [{ type: pair[1], n: 1, skill: '.6' }], height: '1800' }) : document.querySelector('#duel').click(), process.env.PAIR?.split(',')); await p.waitForFunction(() => window.atl.run.b.t > .1);
  const late = await p.evaluate(() => {
    const { atl } = window, seen = new Set(), out = {}, note = w => { for (const q of atl.sky.renderer.info.programs) if (!seen.has(q)) { seen.add(q); (out[w] ??= []).push(q.name + ' ' + q.cacheKey.replace(/\s+/g, ' ').slice(-170)); } }, show = () => { atl.sky.render(); }; atl.hold = true; show(); note('start'); out.start = out.start.length;
    const step = (n, w) => { for (let i = 0; i < n; i++) { for (const e of [atl.me, atl.foe]) if (!e.crashed) e.pos = e.pos.map((k, j) => k + e.v[j] / 30); atl.play(1 / 30); show(); note(w); } };
    for (const a of [atl.me, atl.foe]) {
      const k = a.type; atl.wounds.apply(a, { kind: 'hit', a, zone: 'wing', path: [[-2.4, 1.4, -2.4], [2.4, 2.6, .6]] }, a.v); atl.wounds.apply(a, { kind: 'hit', a, body: true, zone: 'tank', path: [[-2, -.6, -1.5], [2, .6, 1.5]] }, a.v); atl.wounds.apply(a, { kind: 'torn', a, from: [1, 5, 4] }, a.v); step(2, k + ' hit');
      a.fire = .1; step(3, k + ' fire'); a.broken = 1; for (const how of ['fold', 'lower']) { atl.wounds.apply(a, { kind: 'snap', how }, a.v); step(3, k + ' ' + how); }
      a.crashed = true; a.burns = true; a.was = [30, 0, 30]; a.fell = 0; atl.wounds.apply(a, { kind: 'crash', was: [0, 30, 30] }, a.v); step(4, k + ' crash');
    }
    return out; });
  console.log(Object.keys(late).length > 1 || errs.length ? 'FAIL' : 'OK', JSON.stringify(late, null, 1), errs); await b.close(); srv.close(); process.exit(+(Object.keys(late).length > 1 || errs.length > 0));
})().catch(e => { console.error(e); process.exit(1); });
