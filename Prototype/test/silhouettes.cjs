// Draws the recognition chart of the fight builder: every aircraft from straight above, all to one scale but the largest, which are made to fit, as a mask. Writes game/silhouettes.png
// Run it again when an aircraft's shape changes or one is added: node test/silhouettes.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), three = path.join(__dirname, '../node_modules/three'), TYPE = { '.js': 'text/javascript', '.json': 'application/json' };
(async () => {
  const page = `<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><canvas id="c"></canvas>`;
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(page); } const f = u.startsWith('/three/') ? path.join(three, u.slice(7)) : path.join(root, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.error(e.message)); await p.goto(`http://localhost:${srv.address().port}/`);
  const url = await p.evaluate(async () => {
    const T = await import('three'), { build } = await import('/kit.js'), { MACHINES, CELL } = await import('/fight.js'), specs = await (await fetch('/planes.json')).json(), W = CELL.w, H = CELL.h, K = 3, keys = Object.keys(MACHINES), out = document.createElement('canvas'); out.width = W * CELL.n; out.height = H * Math.ceil(keys.length / CELL.n); const g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
    const R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(W * K, H * K, false); R.setClearColor(0, 0); const wide = 15.2, tall = wide * H / W;
    keys.forEach((k, i) => { const s = new T.Scene(), m = build(specs[k]).root; s.add(m); s.overrideMaterial = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }); m.updateMatrixWorld(true); const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()), z = box.getSize(new T.Vector3()), f = Math.max(1, z.x * 1.04 / wide, z.z * 1.04 / tall), cam = new T.OrthographicCamera(-wide / 2 * f, wide / 2 * f, tall / 2 * f, -tall / 2 * f, .1, 100); cam.position.set(c.x, 50, c.z); cam.up.set(0, 0, -1); cam.lookAt(c.x, 0, c.z); R.render(s, cam); g.drawImage(R.domElement, i % CELL.n * W, (i / CELL.n | 0) * H, W, H); console.log(k, box.getSize(new T.Vector3()).toArray()); });
    return out.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(root, 'silhouettes.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(fs.statSync(path.join(root, 'silhouettes.png')).size, 'bytes'); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
