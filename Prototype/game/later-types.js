// The aircraft of 1917 and 1918 that older types used to stand in for. Rules only, no graphics.
// Weight, wing area, power, speed and climb are published (docs/fm-types.md, checked by test/later-types.test.mjs). Handling, breaking loads, dive limits,
// ammunition carried and the spread of the observers' guns are ESTIMATES. cd0 and ki were fitted until speed and climb came out right.
import { TYPES } from './sim.js';

Object.assign(TYPES, {
  // The upper wing sits behind the lower one, so the pilot sees forward and up, and the enemy behind him not at all
  dh5: { name: 'Airco D.H.5', S: 19.7, b: 7.82, c: 1.37, m: 677, I: [610, 540, 1030], cd0: 0.0476, ki: 0.3469, cma: -.17, cmq: -9, cmde: -.7, cnb: .025, clda: .115, clp: -.44, D: 2.443, rotor: 14.5, spins: true, hpPerRpm: .0880, idle: .18, gUlt: 6.5, gNeg: -3, vne: 270,
    rounds: 500, gun: { n: 1, y: -.15, side: [-.15], z: -.56, x: .4, rate: .11, up: -5 }, qMax: 1.05, pMax: 1.6 },
  // Quick and light on the controls. The fabric came off the upper wing in long dives, so she must not be dived like a SPAD
  nieuport28: { name: 'Nieuport 28', S: 16, b: 8.16, c: 1.13, m: 698, I: [650, 580, 1090], cd0: 0.0478, ki: 0.9466, cma: -.16, cmq: -9, cmde: -.7, cnb: .025, clda: .125, clp: -.44, D: 2.548, rotor: 17.6, spins: true, hpPerRpm: .1185, idle: .18, gUlt: 5.8, gNeg: -2.5, vne: 260,
    rounds: 800, gun: { n: 2, y: -.28, side: [-.14, -.42], z: -.48, x: .5, rate: .11, up: -5 }, qMax: 1.1, pMax: 1.8 },
  spad13: { name: 'SPAD XIII', S: 20.2, b: 8.08, c: 1.41, m: 856, I: [830, 800, 1400], cd0: 0.0404, ki: 0.9039, cma: -.22, cmq: -10, cmde: -.8, cnb: .035, clda: .12, clp: -.44, D: 2.581, rotor: 9, spins: false, hpPerRpm: .1500, idle: .22, gUlt: 7, gNeg: -3, vne: 330,
    rounds: 800, gun: { n: 2, y: .15, z: -.64, x: .5, rate: .11, up: -5 }, qMax: 1, pMax: 1.6 },
  // ---------- two-seaters ----------
  fk8: { name: 'Armstrong Whitworth F.K.8', S: 50.17, b: 13.26, c: 1.98, m: 1275, I: [3000, 2300, 4900], big: 1.4, cd0: 0.0348, ki: 0.8787, cma: -.5, cmq: -12, cmde: -.9, cnb: .05, clda: .095, clp: -.45, D: 2.650, rotor: 11, spins: false, hpPerRpm: .1280, idle: .25, gUlt: 5, gNeg: -2, vne: 215,
    rounds: 400, gun: { n: 1, y: -.18, side: [-.18], z: -.64, x: .5, rate: .11, up: -5 }, qMax: .55, pMax: .75, gunner: { x: -2.1, z: -.96, arc: -.05, spread: .05 } },
  dh9: { name: 'Airco D.H.9', S: 40.32, b: 12.93, c: 1.676, m: 1719, I: [3800, 3100, 6300], big: 1.4, cd0: 0.0362, ki: 0.4296, cma: -.45, cmq: -12, cmde: -.9, cnb: .05, clda: .1, clp: -.45, D: 2.621, rotor: 12, spins: false, hpPerRpm: .1643, idle: .25, gUlt: 5, gNeg: -2, vne: 250,
    rounds: 400, gun: { n: 1, y: -.22, side: [-.22], z: -.66, x: .3, rate: .11, up: -5 }, qMax: .6, pMax: .85, gunner: { x: -3.1, z: -.75, arc: -.05, spread: .05 } },
  // A frame of duralumin, and two Lewis guns side by side in the back
  breguet: { name: 'Breguet 14', S: 50.2, b: 14.36, c: 1.84, m: 1769, I: [4600, 3500, 7600], big: 1.45, cd0: 0.0324, ki: 0.7407, cma: -.45, cmq: -12, cmde: -.9, cnb: .05, clda: .1, clp: -.45, D: 2.594, rotor: 13, spins: false, hpPerRpm: .1875, idle: .25, gUlt: 5.5, gNeg: -2.3, vne: 260,
    rounds: 400, gun: { n: 1, y: -.32, side: [-.32], z: -.68, x: .4, rate: .11, up: -5 }, qMax: .6, pMax: .85, gunner: { x: -2.55, z: -.98, arc: -.05, spread: .042 } },
});
