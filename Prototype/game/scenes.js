// Short story scenes, played live like the opening film: how you arrive, one before each new part of a campaign, and how it ends.
// The words between the parts are the campaign's own (later60.js, later11.js, lafayette.js), and their sources are listed there. What is seen is staged for the game: no man in it is a real person. docs/film.md
import { Act, V, ease, going, shake } from './cinema.js';
import { beside, circle, path, straight } from './flight-paths.js';
import { BADGE, cast } from './awards.js';
import { FIELDS } from './country.js';
import { brevet } from './french.js';
import { wings } from './medals.js';
import { wear, extra } from './insignia.js';
import { GEAR } from './sheds.js';
import { TYPES } from './sim.js';

const { PI, sin, cos, max, min } = Math;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------- the light of each season ----------
// sun: 1 when it stands in the east, -1 in the west
const LIGHT = [
  [/November|December|January|February/, { sun: 1, weather: { hour: 'early', cover: 0.55, haze: 2.1 }, wind: [1, 2.4] }],
  [/September|October/, { sun: -1, weather: { hour: 'evening', cover: 0.5, haze: 1.7 }, wind: [1, 3] }],
  [/May|June|July|August/, { sun: -1, weather: { hour: 'evening', cover: 0.3, haze: 1.5 }, wind: [0.4, 1.2] }],
  [/./, { sun: 1, weather: { hour: 'early', cover: 0.45, haze: 1.6 }, wind: [0.8, 2] }],
];
const lightOf = month => LIGHT.find(([m]) => m.test(month))[1];

// ---------- the beats: one picture each ----------
// A place on the field: n metres north of its middle, a metres towards the sun. S.sun, S.f and S.zero are set in build()
const on = (S, n, a) => [S.f[0] + n, S.f[1] + S.zero + S.sun * a],
  seen = (S, n, a, h) => {
    const [N, E] = on(S, n, a);
    return V(E, S.ground(N, E) + h, -N);
  },
  sunward = S => (S.sun * PI) / 2;
const row = S => S.ships.forEach((p, i) => S.rest(p, on(S, 180, i * 11.5), PI + (i % 2 ? 0.05 : -0.04)));
const only = (S, ...men) => S.men.forEach(f => (f.on = men.includes(f)));
const put = (f, [n, e], psi, act = Act.stand) => Object.assign(f, { n, e, psi, act, on: true });

