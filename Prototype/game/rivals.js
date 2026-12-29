// Enemies who remember you, and the men you live with. No graphics, so Node can test it.
//   real      men who were on that front in those weeks. Their dates and paint come from the source beside them. That they hunt YOU is ours
//   strangers unnamed pilots who beat you or your friends. We invent no names: your squadron calls them after the paint on their machines
// A real man never dies here, because we do not invent anybody's death: he is hurt, and at the second fall he is out of your war. A stranger can die.
import { full, named, salt } from './named.js';
import { clamp, dist, rng } from './sim.js';
import { own } from './battle.js';
import { place, pool } from './command.js';

const W = 'https://en.wikipedia.org/wiki/', src = (name, page) => [name, W + page];
// from, to: the first mission of the campaign he can be met before, and the first he no longer can. `left`: why he is gone. close, height and so on for them are in ACES (tactics.js) or here
// scheme is for paint.js; livery is one the game already has. skill is an ESTIMATE on the same scale as everybody's, for days the game makes up
export const REAL = {
  sixty: [
    { id: 'Richthofen', full: 'Manfred von Richthofen, Jasta 11', to: 'roeux', skill: .82, livery: 'baron', look: 'An all-red Albatros', style: 'Comes down out of the sun and fires from very near.', left: 'He has gone on leave.', fact: 'He left on leave on 1 May 1917 with 52 victories. He had 80 when he was killed on 21 April 1918.', src: src('Manfred von Richthofen', 'Manfred_von_Richthofen') },
    { id: 'Wolff', full: 'Kurt Wolff, Jasta 11', to: 'roeux', skill: .76, livery: 'wolff', look: 'A red Albatros with a green nose', left: 'He has been given another Staffel.', fact: 'He took over Jasta 29 on 6 May 1917. He was killed in a triplane near Moorslede on 15 September 1917, with 33 victories.', src: src('Kurt Wolff', 'Kurt_Wolff_(aviator)') },
    { id: 'Schäfer', full: 'Karl Emil Schäfer, Jasta 11', to: 'paris', skill: .72, livery: 'schafer', look: 'A red Albatros with a black tail', left: 'He has been given another Staffel.', fact: 'He took over Jasta 28 on 26 April 1917 and was killed on 5 June 1917, fighting 20 Squadron. He had 30 victories.', src: src('Karl Emil Schäfer', 'Karl_Emil_Sch%C3%A4fer') },
    { id: 'Lothar v. Richthofen', full: 'Lothar von Richthofen, Jasta 11', to: 'howard', skill: .74, livery: 'lothar', look: 'A wooden Albatros with a red band', style: 'Attacks at once, and plays dead when beaten.', left: 'He is in hospital.', fact: 'He was hit in the hip by fire from the ground on 13 May 1917, came back, and lived through the war with 40 victories.', src: src('Lothar von Richthofen', 'Lothar_von_Richthofen') },
    { id: 'Festner', full: 'Sebastian Festner, Jasta 11', to: 'paris', skill: .7, livery: 'plain', look: 'A red Albatros', left: 'He has not been seen since the 25th.', fact: 'He was killed on 25 April 1917 near Gavrelle, with twelve victories. It is not known how.', src: src('Sebastian Festner', 'Sebastian_Festner') },
    { id: 'Allmenröder', full: 'Karl Allmenröder, Jasta 11', from: 'corps', to: 'switch', skill: .72, livery: 'allmenroder', look: 'A red Albatros with a white nose', left: 'His Staffel has gone north to Flanders.', fact: 'He was killed near Ypres on 27 June 1917, with 30 victories.', src: src('Karl Allmenröder', 'Karl_Allmenr%C3%B6der') },
    { id: 'Tutschek', full: 'Adolf von Tutschek, Jasta 12', from: 'clark', to: 'third', skill: .74, scheme: { nose: { c: 'white' }, body: { c: 'black' }, tail: { c: 'black' }, rudder: { c: 'black' }, wheels: { c: 'black' } }, look: 'A black Albatros with a white nose', left: 'He is in hospital.', fact: 'He led Jasta 12 from Epinoy from 28 April 1917. Booker of 8 Naval Squadron wounded him badly on 11 August 1917. He came back and was killed on 15 March 1918, with 27 victories. The source gives his black machine and white spinner without a date.', src: src('Adolf von Tutschek', 'Adolf_Ritter_von_Tutschek') },
    { id: 'Rumey', full: 'Fritz Rumey, Jasta 5', from: 'croisilles', skill: .78, scheme: { nose: { c: 'red' }, body: { c: 'white', p: 'stripes', c2: 'black' }, tail: { c: 'green' }, rudder: { c: 'green' }, wheels: { c: 'black' } }, look: 'Black and white stripes and a red nose', fact: 'He was killed over Neuville-Saint-Rémy on 27 September 1918, with 45 victories. The source gives these colours without saying on which machine he had them.', src: src('Fritz Rumey', 'Fritz_Rumey') },
  ],
  jasta: [
    { id: 'Bishop', full: 'William Bishop, 60 Squadron', from: 'easter', to: 'bourlonwood', type: 'nieuport', skill: .8, scheme: { nose: { c: 'blue' }, struts: { c: 'blue' } }, habits: { height: .8, eyes: 1.4, close: 180 }, look: 'A silver Nieuport with a blue nose', style: 'Often alone, and there before you have seen him.', left: 'He has gone home to England.', fact: 'He painted his cowling and struts blue in April 1917, left the squadron on 1 September 1917, and is credited with 72 victories. He died in 1956.', src: ['The flying career of William Avery Bishop', 'https://net.lib.byu.edu/estu/wwi/comment/bishop.html'] },
    { id: 'Ball', full: 'Albert Ball, 56 Squadron', from: 'spads', to: 'izel', type: 'se5a', alone: 'nieuport', aloneLook: 'A Nieuport with a red nose', skill: .8, scheme: { nose: { c: 'red' } }, habits: { height: 0, close: 90, stays: 1 }, look: 'A brown S.E.5 with a red nose', style: 'Comes at you alone, from below, whatever the odds.', left: 'He has not been seen since the 7th.', fact: 'He was killed on 7 May 1917 after a fight in cloud with Jasta 11, with 44 victories. He flew the S.E.5 with his squadron and kept a Nieuport 17, B1522, for flying alone. The red propeller boss is sourced for his machines in general, not for this one.', src: src('Albert Ball', 'Albert_Ball') },
    { id: 'Little', full: 'Robert Little, 8 Naval Squadron', to: 'bourlonwood', type: 'triplane', skill: .76, habits: { close: 70, loyal: .2, stays: 1 }, look: 'A triplane, alone', style: 'A lone hand. Takes on whole formations, and fires from very near.', left: 'He has gone home for a rest.', fact: 'An Australian. He had 38 victories when he was rested after July 1917, and 47 when he was killed on 27 May 1918. The name on his triplane was Blymp. That he worked over exactly this stretch of the front is our assumption.', src: src('Robert Little', 'Robert_A._Little') },
    { id: 'Mannock', full: 'Edward Mannock, 40 Squadron', from: 'dovert', to: 'triplanes', type: 'nieuport', skill: .72, habits: { height: 1, close: 100, eyes: 1.4 }, look: 'A Nieuport, high up and patient', style: 'Never dives away, and holds his fire inside a hundred metres.', left: 'He has gone home to England.', fact: 'He came to 40 Squadron in April 1917 and left in January 1918 with 16 victories. He was shot down from the ground on 26 July 1918, with 61 to his name.', src: src('Mick Mannock', 'Mick_Mannock') },
    { id: 'McCudden', full: 'James McCudden, 56 Squadron', from: 'bourlonwood', to: 'triplanes', type: 'se5a', skill: .84, noDuel: true, look: 'An S.E.5a that waits below and behind you', style: 'Stalks from below and leaves when the odds are bad.', left: 'He has gone home to England.', fact: 'He left the squadron on 5 March 1918 and died in a flying accident on 9 July 1918, with 57 victories.', src: src('James McCudden', 'James_McCudden') },
    { id: 'MacLaren', full: 'Donald MacLaren, 46 Squadron', from: 'triplanes', type: 'camel', skill: .74, look: 'A Camel flown by somebody who knows it', fact: 'A Canadian who had never fought in the air before February 1918, and was credited with 54 victories by November. He died in 1988, aged 95.', src: src('Donald MacLaren', 'Donald_MacLaren') },
    { id: 'Beauchamp-Proctor', full: 'Andrew Beauchamp-Proctor, 84 Squadron', from: 'fokker', type: 'se5a', skill: .78, look: 'An S.E.5a that goes for everything', fact: 'A South African with 54 victories, all in the S.E.5a. He was wounded on 8 October 1918 and died in a flying accident in 1921.', src: src('Andrew Beauchamp-Proctor', 'Andrew_Beauchamp-Proctor') },
  ],
  circus: [
    { id: 'MacLaren', full: 'Donald MacLaren, 46 Squadron', to: 'soissons', type: 'camel', skill: .74, look: 'A Camel flown by somebody who knows it', left: 'You have gone south, and left him on the Somme.', fact: 'A Canadian who had never fought in the air before February 1918, and was credited with 54 victories by November. He died in 1988, aged 95.', src: src('Donald MacLaren', 'Donald_MacLaren') },
    { id: 'Beauchamp-Proctor', full: 'Andrew Beauchamp-Proctor, 84 Squadron', to: 'soissons', type: 'se5a', skill: .78, look: 'An S.E.5a that goes for everything', left: 'You have gone south, and left him on the Somme.', fact: 'A South African with 54 victories, all in the S.E.5a. He was wounded on 8 October 1918 and died in a flying accident in 1921.', src: src('Andrew Beauchamp-Proctor', 'Andrew_Beauchamp-Proctor') },
  ],
  lafayette: [
    { id: 'Boelcke', full: 'Oswald Boelcke', from: 'etain', to: 'vaux', type: 'fokker_e3', skill: .78, habits: { height: 1, close: 60, eyes: 1.5 }, look: 'A Fokker that waits above', style: 'Fires only when he is on top of you.', left: 'He has been sent away from the front, by order of the Kaiser.', fact: 'He flew from Sivry, near Verdun, until late June 1916. On 28 October 1916 he touched a friend\'s wheels in a fight and was killed. He had 40 victories.', src: src('Oswald Boelcke', 'Oswald_Boelcke') },
    { id: 'Udet', full: 'Ernst Udet, Jasta 15', from: 'rockwell', to: 'chaulnes', type: 'fokker_e3', skill: .6, look: 'A Fokker, and well flown', left: 'You have left him behind in Alsace.', fact: 'He was in Alsace in the autumn of 1916, and on the day of the Oberndorf raid he forced down a French bomber. He had 62 victories by the end. He took his own life in 1941.', src: src('Ernst Udet', 'Ernst_Udet') },
    { id: 'Gontermann', full: 'Heinrich Gontermann, Jasta 15', from: 'hall', to: 'last', type: 'albatros', skill: .78, habits: { height: .7, close: 70 }, look: 'An Albatros that shoots very well', style: 'Creeps into the place you cannot see and fires at arm\'s length.', left: 'He has not been seen since October.', fact: 'He led Jasta 15 from the end of April 1917. On 30 October 1917 the upper wing of his new triplane came off, and he died that evening. He had 39 victories. That he was opposite this squadron is our assumption.', src: src('Heinrich Gontermann', 'Heinrich_Gontermann') },
  ],
  n23: [
    { id: 'Boelcke', full: 'Oswald Boelcke', from: 'dun', to: 'garet', type: 'fokker_e4', skill: .78, habits: { height: 1, close: 60, eyes: 1.5 }, look: 'A Fokker that waits above', style: 'Fires only when he is on top of you.', left: 'He has been sent away from the front, by order of the Kaiser.', fact: 'He flew from a field at Sivry, on the Meuse, from 11 March to late June 1916, and shot down eight or nine in that time. On 28 October 1916 he touched a friend\'s wheels in a fight and was killed. He had 40 victories.', src: src('Oswald Boelcke', 'Oswald_Boelcke') },
  ],
  fa62: [
    { id: 'Rees', full: 'Lionel Rees, 11 Squadron', to: 'valenciennes', type: 'fb5', skill: .62, noDuel: true, habits: { height: 0, stays: 1 }, look: 'A Gunbus that attacks', style: 'Flies straight at you, whatever you are, and lets his gunner do the work.', left: 'He has gone home to England.', fact: 'He took a flight of Gunbuses to France in July 1915 with Hargreaves as his gunner. He came back in June 1916 leading 32 Squadron, and won the Victoria Cross on 1 July. That he went home just before this date is our estimate.', src: src('Lionel Rees', 'Lionel_Rees') },
    { id: 'Insall', full: 'Gilbert Insall, 11 Squadron', from: 'ecoust', to: 'valenciennes', type: 'fb5', skill: .58, noDuel: true, look: 'A Gunbus, well over on our side', left: 'He has been captured.', fact: 'He won the Victoria Cross on 7 November 1915, was brought down wounded on 14 December and escaped from Germany at the third attempt, in August 1917. He died in 1972.', src: src('Gilbert Insall', 'Gilbert_Insall') },
    { id: 'Hawker', full: 'Lanoe Hawker, 24 Squadron', from: 'queant', type: 'dh2', skill: .74, habits: { height: .4, stays: 1, close: 90 }, look: 'A pusher that turns like a top', style: 'Attacks everything.', fact: 'He won the Victoria Cross on 25 July 1915 and led the first squadron of D.H.2s. Richthofen shot him down on 23 November 1916. Squadron commanders were told not to fly over the lines, and he did it all the same. That he came as far north as this is our addition.', src: src('Lanoe Hawker', 'Lanoe_Hawker') },
    { id: 'Ball', full: 'Albert Ball, 11 Squadron', from: 'izel', type: 'bristol_scout', skill: .66, habits: { height: 0, close: 90, stays: 1 }, look: 'A small scout that comes from below', style: 'Comes at you alone, whatever the odds.', fact: 'He joined 11 Squadron on 7 May 1916 and had his first victory on 16 May, in a Bristol Scout. He was killed a year later, with 44.', src: src('Albert Ball', 'Albert_Ball') },
  ],
  sq24: [
    { id: 'Immelmann', full: 'Max Immelmann, Feldflieger-Abteilung 62', from: 'fourth', to: 'firstday', type: 'fokker_e4', skill: .74, livery: 'linen', habits: { height: 1, close: 90, eyes: 1.3 }, look: 'A Fokker with two guns, very high', style: 'Comes down steeply, fires, and climbs straight up again.', left: 'He is dead. He fell at Lens.', fact: 'He was killed over Lens on 18 June 1916. Lists give him fifteen to seventeen victories.', src: src('Max Immelmann', 'Max_Immelmann') },
    { id: 'Wintgens', full: 'Kurt Wintgens', from: 'firstday', to: 'boelcke', type: 'fokker_e4', skill: .7, livery: 'linen', look: 'A Fokker, and well flown', left: 'He has been killed.', fact: 'The first man to win a fight with a gun firing through the propeller, in July 1915. He still flew a Fokker monoplane when he was killed near Villers-Carbonnel on 25 September 1916. He had about 19 victories.', src: src('Kurt Wintgens', 'Kurt_Wintgens') },
    { id: 'Boelcke', full: 'Oswald Boelcke, Jasta 2', from: 'velu', to: 'crawford', type: 'albatros_d2', skill: .8, habits: { height: 1, close: 60, eyes: 1.5 }, look: 'An Albatros that waits above', style: 'Fires only when he is on top of you.', left: 'He is dead. His own friend ran into him.', fact: 'He was killed on 28 October 1916, when he collided with Erwin Böhme while both were attacking D.H.2s of 24 Squadron. He had 40 victories. The game lets him go two days early.', src: src('Oswald Boelcke', 'Oswald_Boelcke') },
    { id: 'Richthofen', full: 'Manfred von Richthofen, Jasta 2', from: 'velu', type: 'albatros_d2', skill: .66, look: 'An Albatros that will not let go', style: 'Not the best pilot over there, but patient, and a very good shot.', fact: 'He had his first confirmed victory on 17 September 1916, and Hawker was his eleventh. The red paint came later.', src: src('Manfred von Richthofen', 'Manfred_von_Richthofen') },
  ],
};

