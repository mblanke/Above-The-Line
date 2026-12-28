// The Somme front, 1916 and 1918: everything drawn by hand on top of the surveyed map (places.js, lines.js, ground.js, made by Tools/terrain/somme.py).
// Points are [latitude, longitude]. What each rests on, and how far it can be trusted: docs/somme.md
import { LINE } from '../region.js';

// The middle of no man's land, north to south. Each distance north has one place on the line, so stretches that really ran east to west are drawn on a slant
const NORTH16 = [
    [50.3, 2.81],
    [50.262, 2.79],
    [50.245, 2.76],
    [50.207, 2.683],
    [50.178, 2.648],
    [50.139, 2.638],
    [50.115, 2.652],
    [50.1, 2.664],
  ],
  SOUTH16 = [
    [49.8, 2.758],
    [49.775, 2.76],
    [49.74, 2.765],
    [49.68, 2.77],
  ];
const LINES = {
  // The old line, from the autumn of 1915 to the morning of 1 July 1916
  july16: [
    ...NORTH16,
    [50.085, 2.652],
    [50.072, 2.664],
    [50.06, 2.674],
    [50.046, 2.683],
    [50.033, 2.69],
    [50.021, 2.689],
    [50.01, 2.7],
    [50.002, 2.706],
    [49.995, 2.722],
    [49.989, 2.765],
    [49.982, 2.797],
    [49.97, 2.813],
    [49.957, 2.79],
    [49.94, 2.785],
    [49.92, 2.79],
    [49.91, 2.796],
    [49.885, 2.8],
    [49.866, 2.785],
    [49.85, 2.774],
    [49.826, 2.78],
    ...SOUTH16,
  ],
  // Late July and August 1916: the second German line taken from Bazentin to Longueval, and the French at the gates of Péronne
  aug16: [
    ...NORTH16,
    [50.085, 2.652],
    [50.072, 2.664],
    [50.058, 2.678],
    [50.049, 2.7],
    [50.044, 2.735],
    [50.038, 2.775],
    [50.028, 2.813],
    [50.012, 2.822],
    [49.995, 2.836],
    [49.975, 2.872],
    [49.95, 2.893],
    [49.925, 2.9],
    [49.905, 2.87],
    [49.878, 2.83],
    [49.85, 2.785],
    [49.826, 2.782],
    ...SOUTH16,
  ],
  // After Thiepval, Combles and Morval had fallen, at the end of September 1916
  sept16: [
    ...NORTH16,
    [50.085, 2.652],
    [50.075, 2.664],
    [50.069, 2.69],
    [50.064, 2.725],
    [50.0595, 2.765],
    [50.055, 2.805],
    [50.05, 2.84],
    [50.042, 2.871],
    [50.03, 2.882],
    [50.01, 2.9],
    [49.99, 2.925],
    [49.97, 2.915],
    [49.95, 2.905],
    [49.927, 2.915],
    [49.905, 2.879],
    [49.878, 2.845],
    [49.85, 2.8],
    [49.826, 2.785],
    ...SOUTH16,
  ],
  // When the battle was called off, late November 1916
  nov16: [
    ...NORTH16,
    [50.09, 2.672],
    [50.082, 2.702],
    [50.076, 2.75],
    [50.07, 2.795],
    [50.064, 2.835],
    [50.056, 2.862],
    [50.045, 2.882],
    [50.03, 2.918],
    [50.01, 2.93],
    [49.988, 2.93],
    [49.965, 2.922],
    [49.95, 2.91],
    [49.927, 2.917],
    [49.9, 2.878],
    [49.878, 2.862],
    [49.845, 2.832],
    [49.826, 2.789],
    ...SOUTH16,
  ],
  // In front of Amiens, from the first days of April to 8 August 1918
  1918: [
    [50.3, 2.85],
    [50.26, 2.815],
    [50.235, 2.797],
    [50.2, 2.765],
    [50.172, 2.745],
    [50.15, 2.715],
    [50.137, 2.7],
    [50.126, 2.665],
    [50.112, 2.65],
    [50.095, 2.645],
    [50.06, 2.645],
    [50.04, 2.648],
    [50.02, 2.642],
    [50, 2.637],
    [49.985, 2.632],
    [49.973, 2.621],
    [49.96, 2.604],
    [49.945, 2.606],
    [49.92, 2.594],
    [49.905, 2.563],
    [49.89, 2.557],
    [49.868, 2.539],
    [49.845, 2.534],
    [49.815, 2.52],
    [49.79, 2.496],
    [49.774, 2.473],
    [49.74, 2.465],
    [49.68, 2.47],
  ],
  // The evening of 9 August 1918, two days after the great attack. North of Albert nothing had moved
  '1918aug': [
    [50.3, 2.85],
    [50.26, 2.815],
    [50.235, 2.797],
    [50.2, 2.765],
    [50.172, 2.745],
    [50.15, 2.715],
    [50.137, 2.7],
    [50.126, 2.665],
    [50.112, 2.65],
    [50.095, 2.645],
    [50.06, 2.645],
    [50.04, 2.648],
    [50.02, 2.642],
    [50, 2.64],
    [49.98, 2.647],
    [49.96, 2.665],
    [49.935, 2.7],
    [49.905, 2.733],
    [49.87, 2.755],
    [49.835, 2.765],
    [49.8, 2.745],
    [49.77, 2.722],
    [49.72, 2.715],
    [49.68, 2.715],
  ],
};
export const FRONTLINE = LINES[LINE];
// What is told once for two lines close together in time
const L18 = LINE.startsWith('1918'),
  K = { aug16: 'sept16', '1918aug': '1918' }[LINE] || LINE;
