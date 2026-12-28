// What stands in the sheds: benches with vices and tools, shelves, an engine on its stand, a fuselage stripped to the wood, a bare wing, wheels and propellers.
// From the air none of it can be seen, so it is only built when somebody walks in. The kinds of thing are typical of any aeroplane shed of the time; where they stand is invented.
import * as THREE from 'three';
import { hash } from './country.js';
import { Shop } from './maker.js';

const { sin, cos, abs, PI, min, max, sqrt } = Math,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
const WOOD = '#a5875c',
  DARK = '#5a4330',
  STEEL = '#8d9294',
  BLACK = '#2a2826',
  BRASS = '#b98d44',
  SPRUCE = '#cfae78',
  RUBBER = '#4a4744';
// Half the width, the mouth, the back wall and the height of the side walls of each kind of shed (sheds.js)
const SHED = {
  ironShed: [10.2, 12.5, -12.5, 4.4],
  bessonneau: [10, 12, -12, 4],
  woodShed: [9.6, 10.5, -10.5, 4.3],
  tent: [7.3, 8, -8, 3.3],
};
const gloom =
  (z0, z1) =>
  ([, y, z]) => {
    const k = max(0, min(1, (z0 - z) / (z0 - z1)));
    return 1.05 - 0.35 * k + max(0, 0.16 - k * 0.4) * (1 - min(1, y / 5));
  };
const turned = (s, x, y, z, ry, f, rx = 0, rz = 0) => {
  const was = s.m.clone(),
    dim = s.dim,
    m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));
  s.m.multiply(m);
  if (dim)
    s.dim = p =>
      dim(
        V(...p)
          .applyMatrix4(m)
          .toArray(),
      );
  f();
  s.m.copy(was);
  s.dim = dim;
};
const ring = (s, k, x, y, z, r, t, col, n = 18, squash = 1) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI;
    s.tube(k, [x + cos(a) * r, y + sin(a) * r * squash, z], [x + cos(b) * r, y + sin(b) * r * squash, z], t, col, { n: 7, caps: false });
  }
};
const spanner = (s, x, y, z, L, lying = false) => {
  const c = [STEEL, 0.9];
  if (lying) {
    s.box('metal', L, 0.008, 0.016, x, y, z, c);
    for (const o of [-1, 1]) s.tube('metal', [x + (o * L) / 2, y, z], [x + (o * L) / 2, y + 0.01, z], 0.02, c, { n: 8 });
  } else {
    s.box('metal', 0.018, L, 0.008, x, y, z, c);
    for (const o of [0, 1]) s.tube('metal', [x, y + o * L, z - 0.005], [x, y + o * L, z + 0.008], 0.022, c, { n: 8 });
  }
};
const hammer = (s, x, y, z) => {
  s.tube('plank', [x, y, z], [x, y + 0.29, z], 0.013, [WOOD, 1.1], { r2: 0.011, n: 8 });
  s.tube('metal', [x - 0.05, y + 0.29, z], [x + 0.055, y + 0.29, z], 0.017, [STEEL, 0.75], { n: 8 });
};
const can = (s, x, y, z, r, h, col, k = 1) => {
  s.tube('metal', [x, y, z], [x, y + h, z], r, [col, k], { n: 14 });
  s.tube('metal', [x, y + h, z], [x, y + h + 0.012, z], r * 0.8, [col, k * 0.8], { n: 14 });
};
const oilCan = (s, x, y, z) => {
  s.tube('metal', [x, y, z], [x, y + 0.09, z], 0.055, [BRASS, 0.9], { r2: 0.05, n: 14 });
  s.tube('metal', [x, y + 0.09, z], [x, y + 0.13, z], 0.05, [BRASS, 0.9], { r2: 0.012, n: 14 });
  s.tube('metal', [x, y + 0.12, z], [x + 0.13, y + 0.25, z], 0.008, [BRASS, 0.9], { r2: 0.004, n: 8 });
};

