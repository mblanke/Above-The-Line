// Flight, guns, damage and pilot AI. No graphics here, so Node can test it.
// SI units. Body axes: x forward, y right, z down. World axes: north, east, down.
// Camel, Nieuport 17 and Albatros D.III performance mirrors Data/aircraft. Albatros D.V, two-seaters, handling and every
// structural limit are ESTIMATES.

import { DEEP, buffet, bumps, look, rig, spinning, wash, wings } from './handling.js';

export const G = 9.80665;
export const air = { wind: [0, 0], rough: 0 };   // metres a second, north and east; everything airborne drifts with it
const CT = [[0,.129],[.2,.124],[.4,.114],[.6,.099],[.8,.079],[.97,.0605],[1.2,.028],[1.35,0],[1.6,-.05],[2.5,-.2]];
const CP = [[0,.09],[.4,.089],[.6,.0865],[.8,.0815],[.97,.0751],[1.2,.046],[1.4,.005],[1.6,-.03],[2.5,-.15]];

export const TYPES = {
  camel: {
    name: 'Sopwith Camel', S: 21.46, b: 8.534, c: 1.372, m: 659, I: [705, 569, 1085],
    cd0: .035, cma: -.12, cmq: -9, cmde: -.7, cnb: .025, clda: .13, clp: -.42,
    D: 2.59, rotor: 17.6, spins: true, hpPerRpm: .1053, idle: .18,
    gUlt: 6.5, gNeg: -3, vne: 290, rounds: 500, qMax: 1.15, pMax: 1.9,
  },
  albatros: {
    name: 'Albatros D.V', S: 21.2, b: 9.05, c: 1.5, m: 937, I: [1150, 1350, 2250],
    cd0: .0458, cma: -.3, cmq: -11, cmde: -.85, cnb: .045, clda: .12, clp: -.44,
    D: 2.62, rotor: 9, spins: false, hpPerRpm: .1285, idle: .25,
    gUlt: 6, gNeg: -2.5, vne: 260, rounds: 1000, qMax: .95, pMax: 1.45,
  },
  nieuport: {
    name: 'Nieuport 17', S: 14.75, b: 8.16, c: 1.23, m: 560, I: [583, 447, 868],
    cd0: .0686, ki: .6012, cma: -.16, cmq: -9, cmde: -.7, cnb: .02, clda: .125, clp: -.44,
    D: 2.55, rotor: 14.5, spins: true, hpPerRpm: .0917, idle: .18,
    gUlt: 5.8, gNeg: -2.5, vne: 250, rounds: 97, drums: 2, gun: { n: 1, y: 0, z: -1.13, x: 1, rate: .11, up: -4 }, qMax: 1.15, pMax: 1.8,
  },
  albatros_d3: {
    name: 'Albatros D.III', S: 20.9, b: 9.05, c: 1.5, m: 908, I: [1112, 1302, 2169],
    cd0: .06, ki: .8782, cma: -.3, cmq: -11, cmde: -.85, cnb: .045, clda: .115, clp: -.44,
    D: 2.588, rotor: 9, spins: false, hpPerRpm: .1274, idle: .25,
    gUlt: 5.8, gNeg: -2.5, vne: 255, rounds: 1000, qMax: .95, pMax: 1.4,
  },
  be2c: {
    name: 'B.E.2c', S: 36.8, b: 11.23, c: 1.7, m: 970, I: [1900, 1800, 3300], big: 1.3,
    cd0: .04, ki: .8, cma: -.5, cmq: -12, cmde: -.9, cnb: .05, clda: .09, clp: -.45,
    D: 2.42, rotor: 9, spins: false, hpPerRpm: .076, idle: .25,
    gUlt: 5, gNeg: -2, vne: 215, rounds: 0, qMax: .5, pMax: .7, gunner: { x: -.6, z: -1.1, arc: .3, spread: .055 },
  },
  dfw: {
    name: 'DFW C.V', S: 41.52, b: 13.27, c: 1.75, m: 1430, I: [3200, 3000, 5600], big: 1.4,
    cd0: .042, ki: .85, cma: -.45, cmq: -12, cmde: -.9, cnb: .05, clda: .1, clp: -.45,
    D: 2.7, rotor: 11, spins: false, hpPerRpm: .148, idle: .25,
    gUlt: 5, gNeg: -2, vne: 240, rounds: 0, qMax: .6, pMax: .85, gunner: { x: -2.2, z: -.9, arc: -.1, spread: .056 },
  },
  // The British machines of April 1917 that Jasta 11 met. Speed, climb, weight and power are published figures (docs/fm-types.md); handling is estimated.
  fe2b: {
    name: 'F.E.2b', S: 45.89, b: 14.56, c: 1.68, m: 1378, I: [4300, 2600, 6200], big: 1.4, pusher: true,
    cd0: .0413, ki: .8284, cma: -.4, cmq: -12, cmde: -.9, cnb: .05, clda: .1, clp: -.45,
    D: 2.75, rotor: 11, spins: false, hpPerRpm: .1366, idle: .25,
    gUlt: 5.5, gNeg: -2, vne: 225, rounds: 0, qMax: .75, pMax: .95, gunner: { x: 1.6, z: -1.1, front: true, arc: 1, spread: .044 },
  },
  bristol: {
    name: 'Bristol F.2A', S: 36.2, b: 11.96, c: 1.68, m: 1240, I: [2300, 2000, 3900], big: 1.25,
    cd0: .0403, ki: .4745, cma: -.32, cmq: -11, cmde: -.85, cnb: .045, clda: .11, clp: -.45,
    D: 2.95, rotor: 12, spins: false, hpPerRpm: .1691, idle: .25,
    gUlt: 5.8, gNeg: -2.5, vne: 270, rounds: 500, gun: { n: 1, y: 0, z: -.6, x: 1.6, rate: .11, up: -5 }, qMax: .85, pMax: 1.1, gunner: { x: -1.9, z: -.95, arc: -.05, spread: .046 },
  },
  strutter: {
    name: 'Sopwith 1½ Strutter', S: 32.14, b: 10.21, c: 1.68, m: 975, I: [1300, 1300, 2300], big: 1.15,
    cd0: .038, ki: .4786, cma: -.25, cmq: -10, cmde: -.8, cnb: .035, clda: .11, clp: -.44,
    D: 2.7, rotor: 17.6, spins: true, hpPerRpm: .1156, idle: .18,
    gUlt: 5.2, gNeg: -2.3, vne: 240, rounds: 400, gun: { n: 1, y: 0, z: -.63, x: 1.6, rate: .11, up: -5 }, qMax: .8, pMax: 1.05, gunner: { x: -1.9, z: -.95, arc: -.05, spread: .05 },
  },
  re8: {
    name: 'R.E.8', S: 35.07, b: 12.98, c: 1.68, m: 1215, I: [2700, 2100, 4400], big: 1.3,
    cd0: .0328, ki: 1.1081, cma: -.5, cmq: -12, cmde: -.9, cnb: .05, clda: .09, clp: -.45,
    D: 2.8, rotor: 10, spins: false, hpPerRpm: .1264, idle: .25,
    gUlt: 4.8, gNeg: -2, vne: 215, rounds: 0, qMax: .5, pMax: .7, gunner: { x: -2, z: -.95, arc: -.05, spread: .054 },
  },
  spad: {
    name: 'SPAD VII', S: 17.85, b: 7.82, c: 1.33, m: 705, I: [640, 640, 1120],
    cd0: .0486, ki: .886, cma: -.22, cmq: -10, cmde: -.8, cnb: .035, clda: .12, clp: -.44,
    D: 2.45, rotor: 9, spins: false, hpPerRpm: .1054, idle: .22,
    gUlt: 7, gNeg: -3, vne: 320, rounds: 500, gun: { n: 1, y: 0, z: -.63, x: 1.6, rate: .11, up: -5 }, qMax: 1, pMax: 1.6,
  },
  triplane: {
    name: 'Sopwith Triplane', S: 21.5, b: 8.08, c: .99, m: 699, I: [640, 600, 1100],
    cd0: .0359, ki: .7, cma: -.14, cmq: -9, cmde: -.7, cnb: .025, clda: .13, clp: -.44,
    D: 2.59, rotor: 17.6, spins: true, hpPerRpm: .1053, idle: .18,
    gUlt: 5.8, gNeg: -2.5, vne: 270, rounds: 500, gun: { n: 1, y: 0, z: -.6, x: 1.5, rate: .11, up: -5 }, qMax: 1.15, pMax: 1.8,
  },
  // For the famous fights
  dr1: {
    name: 'Fokker Dr.I', gentle: .4, S: 18.7, b: 7.19, c: 1, m: 586, I: [430, 460, 780],
    cd0: .0357, ki: .812, cma: -.09, cmq: -8.5, cmde: -.75, cnb: .012, clda: .125, clp: -.42,
    D: 2.6, rotor: 14.5, spins: true, hpPerRpm: .0917, idle: .18,
    gUlt: 6.6, gNeg: -3, vne: 275, rounds: 1000, qMax: 1.3, pMax: 1.75,
  },
  se5a: {
    name: 'S.E.5a', S: 22.7, b: 8.1, c: 1.52, m: 880, I: [820, 1080, 1720],
    cd0: .0306, ki: 1.25, cma: -.3, cmq: -11, cmde: -.85, cnb: .05, clda: .115, clp: -.44,
    D: 2.55, rotor: 9, spins: false, hpPerRpm: .131, idle: .22,
    gUlt: 7.2, gNeg: -3.2, vne: 350, rounds: 400, qMax: .92, pMax: 1.35, gun: { n: 1, y: .17, z: -.6, x: 1.6, rate: .11, up: -5 },
    top: { x: 1.2, z: -1.3, rate: .11, up: -.66, rounds: 97, drums: 3 },   // the Lewis on the top wing, set to cross the sight line at 120 m
  },
  // Mercedes engine, summer 1918. Weight, speed, climb: docs/fm-types.md. Handling and breaking loads are estimates; the wing took 10.5 g in the 1918 load test (Weyl)
  d7: {
    name: 'Fokker D.VII', S: 20.2, b: 8.9, c: 1.4, m: 880, I: [900, 1150, 1850],
    cd0: .0515, ki: .87, cma: -.24, cmq: -11, cmde: -.85, cnb: .04, clda: .12, clp: -.44,
    D: 2.6, rotor: 9, spins: false, hpPerRpm: .128, idle: .25,
    gUlt: 8, gNeg: -3, vne: 320, rounds: 1000, qMax: 1.02, pMax: 1.5, gentle: .8,
  },
  dh2: {
    name: 'D.H.2', S: 23.1, b: 8.61, c: 1.45, m: 654, I: [640, 620, 1080], pusher: true,
    cd0: .0498, ki: 1.177, cma: -.15, cmq: -9, cmde: -.75, cnb: .02, clda: .11, clp: -.44,
    D: 2.5, rotor: 14.5, spins: true, hpPerRpm: .0835, idle: .18,
    gUlt: 5.8, gNeg: -2.5, vne: 235, rounds: 47, drums: 5, gun: { n: 1, y: 0, z: -.45, x: 2.1, rate: .11, up: -5 }, qMax: 1.05, pMax: 1.5,
  },
  albatros_d2: {
    name: 'Albatros D.II', S: 24.5, b: 8.5, c: 1.6, m: 888, I: [1050, 1300, 2100],
    cd0: .046, ki: .6, cma: -.3, cmq: -11, cmde: -.85, cnb: .045, clda: .115, clp: -.44,
    D: 2.7, rotor: 9, spins: false, hpPerRpm: .115, idle: .25,
    gUlt: 6.2, gNeg: -2.6, vne: 260, rounds: 1000, qMax: .95, pMax: 1.4,
  },
  // Escadrille Lafayette and the machines it met. Weight, speed and climb: docs/fm-types.md. Handling, breaking loads and ammunition are estimates
  nieuport11: {
    name: 'Nieuport 11', S: 13.3, b: 7.52, c: 1.2, m: 480, I: [430, 370, 680],
    cd0: .0465, ki: .8328, cma: -.16, cmq: -9, cmde: -.7, cnb: .02, clda: .125, clp: -.44,
    D: 2.45, rotor: 12, spins: true, hpPerRpm: .0667, idle: .18,
    gUlt: 5.8, gNeg: -2.5, vne: 235, rounds: 47, drums: 4, gun: { n: 1, y: 0, z: -1.15, x: 1, rate: .11, up: -4 }, qMax: 1.15, pMax: 1.75,
  },
  fokker_e3: {
    name: 'Fokker E.III', S: 15.4, b: 9.52, c: 1.8, m: 610, I: [640, 560, 1080],
    cd0: .091, ki: .6922, cma: -.12, cmq: -8, cmde: -.7, cnb: .012, clda: .09, clp: -.46,
    D: 2.5, rotor: 14.5, spins: true, hpPerRpm: .0835, idle: .18,
    gUlt: 5, gNeg: -2, vne: 220, rounds: 500, gun: { n: 1, y: 0, z: -.56, x: 1.7, rate: .12, up: -5 }, qMax: .95, pMax: 1.05,
  },
  lvg: {
    name: 'LVG C.II', S: 37.6, b: 12.85, c: 1.6, m: 1405, I: [3000, 2900, 5400], big: 1.4,
    cd0: .0596, ki: .3547, cma: -.45, cmq: -12, cmde: -.9, cnb: .05, clda: .1, clp: -.45,
    D: 2.7, rotor: 9, spins: false, hpPerRpm: .115, idle: .25,
    gUlt: 4.8, gNeg: -2, vne: 210, rounds: 0, qMax: .55, pMax: .75, gunner: { x: -2.1, z: -.95, arc: -.1, spread: .06 },
  },
  morane: {
    name: 'Morane-Saulnier P', S: 18, b: 11.16, c: 1.7, m: 730, I: [950, 800, 1600], big: 1.1,
    cd0: .0596, ki: .4391, cma: -.2, cmq: -10, cmde: -.75, cnb: .025, clda: .09, clp: -.46,
    D: 2.55, rotor: 14.5, spins: true, hpPerRpm: .0917, idle: .18,
    gUlt: 5, gNeg: -2, vne: 225, rounds: 400, gun: { n: 1, y: 0, z: -.58, x: 1.6, rate: .11, up: -5 }, qMax: .85, pMax: 1, gunner: { x: -1.5, z: -.85, arc: -.05, spread: .055 },
  },
};
// The French Nieuport 17: the same airframe with one synchronised Vickers in front of the pilot instead of the Lewis on the wing
TYPES.nieuport_fr = { ...TYPES.nieuport, name: 'Nieuport 17 (French)', rounds: 500, drums: 0, gun: { n: 1, y: 0, z: -.6, x: 1.4, rate: .11, up: -5 } };

