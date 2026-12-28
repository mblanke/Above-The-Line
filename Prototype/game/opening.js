// The opening film: one day over Arras in April 1917, from first light at La Brayelle to the evening at Filescamp.
// The places, the machines and their colours are real (jasta.js, country.js); the day itself, the men and what happens to them are made up. docs/film.md
import { Act, V, ease, going } from './cinema.js';
import { beside, path, straight } from './flight-paths.js';
import { FIELDS, front } from './country.js';

const { PI, sin, cos, min, max } = Math;
const lerp = (a, b, k) => a.clone().lerp(b, k);
const B = FIELDS.brayelle,
  F = FIELDS.filescamp;
// A point near an airfield: metres north and east of its middle, and above its grass
const near = (S, f, n, e, h = 0) => V(f[1] + e, S.ground(f[0] + n, f[1] + e) + h, -(f[0] + n));

// A run over the grass and into the air: seconds since the throttle went forward
export function run(t) {
  const pull = 3.3,
    v = min(33, max(0, t) * pull),
    d = v < 33 ? (v * v) / 2 / pull : (33 * 33) / 2 / pull + (t - 33 / pull) * 33,
    air = max(0, t - 25.5 / pull),
    climb = 5.2 * ease(air / 3);
  return { v, d, climb, up: air < 3 ? 5.2 * 3 * ((air / 3) ** 3 - (air / 3) ** 4 / 2) : 7.8 + (air - 3) * 5.2, tail: 1 - ease((v - 9) / 9) };
}
const rolling = (S, a, [n, e], psi, t, o = {}) => {
  const q = run(t);
  S.rest(a, [n + cos(psi) * q.d, e + sin(psi) * q.d], psi, { ...q, rpm: 1350, throttle: 1, roll: q.up ? sin(t * 2.1 + n) * 0.05 : sin(t * 9 + n) * 0.008, ...o });
};

// ---------- 1. La Brayelle, first light ----------
const OUT = 0.78, // how far out along the blade the mechanic takes hold of it
  SWING = 1; // the way it turns