// ---------- one thing each, with its back to -z ----------
export function bench(s, L = 3.2, seed = 1) {
  s.box('plank', L, 0.07, 0.72, 0, 0.8, 0, [WOOD, 0.95], { turn: true });
  s.box('plank', L - 0.1, 0.03, 0.55, 0, 0.24, 0, [WOOD, 0.75], { turn: true });
  s.box('plank', L, 0.22, 0.03, 0, 0.87, -0.34, [WOOD, 0.85], { turn: true });
  for (const x of [-L / 2 + 0.1, 0, L / 2 - 0.1]) for (const z of [-0.29, 0.29]) s.box('plank', 0.09, 0.8, 0.09, x, 0, z, [WOOD, 0.8]);
  // the vice, at one end
  const x = L / 2 - 0.45;
  s.box('metal', 0.16, 0.05, 0.2, x, 0.87, 0.16, [BLACK, 2]);
  s.box('metal', 0.12, 0.11, 0.12, x, 0.92, 0.12, ['#46504a', 1.4]);
  s.box('metal', 0.17, 0.035, 0.035, x, 1.03, 0.2, [STEEL, 0.9]);
  s.box('metal', 0.12, 0.11, 0.06, x, 0.92, 0.29, ['#46504a', 1.4]);
  s.box('metal', 0.17, 0.035, 0.035, x, 1.03, 0.27, [STEEL, 0.9]);
  s.tube('metal', [x, 0.965, 0.18], [x, 0.965, 0.46], 0.014, [STEEL, 0.9], { n: 10 });
  s.tube('metal', [x - 0.12, 0.965, 0.44], [x + 0.12, 0.965, 0.44], 0.007, [STEEL, 1], { n: 8 });
  // what lies about
  for (let i = 0; i < 7; i++) {
    const q = -L / 2 + 0.3 + i * ((L - 1.2) / 6),
      z = (hash(i, seed) - 0.5) * 0.34,
      a = (hash(i, seed + 3) - 0.5) * 2.4,
      k = Math.floor(hash(i, seed + 5) * 6);
    turned(s, q, 0.87, z, a, () => {
      if (k === 0 || k === 5) spanner(s, 0, 0.002, 0, 0.18 + hash(i, 7) * 0.1, true);
      else if (k === 1) turned(s, 0, 0.018, 0, 0, () => hammer(s, 0, 0, 0), PI / 2);
      else if (k === 2) can(s, 0, 0, 0, 0.055, 0.14, ['#6b7a5a', '#8a4a34', '#b7a77a'][i % 3]);
      else if (k === 3) oilCan(s, 0, 0, 0);
      else {
        s.box('plank', 0.3, 0.02, 0.09, 0, 0, 0, [SPRUCE, 1], { turn: true });
        s.box('plank', 0.24, 0.02, 0.07, 0.03, 0.02, 0.02, [SPRUCE, 1.05], { turn: true, ry: 0.4 });
      }
    });
  }
  // under it: a box, tins
  s.box('plank', 0.5, 0.28, 0.4, -L / 4, 0.27, 0, [WOOD, 0.7]);
  for (let i = 0; i < 4; i++)
    can(s, L / 8 + i * 0.17, 0.27, (hash(i, seed + 9) - 0.5) * 0.2, 0.07, 0.2, ['#6b7a5a', '#8d8f8a', '#8a4a34', '#5a5f58'][i]);
}
export function tools(s, L = 2) {
  s.box('plank', L, 0.95, 0.03, 0, 1.3, 0, [WOOD, 0.75], { turn: true });
  for (let i = 0; i < 9; i++) spanner(s, -L / 2 + 0.12 + i * 0.1, 1.95 - i * 0.012 - (0.14 + i * 0.017), 0.028, 0.14 + i * 0.017);
  for (let i = 0; i < 3; i++) hammer(s, L * 0.12 + i * 0.16, 1.72, 0.035);
  // a saw, a brace, coils of wire
  s.quad(
    'metal',
    [-L / 2 + 0.12, 1.42, 0.03],
    [-L / 2 + 0.68, 1.47, 0.03],
    [-L / 2 + 0.68, 1.51, 0.03],
    [-L / 2 + 0.12, 1.57, 0.03],
    [STEEL, 1.1],
  );
  ring(s, 'plank', -L / 2 + 0.08, 1.49, 0.035, 0.05, 0.014, [DARK, 1.6], 10);
  for (let i = 0; i < 3; i++)
    for (const q of [0, 0.012]) ring(s, 'metal', L * 0.1 + i * 0.24, 1.5, 0.03 + q, 0.085 + q, 0.005, [i === 1 ? BRASS : STEEL, 0.9], 20);
  for (let i = 0; i < 6; i++) {
    const x = L / 2 - 0.36 + i * 0.05;
    s.tube('metal', [x, 1.78, 0.03], [x, 1.92, 0.03], 0.004, [STEEL, 1], { n: 6 });
    s.tube('plank', [x, 1.92, 0.03], [x, 2.02, 0.03], 0.012, ['#8a3a24', 1], { n: 8 });
  }
}
export function shelves(s, L = 2.4, seed = 2) {
  for (const x of [-L / 2, 0, L / 2]) s.box('plank', 0.05, 2, 0.4, x, 0, 0, [WOOD, 0.8]);
  for (let r = 0; r < 4; r++) {
    const y = 0.12 + r * 0.55;
    s.box('plank', L, 0.035, 0.42, 0, y, 0, [WOOD, 0.9], { turn: true });
    for (let i = 0; i < 9; i++) {
      const x = -L / 2 + 0.18 + (i * (L - 0.36)) / 8,
        k = hash(i + r * 13, seed),
        z = (hash(i, r + seed) - 0.5) * 0.1;
      if (abs(x) < 0.09 || k < 0.12) continue;
      if (k < 0.5)
        can(
          s,
          x,
          y + 0.035,
          z,
          0.06 + k * 0.06,
          0.13 + hash(i, r) * 0.18,
          ['#6b7a5a', '#8a4a34', '#b7a77a', '#8d8f8a', '#4d5a66'][(i + r) % 5],
        );
      else if (k < 0.8)
        s.box('plank', 0.22, 0.12 + hash(i, r + 4) * 0.16, 0.3, x, y + 0.035, z, [[WOOD, '#8f7a58', '#b39a6e'][i % 3], 0.9]);
      else
        for (let q = 0; q < 3; q++)
          turned(
            s,
            x,
            y + 0.05 + q * 0.025,
            z,
            0,
            () => ring(s, 'metal', 0, 0, 0, 0.1, 0.012, [q % 2 ? '#a08a5a' : STEEL, 0.8], 16),
            PI / 2,
          );
    }
  }
}
// A rotary with nine cylinders, on a stand of timber, its shaft towards +z
export function rotary(s) {
  const y = 1.12;
  for (const o of [-1, 1]) {
    s.beam('plank', [o * 0.42, 0, 0.34], [o * 0.2, y - 0.1, -0.2], 0.09, [WOOD, 0.9]);
    s.beam('plank', [o * 0.42, 0, -0.62], [o * 0.2, y - 0.1, -0.24], 0.09, [WOOD, 0.9]);
    s.beam('plank', [o * 0.42, 0.06, 0.34], [o * 0.42, 0.06, -0.62], 0.09, [WOOD, 0.8]);
  }
  s.beam('plank', [-0.42, 0.16, -0.14], [0.42, 0.16, -0.14], 0.08, [WOOD, 0.8]);
  s.box('metal', 0.5, 0.42, 0.04, 0, y - 0.21, -0.24, [BLACK, 1.8]);
  s.tube('metal', [0, y, -0.24], [0, y, 0.24], 0.055, [STEEL, 0.9], { n: 14 });
  s.tube('metal', [0, y, -0.1], [0, y, 0.12], 0.19, ['#9da09c', 1], { n: 27 });
  s.tube('metal', [0, y, 0.12], [0, y, 0.17], 0.15, ['#9da09c', 0.9], { r2: 0.1, n: 24 });
  s.tube('metal', [0, y, 0.17], [0, y, 0.21], 0.09, [STEEL, 0.8], { n: 18 });
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9 + 0.12,
      d = r => [cos(a) * r, y + sin(a) * r, 0.01],
      side = [-sin(a), cos(a)],
      p = (r, b, c) => [cos(a) * r + side[0] * b, y + sin(a) * r + side[1] * b, 0.01 + c];
    s.tube('metal', d(0.18), d(0.45), 0.052, ['#7d8080', 0.9], { n: 14 });
    for (let q = 0; q < 13; q++)
      s.tube('metal', d(0.215 + q * 0.0165), d(0.2195 + q * 0.0165), 0.069 - abs(q - 8) * 0.0008, ['#8b8f8e', q % 2 ? 0.95 : 0.8], {
        n: 16,
      });
    s.tube('metal', d(0.445), d(0.475), 0.046, ['#6a6c6a', 0.9], { n: 12 });
    // the valve, its rocker and the rod that works it; the pipe of copper that brings the mixture
    s.tube('metal', p(0.475, 0, 0), p(0.51, 0, 0), 0.016, [STEEL, 0.9], { n: 8 });
    s.beam('metal', p(0.51, -0.01, -0.02), p(0.505, 0.0, 0.085), 0.013, [STEEL, 0.9]);
    s.tube('metal', p(0.19, 0, 0.12), p(0.505, 0, 0.085), 0.006, [STEEL, 1.1], { n: 6 });
    s.tube('metal', p(0.17, 0.06, -0.08), p(0.44, 0.055, -0.055), 0.014, ['#b5714a', 1], { n: 8 });
    s.tube('metal', p(0.44, 0.055, -0.055), p(0.46, 0.02, -0.02), 0.014, ['#b5714a', 1], { n: 8 });
  }
}
// A six in line, water-cooled, on two beams, its shaft along x
export function inline6(s) {
  for (const o of [-1, 1]) {
    s.beam('plank', [-0.95, 0.72, o * 0.24], [0.95, 0.72, o * 0.24], 0.1, [WOOD, 0.9], 0.12);
    for (const x of [-0.8, 0.8]) s.beam('plank', [x, 0, o * 0.36], [x, 0.68, o * 0.24], 0.09, [WOOD, 0.85]);
  }
  for (const x of [-0.8, 0.8]) s.beam('plank', [x, 0.2, -0.34], [x, 0.2, 0.34], 0.07, [WOOD, 0.8]);
  s.box('metal', 1.42, 0.2, 0.34, 0, 0.6, 0, ['#9a9d99', 0.8]);
  s.box('metal', 1.46, 0.17, 0.42, 0, 0.8, 0, ['#a4a7a2', 0.95]);
  for (let i = 0; i < 6; i++) {
    const x = -0.56 + i * 0.224;
    s.tube('metal', [x, 0.97, 0], [x, 1.02, 0], 0.075, [STEEL, 0.8], { n: 18 });
    s.tube('metal', [x, 1.02, 0], [x, 1.25, 0], 0.092, ['#3a3f42', 1.7], { n: 20 });
    s.tube('metal', [x, 1.25, 0], [x, 1.29, 0], 0.092, ['#3a3f42', 1.7], { r2: 0.07, n: 20 });
    for (const o of [-1, 1]) {
      s.tube('metal', [x + o * 0.035, 1.29, 0.02 * o], [x + o * 0.035, 1.36, 0.02 * o], 0.012, [STEEL, 0.9], { n: 8 });
      s.beam('metal', [x + o * 0.035, 1.37, 0.03 * o], [x + o * 0.035, 1.385, -0.03 * o], 0.014, [STEEL, 0.8]);
    }
    s.tube('metal', [x, 1.18, 0.08], [x, 1.2, 0.19], 0.026, ['#7c6a58', 1], { n: 10 });
    s.tube('metal', [x, 1.16, -0.08], [x, 1.12, -0.18], 0.024, ['#a3683f', 1], { n: 10 });
    s.tube('metal', [x - 0.03, 1.12, 0.09], [x - 0.03, 1.12, 0.12], 0.012, ['#d9d4c4', 1.2], { n: 8 });
  }
  s.tube('metal', [-0.62, 1.39, 0], [0.6, 1.39, 0], 0.03, ['#9a9d99', 1], { n: 14 });
  s.tube('metal', [0.64, 0.92, 0], [0.64, 1.4, 0], 0.03, ['#9a9d99', 0.9], { n: 12 });
  s.tube('metal', [-0.66, 1.2, 0.21], [0.62, 1.2, 0.21], 0.038, ['#7c6a58', 1], { n: 12 });
  s.tube('metal', [-0.5, 1.1, -0.2], [0.5, 1.1, -0.2], 0.026, ['#a3683f', 1], { n: 10 });
  s.tube('metal', [0, 1.1, -0.2], [0, 0.84, -0.26], 0.03, ['#a3683f', 1], { n: 10 });
  s.box('metal', 0.14, 0.17, 0.12, 0, 0.7, -0.28, [BRASS, 0.85]);
  s.tube('metal', [-0.73, 0.86, 0], [-0.95, 0.86, 0], 0.045, [STEEL, 0.9], { n: 14 });
  s.tube('metal', [-0.9, 0.86, 0], [-0.93, 0.86, 0], 0.1, [STEEL, 0.9], { n: 18 });
}
const trestle = (s, x, z, w, h) => {
  s.beam('plank', [x, h, z - w / 2], [x, h, z + w / 2], 0.09, [WOOD, 0.9]);
  for (const o of [-1, 1])
    for (const q of [-1, 1]) s.beam('plank', [x + q * 0.26, 0, z + o * (w / 2 - 0.02)], [x, h, z + o * (w / 2 - 0.14)], 0.06, [WOOD, 0.85]);
  for (const o of [-1, 1])
    s.beam('plank', [x - 0.17, h * 0.35, z + o * (w / 2 - 0.05)], [x + 0.17, h * 0.35, z + o * (w / 2 - 0.05)], 0.045, [WOOD, 0.8]);
};
// A fuselage stripped to its longerons, along x on two trestles
export function skeleton(s) {
  const n = 9,
    L = 4.7,
    at = i => {
      const k = i / (n - 1);
      return [-L / 2 + L * k, 0.36 * (1 - k * 0.86) + 0.02, 0.34 * (1 - k * 0.55), 0.92 + 0.12 * k];
    };
  trestle(s, -1.4, 0, 1, 0.9);
  trestle(s, 1.2, 0, 0.9, 0.96);
  for (let i = 0; i < n; i++) {
    const [x, w, h, y] = at(i),
      c = [
        [x, y, -w],
        [x, y, w],
        [x, y + h * 2, w],
        [x, y + h * 2, -w],
      ];
    for (let q = 0; q < 4; q++) s.beam('plank', c[q], c[(q + 1) % 4], 0.026, [SPRUCE, 1]);
    if (i === n - 1) continue;
    const [X, W, H, Y] = at(i + 1),
      d = [
        [X, Y, -W],
        [X, Y, W],
        [X, Y + H * 2, W],
        [X, Y + H * 2, -W],
      ];
    for (let q = 0; q < 4; q++) {
      s.beam('plank', c[q], d[q], 0.032, [SPRUCE, 1.05]);
      const e = (q + 1) % 4;
      for (const [a, b] of [
        [c[q], d[e]],
        [c[e], d[q]],
      ])
        s.tube('metal', a, b, 0.0024, ['#c9ccc8', 1.2], { n: 4, caps: false });
      s.box('metal', 0.05, 0.05, 0.05, c[q][0], c[q][1] - 0.025, c[q][2], [STEEL, 0.8]);
    }
  }
  // the seat, still in it
  s.box('plank', 0.34, 0.03, 0.36, -0.75, 1.12, 0, ['#8a6a44', 0.9]);
  s.sheet('plank', 8, 4, (u, v) => [-0.6 + 0.02 * v, 1.15 + v * 0.32, (u - 0.5) * 0.4], ['#8a6a44', 1], {
    size: [0.4, 0.3],
    back: 0.8,
    flip: true,
  });
}
// A wing without its linen, leaning with its trailing edge down; along x
export function ribs(s, L = 4.2) {
  const C = 1.25,
    top = c => 0.09 * sin(min(1, c * 1.12 + 0.02) * PI) ** 0.75 * (1 - c * 0.55),
    low = c => 0.018 * sin(c * PI),
    p = (x, c, y) => [x, C * (1 - c) + 0.02, y];
  for (let i = 0; i <= 12; i++) {
    const x = -L / 2 + (L * i) / 12;
    let a = 0;
    for (let q = 1; q <= 9; q++) {
      const c = q / 9;
      s.beam('plank', p(x, a, top(a)), p(x, c, top(c)), 0.014, [SPRUCE, 1.1], 0.018);
      s.beam('plank', p(x, a, low(a) - 0.012), p(x, c, low(c) - 0.012), 0.014, [SPRUCE, 1], 0.018);
      if (q % 2 && q < 9) s.beam('plank', p(x, c, low(c) - 0.01), p(x, c, top(c)), 0.012, [SPRUCE, 0.95]);
      a = c;
    }
  }
  for (const [c, t] of [
    [0.02, 0.028],
    [0.14, 0.045],
    [0.62, 0.04],
  ])
    s.beam('plank', p(-L / 2 - 0.05, c, (top(c) + low(c)) / 2), p(L / 2 + 0.05, c, (top(c) + low(c)) / 2), t * 0.6, [SPRUCE, 1.05], t);
  s.tube('metal', p(-L / 2, 1, 0), p(L / 2, 1, 0), 0.004, ['#c9ccc8', 1], { n: 5 });
  for (let i = 0; i < 4; i++)
    for (const [a, b] of [
      [0.14, 0.62],
      [0.62, 0.14],
    ])
      s.tube('metal', p(-L / 2 + (L * i) / 4, a, 0.03), p(-L / 2 + (L * (i + 1)) / 4, b, 0.03), 0.0022, ['#c9ccc8', 1.1], {
        n: 4,
        caps: false,
      });
}
export function wheels(s, n = 4) {
  for (let i = 0; i < n; i++) {
    const y = 0.05 + i * 0.105;
    turned(
      s,
      (hash(i, 3) - 0.5) * 0.06,
      y,
      (hash(i, 4) - 0.5) * 0.06,
      0,
      () => {
        ring(s, 'metal', 0, 0, 0, 0.32, 0.045, [RUBBER, 0.9], 26);
        for (const f of [1, -1])
          s.sheet(
            'cloth',
            24,
            2,
            (u, v) => [cos(u * 2 * PI) * 0.29 * v, sin(u * 2 * PI) * 0.29 * v, f * (0.05 - 0.03 * v)],
            ['#c4b890', 0.95],
            { size: [1.8, 0.3], flip: f < 0 },
          );
        s.tube('metal', [0, 0, -0.09], [0, 0, 0.09], 0.035, [BLACK, 1.6], { n: 12 });
      },
      PI / 2,
    );
  }
}
export function propeller(s, L = 2.5) {
  // leaning on the wall, one blade up
  for (const o of [-1, 1])
    for (const face of [1, -1])
      s.sheet(
        'plank',
        22,
        6,
        (u, v) => {
          const w = (0.07 + 0.08 * sin(min(1, u * 1.35) * PI * 0.62)) * (u > 0.88 ? sqrt(max(0, 1 - ((u - 0.88) / 0.122) ** 2)) : 1),
            a = 0.85 - 0.62 * u,
            c = (v - 0.45) * w * 2;
          return [c * cos(a) * o, L / 2 + (o * u * L) / 2, c * sin(a) + face * 0.04 * (1 - u * 0.75) * sin(v * PI) ** 0.7];
        },
        (u, v) => [u > 0.82 ? '#b08a48' : ['#8a5c34', '#a5733f'][Math.floor(v * 5.99) % 2], 1.05],
        { size: [L / 2, 0.2], turn: true, flip: face < 0 },
      );
  s.tube('plank', [0, L / 2, -0.055], [0, L / 2, 0.055], 0.1, ['#8a5c34', 1.05], { n: 18 });
  for (let i = 0; i < 8; i++)
    s.tube(
      'metal',
      [cos((i * PI) / 4) * 0.062, L / 2 + sin((i * PI) / 4) * 0.062, 0.05],
      [cos((i * PI) / 4) * 0.062, L / 2 + sin((i * PI) / 4) * 0.062, 0.06],
      0.012,
      [BLACK, 1.3],
      { n: 6 },
    );
}
const lamp = (s, y0, y) => {
  s.tube('metal', [0, y + 0.18, 0], [0, y0, 0], 0.008, [BLACK, 1.4], { n: 5 });
  s.tube('metal', [0, y, 0], [0, y + 0.16, 0], 0.22, ['#3c5644', 1.2], { r2: 0.05, n: 20, caps: false });
  s.tube('metal', [0, y + 0.012, 0], [0, y + 0.15, 0], 0.205, ['#e9e2cc', 1.4], { r2: 0.045, n: 20, caps: false });
  s.tube('metal', [0, y + 0.02, 0], [0, y + 0.1, 0], 0.03, ['#fff2c8', 3], { n: 10 });
};

