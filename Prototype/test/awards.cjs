// Pictures of the medal and promotion scenes, from the running game. node test/awards.cjs <outdir> [jasta|sixty] [award ids] [seconds into the scene]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p)), [W, H] = (process.env.SIZE || '1280x720').split('x').map(Number);
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ channel: process.env.BROWSER || undefined, args: (process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']) });
  const errs = [], p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(240000); p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 1500))); p.on('pageerror', e => errs.push(e.stack));
  await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
  await p.addInitScript(([side, d]) => localStorage.setItem('atl', JSON.stringify({ side, detail: d, keysFirst: 1, control: 'keys' })), [process.argv[3] || 'jasta', process.env.DETAIL || '2']);
  await p.goto(`http://localhost:${srv.address().port}/?ground=${process.env.DETAIL || 2}`); await p.waitForSelector('body.ready');
  const ids = await p.evaluate(() => [...window.atl.camp().steps, ...window.atl.camp().medals].map(q => q.id)), want = (process.argv[4] || ids.join()).split(','), times = (process.argv[5] || '3,7.6,12,21').split(',').map(Number);
  for (const id of want) { if (!ids.includes(id)) { console.log('No', id, 'here. There are:', ids.join()); continue; }
    await p.evaluate(i => { const C = window.atl.camp(); window.atl.honour([...C.steps, ...C.medals], () => {}, { trial: true, i }); }, ids.indexOf(id)); await p.waitForFunction(() => window.atl.shown, null, { polling: 200 }); await p.evaluate(async () => { const A = window.atl; A.hold = true; for (let i = 0; i < 400 && A.shown.settled < 9; i++) { A.awardFrame(1 / 60); await new Promise(r => setTimeout(r, 5)); } if (A.shown.settled < 9) console.error('the ground never settled'); });
    for (const t of times) { await p.evaluate(t => { const A = window.atl, S = A.shown; S.settled = 9; S.t = t; for (let i = 0; i < 9; i++) A.awardFrame(1 / 60); for (const k of ['afade', 'atext', 'ashade']) document.getElementById(k).style.transition = 'none'; }, t); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${id}_${t}.png` }); }
    console.log(id, errs.splice(0).join('\n') || 'no errors');
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