const SESQUI = new Set(['nieuport', 'nieuport11', 'nieuport_fr', 'albatros', 'albatros_d3']);      // a narrow lower wing on one spar, which twisted off in a dive
export const clamp = (v, a = -1, b = 1) => v < a ? a : v > b ? b : v;
export const density = h => 1.225 * Math.pow(Math.max(.1, 1 - 2.25577e-5 * h), 4.2559);

// quaternion [w,x,y,z], body to world
export function toWorld(q, v) {
  const [w, x, y, z] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
}
export const toBody = (q, v) => toWorld([q[0], -q[1], -q[2], -q[3]], v);
export function euler(phi, th, psi) {
  const a = Math.cos(phi / 2), b = Math.sin(phi / 2), c = Math.cos(th / 2), d = Math.sin(th / 2), e = Math.cos(psi / 2), f = Math.sin(psi / 2);
  return [a * c * e + b * d * f, b * c * e - a * d * f, a * d * e + b * c * f, a * c * f - b * d * e];
}
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Aircraft {
  constructor(type, pos, heading = 0, kmh = 150) {
    this.type = type; this.t = TYPES[type]; this.m = this.t.m;
    this.pos = [...pos]; this.q = euler(0, .03, heading);
    this.v = toWorld(this.q, [kmh / 3.6, 0, 0]); this.w = [0, 0, 0];
    this.rpm = 1180; this.throttle = 1; this.stick = { pitch: 0, roll: 0, yaw: 0 };
    this.surf = { e: 0, a: 0, r: 0 }; this.lean = 0; this.petrol = 1; this.dry = false; this.trim = 0; this.assist = true; this.trigger = false;
    this.rounds = this.t.rounds; this.drums = this.t.drums || 0; this.reload = 0; this.top = this.t.top ? { rounds: this.t.top.rounds, drums: this.t.top.drums, reload: 0, cool: 0 } : null; this.side = ''; this.pilot = ''; this.jam = 0; this.cool = 0; this.heat = 0;
    this.hp = { engine: 1, fuel: 1, pilot: 1, spar: 1, controls: 1 };
    this.fire = 0; this.broken = 0; this.dead = false; this.crashed = false; this.cause = ''; this.black = 0;
    this.nz = 1; this.alpha = 0; this.beta = 0; this.buffet = 0; this.spin = 0; this.gone = 0; this.drag = 0; this.age = 0; this.stress = 0; this.speed = kmh / 3.6; this.kills = 0; this.hitsMade = 0;
    this.attitude(); this.settle();
  }
  // Hands and feet where they hold it level
  settle() { this.trim = -rig(this.t).e; this.bank = null; }
  get alt() { return -this.pos[2]; }
  get spent() { return this.rounds <= 0 && this.drums <= 0 && !(this.top && (this.top.rounds > 0 || this.top.drums > 0)); }
  get out() { return this.dead || this.crashed || this.broken !== 0; }
  attitude() {
    const [w, x, y, z] = this.q;
    this.phi = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
    this.th = Math.asin(clamp(2 * (w * y - z * x)));
    this.psi = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
  }
  // Assisted flying: the stick asks for rates and the pilot's feet handle the rudder. Raw: stick moves the surfaces.
  controls(dt) {
    const t = this.t, s = this.stick, f = this.surf;
    if (this.dead) { f.e = .15; f.a = .12; f.r = .1; return; }
    if (!this.assist) {
      const g = rig(t); f.e = clamp(g.e - s.pitch); f.a = clamp(g.a + s.roll); f.r = -s.yaw;
    } else {
      const kick = s.pitch > .9 && Math.abs(s.yaw) > .8, soft = kick ? 1 : clamp((.255 - this.alpha) / .05, -.8, 1), bank = Math.min(Math.abs(this.phi), 1.15);
      let q = s.pitch * t.qMax * (s.pitch > 0 ? soft : .7);
      if (Math.abs(this.phi) < 1.5) q += G / Math.max(this.speed, 25) * Math.tan(bank) * Math.sin(bank) * Math.cos(this.th) * Math.max(0, soft) * (1 - Math.abs(s.pitch));
      const gGuard = this.gLimit ? clamp((this.gLimit * (.45 + .55 * this.hp.spar) - this.nz) / 1.2, 0, 1) : 1;
      // out of a spin with the stick let go: bring the nose back to the horizon and the wings level, then hand over
      let level = 0; if (this.falling && !this.spin) { if (s.pitch || s.roll || this.th > -.04 && Math.abs(this.phi) < .1) this.falling = false; else { level = clamp(-this.phi * 1.5, -1, 1); q = Math.abs(this.phi) < 1 ? clamp(-this.th * 1.6, .1, Math.min(t.qMax, 2.4 * G / this.speed)) * Math.max(0, soft) : 0; } }
      if (q > 0) q *= gGuard;
      const e = q - this.w[1];
      this.trim = clamp(this.trim + e * 2.5 * dt, -.9, .9);
      f.e = clamp(-(1.6 * e + this.trim));
      // stick centred: hold the bank it was left at, or level if that is nearly level
      let hold = 0; if (Math.abs(s.roll) > .02 || this.falling) this.bank = null; else { if (this.bank === null && Math.abs(this.w[0]) < .25) this.bank = Math.abs(this.phi) < .06 ? 0 : this.phi; if (this.bank !== null) hold = clamp(Math.atan2(Math.sin(this.bank - this.phi), Math.cos(this.bank - this.phi)) * 1.6, -.35, .35); }
      f.a = clamp(1.1 * (s.roll * t.pMax + hold + level - this.w[0]) + s.roll * .25 + hold);
      f.r = clamp(-5 * this.beta - s.yaw * .9 + .5 * this.drag);         // the feet also lead: rudder with the stick, against the wings' own swing
      if (kick) { f.r = -Math.sign(s.yaw); f.a = 0; if (this.alpha > .7) f.e = -.4; }                                       // full back and full pedal: a spin on purpose
      else if (this.spin) { f.r = this.spin; f.e = .35; f.a = 0; this.settle(); this.falling = true; } // otherwise the feet stop a spin: opposite pedal, stick forward
    }
    const c = this.hp.controls; f.e *= .4 + .6 * c; f.a *= .25 + .75 * c; f.r *= .4 + .6 * c;
  }
  step(dt) {
    if (this.crashed) return;
    this.controls(dt);
    const t = this.t, rho = density(this.alt), gust = this.rolling ? null : bumps(this.pos, this.age += dt, this.alt, air.rough), vb = toBody(this.q, gust ? this.v.map((k, i) => k - gust[i]) : this.v), V = Math.max(1, Math.hypot(...vb));
    this.speed = V;
    const al = Math.atan2(vb[2], vb[0]), be = Math.asin(clamp(vb[1] / V)), qS = .5 * rho * V * V * t.S;
    this.alpha = al; this.beta = be;
    const { e, a, r } = this.surf, de = e * .44, da = a * .35, dr = r * .44, bi = t.b / (2 * V), ci = t.c / (2 * V), [p, q, y] = this.w;
    const W = wings(t, vb[0], vb[2], p, y, V, this.broken ? .42 : 1, this.broken ? .12 : 0), CY = -.45 * be;
    this.gone = W.gone; this.drag = W.yaw * (1 - W.gone) / (.045 * .44); this.buffet = buffet(al, V, t.gentle); this.spin = this.broken ? 0 : spinning(this);
    // propeller and engine
    const n = Math.max(this.rpm / 60, .5), J = clamp(vb[0] / (n * t.D), 0, 2.5), rD = rho * n * n * t.D ** 4;
    const T = look(CT, J) * rD, sig = rho / 1.225, power = this.power = t.hpPerRpm * this.rpm * (1.24 * sig - .24) * this.hp.engine * (t.idle + (1 - t.idle) * this.throttle) * (this.dead ? .3 : 1) * (this.dry ? 0 : 1);
    const om = n * 2 * Math.PI, Qe = power * 745.7 / om, Qp = look(CP, J) * rD * t.D / (2 * Math.PI);
    this.rpm = Math.max(0, this.rpm + (Qe - Qp) / t.rotor * dt * 9.549);
    this.m = Math.max(this.t.m * .85, this.m - power * 7.06e-5 * dt);   // fuel, 0.56 lb/hp/h
    // forces
    const tail = 3 * ci * q + .25 * de, F = [T + (W.x + tail * Math.sin(al)) * qS, CY * qS, (W.z - tail * Math.cos(al)) * qS];
    this.nz += (-F[2] / (this.m * G) - this.nz) * Math.min(1, dt * 12);
    const H = t.spins ? t.rotor * om : t.rotor * om * .9;    // spinning mass, clockwise from the cockpit
    // Deep in the stall the tail sits in the wake of the wings; under power the slipstream feeds it
    const blow = wash(t, T, .5 * rho * V * V), deep = clamp((Math.abs(al) - .3) / .45, 0, 1), hid = 1 - DEEP.hid * deep;
    const M = [
      qS * t.b * (-.05 * be + W.roll + t.clda * da * (1 - .75 * W.tips)) - Qe + this.broken * qS * t.b * .035,
      qS * t.c * (t.cma * al + t.cmq * ci * q + t.cmde * de * blow * hid - DEEP.drop * (deep + clamp(Math.abs(al) - .9, 0, 1)) * Math.sign(al)) - y * H,   // nose drops turning right
      qS * t.b * (t.cnb * be * hid - DEEP.yaw * bi * y + W.yaw - .012 * da * (1 + 3 * W.tips) - .045 * dr * blow * hid) + q * H,
    ];
    const I = t.I;
    this.w[0] += (M[0] - (I[2] - I[1]) * q * y) / I[0] * dt;
    this.w[1] += (M[1] - (I[0] - I[2]) * p * y) / I[1] * dt;
    this.w[2] += (M[2] - (I[1] - I[0]) * p * q) / I[2] * dt;
    for (let i = 0; i < 3; i++) this.w[i] = clamp(this.w[i], -6, 6);
    const acc = toWorld(this.q, F);
    for (let i = 0; i < 3; i++) { this.v[i] += (acc[i] / this.m + (i === 2 ? G : 0)) * dt; this.pos[i] += (this.v[i] + (air.wind[i] || 0)) * dt; }
    const [qw, qx, qy, qz] = this.q, [wx, wy, wz] = this.w, h = dt / 2;
    const Q = [qw - h * (qx * wx + qy * wy + qz * wz), qx + h * (qw * wx + qy * wz - qz * wy), qy + h * (qw * wy - qx * wz + qz * wx), qz + h * (qw * wz + qx * wy - qy * wx)];
    const len = Math.hypot(...Q); this.q = Q.map(k => k / len);
    this.attitude(); this.strain(dt); this.body(dt);
  }
  // The airframe. Stress of 1 is failure; the player hears it coming from about 0.75.
  strain(dt) {
    const t = this.t, lim = t.gUlt * (.45 + .55 * this.hp.spar), over = this.nz >= 0 ? this.nz / lim : this.nz / t.gNeg;
    const roll = 1 + .12 * Math.abs(this.w[0]) / t.pMax, fast = this.speed * 3.6 / t.vne;
    this.stress = Math.max(over * roll, fast * fast * .98 * (1 + .1 * Math.max(0, this.nz - 1)));
    if (!this.broken && this.stress > 1) this.snap(Math.sign(this.lean) || (this.w[0] > 0 ? 1 : -1), fast <= over ? 'The wings folded under the load' : SESQUI.has(this.type) ? 'The lower wing tore off in the dive' : 'The wings came off in the dive', fast > over && SESQUI.has(this.type) ? 'lower' : 'fold');      // the side that was shot about goes first
  }
  // how: fold (a whole side goes up and back), lower (the lower wing alone), cut (broken off part of the way out)
  snap(side, why, how = 'fold') { this.broken = side; this.how = how; this.cause ||= why; }
  body(dt) {
    if (this.nz > 4) this.black = Math.min(1, this.black + (this.nz - 4) * .16 * dt); else this.black = Math.max(0, this.black - .35 * dt);
    if (this.fire) { this.fire += dt; this.hp.engine = Math.max(0, this.hp.engine - .06 * dt); if (this.fire > 6) this.hp.spar = Math.max(0, this.hp.spar - .07 * dt); if (this.fire > 14) this.kill('Burned in the air'); }
    // a holed tank runs dry: from about four minutes with five holes in it (estimate)
    if (this.hp.fuel < .7 && !this.dry && (this.petrol -= (1 - this.hp.fuel) * .01 * dt) <= 0) this.dry = true;
    this.cool -= dt; if (this.reload > 0 && (this.reload -= dt) <= 0) { this.reload = 0; this.drums--; this.rounds = this.t.rounds; } if (this.top) { const g = this.top; g.cool -= dt; if (g.reload > 0 && (g.reload -= dt) <= 0) { g.reload = 0; g.drums--; g.rounds = this.t.top.rounds; } } this.heat = Math.max(0, this.heat - .12 * dt);
  }
  kill(why) { if (!this.dead) { this.dead = true; this.cause ||= why; } }
  ground(h) {
    if (this.alt > h + 1.4) return false;
    // near the ground, slow, level and gently sinking: a landing of sorts
    if (!this.out && !this.fire && this.v[2] < 5 && Math.abs(this.phi) < .45 && this.th > -.2 && this.speed < 44) { this.landed = true; this.cause ||= this.hp.engine < .5 || this.dry ? 'Engine gone, landed in a field' : 'Landed in a field'; }
    this.crashed = true; this.cause ||= this.dry ? 'Out of petrol, hit the ground' : this.hp.engine < .3 ? 'Engine out, hit the ground' : 'Flew into the ground'; this.v = [0, 0, 0]; this.pos[2] = -(h + 1); return true;
  }
  // Wheels, for an aircraft with a gear: { rest: how far the nose points up when parked, sit: height of its middle above the grass when level, tail: the same when parked }.
  // On the ground the wheels hold it upright and straight and the stick only lifts or lowers the tail; the air does the rest. Returns what just happened, if anything.
  // Rolling drag and how fast it can be steered are estimates
  wheels(g, dt, rough = 0) {
    const G0 = this.gear, [n, e] = this.pos, c = Math.cos(this.psi), s = Math.sin(this.psi), a = g(n + 2 * c, e + 2 * s), b = g(n - 2 * c, e - 2 * s), h = (a + b + g(n, e)) / 3, slope = Math.atan((a - b) / 4), floor = h + G0.sit + (G0.tail - G0.sit) * clamp((this.th - slope) / G0.rest, 0, 1);
    if (!this.rolling) {
      if (this.alt > floor) return ''; const sink = this.v[2] + slope * this.speed;
      if (this.out || sink > 4.5 || Math.abs(this.phi) > .38 || this.th < -.16 || this.speed > 47) { this.ground(this.alt - 1); return this.landed ? 'landed' : 'crash'; }
      this.pos[2] = -floor; if (sink > 1.8 && this.speed > 18) { this.v[2] = -sink * .3; this.trim = 0; return 'bounce'; } this.rolling = true; this.v[2] = 0;
    } else if (this.alt > floor + .15 && this.v[2] < -.15) { this.rolling = false; this.flown = true; return 'up'; }
    const lift = 1 + (this.nz - 1) / Math.min(1, dt * 12), on = this.alt <= floor + .06, load = clamp(1 - lift, 0, 1); if (this.alt < floor) { this.pos[2] = -floor; this.v[2] = Math.min(this.v[2], 0); }
    let f = this.v[0] * c + this.v[1] * s, side = -this.v[0] * s + this.v[1] * c; const down = clamp((this.th - slope) / G0.rest, 0, 1);
    if (rough > .3 && f > 7) { this.landed = true; this.crashed = true; this.cause ||= 'Nosed over in the shell holes'; this.v = [0, 0, 0]; return 'landed'; }
    if (on) { side *= Math.exp(-7 * dt); const drag = 9.8 * load * (.05 + .15 * down + (this.throttle < .06 && f < 6 ? .12 : 0)) * dt; f = f > drag ? f - drag : f < -drag ? f + drag : 0; }
    const steer = clamp(this.stick.yaw + this.stick.roll) * (f < 14 ? .55 * Math.min(1, Math.abs(f) / 4) : .55 * Math.max(.3, 1 - (f - 14) / 14)), k = clamp((f - 8) / 8, 0, 1);
    const th = slope + clamp(G0.rest * (1 - k) + (.03 + this.stick.pitch * .17) * k, -.03, G0.rest + .02), to = this.th + (th - this.th) * Math.min(1, 2.6 * dt), psi = this.psi + steer * dt, c2 = Math.cos(psi), s2 = Math.sin(psi);
    this.v[0] = f * c2 - side * s2; this.v[1] = f * s2 + side * c2; this.q = euler(this.phi * Math.exp(-5 * dt), to, psi); this.w = [0, 0, 0]; this.trim = 0; this.nz = 1; this.attitude(); this.run = f; this.speed = Math.hypot(f, side); return '';
  }
  local(p) { return toBody(this.q, [p[0] - this.pos[0], p[1] - this.pos[1], p[2] - this.pos[2]]); }
}

