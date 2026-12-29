// An aircraft on floats and the water: how she lies, runs, comes unstuck and alights. Rules only, no graphics.
// Depths of the floats are those of the models. How much the water holds her back, how deep she lies and how she steers are ESTIMATES (docs/coast.md).
import { clamp, euler } from './sim.js';

// keel: how far the bottom of the floats lies below her middle, draught: how much of that is under water when she lies still, rest: how far her nose points up then, apart: from her middle line to each float
export const KEEL = {
  sopwith_baby: { keel: 1.82, draught: 0.36, rest: 0.12, apart: 0.8 },
  albatros_w4: { keel: 2.3, draught: 0.24, rest: 0.03, apart: 1.05 },
  brandenburg_w12: { keel: 1.98, draught: 0.24, rest: 0.03, apart: 1.1 },
  short_184: { keel: 2.75, draught: 0.42, rest: 0.11, apart: 1.15 },
};
// What the water holds back, as a share of the weight it carries. She pushes a hill of water before her until she climbs on it, at about 9 m/s, and then skims
export const hold = v => 0.02 * Math.min(v, 3) + 0.07 * Math.exp(-(((v - 9) / 3.2) ** 2)) + 0.02 * clamp((v - 9) / 8, 0, 1);
const skim = v => clamp((v - 7) / 9, 0, 1);
// Where her middle is above the water, with so much of her weight on the floats
export const lies = (type, v = 0, load = 1) => KEEL[type].keel - KEEL[type].draught * load * (1 - 0.75 * skim(v));

// Puts her on the water at rest, the engine ticking over
export function moor(a, level = 0) {
  a.q = euler(0, KEEL[a.type].rest, a.psi);
  a.v = [0, 0, 0];
  a.speed = a.run = 0;
  a.pos[2] = -level - lies(a.type);
  a.rolling = true;
  a.sea = 9;
  a.flown = false;
  a.attitude();
}
// One step on or just above the water, after the air has had its say. Returns what just happened, if anything, in the words of Aircraft.wheels
export function water(a, level, dt) {
  const K = KEEL[a.type];
  if (!a.rolling) {
    if (a.alt > level + lies(a.type, a.speed, 0.4)) return '';
    const sink = a.v[2];
    if (a.out || sink > 4.2 || Math.abs(a.phi) > 0.34 || a.th < -0.14 || a.speed > 47) {
      a.ground(a.alt - 1);
      return a.landed && !a.battered ? 'landed' : 'crash';
    }
    if (sink > 1.7 && a.speed > 20) {
      a.pos[2] = -level - lies(a.type, a.speed, 0.4);
      a.v[2] = -sink * 0.3;
      a.trim = 0;
      return 'bounce';
    }
    a.rolling = true;
    a.sea = 0;
    a.v[2] = 0;
    a.dip = a.alt - level;
  }
  const c = Math.cos(a.psi),
    s = Math.sin(a.psi),
    load = clamp(1 - (1 + (a.nz - 1) / Math.min(1, dt * 12)), 0, 1),
    slow = 1 - skim(a.speed);
  let f = a.v[0] * c + a.v[1] * s,
    side = -a.v[0] * s + a.v[1] * c;
  // she settles into the water, and rises out of it, over a second or so; lying still she rocks a little
  a.sea = (a.sea || 0) + dt;
  const want = lies(a.type, f, load);
  a.dip = (a.dip ?? want) + (want - (a.dip ?? want)) * Math.min(1, 2.5 * dt);
  const floor = level + a.dip + 0.05 * slow * Math.sin(a.sea * 1.5);
  if (load < 0.04 && a.v[2] < -0.12) {
    a.rolling = false;
    a.flown = true;
    a.dip = undefined;
    return a.sea > 2.5 ? 'up' : ''; // a skip off the surface is not a take-off
  }
  a.pos[2] = -floor;
  a.v[2] = Math.min(a.v[2], 0);
  side *= Math.exp(-3 * dt);
  const drag = 9.8 * load * hold(Math.abs(f)) * dt;
  f = f > drag ? f - drag : f < -drag ? f + drag : 0;
  const steer = clamp(a.stick.yaw + a.stick.roll) * (0.14 + 0.2 * Math.min(1, Math.abs(f) / 5)) * (1 - 0.6 * skim(f)),
    k = clamp((f - 8) / 8, 0, 1),
    // her nose comes up as she climbs the hill of water, and goes down when she skims
    hump = 0.05 * Math.exp(-(((f - 9) / 3) ** 2)),
    th = clamp(K.rest * (1 - k) + (0.035 + a.stick.pitch * 0.15) * k + hump + 0.01 * slow * Math.sin(a.sea * 1.1 + 1), -0.03, 0.2),
    to = a.th + (th - a.th) * Math.min(1, 2 * dt),
    psi = a.psi + steer * dt,
    c2 = Math.cos(psi),
    s2 = Math.sin(psi),
    phi = a.phi * Math.exp(-4 * dt) + 0.05 * dt * slow * Math.sin(a.sea * 0.9);
  a.v[0] = f * c2 - side * s2;
  a.v[1] = f * s2 + side * c2;
  a.q = euler(phi, to, psi);
  a.w = [0, 0, 0];
  a.trim = 0;
  a.nz = 1;
  a.attitude();
  a.run = f;
  a.speed = Math.hypot(f, side);
  return '';
}