// What the others call a man nobody can name, after his paint. Ours, all of it
const c = (k, p, c2, n) => ({ c: k, ...(p && { p, c2 }), ...(n && { n }) });
export const PAINTED = {
  A: [      // on German machines, for a pilot flying on the western side
    { id: 'Yellow Nose', look: 'A yellow nose', scheme: { nose: c('yellow'), wheels: c('yellow'), body: c('grey'), rudder: c('grey') } }, { id: 'The Chequerboard', look: 'Black and white squares', scheme: { body: c('white', 'checks', 'black', 9), rudder: c('black'), wheels: c('grey') } },
    { id: 'Green Tail', look: 'A green tail with a white band', scheme: { body: c('grey', 'band', 'white'), tail: c('green'), rudder: c('green'), nose: c('green'), wheels: c('grey') } }, { id: 'The Zebra', look: 'Black and white rings', scheme: { body: c('white', 'rings', 'black', 9), nose: c('black'), tail: c('black'), rudder: c('white'), wheels: c('grey') } },
    { id: 'The Barber', look: 'A red and white spiral', scheme: { nose: c('white'), body: c('white', 'spiral', 'red', 7), tail: c('white'), rudder: c('red'), wheels: c('grey') } }, { id: 'Violet', look: 'A violet machine', scheme: { nose: c('white'), body: c('violet'), tail: c('violet'), rudder: c('white'), wheels: c('grey') } },
    { id: 'The Harlequin', look: 'Blue and yellow diamonds', scheme: { nose: c('navy'), body: c('yellow', 'diamonds', 'navy', 8), tail: c('navy'), rudder: c('yellow'), wheels: c('grey') } }, { id: 'White Tail', look: 'A white tail and a white nose', scheme: { nose: c('white'), body: c('ochre'), tail: c('white'), rudder: c('white'), wheels: c('grey') } },
  ],
  C: [      // on British machines, where paint was kept quieter
    { id: 'Red Nose', look: 'A red nose', scheme: { nose: c('red'), wheels: c('red') } }, { id: 'White Tail', look: 'A white tail', scheme: { tail: c('white'), nose: c('white') } },
    { id: 'Yellow Wheels', look: 'Yellow wheels and a yellow nose', scheme: { wheels: c('yellow'), nose: c('yellow') } }, { id: 'The Chequered Nose', look: 'A nose in black and white squares', scheme: { nose: c('white', 'checks', 'black'), wheels: c('black') } },
    { id: 'Black Nose', look: 'A black nose and a white band', scheme: { nose: c('black'), wheels: c('white'), body: c('khaki', 'band', 'white') } }, { id: 'The Striped Tail', look: 'A tail in blue and white stripes', scheme: { tail: c('white', 'stripes', 'navy'), nose: c('navy') } },
  ],
};
// How a stranger fights. You learn it by meeting him twice. Numbers as in HABITS, tactics.js
export const STYLES = {
  hawk: ['Waits above you in the sun, comes down once, and climbs away again.', { height: 1, close: 220, leaves: 1, eyes: 1.4 }],
  bull: ['Comes straight at you and does not know how to leave.', { height: 0, close: 300, stays: 1 }],
  fox: ['Plays dead when he is beaten. Watch him all the way down.', { height: .4, close: 260, feint: 1, eyes: 1.2 }],
  marksman: ['Holds his fire until he cannot miss.', { height: .6, close: 95 }],
};
// Names from the mess, not from any roll: a new pilot gets one once he has flown twice and come back
export const NICKNAMES = {
  sixty: ['Ginger', 'Tubby', 'the Parson', 'Lofty', 'Sprout', 'the Professor', 'Shorty', 'Duchess', 'Toffee', 'Sunny', 'the Infant', 'Boots', 'Pickles', 'Whistler'],
  jasta: ['der Lange', 'Spatz', 'der Professor', 'Floh', 'der Kleine', 'Pastor', 'Blondie', 'Mücke', 'Schorsch', 'der Stille', 'Fritzchen', 'Bubi', 'der Doktor', 'Brummer'],
  circus: ['der Lange', 'Spatz', 'der Professor', 'Floh', 'der Kleine', 'Pastor', 'Blondie', 'Mücke', 'Schorsch', 'der Stille', 'Fritzchen', 'Bubi', 'der Doktor', 'Brummer'],
  lafayette: ['Slim', 'Tex', 'Doc', 'Lefty', 'the Deacon', 'Stretch', 'Yank', 'Buster', 'Pops', 'the Kid', 'Banjo', 'Skinny', 'Dixie', 'Freckles'],
};
NICKNAMES.n23 = ['le Grand', 'Papa', 'le Curé', 'Tintin', 'le Professeur', 'Moustache', 'le Petit', 'Bébé', 'le Marin', 'Fil de fer', 'l\'Ange', 'Gavroche', 'le Notaire', 'Pinard'];
NICKNAMES.fa62 = NICKNAMES.jasta; NICKNAMES.sq24 = NICKNAMES.sixty;

