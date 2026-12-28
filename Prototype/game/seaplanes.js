// The aircraft on floats that the coast of Flanders added (flanders/coast.js). Rules only, no graphics.
// Weight, wing area, power, speed and climb are published (docs/coast.md, checked by test/coast.test.mjs). Handling, breaking loads, dive limits, ammunition
// carried and the spread of the observers' guns are ESTIMATES. cd0 and ki were fitted until speed and climb came out right.
import { TYPES } from './sim.js';

Object.assign(TYPES, {
  // A little scout of 1914 with two floats under her and a tail float: quick to roll, and slow to do anything else
  sopwith_baby: {
    name: 'Sopwith Baby', S: 22.3, b: 7.82, c: 1.575, m: 778, I: [780, 760, 1250], cd0: 0.0506, ki: 1.5192, cma: -0.18, cmq: -10, cmde: -0.72, cnb: 0.025, clda: 0.1, clp: -0.45, D: 2.6, rotor: 17.6, spins: true, hpPerRpm: 0.1053, idle: 0.18, gUlt: 5.5, gNeg: -2.5, vne: 230,
    floats: true, rounds: 250, gun: { n: 1, y: 0, z: -0.58, x: 1, rate: 0.11, up: -4 }, qMax: 0.95, pMax: 1.4,
  },
  // The Albatros D.I put on floats
  albatros_w4: {
    name: 'Albatros W.4', S: 31.6, b: 9.5, c: 1.78, m: 1070, I: [1450, 1600, 2700], cd0: 0.0411, ki: 0.2517, cma: -0.3, cmq: -11, cmde: -0.85, cnb: 0.045, clda: 0.1, clp: -0.45, D: 2.8, rotor: 9, spins: false, hpPerRpm: 0.115, idle: 0.25, gUlt: 5.8, gNeg: -2.5, vne: 235,
    floats: true, rounds: 1000, qMax: 0.85, pMax: 1.2,
  },
  // ---------- two-seaters ----------
  // A two-seater that fights like a scout, and the observer sees everything behind: nothing of the tail stands above him
  brandenburg_w12: {
    name: 'Brandenburg W.12', S: 36.2, b: 11.2, c: 1.8, m: 1454, I: [2200, 2300, 4100], big: 1.2, cd0: 0.0353, ki: 0.1825, cma: -0.3, cmq: -11, cmde: -0.88, cnb: 0.045, clda: 0.12, clp: -0.46, D: 2.8, rotor: 9, spins: false, hpPerRpm: 0.115, idle: 0.25, gUlt: 5.5, gNeg: -2.4, vne: 235,
    floats: true, rounds: 500, gun: { n: 1, y: 0.2, z: -0.5, x: 1.6, rate: 0.11, up: -5 }, qMax: 0.86, pMax: 1.2, gunner: { x: -2.4, z: -1, arc: -0.3, spread: 0.05 },
  },
  // Nineteen metres of wing and one engine
  short_184: {
    name: 'Short 184', S: 63.9, b: 19.36, c: 1.98, m: 2433, I: [9500, 6500, 15000], big: 1.8, cd0: 0.0342, ki: 0.6896, cma: -0.5, cmq: -13, cmde: -0.95, cnb: 0.05, clda: 0.08, clp: -0.46, D: 3.2, rotor: 16, spins: false, hpPerRpm: 0.2, idle: 0.25, gUlt: 4, gNeg: -1.8, vne: 190,
    floats: true, rounds: 0, qMax: 0.4, pMax: 0.5, gunner: { x: -2.6, z: -0.9, arc: -0.05, spread: 0.06 },
  },
});