const BEATS = {
  // the tender brings you
  tender: {
    kits: 1,
    least: 5.5,
    begin(S) {
      only(S);
      S.car1.visible = true;
      S.car1.was = null;
    },
    step(S, s) {
      row(S);
      S.drive(S.car1, on(S, 160 + sin(s * 0.5) * 0.4, 62 - 7.4 * s + max(0, s - 4) ** 2 * 0.6), -sunward(S));
    },
    view: (S, s, k) => ({ from: seen(S, 154.5, -3 - k, 0.7 + 0.2 * k), to: seen(S, 163, 36 - 14 * k, 1.7), fov: 30, blur: 0.3, sharp: 40 - 26 * k, box: 18, lift: 1 }),
  },
  // his hand
  hand: {
    least: 5,
    begin: S => only(S, S.me, S.chief, S.pals[0], S.pals[1]),
    step(S, s) {
      row(S);
      put(S.me, on(S, 165, 18.63), sunward(S));
      put(S.chief, on(S, 165, 19.37), -sunward(S));
      S.me.floor = S.chief.floor = S.ground(...on(S, 165, 19));
      shake(S.me, S.chief, s - 0.1, s);
      put(S.pals[0], on(S, 168.4, 21.4), -sunward(S) - 0.7);
      put(S.pals[1], on(S, 169, 20.6), -sunward(S) - 0.4);
    },
    view: (S, s, k) => ({ from: seen(S, 162.7, 17.3 + 0.35 * k, 1.42), to: seen(S, 165.2, 19.12, 1.36), fov: 36, blur: 0.55, sharp: 2.6, box: 3, lift: 1.4 }),
  },
  // the aircraft that is yours
  yours: {
    least: 5.5,
    begin: S => only(S, S.me, S.crew[0]),
    step(S) {
      row(S);
      put(S.me, on(S, 171.4, -2.6), 0.25);
      put(S.crew[0], on(S, 176.9, 3.6), -1.2 * S.sun);
    },
    view: (S, s, k) => ({ from: seen(S, 167.2, -7.5 + 1.6 * k, 0.75 + 0.35 * k), to: seen(S, 177.4, 0.9, 1.75), fov: 38, blur: 0.25, sharp: 8.5, box: 10, lift: 1 }),
  },
  // a row of chairs outside, and nobody in them
  chairs: {
    least: 6,
    begin(S) {
      only(S, S.pals[0]);
    },
    step(S) {
      row(S);
      put(S.pals[0], on(S, 162.6, 17), sunward(S));
    },
    view: (S, s, k) => ({ from: seen(S, 148.4 + 0.8 * k, -5.4, 0.95 + 0.1 * k), to: seen(S, 154.2, 6, 1.25), fov: 36, blur: 0.4, sharp: 6.4, box: 11, lift: 1 }),
  },
  // a grave at the edge of the field, a broken propeller for a cross
  grave: {
    least: 6,
    begin(S) {
      only(S, S.me, S.pals[0], S.pals[1], S.pals[2]);
    },
    step(S, s) {
      const up = i => () => ease((s - 1.6 - i * 0.13) / 0.7) * (1 - ease((s - 4.6 - i * 0.1) / 0.8));
      [S.me, S.pals[0], S.pals[1], S.pals[2]].forEach((f, i) => put(f, on(S, -76.3 + (i % 2) * 0.14, -1.75 + i * 0.98 + (i > 1 ? 0.5 : 0)), PI + (1.5 - i) * 0.07 * S.sun, i === 1 || i === 2 ? Act.salute(up(i)) : Act.mourn));
    },
    view: (S, s, k) => ({ from: seen(S, -83.4 + 0.5 * k, -1.5 + 0.7 * k, 0.72), to: seen(S, -77, 0.1, 1.22), fov: 36, blur: 0.3, sharp: 6.4, box: 6, lift: 1 }),
  },
  // waiting for the others to come home
  wait: {
    least: 6,
    begin: S => only(S, ...S.pals.slice(0, 3), ...S.crew),
    step(S, s) {
      row(S);
      S.pals.slice(0, 3).forEach((f, i) => put(f, on(S, 150 + i * 1.05, 3 + (i % 2) * 0.3), sunward(S) + (i - 1) * 0.12));
      S.crew.forEach((f, i) => put(f, on(S, 154.4 + i * 1.2, 4.4 + i * 0.4), sunward(S) + 0.25 - i * 0.2));
      S.fly(S.high, straight([S.f[0] + 260, S.f[1] + S.zero + S.sun * 620, S.ground(...S.f) + 95], -PI / 2 - S.sun * 0.1, 24, -4), s - 1, { rpm: 900 });
    },
    view: (S, s, k) => ({ from: seen(S, 148.6, -3.2 - 0.6 * k, 1.3), to: seen(S, 153, 14, 2.3 + 0.7 * k), fov: 35, blur: 0.35, sharp: 6.4, box: 9, lift: 1 }),
  },
  // out to the machines
  walk: {
    least: 6,
    begin: S => only(S, S.me, S.pals[0], S.pals[1], S.pals[2]),
    step(S, s) {
      row(S);
      [S.me, S.pals[0], S.pals[1], S.pals[2]].forEach((f, i) => going(f, on(S, 161.4 + i * 1.35, 0.5 + [0, 0.5, -0.4, 0.2][i]), on(S, 162.4 + i * 1.5, 40), s + 0.4 + i * 0.21, 1.32 + i * 0.015));
    },
    view: (S, s) => ({ from: seen(S, 160.3, -4.6 + s * 0.95, 0.85), to: seen(S, 165, 12 + s, 1.75), fov: 36, blur: 0.3, sharp: 5.6, box: 11, lift: 1 }),
  },
  // the new machine
  machine: {
    least: 6,
    begin: S => only(S, S.me, S.pals[0], ...S.crew),
    step(S) {
      row(S);
      put(S.me, on(S, 170.6, 1.8), 0.05);
      put(S.pals[0], on(S, 170.9, 3.0), -0.2);
      put(S.crew[0], on(S, 177.6, -3.3), 0.9 * S.sun);
      put(S.crew[1], on(S, 175.8, 5.6), -0.6 * S.sun);
    },
    view: (S, s, k) => ({ from: seen(S, 166.4 + 0.5 * k, -6.4 + 2.2 * k, 1 + 0.25 * k), to: seen(S, 177.6, 1.2, 1.8), fov: 40, blur: 0.25, sharp: 9.5, box: 10, lift: 1 }),
  },
  // and up
  fly: {
    least: 6,
    begin: S => only(S),
    step(S, s) {
      const line = straight([S.f[0] - 150, S.f[1] + S.zero - S.sun * 100, S.ground(...S.f) + 340], S.sun * (PI / 2) * 0.86, 42, 1.5);
      S.ships.slice(0, 3).forEach((p, i) => S.fly(p, beside(line, [0, -15, -31][i] * S.sun, [0, 2.5, 6][i], [0, -0.3, -0.62][i]), s));
    },
    view: (S, s, k) => ({ from: S.by(S.ships[0], -15 + 5 * k, 11 * S.sun - 3 * k, 1.2 - 2.2 * k), to: S.by(S.ships[0], 8, -3 * S.sun, 0.6), fov: 44, box: 24, free: true, shake: 1.1, lift: 1.2 }),
  },
  // he leaves his machine on the grass and does not look round
  away: {
    least: 9,
    begin: S => only(S, S.me),
    step(S, s) {
      S.ships.forEach((p, i) => (i ? S.hide(p) : S.rest(p, on(S, 150, 0), PI * 0.9)));
      going(S.me, on(S, 146, 2), on(S, 140, 60), s + 0.5, 1.2);
    },
    view: (S, s, k) => ({ from: seen(S, 142.6 - 0.5 * k, -9 - 1.6 * k, 0.8 + 0.7 * k), to: seen(S, 146.4, 12, 2.1 + k), fov: 36, blur: 0.25, sharp: 11 + 5 * k, box: 14, lift: 1 }),
  },
};

