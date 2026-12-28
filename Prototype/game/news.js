// The newspaper between two missions. The news is real: every item names the paper that printed it and links to it. Only "From the squadron" is the game's.
//   on: the date of the dispatch (not of the paper, which was often a day or two later)   head: the printed words, except the three German items without `en` and three from The Spectator
//   (Zeppelins over East Anglia and Kent, Twenty aeroplanes over the Essex coast, Canadians take Hill 70), whose headline is ours
//   en: what a German line says in English   text: the substance, in our words
// source_ref is `from` and `url`. British items come from New Zealand papers, which printed the London cables: Papers Past, National Library of New Zealand.
// From May 1917 they come from The Spectator of London: its archive shows the opening lines of each note, and those are what was read.
// Days without a source have no paper.
// German items are the daily army report and home news in Karlsruhe papers: Badische Landesbibliothek. All were read through the libraries' machine
// reading of the page, with obvious misreadings of single letters put right, and have not been compared with the page itself.
// No graphics here, so tests can use it.
// 1915, 1916 and the German side of 1918 are in earlynews.js.
import { CUTTINGS } from './cuttings.js';
import { EARLY_A, EARLY_C } from './earlynews.js';
const PP = 'https://paperspast.natlib.govt.nz/newspapers/', KA = 'https://digital.blb-karlsruhe.de/download/pdf/', SP = 'https://archive.spectator.co.uk/issue/';
const item = (on, head, text, from, url, en) => ({ on, head, text, from, url, en });