export const TWIN = { n: 2, y: .18, z: -.55, x: 1.6, rate: .06, up: -5 };
// Slope, up from the nose, of the line from an eye this high to where the bullets are at 120 m. The sight is built on it.
export function sightline(type, eye, R = 120) { const g = TYPES[type].gun || TWIN, t = (1 - Math.exp(-.55 * R / 745)) / .55 * 1.045; return (-g.z - g.up * t - G * t * t / 2 - eye) / R; }

// Two synchronised guns, about 500 rounds a minute each, unless the type says otherwise.
export class Guns {
  constructor(rand = Math.random) { this.list = []; this.rand = rand; }
  fire(ac) {
    if (!ac.trigger || ac.dead || ac.jam || ac.cool > 0 || ac.reload || ac.landed) return false;
    if (ac.rounds <= 0) { if (ac.drums > 0) ac.reload = 5; return false; }
    const g = ac.t.gun || TWIN;
    ac.cool = g.rate; ac.rounds--; ac.heat += g.rate / 3;
    if (this.rand() < .0012 + Math.max(0, ac.heat - .7) * .02) { ac.jam = 1; return false; }
    const s = ac.rounds % 2 ? g.y : -g.y, j = () => (this.rand() - .5) * .007;
    const m = toWorld(ac.q, [g.x, s, g.z]), d = toWorld(ac.q, [745, j() * 745 - s * 3, j() * 745 + g.up]);
    this.shoot(m.map((k, i) => k + ac.pos[i]), d.map((k, i) => k + ac.v[i]), ac, ac.rounds % 3 === 0); return true;
  }
  // A second gun on the top wing with its own drums. It works when the other is jammed or empty; its own jams are not modelled
  fireTop(ac) {
    const s = ac.top, g = ac.t.top; if (!s || !ac.trigger || ac.dead || ac.landed || s.cool > 0 || s.reload) return false;
    if (s.rounds <= 0) { if (s.drums > 0) s.reload = 5; return false; }
    s.cool = g.rate; s.rounds--; const j = () => (this.rand() - .5) * .007 * 745, m = toWorld(ac.q, [g.x, 0, g.z]), d = toWorld(ac.q, [745, j(), j() + g.up]);
    this.shoot(m.map((k, i) => k + ac.pos[i]), d.map((k, i) => k + ac.v[i]), ac, s.rounds % 3 === 0); return true;
  }
  shoot(p, v, by, tracer) { this.list.push({ p, v, life: 1.1, by, tracer }); }
  step(dt, planes, hit, balloons = []) {
    for (const b of this.list) {
      const a = b.p; b.v[2] += G * dt; b.v = b.v.map(k => k * (1 - .55 * dt)); b.p = a.map((k, i) => k + (b.v[i] + (air.wind[i] || 0)) * dt); b.life -= dt;
      for (const ac of planes) {
        if (ac === b.by || ac.crashed || (ac.side && ac.side === b.by.side) || dist(a, ac.pos) > 34) continue;
        const u = ac.local(a), w = ac.local(b.p), B = ac.t.big || 1;
        const inside = []; let wing = 0;                       // linen does not stop a bullet: it may reach anything on its path
        for (let k = 0; k <= 18; k++) {
          const f = k / 12, x = u[0] + (w[0] - u[0]) * f, y = u[1] + (w[1] - u[1]) * f, z = u[2] + (w[2] - u[2]) * f;
          if (x > -4.2 * B && x < 1.7 * B && Math.abs(y) < .5 && z > -.75 && z < .5) inside.push(x / B);
          else if (k <= 12 && x > -.7 && x < 1.2 && Math.abs(y) < 4.3 * B && z > -1.7 && z < .5) wing ||= y || .01;
        }
        if (inside.length || (wing && this.rand() < .6)) {
          b.life = 0; b.by.hitsMade++; const deep = inside.filter(k => k > -1.3), x = deep.length && this.rand() < .65 ? deep[this.rand() * deep.length | 0] : inside[this.rand() * inside.length | 0]; if (!inside.length) ac.lean += Math.sign(wing); const zone = this.damage(ac, inside.length > 0, ac.t.pusher ? -.3 - x : x, b.by); hit?.(ac, b.p, inside.length > 0, [u, w], zone);
        }
        if (b.life <= 0) break;
      }
      for (const q of balloons) if (b.life > 0 && q.side !== b.by.side && q.hit(b.p, this.rand)) { b.life = 0; b.by.hitsMade++; if (q.burning && !q.by) q.by = b.by; hit?.(q, b.p, true); }
    }
    this.list = this.list.filter(b => b.life > 0);
  }
  damage(ac, body, x, by) {
    const h = ac.hp, r = this.rand(), was = ac.out;
    if (!body) h.spar = Math.max(0, h.spar - .045);
    else if (x > .7) h.engine = Math.max(0, h.engine - .09 - r * .1);
    else if (x > -.1) { h.fuel = Math.max(0, h.fuel - .08); if (!ac.fire && r < .06 + (1 - h.fuel) * .08) { ac.fire = .01; ac.cause ||= 'Fuel tank set alight'; } }
    else if (x > -1.1) { if (r < .5) { h.pilot -= .34; if (h.pilot <= 0) ac.kill('Pilot shot'); } }
    else h.controls = Math.max(0, h.controls - .05);
    ac.lastHit = by; if (!was && ac.out) { by.kills++; ac.downedBy = by; } return !body ? 'wing' : x > .7 ? 'engine' : x > -.1 ? 'tank' : x > -1.1 ? 'crew' : 'tail';
  }
}