// ---------- the one day each of these campaigns is remembered for ----------
// What is known of each, and what is staged, stands in docs/film.md. They are flown over the country round the field, as the campaigns themselves are.
// A place in the sky: metres north and east of the field, and above its grass
const air = (S, n, e, up) => [S.f[0] + n, S.f[1] + e, S.ground(...S.f) + up];
const from = ([n, e, h], dn = 0, de = 0, up = 0) => V(e + de, h + up, -(n + dn));
const every = (S, dt, s, gap, act) => {
  S.next = (S.next || 0) - (dt || 0);
  if (dt && s > 0.2 && S.next < 0) {
    S.next = gap;
    act();
  }
};
Object.assign(BEATS, {
  // Immelmann, 18 June 1916: he goes up alone to the pushers over Lens, among the bursts of his own side's guns
  dusk: {
    least: 7,
    cast: S => (S.day = { him: S.plane('fokker_e3', 'immelmann', 'C'), foes: [0, 1, 2].map(() => S.plane('fe2b', '', 'A')) }),
    begin: S => only(S),
    step(S, s, dt) {
      const { him, foes } = S.day,
        way = straight(air(S, 400, -900, 1300), -0.35, 33);
      foes.forEach((a, i) => S.fly(a, beside(way, [0, -34, 32][i], [0, 9, 14][i], [0, 0.9, 1.1][i]), s));
      S.fly(him, beside(straight(air(S, 400, -900, 1262), -0.35, 36, 3.4), 9, 0, 2.6), s);
      every(S, dt, s, 0.5, () => S.flak([foes[0].pos[0] + 70 + Math.random() * 90, foes[0].pos[1] + (Math.random() - 0.5) * 130, -foes[0].pos[2] + (Math.random() - 0.4) * 60], 'A'));
    },
    pre: 3,
    view: (S, s, k) => ({ from: S.by(S.day.him, -11 + 2 * k, 6.5 - 2 * k, -1.2), to: S.by(S.day.him, 16, -1, 7.4), fov: 50, box: 22, free: true, shake: 1.2, lift: 1.1 }),
  },
  // and the Fokker comes apart. Nobody is seen to fire: who or what did it has been argued about ever since
  fall: {
    least: 8,
    begin(S) {
      only(S);
      S.day.gone = false;
    },
    step(S, s, dt) {
      const { him, foes } = S.day,
        at = air(S, 300, -900, 1250),
        off = (n, e, up) => [at[0] + n, at[1] + e, at[2] + up];
      S.fly(him, path(1.4, off(-76, 14, -6), off(-32, 6, 0), off(10, 0, 5), off(46, -8, 0), off(70, -16, -34), off(84, -22, -92), off(94, -27, -170), off(102, -31, -262)), s + 0.9, { roll: S.day.gone ? (s - 2.6) * 2.1 : 0.12, rpm: s > 2.6 ? 300 : 1350, throttle: s > 2.6 ? 0 : 0.9 });
      foes.slice(0, 2).forEach((a, i) => S.fly(a, beside(straight(off(150, -60, 46), 2.4, 33), i * 30, i * 8, i * 0.8), s));
      if (dt && s >= 2.6 && !S.day.gone) {
        S.day.gone = him.broken = 1;
        S.b.events.push({ kind: 'snap', a: him, how: 'fold' });
      }
      every(S, dt, s, 0.9, () => S.flak(off(110 + Math.random() * 120, -110 + Math.random() * 150, 20 + Math.random() * 50), 'A'));
    },
    view: (S, s, k) => ({ from: from(air(S, 300, -900, 1250), 34, 34, -7), to: S.on(S.day.him, 0, 0, 0), fov: 38 - 8 * k, box: 16, free: true, shake: 1.4, lift: 1.1 }),
  },
  // Hawker and Richthofen, 23 November 1916: round and round on opposite sides of one circle, and lower all the time
  round: {
    least: 8,
    cast: S => (S.day = { him: S.plane('dh2', '', 'A'), foe: S.plane('albatros_d2', '', 'C') }),
    begin: S => only(S),
    step(S, s) {
      const { him, foe } = S.day,
        mid = air(S, 700, 500, 620),
        ring = lag => circle(mid, 40, 33, { down: 7, drift: [0, 5], start: lag });
      S.fly(him, ring(0), s);
      S.fly(foe, ring(-3.81), s);
    },
    pre: 1,
    view(S, s, k) {
      const mid = air(S, 700, 500, 620);
      return { from: from(mid, -92, 5 * s - 12, 22 - 6.4 * s), to: from(mid, 0, 5 * s, -3 - 7 * s), fov: 44 - 4 * k, box: 60, free: true, shake: 1, lift: 1.1 };
    },
  },
  // he turns for home, and the other one is behind him
  home: {
    least: 7,
    begin: S => only(S),
    step(S, s, dt) {
      const { him, foe } = S.day,
        a = air(S, 520, 700, 0),
        low = (n, e, up) => [a[0] + n, a[1] + e, S.ground(a[0] + n, a[1] + e) * 0.35 + a[2] * 0.65 + up],
        run = path(1.5, low(0, 90, 60), low(4, 38, 55), low(-6, -14, 51), low(9, -66, 48), low(-7, -118, 46), low(8, -170, 45), low(-5, -222, 44), low(6, -274, 43), low(0, -326, 43));
      S.fly(him, run, s + 1.1);
      S.fly(foe, beside(run, 1.5, 7, 1.35), s + 1.1, { nose: -0.03 });
      if (dt && ((s > 1.4 && s < 2.5) || (s > 4 && s < 5.2))) S.fire(foe, dt, { target: him, wide: 2.2 });
    },
    pre: 1,
    view: (S, s, k) => ({ from: S.by(S.day.him, 17 - 3 * k, -8, 3.2), to: S.by(S.day.him, -14, 1.5, 0.8), fov: 38, box: 30, free: true, shake: 1.8, lift: 1.1 }),
  },
  // 21 April 1918: the red triplane goes after a Camel, west and very low. The picture ends before anybody can know who fired
  low: {
    least: 9,
    cast: S => (S.day = { red: S.plane('dr1', 'triplane_red', 'C'), camel: S.plane('camel', '', 'A') }),
    begin: S => only(S),
    step(S, s, dt) {
      const { red, camel } = S.day,
        a = air(S, 620, 500, 0),
        low = (n, e, up) => [a[0] + n, a[1] + e, S.ground(a[0] + n, a[1] + e) * 0.35 + a[2] * 0.65 + up],
        run = path(1.5, low(0, 110, 58), low(6, 50, 52), low(-9, -10, 47), low(11, -70, 44), low(-10, -130, 42), low(9, -190, 41), low(-8, -250, 40), low(8, -310, 40), low(-4, -370, 40), low(2, -430, 40));
      S.fly(camel, run, s + 1.4);
      S.fly(red, beside(run, 2, 8, 1.5), s + 1.4);
      if (dt && s > 2.2 && s < 3.1) S.fire(red, dt, { target: camel, wide: 2.4 });
    },
    pre: 1,
    view: (S, s, k) => ({ from: S.by(S.day.red, -14 + 4 * k, 8.6, 2.8 - 1.4 * k), to: S.by(S.day.red, 10 - 2 * k, 0, 0.2), fov: 42, box: 24, free: true, shake: 1.6, lift: 1.15 }),
  },
});

