// Every newspaper of every campaign, without the game behind it: does it fit the window? node test/papers.cjs <folder> [width height]
// PICK=fa62:11,circus:13 keeps pictures of those papers. The photograph is a grey stand-in; test/menus.cjs shows real ones
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', width = +(process.argv[3] || 1280), height = +(process.argv[4] || 720), pick = (process.env.PICK || '').split(',');
const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/html' }); r.end(u === '/' ? fs.readFileSync(f, 'utf8').replace(/<script type="module"[^>]*>[\s\S]*?<\/script>/g, '') : fs.readFileSync(f));
  }).listen(0), b = await chromium.launch(), p = await b.newPage({ viewport: { width, height } }); let bad = 0, n = 0;
  await p.goto(`http://localhost:${srv.address().port}/`);
  const sides = await p.evaluate(async () => {
    document.documentElement.style.setProperty('--ui', Math.max(1, Math.min(2.4, Math.min(innerHeight / 950, innerWidth / 1500))).toFixed(2)); document.querySelector('#menu').hidden = true; document.querySelector('#menu').style.display = 'none'; document.querySelector('#paper').hidden = false;
    window.paper = await import('/paper.js'); window.camps = Object.fromEntries((await Promise.all([['campaign', 'SIXTY'], ['jasta', 'JASTA'], ['lafayette', 'LAFAYETTE'], ['circus', 'CIRCUS'], ['douai', 'DOUAI'], ['hawker', 'HAWKER'], ['n23', 'N23']].map(async ([f, k]) => (await import(`/${f}.js`))[k]))).map(c => [c.id, c])); await document.fonts.ready;
    return Object.values(window.camps).map(c => [c.id, c.missions.length]);
  });
  for (const [id, count] of sides) for (let i = 0; i < count; i++) {
    const got = await p.evaluate(([id, day]) => {
      const C = window.camps[id], photo = document.createElement('canvas'); photo.width = 1520; photo.height = 820; const g = photo.getContext('2d'); g.fillStyle = '#8a8474'; g.fillRect(0, 0, 1520, 820);
      const claims = [{ what: 'Albatros C.I', ok: true }, { what: 'Albatros C.I', ok: true }, { what: 'Albatros C.I', ok: false }];
      if (!window.paper.drawPaper(document.querySelector('.press'), { missions: C.missions, day, side: C.paper || C.side, result: { ok: true, fate: 'wounded', claims, lost: ['Hall'] }, war: {}, photo, caption: 'Albatros C.I, brought down on your flight.', who: 'Oberleutnant Marchand', total: 5, unit: C.unit?.replace(/^The /, '') })) return null;
      const q = document.querySelector('#paper'); return [q.scrollHeight, q.clientHeight, q.scrollWidth - q.clientWidth];
    }, [id, i]);
    if (!got) continue; n++; if (got[0] > got[1] + 1 || got[2] > 0) { bad++; console.log('FAIL', id, i, 'is too big:', got.join(' ')); } if (pick.includes(`${id}:${i}`)) await p.screenshot({ path: `${out}/paper-${id}-${i}.png` });
  }
  console.log(bad ? 'FAIL' : 'OK', `${n - bad} of ${n} papers fit ${width} x ${height}`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
