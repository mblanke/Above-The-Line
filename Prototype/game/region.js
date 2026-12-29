// Which front the game is flying over. It is chosen once, when the page loads, from the part of the address after the #:
// #arras-<line> for Arras at one of the times in when.js, #flanders or #flanders/<flight> for Flanders in the summer of 1917, #somme-<line>/<flight> for the Somme in 1916 and 1918,
// #verdun-<line>/<flight> for Verdun in 1916.
// Changing front loads the page again (travel). Without a line it is the one your campaign was last flown over, and for a new player the eve of the battle of Arras.
// The workers get the same # on their own address; tests without a page set ATL_FRONT.
import { quit } from './pieces.js';
import { WHEN } from './flanders/when.js';
import { FIRST, known } from './when.js';
import { LINES, WHEN as THEN } from './somme/when.js';
import { LINES as VERDUNS, WHEN as ALORS } from './verdun/when.js';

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
const [name, asked = '', now = ''] = mark.split('/'),
  [where, year] = name.split('-');
export const FLANDERS = where === 'flanders',
  SOMME = where === 'somme',
  VERDUN = where === 'verdun';
// Up on the map is north, except at Verdun. There the French stood in the south, and the game needs every front to run down the map with the Allies on the left.
// So that map is turned, and this is what a true bearing needs added, in radians, to be a bearing in the game. The sun, the stars, the compass and the words for directions ask for it
export const TURN = VERDUN ? (66 * Math.PI) / 180 : 0;
// The flight that was picked on the other front, and whether it is to start as soon as the page is ready. Over Arras: the button of the menu that was pressed
export const FLIGHT = asked,
  GO = now === 'go';
// The line moved in August and September of 1917, and far more on the Somme: each flight there says on which it is flown. Over Arras the date of the mission says it
const LAST = 'atl-line',
  last = () => {
    try {
      return localStorage.getItem(LAST) || '';
    } catch {
      return '';
    }
  };
const arras = [name.replace(/^arras-/, ''), last()].find(known) || FIRST;
export const LINE = FLANDERS
  ? WHEN[asked] || 'july'
  : SOMME
    ? LINES.includes(year)
      ? year
      : THEN[asked] || LINES[0]
    : VERDUN
      ? VERDUNS.includes(year)
        ? year
        : ALORS[asked] || VERDUNS[0]
      : arras;
// Is it another ground than that of Arras?
export const ABROAD = FLANDERS || SOMME || VERDUN;
// The name of the ground that is loaded, the first part of the address
export const FRONT = FLANDERS ? 'flanders' : SOMME ? 'somme-' + LINE : VERDUN ? 'verdun-' + LINE : 'arras-' + arras;
export const HASH = '#' + FRONT + (ABROAD ? '/' + asked : '');
// Which address holds the measured ground of this front, and its houses
export const GROUND = FLANDERS ? 'ground-flanders/' : SOMME ? 'ground-somme/' : VERDUN ? 'ground-verdun/' : 'ground/',
  HOUSES = (FLANDERS ? 'flanders/' : SOMME ? 'somme/' : VERDUN ? 'verdun/' : '') + 'houses.json';
// Is this flight already on the ground that is loaded?
export const here = id => FLANDERS && (WHEN[id] || 'july') === LINE;
export function travel(to, id = '', start = false) {
  const l = globalThis.location;
  if (known(to.replace(/^arras-/, '')))
    try {
      localStorage.setItem(LAST, to.replace(/^arras-/, ''));
    } catch {} // no storage: the next visit begins with April 1917
  l.hash = [to, id, start ? 'go' : ''].filter(Boolean).join('/');
  keep(l.hash.slice(1));
  quit();
  l.reload(); // at once, inside the click: whatever waits even a moment waits for the next pictures and for the graphics card, which took 4 s. The new page puts up its own dark page (index.html)
}
// Is it a front with the fields of high summer, so that its trees are in leaf? The summer lines round Arras have the ground of April
export const SUMMER = FLANDERS || ['somme-july16', 'somme-aug16', 'somme-sept16', 'somme-1918aug', 'verdun-july16'].includes(FRONT);
// The order has been carried out: loading the page again must not start the flight again
export function arrived() {
  const at = ABROAD ? FRONT + (asked ? '/' + asked : '') : '';
  keep(at || FRONT);
  globalThis.history?.replaceState(null, '', globalThis.location.pathname + globalThis.location.search + (at && '#' + at));
}
