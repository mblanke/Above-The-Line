// Pictures of the night raids. DETAIL=4, 2 or 1; W, H; GPU=1 to use the card. node test/raids.cjs <outdir> [names]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', only = process.argv[3]?.split(','), three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
// id: which raid. warm: seconds flown first with nobody touching the stick. set: puts things where the picture wants them. eye, at: camera and what it looks at, as north, east, up from the raider's middle (or from `of`)
const SHOTS = {
  caught: { id: 'sl11', warm: 30, eye: [-150, -190, -95], fov: 50 },
  l31: { id: 'l31', warm: 30, eye: [190, -120, -70], fov: 52 },
  flank: { id: 'l31', warm: 30, eye: [30, -230, -12], fov: 46 },
  lantern: { id: 'sl11', warm: 12, set: 's.light(-48)', play: 3.4, eye: [-190, -200, -60], fov: 46 },
  burning: { id: 'l31', warm: 12, set: 's.light(-50)', play: 9, eye: [-160, -330, -60], fov: 50 },
  falling: { id: 'l31', warm: 12, set: 's.light(-50)', play: 19, eye: [-60, -520, -90], fov: 46 },
  seat: { id: 'sl11', warm: 12, set: 'const p = s.at([-150, 4, 128]); m.pos = p; m.q = [...s.q]; m.v = [...s.v]; m.attitude()', seat: true },
  gotha: { id: 'wickford', warm: 16, eye: [-17, -14, -5], fov: 50 },
  giant: { id: 'giant', warm: 24, set: 'for (let i = 0; i < 1500 && !r.b.lamps.some(l => l.held === s); i++) window.atl.skip(.1, a => { a.stick.pitch = Math.max(-1, Math.min(1, (.03 - a.th) * 2)); a.stick.roll = Math.max(-1, Math.min(1, -2 * a.phi)); })', play: 1.5, eye: [34, -34, -17], fov: 50 },
  ground: { id: 'l31', warm: 14, eye: [-2600, 900, -3700], fov: 62 },
};
(async () => {
  fs.mkdirSync(out, { recursive: true }); const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.html': 'text/html' }[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, channel: process.env.BROWSER || undefined, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [], p = await (await b.newContext({ viewport: { width: +process.env.W || 960, height: +process.env.H || 540 } })).newPage(); p.setDefaultTimeout(150000);
  p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 1500))); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3))); await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/?ground=${process.env.GROUND || 4}`); await p.waitForSelector('body.ready', { timeout: 150000 }).catch(e => { console.log(errs.slice(0, 5)); throw e; });
  for (const [name, v] of Object.entries(SHOTS)) {
    if (only && !only.includes(name)) continue; const t = Date.now(), d = await p.evaluate(async v => {
      const A = window.atl; A.raid(v.id); const r = A.run, m = A.me; A.skip(v.warm, a => { a.stick.pitch = Math.max(-1, Math.min(1, (.03 - a.th) * 2)); a.stick.roll = Math.max(-1, Math.min(1, -2 * a.phi)); a.throttle = .8; });
      const s = r.her || r.prey[0]; if (v.set) new Function('s', 'm', 'r', v.set)(s, m, r); A.view = v.seat ? 0 : 1; if (v.play) { A.cam.position.set(s.pos[1] - 300, -s.pos[2], -s.pos[0]); A.play(v.play, 1 / 24); } else A.play(.12, 1 / 60); const c = A.cam;
      if (v.seat) A.seatNow(); else { c.position.set(s.pos[1] + v.eye[1], -s.pos[2] + v.eye[2], -s.pos[0] - v.eye[0]); c.up.set(0, 1, 0); c.lookAt(s.pos[1], -s.pos[2], -s.pos[0]); c.fov = v.fov || 50; c.updateProjectionMatrix(); } A.giants.update(.001, A.sky.h);
      for (let i = 0; i < 60; i++) A.stream.update(-c.position.z, c.position.x, c.position.y, 30); A.sky.fresh = 1; for (let i = 0; i < 6; i++) A.sky.render(); return document.getElementById('view').toDataURL('image/jpeg', .92);
    }, v); fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(name, Date.now() - t, 'ms');
  }
  console.log('errors', errs.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
