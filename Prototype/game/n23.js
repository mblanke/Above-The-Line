// Escadrille N 23 at Verdun, March to December 1916: the first campaign with a French squadron under a French pilot. Same tags and fields as campaign.js.
// It is flown where it happened, over the front of Verdun: verdun/when.js picks the line of the day, and `at` below puts each mission on its place.
// Unless a fact names them, who flew beside you, how many enemies there were, the hour, the weather and which machine you had that day are our choice. Sources and disputes: docs/verdun.md
import { LADDER } from './ranks.js';
import { VERDUN } from './region.js';
import { front, place } from './country.js';
import './lafayette-types.js';
import './pioneers.js';
import './early-types.js';

// [north, metres east of the lines] of a real place, moved a little if need be. Real raids went twenty kilometres over; we stop at DEEP, on the way there.
// The other fronts read this file too, for the names and the dates. There the points mean nothing, and nobody flies them
const DEEP = 5500;
const at = (lat, lon, dn = 0, de = 0) => {
  if (!VERDUN) return [dn, 1500 + de];
  const [n, e] = place(lat, lon);
  return [n + dn, Math.min(DEEP, e - front(n)) + de];
};
const N11 = 'nieuport11',
  N17 = 'nieuport_fr',
  E3 = 'fokker_e3',
  E4 = 'fokker_e4',
  LVG = 'lvg',
  ALB = 'albatros_c1',
  D2 = 'albatros_d2',
  HAL = 'halberstadt',
  WIKI = 'https://en.wikipedia.org/wiki/';
