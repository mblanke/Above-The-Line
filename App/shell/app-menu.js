// What the Windows app adds to the game's own menu: the ground folder, full screen, updates and quitting. Only the app loads this
const app = window.atlApp, menu = document.getElementById('menu');
if (app && menu) {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, box = el('section'), row = el('div', '', 'row'), say = el('p', '', 'note'), told = el('p', '', 'note'); box.id = 'appbox';
  const button = (text, f) => { const b = el('button', text, 'quiet'); b.onclick = f; row.append(b); return b; }; let now = {};
  button('Ground folder', async () => show(await app.ground())); const full = button('', async () => show(await app.full(!now.full))), auto = button('', async () => show(await app.auto(!now.auto))); button('Quit', () => app.quit());
  // A new version is mentioned in the corner of the menu, never in a flight
  const ready = el('button', '', 'go'); ready.id = 'appnew'; ready.hidden = true; ready.onclick = () => { ready.disabled = true; ready.textContent = 'Updating. The game will start again.'; app.update(); };
  const style = el('style', '#appnew{position:fixed;right:20px;bottom:20px;z-index:5}body:not([data-mode=menu]) #appnew{display:none}'); document.head.append(style);
  const NEWS = { current: () => 'This is the newest version.', fetching: u => `Fetching version ${u.version}.`, ready: u => `Version ${u.version} is ready and goes in when you quit.`, unreached: () => 'Could not look for a newer version. The game does not need the internet.', off: () => '' };
  function show(s) {
    now = s; full.textContent = s.full ? 'Window' : 'Full screen'; auto.textContent = s.auto ? 'Updates: automatic' : 'Updates: off'; const u = s.update || { phase: 'off' };
    say.textContent = (s.ground ? `Measured ground from ${s.ground}.` : 'Modelled ground. If you have the measured ground, pick its folder.') + ' F11 switches full screen.'; told.textContent = `Version ${s.version}. ${NEWS[u.phase]?.(u) || ''}`; ready.hidden = u.phase !== 'ready'; if (!ready.disabled) ready.textContent = `Restart with version ${u.version}`;
  }
  addEventListener('resize', async () => show(await app.state())); app.onNews(show); box.append(row, say, told); (document.getElementById('appslot') || menu).append(box); document.body.append(ready); app.state().then(show);
  const slow = document.getElementById('slowcard'); if (slow) slow.textContent = 'Your graphics card is not being used, so flying will be choppy. Install the newest driver for it, then start the game again.';
}
