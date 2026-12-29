// Which front line each day at Verdun is flown over. It stands by itself because region.js needs it before anything else is loaded. Sources and guesses: docs/verdun.md
export const LINES = ['feb16', 'apr16', 'july16', 'nov16', 'dec16'];
// The free flight over it, from the page of the menu with the other fronts
export const WHEN = { free: 'july16' };
// The first day on which each line is used, as year month day in one number
const FROM = [
  ['feb16', 0], // before the attack of 21 February 1916. The weeks of the great retreat are flown over the next one
  ['apr16', 19160226], // Fort Douaumont and the Woëvre plain lost, the Mort-Homme still French
  ['july16', 19160608], // Fort Vaux, Thiaumont and Fleury lost
  ['nov16', 19161024], // the two forts retaken
  ['dec16', 19161215], // Louvemont and Bezonvaux retaken
];
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
export const lineAt = date => {
  const m = /(\d+) (\w+) (\d{4})/.exec(date || ''),
    t = m ? +m[3] * 10000 + (MONTHS.indexOf(m[2]) + 1) * 100 + +m[1] : 0;
  return FROM.findLast(l => l[1] <= t)[0];
};
// The campaigns that fought here, and the days they were somewhere else
const HERE = { n23: true };
export const verdunFor = (campaign, mission, date) => (HERE[campaign] ? 'verdun-' + lineAt(date) : '');