export const SOURCES = {
  n23: ['Escadrille 23, Albin Denis', 'http://albindenis.free.fr/Site_escadrille/escadrille023.htm'],
  n23b: ['Escadrille 23, second page, Albin Denis', 'http://albindenis.free.fr/Site_escadrille/escadrille023_2.htm'],
  lenoir: ['Maxime Lenoir\'s victories, The Aerodrome', 'https://theaerodrome.com/aces/france/lenoir.php'],
  casale: ['Jean Casale, as14-18', 'https://www.as14-18.net/Casale'],
  pulpe: ['Eduard Pulpe', WIKI + 'Eduard_Pulpe'],
  navarre: ['Jean Navarre, as14-18', 'https://as14-18.net/Navarre'],
  rockets: ['22 May 1916 and Le Prieur\'s rockets, IRSEM', 'https://www.irsem.fr/storage/file_manager_files/2025/03/22-mai-1916-le-prieur.pdf'],
  boelcke: ['Oswald Boelcke at Verdun', 'https://www.morthomme.com/en/oswald-boelcke-en/'],
  field: ['Boelcke\'s own reports', 'https://www.gutenberg.org/ebooks/30011'],
  guide: ['Michelin guide to Verdun (1919)', 'https://gutenberg.org/files/53408/53408-h/53408-h.htm'],
  october: ['The counter-attack of 24 October 1916', 'https://roadstothegreatwar-ww1.blogspot.com/2016/10/100-years-ago-rollback-at-verdun-begins.html'],
  temps: ['Beauchamp\'s death, after Le Temps of 20 December 1916', 'http://indre1418soldats.canalblog.com/archives/2016/12/17/34583425.html'],
};
export const MISSIONS = [
  // ---------- spring: the sky is taken back ----------
  { id: 'sweep', where: 'Fleury to Douaumont', date: '2 March 1916', title: 'Sweep the sky', tag: 'reconstructed', job: 'patrol', weather: 'snow', wind: 6, cloud: 0.55, flight: ['Lenoir', 'Casale'], lead: 'Lenoir', points: [at(49.2167, 5.4389, 600, 700)], foes: [[LVG, '', 0.4, 'recon'], [E3, '', 0.46], [E3, '', 0.4]], foeAt: at(49.2167, 5.4389, 800, 2300),
    brief: 'The fort of Douaumont has been lost for five days. Our guns are blind, because nothing of ours that carries an observer comes back. General Pétain has sent for Commandant de Rose and told him to sweep the sky. So the fighters no longer wait to be asked: they go up in patrols and look for trouble. Lenoir leads. It is snowing on the hills.',
    fact: 'Pétain gave Charles de Tricornot de Rose his order on 28 February, and every fighter squadron that could be found was brought to Verdun. On 2 March Jean Navarre of N 67 shot down a two-seater between Fleury and Douaumont. That N 23 met anybody here that day is our addition.', src: ['navarre', 'n23'] },
  { id: 'dun', where: 'on the way to Dun-sur-Meuse', date: '17 March 1916', title: 'Three cameras for Dun', tag: 'reconstructed', job: 'escort', call: 'Stay with the camera machines', ward: ['morane', 'Camera crew'], wardName: 'The camera machines', wardLivery: 'french', wards: 3, wind: 5, cloud: 0.35, flight: ['Garet', 'Lenoir', 'Pulpe'], lead: 'Lenoir', from: 200, points: [at(49.262, 5.268, 0, 700), at(49.262, 5.268, -1500, 300)], foes: [[E3, '', 0.5], [E3, '', 0.46], [E3, '', 0.42], [E3, '', 0.38]], foeAt: at(49.262, 5.268, 300, 2800),
    brief: 'The staff wants photographs of Dun, where the enemy\'s trains stop. Three two-seaters will take them, and four of you go along. Down the Meuse, over the bend, and there will be Fokkers. They will want the cameras, not you. See that they get neither.',
    fact: 'Three two-seat Nieuports with four small ones round them met about ten Germans at 2,500 to 2,800 metres. Garet was hit in the foot. Lieutenant Rimbault, an observer, lost a leg. Lenoir and Pulpe shared a Fokker over Dun. Dun lies seventeen kilometres over the lines and we turn back earlier. We have no two-seat Nieuport, so you see Moranes.', src: ['n23', 'lenoir'] },
  { id: 'maucourt', hour: 'early', where: 'north of Maucourt', date: '20 March 1916', title: 'The Russian', tag: 'reconstructed', job: 'patrol', wind: 5, cloud: 0.4, flight: ['Pulpe'], lead: 'Pulpe', points: [at(49.234, 5.5305, 500, -2400)], foes: [[E3, '', 0.48], [LVG, '', 0.44, 'recon'], [E3, '', 0.4]], foeAt: at(49.234, 5.5305, 700, -900),
    brief: 'Pulpe comes from Riga, was a schoolteacher, and was learning to fly in France when the war found him. He is thirty-five, which is old for this. He likes to attack three at once. He says that then at least one of them is always looking the wrong way.',
    fact: 'Eduard Pulpe attacked three enemies over the plain and shot one down north of Maucourt. He did the same at Consenvoye on 31 March. On 9 April he left for Russia, and he was killed there on 2 August 1916. He was alone here: your company is our addition.', src: ['pulpe', 'n23'] },
  { id: 'esnes', where: 'near Esnes', date: '9 April 1916', title: 'The captain\'s Fokker', tag: 'reconstructed', job: 'intercept', wind: 6, cloud: 0.45, flight: ['Beauchamp', 'de Lage'], lead: 'Beauchamp', from: -5600, points: [at(49.209, 5.2155, 0, 1100)], foes: [[LVG, '', 0.45, 'recon'], [E3, '', 0.54], [E3, '', 0.44]], foeAt: at(49.209, 5.2155, 200, 2900),
    brief: 'They are attacking on both banks of the river at once, and you can hear it in the mess with the windows shut. Their airmen are over our guns behind Hill 304. Captain de Beauchamp is not a man who sends others. He is already in his machine.',
    fact: 'Captain Louis Robert de Beauchamp, who commanded the squadron, shot down a Fokker near Esnes with Lieutenant de Lage. That day the Germans attacked on both banks. That evening Pétain wrote the order that ends: Courage, we shall get them.', src: ['n23', 'guide'] },
  { id: 'very', where: 'near Véry', date: '27 April 1916', title: 'Deitz', tag: 'reconstructed', job: 'patrol', form: true, wind: 7, cloud: 0.5, flight: ['Casale', 'Deitz', 'Garet'], lead: 'Casale', points: [at(49.2605, 5.077, -700, -3000)], foes: [[E3, '', 0.52], [E3, '', 0.46], [E3, '', 0.4]], foeAt: at(49.2605, 5.077, -500, -1300),
    brief: 'West of the river, towards the Argonne. The Germans come out of the woods there and are back over them before you have turned. Keep together. Deitz tends to go down after the first one he sees.',
    fact: 'Deitz of N 23 was killed near Véry that day. The page that gives us his name says little more, so the rest of this flight is ours.', src: ['n23'] },
  // ---------- summer: the mill ----------
  { id: 'balloons', hour: 'early', where: 'in front of Flabas', date: '22 May 1916', title: 'Rockets', tag: 'reconstructed', job: 'balloon', call: 'Burn a balloon', wind: 4, cloud: 0.3, flight: ['Beauchamp', 'Nungesser'], lead: 'Beauchamp', points: [at(49.262, 5.4, 0, -3600)], balloons: [[...at(49.262, 5.4, 0, -3600), 1100], [...at(49.262, 5.4, 1500, -3500), 1100]], late: true, foes: [[E3, '', 0.48], [E3, '', 0.42]], foeAt: at(49.262, 5.4, -900, -1600),
    brief: 'In an hour General Mangin attacks the fort of Douaumont, and six balloons are looking at him. A naval officer called Le Prieur has fixed rockets to the struts of eight Nieuports. The captain has one, and so has Nungesser, who came over with his jaw full of gold. You have only your gun. Dive steeply, go close, and don\'t follow it down.',
    fact: 'Eight Nieuports from several squadrons went up with electrically fired rockets, and six balloons burned. Beauchamp\'s was the one over Flabas. Adjudant Réservat was forced down and taken prisoner. The infantry got onto the fort and was thrown off again two days later. The game has no rockets. It shows two of the balloons, nearer than they stood.', src: ['rockets', 'n23b'] },
  { id: 'brieulles', where: 'on the way to Brieulles', date: '29 May 1916', title: 'The Corsican', tag: 'reconstructed', job: 'patrol', wind: 5, cloud: 0.35, flight: ['Casale', 'Lenoir', 'Brindejonc'], lead: 'Casale', from: 200, points: [at(49.268, 5.235, 0, -100)], foes: [[LVG, '', 0.48, 'recon'], [LVG, '', 0.42, 'recon'], [E3, '', 0.5]], foeAt: at(49.268, 5.235, 300, 1500),
    brief: 'Casale has "Le Corse" painted on his machine, for those who cannot hear it. With you is a new man whom everybody in France knows. Brindejonc des Moulinais flew from Paris to Warsaw in a day, in 1913. He is quite modest about it. He has never shot at anybody.',
    fact: 'Casale and Lenoir claimed an enemy at Brieulles, which was counted only as probable. Marcel Brindejonc des Moulinais came to the squadron that day. That he flew at once is our addition, and Brieulles is ten kilometres further than we go.', src: ['casale', 'n23'] },
  { id: 'septsarges', hour: 'noon', where: 'towards Septsarges', date: '17 June 1916', title: 'Half past two', tag: 'reconstructed', job: 'intercept', prey: 'two-seaters', wind: 5, cloud: 0.4, flight: ['Lenoir', 'Ingold'], lead: 'Lenoir', points: [at(49.262, 5.176, 0, -500)], foes: [[LVG, '', 0.5, 'recon'], [LVG, '', 0.42, 'recon'], [E3, '', 0.46]], foeAt: at(49.262, 5.176, 200, 1100),
    brief: 'Bad news to start with: Navarre was shot down this morning over the Argonne. He is alive, but he will not be back soon. Meanwhile somebody is directing the guns onto the road behind Hill 304, every day after lunch. Lenoir has looked at his watch and says we should go and spoil it.',
    fact: 'At half past two Lenoir brought down an LVG at Septsarges. Jean Navarre had shot down his last enemy at six that morning and was then badly wounded. He never fought again. That Ingold and you were with Lenoir is our addition.', src: ['lenoir', 'navarre'] },
  { id: 'gas', hour: 'evening', where: 'between Douaumont and Étain', date: '22 June 1916', title: 'The evening before', tag: 'reconstructed', job: 'patrol', form: true, wind: 3, cloud: 0.3, haze: 1.6, flight: ['Lenoir', 'Casale', 'Baumont'], lead: 'Lenoir', points: [at(49.2035, 5.51, 0, -700)], foes: [[LVG, '', 0.48, 'recon'], [E3, '', 0.52], [E3, '', 0.45], [E3, '', 0.4]], foeAt: at(49.2035, 5.51, 200, 1100),
    brief: 'The shelling has changed. The shells come over by the thousand and hardly make a sound when they burst. The gunners are putting their masks on. Something is coming tomorrow. Whoever is flying over there tonight is there to see whether it works, so go and take that away from them.',
    fact: 'At eight in the evening Lenoir won a fight between Douaumont and Étain. The next morning the Germans attacked towards Fleury after a night of gas shells, and took Thiaumont and the village. Verdun itself was four kilometres further. Who flew with him is our choice.', src: ['lenoir', 'guide'] },
  { id: 'nineteenth', hour: 'evening', where: 'near Douaumont', date: '27 June 1916', title: 'The man from Sivry', tag: 'reconstructed', job: 'patrol', wind: 5, cloud: 0.4, flight: ['Garet', 'Brindejonc'], lead: 'Garet', points: [at(49.2167, 5.4389, 300, -1200)], foes: [[E4, 'Boelcke', 0.76], [E3, '', 0.5], [E3, '', 0.42]], foeAt: at(49.2167, 5.4389, 600, 700), high: 100,
    brief: 'There is a field near Sivry, on the river, close enough to the lines for them to see you coming. Six Fokkers live there under one man, and he does not waste his time. If one of them stays high and does nothing, look at that one. He is choosing.',
    fact: 'That evening Oswald Boelcke shot down his nineteenth near Douaumont. It was his last at Verdun: Immelmann was dead, and the Kaiser would not risk both. He was sent on a journey to the east, and came back in September with the first Jagdstaffeln. That N 23 met him that evening is our addition.', src: ['boelcke', 'field'] },
  { id: 'garet', where: 'over our own field, at Vadelaincourt', date: '2 July 1916', title: 'Over our own roof', tag: 'reconstructed', job: 'intercept', wind: 4, cloud: 0.35, flight: ['Garet', 'Brindejonc'], lead: 'Garet', from: -14500, points: [VERDUN ? [3400, -12500] : [0, -300]], foes: [[ALB, '', 0.46, 'recon'], [E3, 'Neuhaus', 0.52]], foeAt: VERDUN ? [3700, -10800] : [200, 1500],
    brief: 'They are over the aerodrome. There is a hospital beside it, with a red cross on the roof. No time for orders. Garet is off already, and Brindejonc is running.',
    fact: 'Garet and Brindejonc met two Germans at 2,500 metres near Vadelaincourt. Brindejonc ran out of cartridges. Garet collided with the Fokker of Leutnant Werner Neuhaus of Flieger-Abteilung 203, and both men were killed. In the game nobody has to collide.', src: ['n23'] },
  // ---------- late summer and autumn ----------
  { id: 'etain', ride: N17, where: 'towards Étain', date: '30 July 1916', title: 'Two for two', tag: 'reconstructed', job: 'patrol', wind: 5, cloud: 0.4, flight: ['Lenoir', 'Brindejonc'], lead: 'Lenoir', from: -400, points: [at(49.205, 5.59, 0, -3000)], foes: [[LVG, '', 0.5, 'recon'], [ALB, '', 0.44, 'recon'], [E3, '', 0.5]], foeAt: at(49.205, 5.59, 300, -1300),
    brief: 'The big attack is on the Somme now, and Verdun has gone quieter. Quieter means that you can sometimes hear one shell and then the next. Lenoir and Brindejonc are going out over the plain, and there is room for a third.',
    fact: 'Lenoir and Brindejonc shared a victory, and one source gives them two: a Fokker or an Albatros, and an LVG, somewhere between Souilly and Étain. Lenoir now had a new Nieuport of his own. The day you change to the stronger Nieuport is our choice.', src: ['lenoir', 'n23'] },
  { id: 'friends', ride: N17, where: 'behind Verdun', date: '18 August 1916', title: 'Look at the cockades', tag: 'reconstructed', job: 'intercept', wind: 6, cloud: 0.6, haze: 1.4, flight: ['Brindejonc', 'Baumont'], lead: 'Brindejonc', from: -8600, points: [VERDUN ? [3000, -6200] : [0, -300]], foes: [[LVG, '', 0.52, 'recon'], [E3, '', 0.46]], foeAt: VERDUN ? [3200, -4500] : [200, 1500],
    brief: 'A two-seater has been reported on our side, above the road from Bar-le-Duc, where the lorries go by one every fourteen seconds. Half the squadrons in the sector have heard the same and are up as well. So look at the wings before you shoot. In the haze everything is a German.',
    fact: 'Brindejonc des Moulinais was killed near Vadelaincourt that day, aged twenty-four. One account says that two French Nieuports took him for a German and shot him down. Another says that his machine broke up. The two-seater is ours.', src: ['n23', 'n23b'] },
  { id: 'fromezey', ride: N17, where: 'towards Fromezey', date: '25 September 1916', title: 'Trompe la Mort', tag: 'reconstructed', job: 'intercept', prey: 'two-seaters', wind: 6, cloud: 0.4, flight: ['Lenoir', 'Casale'], lead: 'Lenoir', from: 200, points: [at(49.2045, 5.5735, 0, -2400)], foes: [[LVG, '', 0.62, 'recon'], [LVG, '', 0.5, 'recon'], [HAL, '', 0.5]], foeAt: at(49.2045, 5.5735, 200, -800),
    brief: 'The captain is just back from the Ruhr. He and Daucourt flew to Essen yesterday, two men in two aeroplanes, and dropped their bombs on Krupp. Lenoir does not say much about it. He has a skull painted on his machine with "Trompe la Mort" under it, and somebody has seen a big one over the plain, with three men in it.',
    fact: 'Lenoir brought down a three-seater at Fromezey and was wounded doing it. It was his eleventh and last. We have no three-seater, so you meet two good two-seaters. Beauchamp and Daucourt had bombed Essen in Sopwiths on the 24th.', src: ['lenoir', 'n23'] },
  // ---------- the forts are retaken ----------
  { id: 'fort', ride: N17, where: 'the road behind Douaumont', date: '24 October 1916', title: 'In the fog, at twenty to twelve', tag: 'reconstructed', job: 'strafe', call: 'Fire on the road', weather: 'mist', wind: 4, cloud: 0.7, flight: ['Beauchamp', 'Casale', 'Daucourt'], lead: 'Beauchamp', points: [at(49.227, 5.462, 0, 300)], foes: [[HAL, '', 0.48], [D2, '', 0.42]], foeAt: at(49.227, 5.462, 400, 2200), late: true,
    brief: 'At twenty to twelve three divisions get up and walk to Douaumont. There is so much fog that they will do it by compass. Nobody expects us to fly. The captain says that if the infantry can go, so can we. Keep low, find the road behind the fort, and stop whatever is on it.',
    fact: 'The infantry went at 11.40 in thick fog and had the fort by the evening. Beauchamp attacked a column on the road. His gun jammed, so he went on diving at it without firing until it scattered. We made the fog thinner, so that you can see the ground.', src: ['n23', 'october', 'guide'] },
  { id: 'hardaumont', ride: N17, where: 'over Hardaumont', date: '25 October 1916', title: 'Lenoir\'s last patrol', tag: 'reconstructed', job: 'escort', call: 'Guard the artillery machine', ward: ['farman', 'Farman crew'], wardName: 'The Farman', wards: 1, wind: 7, cloud: 0.5, flight: ['Lenoir', 'Casale', 'Baumont'], lead: 'Lenoir', points: [at(49.213, 5.447, 0, 200), at(49.213, 5.447, 1300, 200)], foes: [[D2, 'Schramm', 0.6], [D2, '', 0.5], [HAL, '', 0.44]], foeAt: at(49.213, 5.447, 200, 2300),
    brief: 'Lenoir is back, with his arm still stiff, and he has one of the new SPADs. The guns have a new line to shoot at and they need a Farman over it. The Germans have fighters here again, and they are not Fokkers any more: two guns, a round body, and faster than you.',
    fact: 'Maxime Lenoir did not come back. He is thought to have fallen near Hardaumont in SPAD number 116, to Vizefeldwebel Arno Schramm of Jasta 7. He was twenty-seven and had eleven victories. The sources put it on the 23rd, the 24th or the 25th. He flies a Nieuport here, like the rest of you. What he was guarding is our choice.', src: ['n23', 'lenoir'] },
  { id: 'casale', ride: N17, hour: 'noon', where: 'behind Bezonvaux', date: '24 November 1916', title: 'Two in one day', tag: 'reconstructed', job: 'balloon', call: 'Burn a balloon', wind: 7, cloud: 0.45, flight: ['Casale'], lead: 'Casale', points: [at(49.2375, 5.4685, 0, 0)], balloons: [[...at(49.2375, 5.4685, 0, 0), 1100], [...at(49.2375, 5.4685, 1500, 100), 1100]], late: true, foes: [[D2, '', 0.46], [HAL, '', 0.4]], foeAt: at(49.2375, 5.4685, -900, 1800),
    brief: 'The first clear sky for two weeks, and they have their balloons up like washing. They can see right into the ravines, where our people are carrying up shells for something in December. Casale wants two. You had better make sure he gets home from the first.',
    fact: 'Jean Casale attacked two balloons that day. One was confirmed and the other counted as probable. Where they stood is not in our sources, so the place is ours. He lived through the war and was killed in a flying accident in 1923.', src: ['casale'] },
  { id: 'brabant', ride: N17, hour: 'early', where: 'Brabant-sur-Meuse', date: '10 December 1916', title: 'What the river hides', tag: 'reconstructed', job: 'intercept', prey: 'two-seaters', wind: 8, cloud: 0.6, haze: 1.3, flight: ['Casale', 'Baumont'], lead: 'Casale', points: [at(49.2715, 5.3155, -1500, -2600)], foes: [[LVG, '', 0.55, 'recon'], [ALB, '', 0.46, 'recon'], [D2, '', 0.45]], foeAt: at(49.2715, 5.3155, -1300, -900),
    brief: 'We have moved to Souilly, where the general sleeps, and the mud is of a better class. There is another attack in five days. It will go up those bare hills beside the river, and their camera machines have noticed. Casale says we should break the cameras.',
    fact: 'Casale shot down an enemy at Brabant-sur-Meuse. The squadron had moved from Vadelaincourt to Souilly on 6 December. Who was with him, and what the enemy was doing there, is our choice.', src: ['casale', 'n23'] },
  { id: 'louvemont', ride: N17, where: 'Beaumont and Ornes', date: '15 December 1916', title: 'Ten o\'clock', tag: 'reconstructed', job: 'look', wind: 9, cloud: 0.7, haze: 1.3, archie: 0.5, flight: ['Beauchamp', 'Casale'], lead: 'Beauchamp', points: [at(49.253, 5.41, 0, -300), at(49.2528, 5.4718, 0, 200)], foes: [[LVG, '', 0.46, 'recon'], [D2, '', 0.48]], foeAt: at(49.2528, 5.4718, 200, 2100),
    brief: 'Four divisions went over at ten, and since then nobody knows where they are. Louvemont, Pepper Hill and Bezonvaux have been French for some hours, or perhaps not. Look at Beaumont and at Ornes and see who is on the road, and which way they are walking.',
    fact: 'The attack took Vacherauville, Pepper Hill, Louvemont, Chambrettes and, by the 18th, Bezonvaux. The front was then nearly where it had been on 24 February. That N 23 made this flight is our addition.', src: ['guide', 'n23'] },
  { id: 'beauchamp', ride: N17, where: 'over the wood of Vaux', date: '17 December 1916', title: 'The captain goes first', tag: 'reconstructed', job: 'patrol', form: true, wind: 8, cloud: 0.55, flight: ['Beauchamp', 'Casale', 'Baumont'], lead: 'Beauchamp', from: -5600, points: [at(49.2, 5.448, 0, 2100)], foes: [[D2, '', 0.56], [D2, '', 0.5], [ALB, '', 0.5, 'recon'], [HAL, '', 0.44]], foeAt: at(49.2, 5.448, 200, 3900),
    brief: 'In a month he has been over Munich, dropped his bombs on the station, crossed the Alps and landed near Venice. The minister wants him alive and has said so in writing. He has read the letter and put it in his pocket. There is firing over the forts, and he goes first, as he always does.',
    fact: 'Louis Robert de Beauchamp was killed that day over the wood of Vaux, in a fight with four of the enemy. He was twenty-nine. The crew of a two-seater of Flieger-Abteilung 252, Dostler and Boes, probably shot him down. The letter in the orders is our addition.', src: ['temps', 'n23'] },
];
export const PARTS = [
  { start: 'sweep', name: 'The sky over Verdun, spring 1916', when: 'March and April 1916', enemy: [E3, LVG], men: ['Beauchamp', 'Lenoir', 'Casale', 'Pulpe', 'Garet', 'Deitz', 'de Lage', 'Ingold', 'Baumont'], until: { Pulpe: 'esnes', Deitz: 'balloons' } },
  { start: 'balloons', name: 'The mill, summer 1916', when: 'May to July 1916', title: 'The mill on the Meuse', enemy: [E3, LVG], men: ['Beauchamp', 'Lenoir', 'Casale', 'Garet', 'Ingold', 'Baumont', 'Brindejonc', 'Nungesser'], until: { Garet: 'etain', Nungesser: 'brieulles', Ingold: 'etain' }, since: { Brindejonc: 'brieulles' },
    text: 'It worked. The Fokkers come over in twos and threes now, and not for long, and our guns can see again. It has not stopped the shells. The men on the ground call this place the mill. Commandant de Rose, who made the fighters into an army of their own, was killed on 11 May showing generals what an aeroplane could do. On the other side a man called Boelcke has a field at Sivry, eleven kilometres behind the lines.' },
  { start: 'etain', name: 'Summer and autumn 1916', when: 'July to September 1916', title: 'After the worst of it', enemy: [E3, HAL], men: ['Beauchamp', 'Lenoir', 'Casale', 'Brindejonc', 'Baumont', 'Daucourt'], until: { Brindejonc: 'fromezey' }, since: { Daucourt: 'friends' },
    text: 'Garet is dead, and so is Ingold, who came home wounded and died three days later. On 1 July the English and the French attacked on the Somme, and the German guns began to leave. On the 11th they tried once more, and reached the ditch of the last fort before the city. That was as far as they came. You have a new Nieuport, with more wing and a gun that fires through the propeller.' },
  { start: 'fort', name: 'The forts, autumn 1916', when: 'October to December 1916', title: 'The way back', enemy: [D2, HAL], men: ['Beauchamp', 'Lenoir', 'Casale', 'Daucourt', 'Baumont'], until: { Lenoir: 'casale', Daucourt: 'brabant' },
    text: 'All September the big guns have been coming up, two of them so big that they need a railway each. General Nivelle and General Mangin want Douaumont back. The Germans have done some thinking as well: their fighters are gathered in squadrons now, and they have the Albatros. The captain has bombed Essen. He would like to know what else is within reach.' },
];

