// The Verdun front in 1916: everything drawn by hand on top of the surveyed map (places.js, lines.js, ground.js and woods.js, made by Tools/terrain/verdun.py).
// Points are [latitude, longitude]. The map itself is turned (TURN in region.js): "up" on it is west-north-west, so a list from the top of the map to the bottom
// runs from the Argonne in the west to the Woëvre plain in the east. What each thing rests on, and how far it can be trusted: docs/verdun.md
import { LINE } from '../region.js';
import { FORESTS } from './woods.js';

// The middle of no man's land, from the Argonne to Saint-Mihiel. Which villages and forts each side held is sourced; the line between them is by eye
const ARGONNE = [
    [49.232, 4.905],
    [49.221, 4.94],
    [49.212, 4.975],
    [49.211, 5.004],
    [49.204, 5.035],
    [49.2045, 5.0705],
  ],
  HEIGHTS = [
    [49.0813, 5.6043],
    [49.0607, 5.6008],
    [49.0353, 5.6001],
    [48.9677, 5.5721],
    [48.8898, 5.5387],
    [48.8614, 5.5314],
    [48.8239, 5.6097],
  ];
export const LINES = {
  // The evening of 20 February 1916, before the attack: from in front of Avocourt over Brabant and the Bois des Caures to the plain at Fromezey
  feb16: [
    ...ARGONNE,
    [49.213, 5.105],
    [49.222, 5.14],
    [49.241, 5.163],
    [49.2505, 5.185],
    [49.2615, 5.222],
    [49.267, 5.255],
    [49.2725, 5.291],
    [49.281, 5.307],
    [49.2835, 5.335],
    [49.283, 5.36],
    [49.285, 5.395],
    [49.281, 5.425],
    [49.272, 5.452],
    [49.2625, 5.478],
    [49.2535, 5.511],
    [49.235, 5.538],
    [49.2215, 5.575],
    [49.207, 5.592],
    [49.184, 5.607],
    [49.157, 5.638],
    [49.134, 5.6385],
    [49.1024, 5.6367],
    [49.0613, 5.6223],
    [49.034, 5.6113],
    [48.9761, 5.5869],
    [48.8946, 5.5525],
    [48.8581, 5.5427],
    [48.8239, 5.6097],
  ],
  // Late February to early June 1916: Fort Douaumont and the plain lost, Fort Vaux, Hill 304 and the Mort-Homme still held
  apr16: [
    ...ARGONNE,
    [49.211, 5.105],
    [49.2145, 5.14],
    [49.2195, 5.165],
    [49.2275, 5.195],
    [49.231, 5.215],
    [49.2335, 5.24],
    [49.2385, 5.262],
    [49.2365, 5.287],
    [49.224, 5.315],
    [49.2165, 5.355],
    [49.2205, 5.383],
    [49.2195, 5.405],
    [49.2145, 5.424],
    [49.2115, 5.441],
    [49.2065, 5.459],
    [49.2065, 5.478],
    [49.2055, 5.498],
    [49.188, 5.505],
    [49.17, 5.517],
    [49.154, 5.531],
    [49.1355, 5.572],
    [49.119, 5.588],
    [49.103, 5.6],
    ...HEIGHTS,
  ],
  // From late June 1916: Hill 304, the Mort-Homme, Thiaumont, Fleury and Fort Vaux lost
  july16: [
    ...ARGONNE,
    [49.211, 5.105],
    [49.2125, 5.14],
    [49.2165, 5.165],
    [49.2215, 5.195],
    [49.224, 5.215],
    [49.2235, 5.24],
    [49.2235, 5.262],
    [49.224, 5.283],
    [49.219, 5.315],
    [49.2155, 5.355],
    [49.2165, 5.383],
    [49.211, 5.403],
    [49.2015, 5.418],
    [49.1915, 5.431],
    [49.1895, 5.446],
    [49.195, 5.461],
    [49.1935, 5.481],
    [49.189, 5.496],
    [49.181, 5.505],
    [49.17, 5.517],
    [49.154, 5.531],
    [49.1355, 5.572],
    [49.119, 5.588],
    [49.103, 5.6],
    ...HEIGHTS,
  ],
  // November 1916: both forts taken back. The line really moved on 24 October and 2 November
  nov16: [
    ...ARGONNE,
    [49.211, 5.105],
    [49.2125, 5.14],
    [49.2165, 5.165],
    [49.2215, 5.195],
    [49.224, 5.215],
    [49.2235, 5.24],
    [49.2235, 5.262],
    [49.224, 5.283],
    [49.219, 5.315],
    [49.2155, 5.355],
    [49.2195, 5.383],
    [49.2215, 5.403],
    [49.223, 5.42],
    [49.2235, 5.436],
    [49.2205, 5.45],
    [49.2155, 5.466],
    [49.2135, 5.483],
    [49.2045, 5.501],
    [49.187, 5.507],
    [49.17, 5.517],
    [49.154, 5.531],
    [49.1355, 5.572],
    [49.119, 5.588],
    [49.103, 5.6],
    ...HEIGHTS,
  ],
  // After 15 December 1916: Louvemont, the Chambrettes and Bezonvaux taken back
  dec16: [
    ...ARGONNE,
    [49.211, 5.105],
    [49.2125, 5.14],
    [49.2165, 5.165],
    [49.2215, 5.195],
    [49.224, 5.215],
    [49.2235, 5.24],
    [49.2235, 5.262],
    [49.224, 5.283],
    [49.2225, 5.315],
    [49.227, 5.355],
    [49.237, 5.378],
    [49.2435, 5.4],
    [49.2455, 5.42],
    [49.244, 5.44],
    [49.241, 5.456],
    [49.238, 5.473],
    [49.226, 5.486],
    [49.2065, 5.503],
    [49.187, 5.509],
    [49.17, 5.517],
    [49.154, 5.531],
    [49.1355, 5.572],
    [49.119, 5.588],
    [49.103, 5.6],
    ...HEIGHTS,
  ],
};
export const FRONTLINE = LINES[LINE];
const FEB = LINE === 'feb16',
  WON = LINE === 'nov16' || LINE === 'dec16'; // the French are going forward again

