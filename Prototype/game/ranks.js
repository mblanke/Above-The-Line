// The ladder of every campaign: the ranks and posts from the bottom up, what each takes, and where you stand. No graphics, so Node can test it.
// s.rank stays what the rest of the game asks about: 0 and 1 follow, 2 leads a flight, 3 has the squadron. s.grade is the rung of the ladder.
// Each rung asks for so many flights and successes SINCE THE LAST ONE, so promotions keep coming. A success is a job done or a confirmed victory.
// The ranks are real. How fast you rise is ours: see docs/career.md.
//   rank: how you are called; name: what the parade is for; level: s.rank; was: the s.rank of careers saved before there was a ladder
//   post: waits until war.vacancy; nco: not yet an officer; badge: what he wears of it (insignia.js); look: a new badge that the parade shows from near by; stripes: on a French cuff
const r = (id, level, flights, wins, rank, name, say, about, more = {}) => ({ id, level, flights, wins, rank, name: name || rank, say, about, goal: `${flights} flights and ${wins} ${wins === 1 ? 'success' : 'successes'} after the step before`, ...more });

export const BRITISH = {
  sergeant: { id: 'start', level: 0, rank: 'Sergeant', nco: true, badge: 'sergeant' },
  flight: r('role1', 0, 2, 1, 'Flight Sergeant', '', 'You are promoted to Flight Sergeant.', 'A crown above the three stripes. Not every pilot was an officer. James McCudden held this rank before he learnt to fly, and ended as a Major with the Victoria Cross.', { nco: true, badge: 'flight', look: true }),
  second: r('star1', 0, 2, 1, 'Second Lieutenant', '', 'You are given a commission: Second Lieutenant.', 'An officer now, with one star on the shoulder. McCudden was a Flight Sergeant when his commission came, on 1 January 1917.', { was: 0, badge: 'second' }),
  first: r('star2', 1, 2, 1, 'Lieutenant', '', 'You are promoted to Lieutenant.', 'Two stars on the shoulder now. They are the star of the Order of the Bath, in gilding metal.', { was: 1, badge: 'first' }),
  captain: r('star3', 2, 3, 2, 'Captain', '', 'You are promoted to Captain. The flight is yours.', 'Three stars, and the flight is yours. From now on the others follow you. The rank came with the job, and was often only temporary.', { was: 2, badge: 'captain' }),
};
export const GERMAN = {
  first: { id: 'start', level: 0, rank: 'Unteroffizier', nco: true, badge: 'unteroffizier' },
  sergeant: r('role1', 0, 2, 1, 'Vizefeldwebel', '', 'You are promoted to Vizefeldwebel.', 'The senior sergeant\'s rank. Sebastian Festner held it in Jasta 11, and was one of its best pilots.', { nco: true, badge: 'vizefeldwebel', look: true }),
  deputy: r('role2', 0, 2, 1, 'Offizierstellvertreter', '', 'You are made Offizierstellvertreter: an officer\'s work, without the commission.', 'A deputy officer. He did an officer\'s duty, but was not one.', { nco: true, badge: 'stellvertreter', look: true }),
  leutnant: r('role3', 0, 2, 1, 'Leutnant', 'Leutnant der Reserve', 'You are commissioned: Leutnant der Reserve.', 'An officer now, of the reserve.', { was: 0, badge: 'leutnant', look: true }),
  ober: r('role6', 2, 3, 1, 'Oberleutnant', '', 'You are promoted to Oberleutnant.', 'The next real rank, and a slow one: many famous pilots died as Leutnant. Wilhelm Reinhard led Jasta 11 for a time as Oberleutnant.', { badge: 'ober', look: true }),
};
const wing = (name, say, about) => r('role4', 1, 2, 1, name.rank, name.post, say, about, { was: 1, badge: 'leutnant' }), kette = r('role5', 2, 3, 1, 'Leutnant, leading a Kette', 'Leader of a Kette', 'You are to lead a Kette of your own. The others follow you now.', 'Not a new rank: you stay a Leutnant. But a Kette, a small flight of its own, now follows you.', { was: 2, badge: 'leutnant' });
const staffel = about => r('command', 3, 3, 1, 'Oberleutnant, commanding Jasta 11', 'Leader of Jagdstaffel 11', 'The Staffel is yours.', about, { was: 3, post: true, badge: 'ober' });
const haupt = (flights, wins, rank, about) => r('role7', 3, flights, wins, rank, 'Hauptmann', 'You are promoted to Hauptmann.', about, { badge: 'hauptmann', look: true });
const BOELCKE = 'A captain. Few fighter pilots got this far: Oswald Boelcke did on 21 May 1916, ten days after his 25th birthday, as the youngest in the army.';

