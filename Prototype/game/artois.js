// The front near Arras as it moved from 1915 to 1918: everything about it that depends on the date. Points are [latitude, longitude].
// The lines are traced past villages each side is known to have held, good to a few hundred metres at best. What each rests on: docs/front.md
import { LINE } from './region.js';

// North of Arras from the end of 1915 to 8 April 1917, and south of it before and after the Germans went back
const LOOS = [[50.56, 2.79], [50.49, 2.803], [50.458, 2.808]],
  VIMY = [[50.44, 2.79], [50.422, 2.762], [50.406, 2.75], [50.393, 2.757], [50.38, 2.769], [50.365, 2.777], [50.35, 2.785], [50.335, 2.794], [50.32, 2.801], [50.306, 2.81], [50.294, 2.813], [50.283, 2.807]],
  // Beaurains, Ficheux, Blairville, Ransart, Monchy-au-Bois and Gommecourt German; Agny, Wailly, Rivière, Berles and Bienvillers British
  SOUTH = [[50.272, 2.791], [50.262, 2.778], [50.249, 2.757], [50.237, 2.732], [50.226, 2.704], [50.214, 2.681], [50.201, 2.655], [50.189, 2.644], [50.176, 2.643], [50.163, 2.648], [50.15, 2.643], [50.139, 2.639], [50.12, 2.65], [50.095, 2.666], [50.07, 2.67]],
  // Lens stays German until October 1918. Hill 70 is British from 15 August 1917
  LENS = [[50.56, 2.79], [50.49, 2.803], [50.468, 2.813], [50.452, 2.826], [50.441, 2.821], [50.431, 2.812], [50.42, 2.824], [50.4104, 2.842], [50.398, 2.853]];
const FRONTS = {
  // The French took Notre-Dame de Lorette, Carency, Neuville and the Labyrinth in May and June 1915. Loos, Angres, Souchez and Givenchy were still German
  1915: [[50.56, 2.765], [50.525, 2.756], [50.508, 2.766], [50.49, 2.773], [50.47, 2.772], [50.455, 2.767], [50.44, 2.755], [50.425, 2.745], [50.408, 2.738], [50.394, 2.733], [50.384, 2.74], [50.371, 2.756], [50.3555, 2.769], [50.342, 2.777], [50.332, 2.79], [50.32, 2.801], [50.306, 2.81], [50.294, 2.813], [50.283, 2.807], ...SOUTH],
  1916: [...LOOS, ...VIMY, ...SOUTH],
  april: [...LOOS, ...VIMY, [50.272, 2.804], [50.26, 2.806], [50.247, 2.8115], [50.235, 2.835], [50.22, 2.862], [50.206, 2.891], [50.194, 2.915], [50.18, 2.937], [50.16, 2.972], [50.14, 3.004], [50.08, 3.07]],
  // The general line of 14 April 1917
  after: [...LOOS, [50.444, 2.799], [50.432, 2.801], [50.417, 2.806], [50.406, 2.818], [50.393, 2.84], [50.38, 2.857], [50.3628, 2.862], [50.348, 2.87], [50.3375, 2.867], [50.3286, 2.873], [50.315, 2.873], [50.302, 2.883], [50.29, 2.893], [50.2697, 2.904], [50.254, 2.88], [50.241, 2.882], [50.2343, 2.894], [50.2185, 2.897], [50.205, 2.9], [50.192, 2.918], [50.181, 2.934], [50.17, 2.957], [50.155, 2.985], [50.14, 3.016], [50.11, 3.06], [50.08, 3.087]],
  // Gavrelle, Arleux, Guémappe, Rœux and Bullecourt British; Fresnoy, Oppy, Chérisy, Fontaine and Riencourt German
  summer: [...LENS, [50.383, 2.866], [50.366, 2.8805], [50.348, 2.8825], [50.3286, 2.9], [50.315, 2.903], [50.302, 2.91], [50.29, 2.907], [50.2697, 2.91], [50.2533, 2.902], [50.2343, 2.901], [50.2185, 2.899], [50.205, 2.912], [50.193, 2.938], [50.181, 2.95], [50.17, 2.967], [50.155, 2.992], [50.14, 3.02], [50.11, 3.066], [50.08, 3.09]],
  // Monchy, Hénin, Boyelles and Moyenneville lost; Arras, Fampoux, Ayette and Hébuterne held
  spring18: [...LENS, [50.383, 2.86], [50.3628, 2.861], [50.348, 2.867], [50.3375, 2.866], [50.3286, 2.873], [50.315, 2.872], [50.302, 2.88], [50.29, 2.869], [50.2697, 2.859], [50.256, 2.836], [50.2469, 2.811], [50.232, 2.802], [50.212, 2.79], [50.198, 2.77], [50.181, 2.758], [50.168, 2.744], [50.155, 2.725], [50.14, 2.71], [50.125, 2.68], [50.11, 2.654], [50.095, 2.645], [50.07, 2.64]],
  // The line of 26 September 1918: Havrincourt, Mœuvres, the west side of the Canal du Nord, the Sensée floods at Écourt-Saint-Quentin
  autumn18: [...LENS, [50.383, 2.866], [50.366, 2.877], [50.348, 2.885], [50.3286, 2.906], [50.31, 2.934], [50.297, 2.952], [50.284, 2.978], [50.274, 3.008], [50.262, 3.045], [50.2523, 3.066], [50.235, 3.073], [50.2113, 3.073], [50.195, 3.067], [50.1782, 3.062], [50.165, 3.069], [50.14, 3.08], [50.11, 3.097], [50.08, 3.11]],
};
export const FRONTLINE = FRONTS[LINE] || FRONTS.april,
  APRIL = FRONTS.april;