// Places on the line as east by north, for asking which side of an older line something lay on
const east = (line, lat) => {
  const p = LINES[line];
  let i = 1;
  while (i < p.length - 1 && p[i][0] > lat) i++;
  const [a, b] = [p[i - 1], p[i]];
  return a[1] + ((b[1] - a[1]) * (a[0] - lat)) / (a[0] - b[0]);
};

// How many more shell holes than at Arras, and how many of them hold water. Guesses
export const POUNDED = { july16: 0.9, sept16: 1.7, nov16: 2.1, 1918: 1.1 }[K],
  WET = { july16: 0.18, sept16: 0.35, nov16: 0.72, 1918: 0.3 }[K];
// How badly the ground was shelled, 0 to 1.25, by latitude
export const TORN = {
  july16: [
    [49.7, 0.25],
    [49.88, 0.4],
    [49.97, 0.55],
    [50.02, 0.75],
    [50.09, 0.7],
    [50.15, 0.4],
    [50.3, 0.4],
  ],
  sept16: [
    [49.7, 0.4],
    [49.85, 0.8],
    [49.98, 1],
    [50.01, 1.2],
    [50.07, 1.25],
    [50.09, 0.9],
    [50.15, 0.4],
    [50.3, 0.4],
  ],
  nov16: [
    [49.7, 0.4],
    [49.84, 1],
    [49.98, 1],
    [50.01, 1.25],
    [50.08, 1.25],
    [50.1, 0.9],
    [50.15, 0.4],
    [50.3, 0.4],
  ],
  1918: [
    [49.7, 0.3],
    [49.86, 0.55],
    [49.95, 0.4],
    [50.05, 0.6],
    [50.15, 0.5],
    [50.3, 0.6],
  ],
}[K];
// The ground that was fought over and left behind: between the line of 1 July 1916 and the present one, or that of the end of the battle. how: how much of it is still bare earth, 0 to 1. Guesses
export const WASTE = LINE === 'july16' ? null : { from: LINES.july16, to: L18 ? LINES.nov16 : null, how: { aug16: 0.72, sept16: 0.85, nov16: 0.95, 1918: 0.42, '1918aug': 0.36 }[LINE] };
// Where the guns were busiest [from, to], and shells a second on a kilometre there and elsewhere, from [the British and French, the Germans]. Guesses
export const ATTACK = K === '1918' ? [49.83, 49.96] : [49.96, 50.095],
  FIRE = {
    july16: [
      [0.2, 0.07],
      [0.015, 0.01],
    ],
    sept16: [
      [0.32, 0.14],
      [0.03, 0.015],
    ],
    nov16: [
      [0.15, 0.08],
      [0.02, 0.012],
    ],
    1918: [
      [0.12, 0.12],
      [0.03, 0.02],
    ],
  }[K];