export const rung = r;       // for longwar.js, which has a ladder of its own
export const LADDER = {
  sixty: [BRITISH.sergeant, BRITISH.flight, BRITISH.second, BRITISH.first, BRITISH.captain,
    r('role5', 2, 3, 2, 'Captain, deputy to the Major', 'Deputy to the Major', 'When the Major is away, the squadron is yours for the day.', 'Not a new rank: you stay a Captain. But you are the first of the flight commanders, and next in line.', { badge: 'captain' }),
    r('command', 3, 3, 2, 'Major, commanding 60 Squadron', '', 'You are promoted to Major. The squadron is yours.', 'A crown in place of the stars. Eighteen pilots, and you decide who flies. In the real war Cochran-Patrick was given the squadron.', { was: 3, post: true, badge: 'major', look: true }),
    r('role7', 3, 4, 2, 'Lieutenant-Colonel, still with 60 Squadron', 'Lieutenant-Colonel', 'You are promoted to Lieutenant-Colonel. A wing is waiting for you, and it can wait a little longer.', 'A crown and a star. A Lieutenant-Colonel had a wing of several squadrons, and a desk. That you go on flying with the squadron is our addition.', { badge: 'colonel', look: true })],
  sq24: [BRITISH.sergeant, BRITISH.flight, BRITISH.second, BRITISH.first, BRITISH.captain,
    r('command', 3, 2, 1, 'Captain, leading the squadron in the air', 'Leading 24 Squadron in the air', 'The Major hands you the squadron in the air.', 'You stay a Captain, and Major Hawker keeps the command, as he did until his death. But he leaves it to you who flies and where. That is our addition.', { was: 3, post: true, badge: 'captain' }),
    r('role7', 3, 4, 2, 'Major, still with 24 Squadron', 'Major', 'You are promoted to Major. A squadron of your own is waiting, once this one can spare you.', 'A crown in place of the stars. Alan Wilkinson, a flight commander here, was made Major and given 23 Squadron in May 1917. That you stay on for now is our addition.', { badge: 'major', look: true })],
  jasta: [GERMAN.first, GERMAN.sergeant, GERMAN.deputy, GERMAN.leutnant,
    wing({ rank: 'Leutnant, wingman to the Rittmeister', post: 'Wingman to the Rittmeister' }, 'The Rittmeister wants you on his wing.', 'Not a new rank: you stay a Leutnant. But from now on you fly beside the red Albatros.'), kette, GERMAN.ober,
    staffel('You now decide who flies. In the real war Karl Allmenröder led the Staffel after Lothar was wounded, and he was still a Leutnant.'), haupt(5, 3, 'Hauptmann, commanding Jasta 11', BOELCKE + ' The cavalry called the same rank Rittmeister, which is why Richthofen had that title.')],
  circus: [GERMAN.first, GERMAN.sergeant, GERMAN.leutnant,
    wing({ rank: 'Leutnant, the leader\'s wingman', post: 'The leader\'s wingman' }, 'The Rittmeister wants you near him.', 'Not a new rank: you stay a Leutnant. But you now fly in the leader\'s own Kette. He chose his men himself, and those who did not suit him were gone the same day.'), kette, GERMAN.ober,
    staffel('You now decide who flies. In the real war Jasta 11 had one temporary leader after another that summer.'), haupt(4, 2, 'Hauptmann, commanding Jasta 11', BOELCKE + ' The cavalry called the same rank Rittmeister, which is why Richthofen had that title.')],
  fa62: [GERMAN.first, GERMAN.sergeant, { ...GERMAN.leutnant, flights: 3 },
    r('role4', 1, 3, 2, 'Leutnant, with a Fokker of your own', 'A Fokker of your own', 'The captain gives you a Fokker of your own.', 'Not a new rank: you stay a Leutnant. But you no longer have to ask whose turn it is.', { was: 1, badge: 'leutnant' }),
    r('role5', 2, 3, 2, 'Leutnant, leading the Fokkers', 'Leader of the Fokkers in the air', 'You lead when the Fokkers go up together. The others follow you now.', 'Not a new rank: you stay a Leutnant. When two or three Fokkers go up together, you go first.', { was: 2, badge: 'leutnant' }),
    { ...GERMAN.ober, flights: 4, about: 'The next real rank, and a slow one in peacetime. The war, and the newspapers, made it quicker for the first fighter pilots.' },
    r('command', 3, 3, 2, 'Oberleutnant, in charge of the Fokkers', 'In charge of the Fokkers at Douai', 'The Fokkers at Douai are yours to send where you like.', 'There was no such post that we could find: it is our addition. Fighters were still lent to the reconnaissance sections. The first real Jagdstaffeln came in August 1916.', { was: 3, post: true, badge: 'ober' }), haupt(2, 1, 'Hauptmann, in charge of the Fokkers', BOELCKE)],
  lafayette: [{ id: 'start', level: 0, rank: 'Caporal', was: 0, stripes: 'caporal' },
    r('galon1', 1, 2, 1, 'Sergent', '', 'You are promoted to Sergent.', 'One gold stripe on the cuff. The Americans joined through the Foreign Legion, so everybody starts near the bottom.', { was: 1, stripes: 'sergent', look: true }),
    r('galon2', 2, 3, 2, 'Adjudant', '', 'You are promoted to Adjudant. A patrol of your own follows you now.', 'From now on a patrol follows you. Raoul Lufbery was made Adjudant after his fifth victory, in October 1916.', { was: 2, stripes: 'adjudant', look: true }),
    r('galon4', 2, 3, 2, 'Adjudant-chef', '', 'You are promoted to Adjudant-chef.', 'The highest rank below an officer. The stripe is gold now, with a red line in it.', { stripes: 'adjudantchef', look: true }),
    r('galon3', 3, 3, 2, 'Sous-lieutenant, leading the escadrille in the air', 'Sous-lieutenant, leading in the air', 'You are made Sous-lieutenant. In the air, the escadrille is yours.', 'An officer\'s single gold stripe. Captain Thenault keeps the command, as he really did until January 1918. But in the air they follow you.', { was: 3, post: true, stripes: 'officer', look: true }),
    r('galon5', 3, 3, 2, 'Lieutenant, leading the escadrille in the air', 'Lieutenant', 'You are promoted to Lieutenant.', 'Two gold stripes.', { stripes: 'lieutenant', look: true }),
    r('galon6', 3, 3, 2, 'Capitaine, leading the escadrille in the air', 'Capitaine', 'You are promoted to Capitaine.', 'Three gold stripes, as many as Captain Thenault. That two captains flew in one escadrille is our addition.', { stripes: 'captain', look: true })],
  n23: [{ id: 'start', level: 0, rank: 'Caporal', was: 0, stripes: 'caporal' },
    r('galon1', 1, 2, 1, 'Sergent', '', 'You are promoted to Sergent.', 'One gold stripe on the cuff. Most French fighter pilots were corporals and sergeants. Maxime Lenoir began in the cavalry.', { was: 1, stripes: 'sergent', look: true }),
    r('galon2', 2, 3, 2, 'Adjudant', '', 'You are promoted to Adjudant. A patrol of your own follows you now.', 'From now on a patrol follows you. In most escadrilles the best pilots were adjudants and not officers.', { was: 2, stripes: 'adjudant', look: true }),
    r('galon4', 2, 3, 2, 'Adjudant-chef', '', 'You are promoted to Adjudant-chef.', 'The highest rank below an officer. The stripe is gold now, with a red line in it.', { stripes: 'adjudantchef', look: true }),
    r('galon3', 3, 3, 2, 'Sous-lieutenant, leading the escadrille in the air', 'Sous-lieutenant, leading in the air', 'You are made Sous-lieutenant. In the air, the escadrille is yours.', 'An officer\'s single gold stripe. Captain de Beauchamp keeps the command, as he really did until his death. But in the air they follow you.', { was: 3, post: true, stripes: 'officer', look: true }),
    r('galon5', 3, 3, 2, 'Lieutenant, leading the escadrille in the air', 'Lieutenant', 'You are promoted to Lieutenant.', 'Two gold stripes.', { stripes: 'lieutenant', look: true }),
    r('galon6', 3, 3, 2, 'Capitaine, leading the escadrille in the air', 'Capitaine', 'You are promoted to Capitaine.', 'Three gold stripes, as many as Captain de Beauchamp. That two captains flew in one escadrille is our addition.', { stripes: 'captain', look: true })],
};

