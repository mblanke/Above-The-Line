// April 1917 with 60 Squadron. Every mission says how much of it is history.
//   documented    the event is in the squadron's own history
//   reconstructed people and losses from loss records; the flying is ours
//   generated     typical work of that month, not a recorded flight
import { LADDER, grade, jobs, promote, ready, start, title } from './ranks.js';
import { Battle, Balloon, air, own, front, ground, dist } from './battle.js';
import { town } from './country.js';
import { Weather } from './weather.js';
import { SUN } from './tactics.js';
import { full, named } from './named.js';
import { TYPES } from './sim.js';
import { hone } from './level.js';
import { LATER_60, PARTS_60, SKILL_60, SOURCES_60 } from './later60.js';
import { COMMAND, hurt } from './command.js';
import { Meetings } from './rivals.js';
const have = t => (TYPES[t] ? t : 'albatros'); // an aircraft not built yet is flown as the Albatros D.V

export const SOURCES = {
  scott: ['Scott, Sixty Squadron R.A.F. (1920)', 'https://www.gutenberg.org/files/47416/old/47416-h/47416-h.htm'],
  losses: ['Loss records, airwar19141918', 'https://airwar19141918.wordpress.com/tag/60-squadron-rfc/'],
  mvr: ['Richthofen victory list', 'https://en.wikipedia.org/wiki/List_of_aerial_victories_of_Manfred_von_Richthofen'],
  arras: ['Bloody April', 'https://en.wikipedia.org/wiki/Bloody_April'],
};
const A = 'A',
  C = 'C',
  N = 'nieuport',
  D3 = 'albatros_d3';
const E = (n, off) => front(n) + off; // a point so many metres east of the lines
const see = name => {
  const [n, e] = town(name);
  return [n + 8600, e - front(n)];
}; // a real village, as [north of the sector, east of the lines]
const VEE = [
  [0, 0, 0],
  [-45, -40, -8],
  [-45, 40, -8],
  [-90, -80, -16],
  [-90, 80, -16],
  [-135, 0, -24],
  [-135, 80, -24],
  [-135, -80, -24],
];

