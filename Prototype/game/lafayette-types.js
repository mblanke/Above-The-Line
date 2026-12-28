// The big aircraft that the Escadrille Lafayette protected, and the Aviatik it met. Rules only, no graphics.
// Weight, wing area, power, speed and climb are published (docs/fm-types.md, checked by test/lafayette-types.test.mjs). Handling, breaking loads, dive limits,
// and the spread of the observers' guns are ESTIMATES. cd0 and ki were fitted until speed and climb came out right.
import { TYPES } from './sim.js';

Object.assign(TYPES, {
  farman: { name: 'Farman F.40', S: 52, b: 17.59, c: 1.85, m: 1120, I: [4200, 2000, 5600], big: 1.4, pusher: true, cd0: 0.0358, ki: 0.5466, cma: -.4, cmq: -12, cmde: -.9, cnb: .045, clda: .085, clp: -.45, D: 2.339, rotor: 11, spins: false, hpPerRpm: .0929, idle: .25, gUlt: 4.6, gNeg: -2, vne: 190,
    rounds: 0, qMax: .5, pMax: .6, gunner: { x: 1.34, z: -.68, front: true, arc: .5, spread: .055 } },
  // Two engines and three men. The flight model has one propeller: this one stands for both, with their power together
  caudron_r4: { name: 'Caudron R.4', S: 63.16, b: 21.1, c: 1.63, m: 2337, I: [15500, 6500, 20500], big: 1.7, cd0: 0.0636, ki: 0.2156, cma: -.45, cmq: -13, cmde: -.9, cnb: .05, clda: .085, clp: -.45, D: 2.862, rotor: 20, spins: false, hpPerRpm: .208, idle: .25, gUlt: 4.5, gNeg: -2, vne: 200,
    rounds: 0, qMax: .4, pMax: .5, gunner: { x: -2.96, z: -.95, arc: -.05, spread: .05 } },
  // The observer sits in front, under the wing, and hangs his gun on a rail at his side
  aviatik: { name: 'Aviatik C.I', S: 43, b: 12.5, c: 1.87, m: 1340, I: [3000, 2700, 5200], big: 1.4, cd0: .0452, ki: .9382, cma: -.45, cmq: -12, cmde: -.9, cnb: .045, clda: .095, clp: -.45, D: 2.464, rotor: 9, spins: false, hpPerRpm: .1143, idle: .25, gUlt: 5, gNeg: -2, vne: 205,
    rounds: 0, qMax: .55, pMax: .75, gunner: { x: -.82, z: -.75, arc: .25, spread: .055 } },
});
