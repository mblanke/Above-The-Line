// The aircraft of 1915 and 1916 that the early war campaigns added. Rules only, no graphics.
// Weight, wing area, power, speed and climb are published (docs/early-war.md, checked by test/early-war.test.mjs). Handling, breaking loads, dive limits,
// ammunition carried and the spread of the observers' guns are ESTIMATES. cd0 and ki were fitted until speed and climb came out right.
import { TYPES } from './sim.js';

const E3 = TYPES.fokker_e3;
Object.assign(TYPES, {
  // One wing, warped instead of ailerons, and no fin: slow to roll, quick to swing her nose
  fokker_e1: { ...E3, name: 'Fokker E.I', S: 14.4, b: 8.95, m: 563, I: [570, 500, 960], rotor: 11.5, cd0: .0855, ki: .6501, hpPerRpm: .0667, vne: 210 },
  // Two rows of cylinders: more power than the E.III, and a heavy top in the nose that makes her slower to turn
  fokker_e4: { ...E3, name: 'Fokker E.IV', S: 15.9, b: 10, m: 724, I: [760, 700, 1300], rotor: 25, D: 2.7, cd0: .0786, ki: 1.6149, hpPerRpm: .1333, vne: 225, rounds: 1000, gun: { n: 2, y: .13, z: -.56, x: 1.7, rate: .12, up: -5 }, qMax: .88, pMax: .98 },
  bristol_scout: { name: 'Bristol Scout', S: 18.4, b: 7.49, c: 1.37, m: 542, I: [430, 410, 760], cd0: 0.0487, ki: 0.7323, cma: -.15, cmq: -9, cmde: -.7, cnb: .02, clda: .115, clp: -.44, D: 2.45, rotor: 11.5, spins: true, hpPerRpm: .0667, idle: .18, gUlt: 5.8, gNeg: -2.5, vne: 235,
    rounds: 47, drums: 4, gun: { n: 1, y: -.45, z: -.42, x: 1, rate: .11, up: -3 }, qMax: 1.05, pMax: 1.6 },
  halberstadt: { name: 'Halberstadt D.II', S: 23.6, b: 8.8, c: 1.52, m: 730, I: [820, 980, 1650], cd0: .0535, ki: .2, cma: -.2, cmq: -10, cmde: -.8, cnb: .025, clda: .115, clp: -.44, D: 2.65, rotor: 8, spins: false, hpPerRpm: .0915, idle: .25, gUlt: 7, gNeg: -3, vne: 235,
    rounds: 500, gun: { n: 1, y: .18, z: -.52, x: 1.6, rate: .11, up: -5 }, qMax: 1.05, pMax: 1.5 },
  // The B.E.2c as a bomber in 1915: no observer, and so nothing to shoot with
  be2c_bomb: { ...TYPES.be2c, gunner: undefined, rounds: 0 },
  // ---------- two-seaters ----------
  fb5: { name: 'Vickers Gunbus', S: 35.5, b: 11.13, c: 1.68, m: 930, I: [1900, 1300, 2900], big: 1.3, pusher: true, cd0: 0.059, ki: 0.5217, cma: -.35, cmq: -12, cmde: -.85, cnb: .04, clda: .095, clp: -.45, D: 2.55, rotor: 14.5, spins: false, hpPerRpm: .0835, idle: .25, gUlt: 4.8, gNeg: -2, vne: 190,
    rounds: 0, qMax: .7, pMax: .85, gunner: { x: 1.6, z: -.75, front: true, arc: .5, spread: .05 } },
  morane_l: { name: 'Morane Parasol', S: 18.3, b: 11.2, c: 1.75, m: 655, I: [900, 760, 1500], big: 1.1, cd0: 0.0705, ki: 0.43, cma: -.2, cmq: -10, cmde: -.75, cnb: .015, clda: .08, clp: -.46, D: 2.6, rotor: 11.5, spins: false, hpPerRpm: .0667, idle: .18, gUlt: 4.6, gNeg: -2, vne: 200,
    rounds: 0, qMax: .75, pMax: .85, gunner: { x: -1.1, z: -.85, arc: -.05, spread: .06 } },
  albatros_c1: { name: 'Albatros C.I', S: 40.4, b: 13.08, c: 1.8, m: 1190, I: [2900, 2700, 5100], big: 1.4, cd0: 0.044, ki: 0.5604, cma: -.45, cmq: -12, cmde: -.9, cnb: .05, clda: .095, clp: -.45, D: 2.8, rotor: 9, spins: false, hpPerRpm: .107, idle: .25, gUlt: 5, gNeg: -2, vne: 200,
    rounds: 0, qMax: .55, pMax: .75, gunner: { x: -1.8, z: -.95, arc: -.1, spread: .055 } },
  // The Whale: the body fills the gap between the wings, so she is fast, and heavy on the controls
  roland: { name: 'Roland C.II', S: 26, b: 10.33, c: 1.42, m: 1284, I: [1900, 2200, 3700], big: 1.25, cd0: 0.0446, ki: 0.3227, cma: -.35, cmq: -12, cmde: -.85, cnb: .025, clda: .1, clp: -.45, D: 2.75, rotor: 9, spins: false, hpPerRpm: .115, idle: .25, gUlt: 5.5, gNeg: -2.2, vne: 245,
    rounds: 0, qMax: .65, pMax: .9, gunner: { x: -1.7, z: -1.4, arc: -.05, spread: .05 } },
});