export const MISSIONS = [
  {
    id: 'fires',
    n: -8600,
    where: 'Neuville-Vitasse and Héninel',
    date: '30 March 1917',
    title: 'Fires behind the line',
    tag: 'documented',
    job: 'look',
    wind: 5,
    sky: 'clear',
    flight: ['Binnie', 'Cock'],
    lead: 'Binnie',
    points: [see('Neuville-Vitasse'), see('Héninel')],
    foes: [
      ['dfw', '', 0.3, 'recon'],
      [D3, '', 0.35],
    ],
    foeAt: [-900, 3000],
    brief:
      'First clear morning in days. Patrols report smoke all along the enemy side. Follow Binnie over the lines, pass close to Neuville-Vitasse and Héninel, and come home with what you saw. If you meet a two-seater, it is doing the same job as you: stop it.',
    fact: 'The first patrol to land that day reported 30 to 40 fires east of the Arras to Albert sector, with villages 10 to 15 miles back burning. The enemy was falling back to the Hindenburg Line.',
    src: ['scott'],
  },
  {
    id: 'bower',
    n: -2300,
    where: 'the Scarpe, east of Arras',
    date: '2 April 1917',
    title: 'Six scouts, strong west wind',
    tag: 'reconstructed',
    job: 'patrol',
    wind: 14,
    sky: 'cloud',
    flight: ['Bower', 'Williams', 'Hall', 'Smart'],
    lead: 'Bower',
    points: [[300, 2300]],
    foes: [
      [D3, 'Bernert', 0.8],
      [D3, '', 0.5],
      [D3, '', 0.4],
      [D3, '', 0.4],
    ],
    foeAt: [400, 2900],
    brief:
      'Offensive patrol, five machines, led by Bower. The wind is strong from the west: it will carry you deep and you will have to fight it all the way back. Drive off what you meet, and turn for home while you still have height.',
    fact: 'Frank Bower chased six scouts east in a strong westerly wind and was shot through the stomach. He flew back, landed his machine and died the next day. Vaughan Williams was also killed that day; the loss records credit Bernert of Jasta 2.',
    src: ['scott', 'losses'],
  },
  {
    id: 'corps',
    n: 3700,
    where: 'Thélus and Farbus',
    date: '5 April 1917',
    title: 'Look after the B.E.s',
    tag: 'generated',
    job: 'escort',
    wind: 6,
    sky: 'clear',
    flight: ['Knowles', 'Hervey', 'Townesend'],
    lead: 'Knowles',
    points: [
      [900, 700],
      [-1100, 800],
    ],
    wards: 2,
    foes: [
      [D3, '', 0.6],
      [D3, '', 0.5],
      [D3, 'Festner', 0.75],
    ],
    foeAt: [0, 2900],
    brief:
      'The air battle for Arras starts today. Two B.E.2s are photographing the trenches at walking pace, and every gunner on the ground depends on their pictures. Stay close. At least one must get home.',
    fact: "The British air offensive opened on 5 April, four days before the infantry went in. Townesend of 60 Squadron was lost that day. Escorting slow two-seaters was the squadron's bread and butter.",
    src: ['arras', 'scott'],
  },
  {
    id: 'superior',
    n: -8300,
    where: 'Mercatel, south of Arras',
    date: '7 April 1917',
    title: 'A much superior force',
    tag: 'reconstructed',
    job: 'patrol',
    wind: 8,
    sky: 'cloud',
    flight: ['Knowles', 'Hall', 'Smart', 'Hervey'],
    lead: 'Knowles',
    points: [[-300, 1300]],
    foes: [
      [D3, 'Richthofen', 0.95],
      [D3, 'Wolff', 0.8],
      [D3, 'Schäfer', 0.7],
      [D3, '', 0.4],
    ],
    foeAt: [-200, 2600],
    high: 250,
    brief:
      'Evening patrol. Red machines have been seen every day this week, always above and always together. If they come down on you, turn into them. You will not outrun an Albatros, but you can out-turn one.',
    fact: "Two flights were jumped by Jasta 11 near Mercatel. Hall and Smart were killed, Knowles was taken prisoner, and Hervey got back with his machine shot to pieces. Smart is on Richthofen's list as number 37, though at least one historian thinks another pilot shot him down.",
    src: ['scott', 'losses', 'mvr'],
  },
  {
    id: 'gasbag',
    n: 4600,
    where: 'Vimy',
    date: '8 April 1917',
    title: 'Put out their eyes',
    tag: 'generated',
    job: 'balloon',
    wind: 6,
    sky: 'cloud',
    flight: ['Molesworth', 'Ross'],
    lead: 'Molesworth',
    points: [[500, 1500]],
    balloons: [
      [500, 1500, 900],
      [-900, 1700, 850],
    ],
    foes: [
      [D3, '', 0.35],
      [D3, '', 0.3],
    ],
    foeAt: [-700, 3400],
    late: true,
    brief:
      'The infantry attacks tomorrow, and two balloons are watching every move they make. Your drums are loaded with incendiary. Go in fast, hold your fire until it fills the ring, and do not follow it down: every gun for a mile is laid on that spot.',
    fact: "Bishop, Ross, Molesworth and Penny did much of the squadron's balloon work that spring. Molesworth wrote home about setting one on fire and damaging another, through gunfire that reached up to 5,000 feet.",
    src: ['scott'],
  },
  {
    id: 'aflight',
    n: 6000,
    where: 'Méricourt and Bois-Bernard',
    date: '14 April 1917',
    title: 'A Flight',
    tag: 'reconstructed',
    job: 'patrol',
    wind: 7,
    sky: 'clear',
    flight: ['Binnie', 'Cock', 'Chapman', 'Russell', 'Young'],
    lead: 'Binnie',
    points: [[600, 2100]],
    foes: [
      [D3, 'Richthofen', 0.97],
      [D3, 'Wolff', 0.92],
      [D3, 'Lothar v. Richthofen', 0.85],
      [D3, 'Festner', 0.82],
      [D3, '', 0.6],
    ],
    foeAt: [500, 2900],
    high: 80,
    brief:
      'Six machines to the Douai side, past Méricourt, Binnie leading. You have the sixth place. This is their front door, and they know our times as well as we do. Stay with the flight. A man on his own out there does not last.',
    fact: "Six went out and one came back. Cock was killed and Chapman died of his wounds. Russell and Binnie were taken prisoner; Binnie lost an arm. All four fell to Jasta 11, and Russell was Richthofen's 44th.",
    src: ['scott', 'losses', 'mvr'],
  },
  {
    id: 'bflight',
    n: 1200,
    where: 'Bailleul and Oppy',
    date: '15 April 1917',
    title: 'B Flight',
    tag: 'reconstructed',
    job: 'patrol',
    wind: 7,
    sky: 'cloud',
    flight: ['Milot', 'Hervey', 'Penny', 'Molesworth'],
    lead: 'Molesworth',
    points: [[-700, 1700]],
    foes: [
      [D3, '', 0.75],
      [D3, '', 0.6],
      [D3, '', 0.55],
      [D3, '', 0.5],
    ],
    foeAt: [-800, 2700],
    archie: 0.45,
    brief:
      "Yesterday's empty chairs have not been filled. The job is the same. The anti-aircraft guns have been good this week, so change height and heading and never fly straight for long.",
    fact: 'Milot, a French-Canadian major, was killed. Hervey was brought down by anti-aircraft fire and captured. We know B Flight sent five; the squadron history does not name the others, so Penny and Molesworth are our guess.',
    src: ['scott'],
  },
  {
    id: 'cflight',
    n: 1300,
    where: 'Bailleul and Gavrelle',
    date: '16 April 1917',
    title: 'C Flight',
    tag: 'reconstructed',
    job: 'escort',
    wind: 8,
    sky: 'cloud',
    flight: ['Pidcock', 'Leckie', 'Kimbell', 'Robertson', 'Langwill', 'Elliott'],
    lead: 'Pidcock',
    points: [[200, 1100]],
    wards: 1,
    foes: [
      [D3, 'Wolff', 0.93],
      [D3, 'Lothar v. Richthofen', 0.87],
      [D3, 'Festner', 0.82],
      [D3, '', 0.6],
      [D3, '', 0.55],
    ],
    foeAt: [300, 2300],
    high: 300,
    brief:
      'A lone B.E.2 is in trouble over the lines and you are the nearest help. Pidcock is leading. Several of these men have been here a week. Get between them and it.',
    fact: "Jasta 11 caught C Flight as it went to help a B.E.2. Kimbell, Robertson, Langwill and Elliott were killed. That made ten of the squadron's eighteen pilots in three days. Accounts differ on who got back: Scott says only Young, the loss records say Pidcock and Leckie.",
    src: ['scott', 'losses'],
  },
  {
    id: 'paris',
    n: -2600,
    where: 'Saint-Laurent-Blangy',
    date: 'Late April 1917',
    title: 'New machines from Paris',
    tag: 'reconstructed',
    job: 'intercept',
    wind: 5,
    sky: 'clear',
    flight: ['Penny', 'Ross'],
    lead: 'Penny',
    points: [[300, -300]],
    weak: true,
    foes: [
      ['dfw', '', 0.5, 'recon'],
      ['dfw', '', 0.45, 'recon'],
      [D3, '', 0.35],
    ],
    foeAt: [500, 1500],
    brief:
      "Replacement Nieuports have arrived, and so have replacement pilots. Two enemy two-seaters are over our own trenches. Go and get them, but fly this new machine gently. Caffyn's wings folded on the practice range. Nobody yet knows why.",
    fact: "The replacement machines had been built with badly seasoned wood, and screws had split the spars. Caffyn was killed, Ross was badly hurt, and Penny's lower wing came off in the air, though he landed. Headquarters was told and the fault was put right.",
    src: ['scott'],
  },
  {
    id: 'clark',
    n: -1500,
    where: 'Fampoux and the Scarpe',
    date: '30 April 1917',
    title: 'The last day of April',
    tag: 'documented',
    job: 'balloon',
    wind: 6,
    sky: 'clear',
    flight: ['Clark', 'Young'],
    lead: 'Clark',
    points: [[-500, 2200]],
    balloons: [[-500, 2200, 900]],
    foes: [
      [D3, '', 0.8],
      [D3, '', 0.7],
      [D3, '', 0.6],
    ],
    foeAt: [-300, 3600],
    late: true,
    brief:
      'One more balloon. Clark goes with you. It is what comes afterwards that kills people: you will be low, alone and out of breath, and they will have seen the smoke.',
    fact: 'R. B. Clark, an Australian, was caught by three scouts after attacking a balloon. His tank was hit and he crashed near Arras. Men pulled him from the wreck, but he died in hospital.',
    src: ['scott'],
  },
];
// Put each mission over the part of the front it belongs to. 7 April (Mercatel), 14 April (south of Bois-Bernard) and 16 April (Bailleul to Gavrelle) come
// from the places on Richthofen's victory list; the other sectors are our choice, because the squadron history does not say.
for (const m of MISSIONS) {
  const up = q => [q[0] + m.n, ...q.slice(1)];
  m.points = m.points.map(up);
  m.foeAt = up(m.foeAt);
  if (m.balloons) m.balloons = m.balloons.map(up);
}
export const ROSTER = [
  'Scott',
  'Binnie',
  'Bishop',
  'Molesworth',
  'Knowles',
  'Pidcock',
  'Bower',
  'Hall',
  'Smart',
  'Williams',
  'Townesend',
  'Hervey',
  'Cock',
  'Chapman',
  'Russell',
  'Young',
  'Milot',
  'Penny',
  'Ross',
  'Leckie',
  'Kimbell',
  'Robertson',
  'Langwill',
  'Elliott',
  'Clark',
];