// The opponent. It flies through the same controls and physics as you: no cheats.
export class Pilot {
  constructor(ac, skill = .6, rand = Math.random) { this.ac = ac; this.skill = skill; this.rand = rand; this.mode = 'attack'; this.clock = 0; this.jink = 1; this.aim = [0, 0]; ac.gLimit = ac.t.gUlt * (.5 + .26 * skill); }
  // Fly to a point in the air. Used for routes, formation and going home.
  go(p, dt, floor = 0, keep = 0) {
    const a = this.ac, s = a.stick; a.trigger = false; if (a.dead) return; const d = [p[0] - a.pos[0], p[1] - a.pos[1], p[2] - a.pos[2]], far = Math.hypot(d[0], d[1]);
    let turn = Math.atan2(d[1], d[0]) - a.psi; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const bank = clamp(turn * 1.3, -.8, .8), climb = clamp(-d[2] / Math.max(120, far), -.25, a.speed < 32 ? .02 : .16);
    const g = a.alt - floor, th = g < 90 ? .12 : climb - (a.speed < 29 ? .12 : 0);
    a.throttle = keep ? clamp(.72 + (far * Math.cos(turn) - 4) * .02 + (keep - a.speed) * .05, .1, 1) : .95; if (a.speed * 3.6 > a.t.vne * .78) a.throttle = Math.min(a.throttle, .15);                  // a long glide on full power takes the wings off an Albatros
    const k = Math.min(1, dt * 5); s.roll += (clamp((bank - a.phi) * 1.6) - s.roll) * k; s.pitch += (clamp((th - a.th) * 2.4, -.5, .5) - s.pitch) * k; s.yaw = 0;
  }
  think(foe, dt, floor = 0) {
    const a = this.ac, s = a.stick; a.throttle = 1; a.trigger = false; this.clock -= dt;
    if (a.dead) return;
    const R = dist(a.pos, foe.pos), rel = a.local(foe.pos), onMe = foe.local(a.pos);
    const chased = !foe.out && onMe[0] > 0 && Math.hypot(onMe[1], onMe[2]) < onMe[0] * .35 && rel[0] < 0 && R < 350;
    if (this.clock <= 0) {
      this.clock = .5 + this.rand() * (1.6 - this.skill); this.jink = this.rand() < .34 - .28 * this.skill ? -this.jink : this.jink;
      const e = (1 - this.skill) * .085; this.aim = [(this.rand() - .5) * e, (this.rand() - .5) * e];
      this.mode = foe.out ? 'home' : chased ? 'defend' : a.speed < 29 ? 'extend' : R < 45 && rel[0] > 0 ? 'break' : 'attack';
    }
    if (foe !== this.on || R > 330) { this.close = false; this.on = foe; } else if (R < 155 && rel[0] > 0) this.close = true;       // below it and near enough: now pull up and shoot
    this.turn = foe.v.map((k, i) => clamp((k - (this.was?.[i] ?? k)) / dt, -40, 40)); this.was = [...foe.v];
    let roll, pull;
    const g = a.alt - floor, sink = a.v[2], over = Math.abs(a.phi) > 1.7, pullout = sink * sink / (2 * 14) + 90 + Math.max(0, sink) * Math.max(0, Math.abs(a.phi) - .5) / a.t.pMax;   // and the height lost rolling the right way up first
    if (g < pullout || g < 110 || over && g < 330) {     // low down, never pull through on your back          // stay out of the ground, and in one piece
      roll = -a.phi * 1.6; pull = Math.abs(a.phi) < 1.1 ? clamp(.35 + sink * .02 + (150 - g) * .003, -.1, 1) : 0;
      if (g < 110 && sink > 5) pull = Math.max(pull, .8);
      if (a.speed < 30 && sink < 3) pull = Math.min(pull, .05);
    } else if ((a.speed - 29 * Math.sin(Math.min(a.th, 0))) * 3.6 > a.t.vne * (a.t.pMax < 1.2 ? .7 : .85)) {                               // too fast for the wings: ease out, throttle back
      roll = -a.phi * 1.6; pull = Math.abs(a.phi) < 1.1 ? .75 : 0; a.throttle = 0;
    } else if (this.mode === 'home' || this.mode === 'extend') {
      roll = -a.phi * 1.2; pull = clamp((this.mode === 'home' ? .06 : -.12) - a.th, -.4, .4);
    } else if (this.mode === 'defend') {
      const want = this.jink * 1.25; roll = (want - a.phi) * 1.5; pull = .55 + .4 * this.skill;
    } else if (this.mode === 'break') { roll = this.jink * .8; pull = .2; }
    else {
      const muzzle = a.t.gun ? .005 - .6 / Math.max(R, 40) : .007, tof = R / 720, lead = foe.pos.map((k, i) => k + (foe.v[i] - a.v[i]) * tof - (i === 2 ? 4.9 * tof * tof : 0) + this.skill * .5 * this.turn[i] * tof * tof);
      // from far off, cut the corner; close in, point the guns
      const t2 = clamp((R - 200) / 60, 0, 6), goal = R > 260 ? foe.pos.map((k, i) => k + foe.v[i] * t2 * .7) : lead, under = foe.t?.gunner && !this.close && R < 380 && g > 250 ? R * .38 : 0, d = a.local(under ? [goal[0], goal[1], goal[2] + under] : goal), m = Math.hypot(...d);   // two-seaters: come up from below, out of the observer's sight
      const yb = d[1] / m + this.aim[0], zb = -d[2] / m + this.aim[1] + muzzle, off = Math.acos(clamp(d[0] / m));
      if (off > .14) {
        const err = Math.atan2(yb, zb); roll = clamp(err * 1.7);
        pull = Math.abs(err) < 1.2 ? clamp(off * 1.7 * Math.cos(err), 0, .5 + .5 * this.skill) : 0;
      } else { const f = .65 + Math.min(this.skill, .75) * .7, turn = clamp(foe.nz - 1, 0, 2.5) * .16 * this.skill; roll = clamp(yb * 9 * f - (a.phi - foe.phi * this.skill) * .5, -.8, .8); pull = clamp(zb * 9 * f + turn, -.5, .9); s.yaw = clamp(yb * 6 * f); }
      if (a.speed < 32 && pull > .35) pull = .35;
      const range = 140 + 160 * this.skill, g2 = a.local(lead);
      a.trigger = R < range && g2[0] > 0 && Math.hypot(g2[1], g2[2] - .5) < 2.6 + (1 - this.skill) * 2 + R * .006;
      if (off > .14) s.yaw = 0;
      if (R < 60 + 90 * this.skill && a.speed > foe.speed + (foe.t?.gunner ? R * .06 : 2)) a.throttle = .25;
    }
    // a good pilot spends speed only when it buys a shot
    if (this.mode !== 'break' && R > 90) pull = Math.min(pull, 1 - this.skill * clamp((44 - a.speed) / 14, 0, .65));
    // spare the wings when it is the load that strains them; when it is the speed, pulling out is the cure
    const load = a.nz / (a.t.gUlt * (.45 + .55 * a.hp.spar)); if (load > .72) pull = Math.min(pull, clamp((.95 - load) * 2, 0, 1));
    if (a.speed * 3.6 > a.t.vne * .72) a.throttle = Math.min(a.throttle, .4);
    if (a.jam && this.rand() < dt * .12) a.jam = 0;
    const k = Math.min(1, dt * (5 + 6 * this.skill)); s.roll += (clamp(roll) - s.roll) * k; s.pitch += (clamp(pull) - s.pitch) * k;
  }
}
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
