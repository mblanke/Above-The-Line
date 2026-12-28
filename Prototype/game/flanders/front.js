// The Flanders front in 1917: everything drawn by hand on top of the surveyed map (places.js, lines.js, ground.js, made by Tools/terrain/flanders.py).
// Points are [latitude, longitude]. What each rests on, and how far it can be trusted: docs/flanders.md
import { LINE } from '../region.js';

// The middle of no man's land, north to south. North of Dixmude the water lay between the two sides
const COAST = [
  [51.155, 2.727],
  [51.146, 2.734],
  [51.137, 2.752],
  [51.129, 2.782],
  [51.115, 2.797],
  [51.098, 2.813],
  [51.08, 2.829],
  [51.062, 2.844],
  [51.045, 2.854],
  [51.033, 2.858],
  [51.018, 2.851],
  [51.002, 2.845],
  [50.985, 2.828],
  [50.968, 2.812],
];
const LINES = {
  // After Messines, before the attack of 31 July
  july: [
    ...COAST,
    [50.95, 2.825],
    [50.935, 2.836],
    [50.918, 2.846],
    [50.905, 2.854],
    [50.893, 2.863],
    [50.884, 2.878],
    [50.876, 2.9],
    [50.866, 2.926],
    [50.854, 2.94],
    [50.845, 2.95],
    [50.832, 2.949],
    [50.819, 2.941],
    [50.806, 2.932],
    [50.79, 2.934],
    [50.772, 2.938],
    [50.755, 2.936],
    [50.742, 2.93],
    [50.728, 2.916],
    [50.7, 2.9],
  ],
  // Between the battle of Langemarck (16 August) and that of the Menin Road (20 September)
  september: [
    ...COAST.slice(0, -1),
    [50.97, 2.832],
    [50.955, 2.856],
    [50.94, 2.882],
    [50.929, 2.912],
    [50.918, 2.938],
    [50.905, 2.948],
    [50.893, 2.954],
    [50.88, 2.958],
    [50.866, 2.964],
    [50.853, 2.97],
    [50.842, 2.968],
    [50.83, 2.96],
    [50.817, 2.95],
    [50.805, 2.944],
    [50.79, 2.94],
    [50.772, 2.94],
    [50.755, 2.937],
    [50.742, 2.932],
    [50.728, 2.918],
    [50.7, 2.9],
  ],
};
export const FRONTLINE = LINES[LINE];
// How many more shell holes than at Arras: by September the Salient was hole beside hole. The numbers are guesses
const pounded = line => (line === 'july' ? 1.4 : 2.6);
export const POUNDED = pounded(LINE);
// How badly the ground was shelled, 0 to 1.25, by latitude. The Salient had three years of it; between Dixmude and the sea most shells fell in water
export const TORN = [
  [50.7, 0.5],
  [50.745, 0.75],
  [50.765, 1],
  [50.81, 1.1],
  [50.84, 1.25],
  [50.9, 1.25],
  [50.925, 0.95],
  [50.95, 0.5],
  [50.99, 0.3],
  [51.02, 0.55],
  [51.04, 0.5],
  [51.06, 0.25],
  [51.11, 0.3],
  [51.13, 0.7],
  [51.16, 0.7],
];