// A broken propeller nailed to a post, over turned earth
function cross(s) {
  const wood = ['#c08250', 1.25],
    dark = ['#9a7c5c', 1.15];
  s.beam('plank', [0, -0.2, 0], [0, 1.42, 0], 0.085, dark);
  for (const o of [-1, 1]) {
    // one blade is shorter: it broke. Round the section with v, out along the blade with u
    const tip = o < 0 ? 1.05 : 0.72;
    s.sheet(
      'plank',
      16,
      12,
      (u, v) => {
        const r = 0.04 + u * (tip - 0.04),
          wide = (0.05 + 0.055 * sin(min(1, r / 0.62) * PI * 0.5) - 0.06 * max(0, r - 0.72)) * (o < 0 && u > 0.93 ? Math.sqrt(max(0, 1 - ((u - 0.93) / 0.07) ** 2)) : 1),
          thick = 0.034 - 0.024 * min(1, r / 0.9),
          twist = o * (0.95 - 0.6 * min(1, r / 0.8)),
          a = o * v * 2 * PI,
          [y, z] = [cos(a) * wide, sin(a) * thick],
          jag = o > 0 && u > 0.99 ? 0.05 * sin(v * 23) : 0;
        return [o * (r + jag), 1.12 + y * cos(twist) - z * sin(twist), 0.065 + y * sin(twist) + z * cos(twist)];
      },
      wood,
      { size: [tip, 0.4] },
    );
  }
  s.tube('plank', [0, 1.12, 0.02], [0, 1.12, 0.11], 0.085, wood, { n: 14 });
  // turned earth: a low heap, clods and spade cuts, darker where it is damp
  const lump = (x, z) => sin(x * 9.1 + 2 * sin(z * 5.3)) * sin(z * 7.7 + x * 3.1) * 0.5 + sin(x * 23 + z * 11) * sin(z * 19 - x * 7) * 0.3 + sin(x * 47 + 3 * sin(z * 31)) * sin(z * 41) * 0.2;
  s.sheet(
    'cloth',
    26,
    40,
    (u, v) => {
      const x = (u - 0.5) * 1.05,
        z = 0.2 + v * 1.95,
        edge = max(0, 1 - Math.abs(2 * u - 1) ** 2.6) * max(0, 1 - Math.abs(2 * v - 1) ** 5);
      return [x + 0.03 * lump(z, x), 0.17 * Math.sqrt(edge) + 0.055 * lump(x, z) * Math.sqrt(edge) - 0.03, z];
    },
    (u, v) => {
      const k = 1.05 + 0.5 * lump((u - 0.5) * 1.05 + 1, v * 2);
      return ['#75634f', k];
    },
    { size: [2.4, 4], flip: true },
  );
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399,
      r = 0.42 + 0.2 * ((i * 0.618) % 1),
      d = 0.025 + 0.05 * ((i * 0.377) % 1);
    s.box('cloth', d * 1.3, d * 0.7, d, cos(a) * r, d * 0.2, 1.17 + sin(a) * (r + 0.55), ['#75634f', 0.75 + ((i * 0.23) % 0.5)], { ry: a * 3, rx: a });
  }
  // the plate, with a name nobody can read from here
  s.box('plank', 0.3, 0.17, 0.018, 0, 0.72, 0.055, ['#b9a988', 1]);
  for (const [w, y] of [
    [0.2, 0.765],
    [0.13, 0.735],
    [0.22, 0.7],
    [0.1, 0.672],
  ])
    s.box('plank', w, 0.011, 0.004, 0, y, 0.066, ['#2b2018', 1]);
}