// ---------- paint ----------
// A long red band down the side with each man's own emblem in an oval on it: that is sourced (Albin Denis), and so are "Le Corse" for Casale, "Max" for Lenoir's first and the skull for his later ones.
// How wide the band was, its exact red and the shape of the skull are by eye. A man whose emblem we could not find has an empty oval
const RED = '#a3281f',
  INK = '#1c1b1a',
  BONE = '#efe8d6';
const word = (g, t, size) => {
  g.fillStyle = INK;
  g.font = `700 ${size}px Oswald, "Arial Narrow", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, 0, 0.01);
};
function skull(g) {
  const dot = (x, y, a, b, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, 7);
    g.fill();
  };
  g.strokeStyle = INK;
  g.lineWidth = 0.03;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(-0.2 * s, -0.01);
    g.lineTo(0.2 * s, 0.11);
    g.stroke();
  }
  dot(0, -0.03, 0.095, 0.09, INK);
  g.fillStyle = INK;
  g.fillRect(-0.055, 0.03, 0.11, 0.07);
  dot(-0.036, -0.025, 0.026, 0.028, BONE);
  dot(0.036, -0.025, 0.026, 0.028, BONE);
  g.fillStyle = BONE;
  for (const x of [-0.025, 0, 0.025]) g.fillRect(x - 0.004, 0.055, 0.008, 0.04);
}
const band = draw => (slug, nose, at) => {
  const mid = slug === 'nieuport_11' ? 3.25 : 3.35;
  at(mid, g => {
    g.fillStyle = RED;
    g.fillRect(-1.05, -0.065, 2.1, 0.13);
    g.fillStyle = INK;
    g.beginPath();
    g.ellipse(0, 0, 0.32, 0.18, 0, 0, 7);
    g.fill();
    g.fillStyle = BONE;
    g.beginPath();
    g.ellipse(0, 0, 0.3, 0.16, 0, 0, 7);
    g.fill();
    draw?.(g);
  });
};
const marked = draw => ({ marking: 'roundel_fr', badge: band(draw) });
export const LIVERIES = { n23: marked(), n23_lenoir: marked(skull), n23_casale: marked(g => word(g, 'LE CORSE', 0.13)) };
const OWN = { Lenoir: 'n23_lenoir', Casale: 'n23_casale', Nungesser: 'french' };

const men = [...new Set([...PARTS.flatMap(p => p.men), ...MISSIONS.flatMap(m => m.flight)])];
export const N23 = { id: 'n23', side: 'A', french: true, type: N11, ward: ['farman', 'Farman crew'], wards: 'Farmans', wardLivery: 'french', mark: 'n23', missions: MISSIONS, parts: PARTS, roster: men, sources: SOURCES, name: 'Escadrille N 23', join: 'Join Escadrille N 23', unit: 'The escadrille', hq: 'The army', posts: ['New pilot', 'Patrol leader', 'Leading in the air'], field: 'The squadron\'s aerodrome',
  ground: 'You fly over Verdun itself. The hills, the river, the villages and the forts are where they were. The front lines are drawn by eye from the villages that changed hands, and the woods and trenches are ours.',
  skill: { Beauchamp: 0.66, Lenoir: 0.74, Casale: 0.7, Pulpe: 0.66, Garet: 0.56, Deitz: 0.48, 'de Lage': 0.52, Ingold: 0.52, Baumont: 0.52, Brindejonc: 0.56, Nungesser: 0.78, Daucourt: 0.52 }, // our estimates
  livery: Object.fromEntries(men.map(m => [m, OWN[m] || 'n23'])), ranks: ['Caporal', 'Sergent', 'Adjudant', 'Sous-lieutenant, leading the escadrille in the air'],
  about: `${MISSIONS.length} missions, from March to December 1916, with a French squadron through the whole battle of Verdun. The front moves under you, from the loss of Douaumont to the day it is taken back.`,
  real: ['Pulpe', 'Deitz', 'Garet', 'Ingold', 'Brindejonc', 'Lenoir', 'Beauchamp'],
  vacancy: 'fromezey', end: 'You came through',
  ladder: LADDER.n23, steps: LADDER.n23.slice(1),
  medals: [{ id: 'croix', name: 'Croix de guerre with palm', goal: 'your first confirmed victory', about: 'A bronze cross with crossed swords, on a green ribbon with thin red stripes. France created it in April 1915. The bronze palm stands for a citation by an army, the highest kind.', when: s => s.victories >= 1 },
    { id: 'militaire', name: 'Médaille militaire', goal: 'four confirmed victories', about: 'Silver and gold, on a yellow ribbon edged with green. It is for soldiers and sergeants, and for generals who have commanded armies, but not for the officers in between. Lenoir was given his on 1 April 1916.', when: s => s.victories >= 4 },
    { id: 'legion', name: 'Knight of the Légion d\'honneur', goal: 'seven confirmed victories', about: 'Five white arms on a red ribbon, with a wreath above. Lenoir was given his on 29 August 1916.', when: s => s.victories >= 7 }] };
