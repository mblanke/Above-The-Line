// Windows only. An installed older version finds a newer one, fetches it although a flight begins, and puts it in: once when the player
// simply quits and starts again, and once by the button, which starts it again by itself.
// node test/update.cjs <installed exe, older> <folder with latest.yml and the newer installer> <newer version> <installer of the older one>
const { _electron } = require('playwright'), { execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const [exe, feed, want, older] = process.argv.slice(2), wait = ms => new Promise(r => setTimeout(r, ms)), NAME = path.basename(exe);
(async () => {
  // The server is slow enough to start a flight in the middle of the fetch
  const srv = http.createServer((q, r) => { const f = path.join(feed, path.basename(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': fs.statSync(f).size }); const s = fs.createReadStream(f, { highWaterMark: 1 << 20 }); s.on('data', d => { r.write(d); s.pause(); setTimeout(() => s.resume(), 60); }); s.on('end', () => r.end()); r.on('close', () => s.destroy()); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'atl-up-')); fs.writeFileSync(path.join(data, 'app.json'), '{"full":false}'); const env = { ...process.env, ATL_DATA: data, ATL_SOFTWARE: '1', ATL_UPDATE_URL: `http://127.0.0.1:${srv.address().port}/` };
  const start = async () => { const app = await _electron.launch({ executablePath: exe, env, timeout: 60000 }); const page = await app.firstWindow(); page.setDefaultTimeout(120000); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(960, 600)); return { app, page }; };
  const ask = p => p.evaluate(() => atlApp.state());
  const has = () => { try { return execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Item -LiteralPath '${exe}').VersionInfo.ProductVersion`]).toString().trim(); } catch { return ''; } }, up = n => execFileSync('tasklist', ['/FI', `IMAGENAME eq ${n}`]).toString().includes(n.slice(0, 15));
  const until = async (what, f, n = 100, ms = 1500) => { for (let i = 0; i < n; i++) { if (await f()) return; await wait(ms); } assert.fail(what); }, phase = (p, w, n = 200, ms = 200) => until(w, async () => (await ask(p)).update.phase === w, n, ms);
  const front = p => p.evaluate(() => { const d = document.querySelector('#cover .appnews'), b = d.querySelector('button'), r = d.getBoundingClientRect(); return { text: (b.hidden ? d.querySelector('p') : b).textContent, seen: r.height > 10 && r.top >= 0 && r.bottom <= innerHeight, button: !b.hidden }; });
  let { app, page } = await start(); const was = (await ask(page)).version; assert.notEqual(was, want);
  const told = () => { const l = JSON.parse(fs.readFileSync(path.join(data, 'updates.json'), 'utf8')); console.log(l); return l.map(q => q.how ? `${q.what} by ${q.how}` : q.what); };
  // 1. The fetch begins by itself, a flight starts in the middle of it, and it still runs to its end
  await phase(page, 'fetching'); await until('the front page shows it', async () => { const f = await front(page); return f.seen && /^Getting version .+: [1-9]\d*%$/.test(f.text) && (console.log(f), true); }, 200, 200);
  await page.evaluate(() => atlApp.flying(true)); assert.equal((await ask(page)).update.phase, 'fetching', 'the flight began before the fetch was done, or this proves nothing');
  await phase(page, 'ready', 200, 1000); let s = await ask(page); console.log('in flight', s); assert.equal(s.version, was); assert.equal(s.update.version, want); await page.evaluate(() => atlApp.flying(false)); const f = await front(page); console.log(f); assert.ok(f.button && f.seen && f.text.includes(want));
  // 2. The player just quits. The next start is the new version
  await app.evaluate(({ app }) => { setTimeout(() => app.quit(), 200); }); await until('put in on quitting', () => has().startsWith(want) && !up(NAME) && !up(`AboveTheLines-Setup-${want}.exe`)); await wait(2000);
  ({ app, page } = await start()); s = await ask(page); console.log('after quitting and starting again', s.version); assert.equal(s.version, want); assert.deepEqual(told().slice(0, 5), ['started', 'found', 'fetched', 'installing by quitting', 'installed']); await app.close(); await wait(2000);
  // 3. The older one again, and this time the button. No new fetch begins during a flight; one begins when the flight ends
  execFileSync(older, ['/S', `/D=${path.dirname(exe)}`]); await until('the older one is back', () => has().startsWith(was) && !up(path.basename(older))); await wait(2000); fs.writeFileSync(path.join(data, 'app.json'), '{"full":false,"update":false}');
  ({ app, page } = await start()); assert.equal((await ask(page)).version, was); await page.evaluate(async () => { await atlApp.flying(true); await atlApp.auto(true); }); await wait(6000); s = await ask(page); console.log('in flight', s.update); assert.equal(s.update.phase, 'off');
  await page.evaluate(() => atlApp.flying(false)); await phase(page, 'ready', 200, 1000); page.evaluate(() => document.querySelector('#cover .appnews button').click()).catch(() => { /* it closes */ });
  await until('started again by itself', () => has().startsWith(want) && up(NAME)); console.log('on disk', has()); execFileSync('taskkill', ['/F', '/T', '/IM', NAME]); await wait(3000);
  const next = await start(); s = await ask(next.page); console.log('after the button', s.version); assert.equal(s.version, want); assert.ok(told().join().includes('fetched,installing by button,installed')); await next.app.close(); srv.close(); console.log(`PASS ${was} became ${want}`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