const all = s => s.rivals ||= {}, last = war => war.missions.length - 1, at = (s, war) => Math.min(s.day, last(war));
export const real = (war, id) => (REAL[war.id] || []).find(a => a.id === id);
export const here = (s, war, a) => { const d = at(s, war); return d >= (a.from ? place(war, a.from) : 0) && d < (a.to ? place(war, a.to) : 1e9); };
// Can he be met today? Not when he is out of the war, in hospital, or somewhere else
export const about = (s, war, q) => !q.out && !(q.back > s.flights) && (!q.real || here(s, war, real(war, q.id)));
export const known = (s, war) => Object.values(all(s)).filter(q => about(s, war, q));
const heat = q => q.beat * 1.5 + q.downed + q.got.length * .5 + q.met * .25;
// What is known about him, for the book: q is a record in s.rivals
export function card(s, war, q) { const a = real(war, q.id) || (PAINTED[war.side].find(p => p.id === q.id)); return { ...a, ...q, name: a?.full || q.id, style: q.real ? a.style : q.met > 1 || q.beat ? STYLES[q.style][0] : '' }; }

const typeFor = (war, d, a) => a?.type || (d.foes.find(f => !f[3])?.[0]);
function who(s, war, id, d) { const q = all(s)[id], a = real(war, id); return { look: a?.look || q.look, habits: a ? a.habits : STYLES[q.style][1], again: q?.met || 0, real: !!a, type: typeFor(war, d, a) }; }
// Puts the enemies who know you into a day. d comes back changed only as a copy, and the same career gives the same answer every time you look
export function cast(war, s, d, seed = s.day * 577 + s.flights * 41 + 3) {
  const r = rng(seed); let foes = d.foes.map(f => { if (!f[1]) return f; const q = all(s)[f[1]]; if (q && !about(s, war, { ...q, real: false })) return [f[0], '', +(f[2] * .85).toFixed(2), f[3]]; return real(war, f[1]) ? [f[0], f[1], f[2], f[3], who(s, war, f[1], d)] : f; });
  const free = foes.map((f, i) => i).filter(i => !foes[i][1] && !foes[i][3]), taken = foes.map(f => f[1]);
  if (free.length && !d.duel) {
    const list = known(s, war).filter(q => !taken.includes(q.id) && (d.made || !q.real)).sort((a, b) => heat(b) - heat(a)), q = list[r() * Math.min(2, list.length) | 0]; let id = q && r() < clamp(.3 + heat(q) * .07, 0, .65) ? q.id : null;
    // the first meeting with a real ace on an ordinary day. Not in your first flights
    if (!id && d.made && s.flights >= 3) { const l = (REAL[war.id] || []).filter(a => here(s, war, a) && !all(s)[a.id]); if (l.length && r() < .18) id = l[r() * l.length | 0].id; }
    if (id) { const i = free[0], k = all(s)[id]?.skill ?? real(war, id).skill, w = who(s, war, id, d); foes = foes.map((f, j) => j === i ? [d.made ? w.type : f[0], id, Math.max(k, d.made ? 0 : f[2]), '', w] : f); if (d.made && free.length > 2) foes.splice(free.at(-1), 1); }      // an ace counts for two
  }
  return { ...d, foes };
}
// Today's flying with everybody in it. Patrols were cast when they were put on the board
export const flight = (war, s) => s.sortie || cast(war, s, war.missions[s.day]);
// The last step before take-off: paint(scheme) gives the name of a livery
export const dressed = (war, s, d, paint) => ({ ...d, foes: d.foes.map(f => { if (!f[4]) return f; const a = real(war, f[1]) || PAINTED[war.side].find(p => p.id === f[1]); return [...f.slice(0, 4), { ...f[4], livery: a?.livery || (a?.scheme ? paint(a.scheme) : '') }]; }) });

