// What the Windows app adds to the game's own menu: the ground folder, full screen, updates and the way out. Only the app loads this
const app = window.atlApp, menu = document.getElementById('menu');
if (app && menu) {
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; return e; }, box = el('section'), row = el('div', '', 'row'), say = el('p', '', 'note'), told = el('p', '', 'note'); box.id = 'appbox';
  const button = (text, f) => { const b = el('button', text, 'quiet'); b.onclick = f; row.append(b); return b; }; let now = {};
  button('Ground folder', async () => show(await app.ground())); const full = button('', async () => show(await app.full(!now.full))), auto = button('', async () => show(await app.auto(!now.auto)));
  // The way out: beside Settings, at the foot of the front page, which stays in sight when a low window makes the page scroll, and beside Leave wherever the game is paused. A flight under way is lost, so there it asks once more
  const exit = (id, cls, asks) => { const b = el('button', 'Exit game', cls); b.id = id; if (!asks) b.onclick = () => app.quit(); else { const calm = () => { b.textContent = 'Exit game'; b.classList.remove('go'); delete b.dataset.sure; }; b.onblur = calm; b.onclick = () => { if (b.dataset.sure) return app.quit(); b.dataset.sure = 1; b.classList.add('go'); b.textContent = 'Exit and lose this flight?'; }; } return b; };
  const settings = document.querySelector('#contents [data-sheet=settings]')?.closest('.entry'); if (settings) { settings.classList.add('two'); settings.append(exit('exit', '')); const say = settings.querySelector('span'); if (say) say.hidden = true; settings.closest('.part')?.classList.add('foot'); } else row.append(exit('exit', 'quiet'));
  document.querySelector('#pause .home')?.after(exit('exitpause', '', true));
  const afoot = () => { const b = document.getElementById('fback'); if (b && !document.getElementById('exitfoot')) b.after(exit('exitfoot', b.className)); }; new MutationObserver(afoot).observe(document.body, { attributes: true, attributeFilter: ['data-mode'], childList: true }); afoot();      // the airfield's own pause page is made when you first walk there
  // A new version: above the contents of the front page, on the pause page and on the pages after a flight. Never over a flight, and never by itself
  const strips = []; const strip = (at, put, flight) => {
    if (!at) return; const d = el('div', '', 'appnews'), text = el('p'), bar = el('progress'), b = el('button', '', 'go'); let sure = false, gone = false, now = {}; bar.max = 100; bar.setAttribute('aria-label', 'Fetched so far'); d.append(text, bar, b); at[put](d);
    const draw = u => { now = u; d.hidden = !/^(fetching|waiting|ready)$/.test(u.phase); b.hidden = u.phase !== 'ready'; text.hidden = !b.hidden; bar.hidden = u.phase !== 'fetching'; bar.value = u.got || 0; text.textContent = u.phase === 'fetching' ? `Getting version ${u.version}: ${u.got || 0}%` : `Version ${u.version} is out. It is fetched when you are not flying.`; b.textContent = gone ? 'Restarting. The game comes back by itself.' : sure ? 'Restart and lose this flight?' : `Restart with version ${u.version}, a few seconds`; };
    b.onblur = () => { sure = false; draw(now); }; b.onclick = () => { if (flight && !sure) { sure = true; return draw(now); } gone = b.disabled = true; draw(now); app.update(); }; strips.push(draw);
  };
  strip(document.getElementById('campaign'), 'before'); strip(document.getElementById('pause'), 'append', true); for (const id of ['debrief', 'end', 'report']) strip(document.getElementById(id), 'append');
  const style = el('style', '.appnews{margin:14px 0}.appnews[hidden],.appnews>[hidden]{display:none}.appnews p{margin:0 0 6px;font-weight:700}.appnews progress{display:block;width:100%;height:10px;accent-color:#a3271b}.appnews button{width:100%;font-size:18px}@media(min-width:901px){#contents .part.foot{position:sticky;bottom:-18px;margin-bottom:-18px;padding-bottom:18px;background:var(--grain,none) var(--cover);z-index:1}}'); document.head.append(style);
  const NEWS = { current: () => 'This is the newest version.', fetching: u => `Getting version ${u.version}: ${u.got || 0}%.`, waiting: u => `Version ${u.version} will be fetched when you are not flying.`, ready: u => `Version ${u.version} is ready and goes in when you quit.`, unreached: () => 'Could not look for a newer version. The game does not need the internet.', off: () => '' };
  function show(s) {
    now = s; full.textContent = s.full ? 'Window' : 'Full screen'; auto.textContent = s.auto ? 'Updates: automatic' : 'Updates: off'; const u = s.update || { phase: 'off' };
    say.textContent = (s.ground ? `Measured ground from ${s.ground}.` : 'Modelled ground. If you have the measured ground, pick its folder.') + ' F11 switches full screen.'; told.textContent = `Version ${s.version}. ${NEWS[u.phase]?.(u) || ''}`; for (const draw of strips) draw(u);
  }
  addEventListener('resize', async () => show(await app.state())); app.onNews(show); box.append(row, say, told); (document.getElementById('appslot') || menu).append(box); app.state().then(show);
  const slow = document.getElementById('slowcard'); if (slow) slow.textContent = 'Your graphics card is not being used, so flying will be choppy. Install the newest driver for it, then start the game again.';
}
