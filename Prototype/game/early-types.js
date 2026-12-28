// Aircraft of 1916 that the early war campaigns had to do without at first. Rules only, no graphics.
// Weight, wing area, power, speed and climb are published (docs/fm-types.md, checked by test/early-types.test.mjs). Handling, breaking loads, dive limits,
// and ammunition carried are ESTIMATES. cd0 and ki were fitted until speed and climb came out right.
import { TYPES } from './sim.js';

Object.assign(TYPES, {
  // Fokker's first biplanes still warped their wings: slow to roll
  fokker_d2: { name: 'Fokker D.II', S: 18, b: 8.75, c: 1.15, m: 576, I: [560, 480, 930], cd0: 0.0669, ki: 0.7914, cma: -.16, cmq: -9, cmde: -.7, cnb: .018, clda: .09, clp: -.45, D: 2.486, rotor: 14.5, spins: true, hpPerRpm: .0833, idle: .18, gUlt: 5.5, gNeg: -2.3, vne: 230,
    rounds: 500, gun: { n: 1, y: .12, side: [.12], z: -.55, x: .5, rate: .11, up: -5 }, qMax: 1, pMax: 1.2 },
  // Fourteen cylinders in two rows, as in the E.IV, and two guns
  fokker_d3: { name: 'Fokker D.III', S: 20, b: 9.05, c: 1.25, m: 710, I: [720, 680, 1240], cd0: 0.0802, ki: 0.8237, cma: -.18, cmq: -10, cmde: -.75, cnb: .02, clda: .09, clp: -.45, D: 2.725, rotor: 25, spins: true, hpPerRpm: .1333, idle: .18, gUlt: 5.5, gNeg: -2.3, vne: 240,
    rounds: 1000, gun: { n: 2, y: .13, z: -.55, x: .5, rate: .11, up: -5 }, qMax: .95, pMax: 1.1 },
  // The Bullet: a small wing and steel wedges on the propeller, so that the gun could fire through it
  morane_n: { name: 'Morane-Saulnier N', S: 11, b: 8.15, c: 1.6, m: 444, I: [340, 330, 600], cd0: 0.0961, ki: 0.8354, cma: -.12, cmq: -8, cmde: -.65, cnb: .012, clda: .085, clp: -.45, D: 2.378, rotor: 11.5, spins: true, hpPerRpm: .0667, idle: .18, gUlt: 5, gNeg: -2, vne: 220,
    rounds: 47, drums: 4, gun: { n: 1, y: 0, z: -.6, x: .1, rate: .12, up: -5 }, qMax: 1.05, pMax: 1.2 },
  morane_bb: { name: 'Morane-Saulnier BB', S: 23, b: 8.65, c: 1.45, m: 750, I: [760, 720, 1350], big: 1.1, cd0: 0.0636, ki: 0.3049, cma: -.2, cmq: -10, cmde: -.75, cnb: .02, clda: .095, clp: -.45, D: 2.527, rotor: 14.5, spins: false, hpPerRpm: .0917, idle: .18, gUlt: 5, gNeg: -2, vne: 220,
    rounds: 0, qMax: .85, pMax: 1, gunner: { x: -2.06, z: -.76, arc: -.05, spread: .055 } },
});
