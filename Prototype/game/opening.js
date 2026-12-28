// The opening film: one day over Arras in April 1917, from first light at La Brayelle to the evening at Filescamp.
// The places, the machines and their colours are real (jasta.js, country.js); the day itself, the men and what happens to them are made up. docs/film.md
import { V, ease, path } from './cinema.js';
import { beside, straight } from './flight-paths.js';
import { FIELDS, front } from './country.js';

const { PI, sin, cos, hypot, min, max } = Math;
const mix = (a, b, k) => a + (b - a) * k,
  lerp = (a, b, k) => a.clone().lerp(b, k);
const B = FIELDS.brayelle,
  F = FIELDS.filescamp;
// A point near an airfield: metres north and east of its middle, and above its grass
const near = (S, f, n, e, h = 0) => V(f[1] + e, S.ground(f[0] + n, f[1] + e) + h, -(f[0] + n));

// ---------- 1. La Brayelle, first light ----------
const REDS = ['baron', 'wolff', 'allmenroder', 'lothar', 'schafer'];
const dawn = {
  at: [B[0] + 160, B[1] - 20],
  high: 4,
  card: 'Arras\nApril 1917',
  weather: { hour: 'early', cover: 0.3, haze: 1.5 },
  wind: [0.6, 1.6],
  men: { kits: ['german_mechanic', 'german_officer'], faces: ['bern', 'emil', 'carl', 'hob'], lods: [0, 1] },
  build(S) {
    S.reds = REDS.map(k => S.plane('albatros_d3', k, 'C'));
    S.line = (rpm = 0) => S.reds.forEach((a, i) => S.rest(a, [B[0] + 178, B[1] - 26 + i * 11.5], PI + (i % 2 ? 0.04 : -0.03), { rpm }));
    S.crew = [
      S.man('german_mechanic', 'bern', [B[0] + 173.6, B[1] - 23.4], 0.5, { seed: 2 }),
      S.man('german_mechanic', 'hob', [B[0] + 174.5, B[1] - 9.5], -0.4, { seed: 5 }),
      S.man('german_officer', 'carl', [B[0] + 170.5, B[1] + 3], 1.2, { seed: 7 }),
      S.man('german_officer', 'emil', [B[0] + 170.8, B[1] + 4.3], -1.6, { seed: 9 }),
    ];
  },
  shots: [
    {
      len: 8,
      step: S => S.line(),
      view(S, s, k) {
        return {
          from: near(S, B, 171.5, -42 + 5 * k, 0.55 + 0.5 * k),
          to: near(S, B, 176, -10, 1.7),
          fov: 30,
          blur: 0.25,
          sharp: 18,
          box: 16,
        };
      },
    },
  ],
};
export const OPENING = { name: 'opening', music: null, sets: [dawn] };