// country.js asks by latitude how a stretch of front is. On this map that is kilometres up from the middle, where the Argonne is +25, Hill 304 +13, the Meuse +5, Douaumont -1, Étain -15
const up = km => 49.19 + (km * 1000) / 111230;
// How many more shell holes than at Arras, and how many of them hold water. Guesses, but nothing was shelled as Verdun was
export const POUNDED = { feb16: 0.8, apr16: 1.7, july16: 2.3, nov16: 2.4, dec16: 2.4 }[LINE],
  WET = { feb16: 0.5, apr16: 0.5, july16: 0.25, nov16: 0.7, dec16: 0.6 }[LINE];
// The share of single shell holes with water in them
export const PUDDLES = { feb16: 0.6, apr16: 0.6, july16: 0.34, nov16: 0.8, dec16: 0.8 }[LINE];
// How badly the ground was shelled, 0 to 1.25
export const TORN = (
  FEB
    ? [
        [-30, 0.25],
        [-19, 0.7],
        [-16, 0.25],
        [-6, 0.3],
        [8, 0.4],
        [16, 0.4],
        [22, 1.1],
        [24, 0.6],
        [30, 0.6],
      ]
    : [
        [-30, 0.25],
        [-19, 0.7],
        [-16, 0.3],
        [-8, 0.6],
        [-5, 1.25],
        [4, 1.25],
        [6, 0.9],
        [9, 1.2],
        [15, 1.2],
        [18, 0.8],
        [22, 1.1],
        [24, 0.6],
        [30, 0.6],
      ]
).map(([km, how]) => [up(km), how]);
// The ground that was fought over and left behind, and how much of it is bare earth, 0 to 1. Behind the Germans for most of the year, behind the French once they had taken it back.
// It reaches as far as the shells of both sides fell day after day, not to the line of February: beyond Louvemont the fighting had passed in two days
const RIGHT = LINES.dec16.filter(([, lon]) => lon > 5.32 && lon < 5.51),
  REACH = [
    ...ARGONNE,
    ...LINES.feb16.slice(6, 9),
    [49.249, 5.185],
    [49.25, 5.222],
    [49.254, 5.255],
    [49.25, 5.293],
    ...RIGHT,
    ...LINES.july16.slice(-14),
  ];
export const WASTE = FEB
  ? null
  : { from: LINE === 'apr16' ? LINES.apr16 : LINES.july16, to: REACH, how: { apr16: 0.6, july16: 0.92, nov16: 0.98, dec16: 0.95 }[LINE] };