const REDS = ['baron', 'wolff', 'allmenroder', 'lothar', 'schafer'];
const dawn = {
  at: [B[0] + 160, B[1] - 20],
  high: 4,
  music: 'film_dawn',
  card: ['Arras\nApril 1917', 'A morning like any other.'],
  weather: { hour: 'early', cover: 0.3, haze: 1.7 },
  wind: [0.6, 1.6],
  men: { kits: ['german_mechanic', 'german_officer'], faces: ['bern', 'emil', 'carl', 'hob'], lods: [0, 1] },
  build(S) {
    S.reds = REDS.map(k => S.plane('albatros_d3', k, 'C'));
    S.line = o => S.reds.forEach((a, i) => S.rest(a, [B[0] + 178, B[1] - 26 + i * 11.5], PI + (i % 2 ? 0.04 : -0.03), typeof o === 'function' ? o(i) : o));
    S.smith = S.man('german_mechanic', 'bern', [B[0] + 173.6, B[1] - 23.4], 0.5, { seed: 2, lod: 0 });
    S.crew = [
      S.man('german_mechanic', 'hob', [B[0] + 172.9, B[1] - 8.4], -0.4, { seed: 5 }),
      S.man('german_officer', 'carl', [B[0] + 170.5, B[1] + 3], 1.2, { seed: 7 }),
      S.man('german_officer', 'emil', [B[0] + 170.8, B[1] + 4.3], -1.6, { seed: 9 }),
    ];
  },
  shots: [
    {
      len: 7,
      step(S) {
        S.line();
        // clear of the windsock, which stands far behind him
        S.smith.n = B[0] + 172.2;
      },
      view: (S, s, k) => ({ from: near(S, B, 171.5, -42 + 5 * k, 0.55 + 0.5 * k), to: near(S, B, 176, -10, 1.7), fov: 30, blur: 0.25, sharp: 18, box: 21, middle: near(S, B, 176, -20, 1), lift: 1 }),
    },
    // a mechanic pulls the propeller through
    {
      len: 2.3,
      step(S, s) {
        S.line();
        const a = S.reds[0],
          k = ease((s - 1.5) / 0.42),
          up = 0.05 * sin(s * 2.2) + 0.06 * ease((s - 1.1) / 0.35) * (1 - ease((s - 1.45) / 0.1)),
          f = S.smith,
          hub = S.hub(a);
        Object.assign(f, { n: a.pos[0] - hub - 0.47, e: a.pos[1] - OUT, psi: 0, act: Act.between('up', 'down', k + up) });
        // the blade lies in his hands, and leaves them on the way down
        f.act(f, S.t);
        const high = (f.now(V(0, 0, 0).copy(f.plan.B.J[f.id('finger3-1.L')]), 'finger3-1.L').y + f.now(V(0, 0, 0).copy(f.plan.B.J[f.id('finger3-1.R')]), 'finger3-1.R').y) / 2 + S.ground(f.n, f.e),
          shaft = a.look3d.props[0].getWorldPosition(V()).y;
        a.look3d.props[0].rotation.z = PI / 2 + SWING * Math.asin(Math.max(-0.98, Math.min(0.98, (high - shaft) / OUT))) - 0.5 * ease((s - 1.8) / 0.3);
      },
      view: (S, s, k) => ({ from: near(S, B, 171.3, -30.2 + k * 0.5, 1.25), to: near(S, B, 175.2, -26.1, 1.7), fov: 27, blur: 0.4, sharp: 5.4, box: 6, lift: 1 }),
    },
    // and she catches
    {
      len: 3.2,
      begin(S) {
        S.smith.on = false;
        S.lit = 0;
      },
      step(S, s) {
        S.line(i => (i ? {} : { rpm: s < 0.25 ? 130 : 420 + 300 * ease((s - 0.25) / 1.2), throttle: 0.2 }));
        if (s > 0.2 && !S.lit) {
          S.lit = 1;
          S.puff(S.reds[0], 22);
        }
      },
      view: (S, s, k) => ({ from: near(S, B, 170.9, -28.6, 0.75 + 0.1 * k), to: near(S, B, 176, -25.3, 1.95), fov: 36, blur: 0.35, sharp: 6, box: 7, shake: 1.2, lift: 1 }),
    },
    // the pilot, waiting for the wheels to be let go
    {
      len: 3.8,
      step: S => S.line({ rpm: 700, throttle: 0.4 }),
      view: (S, s, k) => ({ from: S.eye(S.reds[0]).add(V(-1.7 + 0.15 * k, -0.22, 0.85 - 0.2 * k)), to: S.eye(S.reds[0], 0, 0, -0.02), fov: 24, blur: 0.8, box: 4, near: 0.04, shake: 0.8, lift: 1 }),
    },
    // away, over your head
    {
      len: 5.8,
      begin: S => (S.smith.on = false),
      step(S, s) {
        S.reds.forEach((a, i) => rolling(S, a, [B[0] + 62 + [0, 14, -14, 28, -27][i], B[1] + 118 + [0, 18, 21, 36, 40][i]], -PI / 2, s + 4.9 - i * 0.12));
      },
      view: (S, s) => ({ from: near(S, B, 60, -22, 0.6), to: lerp(near(S, B, 62, 60, 5.4), near(S, B, 61, 6, 10.5), ease((s - 2.2) / 2.4)), fov: 9 + 21 * ease((s - 0.2) / 2.8), blur: 0.1, sharp: 80, box: 26, shake: 1.2, lift: 0.8 }),
      out: 0.8,
    },
  ],
};

// ---------- 2. over the lines ----------
const N = 4000,
  E = front(N),
  HIGH = 3150;
