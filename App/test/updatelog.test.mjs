// The log of update checks, and the updater itself with a pretend one in place of the internet
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { EventEmitter } from 'node:events'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), { log, read, MOST } = need('../shell/updatelog.cjs'), { updates } = need('../shell/update.cjs');
const file = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'atl-log-')), 'saves/updates.json'), rest = () => new Promise(r => setTimeout(r, 20)), what = f => read(f).map(l => l.what);
// answer: what the pretend check says, or throws
const make = (f, answer, more = {}) => { const u = Object.assign(new EventEmitter(), { checkForUpdates: async () => answer(), downloadUpdate: async () => more.fetch?.(), quitAndInstall() { app.emit('will-quit'); } }), app = Object.assign(new EventEmitter(), { isPackaged: true }), set = { on: true }; return { app, set, news: updates({ on: () => set.on, tell() {}, note: log(f, '0.3.57'), app, updater: () => u }) }; };
const newer = () => ({ isUpdateAvailable: true, updateInfo: { version: '0.3.80' } });

test('found, fetched and put in on quitting, and the next start says which version it replaced', async () => {
  const f = file(); log(f, '0.3.57').start(); const { app } = make(f, newer); await rest(); app.emit('will-quit'); log(f, '0.3.80').start(); const l = read(f);
  assert.deepEqual(what(f), ['started', 'found', 'fetched', 'installing', 'installed']); assert.equal(l[3].how, 'quitting'); assert.equal(l[1].version, '0.3.80'); assert.equal(l[4].from, '0.3.57'); assert.equal(l[4].running, '0.3.80'); assert.ok(l.every(q => !Number.isNaN(Date.parse(q.at))));
});
test('the button is told from quitting, and quitting with nothing new says nothing', async () => {
  const f = file(), a = make(f, newer); await rest(); a.news.install(); assert.equal(read(f).at(-1).how, 'button'); const g = file(), b = make(g, () => ({ isUpdateAvailable: false })); await rest(); b.app.emit('will-quit'); assert.deepEqual(what(g), ['current']);
});
test('no internet, a broken fetch, the switch and a flight each say so', async () => {
  const f = file(), a = make(f, () => { throw new Error('net::ERR_INTERNET_DISCONNECTED\n    at a very long story'); }); await rest(); await a.news.check(); await a.news.check(); assert.equal(read(f).length, 1, 'the same answer is one line'); assert.equal(read(f)[0].times, 3); assert.equal(read(f)[0].error, 'net::ERR_INTERNET_DISCONNECTED'); assert.equal(a.news.state.phase, 'unreached'); a.set.on = false; await a.news.check(); assert.deepEqual(what(f), ['unreached', 'switched off']);
  const g = file(), b = make(g, newer, { fetch() { throw new Error('sha512 checksum mismatch'); } }); await rest(); assert.deepEqual(what(g), ['found', 'unreached']); assert.equal(read(g)[1].version, '0.3.80'); assert.equal(b.news.state.phase, 'unreached');
  const h = file(); let go; const c = make(h, () => new Promise(ok => { go = () => ok(newer()); })); await rest(); c.news.flying(true); go(); await rest(); assert.deepEqual(what(h), ['waiting']);
});
test('it stays short, survives a spoiled file, and a folder it cannot write to stops nothing', () => {
  const f = file(), n = log(f, '1'); for (let i = 0; i < MOST + 30; i++) n('found', { version: String(i) }); assert.equal(read(f).length, MOST); assert.equal(read(f).at(-1).version, String(MOST + 29)); for (let i = 0; i < 500; i++) n('current'); assert.equal(read(f).length, MOST); assert.equal(read(f).at(-1).times, 500);
  fs.writeFileSync(f, '[{"at'); n('current'); assert.equal(read(f).length, 1); const no = path.join(f, 'a file is no folder.json'); assert.doesNotThrow(() => { log(no, '1')('current'); log(no, '1').start(); });
});
