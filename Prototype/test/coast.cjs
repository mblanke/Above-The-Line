// Pictures of the ships and seaplanes off the coast of Flanders, in the flights themselves. node test/coast.cjs <outdir> [names]
// Each: the flight, seconds into it, then what to look at (a ship's number, 'me', 'ward' or 'ship'), from where (metres east, up, south of it) and the angle of the lens
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), [, , out = '.', only] = process.argv, three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
const SHOTS = {
  monitor: ['monitors', 40, 0, [150, 32, 110], 40], squadron: ['monitors', 70, 1, [700, 190, 1500], 50], salvo: ['monitors', 16.4, 0, [130, 26, -90], 45], yard: ['monitors', 90, 'yard', [-900, 420, 900], 50],
  boats: ['destroyers', 20, 2, [-190, 90, 260], 48], hit: ['destroyers', 30, 0, [130, 45, 120], 42], drifters: ['babys', 24, 2, [60, 16, 60], 45], baby: ['babys', 6, 'me', [-9, 2.5, 9], 42], short: ['babys', 6, 'ward', [-17, 4, 14], 42], w4: ['babys', 34, 'foe', [-9, 2.5, 9], 42],
  moored: ['graham', 3, 'me', [-8, 2.2, 8], 45], afloat: ['graham', 4, 'seat', null, 0], running: ['graham', 7, 'me', [-9, 3, 12], 45, 11], skimming: ['graham', 7, 'me', [12, 3.5, 6], 45, 19], beside: ['graham', 8, 'beside', [-16, 5, 24], 50],
  w12: ['c27', 6, 'me', [9, 3, 11], 42], c27: ['c27', 8, 'ship', [75, 12, 50], 42], burning: ['c27', 14, 'burn', [110, 5, 70], 42], seat: ['babys', 5, 'seat', null, 0], seat12: ['c27', 5, 'seat', null, 0],
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const type = f => (f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : f.endsWith('.css') ? 'text/css' : 'text/html');
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': type(f) }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  for (const id of [...new Set(Object.entries(SHOTS).filter(([n]) => !only || only.split(',').includes(n)).map(([, s]) => s[0]))]) {
    const p = await (await b.newContext({ viewport: { width: +process.env.W || 960, height: +process.env.H || 540 } })).newPage(); p.setDefaultTimeout(240000); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3)));
    await p.route('**/cdn.jsdelivr.net/**', r => { const u = new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js'); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + u) }); }); await p.route('**/fonts.g*/**', r => r.abort());
    await p.goto(`http://localhost:${srv.address().port}/?ground=4#flanders/${id}/go`); await p.waitForSelector('body.ready'); await p.waitForFunction(id => window.atl?.run?.id === id, id); await p.evaluate(() => { window.atl.hold = true; });
    for (const [name, [flight, secs, what, from, fov, v]] of Object.entries(SHOTS)) {
      if (flight !== id || (only && !only.split(',').includes(name))) continue;
      const d = await p.evaluate(async ([secs, what, from, fov, flag, v]) => {
        const A = window.atl, r = A.run, b = r.b, P = new A.Pilot(A.me, 0.8, Math.random); A.hold = true;
        // hands off: he flies straight on, and the fight round him goes its way
        if (A.me.rolling) A.me.throttle = v ? 1 : 0;
        if (what === 'beside') { const s = b.fleet.ships[0], m = A.me; m.pos[0] = s.at[0] - 70; m.pos[1] = s.at[1] - 55; }
        if (v) { for (let i = 0; i < 900 && A.me.speed < v; i++) A.play(1 / 30, 1 / 30); }
        else if (A.me.rolling) for (let t = b.t; t < secs; t += 1 / 30) A.play(1 / 30, 1 / 30);
        else for (let t = b.t; t < secs; t += 1 / 30) { P.go([A.me.pos[0] + A.me.v[0] * 30, A.me.pos[1] + A.me.v[1] * 30, Math.min(-300, A.me.pos[2])], 1 / 30, 0); A.play(0.02, 1 / 30); }
        if (flag === 'hit') { b.fleet.strike(b.fleet.ships[0], 0.2); b.fleet.strike(b.fleet.ships[0], -0.1); for (let i = 0; i < 1200; i++) A.play(0.02, 1 / 30); }
        if (what === 'burn') { r.ship.burning ||= 0.01; for (let i = 0; i < 90; i++) A.play(0.02, 1 / 30); }
        window.near ??= A.cam.near;
        if (what === 'seat') { A.cam.near = window.near; A.seatNow(); A.cam.updateProjectionMatrix(); A.sky.render(); return document.querySelector('canvas').toDataURL('image/jpeg', 0.92); }
        const foe = b.planes.find(q => q.side !== A.me.side), at = typeof what === 'number' ? [...b.fleet.ships[what].at, -8] : what === 'yard' ? [...r.yard, -20] : (what === 'me' || what === 'beside' ? A.me : what === 'foe' ? foe : r[what === 'burn' ? 'ship' : what]).pos;
        const c = A.cam; c.position.set(at[1] + from[0], -at[2] + from[1], -at[0] + from[2]); c.up.set(0, 1, 0); c.fov = fov; c.near = 0.5; c.lookAt(at[1], -at[2], -at[0]); c.updateProjectionMatrix(); c.updateMatrixWorld();
        await A.stream.settle(-c.position.z, c.position.x, c.position.y, 60000); A.play(0.02, 1 / 30); c.position.set(at[1] + from[0], -at[2] + from[1], -at[0] + from[2]); c.lookAt(at[1], -at[2], -at[0]); c.updateMatrixWorld(); let root = A.me.look3d.group; while (root.parent) root = root.parent; const sun = root.children.find(o => o.isDirectionalLight && o.shadow.camera.right === 11), lamp = sun.target.position, way = sun.position.clone().sub(lamp); lamp.set(A.me.pos[1], -A.me.pos[2], -A.me.pos[0]); sun.position.copy(lamp).add(way); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); /* the sun's lamp follows the aircraft, as in the game */ for (let i = 0; i < 3; i++) A.sky.render(); return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
      }, [secs, what, from, fov, name, v]);
      fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(name);
    }
    await p.close();
  }
  const bad = [...new Set(errs)].filter(e => !/ERR_FAILED|404/.test(e)); console.log(bad.length ? bad.slice(0, 8).join('\n') : 'no errors'); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