// The way the two camera machines fly: north along the front
const work = straight([N - 500, E + 500, 1420], 0.12, 31),
  mate = beside(work, -46, 14, 1.4);
// The five, going west with the morning sun behind them
const hunt = straight([N + 100, E + 2600, HIGH], -PI / 2 - 0.1, 44),
  SLOTS = [
    [0, 0, 0],
    [-19, 3, 0.45],
    [18, 4, 0.5],
    [-38, 7, 0.95],
    [37, 9, 1.02],
  ],
  vic = (S, t, line = hunt) => S.reds.forEach((a, i) => S.fly(a, beside(line, ...SLOTS[i]), t));
// The dive: over the wing, down, and out at the height of the prey
const FALL = [N + 100, E + 900, HIGH],
  dive = path(1.25, FALL, [FALL[0] - 4, FALL[1] - 52, HIGH], [FALL[0] + 6, FALL[1] - 100, HIGH - 14], [FALL[0] + 30, FALL[1] - 140, HIGH - 64], [FALL[0] + 60, FALL[1] - 178, HIGH - 130], [FALL[0] + 92, FALL[1] - 214, HIGH - 200], [FALL[0] + 124, FALL[1] - 250, HIGH - 270]);
// Where the fight is: everything after the dive is flown round this point
const X = [N + 300, E + 300, 1500],
  off = (...p) => p.map((q, i) => q + X[i]);
const victim = path(1.5, off(-90, 0, 0), off(-44, 3, 0), off(0, 0, 1), off(44, -10, 3), off(84, -34, 6), off(112, -70, 4), off(124, -114, -4), off(120, -158, -16));
const turning = path(1.2, off(-70, -60, 40), off(-22, -38, 38), off(20, 0, 40), off(40, 50, 48), off(30, 100, 56), off(-8, 132, 58), off(-56, 134, 54), off(-90, 100, 50), off(-98, 52, 50), off(-80, 8, 48));

