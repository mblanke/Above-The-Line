// The front follows the campaign: the page loads again when the next orders belong to another line, and comes back to those orders. node test/lines-flow.cjs <outdir>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../game'), out = process.argv[2] || '.', three = [path.join(__dirname, '../node_modules/three'), path.join(__dirname, '../../Models/node_modules/three')].find(p => fs.existsSync(p));
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };
const need = (ok, what) => {
  if (!ok) throw Error('Not so: ' + what);
  console.log('ok', what);
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const srv = http
    .createServer((q, r) => {
      const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : u);
      if (!fs.existsSync(f)) return r.writeHead(404), r.end();
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/html' });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [], p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  p.setDefaultTimeout(150000);
  p.on('console', m => m.type() === 'error' && !/404|ERR_FAILED/.test(m.text()) && errs.push(m.text().slice(0, 900)));
  p.on('pageerror', e => errs.push(e.stack));
  await p.route('**/cdn.jsdelivr.net/**', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(three + new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', '').replace('three.module.min.js', 'three.module.js')) }));
  await p.route('**/fonts.g*/**', r => r.abort());
  await p.addInitScript(() => location.origin !== 'null' && (localStorage.getItem('atl') || localStorage.setItem('atl', JSON.stringify({ side: 'jasta', detail: '4', keysFirst: 1, control: 'keys', films: 'no' }))));
  const url = `http://localhost:${srv.address().port}/?ground=4`, ready = () => p.waitForSelector('body.ready'), tap = s => p.evaluate(s => document.querySelector(s).click(), s);
  const at = () => p.evaluate(async () => ({ line: (await import('/region.js')).LINE, hash: location.hash, card: document.querySelector('.card:not([hidden])')?.id, date: document.querySelector('#bdate')?.textContent }));
  const settled = async () => {
    for (let i = 0; i < 8 && (await at()).card !== 'brief'; i++) {
      if ((await at()).card === 'chapter') await tap('#chgo');
      await p.waitForTimeout(700);
    }
    return at();
  };
  await p.goto(url);
  await ready();
  need((await at()).line === 'april', 'a new player sees April 1917');
  await tap('#camp');
  await p.evaluate(() => document.querySelector('#enlistgo').click());
  let q = await settled();
  need(q.line === 'april' && /2 April 1917/.test(q.date), 'the first orders are read without another load');
  // on to 13 April: Vimy and Monchy have fallen
  const later = day => p.evaluate(day => { const w = JSON.parse(localStorage.atl_jasta); w.day = day; w.read = 9; localStorage.atl_jasta = JSON.stringify(w); }, day);
  await later(6);
  await p.goto('about:blank');
  await p.goto(url);
  await ready();
  need((await at()).line === 'april', 'the menu still stands on the line that was flown last');
  await tap('#camp');
  await p.waitForFunction(() => location.hash.startsWith('#arras-after'), null, { polling: 200 });
  await ready();
  q = await settled();
  need(q.line === 'after' && q.card === 'brief' && /13 April 1917/.test(q.date), 'the page came back to the orders of 13 April');
  await p.screenshot({ path: `${out}/orders-13-april.png` });
  await tap('#fly');
  await p.waitForFunction(() => document.body.dataset.mode === 'fly', null, { polling: 300 });
  need(await p.evaluate(() => window.atl.run.def.date.startsWith('13 April')), 'and the flight begins');
  await p.goto('about:blank');
  await p.goto(url);
  await ready();
  need((await at()).line === 'after', 'the next visit begins on that line');
  need(!errs.length, 'no errors ' + errs.join('\n'));
  await b.close();
  srv.close();
})().catch(e => {
  console.error(e);
  process.exit(1);
});