const place = war => war.missions.findIndex(m => m.id === war.vacancy);
export const jobs = s => s.jobs ?? (s.log || []).filter(l => l.ok).length;
const good = s => jobs(s) + s.victories;
// The rung he stands on. A career saved before there was a ladder keeps its rank, and what it has done beyond that counts towards the next
export function grade(s, war) {
  const L = war.ladder; if (s.grade !== undefined && L[s.grade]?.level === s.rank && s.mark) return s.grade;
  const g = s.grade = L.findIndex(q => q.was === s.rank), sum = k => L.slice(1, g + 1).reduce((n, q) => n + q[k], 0); s.mark = { flights: Math.min(s.flights, sum('flights')), good: Math.min(good(s), sum('wins')) }; return g;
}
export const step = (s, war) => war.ladder[grade(s, war)];
export const title = (s, war) => step(s, war).rank;
// What the men on the airfield call you
export const called = (s, war) => { const q = step(s, war), w = q.rank.split(',')[0]; return war.french ? 'mon ami' : war.side === 'C' ? `Herr ${w === 'Vizefeldwebel' ? 'Feldwebel' : w}` : q.nco ? 'Sergeant' : 'sir'; };
// What is still missing for the next rung: null at the top
export function missing(s, war) {
  const g = grade(s, war), next = war.ladder[g + 1]; if (!next) return null; const f = Math.min(next.flights, s.flights - s.mark.flights), w = Math.min(next.wins, good(s) - s.mark.good), at = place(war);
  return { next, flights: next.flights - f, wins: next.wins - w, wait: next.post && s.day < at ? war.missions[at].date.replace(/,.*/, '') : '', part: (f + w) / (next.flights + next.wins) };
}
export const ready = (s, war) => { const m = missing(s, war); return !!m && m.flights <= 0 && m.wins <= 0 && !m.wait; };
// Goes up one rung and returns it. Of what he did beyond the need, one flight and one success carry over: enough to help, not enough to be promoted twice in a week
export function promote(s, war) {
  const q = war.ladder[++s.grade]; s.mark = { flights: Math.max(s.mark.flights + q.flights, s.flights - 1), good: Math.max(s.mark.good + q.wins, good(s) - 1) }; s.rank = q.level; return q;
}
// Back to the bottom, for a new man after the old one is gone
export const start = s => Object.assign(s, { rank: 0, grade: 0, jobs: 0, mark: { flights: 0, good: 0 } });
const WORD = ['no', 'one', 'two', 'three', 'four', 'five'], few = (n, one, many) => `${WORD[n] || n} more ${n === 1 ? one : many}`;
// The next step and what is still missing, in a line or two
export function ahead(s, war) {
  const m = missing(s, war); if (!m) return `You have reached the top: ${title(s, war)}.`; const need = [m.flights > 0 && few(m.flights, 'flight', 'flights'), m.wins > 0 && few(m.wins, 'success', 'successes') + ' (a job done or a victory)'].filter(Boolean).join(' and ');
  return `Next: ${m.next.name}. ${need ? `You need ${need}.` : m.wait ? '' : 'One more flight will do it.'}${m.wait ? `${need ? ' ' : ''}The post is free from ${m.wait}.` : ''}`.trim();
}