export const NEWS = {
  A: [
    item('1917-03-31', 'Several villages captured', 'The infantry is in contact with the new German line. Sir Douglas Haig reports Heudicourt, Vermand, Soyécourt and Hervilly taken.', 'Dominion, 2 April 1917', PP + 'DOM19170402.2.19.2'),
    item('1917-03-31', 'No doubt about the German retreat', 'Sir William Robertson lets it be known that the enemy went back because he was forced to.', 'Dominion, 2 April 1917', PP + 'DOM19170402.2.19.2'),
    item('1917-04-03', 'Severe aerial fights', '“Eight German aeroplanes were brought down, but six of ours are missing.”', 'Taranaki Daily News, 5 April 1917', PP + 'TDN19170405.2.31'),
    item('1917-04-03', 'British line now straight', 'Hénin-sur-Cojeul and Maissemy are taken. The new German line runs from Beaurains to St. Quentin and is being strongly fortified.', 'Taranaki Daily News, 5 April 1917', PP + 'TDN19170405.2.31'),
    item('1917-04-04', 'America at war', 'The Senate in Washington passes the resolution that a state of war exists with Germany, by 82 votes to 6.', 'The Press, Christchurch, 7 April 1917', PP + 'CHP19170407.2.58'),
    item('1917-04-07', 'Intense air fighting in the West', 'In two days 1,700 photographs were taken and seventeen bomb raids carried out. Twenty-eight of our machines are missing. Fifteen of the enemy were seen to crash.', 'Dominion, 10 April 1917', PP + 'DOM19170410.2.27'),
    item('1917-04-06', 'America’s war action', 'Mr. Wilson signed the declaration of war on Good Friday. German shipping in American ports has been seized.', 'Kaipara and Waitemata Echo, 12 April 1917', PP + 'KWE19170412.2.18'),
    item('1917-04-08', 'Heavy air work. Britain not outclassed', 'Stories that the enemy has the better aeroplanes are called unfounded. Losses are heavy, it is said, because our airmen do so much reconnaissance.', 'The Press, Christchurch, 10 April 1917', PP + 'CHP19170410.2.54'),
    item('1917-04-08', 'The decisive battle may begin this week', 'So many fights in the air on Friday are taken in London as a sign that something large is about to start.', 'The Press, Christchurch, 10 April 1917', PP + 'CHP19170410.2.54'),
    item('1917-04-11', 'Greatest British victory. Canadians the heroes of the day', 'Vimy Ridge is ours. More than 11,000 prisoners and 100 guns have been taken, and the line stands five miles east of Arras.', 'The Press, Christchurch, 12 April 1917', PP + 'CHP19170412.2.47'),
    item('1917-04-11', 'Arras completely relieved', 'Monchy-le-Preux and its heights are taken. “Experts pronounce the capture of the Vimy Ridge as the greatest British victory so far.”', 'Taihape Daily Times, 12 April 1917', PP + 'TAIDT19170412.2.19.3'),
    item('1917-04-13', 'Further retreat', 'Bailleul, Willerval, Vimy, Givenchy and Angres are occupied. Five hostile aeroplanes were brought down on Friday. Three of ours are missing.', 'Hokitika Guardian, 16 April 1917', PP + 'HOG19170416.2.2'),
    item('1917-04-10', 'Tanks work in battalions', 'New inventions are credited with a share in the success at Arras. In Champagne the enemy is shelling Rheims, and its people may have to leave.', 'The Press, Christchurch, 12 April 1917', PP + 'CHP19170412.2.47'),
    item('1917-04-17', 'France strikes hard. Ten thousand prisoners already counted', 'The French have attacked on 25 miles of front between Soissons and Rheims. Heavy rain is slowing the work at Arras.', 'Dominion, 18 April 1917', PP + 'DOM19170418.2.44'),
    item('1917-04-18', '125,000 workers on strike', 'Berlin factories closed after the bread ration was cut. Work is said to have started again except in the metal trades.', 'Taihape Daily Times, 19 April 1917', PP + 'TAIDT19170419.2.15.3'),
    item('1917-04-22', 'Prussians rush lifeboats', 'Two ships bringing wounded home, the Donegal and the Lanfranc, were torpedoed without warning on the evening of the 17th. One carried German wounded too.', 'Mataura Ensign, 24 April 1917', PP + 'ME19170424.2.18'),
    item('1917-04-25', 'A titanic struggle', 'Air fighting on Monday was heavier than on any day before: fifteen German machines destroyed and twenty-four driven down, for two of ours missing.', 'Taihape Daily Times, 27 April 1917', PP + 'TAIDT19170427.2.3'),
    item('1917-04-28', 'Aeroplane activity', 'Seven German aeroplanes brought down and six more driven down. Six of ours are missing.', 'Taranaki Daily News, 30 April 1917', PP + 'TDN19170430.2.19.13'),
    item('1917-04-24', 'Exceptionally fierce', 'Seven German divisions were met between Croisilles and Gavrelle. More than 2,000 prisoners since Monday morning.', 'Taranaki Daily News, 26 April 1917', PP + 'TDN19170426.2.25.6'),
    // The Spectator, London, a weekly: `head` is the opening of its own note, `on` the Saturday it came out
    item('1917-05-12', 'The news from the Western front', '“A continuous pounding of the German line.” On two days running the enemy steadily counter-attacked everything we had won.', 'The Spectator, London, 12 May 1917', SP + '12th-may-1917'),
    item('1917-05-12', 'We have to congratulate the French', 'They have had “splendid successes” around Laon and in Champagne.', 'The Spectator, London, 12 May 1917', SP + '12th-may-1917'),
    item('1917-05-19', 'On Friday week the Germans attacked three times', 'It was between Lens and Vimy, all within a few hours. The week has been one long record of counter-attacks.', 'The Spectator, London, 19 May 1917', SP + '19th-may-1917'),
    item('1917-05-26', 'On the Western front nothing startling has happened', 'Bullecourt is now wholly in British hands, and has been held against every attack.', 'The Spectator, London, 26 May 1917', SP + '26th-may-1917'),
    item('1917-06-16', 'This was the first raid by aeroplanes to reach London', 'It came by daylight on Wednesday, at half past eleven, and lasted a quarter of an hour. 97 people were killed and 439 injured.', 'The Spectator, London, 16 June 1917', SP + '16th-june-1917'),
    item('1917-06-16', 'The Ypres Salient ceased to exist', 'That was the first result of Messines. General Plumer’s attack opened at about three in the morning with “a gigantic system of mines.”', 'The Spectator, London, 16 June 1917', SP + '16th-june-1917'),
    item('1917-06-23', 'Zeppelins over East Anglia and Kent', 'Two people were killed and sixteen injured in Kent early on Sunday. Gunfire drove off the airship on the East Coast. Many now ask for German towns to be bombed in return.', 'The Spectator, London, 23 June 1917', SP + '23rd-june-1917'),
    item('1917-08-04', 'Our aeroplanes played a great part in the victory', 'Sir Douglas Haig attacked at Ypres on Tuesday. On the Friday and Saturday before it our airmen destroyed thirty-one enemy aeroplanes.', 'The Spectator, London, 4 August 1917', SP + '4th-august-1917'),
    item('1917-08-18', 'Twenty aeroplanes over the Essex coast', 'They were bound for London on Sunday afternoon, met many of our own machines, and turned back.', 'The Spectator, London, 18 August 1917', SP + '18th-august-1917'),
    item('1917-08-18', 'Canadians take Hill 70', 'A second battle at Loos began on Wednesday with their success. At Ypres, Westhoek village and its ridge are ours.', 'The Spectator, London, 18 August 1917', SP + '18th-august-1917'),
    item('1918-08-24', 'On Wednesday Sir Julian Byng … began an attack', 'The Third Army went forward on ten miles of front, from the Ancre to Moyenneville.', 'The Spectator, London, 24 August 1918', SP + '24th-august-1918'),
    item('1918-08-24', 'The battle of the Somme has continued', 'The enemy “has vainly tried by violent counter-attacks” to stop it. Frankfort has been raided from the air.', 'The Spectator, London, 24 August 1918', SP + '24th-august-1918'),
    item('1918-08-31', 'The tide of victory continued to flow', 'Albert is cleared, and our troops hold the high ground to the south-east of it.', 'The Spectator, London, 31 August 1918', SP + '31st-august-1918'),
    item('1918-08-31', 'North of the Scarpe', 'Scottish troops took Rœux and Gavrelle on Tuesday. Sir Douglas Haig has carried the attack five miles further north.', 'The Spectator, London, 31 August 1918', SP + '31st-august-1918'),
    item('1918-09-28', 'Very heavy fighting … in front of the Hindenburg Line', 'Our troops have gained ground east of Epéhy, towards the canal between Cambrai and St. Quentin.', 'The Spectator, London, 28 September 1918', SP + '28th-september-1918'),
    item('1918-09-28', 'General Allenby began on the Wednesday night', 'In Palestine he struck at the Turkish left in the hills round Shiloh, and the cavalry went through the gap by the sea.', 'The Spectator, London, 28 September 1918', SP + '28th-september-1918'),
  ],
  C: [
    item('1917-04-02', 'Zwischen Arras und Aisne haben sich … Gefechte entsponnen', 'The army report speaks of fighting yesterday and again this morning.', 'Karlsruher Zeitung, 2 April 1917', KA + '2007004.pdf', 'Fighting between Arras and the Aisne'),
    item('1917-04-01', 'Zwei Fesselballons … brennend zum Absturz', 'Our airmen shot down two observation balloons and bombed enemy camps.', 'Karlsruher Zeitung, 1 April 1917', KA + '2007002.pdf', 'Two balloons brought down in flames'),
    item('1917-04-04', 'Neun feindliche Flugzeuge abgeschossen', 'Two observation balloons as well. The guns were busy all day from Lens to Arras.', 'Karlsruher Zeitung, 4 April 1917', KA + '2007008.pdf', 'Nine enemy aircraft shot down'),
    item('1917-04-07', 'Die Gegner verloren gestern 44 Flugzeuge', 'Five of our own airmen have not come back. Leutnant Voss has his twenty-fourth. From Lens to Arras the bombardment goes on almost without a pause.', 'Karlsruher Zeitung, 8 April 1917', KA + '2007015.pdf', 'The enemy lost 44 aircraft yesterday'),
    item('1917-04-09', 'Die Schlacht bei Arras im Gange', 'It began this morning after several hours of drumfire.', 'Karlsruher Zeitung, 10 April 1917', KA + '2007018.pdf', 'The battle of Arras has begun'),
    item('1917-04-08', '161 Flugzeuge und 19 Fesselballons', 'The enemy’s losses in the air in March, on all fronts. Ours are given as 45 aircraft and no balloon.', 'Karlsruher Zeitung, 10 April 1917', KA + '2007018.pdf', '161 aircraft and 19 balloons'),
    item('1917-04-14', 'Die von Rittmeister Freiherrn von Richthofen geführte Jagdstaffel schoß allein 14 feindliche Flugzeuge ab', 'North-east of Arras and on the Scarpe there was a pause in the fighting.', 'Karlsruher Zeitung, 14 April 1917', KA + '2007027.pdf', 'Richthofen’s Staffel alone shot down 14 enemy aircraft'),
    item('1917-04-13', 'Bread ration cut from 200 grams to 170', 'It starts on Sunday, because the grain will not last until the harvest. The Rittmeister’s fortieth victory is reported on the same page.', 'Badische Landes-Zeitung, 13 April 1917', KA + '2998637.pdf'),
    item('1917-04-12', 'Im Westen verloren die Gegner 13 Flugzeuge', 'Cavalry attacks south-east of Arras are reported beaten off.', 'Karlsruher Zeitung, 13 April 1917', KA + '2007024.pdf', 'The enemy lost 13 aircraft in the west'),
    item('1917-04-22', 'Bei Arras starker Feuerkampf nördlich der Scarpe', 'Six enemy aircraft fell yesterday, five of them to the Rittmeister’s Staffel.', 'Karlsruher Zeitung, 22 April 1917', KA + '2007044.pdf', 'Heavy fire north of the Scarpe'),
    item('1917-04-16', 'Der erbitterte Kampf um unsere vorderste Stellung', 'After ten days of shelling the French are attacking on forty kilometres of front along the Aisne. 2,100 prisoners are in our hands. At Arras it is quiet.', 'Karlsruher Zeitung, 17 April 1917', KA + '2007033.pdf', 'The bitter fight for our front line'),
    item('1917-04-23', '100 feindliche Flugzeuge', 'That is the count now given for the Staffel led by Rittmeister Freiherr von Richthofen.', 'War chronicle of 23 April, in a Karlsruhe works paper of 5 May 1917', KA + '3333981.pdf', 'One hundred enemy aircraft'),
    item('1917-04-24', '30 Kilometer Frontbreite', 'The English have attacked again at Arras. The report says they gained a few hundred metres on the Cambrai road and lost very heavily.', 'Karlsruher Zeitung, 24 April 1917', KA + '2007048.pdf', 'A front 30 kilometres wide'),
    item('1917-04-26', '22. und 23. Gegner', 'Shot down by Leutnant Schäfer. The enemy lost six aircraft yesterday. South of the Scarpe three waves of infantry were thrown back.', 'Karlsruher Zeitung, 26 April 1917', KA + '2007052.pdf', 'His 22nd and 23rd'),
    item('1917-04-30', 'Richthofen’s 48th to 52nd', 'The enemy lost 23 aircraft on 29 April. The Rittmeister is credited with five victories in this one report, and Leutnant Wolff with his 22nd to 26th. Oppy is still ours.', 'Karlsruher Zeitung, 30 April 1917', KA + '2007059.pdf'),
    item('1917-05-01', 'Gestern wurden 22 feindliche Flugzeuge im Luftkampf', 'Three more fell to the guns. Five French balloons were brought down burning near Rheims.', 'Karlsruher Zeitung, 2 May 1917', KA + '2007063.pdf', '22 enemy aircraft shot down yesterday'),
    item('1917-05-08', 'Im Monat April büßte der Gegner 362 Flugzeuge und 29 Fesselballons ein', 'Our own losses for April are given as 74 aircraft and 10 balloons.', 'Karlsruher Zeitung, 8 May 1917', KA + '2007077.pdf', 'The enemy lost 362 aircraft and 29 balloons in April'),
    item('1917-05-08', 'Heute morgen stürmten unsere Truppen Fresnoy', 'The village has been held against every English attempt to win it back.', 'Karlsruher Zeitung, 8 May 1917', KA + '2007077.pdf', 'Our troops stormed Fresnoy this morning'),
    item('1917-05-12', 'Am Bahnhof Roeux wird noch gekämpft', 'The English came on in dense masses in places along the roads from Arras. Where they broke in, they were thrown back.', 'Karlsruher Zeitung, 12 May 1917', KA + '2007084.pdf', 'Fighting goes on at Rœux station'),
    item('1917-05-11', '18 feindliche Flugzeuge und ein Fesselballon', 'All on 10 May. Leutnant Freiherr von Richthofen, the Rittmeister’s brother, has his 22nd.', 'Karlsruher Zeitung, 11 May 1917', KA + '2007083.pdf', '18 enemy aircraft and a balloon'),
    item('1917-05-15', 'Im Luftkampf stürzten sechs feindliche Flugzeuge … ab', 'English attacks on the Scarpe and at Monchy died in our fire. South and east of Bullecourt they were thrown back.', 'Karlsruher Zeitung, 15 May 1917', KA + '2007091.pdf', 'Six enemy aircraft fell in air fighting'),
    item('1917-05-20', 'Bei Arras hat die Kampftätigkeit wieder zugenommen', 'The enemy lost eight aircraft on the day before.', 'Karlsruher Zeitung, 20 May 1917', KA + '2007100.pdf', 'The fighting at Arras has grown again'),
    item('1917-11-24', '30 tanks before Fontaine', 'They lie shot to pieces in front of the village alone. The enemy has lost 27 aircraft since 20 November.', 'Badische Landes-Zeitung, 24 November 1917', KA + '3000729.pdf'),
    item('1917-12-01', 'Rittmeister Frhr. v. Richthofen errang seinen 63. … Luftsieg', 'Leutnant Klein has his 22nd.', 'Badische Landes-Zeitung, 11 December 1917', KA + '3000760.pdf', 'Richthofen’s 63rd victory in the air'),
  ],
};
// The credit under an item. A cable took a day or more to reach a paper overseas, so both days are given when they differ
export const credit = n => { const day = written(Date.parse(n.on)); return n.from.endsWith(', ' + day) || !/\d{4}$/.test(n.from) || /chronicle/.test(n.from) ? n.from : `News of ${day}, printed in ${n.from}`; };
NEWS.A.push(...EARLY_A);
NEWS.C.push(...EARLY_C);
NEWS.F = CUTTINGS;                                                        // the Americans with the French: their news comes by post, see cuttings.js
export const MASTHEAD = { F: { name: 'Cuttings from Home', sub: 'American papers, by post', where: 'With the French army' }, A: { name: 'News of the War', sub: 'From the papers' }, C: { name: 'Neues vom Kriege', sub: 'News of the war' } };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// '13 April 1917, morning' and 'Late April 1917' to a day; null if there is none in it
export function dayOf(text) { const m = /(?:(\d{1,2})|(Early|Mid|Late))\s+([A-Z][a-z]+)\s+(\d{4})/.exec(text || ''); if (!m || MONTHS.indexOf(m[3]) < 0) return null; return Date.UTC(+m[4], MONTHS.indexOf(m[3]), +(m[1] || { Early: 5, Mid: 15, Late: 22 }[m[2]])); }
const DAY = 864e5, FRESH = 8 * DAY, MOST = 3, POST = { least: 10 * DAY, most: 75 * DAY };     // POST: how old a cutting is when it arrives (our choice)
export const written = t => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

