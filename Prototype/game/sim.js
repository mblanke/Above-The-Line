// Flight, guns, damage and pilot AI. No graphics here, so Node can test it.
// SI units. Body axes: x forward, y right, z down. World axes: north, east, down.
// Camel, Nieuport 17 and Albatros D.III performance mirrors Data/aircraft. Albatros D.V, two-seaters, handling and every
// structural limit are ESTIMATES.

import {
  DEEP,
  SOAK,
  buffet,
  bumps,
  ease,
  look,
  rig,
  easing,
  grip,
  hand,
  lean,
  limits,
  lost,
  nose,
  onPurpose,
  pull,
  spare,
  spinning,
  steady,
  wash,
  wings,
} from './handling.js';

export const G = 9.80665;
export const air = { wind: [0, 0], rough: 0 }; // metres a second, north and east; everything airborne drifts with it
const CT = [
  [0, 0.129],
  [0.2, 0.124],
  [0.4, 0.114],
  [0.6, 0.099],
  [0.8, 0.079],
  [0.97, 0.0605],
  [1.2, 0.028],
  [1.35, 0],
  [1.6, -0.05],
  [2.5, -0.2],
];
const CP = [
  [0, 0.09],
  [0.4, 0.089],
  [0.6, 0.0865],
  [0.8, 0.0815],
  [0.97, 0.0751],
  [1.2, 0.046],
  [1.4, 0.005],
  [1.6, -0.03],
  [2.5, -0.15],
];

