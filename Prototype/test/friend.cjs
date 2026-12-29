// Two copies of the game meet through the app's real line, on this computer, and fly together and against each other. node test/friend.cjs [outdir]
// Drawn in software this shows that it works and how it looks, not how fast it is
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { friend } = require('../../App/shell/friend.cjs'), { Wire } = require('../../App/shell/wire.cjs');
const root = path.join(__dirname, '../game'), out = process.argv[2], three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  if (out) fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || (f.endsWith('.html') ? 'text/html' : 'application/octet-stream'), 'cache-control': 'max-age=600' }); r.end(fs.readFileSync(f)); }).listen(0);
  const args = process.env.GPU ? ['--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], errs = [], ends = {};
  let bad = 0;
  const say = (n, ok, x = '') => { if (!ok) bad++; console.log(ok ? 'OK' : 'FAIL', n, x); };
  const both = await Promise.all([0, 1].map(() => chromium.launch({ channel: process.env.BROWSER || undefined, executablePath: process.env.CHROME || undefined, args }))); // each its own, or one holds up the other
  // A page as the Windows app gives it, but with the line of this process
  async function player(b, name, opt) {
    const [width, height] = (process.env.SIZE || '960x600').split('x').map(Number), p = await (await b.newContext({ viewport: { width, height } })).newPage();
    p.setDefaultTimeout(120000);
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); });
    const line = friend((what, data) => p.evaluate(([w, d]) => window.atlTold?.(w, Array.isArray(d) ? Uint8Array.from(d) : d), [what, data instanceof Uint8Array ? [...data] : data]).catch(() => {}), t => new Wire(t, { port: 0, find: async () => null }));
    await p.exposeFunction('lineHost', o => line.host(o)); await p.exposeFunction('lineJoin', c => line.join(c)); await p.exposeFunction('lineStop', () => line.stop()); await p.exposeFunction('lineSend', d => line.send(Uint8Array.from(d)));
    await p.addInitScript(o => { if (!localStorage.atl) localStorage.atl = JSON.stringify(o); const next = window.requestAnimationFrame.bind(window), later = f => next(t => (window.blind ? setTimeout(later, 50, f) : f(t))); window.requestAnimationFrame = later; window.atlFriend = { host: o => lineHost(o), join: c => lineJoin(c), stop: () => lineStop(), send: d => void lineSend([...d]), on: f => (window.atlTold = f) }; }, { seenKeys: 1, films: 'no', ...opt });
    await p.goto(`http://localhost:${srv.address().port}/?still`);
    await p.waitForSelector('body.ready');
    ends[name] = line;
    return p;
  }
  const snap = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` }), text = p => p.evaluate(() => document.getElementById('friend').innerText), press = (p, k) => p.evaluate(k => document.querySelector(`#friend [data-k="${k}"]`).click(), k);
  const [A, B] = await Promise.all([player(both[0], 'Anna', { friend: { name: 'Anna', mine: 'camel' } }), player(both[1], 'Bert', { friend: { name: 'Bert', mine: 'dr1' } })]);
  await snap(A, 'cover');
  for (const p of [A, B]) await p.evaluate(() => document.querySelector('#contents [data-sheet=friend]').click());
  await snap(A, 'closed');
  await B.evaluate(() => { document.querySelector('[data-k=code]').value = 'hello'; document.querySelector('[data-k=join]').click(); });
  await B.waitForSelector('#friend .bad:not([hidden])'); say('a bad code is explained', /not a whole code/.test(await text(B)));
  await press(A, 'open'); await A.waitForSelector('#friend .code'); await snap(A, 'open');
  const code = await A.evaluate(() => document.querySelector('#friend .code').textContent);
  await B.evaluate(c => { document.querySelector('[data-k=code]').value = c; document.querySelector('[data-k=join]').click(); }, code);
  await Promise.all([A, B].map(p => p.waitForSelector('#friend .with')));
  say('they meet by the code', /You and Bert/.test(await text(A)) && /You and Anna/.test(await text(B)));
  await press(A, 'foes-2'); await B.waitForFunction(() => /against 2 /.test(document.querySelector('#friend .plan').textContent)); await snap(A, 'met-host'); await snap(B, 'met-guest');
  const fight = async () => {
    await A.evaluate(() => document.querySelector('#end:not([hidden])') ? document.getElementById('again').click() : document.querySelector('#friend [data-k=fight]').click());
    await Promise.all([A, B].map(p => p.waitForFunction(() => document.body.dataset.mode === 'fly' && window.atl.run.shared && window.atl.run.b.t > 2, null, { timeout: +process.env.WAIT || 180000 }))).catch(async e => { for (const p of [A, B]) console.log(await p.evaluate(() => JSON.stringify({ mode: document.body.dataset.mode, end: document.getElementById('endt').textContent, curtain: document.getElementById('curtain').className, shared: !!atl.run.shared, t: atl.run.b.t, here: atl.run.here, there: atl.run.there, begins: atl.run.begins, time: atl.run.time?.(), state: atl.friend.state, over: atl.run.over }))); console.log(errs); throw e; });
  };
  // Software draws a picture or two a second, and the game goes on by a twentieth of a second in each. So the quiet parts are flown without pictures, in short pieces, so that the two hear each other
  const blind = v => Promise.all([A, B].map(p => p.evaluate(v => { window.blind = v; }, v)));
  const until = async (page, f, secs = 60) => { await blind(true); for (let t = 0; t < secs; t += 0.5) { if (await page.evaluate(f)) return blind(false); await Promise.all([A, B].map(p => p.evaluate(() => { document.body.dataset.mode === 'fly' && atl.skip(0.5); }))); } throw new Error('never happened: ' + f); };
  const over = async () => { for (const p of [A, B]) await until(p, () => !!atl.run.done || document.body.dataset.mode !== 'fly'); };
  const where = () => Promise.all([A, B].map(p => p.evaluate(() => { const r = atl.run; return { t: r.b.t, clock: r.clock, me: r.me.pos, friend: r.friend.pos, name: r.name, hud: document.getElementById('marks').innerText, order: r.order, n: r.b.planes.length }; })));
  await fight();
  let [a, c] = await where(); say('both fly', a.n === 4 && c.n === 4, `${a.t.toFixed(1)} s and ${c.t.toFixed(1)} s`);
  const off = Math.hypot(...a.friend.map((k, i) => k - c.me[i])); say('and see each other in about the same place', off < 60, `${off.toFixed(1)} m, read a moment apart`); say('with the name on it', /Bert/.test(a.hud) && /Anna/.test(c.hud), JSON.stringify([a.hud, c.hud]));
  for (const p of [A, B]) await p.evaluate(() => { atl.view = 1; }); await A.waitForTimeout(2500); await snap(A, 'fly-host'); await snap(B, 'fly-guest');
  await A.keyboard.press('KeyP'); await B.waitForFunction(() => /Anna has stopped/.test(atl.run.order)); await B.waitForTimeout(500); await snap(B, 'held'); say('a pause holds the other', true);
  await A.keyboard.press('KeyP'); await B.waitForFunction(() => !atl.run.order); say('and lets him go on', true);
  // the host falls: he watches his friend, and it goes on
  await A.evaluate(() => { const m = atl.run.me; m.hp.pilot = 0; m.kill('Pilot shot'); m.pos[2] = -Math.min(-m.pos[2], 260); m.v = [40, 0, 40]; });
  await until(A, () => atl.run.watched === atl.run.friend); await A.waitForFunction(() => atl.me === atl.run.friend); await A.waitForTimeout(2500); await snap(A, 'watching'); say('the one who is down watches the other', /You are down/.test((await where())[0].order));
  await A.evaluate(() => atl.run.enemies.forEach(e => e.puppet || e.kill('Pilot shot'))); await over(); await Promise.all([A, B].map(p => p.waitForSelector('#end:not([hidden])'))); await snap(A, 'end-host'); await snap(B, 'end-guest');
  say('both are told that it is won', (await Promise.all([A, B].map(p => p.evaluate(() => document.getElementById('endt').textContent)))).every(t => t === 'The sky is yours'));
  // against each other, from the page again
  await A.evaluate(() => document.getElementById('change').click()); await A.waitForSelector('#friend [data-k=mode-against]'); await press(A, 'mode-against'); await snap(A, 'against');
  await fight(); [a, c] = await where(); say('against each other', a.n === 2 && c.n === 2, a.order + c.order);
  await A.waitForTimeout(3000); await snap(A, 'against-host');
  await B.evaluate(() => { const m = atl.run.me; m.hp.pilot = 0; m.kill('Pilot shot'); m.downedBy = atl.run.friend; m.pos[2] = -200; }); await over(); await Promise.all([A, B].map(p => p.waitForSelector('#end:not([hidden])')));
  const heads = await Promise.all([A, B].map(p => p.evaluate(() => document.getElementById('endt').textContent + ' / ' + document.getElementById('again').textContent))); say('one won and the other lost', heads[0] === 'You won / Fly again' && heads[1] === 'Anna won / Back to your friend', heads.join(', ')); await snap(B, 'lost-guest');
  // once more with the button, and then one goes home in the middle
  await fight(); say('and again at once', true); await B.evaluate(() => document.querySelector('#pause .home').click()); await until(A, () => !!atl.run.done); await A.waitForSelector('#end:not([hidden])'); say('leaving ends it for the other', /Broken off/.test(await A.evaluate(() => document.getElementById('endt').textContent)));
  await A.evaluate(() => document.getElementById('change').click()); say('the score is kept', /you 1, Bert 0/.test(await text(A))); await snap(A, 'score');
  await ends.Bert.stop(); await A.waitForSelector('#friend .code'); say('the friend goes, and the code still stands', /Bert has gone. The same code/.test(await text(A)));
  say('no errors', !errs.length, errs.slice(0, 5).join('\n'));
  await Promise.all(both.map(b => b.close())); srv.close(); await Promise.all(Object.values(ends).map(l => l.stop())); process.exit(bad);
})().catch(e => { console.error(e); process.exit(1); });
