// What the Windows app adds to the game's own menu: the ground folder, full screen and quitting. Only the app loads this
const app = window.atlApp, menu = document.getElementById('menu');
if (app && menu) {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, box = el('section'), row = el('div', '', 'row'), ground = el('button', 'Ground folder', 'quiet'), full = el('button', '', 'quiet'), quit = el('button', 'Quit', 'quiet'), say = el('p', '', 'note'); box.id = 'appbox';
  const show = s => { full.textContent = s.full ? 'Window' : 'Full screen'; full.dataset.on = s.full ? '1' : ''; say.textContent = (s.ground ? `Measured ground from ${s.ground}.` : 'Modelled ground. If you have the measured ground, pick its folder.') + ` F11 switches full screen. Version ${s.version}.`; };
  ground.onclick = async () => show(await app.ground()); full.onclick = async () => show(await app.full(!full.dataset.on)); quit.onclick = () => app.quit(); addEventListener('resize', async () => show(await app.state()));
  row.append(ground, full, quit); box.append(row, say); (document.getElementById('appslot') || menu).append(box); app.state().then(show);
  const slow = document.getElementById('slowcard'); if (slow) slow.textContent = 'Your graphics card is not being used, so flying will be choppy. Install the newest driver for it, then start the game again.';
}