// ---------- a duel ----------
// Who has a score to settle with you: he has beaten you, or you him, or you keep running into each other
// noDuel: the stand-in pilot beat him once in 36 duels, so he is only met with friends about
// A campaign with `duels: false` has none, and `duels: { type: x }` makes a rival in that aircraft x times as good (both measured, see docs/rivals.md)
export const due = (s, war) => war.duels === false ? undefined : known(s, war).filter(q => !real(war, q.id)?.noDuel && (q.beat + q.downed ? q.met > 1 : q.met > 2) && s.flights - (q.duel ?? -9) > 3).sort((a, b) => heat(b) - heat(a))[0];
// How a stranger asks for it. All made up, as the page says
const LETTERS = [
  one => `A tin with a streamer came down beside the sheds this morning. There was a drawing of a machine in it, a place, and an hour. No name. You all know the paint. ${one} Your friends will stay on the ground, and the guns will look the other way.`,
  one => `He came over at breakfast, alone, went round the field once and dropped a glove. There was an hour written on the cuff. ${one} The others want to come. You have told them to finish their coffee.`,
  one => `The balloon men have rung again. He is up there by himself, going round and round the same village, and he lets everybody else go by. ${one} It is you he is waiting for.`,
];
// base: an ordinary patrol of that day, for the place and the weather
export function duel(war, s, q, base) {
  const a = real(war, q.id), k = card(s, war, q), west = war.side === 'A', [n] = base.points[0], e = west ? 1300 : 2300, one = q.beat > q.downed ? 'He has beaten you before.' : q.downed ? 'You have beaten him before.' : 'So far nobody has won.';
  const d = { ...base, kind: 'duel', job: 'patrol', duel: q.id, prey: q.id, call: 'Settle it', flight: [], lead: null, wards: 0, balloons: undefined, late: undefined, cloud: .2, hour: base.hour === 'noon' ? '' : base.hour, points: [[n, e]], foeAt: [n + 200, west ? e + 1100 : e - 1900], high: west ? -200 : -350, archie: 4, links: a ? [a.src] : [],
    title: a ? `Go after ${q.id}` : `Duel: ${q.id}`, line: 'One against one.',
    brief: a ? `${a.full} has been seen up there alone, at the same hour, two days running. ${one} You have asked to go, and you have been given one hour and no company.` : LETTERS[s.flights % LETTERS.length](one),
    fact: a ? `No such duel is known: the game made it up. ${a.fact}` : `The game made this up. Airmen on both sides did drop notes on each other's aerodromes, mostly to say what had become of a missing man. We have no source for a duel arranged this way.` };
  if (!a) d.links = [['Legion Magazine, notes dropped between enemies', 'https://legionmagazine.com/in-days-of-yore-how-ww-i-rivals-revived-chivalry-in-war/']];
  // alone against him there is nobody to help: he flies a duel a little below his best, and against Jasta 11, whose machines are slower, lower still (measured, see docs/rivals.md)
  const w = who(s, war, q.id, base), type = a?.alone || typeFor(war, base, a); if (a?.alone) Object.assign(w, { type, look: a.aloneLook });
  d.foes = [[type, q.id, +((a ? a.skill : q.skill) * (west ? .95 : .82) * (war.duels?.[type] ?? 1)).toFixed(2), '', w]]; return d;
}