const SKILLS = { Binnie: 0.7, Molesworth: 0.7, Knowles: 0.6, Pidcock: 0.65, Bower: 0.6, Hervey: 0.55, Young: 0.5, Penny: 0.55, Ross: 0.55 };
const HITS = [20, 30],
  TURNS = 0.9,
  CHASE = 60,
  COME = 1100;
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export class Mission {
  // plan: what a leader decided in the office, see command.js. war: the campaign it belongs to. side A flies from the west, C from the east; `dir` is the way to the enemy
  constructor(def, rand = Math.random, lost = {}, captain = false, ease = 1, war = SIXTY, mark = '', plan = null) {
    const S = (this.side = war.side),
      X = (this.foe = S === 'A' ? C : A),
      dir = (this.dir = S === 'A' ? 1 : -1),
      ride = have(def.ride || war.type),
      SKILL = { ...war.skill, ...plan?.skill },
      above = { low: -450, high: 450 }[plan?.height] || 0;
    this.above = above;
    this.def = def;
    this.war = war;
    this.ease = ease;
    const B = (this.b = new Battle(rand)),
      n0 = def.points[0][0];
    air.wind = [0, def.wind || 0];
    this.stage = 0;
    this.home = false;
    this.done = null;
    this.lostWards = 0;
    this.timer = 0;
    this.late = def.late ? 1e9 : 0;
    if (def.archie) B.wild = def.archie;
    B.weather = new Weather(def);
    B.sun = def.hour && !SUN[def.hour] ? null : SUN[def.hour] || SUN.morning; // no glare to hide in before sunrise, after sunset or at night
    // the way there, when a commander has drawn one (planning.js): turning points before the target, the first one where the flight begins
    const drawn = plan?.way || def.way || null;
    this.way = drawn ? drawn.slice(1).map(p => [p[0], E(p[0], p[1]), 1300 + above]) : [];
    this.extra = drawn ? this.detour(drawn, def.points[0]) : 0;
    this.log = plan || def.planned ? { packs: [], there: 0, first: null, dry: false } : null;
    if (def.charted) B.charted = true;
    const start = drawn
        ? [drawn[0][0], E(...drawn[0]), (S === 'A' ? 1250 : 1500) + above]
        : S === 'A'
          ? [n0 - 500, E(n0, def.from ?? -1900), 1250 + above]
          : [n0 + 400, E(n0, def.points[0][1] + (def.run || 2900)), 1500 + above],
      next = this.way[0] || [n0, E(...def.points[0])],
      hd = drawn ? Math.atan2(next[1] - start[1], next[0] - start[0]) : S === 'A' ? Math.PI / 2 + 0.15 : -Math.PI / 2 - 0.1,
      men = plan ? plan.men.filter(m => !lost[m]) : def.flight.filter(m => !lost[m]),
      route = def.points.map(p => [p[0], E(p[0], p[1]), (def.job === 'balloon' ? 1150 : 1300) + above]);
    this.men = men;
    this.gaps = def.flight.filter(m => lost[m]);
    if (above > 0) B.wild = 0.75;
    const slot = i => {
      const s = VEE[i];
      if (drawn)
        return [
          start[0] + s[0] * Math.cos(hd) - s[1] * Math.sin(hd),
          start[1] + s[0] * Math.sin(hd) + s[1] * Math.cos(hd),
          start[2] - s[2],
        ];
      return [start[0] - s[1] * dir, start[1] + s[0] * dir, start[2] - s[2]];
    };
    let lead = null;
    const order = [def.lead, ...men.filter(m => m !== def.lead)].filter(m => men.includes(m));
    this.leads = !order.length;
    order.forEach((m, i) => {
      const a = B.add({
        type: ride,
        side: S,
        pilot: m,
        livery: def.livery?.[m] || war.livery?.[m],
        skill: SKILL[m] || 0.42,
        at: slot(i),
        heading: hd,
        lead,
        slot: VEE[i],
        route: i ? [] : [...this.way, ...route].map(p => [p[0] + 100, p[1], p[2] + 45]),
        weak: def.weak ? 0.5 + rand() * 0.4 : 0,
      });
      if (!i) lead = a;
    });
    this.lead = lead;
    this.me = B.add({
      type: ride,
      side: S,
      player: true,
      pilot: 'You',
      livery: mark,
      at: slot(order.length),
      heading: hd,
      weak: def.weak ? 0.78 + rand() * 0.12 : 0,
    });
    // one gun, up to Normal: what stands or hangs still falls to half the rounds, or a beginner is at it for a quarter of an hour
    this.me.single = ease <= 1 && this.me.t.gun?.n === 1 && !this.me.t.top;
    if (captain) {
      this.lead = this.me;
      B.brains.forEach((b, i) => {
        b.lead = this.me;
        b.route = [];
        b.slot = VEE[i + 1];
      });
    }
    if (plan?.orders) for (const b of B.brains) b.sees = { close: 650, usual: 1500, free: 2800 }[plan.orders];
    if (def.wards)
      for (let i = 0; i < def.wards; i++) {
        const p = def.points[0],
          along = drawn && def.planned; // on a plan of yours the slow machines come the way you drew
        B.add({
          type: have((def.ward || war.ward)[0]),
          side: S,
          pilot: (def.ward || war.ward)[1],
          livery: def.wardLivery || '',
          job: 'ward',
          skill: 0.3,
          at: along
            ? [start[0] + Math.cos(hd) * 500 + i * 160, start[1] + Math.sin(hd) * 500, 1050]
            : [p[0] + i * 160, E(p[0], p[1] - 500 * dir), 1050],
          heading: along ? hd : 1.6 * dir,
          kmh: 112,
          route: [
            ...(along ? this.way.map(q => [q[0] + i * 160, q[1], 1050]) : []),
            ...def.points.map(q => [q[0] + i * 160, E(q[0], q[1]), 1050]),
            ...def.points
              .slice()
              .reverse()
              .map(q => [q[0] + i * 160, E(q[0], q[1] - 400 * dir), 1050]),
          ],
        });
      }
    for (const [x, e, h] of def.balloons || []) B.balloons.push(new Balloon(x, E(x, e), h, X));
    if (!this.late) this.enemies();
    for (const q of def.packs || []) this.pack(q);
    this.meetings = new Meetings(this);
    this.goals = def.job === 'look' || def.job === 'strafe' ? route.map(p => ({ at: p, seen: false, hits: 0 })) : [];
  }
  // near: the place they come to. Those who turn up late come from their own side, but never from so far off that you are home before they reach you
  enemies(near) {
    const d = this.def,
      B = this.b,
      dir = this.dir,
      packs = {},
      from = [d.foeAt[0], E(d.foeAt[0], d.foeAt[1])],
      far = near ? dist2(near, from) : 0;
    if (far > COME) from.forEach((k, i) => (from[i] = near[i] + ((k - near[i]) * COME) / far));
    let row = {};
    d.foes.forEach(([type, pilot, skill, job, who], n) => {
      const key = d.form && job ? 'form' : job ? 'alone' + n : 'pack',
        i = d.form ? (row[key] = (row[key] ?? -1) + 1) : n,
        lead = key[0] === 'a' ? null : packs[key],
        s = VEE[i % 8],
        h = key === 'pack' && d.form ? [260, 330] : [0, 0],
        at = [from[0] + s[1] * dir + h[0], from[1] - s[0] * dir, (job ? 1250 : 1450) + (d.high || 0) + (h[1] && !d.high ? 200 : 0)];
      const a = B.add({
        type: have(type),
        side: this.foe,
        livery: who?.livery || d.foeLivery,
        habits: who?.habits,
        pilot,
        skill: hone(skill, this.ease),
        job: job || 'fight',
        at,
        heading: (-Math.PI / 2) * dir,
        lead: d.form ? lead : job ? null : lead,
        slot: s,
        sees: Math.min(this.def.sees || 2600, this.above < 0 ? 1500 : 2600),
        route: [
          [
            near ? near[0] : d.points[0][0],
            near
              ? near[1]
              : d.form
                ? E(d.points[0][0], d.points[0][1] + 700)
                : E(d.points[0][0], job ? -900 : dir > 0 ? Math.min(500, d.points[0][1] + 700) : 500),
            at[2],
          ],
          [...from, at[2]],
        ],
      });
      // five or six rear guns at once are more than one man on Normal can fly into: the more of them, the wider each one shoots (for play)
      if (a.t.gunner && this.ease <= 1)
        a.wild = 1 + 0.2 * Math.max(0, d.foes.filter(q => have(q[0]) && TYPES[have(q[0])].gunner).length - 2);
      if (who) {
        a.who = who; // one of those who know you, see rivals.js
        a.brain.grudge = this.me;
      }
      packs[key] ||= a;
    });
  }
  // How much longer the drawn way is than the usual one, in seconds
  detour(way, to) {
    const pts = [...way, to].map(p => [p[0], E(p[0], p[1])]);
    let long = 0;
    for (let i = 1; i < pts.length; i++) long += dist2(pts[i - 1], pts[i]);
    return Math.max(0, long - Math.abs(to[1] - way[0][1])) / 38;
  }
  // An enemy patrol on its own piece of sky, up and down, whether you come or not
  pack({ at: [n, off], foes, high = 0, told }) {
    const B = this.b,
      h = 1450 + high,
      mine = [];
    let lead = null;
    foes.forEach(([type, pilot, skill], i) => {
      const a = B.add({
        type: have(type),
        side: this.foe,
        livery: this.def.foeLivery,
        pilot,
        skill: hone(skill, this.ease),
        job: 'fight',
        at: [n + VEE[i][1], E(n, off) - VEE[i][0] * this.dir, h],
        heading: (-Math.PI / 2) * this.dir,
        lead,
        slot: VEE[i],
        sees: Math.min(this.def.sees || 2600, this.above < 0 ? 1500 : 2600),
        route: [
          [n + 1100, E(n + 1100, off), h],
          [n - 1100, E(n - 1100, off), h],
        ],
      });
      a.roams = true;
      lead ||= a;
      mine.push(a);
    });
    this.log?.packs.push({ told, wait: this.def.packs.find(q => q.at[0] === n && q.at[1] === off)?.wait, met: false, mine });
  }
  // What the plan led to, for the page afterwards
  watch() {
    const { me, log, b } = this;
    if (!log || me.out) return;
    const goal = this.def.balloons?.[0] || this.def.points[0];
    if (!log.there && Math.hypot(me.pos[0] - goal[0], me.pos[1] - E(goal[0], goal[1])) < 1200) log.there = b.t;
    for (const f of b.planes) {
      if (f.side !== this.foe || f.out || f.job !== 'fight' || dist(f.pos, me.pos) > 1100) continue;
      log.first ||= { up: me.alt - f.alt, t: b.t };
      const q = log.packs.find(q => q.mine.includes(f));
      if (q) q.met = true;
    }
  }
  // A two-seater that has been hit hard goes home, and its work is not done: that counts as stopped, as well as one that fell. TURNS: how much of it is gone, all parts added up
  turnBack() {
    for (const f of this.prey) {
      if (f.out || f.turned || !f.lastHit || f.lastHit.side !== this.side) continue;
      if (Object.values(f.hp).reduce((s, h) => s + 1 - Math.max(0, h), 0) < TURNS) continue;
      f.turned = true;
      f.brain.route = [[f.pos[0], f.pos[1] + 9000 * this.dir, Math.max(500, f.alt - 150)]];
      this.b.events.push({ kind: 'word', text: 'He has had enough. One of them is going home.' });
    }
  }
  // They do not chase you all the way home. From a minute after the work is done one after the other turns back, the farthest first. On Hard and Brutal they stay
  letGo(T) {
    if (T < (this.homeAt ??= T) + CHASE + 12 * (this.gave || 0)) return;
    const me = this.me,
      f = this.foesLeft.filter(f => f.job === 'fight' && !f.brain.quit).sort((a, b) => dist(b.pos, me.pos) - dist(a.pos, me.pos))[0];
    if (!f) return;
    this.gave = (this.gave || 0) + 1;
    f.brain.quit = true;
    f.brain.foe = null;
  }
  get foesLeft() {
    return this.b.planes.filter(p => p.side === this.foe && !p.out);
  }
  get prey() {
    return this.b.planes.filter(p => p.side === this.foe && p.job === 'recon');
  }
  get wards() {
    return this.b.planes.filter(p => p.job === 'ward');
  }
  // The day's work is done and nobody is near: the player may leave out the long way back. A fight drifts, and home can be 7 km off
  get clear() {
    const { me, b } = this;
    return (
      this.home &&
      !this.done &&
      !me.out &&
      !me.crashed &&
      !me.broken &&
      !me.fire &&
      !me.spin &&
      me.alt - ground(me.pos[0], me.pos[1]) > 40 &&
      !this.foesLeft.some(f => dist(f.pos, me.pos) < 1800) &&
      !b.guns.list.some(q => q.by.side === this.foe && dist(q.p, me.pos) < 400)
    );
  }
  // What the player should do now, in a few words
  get order() {
    if (this.home)
      return own(this.me.pos, this.side)
        ? `On your own side. Keep going ${this.side === 'A' ? 'west' : 'east'} until they turn back`
        : `Go home: fly ${this.side === 'A' ? 'west' : 'east'}, across the lines`;
    if (this.way.length) return 'Fly the way you planned';
    if (this.def.call)
      return (
        this.def.call +
        (this.def.job === 'strafe'
          ? `: ${this.goals.reduce((s, g) => s + Math.min(this.need, g.hits), 0)} of ${this.need} rounds home`
          : '')
      );
    const j = this.def.job,
      n = this.goals.filter(g => !g.seen).length;
    return j === 'look'
      ? `Fly close to the marked ${n > 1 ? 'villages' : 'village'}`
      : j === 'strafe'
        ? 'Fire into the smoke'
        : j === 'balloon'
          ? 'Burn the balloon'
          : j === 'escort'
            ? 'Keep the B.E.s alive'
            : j === 'intercept'
              ? 'Stop the two-seaters'
              : 'Patrol the far side of the lines';
  }
  get target() {
    const p = this.me.pos;
    if (this.home) {
      const f = front(p[0]),
        in1 = (f - p[1]) * this.dir > 1000;
      return [p[0], f - (in1 ? 3000 : 1300) * this.dir, p[2]];
    }
    if (this.way.length) return [this.way[0][0], this.way[0][1], -this.way[0][2]];
    const g = this.goals.find(g => !g.seen);
    if (g) return [g.at[0], g.at[1], -g.at[2]];
    const q = this.b.balloons.find(q => !q.out);
    if (q) return q.pos;
    if (this.def.job === 'escort') return this.wards.find(w => !w.out)?.pos;
    if (this.def.job === 'intercept') {
      const f = this.prey.find(f => !f.out && !f.turned) || this.prey.find(f => !f.out);
      if (f) return f.pos;
    }
    const r = this.def.points[0];
    return [r[0], E(r[0], r[1]), -1300];
  }
  step(dt) {
    const { b, me, def } = this;
    b.step(dt);
    const T = b.t;
    if (this.done) return;
    this.meetings.step(dt);
    if (this.log && (this.peek = (this.peek || 0) - dt) < 0) {
      this.peek = 0.5;
      this.watch();
    }
    if (this.way.length) {
      const [p, q] = [this.way[0], this.way[1] || [def.points[0][0], E(...def.points[0])]];
      if (dist2(me.pos, p) < 650 || dist2(me.pos, q) < dist2(p, q) * 0.9) this.way.shift(); // there, or past it
    }
    def.act?.(this, dt); // a day with a story of its own, see circus.js
    if (this.late > 1e8 && this.goals.some(g => g.hits > this.need / 4)) this.late = T + 4;
    if (this.late && b.balloons.some(q => q.winch || q.burning) && this.late > 1e8) this.late = T + 14;
    if (this.late && T > this.late) {
      this.late = 0;
      this.enemies(me.pos);
      b.events.push({ kind: 'scouts' });
    }
    if (def.job === 'strafe') this.strafe();
    else
      for (const g of this.goals)
        if (!g.seen && Math.hypot(me.pos[0] - g.at[0], me.pos[1] - g.at[1]) < 520) {
          g.seen = true;
          b.events.push({ kind: 'seen' });
        }
    const dir = this.dir,
      over = !own(me.pos, this.side);
    if (over) this.timer += dt;
    const j = def.job,
      more = this.extra,
      fighters = this.foesLeft.filter(f => f.job === 'fight' && !f.brain.quit && (!f.roams || dist(f.pos, me.pos) < 2200)); // a patrol far off is none of your business
    if (j === 'intercept') this.turnBack();
    if (j === 'intercept' && !this.home && this.lead?.brain && this.lead !== me && !this.lead.brain.foe) {
      const f = this.prey.find(f => !f.out && !f.turned);
      if (f && T > 40) this.lead.brain.route = [[f.pos[0], f.pos[1], Math.max(500, f.alt + 40)]];
    } // the leader goes after them again
    if (!this.home) {
      if (j === 'look' || j === 'strafe') this.home = this.goals.every(g => g.seen);
      else if (j === 'balloon') {
        this.home = b.balloons.some(q => q.burning) && (b.balloons.every(q => q.burning) || T > 260);
      } else if (j === 'intercept')
        this.home =
          this.prey.every(
            f =>
              f.out ||
              f.turned ||
              ((f.pos[1] - E(f.pos[0], dir > 0 ? Math.max(2600, def.points[0][1] + 2600) : -2600)) * dir > 0 && T > 60),
          ) || T > (this.def.until || 560) + more;
      else if (j === 'escort') this.home = (!fighters.length && T > 60 + more) || T > 270 + more;
      else this.home = (b.met && !fighters.length && !this.way.length) || this.timer > 170 + more || T > 330 + more;
      if (!this.home && def.petrol && T > def.petrol) {
        this.home = true;
        this.log.dry = true;
        b.events.push({ kind: 'petrol' });
      }
      if (this.home) {
        this.homeAt = T;
        b.events.push({ kind: 'home' });
        for (const x of b.brains) {
          if (x.ac.side === this.side) {
            x.route = [[x.ac.pos[0], dir > 0 ? front(x.ac.pos[0]) - 4000 : Math.max(x.ac.pos[1] + 5000, front(x.ac.pos[0]) + 4000), 900]];
            x.goHome = true;
          }
        }
        for (const w of this.wards) w.brain.route = [[w.pos[0], front(w.pos[0]) - 4500 * dir, 900]];
      }
    }
    if (this.home && this.ease <= 1) this.letGo(T);
    if (me.crashed) {
      this.wait = (this.wait || 0) + dt;
      if (this.wait > 3) this.finish();
    } else if (
      this.home &&
      own(me.pos, this.side) &&
      (front(me.pos[0]) - me.pos[1]) * dir > 1000 &&
      !me.out &&
      !this.foesLeft.some(f => dist(f.pos, me.pos) < 900)
    ) {
      this.wait = (this.wait || 0) + dt;
      if (this.wait > (dir > 0 ? 1.5 : 6)) this.finish();
    } else if (this.home && !me.out && dir > 0 && me.pos[1] < front(me.pos[0]) - 2600)
      this.finish(); // well inside our side: they won't follow
    else if (T > 900) this.finish();
  }
  // How many rounds hold them, more on Hard and Brutal. With one gun there is time for half as many in each pass
  get need() {
    return this.me.single ? 12 : HITS[+(this.ease > 1)];
  }
  // What hangs or lies still and may be aimed at: the hands get the same help with the smoke as with a balloon (keys.js)
  get still() {
    const g = this.def.job === 'strafe' && !this.home && this.goals.find(g => !g.seen);
    if (g) g.pos ||= [g.at[0], g.at[1], -ground(g.at[0], g.at[1])];
    return g ? [g] : [];
  }
  // Rounds of yours that reach the ground near the target. The men down there fire back, and the lower you are the better they shoot
  strafe() {
    const { b, me } = this,
      g = this.goals.find(g => !g.seen);
    if (!g) return;
    const h = ground(g.at[0], g.at[1]);
    for (const q of b.guns.list)
      if (
        q.by === me &&
        !q.down &&
        Math.abs(q.p[0] - g.at[0]) < 190 &&
        Math.abs(q.p[1] - g.at[1]) < 190 &&
        -q.p[2] < ground(q.p[0], q.p[1]) + 1
      ) {
        q.down = true;
        q.life = 0;
        b.events.push({ kind: 'splash', at: [q.p[0], q.p[1], -ground(q.p[0], q.p[1])] });
        if (Math.hypot(q.p[0] - g.at[0], q.p[1] - g.at[1]) < (this.ease > 1 ? 110 : 150) && ++g.hits >= this.need) {
          g.seen = true;
          b.events.push({ kind: 'seen' });
        }
      }
    const R = Math.hypot(me.pos[0] - g.at[0], me.pos[1] - g.at[1]),
      up = me.alt - ground(me.pos[0], me.pos[1]);
    if (me.out || R > 900 || up > 450 || (this.heat = (this.heat ?? 0) - 1) > 0) return;
    this.heat = (20 + b.rand() * 50) | 0;
    const p = [g.at[0] + (b.rand() - 0.5) * 180, g.at[1] + (b.rand() - 0.5) * 180, -h - 1.5],
      T = Math.hypot(...p.map((k, i) => k - me.pos[i])) / 700,
      w = () => (b.rand() - 0.5) * 90,
      aim = me.pos.map((k, i) => k + me.v[i] * T - p[i] - (i === 2 ? 4.9 * T * T : 0)),
      L = Math.hypot(...aim) || 1;
    this.nest ||= { side: this.foe, pilot: '', type: 'dfw', hitsMade: 0, kills: 0, ground: true, pos: p };
    b.guns.shoot(
      p,
      aim.map(k => (k / L) * 745 + w()),
      this.nest,
      b.rand() < 0.4,
    );
  }
  finish() {
    const { b, me, def } = this,
      wards = this.wards,
      safe = wards.filter(w => !w.out).length,
      mine = b.planes.filter(p => p.side === this.foe && p.out && p.creditTo === me),
      fire = [...b.balloons, ...b.kites].filter(q => q.by === me);
    const fate = me.man
      ? me.man.fate
      : !me.crashed
        ? 'home'
        : me.landed || (!me.dead && !me.broken && me.hp.engine < 0.5 && me.hp.pilot > 0 && me.speed < 50)
          ? own(me.pos, this.side)
            ? me.battered
              ? 'wounded'
              : 'landed'
            : 'prisoner'
          : 'killed';
    const ok =
      def.job === 'look' || def.job === 'strafe'
        ? this.goals.every(g => g.seen)
        : def.job === 'balloon'
          ? b.balloons.some(q => q.burning)
          : def.job === 'escort'
            ? safe > 0
            : def.job === 'intercept'
              ? this.prey.some(f => f.out || f.turned)
              : def.duel
                ? b.planes.some(p => p.who && (p.out || p.brain.quit))
                : this.home;
    const fell = this.men.filter(
        m =>
          b.planes.some(
            p =>
              p.pilot === m && p.side === this.side && p.out && !(p.landed && own(p.pos, this.side)) && !/landed|wounded/.test(p.man?.fate),
          ) || this.war.fated?.[m] === def.id, // and on his day he is lost even if you went home before you saw it
      ),
      // a man the whole campaign turns on cannot be lost before the day he was really lost
      early = m => this.war.fated?.[m] && this.war.fated[m] !== def.id;
    this.done = {
      id: def.id,
      fate,
      ok: ok && fate !== 'killed' && fate !== 'prisoner',
      cause: me.man?.cause || me.cause,
      jumped: !!me.man,
      claims: [...mine.map(p => ({ what: p.t.name, who: p.pilot, ok: !!p.witness })), ...fire.map(() => ({ what: 'balloon', ok: true }))],
      lost: fell.filter(m => !early(m)),
      walked: fell.filter(early),
      others: b.planes.filter(p => p.side === this.foe && p.out && p.creditTo !== me).length,
      wards: def.wards ? [safe, wards.length] : null,
      time: b.t,
      plan: this.log && { ...this.log, ok, packs: this.log.packs.map(({ mine, ...q }) => q) },
      fired: me.t.rounds * (1 + (me.t.drums || 0)) - me.rounds - me.drums * me.t.rounds,
      hits: me.hitsMade,
      life: this.meetings.report(),
    };
  }
}

