// Pictures from the films, taken from the running game. node test/cinema.cjs <outdir> <film> [set.shot:second,second ...]
//   film: opening, or a scene of scenes.js as campaign/part (jasta/arrival, sixty/1, lafayette/end)
//   With no list: every shot a third and two thirds of the way in. SIZE=1280x720 GPU=1 DETAIL=2
// REEL=<fps>: the whole film as numbered pictures instead, for a video.  PLAY=1: plays it through by its own clock and reports the cuts, the stops and any error
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', name = process.argv[3] || 'opening', want = process.argv.slice(4), [W, H] = (process.env.SIZE || '1280x720').split('x').map(Number);
const three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p)), DETAIL = process.env.DETAIL || '2';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const kind = { js: 'text/javascript', json: 'application/json', css: 'text/css', html: 'text/html' };
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': kind[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, channel: process.env.BROWSER || undefined, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [], p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(400000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 1500))); p.on('pageerror', e => errs.push(e.stack));
  await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
  await p.addInitScript(d => localStorage.setItem('atl', JSON.stringify({ side: 'jasta', detail: d, keysFirst: 1, control: 'keys' })), DETAIL);
  await p.goto(`http://localhost:${srv.address().port}/?ground=${DETAIL}`); await p.waitForSelector('body.ready');
  // by its own clock: how long each black wait lasts, and the longest stop within each shot
  if (process.env.PLAY) {
    const said = await p.evaluate(async name => {
      const A = window.atl, C = A.cinema, film = await A.film(name), say = []; let over = false, t = performance.now(), from = t, key = '', worst = 0, n = 0, sum = 0; const seen = () => { if (key) say.push(`${key}: ${((t - from) / 1000).toFixed(1)} s${/play/.test(key) ? `, ${(sum / Math.max(1, n)).toFixed(1)} ms a picture, longest ${worst.toFixed(0)} ms` : ''}`); };
      C.play(film, () => (over = true));
      while (!over) { await new Promise(requestAnimationFrame); const now = performance.now(), k = C.on ? `set ${C.i + 1} ${C.state === 'play' ? `shot ${C.shot + 1} play` : 'behind black'}` : ''; if (k !== key) { seen(); key = k; from = now; worst = n = sum = 0; } if (k) { worst = Math.max(worst, now - t); sum += now - t; n++; } t = now; }
      return say;
    }, name);
    console.log(said.join('\n')); console.log(errs.join('\n') || 'no errors'); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
  }
  // the film is stepped by hand: its own clock stands still
  await p.evaluate(async name => {
    const A = window.atl; A.hold = true; const film = await A.film(name); window.over = false; A.cinema.play(film, () => (window.over = true)); A.hold = true;
    window.until = async (i, dt) => { const C = A.cinema; for (let n = 0; n < 6000 && C.on && !(C.i === i && C.state === 'play'); n++) { if (C.state !== 'load') C.frame(dt); await new Promise(r => setTimeout(r, 4)); } if (!C.on) throw Error('the film closed itself'); };
  }, name);
  const sets = await p.evaluate(async name => (await window.atl.film(name)).sets.map(s => s.shots.map(q => q.len)), name), list = want.length ? want : sets.flatMap((s, i) => s.map((len, k) => `${i + 1}.${k + 1}:${(len * .33).toFixed(1)},${(len * .7).toFixed(1)}`));
  let at = -1; const t0 = Date.now();
  if (process.env.REEL) { const fps = +process.env.REEL; let n = 0; for (let i = 0; i < sets.length; i++) { await p.evaluate(i => window.until(i, .5), i); for (;;) { const url = await p.evaluate(([i, dt]) => { const C = window.atl.cinema; if (!C.on || C.i !== i || C.state !== 'play') return null; const k = C.black; C.frame(dt); if (!C.on || C.i !== i || C.state !== 'play') return null; for (const o of document.querySelectorAll('#cinema *')) o.style.transition = 'none'; return 1; }, [i, 1 / fps]); if (!url) break; await p.screenshot({ path: `${out}/f${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 }); } } console.log(n, 'pictures,', Math.round((Date.now() - t0) / 1000), 's'); }
  else for (const q of list) {
    const [w, times] = q.split(':'), [i, k] = w.split('.').map(v => v - 1);
    if (i !== at) { if (i < at) throw Error('sets must be asked for in order'); for (let j = at + 1; j <= i; j++) { if (j > 0) await p.evaluate(j => { window.atl.cinema.load(j); }, j); if (j === i || j === 0) await p.evaluate(i => window.until(i, .5), j); } at = i; }
    for (const t of times.split(',').map(Number)) {
      await p.evaluate(async ([k, t]) => { const A = window.atl, C = A.cinema; C.show(k, t); for (let n = 0; n < 300 && A.stream.update(-A.cam.position.z, A.cam.position.x, A.cam.position.y, 60); n++) await new Promise(r => setTimeout(r, 5)); C.s = Math.max(0, t - 6 / 60); for (let n = 0; n < 6; n++) C.frame(1 / 60); C.black = 0; C.shade(); for (const o of document.querySelectorAll('#cinema *')) o.style.transition = 'none'; }, [k, t]);
      await p.screenshot({ path: `${out}/${name.replace('/', '-')}-${i + 1}.${k + 1}-${t}.jpg`, type: 'jpeg', quality: 90 });
    }
    console.log(q, Math.round((Date.now() - t0) / 1000) + ' s', errs.splice(0).join('\n') || 'no errors');
  }
  await b.close(); srv.close(); if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
