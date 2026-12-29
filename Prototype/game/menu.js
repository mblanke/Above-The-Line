// The first page and the sheets it opens. What the choices do is in game.js; this only opens pages and says what is chosen.
import { strip, keyboard, list, listen, OTHERS } from './controls.js';
import { levelName } from './level.js';
const $ = id => document.getElementById(id);

export function setupMenu({ opt, touch, save, name, say }) {
  const buttons = [...document.querySelectorAll('#contents [data-sheet]')], pages = [...document.querySelectorAll('#sheet [data-page]')], sheet = $('sheet'); let from = null, on = null;
  const open = (id, focus = true) => {
    from = document.activeElement?.closest?.('#contents') ? document.activeElement : from; on = id; sheet.hidden = !id; for (const p of pages) p.hidden = p.dataset.page !== id; for (const b of buttons) b.setAttribute('aria-expanded', b.dataset.sheet === id || !!id && (b.dataset.also || '').split(' ').includes(id)); sheet.scrollTop = 0;
    if (id && focus) (pages.find(p => p.dataset.page === id).querySelector('input:checked,input[type=text],button') || $('shut')).focus({ preventScroll: true }); if (id && innerWidth <= 900 && focus) sheet.scrollIntoView({ block: 'start' });
  };
  const shut = () => { if (!on) return false; if (on === 'controls' && !opt.seenKeys) { opt.seenKeys = 1; save(); } open(null); (from || $('camp')).focus({ preventScroll: true }); return true; };
  for (const b of buttons) b.onclick = () => b.getAttribute('aria-expanded') === 'true' ? shut() : open(b.dataset.sheet);
  // the four kinds of single mission are one entry on the cover, and turn like pages of one book
  for (const b of document.querySelectorAll('.kinds [data-sheet]')) b.onclick = () => { open(b.dataset.sheet, false); document.querySelector(`[data-page=${b.dataset.sheet}] .kinds [aria-current]`).focus({ preventScroll: true }); }; $('shut').onclick = shut; for (const b of document.querySelectorAll('[data-press]')) b.onclick = () => $(b.dataset.press).click();
  addEventListener('keydown', e => { if (e.code === 'Escape' && document.body.dataset.mode === 'menu' && shut()) e.preventDefault(); });

  // the keyboard is drawn on the Controls page, on the pause screen and on the card the briefing opens
  listen(); const others = [...document.querySelectorAll('.kbdhere')];
  const whole = c => { const l = list(c, true); if (c === 'stick') l.classList.add('pads'); return l; };
  const board = () => { $('keys').replaceChildren(...strip(opt.control)); const c = opt.control, keys = c === 'keys', make = () => keys || !touch ? keyboard() : list(c); $('board').replaceChildren(...(keys ? [keyboard()] : [list(c)])); const l = keys ? list() : null; if (l) l.classList.add('three'); $('keylist').replaceChildren(...(l ? [l] : [])); $('trykeys').hidden = !keys; for (const o of others) o.replaceChildren(...(keys ? [] : [whole(c)]), ...(c === 'touch' ? [] : [make()])); };
  const words = () => {
    const one = id => document.querySelector(`#${id} input[value="${CSS.escape(String(opt[id]))}"]+span`)?.textContent || '', who = name(); document.body.dataset.side = { jasta: 'C', circus: 'C', fa62: 'C', longC: 'C', lafayette: 'F', n23: 'F' }[opt.side] || 'A';
    say($('say-pilot'), opt.side === 'jasta' || opt.side === 'circus' ? `${who}, ${one('mark').toLowerCase()} ${opt.side === 'jasta' ? 'nose' : 'tail'}` : who); say($('say-fight'), `${one('mine')}, ${one('size')}`); say($('say-free'), one('mine')); say($('say-control'), one('control')); say($('say-level'), levelName(opt)); say($('say-detail'), `Sound, ${one('detail').toLowerCase()} detail`);
  };
  board(); for (const id of ['side', 'mark', 'mine', 'size', 'skill', 'control', 'detail', 'who']) $(id).addEventListener('change', () => { words(); if (id === 'control') board(); });
  if (!opt.seenKeys && !touch && innerWidth > 900) open('controls', false);                       // the first time, the keys are already on the table
  grain(); return { open, shut, words, board };
}
// The tooth of the paper, made once: a small tile of faint fibres
function grain() {
  const c = document.createElement('canvas'), S = c.width = c.height = 256, g = c.getContext('2d'), d = g.createImageData(S, S); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = 70; d.data[i + 1] = 50; d.data[i + 2] = 20; d.data[i + 3] = v * v * 26; } g.putImageData(d, 0, 0);
  for (let i = 0; i < 90; i++) { const x = Math.random() * S, y = Math.random() * S, a = Math.random() * 7; g.strokeStyle = i % 3 ? '#5a40181c' : '#fffbe830'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } document.body.style.setProperty('--grain', `url(${c.toDataURL()})`);
}