// ---------- which beats, and what is said over them ----------
const PICK = {
  'sixty/roeux': ['chairs', 'wait', 'walk'],
  'sixty/hendecourt': ['walk', 'machine', 'fly'],
  'sixty/croisilles': ['wait', 'walk', 'fly'],
  'jasta/acheville': ['wait', 'grave', 'chairs'],
  'jasta/bourlonwood': ['grave', 'walk', 'fly'],
  'jasta/triplanes': ['walk', 'machine', 'fly'],
  'lafayette/rockwell': ['grave', 'machine', 'walk'],
  'lafayette/mcconnell': ['chairs', 'machine', 'fly'],
  'lafayette/hall': ['grave', 'machine', 'fly'],
  'n23/balloons': ['chairs', 'wait', 'walk'],
  'n23/etain': ['grave', 'machine', 'fly'],
  'n23/fort': ['wait', 'walk', 'fly'],
  'fa62/longfight': ['wait', 'walk', 'fly'],
  'fa62/somain': ['chairs', 'machine', 'fly'],
  'sq24/firstday': ['wait', 'walk', 'fly'],
  'sq24/byrne': ['chairs', 'grave', 'machine'],
  'circus/combles': ['fly', 'wait', 'walk'],
  'circus/morcourt': ['wait', 'walk', 'fly'],
  'circus/weiss': ['low', 'chairs', 'walk'],
  'circus/soissons': ['wait', 'machine', 'fly'],
};
// Campaigns whose last mission is the day itself: it is shown before the end, with these words
const LAST = {
  n23: [
    ['dusk', 'The evening of 17 December 1916, at Souilly. The captain has gone back once more, over the wood of Vaux.'],
    ['fall', 'There were four of them, and he did not wait for anybody. The forts are French again. He was twenty-nine.'],
  ],
  fa62: [
    ['dusk', 'The evening of 18 June 1916, over Lens. Immelmann has gone ahead.'],
    ['fall', 'The English say they shot him down. Our own gunners are blamed, and so is his gun. He was twenty-five.'],
  ],
  sq24: [
    ['round', '23 November 1916. The Major and a German go round and round, lower and lower, and the wind carries them east.'],
    ['home', 'Then he runs for the lines. The German is Manfred von Richthofen, and the Major is his eleventh.'],
  ],
};
// Scenes with a season of their own, because of the day that is in them
const SEASON = { 'circus/weiss': 'April' };
// The machines beside yours, where they were not all alike: [when you arrive, later on the triplane, on the D.VII]
const COATS = { circus: { arrival: ['j1_baron', 'j1_lothar', 'circus_blue'], dr1: ['circus_yellow', 'circus_green', 'circus_blue'], d7: ['circus_black', 'j1_stripes', 'circus_green'] } };
const NEW = { fa62: 'You are the new man. Nobody here can teach you this. Nobody has done it before.' };
const PLACE = { sq24: 'Bertangles', circus: 'Avesnes-le-Sec', n23: 'Vadelaincourt' },
  UNIT = { circus: 'Jasta 11' };
