// Short story scenes, played live like the opening film: how you arrive, one before each new part of a campaign, and how it ends.
// The words between the parts are the campaign's own (later60.js, later11.js, lafayette.js), and their sources are listed there. What is seen is staged for the game: no man in it is a real person. docs/film.md
import { Act, V, ease, going, shake } from './cinema.js';
import { beside, straight } from './flight-paths.js';
import { BADGE, cast } from './awards.js';
import { FIELDS } from './country.js';
import { brevet } from './french.js';
import { stars, wings } from './medals.js';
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
      shake(S.me, S.chief, ease((s - 0.2) / 0.8) * (1 - ease((s - 3.6) / 0.8)), s - 0.9, s);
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
};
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
 * o: { ride: the aircraft, livery: your colours, date: of the day, alive: for the end, boss: you command them, tune: the music between the parts }
 */
export function story(C, what, { ride = C.type, livery = '', date = '', alive = true, boss = false, tune = 'theme' } = {}) {
  const theirs = C.side === 'C',
    french = C.id === 'lafayette' || !!C.french,
    base = FIELDS[C.base] ? C.base : theirs ? 'brayelle' : 'filescamp',
    f = FIELDS[base],
    part = typeof what === 'number' ? C.parts[what] : null,
    type = TYPES[ride] ? ride : C.type,
    who = cast(theirs, french),
    month = MONTHS.find(m => (part?.when || date).includes(m)) || 'April',
    light = lightOf(month),
    place = C.field || NAME[base];
  let beats, texts;
  if (what === 'arrival') {
    beats = ['tender', 'hand', 'yours'];
    texts = [`${place}. ${C.name}.`, boss ? 'You are the new commander. They have had others before you.' : 'You are the new man. There is a bed free. Nobody says whose it was.', `${an(TYPES[type].name)} ${TYPES[type].name.replace(/ \(.*/, '')}. From today she is yours.`];
  } else if (what === 'end') {
    beats = alive ? ['chairs', 'away'] : ['grave', 'chairs'];
    texts = alive ? ['There were more of you when you came.', C.end ? `${C.end}.` : 'You came through.'] : ['Somebody else will have your bed.', 'The war goes on without you.'];
  } else {
    beats = PICK[`${C.id}/${part.start}`] || ['wait', 'walk', 'fly'];
    texts = share(part.text, beats.length);
    beats = beats.slice(0, texts.length);
  }
  const red = C.id === 'jasta',
    others = what === 'arrival' && red && ride === 'albatros_d3' ? ['baron', 'wolff', 'lothar'] : Array(3).fill(red ? (ride === 'albatros_d3' || ride === 'albatros' ? 'plain' : '') : C.mark || '');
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
          const badge = g => (french ? brevet(g) : wings(g, ...BADGE[theirs ? 'C' : 'A'])),
            galon = r => (french ? [`galon_${r}`] : []),
            man = (kit, face, o = {}) => S.man(kit, face, on(S, 165, 0), 0, o);
          S.me = man(who.kit, who.me, { lod: 0, seed: 1, extra: galon('caporal'), dress: badge });
          S.chief = man(who.kit, who.co, {
            lod: 0,
            seed: 2,
            tall: theirs ? 0.975 : 1,
            extra: galon('captain'),
            dress(g) {
              badge(g);
              if (!theirs && !french) for (const side of [1, -1]) stars(g, side, 3);
            },
          });
          S.pals = [0, 1, 2].map(i => man(who.kit, who.men[i], { lod: 0, seed: i + 3, tall: [1.02, 0.96, 1][i], wide: [1, 1.06, 0.96][i], extra: galon(['adjudant', 'sergent', 'caporal'][i]), dress: badge }));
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
  campaigns ||= { sixty: (await import('./campaign.js')).SIXTY, jasta: (await import('./jasta.js')).JASTA, lafayette: (await import('./lafayette.js')).LAFAYETTE };
  const C = campaigns[id],
    k = /^\d+$/.test(what) ? +what : what === 'dead' ? 'end' : what,
    day = typeof k === 'number' ? C.missions.findIndex(m => m.id === C.parts[k].start) : k === 'end' ? C.missions.length - 1 : 0;
  return story(C, k, { ride: C.missions[day].ride || C.type, livery: id === 'jasta' ? 'me_white' : C.mark || '', date: C.missions[day].date, alive: what !== 'dead' });
}