export class Fittings {
  constructor(field, { env, ground, theirs }) {
    const s = new Shop(),
      [N, E] = field.at;
    this.group = new THREE.Group();
    this.sheds = [];
    const panes = [];
    let k = 0;
    for (const [f, n, e, turn] of field.P.big([])) {
      const kind = Object.keys(SHED).find(q => String(f).includes(q));
      if (!kind) continue;
      const [W, z0, z1, H] = SHED[kind],
        small = kind === 'tent',
        put = (x, z, ry, what, rx = 0) => turned(s, x, 0, z, ry, what, rx);
      s.at(E + e, ground(N + n, E + e), -(N + n), turn);
      s.dim = gloom(z0, z1);
      this.sheds.push([E + e, -(N + n), turn, W, z0, z1]);
      const i = k++,
        back = z1 + 0.62;
      // daylight in the windows, as it is seen from inside
      const lights =
        kind === 'ironShed'
          ? [0, 1, 2, 3, 4].map(q => [z0 - 3.2 - q * 4.7, 2.1, 1.9, 1.1])
          : kind === 'woodShed'
            ? [1, 3, 5].map(q => [z0 - q * 3 - 1.5, 2, 1.7, 1])
            : [];
      for (const o of [-1, 1])
        for (const [z, y, w, h] of lights) {
          const g = new THREE.PlaneGeometry(w - 0.06, h - 0.06).rotateY((-o * PI) / 2).translate(o * (W - 0.066), y + h / 2, z);
          panes.push(g.toNonIndexed().applyMatrix4(s.m));
        }
      // along the back wall
      put(-W * 0.45, back, 0, () => bench(s, small ? 2.6 : 3.4, i + 1));
      put(-W * 0.45, z1 + 0.27, 0, () => tools(s, 2));
      put(W * 0.42, back - 0.12, 0, () => shelves(s, small ? 2 : 3, i + 4));
      put(W * 0.05, back + 0.1, 0.1, () => propeller(s), -0.09);
      put(W * 0.05 + 0.5, back + 0.05, -0.06, () => propeller(s, 2.4), -0.08);
      // and down the sides, clear of the wings of whatever stands in the middle
      if (small) {
        if (i % 2) put(-W + 1.1, -1.5, PI / 2, () => bench(s, 2.6, i + 11));
        else put(-W + 1.3, -1.6, PI / 2 + 0.05, () => ribs(s, 3.4), -0.42);
        put(W - 1.35, -3.2, 0.4, () => wheels(s, 3));
        if (i % 3 === 1) put(W - 1.5, 0.8, -PI / 2 - 0.2, () => (theirs ? inline6(s) : rotary(s)));
      } else {
        put(-W + 0.65, z1 + 6.6, PI / 2, () => bench(s, 3.2, i + 11));
        put(-W + 0.25, z1 + 6.6, PI / 2, () => tools(s, 2));
        put(W - 0.95, z1 + 5.4, -PI / 2 - 0.25, () => (theirs ? inline6(s) : rotary(s)));
        put(W - 1.0, z1 + 2.9, 0.3, () => wheels(s, 5));
        put(-W + 0.85, z1 + 11.4, PI / 2, () => ribs(s, 4.2), -0.36);
        if (i % 2 === 0) put(W - 1.5, z1 + 10.6, PI / 2 + 0.06, () => skeleton(s));
      }
      for (const [x, z] of small
        ? [[0, z1 + 3]]
        : [
            [-W * 0.45, z1 + 2.4],
            [W * 0.45, z1 + 2.4],
          ])
        turned(s, x, 0, z, 0, () => lamp(s, H - 0.1, H - 1.35));
      s.dim = null;
    }
    for (const m of s.meshes(env)) this.group.add(m);
    this.pane = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    for (const g of panes) this.group.add(new THREE.Mesh(g, this.pane));
  }
  // How far into a shed you are, 0 outside to 1, for the eye that gets used to the dark
  deep(x, z) {
    for (const [e, s, t, W, z0, z1] of this.sheds) {
      const a = (x - e) * cos(t) - (z - s) * sin(t),
        b = (x - e) * sin(t) + (z - s) * cos(t);
      if (abs(a) < W && b < z0 + 1 && b > z1) return min(1, (z0 + 1 - b) / 8);
    }
    return 0;
  }
  // day: how bright the sky is
  light(day) {
    this.pane.color.setRGB(0.62, 0.7, 0.76).multiplyScalar(day);
  }
  close() {
    this.pane.dispose();
    this.group.removeFromParent();
    for (const m of this.group.children) m.geometry.dispose();
  }
}