// Whole sentences, shared out over n pictures as evenly as they go
export function share(text, n) {
  const all = text.split(/(?<=[.?!])\s+(?=[A-ZÀ-Ý])/),
    out = [],
    words = q => q.split(/\s+/).length;
  n = min(n, all.length);
  for (let i = n; i > 0; i--) {
    const goal = all.reduce((k, q) => k + words(q), 0) / i,
      own = [all.shift()];
    while (all.length > i - 1 && words(own.join(' ')) + words(all[0]) / 2 < goal) own.push(all.shift());
    if (i === 1) own.push(...all.splice(0));
    out.push(own.join(' '));
  }
  return out;
}
// Long enough to read it at an easy pace
const reading = text => text.split(/\s+/).length / 2.7 + 1.8;

const NAME = { filescamp: 'Filescamp Farm', brayelle: 'La Brayelle', roucourt: 'Roucourt' };
const an = name => (/^[AEIOU]/.test(name) || /^S\.?E|^SPAD/.test(name) ? (/^SPAD/.test(name) ? 'A' : 'An') : 'A');
/**
 * The film of a scene. what: 'arrival', 'end', or a part of the campaign (its place in C.parts).
 * o: { ride: the aircraft, livery: your colours, date: of the day, alive: for the end, boss: you command them, who: your rank and name, rung: your place on the ladder (ranks.js), tune: the music between the parts }
 */
