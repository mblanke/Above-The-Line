// The Windows app: one window, the graphics card always on, and no internet except to look for a newer version (update.cjs) and, while the player flies with a friend, straight to that friend (friend.cjs). The game itself is untouched, see stage.mjs
const { app, BrowserWindow, Menu, dialog, ipcMain, powerSaveBlocker, protocol, screen, session, shell } = require('electron');
const fs = require('fs'), path = require('path'), { typeOf, locate, groundIn, findGround } = require('./files.cjs'), { updates } = require('./update.cjs'), { log } = require('./updatelog.cjs'), smooth = require('./smooth.cjs'), { friend } = require('./friend.cjs');

const GAME = path.join(__dirname, '../stage'), HOME = 'atl://game/', NONE = !!process.env.ATL_SOFTWARE;       // ATL_SOFTWARE: tests on a machine with no card
if (process.env.ATL_DATA) app.setPath('userData', path.resolve(process.env.ATL_DATA));                        // tests keep their saves apart
if (!NONE) for (const s of ['ignore-gpu-blocklist', 'force_high_performance_gpu', 'enable-gpu-rasterization']) app.commandLine.appendSwitch(s);
else app.commandLine.appendSwitch('enable-unsafe-swiftshader');
for (const s of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s);      // Chromium's own calls home, which the request block below never sees
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');                                   // starting a flight with the stick must not leave it silent
protocol.registerSchemesAsPrivileged([{ scheme: 'atl', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const FILE = () => path.join(app.getPath('userData'), 'app.json'); let set = { full: true, ground: null, update: true }, win = null, ground = null, news = null;
const keep = () => { try { fs.mkdirSync(path.dirname(FILE()), { recursive: true }); fs.writeFileSync(FILE(), JSON.stringify(set)); } catch { /* flies on with today's settings */ } };
const places = () => [process.env.ATL_TERRAIN, path.join(path.dirname(app.getPath('exe')), 'ground'), ...(process.platform === 'win32' ? [...'CDEFGH'].map(d => `${d}:\\atl-terrain`) : [])].filter(Boolean);
const state = () => ({ ground, full: !!win?.isFullScreen(), version: app.getVersion(), auto: set.update, update: news?.state });
const fullScreen = on => { win.setFullScreen(on); set.full = on; keep(); };

const line = friend((...a) => win?.webContents.send('friend', ...a));
function open() {
  win = new BrowserWindow({ width: 1600, height: 900, minWidth: 960, minHeight: 600, fullscreen: set.full, show: false, backgroundColor: '#17242c', title: 'Above the Lines', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  win.once('ready-to-show', () => win.show()); win.on('page-title-updated', e => e.preventDefault()); win.on('closed', () => { win = null; });
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && k.key === 'F11') { fullScreen(!win.isFullScreen()); e.preventDefault(); } if (k.type === 'keyDown' && k.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools(); });
  // Sources open in the player's own browser; the game window itself never leaves the game
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) e.preventDefault(); });
  win.webContents.on('render-process-gone', async (e, d) => { if (d.reason === 'clean-exit' || !win) return; const { response } = await dialog.showMessageBox(win, { type: 'error', message: 'The game stopped.', detail: `Reason: ${d.reason}. Finished missions are saved.`, buttons: ['Start again', 'Quit'] }); response ? app.quit() : win.reload(); });
  win.webContents.on('did-start-navigation', d => { if (d.isMainFrame && !d.isSameDocument) line.stop(); });          // a page loaded again knows nothing of the friend
  win.loadURL(HOME);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', e => { if (!line.open) return; e.preventDefault(); line.stop().finally(() => app.quit()); });      // says goodbye, and shuts the door in the router
  app.whenReady().then(() => {
    try { set = { ...set, ...JSON.parse(fs.readFileSync(FILE(), 'utf8')) }; } catch { /* first start */ } ground = findGround(set.ground, places());
    protocol.handle('atl', async q => { const f = new URL(q.url).host === 'game' ? locate(q.url, GAME, ground) : null; if (f) try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': typeOf(f), 'cache-control': 'no-cache' } }); } catch { /* not there */ } return new Response('', { status: 404 }); });
    const S = session.defaultSession; S.setSpellCheckerEnabled(false); S.setSpellCheckerLanguages([]); S.webRequest.onBeforeRequest((d, done) => done({ cancel: !/^(atl|devtools|blob|data):/.test(d.url) }));
    const may = p => ['clipboard-sanitized-write', 'fullscreen', 'pointerLock'].includes(p); S.setPermissionRequestHandler((w, p, done) => done(may(p))); S.setPermissionCheckHandler((w, p) => may(p) || p === 'gamepad');
    const on = (name, f) => ipcMain.handle(name, (e, ...a) => { if (!e.senderFrame?.url.startsWith(HOME)) throw new Error('refused'); return f(...a); });
    on('state', state); on('full', v => { fullScreen(!!v); return { ...state(), full: !!v }; }); on('quit', () => app.quit());
    const note = log(path.join(app.getPath('userData'), 'updates.json'), app.getVersion()); if (app.isPackaged) note.start();
    news = updates({ note, on: () => set.update, tell: () => win?.webContents.send('news', state()) }); on('auto', v => { set.update = !!v; keep(); news.check(); return state(); }); on('update', () => news.install()); on('flying', v => news.flying(v === true));
    on('smooth', async line => {
      const l = smooth.clean(line); if (!l || !win) return false; const d = screen.getDisplayMatching(win.getBounds()), [w, h] = win.getContentSize(), card = await win.webContents.executeJavaScript("document.getElementById('card')?.textContent || ''").catch(() => '');
      smooth.add(path.join(app.getPath('userData'), 'smooth.json'), { ...l, shell: { at: new Date().toISOString(), version: app.getVersion(), window: [w, h], full: win.isFullScreen(), screen: [d.size.width, d.size.height], hertz: d.displayFrequency, scale: d.scaleFactor, screens: screen.getAllDisplays().length, fetching: news.met, card: String(card).slice(0, 120) } }); return true;
    });
    on('friend-host', o => line.host(o)); on('friend-join', c => line.join(c)); on('friend-stop', () => line.stop()); ipcMain.on('friend-send', (e, b) => { if (e.senderFrame?.url.startsWith(HOME)) line.send(b); });
    on('ground', async () => {
      const { canceled, filePaths: [dir] } = await dialog.showOpenDialog(win, { title: 'Folder with the measured ground', defaultPath: ground || undefined, properties: ['openDirectory'] }); if (canceled) return state(); const g = groundIn(dir);
      if (!g) { await dialog.showMessageBox(win, { type: 'warning', message: 'There is no measured ground in that folder.', detail: `Pick the folder that has index.json in it, or the one above it.\n\n${dir}` }); return state(); } ground = set.ground = g; keep(); win.reload(); return state();
    });
    Menu.setApplicationMenu(null); powerSaveBlocker.start('prevent-display-sleep');                             // moving a stick does not count as using the computer
    open();
  });
}
