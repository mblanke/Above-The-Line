// The films as a player meets them: the first campaign, a new part of it, the end, the setting, the menu. node test/film-flow.cjs [outdir]    ONLY=first,part,end,off,menu
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2], only = (process.env.ONLY || 'first,part,end,off,menu').split(',');
const three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const kind = { js: 'text/javascript', json: 'application/json', css: 'text/css', html: 'text/html' };
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': kind[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, channel: process.env.BROWSER || undefined, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [], p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), t0 = Date.now(); p.setDefaultTimeout(240000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 900))); p.on('pageerror', e => errs.push(e.stack));
  await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
  await p.addInitScript(() => localStorage.getItem('atl') || localStorage.setItem('atl', JSON.stringify({ side: 'jasta', detail: '4', keysFirst: 1, control: 'keys' })));
  await p.goto(`http://localhost:${srv.address().port}/?ground=4`); await p.waitForSelector('body.ready'); await p.waitForFunction(() => window.atl);
  const need = (ok, what) => { console.log(`${ok ? 'ok ' : 'NOT'} ${what} (${Math.round((Date.now() - t0) / 1000)} s)`); if (!ok) errs.push(what); };
  const state = () => p.evaluate(() => { const C = window.atl.cinema; return { mode: document.body.dataset.mode, film: C.film?.name ?? null, card: document.querySelector('.card:not([hidden])')?.id ?? null, read: window.atl.war?.read ?? null, day: window.atl.war?.day ?? null }; });
  const tap = async q => { await p.locator(q).click({ force: true, noWaitAfter: true }); await p.waitForTimeout(300); }, film = name => p.waitForFunction(n => window.atl.cinema.film?.name === n, name, { polling: 200 });
  // skipped at once, while it is still being loaded: it has to close by itself when it can
  const skip = async () => { await p.keyboard.press('Escape'); await p.waitForFunction(() => !window.atl.cinema.on, null, { polling: 200 }); await p.waitForTimeout(500); };
  // seen to the end: the last second of it, at least
  const see = async () => { await p.waitForFunction(() => window.atl.cinema.state === 'play', null, { polling: 100 }); if (out) await p.screenshot({ path: `${out}/${Date.now()}.png` }); await p.evaluate(() => { const C = window.atl.cinema; C.begin(C.set.shots.length - 1); C.s = C.now.len - 0.2; }); await p.waitForFunction(() => !window.atl.cinema.on, null, { polling: 200 }); await p.waitForTimeout(500); };
  await p.evaluate(() => (window.atl.films = true)); let s; console.log('the menu is there', Math.round((Date.now() - t0) / 1000), 's');
  if (only.includes('first')) {
    await tap('#camp'); await tap('#enlistgo'); await film('opening'); need((await state()).mode === 'cinema', 'the first campaign opens with the film'); await skip(); s = await state(); need(s.card === 'brief' && s.mode !== 'cinema', 'skipped: straight to the orders ' + JSON.stringify(s));
    await tap('#brief .home'); await tap('#camp'); await tap('#enlistgo'); s = await state(); need(!s.film && s.card === 'brief', 'and never by itself again'); await tap('#brief .home');
  } else await p.evaluate(() => { window.atl.films = false; localStorage.setItem('atl-opening', '1'); (document.querySelector('#camp').click(), document.querySelector('#enlistgo').click()); document.querySelector('#brief .home').click(); window.atl.films = true; });
  if (only.includes('part')) {
    const day = k => p.evaluate(async k => { const { JASTA: C } = await import('./jasta.js'), w = window.atl.war; w.day = C.missions.findIndex(m => m.id === C.parts[k].start); }, k);
    await day(1); await tap('#camp'); await tap('#enlistgo'); await film('jasta/1'); await see(); s = await state(); need(s.card === 'brief' && s.read === 1, 'a new part, seen to its end: the orders ' + JSON.stringify(s)); await tap('#brief .home');
    await day(2); await tap('#camp'); await tap('#enlistgo'); await film('jasta/2'); await skip(); s = await state(); need(s.card === 'chapter', 'skipped: its words are on the page ' + JSON.stringify(s)); await tap('#chgo'); s = await state(); need(s.card === 'brief' && s.read === 2 && !s.film, 'and then the orders'); await tap('#brief .home');
  }
  if (only.includes('end')) { await p.evaluate(() => { const w = window.atl.war; w.day = 25; w.read = 3; }); await tap('#camp'); await tap('#enlistgo'); await film('jasta/end'); await skip(); s = await state(); need(s.card === 'ending', 'the end, and then the list of all who flew ' + JSON.stringify(s)); await tap('#ehome'); await tap('#camp'); await tap('#enlistgo'); s = await state(); need(!s.film && s.card === 'ending', 'once only'); await tap('#ehome'); }
  if (only.includes('off')) { await p.evaluate(() => { const w = window.atl.war; w.day = 0; w.read = 0; document.querySelector('#films input[value=no]').click(); }); await p.evaluate(async () => { const { JASTA: C } = await import('./jasta.js'); window.atl.war.day = C.missions.findIndex(m => m.id === C.parts[1].start); }); await tap('#camp'); await tap('#enlistgo'); s = await state(); need(!s.film && s.card === 'chapter', 'left out: the page as it was ' + JSON.stringify(s)); await tap('#chapter .home'); }
  if (only.includes('menu')) { await tap('#opening'); await film('opening'); await p.waitForFunction(() => window.atl.cinema.state === 'play', null, { polling: 100 }); await tap('#cskip'); s = await state(); need(!s.film && s.mode === 'menu', 'from the menu and back ' + JSON.stringify(s)); await p.waitForTimeout(1500); if (out) await p.screenshot({ path: `${out}/menu.png` }); }
  await b.close(); srv.close(); console.log(errs.length ? errs.join('\n') : 'no errors'); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