// Iron pickets and three strands of wire, close to the lens
function wire(s) {
  const rust = ['#5a3a28', 0.8],
    posts = [-4.4, -2.5, -0.4, 1.9, 3.8].map((x, i) => [x, [1.15, 0.95, 1.25, 1.02, 1.2][i], [0.1, -0.2, 0.15, -0.1, 0.2][i], [0.1, -0.14, 0.03, 0.2, -0.06][i]]);
  for (const [x, h, z, lean] of posts) s.beam('metal', [x, -0.2, z], [x + lean, h, z], 0.028, rust);
  for (const at of [0.35, 0.62, 0.92])
    for (let i = 0; i + 1 < posts.length; i++) {
      const [a, b] = [posts[i], posts[i + 1]],
        on = p => [p[0] + p[3] * at, p[1] * at, p[2]],
        [p, q] = [on(a), on(b)];
      let was = p;
      for (let k = 1; k <= 8; k++) {
        const u = k / 8,
          to = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - sin(u * PI) * 0.16 * (1 + at), p[2] + (q[2] - p[2]) * u + sin(u * 9 + i) * 0.05];
        s.tube('metal', was, to, 0.005, rust, { n: 4, caps: false });
        if (k < 8) s.beam('metal', [to[0] - 0.02, to[1] - 0.025, to[2]], [to[0] + 0.02, to[1] + 0.025, to[2]], 0.005, rust);
        was = to;
      }
    }
}
const lines = {
  at: [N, E],
  high: 90,
  music: 'film_lines',
  card: ['Over the front\nthe same morning', 'Somebody has to see where the shells fall.'],
  weather: { hour: 'early', cover: 0.42, haze: 1.1 },
  wind: [1, 5],
  war: 30,
  build(S) {
    S.reds = REDS.map(k => S.plane('albatros_d3', k, 'C'));
    S.two = [S.plane('be2c', '', 'A'), S.plane('be2c', '', 'A')];
    S.ours = ['', '', ''].map(k => S.plane('nieuport', k, 'A'));
    S.wire = S.thing([N + 13.2, E - 22.4], 0.35, wire);
    S.wire.visible = false;
  },
  shots: [
    // the ground itself
    {
      len: 7,
      step(S, s, dt) {
        S.next = (S.next || 0) - dt;
        if (dt && S.next < 0) {
          S.next = 0.32;
          const n = N + 80 + s * 20 + Math.random() * 480;
          S.shell(n, front(n) + (Math.random() - 0.5) * 420, Math.random() < 0.3);
        }
      },
      pre: 3,
      view: (S, s, k) => ({ from: V(E - 60 + 26 * k, S.ground(N - 120, E) + 46 + 14 * k, -(N - 120 + 95 * k)), to: V(E + 20, S.ground(N + 300, E) - 10, -(N + 300 + 100 * k)), fov: 44, shake: 1, box: 60 }),
      text: 'Without the camera machines the guns are blind.',
    },
    // two of them, and the shells looking for them
    {
      len: 5,
      step(S, s, dt) {
        S.fly(S.two[0], work, s, { rpm: 1600 });
        S.fly(S.two[1], mate, s, { rpm: 1600 });
        S.next = (S.next || 0) - dt;
        if (dt && S.next < 0) {
          S.next = 0.55 + Math.random() * 0.5;
          const a = S.two[Math.random() < 0.5 ? 0 : 1];
          S.flak([a.pos[0] + 60 + (Math.random() - 0.5) * 110, a.pos[1] + (Math.random() - 0.5) * 120, -a.pos[2] + (Math.random() - 0.6) * 60]);
        }
      },
      pre: 3,
      view: (S, s, k) => ({ from: S.by(S.two[0], 17 - 3 * k, 15, 2.5 - k), to: S.by(S.two[0], -3, -7, 0.6), fov: 38, shake: 1.6, free: true }),
    },
    // the observer
    {
      len: 4,
      step(S, s, dt) {
        S.fly(S.two[0], work, s + 6, { rpm: 1600 });
        S.fly(S.two[1], mate, s + 6, { rpm: 1600 });
        if (s >= 1.6 && s - dt < 1.6) S.flak([S.two[0].pos[0] + 34, S.two[0].pos[1] - 26, -S.two[0].pos[2] + 9]);
      },
      begin: S => (S.next = 0),
      view: (S, s, k) => ({ from: S.eye(S.two[0], 2.75, 2.1, 0.5), to: S.eye(S.two[0], 0.6, 0, -0.1), fov: 34, blur: 0.5, near: 0.05, box: 6, shake: s > 1.6 && s < 2.3 ? 9 : 1.2, free: true }),
    },
    // five, out of the sun
    {
      len: 6,
      step: (S, s) => vic(S, s),
      view: (S, s, k) => ({ from: S.by(S.reds[0], 22 - 5 * k, 8 - 5 * k, -3.6), to: S.by(S.reds[0], -8, 0, 2.6), fov: 42, box: 30, free: true, shake: 0.8 }),
      text: 'And somebody is waiting in the sun.',
    },
    // over his shoulder
    {
      len: 4,
      step(S, s) {
        vic(S, s + 8);
        const p = S.reds[0].pos;
        S.fly(S.two[0], straight([p[0] + 95, p[1] - 235, -p[2] - 92], 0.12, 31), 0, { rpm: 1600 });
        S.fly(S.two[1], straight([p[0] + 58, p[1] - 262, -p[2] - 84], 0.12, 31), 0, { rpm: 1600 });
      },
      view: (S, s, k) => ({ from: S.eye(S.reds[0], -1.25, 0.62, 0.42), to: S.eye(S.reds[0], 10, -0.9 - k * 0.5, -5), fov: 42, near: 0.05, blur: 0.2, sharp: 1.6, box: 9, free: true, shake: 0.8 }),
    },
    // over the wing and down
    {
      len: 4,
      step: (S, s) => S.reds.forEach((a, i) => (s > i * 0.7 ? S.fly(a, beside(dive, i * -9, i * 2), s + 0.6 - i * 0.7, { roll: -2.6 * ease((s - i * 0.7 - 0.1) / 1.1) * (1 - ease((s - i * 0.7 - 1.5) / 1.2)) }) : S.fly(a, beside(dive, i * -9, i * 2), s + 0.6 - i * 0.7))),
      view: (S, s, k) => ({ from: V(FALL[1] - 62, HIGH + 4, -(FALL[0] - 25)), to: S.by(S.reds[0], 0, 0, 0).lerp(S.by(S.reds[2], 0, 0, 0), ease((s - 1.4) / 2)), fov: 46, box: 30, free: true, shake: 1.4 }),
    },
    // coming
    {
      len: 2.5,
      step(S, s, dt) {
        S.fly(S.two[0], victim, s);
        const b = S.two[0],
          a = S.reds[0],
          d = 92 - s * 24;
        S.fly(a, t => ({ at: [victim(t).at[0] - d * 0.8, victim(t).at[1] + d * 0.36, victim(t).at[2] + d * 0.46], v: [58 * 0.8, -58 * 0.36, -58 * 0.46], a: [0, 0, 0] }), s, { roll: 0.25 * sin(s * 2), nose: 0 });
        S.fly(S.reds[1], t => ({ at: [victim(t).at[0] - d * 0.8 - 26, victim(t).at[1] + d * 0.36 - 15, victim(t).at[2] + d * 0.46 + 19], v: [58 * 0.8, -58 * 0.36, -58 * 0.46], a: [0, 0, 0] }), s, { nose: 0 });
        if (s > 0.9 && dt) S.fire(a, dt, { target: b });
      },
      view: (S, s) => ({ from: S.on(S.two[0], -2.6, -1.5, 1.7), to: S.on(S.reds[0], 0, 0, 0), fov: 24, near: 0.05, box: 9, free: true, shake: 2 }),
    },
    // the first burst goes home
    {
      len: 3.5,
      step(S, s, dt) {
        S.fly(S.two[0], victim, s + 2, { roll: 0.3 * ease((s - 1) / 0.8) });
        const b = S.two[0];
        S.fly(S.reds[0], beside(victim, 2, 5, 1.05 - s * 0.05), s + 2, { nose: -0.02 });
        if (!dt) return;
        S.fire(S.reds[0], dt, { target: b, wide: 1.4 });
        S.fire(b, dt, { target: S.reds[0], swung: true, wide: 2 });
        S.next -= dt;
        if (S.next < 0) {
          S.next = 0.1;
          S.hit(b, S.reds[0], ['body', 'wing', 'engine', 'wing'][Math.floor(Math.random() * 4)]);
        }
        if (s > 1.7) b.fire = 1 + (s - 1.7) * 2.5;
      },
      begin: S => (S.next = 0.2),
      view: (S, s, k) => ({ from: S.by(S.reds[0], -8.5 + k * 2, 3.4, 1.9), to: S.by(S.two[0], 0, 0, 0.2), fov: 38, box: 24, free: true, shake: 2.4 }),
    },
    // help, late
    {
      len: 3.5,
      step(S, s, dt) {
        S.ours.forEach((a, i) => S.fly(a, beside(turning, [0, -16, 15][i], [0, 5, -4][i], [0, 0.35, 0.6][i]), s + 0.4, { roll: 0.1 }));
        S.fly(S.reds[1], beside(turning, 6, -3), s + 2.1);
        if (dt && s > 1.2 && s < 2.6) S.fire(S.ours[0], dt, { target: S.reds[1] });
      },
      view: (S, s, k) => ({ from: V(X[1] - 6, X[2] + 33, -(X[0] - 2)), to: S.by(S.ours[0], 6, 0, 0), fov: 52, box: 30, free: true, shake: 1.5 }),
    },
    // on his tail, from the seat
    {
      len: 3.5,
      step(S, s, dt) {
        S.fly(S.reds[1], beside(turning, 0, 4), s + 4.1, { roll: 0.15 * sin(s * 3) });
        S.fly(S.ours[0], turning, s + 3.0, { nose: 0.05 });
        if (dt && s > 0.7 && s < 2.7) {
          S.fire(S.ours[0], dt, { target: S.reds[1] });
          S.next -= dt;
          if (S.next < 0) {
            S.next = 0.16;
            S.hit(S.reds[1], S.ours[0], Math.random() < 0.6 ? 'wing' : 'body');
          }
        }
      },
      begin: S => (S.next = 0.9),
      view: (S, s) => ({ from: S.eye(S.ours[0], -1.7, 0.62, 0.42), to: S.on(S.reds[1], 0, 0, 0), up: S.on(S.ours[0], 0, 0, 1).sub(S.on(S.ours[0], 0, 0, 0)), fov: 44, near: 0.05, box: 10, free: true, shake: 1.6 }),
    },
    // nose to nose
    {
      len: 3,
      step(S, s, dt) {
        const a = S.ours[1],
          b = S.reds[0];
        S.fly(a, straight(off(-104, -1.4, 20.5), 0, 50, 0), s, { roll: 0.9 * ease((s - 1.35) / 0.5) });
        S.fly(b, straight(off(100, 1.6, 24), PI, 53, -1.4), s, { roll: 0.9 * ease((s - 1.4) / 0.5) });
        if (dt && s < 1.5) {
          S.fire(a, dt);
          S.fire(b, dt);
        }
      },
      view: (S, s) => ({ from: V(X[1] + 7.5, X[2] + 20.2, -(X[0] + 14)), to: S.on(S.reds[0], 0, -1.5, 0), fov: 40, box: 20, free: true, shake: s > 1.4 && s < 1.9 ? 7 : 2 }),
    },
    // the camera machine does not come home
    {
      len: 4,
      step(S, s, dt) {
        const b = S.two[0];
        S.fly(b, path(1.3, off(-60, 40, 60), off(-24, 26, 54), off(8, 8, 38), off(34, -12, 6), off(52, -34, -44), off(66, -56, -110), off(78, -80, -190)), s + 1.2, { roll: 0.35 + s * 0.35, rpm: 500, throttle: 0 });
        b.fire = 5 + s;
        b.hp.engine = 0.2;
      },
      pre: 1.6,
      view: (S, s, k) => ({ from: V(X[1] + 16, X[2] + 30, -(X[0] + 24)), to: S.on(S.two[0], 0, 0, 0), fov: 40, box: 14, free: true, shake: 2 }),
    },
    // seen from the wire
    {
      len: 6,
      begin: S => (S.wire.visible = true),
      step(S, s) {
        const b = S.two[0],
          g = S.ground(N + 700, E + 40),
          fall = [175, 176, 190, 154, 204, 128, 217, 97, 228, 62, 238, 22];
        S.fly(b, path(2.1, ...[0, 2, 4, 6, 8, 10].map(i => [N + fall[i], E + 24 + i * 3, g + fall[i + 1]])), s + 0.5, { roll: s * 0.5, rpm: 300, throttle: 0 });
        b.fire = 7;
        S.ours.forEach((a, i) => S.fly(a, beside(straight([N + 420, E - 190, g + 330], 0.7, 46), i * 26, i * 12, i * 0.7), s));
      },
      pre: 3.5,
      view: (S, s, k) => ({ from: V(E - 24, S.ground(N + 10, E - 24) + 0.62, -(N + 10)), to: S.on(S.two[0], 0, 0, 0).lerp(V(E + 10, S.ground(N + 10, E) + 2, -(N + 200)), 0.05), fov: 21, shake: 0.6, box: 20 }),
      out: 1.4,
    },
  ],
};