export function story(C, what, { ride = C.type, livery = '', date = '', alive = true, boss = false, tune = 'theme', who: you = '', rung = {} } = {}) {
  const theirs = C.side === 'C',
    french = !!C.french,
    base = FIELDS[C.base] ? C.base : theirs ? 'brayelle' : 'filescamp',
    f = FIELDS[base],
    part = typeof what === 'number' ? C.parts[what] : null,
    type = TYPES[ride] ? ride : C.type,
    who = cast(theirs, french, C.id),
    month = SEASON[`${C.id}/${part?.start}`] || MONTHS.find(m => (part?.when || date).includes(m)) || 'April',
    light = lightOf(month),
    place = PLACE[C.id] || C.field || NAME[base];
  let beats, texts;
  if (what === 'arrival') {
    beats = ['tender', 'hand', 'yours'];
    texts = [`${place}. ${UNIT[C.id] || C.name}.`, (you ? `${you}. ` : '') + (boss ? 'You are the new commander. They have had others before you.' : NEW[C.id] || 'You are the new man. There is a bed free. Nobody says whose it was.'), `${an(TYPES[type].name)} ${TYPES[type].name.replace(/ \(.*/, '')}. From today she is yours.`];
  } else if (what === 'end') {
    beats = alive ? ['chairs', 'away'] : ['grave', 'chairs'];
    texts = alive ? [`There were more of you when you came${you ? `, ${you}` : ''}.`, C.end ? `${C.end}.` : 'You came through.'] : ['Somebody else will have your bed.', 'The war goes on without you.'];
    if (alive && LAST[C.id]) {
      beats.unshift(...LAST[C.id].map(q => q[0]));
      texts.unshift(...LAST[C.id].map(q => q[1]));
    }
  } else {
    beats = PICK[`${C.id}/${part.start}`] || ['wait', 'walk', 'fly'];
    texts = share(part.text, beats.length);
    beats = beats.slice(0, texts.length);
  }
  const red = C.id === 'jasta',
    others = COATS[C.id]?.[what] || COATS[C.id]?.[type] || (what === 'arrival' && red && ride === 'albatros_d3' ? ['baron', 'wolff', 'lothar'] : Array(3).fill(red ? (ride === 'albatros_d3' || ride === 'albatros' ? 'plain' : '') : C.mark || ''));
  return {
    name: `${C.id}/${what}`,
    sets: [
      {
        at: [f[0] + 160, f[1] - 60],
        high: 4,
        date: date || '9 April 1917',
        weather: light.weather,
        wind: light.wind,
        card: part ? `${part.title}\n${part.when}` : what === 'arrival' ? date : '',
        hold: 2.2,
        men: { kits: [who.kit, who.crew], faces: [who.me, who.co, ...who.men.slice(0, 5)], lods: [0, 1], extra: who.extra },
        build(S) {
          Object.assign(S, { f, sun: light.sun, zero: light.sun > 0 ? -70 : -20 });
          S.ships = [livery, ...others].map(k => S.plane(type, k, C.side));
          S.ships.forEach(p => S.empty(p));
          S.high = S.plane(type, others[1], C.side);
          for (const k of beats) BEATS[k].cast?.(S);
          const badge = g => (french ? brevet(g) : wings(g, ...BADGE[theirs ? 'C' : 'A'])),
            galon = r => (french ? [`galon_${r}`] : extra(r)),
            // the uniform of his rank, his badges and his wings
            ranked = (r, on) => g => {
              badge(g);
              if (!french) wear(g, r, on);
            },
            man = (kit, face, o = {}) => S.man(kit, face, on(S, 165, 0), 0, o);
          S.me = man(rung.nco ? who.crew : who.kit, who.me, { lod: 0, seed: 1, extra: galon(french ? rung.stripes || 'caporal' : rung.badge), dress: ranked(rung.badge || (theirs ? 'leutnant' : 'second')) });
          S.chief = man(who.kit, who.co, {
            lod: 0,
            seed: 2,
            tall: theirs ? 0.975 : 1,
            extra: galon(french ? 'captain' : ''),
            dress: ranked(theirs ? 'hauptmann' : 'major'),
          });
          S.pals = [0, 1, 2].map(i => man(who.kit, who.men[i], { lod: 0, seed: i + 3, tall: [1.02, 0.96, 1][i], wide: [1, 1.06, 0.96][i], extra: galon(['adjudant', 'sergent', 'caporal'][i]), dress: ranked(theirs ? ['leutnant', 'ober', 'leutnant'][i] : ['first', 'captain', 'second'][i], i ? 'cuff' : 'strap') }));
          S.crew = [0, 1].map(i => man(who.crew, who.men[3 + i], { seed: i + 7, tall: [0.97, 1.03][i], wide: [1.06, 1][i] }));
          if (beats.includes('tender')) S.car1 = S.car(theirs ? 'german' : 'crossley');
          if (beats.includes('chairs')) {
            const seats = [0, 1, 2, 3, 4].map(i => S.thing(on(S, 150 + i * 1.25, 2 + [0, 0.3, -0.1, 0.4, 0.1][i]), PI - sunward(S) + [0.1, -0.15, 0.05, 0.3, -0.1][i], GEAR.chair));
            S.chairs = [...seats, S.thing(on(S, 152.6, 3.3), 0.3, GEAR.table)];
          }
          if (beats.includes('grave')) S.cross = S.thing(on(S, -77.6, 0), 0, cross);
        },
        shots: beats.map((k, i) => {
          const b = BEATS[k];
          return {
            len: max(b.least, reading(texts[i] || '')),
            text: texts[i] || '',
            into: i ? 0.35 : 0.9,
            out: i === beats.length - 1 ? 1.2 : 0.35,
            begin(S) {
              if (S.car1) S.car1.visible = k === 'tender';
              if (S.cross) S.cross.visible = k === 'grave';
              for (const o of S.chairs || []) o.visible = k === 'chairs';
              b.begin(S);
            },
            pre: b.pre,
            step: b.step,
            view: b.view,
          };
        }),
        music: what === 'arrival' ? 'film_dawn' : what !== 'end' ? tune : alive ? 'film_evening' : 'lost',
      },
    ],
  };
}

// For the tests: a scene by its name, campaign/part. part: arrival, end, dead, or the number of the part
export async function scene(name, campaigns) {
  const [id, what] = name.split('/');
  campaigns ||= { sixty: (await import('./campaign.js')).SIXTY, jasta: (await import('./jasta.js')).JASTA, lafayette: (await import('./lafayette.js')).LAFAYETTE, fa62: (await import('./douai.js')).DOUAI, sq24: (await import('./hawker.js')).HAWKER, circus: (await import('./circus.js')).CIRCUS, n23: (await import('./n23.js')).N23 };
  const C = campaigns[id],
    k = /^\d+$/.test(what) ? +what : what === 'dead' ? 'end' : what,
    day = typeof k === 'number' ? C.missions.findIndex(m => m.id === C.parts[k].start) : k === 'end' ? C.missions.length - 1 : 0;
  return story(C, k, { ride: C.missions[day].ride || C.type, livery: id === 'jasta' ? 'me_white' : id === 'circus' ? 'circus_white' : C.mark || '', date: C.missions[day].date, alive: what !== 'dead' });
}