// German lines in the rear, roughly; in 1918, what was left of the lines of 1916
export const TRENCHES = {
  july16: [
    {
      name: 'Second line',
      p: [
        [50.095, 2.7],
        [50.065, 2.712],
        [50.049, 2.738],
        [50.036, 2.772],
        [50.026, 2.812],
        [50.012, 2.832],
        [49.985, 2.852],
        [49.955, 2.85],
        [49.925, 2.845],
        [49.89, 2.84],
      ],
    },
    {
      name: 'Third line',
      p: [
        [50.085, 2.775],
        [50.06, 2.81],
        [50.045, 2.845],
        [50.02, 2.89],
        [49.99, 2.912],
      ],
    },
  ],
  sept16: [
    {
      name: 'Le Transloy line',
      p: [
        [50.095, 2.8],
        [50.078, 2.845],
        [50.06, 2.88],
        [50.04, 2.9],
        [50.015, 2.93],
      ],
    },
  ],
  1918: [{ name: 'Old line of 1916', p: LINES.july16.filter(([a]) => a < 50.12 && a > 49.76) }],
}[LINE === 'nov16' ? 'sept16' : K];

const S = LINE !== 'july16', // the woods on the battlefield were stumps after the summer
  L = L18;
// Woods: [lat, lon, half length, half width, turn, smashed]. Named ones are real, sized by eye
export const WOODS = [
  [50.0415, 2.7855, 330, 300, 0.7, S], // High Wood
  [50.0245, 2.813, 480, 380, 0, S], // Delville Wood
  [50.0145, 2.7565, 900, 420, 1.4, S], // Mametz Wood
  [50.0085, 2.8035, 650, 200, 1.5, S], // Trônes Wood
  [50.011, 2.789, 380, 230, 1.3, S], // Bernafay Wood
  [50.0565, 2.672, 700, 330, 1.2, 1], // Thiepval Wood
  [50.0385, 2.6575, 1000, 480, 1.4, L], // Aveluy Wood
  [50.031, 2.7535, 420, 260, 0.2, S], // Bazentin wood
  [50.001, 2.93, 1300, 700, 0.6, S], // Saint-Pierre-Vaast Wood
  [50.143, 2.652, 480, 260, 0.3, 1], // Gommecourt Wood
  [50.21, 2.42, 2600, 1300, 0.2, 0], // Lucheux forest
  [49.8655, 2.474, 1100, 620, 0, 0], // Bois l'Abbé
  [49.8935, 2.5545, 520, 230, 0.3, L], // Vaire Wood
  [49.8315, 2.5285, 520, 260, 0.2, L], // Hangard Wood
  [49.7875, 2.503, 900, 480, 0.3, L], // Moreuil Wood
  [49.921, 2.665, 900, 420, 0.1, 0], // Gressaire Wood
  [49.985, 2.4, 1500, 700, 0.3, 0],
  [50.06, 2.44, 900, 500, 0.5, 0],
];

// Flying fields. The keys are those of the Arras fields, whose plans and buildings they borrow. The villages are right, the fields are set by eye
export const FIELDS = {
  filescamp: [49.972, 2.309], // Bertangles: 24 Squadron in 1916, and again a British field in 1918
  brayelle: LINE === '1918aug' ? [49.8455, 2.9915] : L ? [49.9135, 2.7704] : LINE === 'nov16' ? [50.1521, 2.9707] : [50.0855, 2.9635], // Ennemain; Cappy; Lagnicourt; Bertincourt
  roucourt: L ? [50.0691, 2.9744] : [50.1037, 2.9526], // Léchelle; Vélu
};
export const NAMES = { filescamp: 'Bertangles', brayelle: LINE === '1918aug' ? 'Ennemain' : L ? 'Cappy' : LINE === 'nov16' ? 'Lagnicourt' : 'Bertincourt', roucourt: L ? 'Léchelle' : 'Vélu' };

// How badly the houses of each place were hit, 0 to 1 (towns.js). Villages beside the line follow the rule for all fronts; these were fought over and left behind. By eye
const FOUGHT = `Thiepval,Pozières,Ovillers,La Boisselle,Contalmaison,Bazentin-le-Petit,Bazentin-le-Grand,Longueval,Guillemont,Ginchy,Martinpuich,Courcelette,Flers,Montauban,Beaumont-Hamel,Hamel (north),Hardecourt,Fay,Dompierre,Soyécourt,Vermandovillers,Belloy-en-Santerre,Estrées,Hem,Morval`,
  LATER = `Le Sars,Gueudecourt,Les Bœufs,Beaucourt,Grandcourt,Sailly-Saillisel,Rancourt,Bouchavesnes,Berny-en-Santerre,Ablaincourt,Serre,Miraumont,Pys,Warlencourt,Le Transloy`;