// ---------- 3. Filescamp, evening ----------
// in over the trees, round out and settle: metres north and east of the middle of the field, and above its grass
const HOME = [
  [222, -640, 62],
  [158, -500, 44],
  [122, -380, 29],
  [106, -268, 16.5],
  [100, -160, 7.5],
  [98, -60, 2.6],
  [98, 40, 1.6],
];
const evening = {
  at: [F[0] + 110, F[1] - 60],
  high: 4,
  music: 'film_evening',
  card: 'Filescamp Farm\nthat evening',
  weather: { hour: 'evening', cover: 0.4, haze: 1.6 },
  wind: [0.5, 1.4],
  men: { kits: ['british_officer', 'british_mechanic'], faces: ['aldous', 'carl', 'fenn', 'gus', 'dirk'], lods: [0, 1] },
  build(S) {
    S.ours = [S.plane('nieuport', '', 'A')];
    const at = (n, e) => [F[0] + n, F[1] + e];
    S.home = path(2.2, ...HOME.map(([n, e, up]) => [...at(n, e), S.ground(...at(n, max(e, -300))) + up]));
    S.wait = [
      S.man('british_officer', 'aldous', at(120, -30), -PI / 2 + 0.15, { seed: 3, tall: 1.02 }),
      S.man('british_officer', 'fenn', at(121.1, -30.3), -PI / 2 - 0.1, { seed: 6, tall: 0.97 }),
      S.man('british_mechanic', 'gus', at(118.4, -29.6), -PI / 2 + 0.3, { seed: 11 }),
      S.man('british_mechanic', 'dirk', at(122.9, -31.4), -PI / 2 - 0.2, { seed: 8, tall: 1.03 }),
      S.man('british_mechanic', 'carl', at(116.6, -31.2), -PI / 2 + 0.1, { seed: 14, tall: 0.96 }),
    ];
  },
  shots: [
    {
      len: 6,
      step: (S, s) => S.fly(S.ours[0], S.home, s * 0.9, { rpm: 900, throttle: 0.3 }),
      view: (S, s, k) => ({ from: near(S, F, 119.4, -24.4 - 0.8 * k, 1.35), to: near(S, F, 121, -60, 3.2 + k), fov: 34, blur: 0.35, sharp: 6, box: 8, lift: 1.1 }),
      text: 'Three went out.',
    },
    {
      len: 6,
      step: (S, s) => S.fly(S.ours[0], S.home, s + 6.2, { rpm: 700, throttle: 0.15, nose: 0.07 }),
      view: (S, s, k) => ({ from: near(S, F, 126, -42, 1), to: S.on(S.ours[0], 0, 0, 0), fov: 24, blur: 0.12, sharp: 60, box: 16, lift: 1.1, shake: 0.8 }),
    },
    {
      len: 9,
      step(S, s) {
        S.rest(S.ours[0], [F[0] + 116, F[1] - 58], PI * 0.8, { rpm: s < 0.8 ? 260 : 0 });
        S.wait.forEach((f, i) => going(f, [F[0] + [105, 108.6, 121.5, 125, 128.4][i], F[1] - 34 + (i % 2) * 2.2], [F[0] + [109, 111.4, 120, 122.2, 124.6][i], F[1] - 53 + (i % 2)], s + i * 0.3, 1.25 + i * 0.04));
      },
      view: (S, s, k) => ({ from: near(S, F, 113, -22 - 1.5 * k, 0.8 + 0.3 * k), to: near(S, F, 116, -60, 3.6 + 2 * k), fov: 36, blur: 0.2, sharp: 34, box: 22, lift: 1.1 }),
      title: ['Above the Lines'],
      titleAt: 2.2,
      out: 1.8,
    },
  ],
};

export const OPENING = { name: 'opening', sets: [dawn, lines, evening] };
