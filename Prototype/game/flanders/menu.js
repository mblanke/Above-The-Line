// The page of the menu with the other fronts, Flanders and the Somme, and what the rest of the menu does while one of them is loaded: everything that belongs to Arras goes back there first
import { FLANDERS, SOMME, VERDUN, ABROAD, LINE, FLIGHT, GO, arrived, here, travel } from '../region.js';
import { FLIGHTS, ORDER } from './flights.js';
import { SOMME as ON_SOMME, ORDER as SOMMES } from '../somme/flights.js';
import { WHEN as THEN } from '../somme/when.js';

const $ = id => document.getElementById(id);
// These need the ground round Arras
const ARRAS = ['school', 'famous', 'raids', 'jobs', 'friend'];

// el: makes an element. tell: shows the card of a flight. go: starts it. free: a flight with no enemy. leave: covers the screen with these words while the page loads again. ahead: makes ready what it can of flanders or verdun
export function flandersMenu({ el, tell, go, free, leave, ahead }) {
  const away = (...to) => {
      leave(to[0].startsWith('somme') ? 'The Somme' : to[0].startsWith('verdun') ? 'Verdun' : to[0].startsWith('arras') ? 'Arras' : 'Flanders');
      setTimeout(() => travel(...to), 60);
    },
    fly = id => (here(id) ? go(id) : away('flanders', id, true)),
    somme = id => tell(id, () => (SOMME && THEN[id] === LINE ? go(id) : away('somme-' + THEN[id], id, true))),
    card = (id, f, press, to) => {
      const b = el('button');
      b.append(el('b', f.title), el('span', `${f.date}, ${f.where}. You fly the ${f.mine.replace(/^Red/, 'red')}.`));
      b.onclick = press;
      $(to).append(b);
    };
  for (const id of ORDER)
    card(
      id,
      FLIGHTS[id],
      () => {
        if (!ABROAD) ahead('flanders');
        tell(id, () => fly(id));
      },
      'flights',
    );
  for (const id of SOMMES) card(id, ON_SOMME[id], () => somme(id), 'sommeflights');
  $('overflanders').onclick = () => (FLANDERS ? free() : away('flanders', 'free', true));
  for (const [id, line] of [
    ['oversomme', 'july16'],
    ['oversomme18', '1918'],
  ])
    $(id).onclick = () => (SOMME && LINE === line ? free() : away('somme-' + line, 'free', true));
  for (const [id, line] of [
    ['oververdun16', 'feb16'],
    ['oververdun', 'july16'],
  ])
    $(id).onclick = () => (VERDUN && LINE === line ? free() : away('verdun-' + line, 'free', true));
  // whoever opens this page may be on the way to Verdun
  if (!VERDUN) for (const b of document.querySelectorAll('[data-sheet=flanders]')) b.addEventListener('click', () => ahead('verdun'));
  $('toarras').onclick = () => away('arras');
  $('toarras').hidden = !ABROAD;
  if (ABROAD) {
    document.querySelector('#cover .place').textContent = VERDUN ? `Over Verdun, ${{ feb16: 'February 1916', apr16: 'spring 1916', july16: 'summer 1916', nov16: 'autumn 1916' }[LINE] || 'December 1916'}` : SOMME ? `Over the Somme, ${{ july16: 'before July 1916', aug16: 'August 1916', sept16: 'September 1916', nov16: 'autumn 1916', 1918: 'spring 1918' }[LINE] || 'August 1918'}` : 'Over Flanders, summer 1917';
    document.querySelector('#contents').addEventListener(
      'click',
      e => {
        const b = e.target.closest('button'),
          sheet = b?.dataset.sheet;
        if (!ARRAS.includes(sheet)) return;
        e.stopImmediatePropagation();
        away('arras', sheet);
      },
      true,
    );
  }
  // What was asked for before the page loaded again. open: opens a page of the menu
  return {
    somme,
    away,
    land(open) {
      if (!FLIGHT) return arrived();
      arrived();
      if (FLIGHT === 'camp') return $('camp').click();
      if (!ABROAD) return ARRAS.includes(FLIGHT) && open(FLIGHT);
      if (GO && FLIGHT === 'free') return free();
      if (!VERDUN && (SOMME ? ON_SOMME : FLIGHTS)[FLIGHT] && GO) return go(FLIGHT);
      open('flanders');
    },
  };
}