export const TYPES = {
  camel: {
    name: 'Sopwith Camel',
    S: 21.46,
    b: 8.534,
    c: 1.372,
    m: 659,
    I: [705, 569, 1085],
    cd0: 0.035,
    cma: -0.12,
    cmq: -9,
    cmde: -0.7,
    cnb: 0.025,
    clda: 0.13,
    clp: -0.42,
    D: 2.59,
    rotor: 17.6,
    spins: true,
    hpPerRpm: 0.1053,
    idle: 0.18,
    gUlt: 6.5,
    gNeg: -3,
    vne: 290,
    rounds: 500,
    qMax: 1.15,
    pMax: 1.9,
  },
  albatros: {
    name: 'Albatros D.V',
    S: 21.2,
    b: 9.05,
    c: 1.5,
    m: 937,
    I: [1150, 1350, 2250],
    cd0: 0.0458,
    cma: -0.3,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.045,
    clda: 0.12,
    clp: -0.44,
    D: 2.62,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.1285,
    idle: 0.25,
    gUlt: 6,
    gNeg: -2.5,
    vne: 260,
    rounds: 1000,
    qMax: 0.95,
    pMax: 1.45,
  },
  nieuport: {
    name: 'Nieuport 17',
    S: 14.75,
    b: 8.16,
    c: 1.23,
    m: 560,
    I: [583, 447, 868],
    cd0: 0.0686,
    ki: 0.6012,
    cma: -0.16,
    cmq: -9,
    cmde: -0.7,
    cnb: 0.02,
    clda: 0.125,
    clp: -0.44,
    D: 2.55,
    rotor: 14.5,
    spins: true,
    hpPerRpm: 0.0917,
    idle: 0.18,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 250,
    rounds: 97,
    drums: 2,
    gun: { n: 1, y: 0, z: -1.13, x: 1, rate: 0.11, up: -4 },
    qMax: 1.15,
    pMax: 1.8,
  },
  albatros_d3: {
    name: 'Albatros D.III',
    S: 20.9,
    b: 9.05,
    c: 1.5,
    m: 908,
    I: [1112, 1302, 2169],
    cd0: 0.06,
    ki: 0.8782,
    cma: -0.3,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.045,
    clda: 0.115,
    clp: -0.44,
    D: 2.588,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.1274,
    idle: 0.25,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 255,
    rounds: 1000,
    qMax: 0.95,
    pMax: 1.4,
  },
  be2c: {
    name: 'B.E.2c',
    S: 36.8,
    b: 11.23,
    c: 1.7,
    m: 970,
    I: [1900, 1800, 3300],
    big: 1.3,
    cd0: 0.04,
    ki: 0.8,
    cma: -0.5,
    cmq: -12,
    cmde: -0.9,
    cnb: 0.05,
    clda: 0.09,
    clp: -0.45,
    D: 2.42,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.076,
    idle: 0.25,
    gUlt: 5,
    gNeg: -2,
    vne: 215,
    rounds: 0,
    qMax: 0.5,
    pMax: 0.7,
    gunner: { x: -0.6, z: -1.1, arc: 0.3, spread: 0.055 },
  },
  dfw: {
    name: 'DFW C.V',
    S: 41.52,
    b: 13.27,
    c: 1.75,
    m: 1430,
    I: [3200, 3000, 5600],
    big: 1.4,
    cd0: 0.042,
    ki: 0.85,
    cma: -0.45,
    cmq: -12,
    cmde: -0.9,
    cnb: 0.05,
    clda: 0.1,
    clp: -0.45,
    D: 2.7,
    rotor: 11,
    spins: false,
    hpPerRpm: 0.148,
    idle: 0.25,
    gUlt: 5,
    gNeg: -2,
    vne: 240,
    rounds: 0,
    qMax: 0.6,
    pMax: 0.85,
    gunner: { x: -2.2, z: -0.9, arc: -0.1, spread: 0.056 },
  },
  // The British machines of April 1917 that Jasta 11 met. Speed, climb, weight and power are published figures (docs/fm-types.md); handling is estimated.
  fe2b: {
    name: 'F.E.2b',
    S: 45.89,
    b: 14.56,
    c: 1.68,
    m: 1378,
    I: [4300, 2600, 6200],
    big: 1.4,
    pusher: true,
    cd0: 0.0413,
    ki: 0.8284,
    cma: -0.4,
    cmq: -12,
    cmde: -0.9,
    cnb: 0.05,
    clda: 0.1,
    clp: -0.45,
    D: 2.75,
    rotor: 11,
    spins: false,
    hpPerRpm: 0.1366,
    idle: 0.25,
    gUlt: 5.5,
    gNeg: -2,
    vne: 225,
    rounds: 0,
    qMax: 0.75,
    pMax: 0.95,
    gunner: { x: 1.6, z: -1.1, front: true, arc: 1, spread: 0.044 },
  },
  bristol: {
    name: 'Bristol F.2A',
    S: 36.2,
    b: 11.96,
    c: 1.68,
    m: 1240,
    I: [2300, 2000, 3900],
    big: 1.25,
    cd0: 0.0403,
    ki: 0.4745,
    cma: -0.32,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.045,
    clda: 0.11,
    clp: -0.45,
    D: 2.95,
    rotor: 12,
    spins: false,
    hpPerRpm: 0.1691,
    idle: 0.25,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 270,
    rounds: 500,
    gun: { n: 1, y: 0, z: -0.6, x: 1.6, rate: 0.11, up: -5 },
    qMax: 0.85,
    pMax: 1.1,
    gunner: { x: -1.9, z: -0.95, arc: -0.05, spread: 0.046 },
  },
  strutter: {
    name: 'Sopwith 1½ Strutter',
    S: 32.14,
    b: 10.21,
    c: 1.68,
    m: 975,
    I: [1300, 1300, 2300],
    big: 1.15,
    cd0: 0.038,
    ki: 0.4786,
    cma: -0.25,
    cmq: -10,
    cmde: -0.8,
    cnb: 0.035,
    clda: 0.11,
    clp: -0.44,
    D: 2.7,
    rotor: 17.6,
    spins: true,
    hpPerRpm: 0.1156,
    idle: 0.18,
    gUlt: 5.2,
    gNeg: -2.3,
    vne: 240,
    rounds: 400,
    gun: { n: 1, y: 0, z: -0.63, x: 1.6, rate: 0.11, up: -5 },
    qMax: 0.8,
    pMax: 1.05,
    gunner: { x: -1.9, z: -0.95, arc: -0.05, spread: 0.05 },
  },
  re8: {
    name: 'R.E.8',
    S: 35.07,
    b: 12.98,
    c: 1.68,
    m: 1215,
    I: [2700, 2100, 4400],
    big: 1.3,
    cd0: 0.0328,
    ki: 1.1081,
    cma: -0.5,
    cmq: -12,
    cmde: -0.9,
    cnb: 0.05,
    clda: 0.09,
    clp: -0.45,
    D: 2.8,
    rotor: 10,
    spins: false,
    hpPerRpm: 0.1264,
    idle: 0.25,
    gUlt: 4.8,
    gNeg: -2,
    vne: 215,
    rounds: 0,
    qMax: 0.5,
    pMax: 0.7,
    gunner: { x: -2, z: -0.95, arc: -0.05, spread: 0.054 },
  },
  spad: {
    name: 'SPAD VII',
    S: 17.85,
    b: 7.82,
    c: 1.33,
    m: 705,
    I: [640, 640, 1120],
    cd0: 0.0486,
    ki: 0.886,
    cma: -0.22,
    cmq: -10,
    cmde: -0.8,
    cnb: 0.035,
    clda: 0.12,
    clp: -0.44,
    D: 2.45,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.1054,
    idle: 0.22,
    gUlt: 7,
    gNeg: -3,
    vne: 320,
    rounds: 500,
    gun: { n: 1, y: 0, z: -0.63, x: 1.6, rate: 0.11, up: -5 },
    qMax: 1,
    pMax: 1.6,
  },
  triplane: {
    name: 'Sopwith Triplane',
    S: 21.5,
    b: 8.08,
    c: 0.99,
    m: 699,
    I: [640, 600, 1100],
    cd0: 0.0359,
    ki: 0.7,
    cma: -0.14,
    cmq: -9,
    cmde: -0.7,
    cnb: 0.025,
    clda: 0.13,
    clp: -0.44,
    D: 2.59,
    rotor: 17.6,
    spins: true,
    hpPerRpm: 0.1053,
    idle: 0.18,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 270,
    rounds: 500,
    gun: { n: 1, y: 0, z: -0.6, x: 1.5, rate: 0.11, up: -5 },
    qMax: 1.15,
    pMax: 1.8,
  },
  // For the famous fights
  dr1: {
    name: 'Fokker Dr.I',
    gentle: 0.4,
    S: 18.7,
    b: 7.19,
    c: 1,
    m: 586,
    I: [430, 460, 780],
    cd0: 0.0357,
    ki: 0.812,
    cma: -0.09,
    cmq: -8.5,
    cmde: -0.75,
    cnb: 0.012,
    clda: 0.125,
    clp: -0.42,
    D: 2.6,
    rotor: 14.5,
    spins: true,
    hpPerRpm: 0.0917,
    idle: 0.18,
    gUlt: 6.6,
    gNeg: -3,
    vne: 275,
    rounds: 1000,
    qMax: 1.3,
    pMax: 1.75,
  },
  se5a: {
    name: 'S.E.5a',
    S: 22.7,
    b: 8.1,
    c: 1.52,
    m: 880,
    I: [820, 1080, 1720],
    cd0: 0.0306,
    ki: 1.25,
    cma: -0.3,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.05,
    clda: 0.115,
    clp: -0.44,
    D: 2.55,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.131,
    idle: 0.22,
    gUlt: 7.2,
    gNeg: -3.2,
    vne: 350,
    rounds: 400,
    qMax: 0.92,
    pMax: 1.35,
    gun: { n: 1, y: 0.17, z: -0.6, x: 1.6, rate: 0.11, up: -5 },
    top: { x: 1.2, z: -1.3, rate: 0.11, up: -0.66, rounds: 97, drums: 3 }, // the Lewis on the top wing, set to cross the sight line at 120 m
  },
  // Mercedes engine, summer 1918. Weight, speed, climb: docs/fm-types.md. Handling and breaking loads are estimates; the wing took 10.5 g in the 1918 load test (Weyl)
  d7: {
    name: 'Fokker D.VII',
    S: 20.2,
    b: 8.9,
    c: 1.4,
    m: 880,
    I: [900, 1150, 1850],
    cd0: 0.0515,
    ki: 0.87,
    cma: -0.24,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.04,
    clda: 0.12,
    clp: -0.44,
    D: 2.6,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.128,
    idle: 0.25,
    gUlt: 8,
    gNeg: -3,
    vne: 320,
    rounds: 1000,
    qMax: 1.02,
    pMax: 1.5,
    gentle: 0.8,
  },
  dh2: {
    name: 'D.H.2',
    S: 23.1,
    b: 8.61,
    c: 1.45,
    m: 654,
    I: [640, 620, 1080],
    pusher: true,
    cd0: 0.0498,
    ki: 1.177,
    cma: -0.15,
    cmq: -9,
    cmde: -0.75,
    cnb: 0.02,
    clda: 0.11,
    clp: -0.44,
    D: 2.5,
    rotor: 14.5,
    spins: true,
    hpPerRpm: 0.0835,
    idle: 0.18,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 235,
    rounds: 47,
    drums: 5,
    gun: { n: 1, y: 0, z: -0.45, x: 2.1, rate: 0.11, up: -5 },
    qMax: 1.05,
    pMax: 1.5,
  },
  albatros_d2: {
    name: 'Albatros D.II',
    S: 24.5,
    b: 8.5,
    c: 1.6,
    m: 888,
    I: [1050, 1300, 2100],
    cd0: 0.046,
    ki: 0.6,
    cma: -0.3,
    cmq: -11,
    cmde: -0.85,
    cnb: 0.045,
    clda: 0.115,
    clp: -0.44,
    D: 2.7,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.115,
    idle: 0.25,
    gUlt: 6.2,
    gNeg: -2.6,
    vne: 260,
    rounds: 1000,
    qMax: 0.95,
    pMax: 1.4,
  },
  // Escadrille Lafayette and the machines it met. Weight, speed and climb: docs/fm-types.md. Handling, breaking loads and ammunition are estimates
  nieuport11: {
    name: 'Nieuport 11',
    S: 13.3,
    b: 7.52,
    c: 1.2,
    m: 480,
    I: [430, 370, 680],
    cd0: 0.0465,
    ki: 0.8328,
    cma: -0.16,
    cmq: -9,
    cmde: -0.7,
    cnb: 0.02,
    clda: 0.125,
    clp: -0.44,
    D: 2.45,
    rotor: 12,
    spins: true,
    hpPerRpm: 0.0667,
    idle: 0.18,
    gUlt: 5.8,
    gNeg: -2.5,
    vne: 235,
    rounds: 47,
    drums: 4,
    gun: { n: 1, y: 0, z: -1.15, x: 1, rate: 0.11, up: -4 },
    qMax: 1.15,
    pMax: 1.75,
  },
  fokker_e3: {
    name: 'Fokker E.III',
    slow: 24, // how slowly a computer pilot dares to fly her, in m/s, see Pilot
    S: 15.4,
    b: 9.52,
    c: 1.8,
    m: 610,
    I: [640, 560, 1080],
    cd0: 0.091,
    ki: 0.6922,
    cma: -0.12,
    cmq: -8,
    cmde: -0.7,
    cnb: 0.012,
    clda: 0.09,
    clp: -0.46,
    D: 2.5,
    rotor: 14.5,
    spins: true,
    hpPerRpm: 0.0835,
    idle: 0.18,
    gUlt: 5,
    gNeg: -2,
    vne: 220,
    rounds: 500,
    gun: { n: 1, y: 0, z: -0.56, x: 1.7, rate: 0.12, up: -5 },
    qMax: 0.95,
    pMax: 1.05,
  },
  lvg: {
    name: 'LVG C.II',
    S: 37.6,
    b: 12.85,
    c: 1.6,
    m: 1405,
    I: [3000, 2900, 5400],
    big: 1.4,
    cd0: 0.0596,
    ki: 0.3547,
    cma: -0.45,
    cmq: -12,
    cmde: -0.9,
    cnb: 0.05,
    clda: 0.1,
    clp: -0.45,
    D: 2.7,
    rotor: 9,
    spins: false,
    hpPerRpm: 0.115,
    idle: 0.25,
    gUlt: 4.8,
    gNeg: -2,
    vne: 210,
    rounds: 0,
    qMax: 0.55,
    pMax: 0.75,
    gunner: { x: -2.1, z: -0.95, arc: -0.1, spread: 0.06 },
  },
  morane: {
    name: 'Morane-Saulnier P',
    S: 18,
    b: 11.16,
    c: 1.7,
    m: 730,
    I: [950, 800, 1600],
    big: 1.1,
    cd0: 0.0596,
    ki: 0.4391,
    cma: -0.2,
    cmq: -10,
    cmde: -0.75,
    cnb: 0.025,
    clda: 0.09,
    clp: -0.46,
    D: 2.55,
    rotor: 14.5,
    spins: true,
    hpPerRpm: 0.0917,
    idle: 0.18,
    gUlt: 5,
    gNeg: -2,
    vne: 225,
    rounds: 400,
    gun: { n: 1, y: 0, z: -0.58, x: 1.6, rate: 0.11, up: -5 },
    qMax: 0.85,
    pMax: 1,
    gunner: { x: -1.5, z: -0.85, arc: -0.05, spread: 0.055 },
  },
};
// The French Nieuport 17: the same airframe with one synchronised Vickers in front of the pilot instead of the Lewis on the wing
TYPES.nieuport_fr = {
  ...TYPES.nieuport,
  name: 'Nieuport 17 (French)',
  rounds: 500,
  drums: 0,
  gun: { n: 1, y: 0, z: -0.6, x: 1.4, rate: 0.11, up: -5 },
};

