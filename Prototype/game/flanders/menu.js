// The Flanders page of the menu, and what the rest of the menu does while that front is loaded: everything that belongs to Arras goes back there first
import { FLANDERS, FLIGHT, GO, arrived, here, travel } from '../region.js';
import { FLIGHTS, ORDER } from './flights.js';
import { WHEN } from './when.js';

const $ = id => document.getElementById(id);
// These need the ground round Arras
const ARRAS = ['school', 'famous', 'raids', 'jobs'];

// el: makes an element. tell: shows the card of a flight. go: starts it. free: a flight with no enemy. leave: covers the screen with these words while the page loads again. ahead: makes ready what it can of that front, with its line of july or september
export function flandersMenu({ el, tell, go, free, leave, ahead }) {
  const away = (...to) => {
      leave(to[0] === 'arras' ? 'Arras' : 'Flanders');
      setTimeout(() => travel(...to), 60);
    },
    fly = id => (here(id) ? go(id) : away('flanders', id, true));
  for (const id of ORDER) {
    const f = FLIGHTS[id],
      b = el('button');
    b.append(el('b', f.title), el('span', `${f.date}, ${f.where}. You fly the ${f.mine.replace(/^Red/, 'red')}.`));
    b.onclick = () => {
      if (!FLANDERS) ahead(WHEN[id]);
      tell(id, () => fly(id));
    };
    $('flights').append(b);
  }
  $('overflanders').onclick = () => (FLANDERS ? free() : away('flanders', 'free', true));
  $('toarras').onclick = () => away('arras');
  $('toarras').hidden = !FLANDERS;
  if (!FLANDERS) document.querySelector('[data-sheet=flanders]').addEventListener('click', () => ahead('july'));
  if (FLANDERS) {
    document.querySelector('#cover .place').textContent = 'Over Flanders, summer 1917';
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
    $('camp').addEventListener(
      'click',
      e => {
        e.stopImmediatePropagation();
        away('arras', 'camp');
      },
      true,
    );
  }
  // What was asked for before the page loaded again. open: opens a page of the menu
  return open => {
    if (!FLIGHT) return arrived();
    arrived();
    if (!FLANDERS) return FLIGHT === 'camp' ? $('camp').click() : ARRAS.includes(FLIGHT) && open(FLIGHT);
    if (GO && FLIGHT === 'free') return free();
    if (FLIGHTS[FLIGHT] && GO) return go(FLIGHT);
    open('flanders');
  };
}