// The land the Belgians put under water in October 1914, between the railway bank and the Yser, and the marshes south of Dixmude
export const FLOODS = [
  [
    [51.127, 2.7665],
    [51.129, 2.785],
    [51.12, 2.802],
    [51.108, 2.81],
    [51.1, 2.826],
    [51.09, 2.832],
    [51.079, 2.834],
    [51.07, 2.842],
    [51.058, 2.846],
    [51.046, 2.849],
    [51.0385, 2.847],
    [51.04, 2.836],
    [51.049, 2.824],
    [51.06, 2.812],
    [51.073, 2.7985],
    [51.088, 2.788],
    [51.104, 2.778],
    [51.115, 2.7705],
  ],
  [
    [51.012, 2.853],
    [51.01, 2.866],
    [50.999, 2.864],
    [50.988, 2.859],
    [50.974, 2.848],
    [50.966, 2.83],
    [50.976, 2.822],
    [50.987, 2.838],
    [50.998, 2.85],
  ],
];
// German lines in the rear, roughly
export const TRENCHES = [
  {
    name: 'Wilhelm line',
    p: [
      [50.955, 2.905],
      [50.927, 2.955],
      [50.905, 2.968],
      [50.885, 2.982],
      [50.862, 2.99],
      [50.84, 2.99],
      [50.815, 2.985],
    ],
  },
  {
    name: 'Flandern I',
    p: [
      [50.965, 2.955],
      [50.932, 2.99],
      [50.905, 3.005],
      [50.885, 3.005],
      [50.86, 3.02],
      [50.835, 3.025],
      [50.81, 3.02],
      [50.785, 3.01],
    ],
  },
  {
    name: 'Flandern II',
    p: [
      [50.97, 3.02],
      [50.94, 3.04],
      [50.905, 3.045],
      [50.875, 3.06],
      [50.85, 3.075],
      [50.825, 3.085],
    ],
  },
];
// Woods: [lat, lon, half length, half width, turn, smashed]. Named ones are real, sized by eye
export const WOODS = [
  [50.984, 2.965, 1900, 1100, 0.2, 0], // Houthulst Forest
  [50.852, 2.985, 420, 380, 0.1, 1], // Polygon Wood
  [50.8445, 2.9685, 420, 200, 0, 1], // Glencorse Wood and Inverness Copse
  [50.839, 2.954, 380, 330, 0.4, 1], // Sanctuary Wood
  [50.82, 2.945, 330, 220, 0.2, 1], // Battle Wood and the ground by Hill 60
  [50.797, 2.89, 430, 260, 0.4, 1], // Grand Bois
  [50.738, 2.882, 1100, 700, 0.1, 1], // Ploegsteert Wood
  [50.78, 2.8, 500, 250, 0, 0],
  [50.787, 2.73, 520, 260, 0, 0],
  [50.79, 2.7, 420, 240, 0, 0], // the hills west of Kemmel
  [51.083, 3.075, 1500, 700, 0.3, 0], // Wynendaele
  [51.155, 3.13, 900, 600, 0.2, 0],
  [51.13, 3.19, 1100, 600, 0.5, 0],
  [51.02, 2.95, 500, 300, 0, 0],
];
// Flying fields. The keys are those of the Arras fields, whose plans and buildings they borrow
const fields = line => ({
  filescamp: [50.8455, 2.5795], // Droglandt, 10 Naval Squadron in June and July 1917: the hamlet is sure, the field itself is set by eye
  // Marckebeke by Courtrai, Jasta 11 from June 1917; for the September flights Bisseghem beside it, which was bombed on 16 August. Both set by eye
  brayelle: line === 'july' ? [50.8135, 3.216] : [50.8313, 3.2256],
  roucourt: [51.1905, 3.128], // Varssenaere, a naval field: set by eye
});
export const FIELDS = fields(LINE);
// What the ground's graphics program has to know of either line, for building it before this front is loaded (soil.js)
export const lined = line => ({ POUNDED: pounded(line), FIELDS: fields(line) });
export const NAMES = { filescamp: 'Droglandt', brayelle: LINE === 'july' ? 'Marckebeke' : 'Bisseghem', roucourt: 'Varssenaere' };

// How badly the houses of the towns on the line were hit, 0 to 1 (towns.js). By eye from what is told of them; the villages follow the rule for all fronts
export const HIT = { Ypres: 0.86, Dixmude: 0.95, Nieuport: 0.93, 'Nieuport-Bains': 0.85 };
// The two great ruins of Ypres. Places, lengths and directions are those of the rebuilt ones on today's map (Overture); how much stood is by eye
export const SIGHTS = [
  { build: 'clothhall', town: 'Ypres', at: [50.851186, 2.885293], turn: 0.508, clear: [68, 27], color: 0xcfc4ae },
  { build: 'saintmartin', town: 'Ypres', church: true, at: [50.851847, 2.885057], turn: 0.508, clear: [48, 28], color: 0xc9bda6 },
];

// Trains: which railway of lines.js, whose, how far from the lines (metres east of them), how many. Which trains ran is invented
export const SERVICES = [
  [0, 'A', d => d < -7500, 4], // Poperinghe, the railhead of the Salient
  [4, 'A', d => d < -7000, 2], // Furnes to Dunkirk
  [1, 'C', d => d > 11000, 3], // Menin to Courtrai
  [2, 'C', d => d > 11000, 3], // to Roulers
  [6, 'C', d => d > 9000, 2], // Ostend to Thourout
  [8, 'C', d => d > 9000, 3], // Ostend to Bruges
];