// The paper that comes out the day after mission i, or null: none if you fly again the same day, or if there is no news for it.
// Every item is printed once in a campaign; what does not fit waits a few days for the next paper
export function edition(missions, i, side) {
  const all = NEWS[side] || [], printed = new Set(); let out = null;
  for (let k = 0; k <= i && k < missions.length; k++) {
    const day = dayOf(missions[k].date), next = missions[k + 1] && dayOf(missions[k + 1].date); out = null; if (day == null || next === day) continue; const paper = day + DAY;
    const fresh = all.filter(n => { const t = Date.parse(n.on); return !printed.has(n) && (side === 'F' && !n.cable ? t <= paper - POST.least && t > paper - POST.most : t <= paper && t > paper - FRESH); }); const items = fresh.slice().sort((a, b) => (Date.parse(b.on) - Date.parse(a.on)) || all.indexOf(a) - all.indexOf(b)).slice(0, MOST);
    if (!items.length) continue; for (const n of items) printed.add(n); out = { date: `News up to ${written(paper)}`, items };
  } return out;
}
// Your own name at the head of the report, on a day that deserves it. total: your confirmed victories, this flight's among them. '' on any other day
const NTH = { 1: 'First', 5: 'Fifth', 10: 'Tenth', 15: 'Fifteenth', 20: 'Twentieth', 25: 'Twenty-fifth', 30: 'Thirtieth', 40: 'Fortieth', 50: 'Fiftieth' };
export function headline(r, who = '', total = 0) {
  if (!who) return '';
  if (r.fate === 'killed') return `${who} killed`;
  if (r.fate === 'prisoner') return `${who} is a prisoner`;
  const n = r.claims.filter(c => c.ok).length, mark = Object.keys(NTH).map(Number).filter(k => k <= total && k > total - n).pop();
  if (mark) return `${NTH[mark]} victory for ${who}`;
  if (n > 1) return `${n === 2 ? 'Two' : n === 3 ? 'Three' : n} in one flight for ${who}`;
  if (r.fate === 'wounded') return `${who} wounded`;
  return n ? `Another victory for ${who}` : '';
}
// "From the squadron": what you did, told by the game
// who: the pilot, by rank and name, if he has a name
export function told(def, r, war, who = '') {
  const good = r.claims.filter(c => c.ok), n = good.length, words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], out = [];
  out.push(r.ok ? `${def.title}: the job was done.` : `${def.title}: the job was not done.`);
  if (n) out.push(`${words[n] || n} ${n === 1 ? 'victory is' : 'victories are'} confirmed${who ? ` for ${who}` : ''}: ${good.map(c => c.what).join(', ')}.`); else out.push(r.claims.length ? `${who ? `${who} made a claim` : 'A claim was made'}, but nobody saw it fall.` : 'No victory was claimed.');
  out.push(r.lost.length ? `Lost from the flight: ${r.lost.join(', ')}.` : 'Everyone else in the flight came home.');
  if (r.fate === 'killed') out.push(`${who || 'One pilot'} was killed.`); if (r.fate === 'prisoner') out.push(`${who || 'One pilot'} is a prisoner.`); if (r.fate === 'wounded') out.push(`${who || 'One pilot'} was wounded.`); if (r.fate === 'landed') out.push(`${who ? `${who} came down` : 'One machine came down'} on our own side.`); return out;
}
