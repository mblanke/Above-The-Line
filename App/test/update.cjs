// Windows only. An installed older version finds a newer one, fetches it, puts it in and starts again.
// node test/update.cjs <installed exe, older> <folder with latest.yml and the newer installer> <newer version>
const { _electron } = require('playwright'), { execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const [exe, feed, want] = process.argv.slice(2), wait = ms => new Promise(r => setTimeout(r, ms)), NAME = path.basename(exe);
(async () => {
  // The server is slow enough to start a flight in the middle of the fetch
  const srv = http.createServer((q, r) => { const f = path.join(feed, path.basename(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': fs.statSync(f).size }); const s = fs.createReadStream(f, { highWaterMark: 1 << 20 }); s.on('data', d => { r.write(d); s.pause(); setTimeout(() => s.resume(), 60); }); s.on('end', () => r.end()); r.on('close', () => s.destroy()); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-up-')); fs.writeFileSync(path.join(data, 'app.json'), '{"full":false}'); const env = { ...process.env, ATL_DATA: data, ATL_SOFTWARE: '1', ATL_UPDATE_URL: `http://127.0.0.1:${srv.address().port}/` };
  const start = async () => { const app = await _electron.launch({ executablePath: exe, env, timeout: 60000 }); const page = await app.firstWindow(); page.setDefaultTimeout(120000); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 600)); return { app, page }; };
  const ask = p => p.evaluate(() => atlApp.state());
  let { page } = await start(), s = await ask(page); const was = s.version; assert.notEqual(was, want);
  // A flight starts in the middle of the fetch: it stops, stays stopped, and begins again when the flight is over
  const phase = async (w, n = 60) => { for (let i = 0; i < n && (s = await ask(page)).update.phase !== w; i++) await wait(300); assert.equal(s.update.phase, w); }; await phase('fetching', 200); await page.evaluate(() => atlApp.flying(true)); await phase('waiting'); await wait(8000); s = await ask(page); assert.equal(s.update.phase, 'waiting'); console.log('in flight', s.update); await page.evaluate(() => atlApp.flying(false));
  for (let i = 0; i < 90 && s.update.phase !== 'ready'; i++) { await wait(2000); s = await ask(page); } console.log('older version says', s); assert.equal(s.update.phase, 'ready'); assert.equal(s.update.version, want);
  page.evaluate(() => atlApp.update()).catch(() => { /* it closes */ }); const has = () => { try { return execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Item -LiteralPath '${exe}').VersionInfo.ProductVersion`]).toString().trim(); } catch { return ''; } }, up = () => execFileSync('tasklist', ['/FI', `IMAGENAME eq ${NAME}`]).toString().includes(NAME.slice(0, 15));
  let v = ''; for (let i = 0; i < 60 && !(v.startsWith(want) && up()); i++) { await wait(3000); v = has(); } console.log('on disk', v, 'started again', up()); assert.ok(v.startsWith(want)); assert.ok(up(), 'it starts again by itself');
  execFileSync('taskkill', ['/F', '/T', '/IM', NAME]); await wait(3000);
  const next = await start(); s = await ask(next.page); console.log('after the update', s); assert.equal(s.version, want); await next.app.close(); srv.close(); console.log(`PASS ${was} became ${want}`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
