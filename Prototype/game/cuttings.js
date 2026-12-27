// "Cuttings from home": what American papers printed about the squadron, weeks old by the time it reached France.
//   on, head, from, url: as the Library of Congress lists them in its guide to the Lafayette Escadrille in Chronicling America
//   (https://guides.loc.gov/chronicling-america-lafayette-escadrille/selected-articles). We could read that list but not the pages themselves,
//   so `text` never says what an article says: it is from the squadron's history, with the sources in lafayette.js, and the page tells the reader so.
//   cable: news that came by telegraph and was not weeks old. These two were read in the paper itself, as in news.js
const LOC = (sn, on) => `https://www.loc.gov/resource/${sn}/${on}/ed-1/`, item = (on, head, text, paper, sn) => ({ on, head, text, from: `${paper}, ${+on.slice(8)} ${MONTH[+on.slice(5, 7)]} ${on.slice(0, 4)}`, url: LOC(sn, on) });
const MONTH = { 4: 'April', 6: 'June', 7: 'July', 8: 'August', 10: 'October', 11: 'November' }, PP = 'https://paperspast.natlib.govt.nz/newspapers/';
export const CUTTINGS = [
  item('1916-04-24', 'Americans Have Flying Squadron In French Army', 'The squadron came together at Luxeuil on 20 April 1916, four days before this was printed. Its Nieuports arrived on 1 May.', 'El Paso Herald', 'sn88084272'),
  item('1916-07-25', 'Yankee Fliers Fool Enemy by Diving into Cloud Bank', 'That July the squadron was at Bar-le-Duc and flew over Verdun. Lufbery had not yet scored: his first came on the 30th.', 'New York Tribune', 'sn83030214'),
  item('1916-10-16', 'Norman Prince Dies Of Wounds', 'Prince died on 15 October, three days after he caught a cable at Corcieux. He had worked for an American squadron since before there was one.', 'New York Tribune', 'sn83030214'),
  item('1916-11-04', 'Defends American Aviators in France', 'The United States was still neutral. In December the squadron was given a new name, after Germany had objected to the old one.', 'Washington Times', 'sn84026749'),
  { on: '1917-04-06', cable: true, head: 'America’s war action', text: 'Mr. Wilson signed the declaration of war on Good Friday. German shipping in American ports has been seized.', from: 'Kaipara and Waitemata Echo, 12 April 1917', url: PP + 'KWE19170412.2.18' },
  { on: '1917-04-04', cable: true, head: 'America at war', text: 'The Senate in Washington passes the resolution that a state of war exists with Germany, by 82 votes to 6.', from: 'The Press, Christchurch, 7 April 1917', url: PP + 'CHP19170407.2.58' },
  item('1917-06-07', 'American Air Men cited For Bravery', 'The squadron had just left Ham for Chaudun, on the Aisne. De Laage had been dead for two weeks.', 'Washington Times', 'sn84026749'),
  item('1917-06-23', 'Four More Americans Join Fliers In France', 'By now many more had volunteered than one squadron could hold. Most of them flew with ordinary French squadrons.', 'Evening Public Ledger', 'sn83045211'),
  item('1917-07-28', 'Lafayette Flyers Angry at U.S. For Treatment During the War', 'Their country had been at war for almost four months, and they were still in French uniform. That lasted until February 1918.', 'El Paso Herald', 'sn88084272'),
  item('1917-08-09', 'American Hero of Air', 'The squadron was at Saint-Pol-sur-Mer, on the coast, and moved to Senard, near Verdun, on 11 August.', 'Hopkinsville Kentuckian', 'sn86069395'),
  item('1917-08-22', 'U.S. Aviators In Great Raids', 'Four days earlier Harold Willis had been brought down on the raid on Dun, the first of the squadron to be taken prisoner.', 'Hartford Herald', 'sn84037890'),
];