// ---------- in the air ----------
// Watches one flight: who came near you, who was on whose tail
export class Meetings {
  constructor(run) { this.run = run; this.wait = 0; this.near = new Map(); this.tails = new Map(); this.done = new Set(); this.saved = []; this.helped = []; }
  step(dt) {
    if ((this.wait -= dt) > 0) return; this.wait = .25; const { b, me } = this.run, T = b.t, foe = this.run.foe, say = (text, s = 4) => b.events.push({ kind: 'word', text, s });
    for (const [a, f] of b.trouble || []) if (f && a.side === me.side) this.tails.set(f, { a, t: T });
    for (const p of b.planes) {
      if (p.side !== foe) continue;
      if (p.out && !this.done.has(p)) { this.done.add(p); const t = this.tails.get(p), by = p.creditTo; if (t && by && T - t.t < 6 && by.side === me.side && by !== t.a) { if (t.a === me) this.saved.push(by.pilot); else if (by === me && t.a.pilot && !t.a.out && t.a.job === 'fight') this.helped.push(t.a.pilot); } }
      if (p.job !== 'fight') continue; const R = dist(p.pos, me.pos); if (!me.out && !p.out) this.near.set(p, Math.min(R, this.near.get(p) ?? 1e9));
      if (!p.who || me.out || p.out) continue; if (this.run.def.duel) p.brain.seen?.set(me, T);
      if (!p.known && R < 1000 && (!b.weather || b.weather.sight(me, p))) { p.known = true; say(!p.who.again ? `${p.who.look}. That must be ${p.pilot}.` : p.who.real ? `${p.who.look}. That is ${p.pilot} again.` : `That is ${p.pilot} again.`, 5); }
      if (p.known && p.brain.quit && !p.left) { p.left = true; say(`${p.pilot} has had enough. He is going home.`); }
    }
  }
  // What the flight meant for the people in it. Plain data
  report() {
    const { b, me, foe, side } = this.run, planes = b.planes, men = {}; for (const p of planes) if (p.side === foe && p.out && p.creditTo && p.creditTo !== me && p.creditTo.side === side && p.creditTo.job === 'fight' && p.creditTo.pilot) men[p.creditTo.pilot] = (men[p.creditTo.pilot] || 0) + 1;
    const foes = planes.filter(p => p.side === foe && p.job === 'fight').map(p => ({ name: p.pilot, rival: !!p.who, type: p.type, skill: p.brain.skill, near: Math.round(this.near.get(p) ?? 1e9), out: p.out, by: p.out && p.creditTo ? p.creditTo === me ? 'You' : p.creditTo.pilot : '', lived: p.man ? p.man.alive : !p.dead && !p.broken && p.hp.pilot > 0 && (p.landed || !p.crashed), caught: p.man ? p.man.fate === 'prisoner' : own(p.pos, side), quit: !!p.brain.quit, bit: !p.out && me.lastHit === p && p.hitsMade > 9,
      you: me.out && me.creditTo === p, got: planes.filter(q => q.side === side && q !== me && q.job === 'fight' && q.out && q.creditTo === p).map(q => q.pilot) }));
    return { men, foes: foes.filter(f => f.rival || f.you || f.got.length || f.bit), saved: this.saved, helped: this.helped };
  }
}