const names = s => s.split(',');
// The Virgin of Albert leaned over the square from January 1915 until the tower fell in April 1918
const HITS = { Albert: { july16: 0.42, sept16: 0.46, nov16: 0.48, 1918: 0.72 }[K], ...(S ? Object.fromEntries(names(FOUGHT).map(t => [t, 0.97])) : {}) };
if (S) Object.assign(HITS, { Mametz: 0.9, Fricourt: 0.88, Maurepas: 0.9, Combles: 0.66, Curlu: 0.85, Frise: 0.9, Cléry: 0.9, Biaches: 0.93, Herbécourt: 0.75, Flaucourt: 0.8, Assevillers: 0.8 });
if (LINE === 'nov16' || L) Object.assign(HITS, Object.fromEntries(names(LATER).map(t => [t, 0.95])));
if (L) Object.assign(HITS, { Bapaume: 0.72, Péronne: 0.66, 'Villers-Bretonneux': 0.6, Hamel: 0.8, Chaulnes: 0.85, Moreuil: 0.6 });
export const HIT = HITS;
// What the Germans blew up when they went back in February and March 1917: everything between the line of that winter and the Hindenburg Line, except where the people had been gathered
export const razed = places => {
  if (!L) return;
  for (const [name, lat, lon] of places) if (!(name in HIT) && !['Nesle', 'Ham'].includes(name) && lon > east('nov16', lat) + 0.004) HIT[name] = 0.78;
};

// Landmarks. Places are today's (Overture); the churches there now are rebuilt or whole
export const SIGHTS = [];

// Trains: which railway of lines.js, whose, how far from the lines (metres east of them), how many. Which trains ran is invented
export const SERVICES = [
  [0, 'A', d => d < -6000, 4], // Amiens towards Albert
  [1, 'A', d => d < -6000, 3], // Amiens towards Villers-Bretonneux
  [3, 'C', d => d > 5000, 3], // Péronne to Vélu
  [4, 'C', d => d > 5000, 3], // Bapaume to Hermies
  [5, 'C', d => d > 5000, 2], // Chaulnes to Ham
];

// Fields by season. Layer in the close-up pictures, share under leaf, how common, colours. Which field holds what is invented; the last is ground left to weeds
export const CROPS = {
  july16: [
    { layer: 0, cover: 0.88, odds: 0.18, leaf: ['#64783a', '#6b7d3e', '#5c7038'] },
    { layer: 1, cover: 0.88, odds: 0.4, leaf: ['#8c8f4a', '#9a9750', '#7d8844'] }, // wheat turning
    { layer: 1, cover: 0.8, odds: 0.18, leaf: ['#4f6a31', '#587236'] }, // beet and potatoes
    { layer: 2, cover: 0, odds: 0.07, leaf: ['#8b8060'] },
    { layer: 0, cover: 0.86, odds: 0.17, leaf: ['#707541', '#7a7b4a', '#656f3d'] },
  ],
  sept16: [
    { layer: 0, cover: 0.86, odds: 0.17, leaf: ['#66743c', '#6d7940', '#5f6d39'] },
    { layer: 3, cover: 0.4, odds: 0.38, leaf: ['#a8985e', '#b2a16a'] }, // stubble
    { layer: 1, cover: 0.8, odds: 0.14, leaf: ['#526631', '#5a6c36'] },
    { layer: 2, cover: 0, odds: 0.15, leaf: ['#8b8060'] },
    { layer: 0, cover: 0.86, odds: 0.16, leaf: ['#757249', '#7f7a50', '#6c6c44'] },
  ],
  nov16: [
    { layer: 0, cover: 0.84, odds: 0.18, leaf: ['#66693f', '#6d6e44', '#5f643b'] },
    { layer: 3, cover: 0.3, odds: 0.25, leaf: ['#938459', '#9c8d62'] },
    { layer: 1, cover: 0.35, odds: 0.14, leaf: ['#5f7440', '#667a45'] }, // winter wheat just up
    { layer: 2, cover: 0, odds: 0.27, leaf: ['#8b8060'] },
    { layer: 0, cover: 0.84, odds: 0.16, leaf: ['#756c4c', '#7d7453', '#6a6546'] },
  ],
}[LINE === '1918aug' ? 'july16' : K]; // none for the spring of 1918: as at Arras