// ---------- the month ----------
export const RANKS = ['Second Lieutenant', 'Lieutenant', 'Captain', 'Major'];
// A campaign: who you fly with, what you fly, and how a month of it is rewarded. The other one is in jasta.js
export const SIXTY = {
  id: 'sixty',
  side: A,
  type: N,
  ward: ['be2c', 'B.E.2c'],
  wards: 'B.E.s',
  skill: { ...SKILLS, ...SKILL_60 },
  missions: [...MISSIONS, ...LATER_60],
  parts: PARTS_60,
  roster: ROSTER,
  ranks: RANKS,
  sources: { ...SOURCES, ...SOURCES_60 },
  name: '60 Squadron',
  join: 'Join 60 Squadron',
  unit: 'The squadron',
  about:
    '21 missions, from April 1917 to September 1918. You start on the Nieuport 17, outnumbered and out of date. Live long enough and the squadron is yours.',
  real: [
    'Bower',
    'Williams',
    'Townesend',
    'Hall',
    'Smart',
    'Knowles',
    'Binnie',
    'Cock',
    'Chapman',
    'Russell',
    'Milot',
    'Hervey',
    'Kimbell',
    'Robertson',
    'Langwill',
    'Elliott',
    'Ross',
    'Clark',
  ],
  medals: [
    {
      id: 'mc',
      name: 'Military Cross',
      goal: 'four confirmed victories, or three with a balloon',
      about: 'Silver, on a white and purple ribbon. Made in December 1914 for officers up to captain, and for warrant officers.',
      when: (s, r) => s.victories >= 4 || (r.claims.some(c => c.what === 'balloon') && s.victories >= 3),
    },
    {
      id: 'dso',
      name: 'Distinguished Service Order',
      goal: 'eight confirmed victories',
      about:
        'White enamel edged in gilt, with the Imperial Crown inside a laurel wreath. Mostly for senior officers, so on a young pilot it stood out.',
      when: s => s.victories >= 8,
    },
    {
      id: 'mc2',
      name: 'Bar to the Military Cross',
      goal: 'eleven confirmed victories',
      about: 'A silver bar across the ribbon: the same award, earned a second time.',
      when: s => s.victories >= 11 && s.medals.includes('Military Cross'),
    },
    {
      id: 'dso2',
      name: 'Bar to the Distinguished Service Order',
      goal: 'sixteen confirmed victories',
      about: 'A gilt bar across the ribbon, for earning the Order twice.',
      when: s => s.victories >= 16 && s.medals.includes('Distinguished Service Order'),
    },
  ],
  vacancy: 'hendecourt',
  end: 'You came through',
  ladder: LADDER.sixty,
  steps: LADDER.sixty.slice(1),
};
// What comes after this award, in one line
export function onward(s, a, war) {
  const L = /^(star|role|galon)/.test(a.id) ? war.steps : war.medals,
    n = L.slice(L.findIndex(q => q.id === a.id) + 1).find(q => !s.medals.includes(q.name));
  return n ? `Next: ${n.name}, for ${n.goal}.` : '';
}
export const fresh = (name = 'You') => ({
  v: 1,
  name,
  rank: 0,
  grade: 0,
  jobs: 0,
  mark: { flights: 0, good: 0 },
  day: 0,
  victories: 0,
  claims: 0,
  flights: 0,
  medals: [],
  lost: {},
  past: [],
  log: [],
  rep: 0,
});
export function settle(s, r, war = SIXTY) {
  // apply a mission's result; returns what changed
  grade(s, war);
  s.jobs = jobs(s) + (r.ok && !r.absent ? 1 : 0);
  const news = [],
    won = (news.won = []),
    gone = r.absent,
    good = gone ? 0 : r.claims.filter(c => c.ok).length,
    made = r.sortie, // a patrol the game made up: the date does not move, and no real man dies in it
    day = made || war.missions[s.day];
  if (!gone) {
    s.flights++;
    s.claims += r.claims.length;
  }
  s.victories += good;
  s.rep += (r.ok ? 2 : 0) + good - r.lost.filter(m => war.fated?.[m] !== r.id).length;
  if (gone) {
    news.push(`${r.leader} led in your place.`);
    s.scold = 0;
  }
  for (const m of r.walked || []) news.push(`${m} came down, got out of the wreck, and was back by the evening.`);
  for (const m of r.lost) made ? hurt(s, m) : (s.lost[m] = day.id);
  if (made) s.sorties = (s.sorties || 0) + 1;
  else s.log.push({ id: day.id, fate: r.fate, ok: r.ok, claims: r.claims, lost: r.lost, wards: r.wards });
  if (!made || war.endless) s.day++; // in the long war every flight counts, also one you planned
  s.sortie = null;
  s.rode = day.ride || war.type;
  if (!gone && (r.fate === 'killed' || r.fate === 'prisoner')) {
    s.past.push({
      rank: s.rank,
      title: title(s, war),
      name: s.name,
      victories: s.victories,
      flights: s.flights,
      fate: r.fate,
      on: day.date,
      medals: s.medals,
    });
    Object.assign(start(s), { victories: 0, claims: 0, flights: 0, medals: [], rep: 0, scold: 0 });
    s.heir = true; // another pilot: he has a name of his own, see named.js
    news.push('another');
    return news;
  }
  if (r.fate === 'wounded') {
    s.wounds = (s.wounds || 0) + 1;
    news.push(
      r.taken
        ? 'You got away from your guards and came back through the lines. You keep your rank and everything you have earned.'
        : 'They got you out alive. After a spell in hospital you are back, with your rank and everything you have earned.',
    );
  }
  const up = !gone && ready(s, war);
  if (up) {
    const q = promote(s, war);
    news.push(q.say);
    won.push(q);
  } else if (s.rank === COMMAND && !gone && war.id === 'sixty' && (s.scold = (s.scold || 0) + 1) % 3 === 0) {
    s.rep -= 2;
    news.push('Wing has written again: squadron commanders are not to cross the lines.');
  }
  for (const m of war.medals)
    if (!s.medals.includes(m.name) && m.when(s, r, Math.max(0, s.day - 1))) {
      s.medals.push(m.name);
      news.push(`${named(s) ? `${full(s, war)}, you` : 'You'} are awarded the ${m.name}.`);
      won.push(m);
    }
  return news;
}