const SESQUI = new Set(['nieuport', 'nieuport11', 'nieuport_fr', 'albatros', 'albatros_d3']); // a narrow lower wing on one spar, which twisted off in a dive
export const clamp = (v, a = -1, b = 1) => (v < a ? a : v > b ? b : v);
export const density = h => 1.225 * Math.pow(Math.max(0.1, 1 - 2.25577e-5 * h), 4.2559);

// quaternion [w,x,y,z], body to world
export function toWorld(q, v) {
  const [w, x, y, z] = q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
export const toBody = (q, v) => toWorld([q[0], -q[1], -q[2], -q[3]], v);
export function euler(phi, th, psi) {
  const a = Math.cos(phi / 2),
    b = Math.sin(phi / 2),
    c = Math.cos(th / 2),
    d = Math.sin(th / 2),
    e = Math.cos(psi / 2),
    f = Math.sin(psi / 2);
  return [a * c * e + b * d * f, b * c * e - a * d * f, a * d * e + b * c * f, a * c * f - b * d * e];
}
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// What a lost wing leaves: the share of the lift, the drag it adds, and how hard she rolls towards it. Where flying is forgiving enough is left to fly her down, slowly sinking (a choice for play)
const WHOLE = { lift: 1, drag: 0, roll: 0 },
  GONE = { lift: 0.42, drag: 0.12, roll: 0.035 },
  RAGGED = { lift: 0.55, drag: 0.09, roll: 0.012 };

export class Aircraft {
  constructor(type, pos, heading = 0, kmh = 150) {
    this.type = type;
    this.t = TYPES[type];
    this.m = this.t.m;
    this.pos = [...pos];
    this.q = euler(0, 0.03, heading);
    this.v = toWorld(this.q, [kmh / 3.6, 0, 0]);
    this.w = [0, 0, 0];
    this.rpm = 1180;
    this.throttle = 1;
    this.stick = { pitch: 0, roll: 0, yaw: 0 };
    this.surf = { e: 0, a: 0, r: 0 };
    this.lean = 0;
    this.petrol = 1;
    this.dry = false;
    this.trim = 0;
    this.assist = true;
    this.forgive = false;
    this.you = this.battered = false; // you: the player sits in it (Battle.add). battered: down hard, but alive
    this.wide = 1;
    this.frail = this.punch = 1; // how much a hit does to it, and its hits to others: the player's level sets them (level.js)
    this.rest = this.worn = 0;
    this.trigger = false;
    this.rounds = this.t.rounds;
    this.drums = this.t.drums || 0;
    this.reload = 0;
    this.top = this.t.top ? { rounds: this.t.top.rounds, drums: this.t.top.drums, reload: 0, cool: 0 } : null;
    this.side = '';
    this.pilot = '';
    this.jam = 0;
    this.cool = 0;
    this.heat = 0;
    this.hp = { engine: 1, fuel: 1, pilot: 1, spar: 1, controls: 1 };
    this.fire = 0;
    this.broken = 0;
    this.dead = false;
    this.crashed = false;
    this.cause = '';
    this.black = 0;
    this.nz = 1;
    this.alpha = 0;
    this.beta = 0;
    this.buffet = 0;
    this.spin = 0;
    this.gone = 0;
    this.drag = 0;
    this.age = 0;
    this.stress = 0;
    this.speed = kmh / 3.6;
    this.kills = 0;
    this.hitsMade = 0;
    this.attitude();
    this.settle();
  }
  // Hands and feet where they hold it level
  settle() {
    this.trim = -rig(this.t).e;
    this.bank = null;
  }
  get alt() {
    return -this.pos[2];
  }
  get spent() {
    return this.rounds <= 0 && this.drums <= 0 && !(this.top && (this.top.rounds > 0 || this.top.drums > 0));
  }
  // How much of a hit reaches it. The player's own aircraft, where flying is forgiving, soaks up most of it (handling.js)
  get takes() {
    return this.frail * (this.forgive ? SOAK : 1);
  }
  get out() {
    return this.dead || this.crashed || this.broken !== 0 || !!this.man; // man: whoever flew it has jumped (jump.js)
  }
  attitude() {
    const [w, x, y, z] = this.q;
    this.phi = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
    this.th = Math.asin(clamp(2 * (w * y - z * x)));
    this.psi = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
  }
  // Assisted flying: the stick asks for rates and the pilot's feet handle the rudder. Raw: stick moves the surfaces.
  controls(dt) {
    const t = this.t,
      s = this.stick,
      f = this.surf;
    if (this.dead || this.man) {
      f.e = 0.15;
      f.a = 0.12;
      f.r = 0.1;
      return;
    }
    // the player has let go of everything: count it, and if she is spinning, on her back or pointing steeply down, bring her back to level
    if (this.forgive) {
      this.rest = Math.max(Math.abs(s.pitch), Math.abs(s.roll), Math.abs(s.yaw)) < 0.05 ? this.rest + dt : 0;
      if (!this.rolling && !this.falling && lost(this)) {
        this.settle();
        this.falling = true;
      } else if (!this.assist && this.falling && !this.rest) this.falling = false;
    }
    if (!this.assist && !(this.forgive && this.falling)) {
      const g = rig(t);
      f.e = clamp(g.e - (this.forgive ? ease(this, hand(this, s.pitch)) : s.pitch));
      f.a = clamp(g.a + s.roll + (this.forgive ? steady(this, s.roll) : 0));
      f.r = -s.yaw;
      if (this.forgive && this.spin && !onPurpose(this)) {
        f.r = this.spin; // the feet stop a spin you did not ask for: opposite pedal, stick forward
        f.e = 0.35;
        f.a = 0;
      }
    } else {
      const kick = s.pitch > 0.9 && Math.abs(s.yaw) > 0.8,
        soft = kick ? 1 : clamp((0.255 - this.alpha) / 0.05, -0.8, 1),
        bank = Math.min(Math.abs(this.phi), 1.15);
      let q = s.pitch * t.qMax * (s.pitch > 0 ? soft : 0.7);
      if (Math.abs(this.phi) < 1.5)
        q +=
          (G / Math.max(this.speed, 25)) *
          Math.tan(bank) *
          Math.sin(bank) *
          Math.cos(this.th) *
          Math.max(0, soft) *
          (1 - Math.abs(s.pitch));
      const gGuard = this.gLimit ? clamp((this.gLimit * (0.45 + 0.55 * this.hp.spar) - this.nz) / 1.2, 0, 1) : 1;
      // out of a spin with the stick let go: bring the nose back to the horizon and the wings level, then hand over. Pointing almost straight down there is no right way up: pull first
      if (this.falling && !kick && Math.abs(s.pitch) < 0.05 && Math.abs(s.roll) < 0.05) this.kicked = false; // the stick takes a moment to come back to the middle; only what you do after that takes over
      let level = 0;
      if (this.falling && !this.spin && !kick) {
        if ((!this.kicked && Math.max(Math.abs(s.pitch), Math.abs(s.roll)) > 0.1) || (this.th > -0.04 && Math.abs(this.phi) < 0.1))
          this.falling = false;
        else {
          level = clamp(-this.phi * 1.5, -1, 1);
          q =
            Math.abs(this.phi) < 1 || this.th < -0.95
              ? clamp(-this.th * 1.6, this.th > 0.05 ? -0.4 : 0.1, Math.min(t.qMax, (2.4 * G) / this.speed)) * Math.max(0, soft)
              : 0;
        }
      }
      if (q > 0) q *= gGuard;
      if (this.forgive && !kick) q = Math.min(spare(this, q), nose(this));
      const e = q - this.w[1];
      this.trim = clamp(this.trim + e * 2.5 * dt, -0.9, 0.9);
      f.e = clamp(-(1.6 * e + this.trim));
      // stick centred: hold the bank it was left at, or level if that is nearly level
      let hold = 0;
      if (Math.abs(s.roll) > 0.02 || this.falling) this.bank = null;
      else {
        if (this.bank === null && Math.abs(this.w[0]) < 0.25) this.bank = Math.abs(this.phi) < 0.06 ? 0 : this.phi;
        // Hauling back out of a steep dive is a cry for help: the wings come level by themselves. Holding the bank there wound her round and round, nose down, for as long as the stick was back
        if (this.forgive && s.pitch > 0.4 && this.th < -0.45) {
          this.bank = null;
          level = clamp(-this.phi * 1.5, -1, 1);
        }
        if (this.bank !== null) hold = clamp(Math.atan2(Math.sin(this.bank - this.phi), Math.cos(this.bank - this.phi)) * 1.6, -0.35, 0.35);
      }
      const over = this.forgive && !kick ? lean(this, s.roll) : s.roll;
      f.a = clamp(1.1 * (over * t.pMax + hold + level - this.w[0]) + over * 0.25 + hold);
      f.r = clamp(-5 * this.beta - s.yaw * 0.9 + 0.5 * this.drag); // the feet also lead: rudder with the stick, against the wings' own swing
      if (kick) {
        f.r = -Math.sign(s.yaw);
        f.a = 0;
        if (this.alpha > 0.7) f.e = -0.4;
        if (this.spin) {
          this.falling = this.kicked = true;
        }
      } // full back and full pedal: a spin on purpose
      else if (this.spin) {
        f.r = this.spin;
        f.e = 0.35;
        f.a = 0;
        this.settle();
        this.falling = true;
      } // otherwise the feet stop a spin: opposite pedal, stick forward
    }
    const c = grip(this);
    f.e *= 0.4 + 0.6 * c;
    f.a *= (0.25 + 0.75 * c) * (this.forgive ? 0.75 + 0.25 * Math.min(1, this.hp.spar * 2) : 1); // wings shot past half answer slowly; with forgiving handling that comes in place of losing them
    f.r *= 0.4 + 0.6 * c;
  }
  step(dt) {
    if (this.crashed) return;
    this.controls(dt);
    const t = this.t,
      rho = density(this.alt),
      gust = this.rolling ? null : bumps(this.pos, (this.age += dt), this.alt, air.rough * (this.shaken ?? 1)),
      vb = toBody(this.q, gust ? this.v.map((k, i) => k - gust[i]) : this.v),
      V = Math.max(1, Math.hypot(...vb));
    this.speed = V;
    const al = Math.atan2(vb[2], vb[0]),
      be = Math.asin(clamp(vb[1] / V)),
      qS = 0.5 * rho * V * V * t.S;
    this.alpha = al;
    this.beta = be;
    const { e, a, r } = this.surf,
      de = e * 0.44,
      da = a * 0.35,
      dr = r * 0.44,
      bi = t.b / (2 * V),
      ci = t.c / (2 * V),
      [p, q, y] = this.w;
    const ice = this.ice || 0,
      torn = !this.broken ? WHOLE : this.forgive ? RAGGED : GONE,
      W = wings(t, vb[0], vb[2], gust ? p + gust[3] : p, y, V, torn.lift * (1 - 0.18 * ice), torn.drag + 0.022 * ice),
      CY = -0.45 * be;
    this.gone = W.gone;
    this.drag = (W.yaw * (1 - W.gone)) / (0.045 * 0.44);
    this.buffet = buffet(al, V, t.gentle);
    this.spin = this.broken ? 0 : spinning(this);
    // propeller and engine
    const n = Math.max(this.rpm / 60, 0.5),
      J = clamp(vb[0] / (n * t.D), 0, 2.5),
      rD = rho * n * n * t.D ** 4;
    const T = look(CT, J) * rD,
      sig = rho / 1.225,
      power = (this.power =
        t.hpPerRpm *
        this.rpm *
        (1.24 * sig - 0.24) *
        pull(this) *
        (t.idle + (1 - t.idle) * this.throttle * easing(this)) *
        (this.dead ? 0.3 : 1) *
        (this.dry ? 0 : 1) *
        (this.choke ?? 1)); // choke: ice in the carburettor or a wet magneto (weather.js)
    const om = n * 2 * Math.PI,
      Qe = (power * 745.7) / om,
      Qp = (look(CP, J) * rD * t.D) / (2 * Math.PI);
    this.rpm = Math.max(0, this.rpm + ((Qe - Qp) / t.rotor) * dt * 9.549);
    this.m = Math.max(this.t.m * 0.85, this.m - power * 7.06e-5 * dt); // fuel, 0.56 lb/hp/h
    // forces
    const tail = 3 * ci * q + 0.25 * de,
      F = [T + (W.x + tail * Math.sin(al)) * qS, CY * qS, (W.z - tail * Math.cos(al)) * qS];
    this.nz += (-F[2] / (this.m * G) - this.nz) * Math.min(1, dt * 12);
    const H = t.spins ? t.rotor * om : t.rotor * om * 0.9; // spinning mass, clockwise from the cockpit
    // Deep in the stall the tail sits in the wake of the wings; under power the slipstream feeds it
    const blow = wash(t, T, 0.5 * rho * V * V),
      deep = clamp((Math.abs(al) - 0.3) / 0.45, 0, 1),
      hid = 1 - DEEP.hid * deep;
    const M = [
      qS * t.b * (-0.05 * be + W.roll + t.clda * da * (1 - 0.75 * W.tips)) - Qe + this.broken * qS * t.b * torn.roll,
      qS *
        t.c *
        (t.cma * al + t.cmq * ci * q + t.cmde * de * blow * hid - DEEP.drop * (deep + clamp(Math.abs(al) - 0.9, 0, 1)) * Math.sign(al)) -
        y * H, // nose drops turning right
      qS * t.b * (t.cnb * be * hid - DEEP.yaw * bi * y + W.yaw - 0.012 * da * (1 + 3 * W.tips) - 0.045 * dr * blow * hid) + q * H,
    ];
    const I = t.I;
    this.w[0] += ((M[0] - (I[2] - I[1]) * q * y) / I[0]) * dt;
    this.w[1] += ((M[1] - (I[0] - I[2]) * p * y) / I[1]) * dt;
    this.w[2] += ((M[2] - (I[1] - I[0]) * p * q) / I[2]) * dt;
    for (let i = 0; i < 3; i++) this.w[i] = clamp(this.w[i], -6, 6);
    const acc = toWorld(this.q, F);
    for (let i = 0; i < 3; i++) {
      this.v[i] += (acc[i] / this.m + (i === 2 ? G : 0)) * dt;
      this.pos[i] += (this.v[i] + (air.wind[i] || 0)) * dt;
    }
    const [qw, qx, qy, qz] = this.q,
      [wx, wy, wz] = this.w,
      h = dt / 2;
    const Q = [
      qw - h * (qx * wx + qy * wy + qz * wz),
      qx + h * (qw * wx + qy * wz - qz * wy),
      qy + h * (qw * wy - qx * wz + qz * wx),
      qz + h * (qw * wz + qx * wy - qy * wx),
    ];
    const len = Math.hypot(...Q);
    this.q = Q.map(k => k / len);
    this.attitude();
    this.strain(dt);
    this.body(dt);
  }
  // The airframe. Stress of 1 is failure; the player hears it coming from about 0.75.
  strain(dt) {
    const t = this.t,
      [up, down, vMost] = limits(this),
      over = this.nz / (this.nz >= 0 ? up : down);
    const roll = 1 + (0.12 * Math.abs(this.w[0])) / t.pMax,
      fast = (this.speed * 3.6) / t.vne / vMost;
    this.stress = Math.max(over * roll, fast * fast * 0.98 * (1 + 0.1 * Math.max(0, this.nz - 1)));
    // where flying is forgiving, only wings that are shot to pieces can fail: nothing you do with the stick breaks sound ones
    if (this.forgive && this.hp.spar > 0.3) this.stress = Math.min(this.stress, 0.95);
    // wood and wire give a little first. For the player it takes a moment of overload, or a great deal of it at once
    this.worn = this.stress > 1 ? this.worn + dt : Math.max(0, this.worn - dt * 0.5);
    if (!this.broken && this.stress > 1 && (!this.forgive || this.worn > 0.7 || this.stress > 1.45))
      this.snap(
        Math.sign(this.lean) || (this.w[0] > 0 ? 1 : -1),
        fast <= over
          ? 'The wings folded under the load'
          : SESQUI.has(this.type)
            ? 'The lower wing tore off in the dive'
            : 'The wings came off in the dive',
        fast > over && SESQUI.has(this.type) ? 'lower' : 'fold',
      ); // the side that was shot about goes first
  }
  // how: fold (a whole side goes up and back), lower (the lower wing alone), cut (broken off part of the way out)
  snap(side, why, how = 'fold') {
    this.broken = side;
    this.how = how;
    this.cause ||= why;
  }
  body(dt) {
    if (this.nz > 4) this.black = Math.min(1, this.black + (this.nz - 4) * 0.16 * dt);
    else this.black = Math.max(0, this.black - 0.35 * dt);
    if (this.fire) {
      this.fire += dt;
      this.hp.engine = Math.max(0, this.hp.engine - 0.06 * dt);
      if (this.fire > 6) this.hp.spar = Math.max(0, this.hp.spar - 0.07 * dt);
      if (this.fire > 14) this.kill('Burned in the air');
    }
    // a holed tank runs dry: from about four minutes with five holes in it (estimate)
    if (this.hp.fuel < 0.7 && !this.dry && (this.petrol -= (1 - this.hp.fuel) * 0.01 * dt) <= 0) this.dry = true;
    this.cool -= dt;
    if (this.reload > 0 && (this.reload -= dt) <= 0) {
      this.reload = 0;
      this.drums--;
      this.rounds = this.t.rounds;
    }
    if (this.top) {
      const g = this.top;
      g.cool -= dt;
      if (g.reload > 0 && (g.reload -= dt) <= 0) {
        g.reload = 0;
        g.drums--;
        g.rounds = this.t.top.rounds;
      }
    }
    this.heat = Math.max(0, this.heat - 0.12 * dt);
  }
  kill(why) {
    if (!this.dead) {
      this.dead = true;
      this.cause ||= why;
    }
  }
  // How the player's machine meets the ground decides what becomes of you, not the state she is in. `down`: gently, and you climb out. `battered`: hard, and they pull you out alive.
  // null: nobody lives through it. The limits are choices for play
  arrival() {
    if (this.dead) return null;
    const tilt = Math.abs(this.phi),
      within = (sink, bank, dive, fast) => this.v[2] < sink && tilt < bank && this.th > -dive && this.speed < fast;
    if (!this.fire && within(5, 0.45, 0.2, 44)) return 'down';
    return this.forgive ? (within(13, 1.1, 0.6, 62) ? 'battered' : null) : within(8, 0.7, 0.35, 50) ? 'battered' : null;
  }
  ground(h) {
    if (this.alt > h + 1.4) return false;
    const how = this.you && this.arrival();
    if (how) {
      this.landed = true;
      this.battered = how === 'battered';
      if (this.battered)
        this.cause = this.cause ? `${this.cause}, and pulled alive from the wreck` : 'Crashed, and pulled alive from the wreck';
      else if (this.broken) this.cause = `${this.cause}, and put down in one piece`;
    }
    // near the ground, slow, level and gently sinking: a landing of sorts
    if (!this.you && !this.out && !this.fire && this.v[2] < 5 && Math.abs(this.phi) < 0.45 && this.th > -0.2 && this.speed < 44) {
      this.landed = true;
      this.cause ||= this.hp.engine < 0.5 || this.dry ? 'Engine gone, landed in a field' : 'Landed in a field';
    }
    this.crashed = true;
    this.cause ||= this.dry
      ? 'Out of petrol, hit the ground'
      : this.hp.engine < 0.3
        ? 'Engine out, hit the ground'
        : 'Flew into the ground';
    this.v = [0, 0, 0];
    this.pos[2] = -(h + 1);
    return true;
  }
  // Wheels, for an aircraft with a gear: { rest: how far the nose points up when parked, sit: height of its middle above the grass when level, tail: the same when parked }.
  // On the ground the wheels hold it upright and straight and the stick only lifts or lowers the tail; the air does the rest. Returns what just happened, if anything.
  // Rolling drag and how fast it can be steered are estimates
  wheels(g, dt, rough = 0) {
    const G0 = this.gear,
      [n, e] = this.pos,
      c = Math.cos(this.psi),
      s = Math.sin(this.psi),
      a = g(n + 2 * c, e + 2 * s),
      b = g(n - 2 * c, e - 2 * s),
      h = (a + b + g(n, e)) / 3,
      slope = Math.atan((a - b) / 4),
      floor = h + G0.sit + (G0.tail - G0.sit) * clamp((this.th - slope) / G0.rest, 0, 1);
    if (!this.rolling) {
      if (this.alt > floor) return '';
      const sink = this.v[2] + slope * this.speed;
      if (this.out || sink > 4.5 || Math.abs(this.phi) > 0.38 || this.th < -0.16 || this.speed > 47) {
        this.ground(this.alt - 1);
        return this.landed && !this.battered ? 'landed' : 'crash';
      }
      this.pos[2] = -floor;
      if (sink > 1.8 && this.speed > 18) {
        this.v[2] = -sink * 0.3;
        this.trim = 0;
        return 'bounce';
      }
      this.rolling = true;
      this.v[2] = 0;
    } else if (this.alt > floor + 0.15 && this.v[2] < -0.15) {
      this.rolling = false;
      this.flown = true;
      return 'up';
    }
    const lift = 1 + (this.nz - 1) / Math.min(1, dt * 12),
      on = this.alt <= floor + 0.06,
      load = clamp(1 - lift, 0, 1);
    if (this.alt < floor) {
      this.pos[2] = -floor;
      this.v[2] = Math.min(this.v[2], 0);
    }
    let f = this.v[0] * c + this.v[1] * s,
      side = -this.v[0] * s + this.v[1] * c;
    const down = clamp((this.th - slope) / G0.rest, 0, 1);
    if (rough > 0.3 && f > 7) {
      this.landed = true;
      this.crashed = true;
      this.cause ||= 'Nosed over in the shell holes';
      this.v = [0, 0, 0];
      return 'landed';
    }
    if (on) {
      side *= Math.exp(-7 * dt);
      const drag = 9.8 * load * (0.05 + 0.15 * down + (this.throttle < 0.06 && f < 6 ? 0.12 : 0)) * dt;
      f = f > drag ? f - drag : f < -drag ? f + drag : 0;
    }
    const steer =
        clamp(this.stick.yaw + this.stick.roll) * (f < 14 ? 0.55 * Math.min(1, Math.abs(f) / 4) : 0.55 * Math.max(0.3, 1 - (f - 14) / 14)),
      k = clamp((f - 8) / 8, 0, 1);
    const th = slope + clamp(G0.rest * (1 - k) + (0.03 + this.stick.pitch * 0.17) * k, -0.03, G0.rest + 0.02),
      to = this.th + (th - this.th) * Math.min(1, 2.6 * dt),
      psi = this.psi + steer * dt,
      c2 = Math.cos(psi),
      s2 = Math.sin(psi);
    this.v[0] = f * c2 - side * s2;
    this.v[1] = f * s2 + side * c2;
    this.q = euler(this.phi * Math.exp(-5 * dt), to, psi);
    this.w = [0, 0, 0];
    this.trim = 0;
    this.nz = 1;
    this.attitude();
    this.run = f;
    this.speed = Math.hypot(f, side);
    return '';
  }
  local(p) {
    return toBody(this.q, [p[0] - this.pos[0], p[1] - this.pos[1], p[2] - this.pos[2]]);
  }
}

export const TWIN = { n: 2, y: 0.18, z: -0.55, x: 1.6, rate: 0.06, up: -5 };
// Slope, up from the nose, of the line from an eye this high to where the bullets are at 120 m. The sight is built on it.
export function sightline(type, eye, R = 120) {
  const g = (TYPES[type] || type).gun || TWIN;
  if (g.elev) return Math.tan(g.elev);
  const t = ((1 - Math.exp((-0.55 * R) / 745)) / 0.55) * 1.045;
  return (-g.z - g.up * t - (G * t * t) / 2 - eye) / R;
}

// Two synchronised guns, about 500 rounds a minute each, unless the type says otherwise.
export class Guns {
  constructor(rand = Math.random) {
    this.list = [];
    this.rand = rand;
  }
  fire(ac) {
    if (!ac.trigger || ac.dead || ac.jam || ac.cool > 0 || ac.reload || ac.landed) return false;
    if (ac.rounds <= 0) {
      if (ac.drums > 0) ac.reload = 5;
      return false;
    }
    const g = ac.t.gun || TWIN;
    ac.cool = g.rate;
    ac.rounds--;
    ac.heat += g.rate / 3;
    if (this.rand() < 0.0012 + Math.max(0, ac.heat - 0.7) * 0.02) {
      ac.jam = 1;
      return false;
    }
    const s = g.side ? g.side[ac.rounds % g.side.length] : ac.rounds % 2 ? g.y : -g.y, // side: guns that do not sit evenly about the middle
      j = () => (this.rand() - 0.5) * 0.007,
      E = g.elev || 0; // elev: how far above the nose the gun points
    const m = toWorld(ac.q, [g.x, s, g.z]),
      d = toWorld(ac.q, [745 * Math.cos(E), j() * 745 - s * 3, j() * 745 + g.up - 745 * Math.sin(E)]);
    this.shoot(
      m.map((k, i) => k + ac.pos[i]),
      d.map((k, i) => k + ac.v[i]),
      ac,
      ac.rounds % 3 === 0,
    );
    return true;
  }
  // A second gun on the top wing with its own drums. It works when the other is jammed or empty; its own jams are not modelled
  fireTop(ac) {
    const s = ac.top,
      g = ac.t.top;
    if (!s || !ac.trigger || ac.dead || ac.landed || s.cool > 0 || s.reload) return false;
    if (s.rounds <= 0) {
      if (s.drums > 0) s.reload = 5;
      return false;
    }
    s.cool = g.rate;
    s.rounds--;
    const j = () => (this.rand() - 0.5) * 0.007 * 745,
      m = toWorld(ac.q, [g.x, 0, g.z]),
      d = toWorld(ac.q, [745, j(), j() + g.up]);
    this.shoot(
      m.map((k, i) => k + ac.pos[i]),
      d.map((k, i) => k + ac.v[i]),
      ac,
      s.rounds % 3 === 0,
    );
    return true;
  }
  shoot(p, v, by, tracer) {
    this.list.push({ p, v, life: 1.1, by, tracer });
  }
  step(dt, planes, hit, balloons = []) {
    for (const b of this.list) {
      const a = b.p;
      b.v[2] += G * dt;
      b.v = b.v.map(k => k * (1 - 0.55 * dt));
      b.p = a.map((k, i) => k + (b.v[i] + (air.wind[i] || 0)) * dt);
      b.life -= dt;
      for (const ac of b.by.puppet ? [] : planes) {
        if (ac === b.by || ac.crashed || (ac.side && ac.side === b.by.side) || dist(a, ac.pos) > 34) continue;
        if (ac.struck) {
          const p = [ac.local(a), ac.local(b.p)],
            z = ac.struck(...p, b.by, this.rand);
          if (z) {
            b.life = 0;
            b.by.hitsMade++;
            hit?.(ac, b.p, z !== 'wing', p, z, b.by);
            break;
          }
          continue;
        } // big machines say for themselves where they are hit (raiders.js)
        const u = ac.local(a),
          w = ac.local(b.p),
          B = ac.t.big || 1,
          W = b.by.wide || 1; // the level may let the player's rounds count when they pass close (level.js)
        const inside = [];
        let wing = 0; // linen does not stop a bullet: it may reach anything on its path
        for (let k = 0; k <= 18; k++) {
          const f = k / 12,
            x = u[0] + (w[0] - u[0]) * f,
            y = u[1] + (w[1] - u[1]) * f,
            z = u[2] + (w[2] - u[2]) * f;
          if (x > -4.2 * B && x < 1.7 * B && Math.abs(y) < 0.5 * W && z > -0.75 * W && z < 0.5 * W) inside.push(x / B);
          else if (k <= 12 && x > -0.7 && x < 1.2 && Math.abs(y) < 4.3 * B && z > -1.7 && z < 0.5) wing ||= y || 0.01;
        }
        if (inside.length || (wing && this.rand() < 0.6)) {
          b.life = 0;
          b.by.hitsMade++;
          const deep = inside.filter(k => k > -1.3),
            x = deep.length && this.rand() < 0.65 ? deep[(this.rand() * deep.length) | 0] : inside[(this.rand() * inside.length) | 0];
          if (!inside.length) ac.lean += Math.sign(wing);
          const zone = this.damage(ac, inside.length > 0, ac.t.pusher ? -0.3 - x : x, b.by);
          hit?.(ac, b.p, inside.length > 0, [u, w], zone, b.by);
        }
        if (b.life <= 0) break;
      }
      for (const q of balloons)
        if (b.life > 0 && q.side !== b.by.side && q.hit(b.p, this.rand, (b.by.wide || 1) * (b.by.single ? 2 : 1))) {
          b.life = 0;
          b.by.hitsMade++;
          if (q.burning && !q.by) q.by = b.by;
          hit?.(q, b.p, true, null, null, b.by);
        }
    }
    this.list = this.list.filter(b => b.life > 0);
  }
  damage(ac, body, x, by) {
    const h = ac.hp,
      r = this.rand(),
      was = ac.out,
      f = ac.takes * (by.punch ?? 1);
    if (!body) h.spar = Math.max(0, h.spar - 0.045 * f);
    else if (x > 0.7) h.engine = Math.max(0, h.engine - (0.09 + r * 0.1) * f);
    else if (x > -0.1) {
      h.fuel = Math.max(0, h.fuel - 0.08 * f);
      if (!ac.fire && r < (0.06 + (1 - h.fuel) * 0.08) * f) {
        ac.fire = 0.01;
        ac.cause ||= 'Fuel tank set alight';
      }
    } else if (x > -1.1) {
      if (r < 0.5) {
        h.pilot -= 0.34 * f;
        if (h.pilot <= 0) ac.kill('Pilot shot');
      }
    } else h.controls = Math.max(0, h.controls - 0.05 * f);
    ac.lastHit = by;
    if (!was && ac.out) {
      by.kills++;
      ac.downedBy = by;
    }
    return !body ? 'wing' : x > 0.7 ? 'engine' : x > -0.1 ? 'tank' : x > -1.1 ? 'crew' : 'tail';
  }
}

// The opponent. It flies through the same controls and physics as you: no cheats.
// The most stick worth having: right at the stall more of it only makes more drag, and she sinks all the way down with her nose up. Past it, ease off until the wings bite again; not in the last few metres (`g`)
// The headline when it ends on the ground
export const ending = a => (a.battered ? 'Shot down, but alive' : a.landed ? 'Down in one piece' : 'Killed in action');
export const bite = (a, g) => clamp((0.23 - a.alpha) * 20, g > 25 ? -0.25 : 0.1, 1);
export class Pilot {
  constructor(ac, skill = 0.6, rand = Math.random) {
    this.ac = ac;
    this.skill = skill;
    this.rand = rand;
    this.mode = 'attack';
    this.clock = 0;
    this.jink = 1;
    this.aim = [0, 0];
    this.slow = ac.t.slow || 29; // below this speed, in m/s, he puts the nose down. The machines of 1915 never flew much faster than that, and were flown slower
    ac.gLimit = ac.t.gUlt * (0.5 + 0.26 * skill);
  }
  // Fly to a point in the air. Used for routes, formation and going home.
  go(p, dt, floor = 0, keep = 0) {
    const a = this.ac,
      s = a.stick;
    a.trigger = false;
    if (a.dead) return;
    const d = [p[0] - a.pos[0], p[1] - a.pos[1], p[2] - a.pos[2]],
      far = Math.hypot(d[0], d[1]);
    let turn = Math.atan2(d[1], d[0]) - a.psi;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const bank = clamp(turn * 1.3, -0.8, 0.8),
      climb = clamp(-d[2] / Math.max(120, far), -0.25, a.speed < this.slow + 3 ? 0.02 : 0.16);
    const g = a.alt - floor,
      hang = clamp((a.alpha - 0.18) * 4, 0, 0.3), // hanging on the propeller, nose up and sinking (iced wings do this): nose down first, then she climbs
      th = (g < 90 ? 0.12 : climb - (a.speed < this.slow ? 0.12 : 0)) - (g > 25 ? hang : 0);
    a.throttle = keep ? clamp(0.72 + (far * Math.cos(turn) - 4) * 0.02 + (keep - a.speed) * 0.05, 0.1, 1) : 0.95;
    if (a.speed * 3.6 > a.t.vne * 0.78) a.throttle = Math.min(a.throttle, 0.15); // a long glide on full power takes the wings off an Albatros
    const k = Math.min(1, dt * 5);
    s.roll += (clamp((bank - a.phi) * 1.6) - s.roll) * k;
    s.pitch += (clamp((th - a.th) * 2.4, -0.5, 0.5) - s.pitch) * k;
    s.yaw = 0;
  }
  think(foe, dt, floor = 0) {
    const bulk = Math.max(1, (foe.t?.big || 1) * 0.7); // a heavy bomber is wide: turn away and slow down sooner
    const a = this.ac,
      s = a.stick;
    a.throttle = 1;
    a.trigger = false;
    this.clock -= dt;
    if (a.dead) return;
    const R = dist(a.pos, foe.pos),
      rel = a.local(foe.pos),
      onMe = foe.local(a.pos);
    const chased = !foe.out && onMe[0] > 0 && Math.hypot(onMe[1], onMe[2]) < onMe[0] * 0.35 && rel[0] < 0 && R < 350;
    if (this.clock <= 0) {
      this.clock = 0.5 + this.rand() * (1.6 - this.skill);
      this.jink = this.rand() < 0.34 - 0.28 * this.skill ? -this.jink : this.jink;
      const e = (1 - this.skill) * 0.085;
      this.aim = [(this.rand() - 0.5) * e, (this.rand() - 0.5) * e];
      this.mode = foe.out ? 'home' : chased ? 'defend' : a.speed < this.slow ? 'extend' : R < 45 * bulk && rel[0] > 0 ? 'break' : 'attack';
    }
    if (foe !== this.on || R > 330) {
      this.close = false;
      this.on = foe;
      this.lurk = 0;
    } else if (R < 155 && rel[0] > 0)
      this.close = true; // below it and near enough: now pull up and shoot
    else if (foe.t?.gunner && rel[0] > 0 && (this.lurk = (this.lurk || 0) + dt) > 12) this.close = true; // his machine will not climb the last bit: enough waiting, shoot from where he is
    this.turn = foe.v.map((k, i) => clamp((k - (this.was?.[i] ?? k)) / dt, -40, 40));
    this.was = [...foe.v];
    let roll, pull;
    s.yaw = 0; // feet off unless he is taking aim: a foot left on the pedal from the last burst, with the stick back, is how a spin is started on purpose, and he spun it into the ground
    const g = a.alt - floor,
      sink = a.v[2],
      over = Math.abs(a.phi) > 1.7,
      pullout = (sink * sink) / (2 * 14) + 90 + (Math.max(0, sink) * Math.max(0, Math.abs(a.phi) - 0.5)) / a.t.pMax; // and the height lost rolling the right way up first
    if (g < pullout || g < 110 || (over && g < 330)) {
      // low down, never pull through on your back          // stay out of the ground, and in one piece
      roll = -a.phi * 1.6;
      pull = Math.abs(a.phi) < 1.1 ? clamp(0.35 + sink * 0.02 + (150 - g) * 0.003, -0.1, 1) : 0;
      if (g < 110 && sink > 5) pull = Math.max(pull, 0.8);
      if (a.speed < 30 && sink < 3) pull = Math.min(pull, 0.05);
      pull = Math.min(pull, bite(a, g));
    } else if ((a.speed - 29 * Math.sin(Math.min(a.th, 0))) * 3.6 > a.t.vne * (a.t.pMax < 1.2 ? 0.7 : 0.85)) {
      // too fast for the wings: ease out, throttle back
      roll = -a.phi * 1.6;
      pull = Math.abs(a.phi) < 1.1 ? 0.75 : 0;
      a.throttle = 0;
    } else if (this.mode === 'home' || this.mode === 'extend') {
      roll = -a.phi * 1.2;
      pull = clamp((this.mode === 'home' ? 0.06 : -0.12) - a.th, -0.4, 0.4);
    } else if (this.mode === 'defend') {
      const want = this.jink * 1.25;
      roll = (want - a.phi) * 1.5;
      pull = 0.55 + 0.4 * this.skill;
    } else if (this.mode === 'break') {
      roll = this.jink * 0.8;
      pull = 0.2;
    } else {
      const muzzle = a.t.gun ? 0.005 - 0.6 / Math.max(R, 40) : 0.007,
        tof = R / 720,
        lead = foe.pos.map(
          (k, i) => k + (foe.v[i] - a.v[i]) * tof - (i === 2 ? 4.9 * tof * tof : 0) + this.skill * 0.5 * this.turn[i] * tof * tof,
        );
      // from far off, cut the corner; close in, point the guns
      const near = this.lurk > 12 ? 340 : 260,
        t2 = clamp((R - 200) / 60, 0, 6),
        goal = R > near ? foe.pos.map((k, i) => k + foe.v[i] * t2 * 0.7) : lead,
        under = foe.t?.gunner && !this.close && R < 380 && g > 250 ? R * 0.38 : 0,
        d = a.local(under ? [goal[0], goal[1], goal[2] + under] : goal),
        m = Math.hypot(...d); // two-seaters: come up from below, out of the observer's sight
      const yb = d[1] / m + this.aim[0],
        zb = -d[2] / m + this.aim[1] + muzzle,
        off = Math.acos(clamp(d[0] / m));
      if (a.t.slow && (off > 0.14 || R > near)) {
        // too little engine to be hauled round on a wingtip: a flat, patient turn, first to a place behind and a little below
        const back = R > 110 && foe.speed > 5 ? Math.min(70, R * 0.4) / foe.speed : 0,
          to = foe.pos.map((k, i) => k - a.pos[i] + foe.v[i] * (t2 * 0.7 - back)),
          flat = Math.hypot(to[0], to[1]),
          t = Math.atan2(to[1], to[0]) - a.psi,
          room = clamp((a.speed - this.slow) * 0.07, -0.2, 0.22),
          want = clamp((back ? -to[2] - 12 : -to[2]) / Math.max(flat, 60), -0.3, room);
        roll = (clamp(Math.atan2(Math.sin(t), Math.cos(t)) * 1.7, -0.9, 0.9) - a.phi) * 1.8;
        pull = clamp((want - a.th) * 2.6 + (1 / Math.cos(clamp(a.phi, -1, 1)) - 1) * 0.5, -0.5, 0.65);
      } else if (off > 0.14) {
        const err = Math.atan2(yb, zb);
        roll = clamp(err * 1.7);
        pull = Math.abs(err) < 1.2 ? clamp(off * 1.7 * Math.cos(err), 0, 0.5 + 0.5 * this.skill) : 0;
      } else {
        const f = 0.65 + Math.min(this.skill, 0.75) * 0.7,
          turn = clamp(foe.nz - 1, 0, 2.5) * 0.16 * this.skill;
        roll = clamp(yb * 9 * f - (a.phi - foe.phi * this.skill) * 0.5, -0.8, 0.8);
        pull = clamp(zb * 9 * f + turn, -0.5, 0.9);
        s.yaw = clamp(yb * 6 * f);
      }
      if (a.speed < this.slow + 3 && pull > 0.35) pull = 0.35;
      const range = 140 + 160 * this.skill + (this.lurk > 12 ? 110 : 0), // no nearer after all that time: long shots are better than none
        g2 = a.local(lead);
      a.trigger = R < range && g2[0] > 0 && Math.hypot(g2[1], g2[2] - 0.5) < 2.6 + (1 - this.skill) * 2 + R * 0.006;
      if (off > 0.14) s.yaw = 0;
      if (R < (60 + 90 * this.skill) * bulk && a.speed > foe.speed + (foe.t?.gunner || bulk > 1 ? (R - 45 * (bulk - 1)) * 0.06 : 2))
        a.throttle = 0.25;
    }
    // a good pilot spends speed only when it buys a shot
    if (this.mode !== 'break' && R > 90) pull = Math.min(pull, 1 - this.skill * clamp((this.slow + 15 - a.speed) / 14, 0, 0.65));
    // spare the wings when it is the load that strains them; when it is the speed, pulling out is the cure
    const load = a.nz / (a.t.gUlt * (0.45 + 0.55 * a.hp.spar));
    if (load > 0.72) pull = Math.min(pull, clamp((0.95 - load) * 2, 0, 1));
    if (a.speed * 3.6 > a.t.vne * 0.72) a.throttle = Math.min(a.throttle, 0.4);
    if (a.jam && this.rand() < dt * 0.12) a.jam = 0;
    const k = Math.min(1, dt * (5 + 6 * this.skill));
    s.roll += (clamp(roll) - s.roll) * k;
    s.pitch += (clamp(pull) - s.pitch) * k;
  }
}
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
