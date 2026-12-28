// Which front the game is flying over. It is chosen once, when the page loads, from the part of the address after the #:
// nothing for Arras in April 1917, #flanders or #flanders/<flight> for Flanders in the summer of 1917. Changing front loads the page again (travel).
// The workers get the same # on their own address; tests without a page set ATL_FRONT.
import { WHEN } from './flanders/when.js';

// Where the page was asked to go is also kept for as long as the tab is open, for places that load the game without its address
const KEPT = 'atl-front',
  keep = v => {
    try {
      sessionStorage.setItem(KEPT, v);
    } catch {} // no storage: the address alone has to do
  },
  kept = () => {
    try {
      return sessionStorage.getItem(KEPT) || '';
    } catch {
      return '';
    }
  };
const mark = (globalThis.location?.hash || '').slice(1) || kept() || globalThis.process?.env?.ATL_FRONT || '';
const [name, asked = '', now = ''] = mark.split('/');
export const FLANDERS = name === 'flanders';
// The flight that was picked on the other front, and whether it is to start as soon as the page is ready. Over Arras: the button of the menu that was pressed
export const FLIGHT = asked,
  GO = now === 'go';
// The line moved in August and September: each flight says on which of the two it is flown
export const LINE = (FLANDERS && WHEN[asked]) || 'july';
export const HASH = FLANDERS ? '#flanders/' + asked : '';
// Which address holds the measured ground of this front
export const GROUND = FLANDERS ? 'ground-flanders/' : 'ground/';
// Is this flight already on the ground that is loaded?
export const here = id => FLANDERS && (WHEN[id] || 'july') === LINE;
export function travel(to, id = '', start = false) {
  const l = globalThis.location;
  l.hash = [to, id, start ? 'go' : ''].filter(Boolean).join('/');
  keep(l.hash.slice(1));
  l.reload();
}
// The order has been carried out: loading the page again must not start the flight again
export function arrived() {
  const at = FLANDERS ? 'flanders' + (asked ? '/' + asked : '') : '';
  keep(at);
  globalThis.history?.replaceState(null, '', globalThis.location.pathname + globalThis.location.search + (at && '#' + at));
}