// ---------- afterwards ----------
const memo = (s, m) => (s.men ||= {})[m] ||= { tired: 0, flown: 0 };
export function note(s, on, text) { (s.book ||= []).push({ on, text }); if (s.book.length > 40) s.book.splice(0, s.book.length - 40); }
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
// Call after settle(), once. r: the result with r.life from Meetings; d: the day as it was flown. Returns what to tell the player, most important first
export function aftermath(s, war, r, d) {
  const L = r.life, says = [], tell = t => says.push(t), when = d.date, you = r.absent ? r.leader : 'You'; s.rivals ||= {}; if (!L) return says;
  const born = f => { const l = PAINTED[war.side].filter(p => !s.rivals[p.id]); if (!l.length) return null; const p = l[(s.flights * 7 + s.day * 3 + salt(s)) % l.length], k = Object.keys(STYLES); return s.rivals[p.id] = { id: p.id, real: false, look: p.look, style: k[(s.flights * 5 + s.day) % k.length], skill: clamp(f.skill + .06, .5, .7), met: 0, beat: 0, downed: 0, falls: 0, got: [], since: when }; };
  for (const f of L.foes) {
    let q = s.rivals[f.name], fresh = false;
    if (f.rival) { if (f.near > 1500 && !f.you && !f.got.length && !f.out) continue; q ||= s.rivals[f.name] = { id: f.name, real: true, met: 0, beat: 0, downed: 0, falls: 0, got: [], since: when }; }
    else { const mine = Object.values(s.rivals).filter(q => !q.real && !q.out).length; if (r.absent || f.out || mine >= (f.you ? 2 : 1) || !(q = born(f))) continue; fresh = true; }
    if (!r.absent) q.met++; q.last = when; q.type = f.type; if (d.duel === q.id) q.duel = s.flights;
    if (f.you && !r.absent) q.beat++; if (!q.real && (f.you || f.got.length)) q.skill = clamp(q.skill + .03 * (f.got.length + (f.you ? 1 : 0)), 0, .8); q.got.push(...f.got); if (q.got.length > 12) q.got.splice(0, q.got.length - 12);
    const p = q.real ? null : PAINTED[war.side].find(x => x.id === q.id), did = [f.you && !r.absent && 'shot you down', f.got.length && `got ${list(f.got)}`, fresh && !f.you && !f.got.length && 'shot your machine about'].filter(Boolean).join(' and ');
    if (fresh) { tell(`The man who ${did} got away. ${p.look} is what people remember. The others call him ${q.id}.`); continue; }
    if (f.out) {
      q.falls++; if (f.by === 'You' && !r.absent) q.downed++; const by = f.by === 'You' ? you : f.by || 'Somebody'; let end;
      if (f.lived && f.caught) { q.out = { how: 'prisoner', when }; end = q.real ? 'He came down on our side and is a prisoner in your war.' : 'He came down on our side, and he is a prisoner. ' + (named(s) && !r.absent ? `He asked who you were, and now he knows: ${full(s, war)}.` : 'He asked who you were.'); }
      else if (q.real) { if (q.falls > 1) { q.out = { how: 'hospital', when }; end = 'He is alive, but he will not fly again in your war.'; } else { q.back = s.flights + 3; end = 'Word is that he is alive. He will be back.'; } }
      else if (f.lived) { q.back = s.flights + 2; end = 'He walked away from it. You have not seen the last of him.'; } else { q.out = { how: 'dead', when }; end = 'Nobody got out.'; }
      tell(`${by} shot down ${q.id}. ${end}`);
    } else if (did) tell(`${q.id} ${did}.${f.quit ? ' He went home hit.' : ''}`); else tell(d.duel === q.id && f.quit ? `${q.id} turned for home. The day is yours, and he knows it.` : f.quit ? `${q.id} went home hurt.` : `${q.id} got away${q.met > 1 ? ' again' : ''}.`);
  }
  for (const [m, n] of Object.entries(L.men)) { const q = memo(s, m); q.kills = (q.kills || 0) + n; note(s, when, `${m} brought ${n > 1 ? n : 'one'} down.`); }
  if (r.absent) { const n = r.claims.filter(q => q.ok).length; if (n) memo(s, r.leader).kills = (memo(s, r.leader).kills || 0) + n; }
  if (!r.absent) { for (const m of new Set(L.saved)) { memo(s, m).saved = (memo(s, m).saved || 0) + 1; tell(`${m} shot one off your tail.`); } for (const m of new Set(L.helped)) { memo(s, m).owes = (memo(s, m).owes || 0) + 1; tell(`You shot one off ${m}'s tail. ${m} is telling everybody.`); } }
  for (const m of r.lost) note(s, when, d.made ? `${m} was shot down${s.lost[m] ? ' and did not come back.' : ' and is in hospital.'}` : `${m} did not come back.`);
  for (const t of says) note(s, when, t); return says;
}
// New pilots who have lasted get a name from the others. Not while the second flight is out, which knows them by the old one
export function christen(s, war, when = '') {
  if (s.pending || s.sortie) return []; const said = [], names = NICKNAMES[war.id] || NICKNAMES.sixty; s.named ||= 0;
  s.extra = (s.extra || []).map(m => { if (!/^New pilot/.test(m) || (s.men?.[m]?.flown || 0) < 2) return m; let nick; do { const i = s.named++, k = Math.floor(i / names.length); nick = names[i % names.length] + (k ? ` ${k + 1}` : ''); } while (s.lost[nick] || s.men?.[nick]); s.men[nick] = s.men[m]; delete s.men[m]; for (const q of Object.values(all(s))) q.got = q.got.map(g => g === m ? nick : g); said.push(`${m} has lasted. The others call him ${nick} now.`); return nick; });
  for (const t of said) note(s, when, t); return said;
}
// The men, for the book: those here, and those who are not
export function men(s, war) {
  const on = pool(s, war), q = m => s.men?.[m] || { tired: 0, flown: 0 }, day = id => id === 'patrol' ? 'on a patrol' : war.missions.find(m => m.id === id)?.date || '';
  return { here: on.map(m => ({ name: m.name, flown: q(m.name).flown, kills: q(m.name).kills || 0, saved: q(m.name).saved || 0, state: q(m.name).hurt ? 'In hospital' : m.worn ? 'Worn out' : m.tired ? 'Tired' : 'Fit' })).sort((a, b) => b.kills - a.kills || b.flown - a.flown), lost: Object.entries(s.lost).map(([name, id]) => ({ name, when: day(id), kills: q(name).kills || 0 })) };
}
