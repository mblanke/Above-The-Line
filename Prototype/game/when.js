// Which front a day of the war is flown over. The line near Arras is drawn as it ran in seven stretches of time (artois.js); this file only knows the dates.
// It stands by itself because region.js needs it before anything else is loaded. Sources and guesses: docs/front.md
import { sommeFor } from './somme/when.js';
import { verdunFor } from './verdun/when.js';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// The first day of each line, as year month day in one number
export const LINES = [
  ['1915', 0], // before the battle of Loos
  ['1916', 19150926], // after it, until the Germans went back to the Hindenburg Line
  ['april', 19170318], // the eve of the battle of Arras
  ['after', 19170412], // once Monchy, Vimy and Bailleul were taken
  ['summer', 19170504], // when that battle had died down
  ['spring18', 19180323], // after the German offensive
  ['autumn18', 19180826], // after the Drocourt to Quéant line was broken
];
export const FIRST = 'april';
export const known = line => LINES.some(l => l[0] === line);
// '14 April 1917', 'Late April 1917', 'Before 5 January 1916, afternoon'. A month alone counts as its middle
export function stamp(date) {
  const m = String(date || '').match(
    /(?:(\d+) |(late|early) )?(January|February|March|April|May|June|July|August|September|October|November|December) (19\d\d)/i,
  );
  if (!m) return null;
  const day = m[1] ? +m[1] : /late/i.test(m[2] || '') ? 25 : /early/i.test(m[2] || '') ? 5 : 15;
  return +m[4] * 10000 + (MONTHS.findIndex(q => q.toLowerCase() === m[3].toLowerCase()) + 1) * 100 + day;
}
export function lineOf(date) {
  const t = stamp(date);
  return t == null ? FIRST : LINES.findLast(l => l[1] <= t)[0];
}
// The first part of the address (region.js) for one flight of a campaign: the Somme if it happened there (somme/when.js), Verdun (verdun/when.js), and else Arras as it stood that day.
// The long war is made up and moves its own front, so it stays on the line it was written for
export const frontFor = (C, d) => sommeFor(C.id, d.id) || verdunFor(C.id, d.id, d.date) || 'arras-' + (C.endless ? FIRST : lineOf(d.date));