const LATER = LINE !== '1915' && LINE !== '1916';
// The front of the two years before the battle of Arras. Its craters and trenches stayed when the armies had moved on
export const OLDLINE = LATER ? FRONTS[1916] : null;
// Villages near any earlier line were ruined already
const ORDER = ['1915', '1916', 'april', 'after', 'summer', 'spring18', 'autumn18'];
export const PAST = ORDER.slice(0, Math.max(0, ORDER.indexOf(LINE))).filter(k => k !== '1915' || LINE === '1916').map(k => FRONTS[k]);

// How badly the ground along the line is shelled, 0 to 1: north of Souchez, on Vimy, at Arras, and south of Beaurains. Guesses
const TORN = { 1915: [0.5, 0.9, 0.5, 0.28], 1916: [0.7, 1, 0.6, 0.28], april: [0.6, 1, 0.8, 0.28], after: [0.6, 0.4, 0.45, 0.3], summer: [0.8, 0.6, 0.6, 0.45], spring18: [0.8, 0.5, 0.45, 0.35], autumn18: [0.8, 0.45, 0.3, 0.3] };
const band = q => lat => (lat > 50.42 ? q[0] : lat > 50.335 ? q[1] : lat > 50.27 ? q[2] : q[3]);
export const torn = band(TORN[LINE] || TORN.april),
  oldTorn = band([0.6, 1, 0.8, 0.28]);
// Where the battle of Arras was fought, Croisilles to Souchez. At other times the guns stand as on a quiet front
export const ATTACK = LINE === 'april' || LINE === 'after' ? [50.235, 50.425] : [99, 99];

// German rear lines, roughly. Each was dug in the winter of 1916 to 1917 and stayed
export const DROCOURT = { name: 'Drocourt to Quéant', p: [[50.397, 2.915], [50.36, 2.95], [50.325, 2.955], [50.29, 2.965], [50.245, 2.995], [50.19, 2.985]] };
export const TRENCHES = LATER
  ? [
      { name: 'Hindenburg Line', p: [[50.262, 2.822], [50.246, 2.832], [50.231, 2.858], [50.217, 2.89], [50.205, 2.905], [50.189, 2.927], [50.178, 2.97], [50.15, 3.03], [50.11, 3.09]] },
      { name: 'Oppy to Méricourt', p: ['Lens', [50.398, 2.866], [50.362, 2.888], [50.33, 2.885], [50.3, 2.89], [50.27, 2.88]] },
      DROCOURT,
      { name: 'Point du Jour', p: [[50.372, 2.822], [50.35, 2.83], [50.322, 2.845], [50.302, 2.852], [50.27, 2.86], [50.25, 2.865]] },
    ]
  : [];
// Lens was fought over and shelled until nothing stood
export const LENS_HIT = { 1915: 0, 1916: 0.06, april: 0.12, after: 0.25, summer: 0.5, spring18: 0.72, autumn18: 0.8 }[LINE] ?? 0.12;
// Jasta 11 moved from La Brayelle to Roucourt in the middle of April 1917
export const EAGLES = LINE === 'after' || LINE === 'summer' ? 'roucourt' : 'brayelle';
// What the menu calls it
export const TITLE = { 1915: 'summer 1915', 1916: '1916', april: 'April 1917', after: 'late April 1917', summer: 'summer 1917', spring18: 'summer 1918', autumn18: 'September 1918' }[LINE];