// Where the guns were busiest, and shells a second on a kilometre there and elsewhere, from [the French, the Germans]. Guesses
export const ATTACK = { feb16: [-5, 9], apr16: [-6, 16], july16: [-6, 15], nov16: [-6, 5], dec16: [-5, 5] }[LINE].map(up),
  FIRE = {
    feb16: [
      [0.05, 0.2],
      [0.01, 0.02],
    ],
    apr16: [
      [0.18, 0.28],
      [0.02, 0.025],
    ],
    july16: [
      [0.26, 0.26],
      [0.02, 0.02],
    ],
    nov16: [
      [0.24, 0.14],
      [0.02, 0.015],
    ],
    dec16: [
      [0.24, 0.12],
      [0.02, 0.015],
    ],
  }[LINE];

// What was left behind of the lines of February
export const TRENCHES = FEB ? [] : [{ name: 'Old line of February', p: LINES.feb16.filter(([, lon]) => lon > 5.15 && lon < 5.6) }];

// Woods of the battlefield by hand: [lat, lon, half length, half width, true bearing of the long side, smashed]. The names are real, the outlines are by eye.
// They were woods in February 1916 and broken stumps by the summer. The forests all round are in woods.js
const BATTLE = !FEB,
  SUMMER = !FEB && LINE !== 'apr16';
const NAMED = [
  [49.2775, 5.4055, 1150, 700, 95, BATTLE], // Bois des Caures
  [49.2835, 5.362, 900, 620, 80, BATTLE], // Bois de Haumont
  [49.291, 5.335, 900, 600, 60, BATTLE], // Bois de Consenvoye
  [49.2805, 5.4275, 700, 420, 100, BATTLE], // Bois de Ville
  [49.2715, 5.4475, 900, 520, 110, BATTLE], // Herbebois
  [49.268, 5.4235, 520, 360, 90, BATTLE], // Bois de Wavrille
  [49.2475, 5.4265, 950, 480, 100, BATTLE], // Bois des Fosses
  [49.243, 5.4545, 800, 420, 100, BATTLE], // Bois de la Chaume
  [49.2365, 5.4135, 520, 300, 60, BATTLE], // Bois Chauffour
  [49.2215, 5.4105, 700, 340, 45, BATTLE], // Bois d'Haudromont
  [49.2225, 5.4585, 1050, 430, 95, BATTLE], // Bois d'Hardaumont
  [49.2115, 5.4475, 700, 330, 100, BATTLE], // Bois de la Caillette
  [49.2005, 5.4475, 900, 430, 75, BATTLE], // Bois de Vaux-Chapitre
  [49.2035, 5.4615, 420, 230, 90, BATTLE], // Bois Fumin
  [49.189, 5.4745, 620, 340, 100, SUMMER], // Bois de la Laufée
  [49.179, 5.4405, 1000, 520, 70, false], // Bois de l'Hôpital
  [49.279, 5.268, 1300, 520, 100, false], // Bois de Forges
  [49.2435, 5.268, 1050, 430, 100, BATTLE], // Bois des Corbeaux and Bois de Cumières
  [49.1945, 5.2865, 1200, 480, 80, false], // Bois Bourrus, full of French guns
  [49.2245, 5.1255, 1300, 800, 60, BATTLE], // Bois d'Avocourt
  [49.239, 5.1415, 1200, 700, 40, BATTLE], // Bois de Malancourt
];
export const WOODS = [
  ...NAMED.map(([lat, lon, l, w, way, s]) => [lat, lon, l, w, ((24 - way) * Math.PI) / 180, s]),
  ...FORESTS.map(f => [...f, false]),
];

// The crowns of the forests seen from above (forest.js): two colours they run between, and a third in single trees. Bare oak and beech until May, and again from November
export const ROOF = {
  feb16: ['#6b5f50', '#7a6b58', '#57564a'],
  apr16: ['#6f6b4a', '#7b7050', '#66763f'],
  july16: ['#42562d', '#54663a', '#637043'],
  nov16: ['#75624a', '#806545', '#6a5f4e'],
  dec16: ['#665b4e', '#746656', '#565549'],
}[LINE];

// Flying fields. The keys are those of the Arras fields, whose plans and buildings they borrow. The villages are right, the fields are set by eye on level ground beside them
export const FIELDS = {
  filescamp: LINE === 'dec16' ? [49.0265, 5.273] : [49.0767, 5.2699], // Souilly from 6 December; Vadelaincourt before that
  brayelle: [49.4467, 5.4118], // Jametz
  roucourt: [49.3002, 5.219], // for Sivry, but some kilometres west of it: the meadow by the river there is too narrow for our plan of a field
};
export const NAMES = { filescamp: LINE === 'dec16' ? 'Souilly' : 'Vadelaincourt', brayelle: 'Jametz', roucourt: 'Sivry' };

