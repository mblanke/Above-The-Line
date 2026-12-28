// Which front the game is flying over. It is chosen once, when the page loads, from the part of the address after the #:
// nothing for Arras in April 1917, #flanders or #flanders/<flight> for Flanders in the summer of 1917. Changing front loads the page again (travel).
// The ground worker gets the same # on its own address; tests without a page set ATL_FRONT.
import { WHEN } from './flanders/when.js';

const mark = (globalThis.location?.hash || '').slice(1) || globalThis.process?.env?.ATL_FRONT || '';
const [name, flight = ''] = mark.split('/');
export const FLANDERS = name === 'flanders';
// The flight that was picked on the other front and is to open when the page is ready
export const FLIGHT = flight;
// The line moved in August and September: each flight says on which of the two it is flown
export const LINE = WHEN[flight] || 'july';
export const FRONT = FLANDERS ? 'flanders' : 'arras';
export const HASH = FLANDERS ? '#' + mark : '';
// Which address holds the measured ground of this front
export const GROUND = FLANDERS ? 'ground-flanders/' : 'ground/';
// Is this flight already on the ground that is loaded?
export const here = id => FLANDERS && (WHEN[id] || 'july') === LINE;
export function travel(to, id = '') {
  const l = globalThis.location, was = l.hash;
  l.hash = to === 'flanders' ? `flanders${id ? '/' + id : ''}` : '';
  if (l.hash === was) return false;
  l.reload();
  return true;
}