// How badly the houses of each place were hit, 0 to 1 (towns.js). Places beside the line follow the rule for all fronts. By eye
const all = (names, how) => Object.fromEntries(names.split(',').map(t => [t, how]));
export const HIT = {
  Verdun: FEB ? 0.12 : LINE === 'apr16' ? 0.34 : 0.45,
  Vauquois: 0.97,
  Boureuilles: 0.85,
  Varennes: 0.6,
  Clermont: 0.7, // burnt in September 1914
  ...(FEB
    ? {}
    : all(
        'Haumont,Beaumont,Louvemont,Ornes,Bezonvaux,Vaux,Damloup,Douaumont,Samogneux,Brabant,Vacherauville,Forges,Regnéville,Béthincourt,Malancourt,Haucourt',
        LINE === 'apr16' ? 0.92 : 0.98,
      )),
  ...(FEB
    ? {}
    : {
        Fleury: SUMMER ? 0.99 : 0.85,
        Cumières: SUMMER ? 0.98 : 0.8,
        Bras: 0.75,
        Charny: 0.7,
        Marre: 0.6,
        Chattancourt: 0.85,
        Esnes: 0.85,
        Avocourt: 0.9,
        Eix: 0.75,
        Belleville: 0.35,
        Fresnes: 0.75,
        Étain: 0.55,
        Maucourt: 0.7,
        Dieppe: 0.75,
        Montzéville: 0.5,
      }),
};

// Landmarks (landmarks.js). turn: from north to south on the ground is a good way round on this map
const ROUND = (-66 * Math.PI) / 180;
export const SIGHTS = [
  {
    build: 'fort',
    town: 'Fort Douaumont',
    at: [49.2166, 5.439],
    turn: ROUND,
    clear: [270, 230],
    color: 0xa99c84,
    hurt: FEB ? 0 : LINE === 'apr16' ? 0.6 : 1,
    size: 1,
  },
  {
    build: 'fort',
    town: 'Fort Vaux',
    at: [49.2, 5.47],
    turn: ROUND + 0.35,
    clear: [200, 170],
    color: 0xa99c84,
    hurt: FEB ? 0 : LINE === 'apr16' ? 0.5 : 1,
    size: 0.62,
  },
  {
    build: 'verdun',
    town: 'Verdun',
    church: true,
    at: [49.1592, 5.3823],
    turn: ROUND + 0.25,
    clear: [50, 20],
    color: 0xd6cdb8,
    hurt: FEB ? 0 : 0.5,
  },
];

// Trains: which railway of lines.js, whose, how far from the lines (metres east of them), how many. Which trains ran is invented
export const SERVICES = [
  [0, 'A', d => d < -7500, 2], // Sainte-Menehould towards Verdun, under German fire near Aubréville
  [1, 'A', d => d < -6000, 1], // up the Meuse to Dugny
  [3, 'C', d => d > 5000, 3], // Stenay to Sivry
  [4, 'C', d => d > 5000, 3], // Étain to Spincourt
];

// Fields by season. Layer in the close-up pictures, share under leaf, how common, colours. Which field holds what is invented. None for spring: as at Arras
const BARE = [
  { layer: 0, cover: 0.84, odds: 0.26, leaf: ['#66693f', '#6d6e44', '#5f643b'] },
  { layer: 3, cover: 0.3, odds: 0.2, leaf: ['#938459', '#9c8d62'] },
  { layer: 1, cover: 0.35, odds: 0.14, leaf: ['#5f7440', '#667a45'] },
  { layer: 2, cover: 0, odds: 0.2, leaf: ['#8b8060'] },
  { layer: 0, cover: 0.84, odds: 0.2, leaf: ['#756c4c', '#7d7453', '#6a6546'] },
];
export const CROPS = {
  feb16: BARE,
  july16: [
    { layer: 0, cover: 0.88, odds: 0.28, leaf: ['#64783a', '#6b7d3e', '#5c7038'] },
    { layer: 1, cover: 0.88, odds: 0.3, leaf: ['#8c8f4a', '#9a9750', '#7d8844'] },
    { layer: 1, cover: 0.8, odds: 0.14, leaf: ['#4f6a31', '#587236'] },
    { layer: 2, cover: 0, odds: 0.06, leaf: ['#8b8060'] },
    { layer: 0, cover: 0.86, odds: 0.22, leaf: ['#707541', '#7a7b4a', '#656f3d'] },
  ],
  nov16: BARE,
  dec16: BARE,
}[LINE];
