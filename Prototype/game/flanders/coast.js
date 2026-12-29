// Flights over the sea off Ostend and Zeebrugge in 1917, with ships below and aircraft on floats. Rules only; no graphics here.
// What is known of each, what is guessed and where it comes from: docs/coast.md. The words "ours" in a fact mark what was made up.
// The map ends 8 km short of Zeebrugge. North of it there is only sea, which goes on for as long as anybody flies.
import '../seaplanes.js';
import { count } from '../famous.js';
import { bombard } from '../twoseat.js';
import { ground } from '../country.js';
import { clamp } from '../sim.js';
import { miss } from '../stores.js';
import { Blimp, Fleet } from './ships.js';
import { moor } from '../floats.js';

const E = Math.PI / 2,
  W = -Math.PI / 2,
  STAFF = ['Naval Staff Monographs, volume XIX, part 2, Home Waters, May to July 1917', 'https://seapower.navy.gov.au/sites/default/files/documents/Naval-Staff-Monographs_VolXIX_part2.pdf'],
  many = (type, n) => Array.from({ length: n }, () => [type]),
  down = (r, side) => r.b.planes.filter(p => p.side === side && p.out).length,
  say = (r, text, s = 4) => r.b.events.push({ kind: 'word', text, s }),
  // still here, still in it
  busy = (r, side) => r.b.planes.filter(p => p.side === side && !p.out && !p.brain?.quit);
// A straight course from a point: heading in radians, length in metres
const course = ([n, e], psi, L) => [0, 1, 2, 3].map(i => [n + (Math.cos(psi) * L * i) / 3, e + (Math.sin(psi) * L * i) / 3]);

export const COAST = {
  destroyers: {
    id: 'destroyers',
    title: 'Five destroyers',
    date: '23 April 1917',
    where: 'at sea off Blankenberghe',
    mine: 'Sopwith 1½ Strutter',
    type: 'strutter',
    hour: 'evening',
    cloud: 0.25,
    wind: 5,
    sea: true,
    foes: many('albatros_w4', 2),
    work: 'bomb',
    what: 'destroyers',
    head: 'One of them does not move',
    brief:
      'Five German destroyers are out, between Blankenberghe and Zeebrugge, eight kilometres from the shore. You have four 65 lb bombs. Come up from astern and fly along the line of them, for a ship is long and narrow. Once the first bomb falls they will scatter, and every one of them has guns that point upwards. One good hit is enough.',
    fact: 'Naval bombers from Dunkirk did this. The first dropped sixteen bombs and hit four times, the others 32 more, and the ships scattered. The leader lay still with a list to port, and four went back to Zeebrugge. The Navy thought it most probable that the fifth had sunk. The loads speak for the big Handley Page, which we do not have, so you fly the Strutter. The two seaplanes that come after you, the hour and the ships\' guns are ours.',
    src: ['Otago Daily Times, 26 April 1917, from the Admiralty', 'https://paperspast.natlib.govt.nz/newspapers/ODT19170426.2.60'],
    set(r) {
      const f = new Fleet(r.b),
        psi = 1.12,
        at = [44500, 12500],
        u = [Math.cos(psi), Math.sin(psi)];
      // in line ahead, and then every way at once
      r.line = [0, 1, 2, 3, 4].map(i => {
        const from = [at[0] - u[0] * 210 * i, at[1] - u[1] * 210 * i];
        return f.add({ kind: 'boat', side: 'C', name: '', path: course(from, psi, 24000), kmh: 38 });
      });
      r.bomb(r.line.map(s => ({ ship: s, get at() { return s.at; }, get n() { return s.n; }, get e() { return s.e; } })), '65', 4, 1, 900);
      const h = 900,
        m = [at[0] - u[0] * 4300, at[1] - u[1] * 4300];
      r.me = r.b.add({ type: 'strutter', side: 'A', player: true, pilot: 'You', at: [...m, h], heading: psi, kmh: 145 });
      for (const i of [1, 2]) {
        const x = -90 * i,
          y = i === 1 ? 70 : -70;
        r.mate({ type: 'strutter', at: [m[0] + u[0] * x - u[1] * y, m[1] + u[1] * x + u[0] * y, h + 30 * i], heading: psi, kmh: 145, skill: 0.45, lead: r.me, slot: [x, y, -30 * i] });
      }
      r.run = psi;
      r.hunters('albatros_w4', [0.42, 0.34], [1500, 1600, 300], 0.5);
    },
    tick(r) {
      const t = r.b.t,
        f = r.b.fleet;
      for (const q of r.b.targets) if (q.hit && !q.told) { q.told = true; f.strike(q.ship, (r.b.rand() - 0.5) * 0.6); f.strike(q.ship, (r.b.rand() - 0.5) * 0.6); }
      // the first bomb in the water sends them apart
      if (!r.split && (r.rack.fell.length || r.mates.some(m => m.rack.fell.length))) {
        r.split = t;
        say(r, 'They are scattering', 3);
        r.line.forEach((s, i) => s.turnAway(t, [0.5, -0.7, 1.1, -1.2, 0.8][i], 48));
      }
      // aim: the ship nearest ahead that is still under way
      const m = r.me,
        left = r.line.filter(s => !s.out);
      if (!r.left && left.length) {
        const s = left.map(s => [Math.hypot(s.at[0] - m.pos[0], s.at[1] - m.pos[1]) * (s === r.aim ? 0.6 : 1), s]).sort((a, b) => a[0] - b[0])[0][1];
        r.aim = s;
        r.middle = s.ahead(r.aimed?.t || 13);
        r.run = s.psi;
      }
      bombard(r);
      if (r.left || r.result) return;
      // the ship sails on while the bomb falls, and the cross allows for that
      r.near = Math.min(...left.map(s => miss({ at: s.ahead(r.aimed.t), n: s.n, e: s.e }, r.aimed.at)));
      r.ready = r.near < 6;
      r.hint = r.ready && r.rack.left ? 'Now' : r.hint && 'Wait for the cross';
    },
  },
  monitors: {
    title: 'The big guns at Ostend',
    date: '5 June 1917',
    where: 'over Ostend',
    mine: 'Sopwith Camel',
    hour: 'early',
    cloud: 0.15,
    wind: 4,
    sea: true,
    foes: many('albatros_d3', 7),
    brief:
      'The monitors Erebus and Terror have crept in from Dover in the dark, behind the smoke of twelve motor launches. Their fifteen-inch shells take half a minute to reach the dockyard at Ostend, and only two aeroplanes above the town can tell the gunners where they fall. You are in a new Camel, and those two are yours to guard. While one of them is up, the shells creep closer. Without them the ships are blind.',
    fact: 'The two ships opened fire at 3.20 in the morning and stopped twenty minutes later, after 115 rounds, when smoke hid the town. A photograph taken the next day showed about twenty hits on the dockyard. The German batteries answered at once and shot well. Two D.H.4s did the spotting, each with another to guard it; we have no D.H.4, so two Strutters stand in, and that Camels flew above them is ours. So are the German scouts. The first victory in a Camel, by Alexander Shook of Naval Four, was claimed near Ostend that same day. The ships lay about twice as far out as here, or you could not have seen them.',
    src: STAFF,
    set(r) {
      const f = new Fleet(r.b),
        b = r.b,
        // the yard: the docks on the east side of the town
        yard = (r.yard = [26300, 6850]);
      r.big = [0, 1].map(i => f.add({ kind: 'monitor', side: 'A', name: ['Terror', 'Erebus'][i], path: course([38600 - i * 500, -1500 - i * 900], 0.95, 5000), kmh: 7 }));
      for (const [i, [n, e]] of [[37200, -2600], [39900, 1300], [36700, 1900], [40300, -3300]].entries()) f.add({ kind: 'destroyer', side: 'A', name: '', path: course([n, e], 0.95, 16000), kmh: 22 });
      for (let i = 0; i < 6; i++) f.add({ kind: 'launch', side: 'A', name: '', smoke: true, path: course([37300 - i * 330, -2700 + i * 620], 2.1, 5000), kmh: 11 });
      const psi = Math.atan2(yard[1] + 1800, yard[0] - 34500),
        c = Math.cos(psi),
        s = Math.sin(psi),
        o = [34500, -1800],
        at = (x, y, h) => [o[0] + c * x - s * y, o[1] + s * x + c * y, h];
      // round and round over the town, one each way
      const ring = (R, k, h) => Array.from({ length: 40 }, (_, i) => [yard[0] + 700 + Math.cos(i * 0.8 * k + 1) * R, yard[1] - 700 + Math.sin(i * 0.8 * k + 1) * R, h]);
      r.watch = [0, 1].map(i => b.add({ type: 'strutter', side: 'A', pilot: ['Spotter', 'Second spotter'][i], job: 'run', skill: 0.4, at: at(900 - 500 * i, i * 160, 2300 + 180 * i), heading: psi, kmh: 140, route: ring(1700 + 500 * i, i ? -1 : 1, 2300 + 180 * i) }));
      r.me = b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: at(300, -260, 2750), heading: psi, kmh: 165 });
      for (const i of [1, 2]) b.add({ type: 'camel', side: 'A', pilot: i === 1 ? 'Shook' : '', skill: 0.5, at: at(300 - 60 * i, -260 - 60 * i, 2770), heading: psi, kmh: 165, lead: r.me, slot: [-60 * i, -60 * i, -15], sees: 3000 });
      r.come = (skills, from) => {
        const q = r.watch.find(p => !p.out) || r.me;
        let lead = null;
        skills.forEach((skill, i) => {
          const a = b.add({ type: 'albatros_d3', side: 'C', pilot: '', skill, at: [q.pos[0] + from[0] - 50 * i, q.pos[1] + from[1] + 60 * i, q.alt + from[2]], heading: Math.atan2(-from[1], -from[0]), kmh: 165, lead, slot: [-50 * i, 55 * i, -10], sees: 4500, route: [[q.pos[0], q.pos[1], q.alt + 100]] });
          lead ||= a;
          // half of them have come for the men who watch the shells, and leave them to nobody else
          if (i < 2) a.brain.grudge = r.watch[i].out ? q : r.watch[i];
        });
        say(r, 'Albatros scouts, going for the spotters!');
      };
      r.hits = r.shots = r.near = 0;
      r.next = [16, 23];
      r.shore = 30;
      f.fell = q => {
        if (q.what !== 'yard') return;
        r.hits += q.good ? 1 : 0;
      };
    },
    tick(r) {
      const b = r.b,
        t = b.t,
        f = b.fleet,
        up = r.watch.filter(p => !p.out).length,
        // a man with an Albatros behind him watches the Albatros and not the shells
        free = r.watch.filter(p => !p.out && !b.planes.some(q => q.side === 'C' && !q.out && !q.brain.quit && Math.hypot(...q.pos.map((k, i) => k - p.pos[i])) < 700)).length;
      // one gun of each ship at a time. The shells walk on to the yard while somebody watches them fall
      r.big.forEach((s, i) => {
        if (t < r.next[i] || r.over || (!up && r.shots > 4)) return;
        r.next[i] = t + 13 + b.rand() * 3;
        r.shots++;
        r.near = clamp(r.near + (free ? 0.09 : up ? -0.12 : -0.2), 0, 1);
        const good = b.rand() < 0.06 + [0, 0.36, 0.56][free] * r.near,
          off = good ? 150 : 420 + 700 * (1 - r.near),
          a = b.rand() * 6.3,
          k = good ? b.rand() : 0.7 + b.rand() * 0.5,
          to = [r.yard[0] + Math.cos(a) * off * k, r.yard[1] + Math.sin(a) * off * k];
        f.heavy(s.on(14, 0, 14), to, 22, 1.25, 'yard');
        f.shells.at(-1).good = good;
      });
      // the batteries on shore answer
      if (t > r.shore) {
        r.shore = t + 7 + b.rand() * 6;
        const s = r.big[b.rand() < 0.5 ? 0 : 1];
        f.heavy([25400, 3200, -ground(25400, 3200) - 4], [s.at[0] + (b.rand() - 0.5) * 520, s.at[1] + (b.rand() - 0.5) * 520], 20, 1);
      }
      if (!r.w1 && t > 55) { r.w1 = 1; r.come([0.58, 0.5, 0.42, 0.36], [-1900, 1700, 450]); }
      if (!r.w2 && (t > 190 || (t > 90 && !busy(r, 'C').length))) { r.w2 = 1; r.come([0.58, 0.5, 0.42], [-1300, -2100, 550]); }
      r.order = up ? `Hits on the dockyard: ${r.hits} of 20${free ? '' : '. Clear their tails!'}` : `The ships are blind. Hits: ${r.hits} of 20`;
      if (r.hits >= 20 && !r.over) { r.over = true; return r.end('won', 'About twenty hits', `Terror and Erebus turn for home behind their smoke, with ${r.shots} rounds gone. ${up === 2 ? 'Both spotters are' : up ? 'One spotter is' : 'Neither spotter is'} still up. ${count(r)}`); }
      if (!up && !f.shells.length && t > 60) { r.over = true; r.end(r.hits >= 10 ? 'won' : 'lost', r.hits >= 10 ? 'Enough for one morning' : 'Shooting in the dark', `Both spotters are gone, and the ships cease fire after ${r.hits} hits. ${count(r)}`); }
      if (t > 480) { r.over = true; r.end(r.hits >= 10 ? 'won' : 'lost', 'Smoke over the town', `Nobody can see where they fall any more. ${r.hits} hits. ${count(r)}`); }
    },
  },
  babys: {
    title: 'Two Babys and a Short',
    date: '19 June 1917',
    where: 'at sea, north-north-east of Nieuport',
    mine: 'Sopwith Baby',
    hour: 'morning',
    cloud: 0.3,
    wind: 5,
    sea: true,
    foes: many('albatros_w4', 3),
    brief:
      'You are Flight Lieutenant Graham, at Dunkirk. A Short seaplane is going out on patrol, slow as a cart and with one gun behind, and you and Potvin are to see that it comes home. Your Baby is a racing machine of 1914 with floats, one machine gun and 250 rounds. There is no landing field out here, only the sea, and that is also your comfort: whoever comes down whole can wait for a boat. Three German seaplanes have been seen from the shore.',
    fact: 'Three German floatplanes attacked them about eight miles off Nieuport. The Short and Potvin\'s Baby were shot down; Potvin and the observer Rogers drowned, and the pilot, Paine, was taken prisoner. Graham sent one German down, landed beside a French destroyer and called help for the men of both sides in the water. The German is thought to have been Walter Dyck, who died of his wounds. Books differ on who flew what; we follow the casualty list. Which machines the Germans had is not said, and the Albatros is ours, as are the weather and the hour.',
    src: ['Casualty lists of the Royal Navy, June 1917, naval-history.net; Air of Authority, R. Graham', 'https://www.naval-history.net/xDKCas1917-06Jun.htm'],
    set(r) {
      const f = new Fleet(r.b),
        b = r.b,
        o = [27500, -5200],
        psi = 0.55,
        c = Math.cos(psi),
        s = Math.sin(psi),
        at = (x, y, h) => [o[0] + c * x - s * y, o[1] + s * x + c * y, h];
      f.add({ kind: 'destroyer', side: 'A', name: '', path: course([29200, -7800], 0.75, 22000), kmh: 26 });
      for (const [i, [n, e]] of [[25900, -6500], [26500, -5400], [27000, -4200]].entries()) f.add({ kind: 'drifter', side: 'A', name: '', path: course([n, e], 0.95 + i * 0.05, 8000), kmh: 7 });
      const beat = [at(5200, 0, 330), at(9000, -900, 330), at(7600, -3600, 330), at(1500, -2600, 320), at(-4000, 0, 300), at(-12000, -2500, 300)];
      r.ward = b.add({ type: 'short_184', side: 'A', pilot: 'Paine', job: 'run', skill: 0.45, at: at(0, 0, 330), heading: psi, kmh: 120, route: beat });
      r.me = b.add({ type: 'sopwith_baby', side: 'A', player: true, pilot: 'You', at: at(-160, 170, 560), heading: psi, kmh: 135 });
      r.mate = b.add({ type: 'sopwith_baby', side: 'A', pilot: 'Potvin', skill: 0.5, at: at(-180, -190, 580), heading: psi, kmh: 135, lead: r.me, slot: [-30, -340, -20], sees: 2600 });
      r.at = null;
      r.come = () => {
        const w = r.ward.out ? r.me : r.ward;
        let lead = null;
        [0.64, 0.56, 0.46].forEach((skill, i) => {
          const a = b.add({ type: 'albatros_w4', side: 'C', pilot: i ? '' : 'Dyck', skill, at: [w.pos[0] + 1500 - 60 * i, w.pos[1] + 2100 + 55 * i, 900 + 20 * i], heading: -2.2, kmh: 150, lead, slot: [-50 * i, 60 * (i % 2 ? 1 : -1), -10], sees: 5000, route: [[w.pos[0], w.pos[1], 700]] });
          lead ||= a;
          if (i < 2) a.brain.grudge = w;
        });
        say(r, 'Three seaplanes, to the east, making for the Short!');
      };
    },
    tick(r) {
      const t = r.b.t,
        n = down(r, 'C'),
        left = busy(r, 'C').length;
      if (!r.met && t > 32) { r.met = t; r.come(); }
      for (const b of r.b.brains) if (b.ac.side === 'C' && r.met && t - r.met > 330) b.quit = true;
      const safe = !r.ward.out;
      r.order = !r.met ? 'Stay with the Short' : safe ? `Keep them off the Short. Down: ${n} of 3` : `The Short is lost. Down: ${n} of 3`;
      if (r.met && (n >= 3 || (!left && t - r.met > 25))) {
        if (safe) return r.end('won', 'The Short comes home', `On the day it did not. ${count(r)}`);
        return r.end(n ? 'won' : 'lost', n ? 'One of them stays too' : 'Alone over the water', n ? `That is how it went for Graham. ${count(r)}` : 'The Short is down and they are flying home.');
      }
    },
  },
  graham: {
    title: 'Beside the destroyer',
    date: '19 June 1917',
    where: 'at sea, north of Nieuport',
    mine: 'Sopwith Baby',
    hour: 'morning',
    cloud: 0.35,
    wind: 3,
    sea: true,
    foes: many('albatros_w4', 1),
    brief:
      'The fight is over, and there are men in the water. You are Graham, and your Baby is lying on the sea. Open the throttle, let her climb on to the surface, and ease her off at about 90 km/h. A French destroyer is steaming some five kilometres to the north-east and has seen nothing. Alight near her, within 300 metres, and stop: throttle back, wings level, and let her sink gently on to the water. One German is still about.',
    fact: 'That is what Graham did after the fight of the Two Babys and a Short: landed beside a French destroyer and sent her to the men of both sides in the water. That Graham lay on the water first and took off again, how far off the ship was, and the last German are ours.',
    src: ['Air of Authority, R. Graham', 'https://rafweb.org/Biographies/Graham_R.htm'],
    set(r) {
      const f = new Fleet(r.b),
        b = r.b,
        o = [31500, -4200];
      r.boat = f.add({ kind: 'destroyer', side: 'A', name: '', path: course([o[0] + 3900, o[1] + 3300], 0.5, 16000), kmh: 12 });
      f.add({ kind: 'drifter', side: 'A', name: '', path: course([o[0] + 260, o[1] - 420], 1.1, 6000), kmh: 5 });
      r.me = b.add({ type: 'sopwith_baby', side: 'A', player: true, pilot: 'You', at: [...o, 2], heading: 0.35, kmh: 0 });
      moor(r.me);
      r.me.throttle = 0;
      r.me.rpm = 450;
      r.come = () => {
        const m = r.me;
        b.add({ type: 'albatros_w4', side: 'C', pilot: '', skill: 0.3, at: [m.pos[0] + 900, m.pos[1] + 2300, 700], heading: -1.9, kmh: 150, sees: 5000, route: [[m.pos[0], m.pos[1], 500]] });
        say(r, 'A seaplane, to the east!');
      };
    },
    tick(r) {
      const m = r.me,
        t = r.b.t,
        s = r.boat,
        far = Math.hypot(m.pos[0] - s.at[0], m.pos[1] - s.at[1]);
      if (!r.off && !m.rolling && m.alt > 25) r.off = t;
      if (r.off && !r.met && t - r.off > 28) { r.met = t; r.come(); }
      for (const q of r.b.brains) if (q.ac.side === 'C' && t - r.met > 150) q.quit = true;
      const kmh = m.speed * 3.6;
      r.order = !r.off
        ? m.throttle < 0.6 ? 'Open the throttle' : kmh < 75 ? 'Let her run, wings level' : 'Now pull back gently'
        : far > 900 ? `The destroyer, north-east: ${(far / 1000).toFixed(1)} km`
        : !m.rolling ? 'Throttle back and alight beside her, about 100 km/h'
        : far > 300 ? `Closer: ${Math.round(far)} m` : 'Throttle back and stop';
      if (r.off && m.rolling && far < 300 && m.speed < 4) return r.end('won', 'The destroyer turns', `She lowers her boats, and Graham's signal brings help to friend and foe. You stopped ${Math.round(far)} metres from her. ${count(r)}`);
      if (t > 900) r.end('lost', 'Too late', 'Nobody told the destroyer, and the sea is cold.');
    },
  },
  c27: {
    title: 'The airship C.27',
    date: '11 December 1917',
    where: 'over the North Sea',
    mine: 'Brandenburg W.12',
    hour: 'noon',
    cloud: 0.55,
    wind: 7,
    sea: true,
    foes: [],
    brief:
      'You are Friedrich Christiansen, sea captain, and now leader of the fighters on floats at Zeebrugge. A British airship is on patrol below the clouds, looking for submarines. She is slow and sixty metres long, and she is full of hydrogen. She also has a machine gun in the car and one more on top of the envelope, so do not hang about behind her. Come from the side, close, and fire at the gas.',
    fact: 'Christiansen and a second Brandenburg from Zeebrugge shot down C.27 in flames that day, and none of her five men lived. The place was far out towards England; here it is simply open sea. Her guns, the clouds and how much fire she takes are ours, and so is the convoy of three drifters below her.',
    src: ['Airship Heritage Trust, Coastal airships', 'https://www.airshipsonline.com/airships/coastal/index.html'],
    set(r) {
      const f = new Fleet(r.b),
        b = r.b,
        at = [52000, -9000],
        psi = -1.1;
      for (const [i, [n, e]] of [[52400, -9900], [51700, -10300], [52100, -8900]].entries()) f.add({ kind: 'drifter', side: 'A', name: '', path: course([n, e], psi + i * 0.03, 12000), kmh: 13 });
      r.ship = new Blimp([...at, 520], psi, 'A');
      b.balloons.push(r.ship);
      const c = Math.cos(psi),
        s = Math.sin(psi),
        o = (x, y, h) => [at[0] + c * x - s * y, at[1] + s * x + c * y, h];
      r.me = b.add({ type: 'brandenburg_w12', side: 'C', player: true, pilot: 'You', at: o(-2600, 900, 760), heading: psi - 0.15, kmh: 145 });
      b.add({ type: 'brandenburg_w12', side: 'C', pilot: '', skill: 0.3, at: o(-2660, 1010, 780), heading: psi - 0.15, kmh: 145, lead: r.me, slot: [-120, 90, -15], sees: 1 });
      r.heat = [3, 3];
    },
    tick(r, dt) {
      const b = r.b,
        q = r.ship,
        t = b.t;
      // she turns her stern to whoever comes, and her two gunners do what they can
      const near = b.planes.filter(p => !p.out && p.side === 'C').sort((x, y) => Math.hypot(...x.pos.map((k, i) => k - q.pos[i])) - Math.hypot(...y.pos.map((k, i) => k - q.pos[i])))[0];
      if (!q.out && near) {
        const d = near.pos.map((k, i) => k - q.pos[i]),
          R = Math.hypot(...d);
        if (R < 1400) q.want = Math.atan2(-d[1], -d[0]);
        for (const i of [0, 1]) {
          if ((r.heat[i] -= dt) > 0 || R > 620) continue;
          // the man on top sees everything above the bag, the man in the car everything below it
          if (i ? d[2] < 4 : d[2] > 2) continue;
          r.heat[i] = b.rand() < 0.07 ? 1.6 + b.rand() * 2.4 : 0.12;
          const from = [q.pos[0] + Math.cos(q.psi) * (i ? 2 : 14), q.pos[1] + Math.sin(q.psi) * (i ? 2 : 14), q.pos[2] + (i ? 10 : -8)],
            T = R / 700,
            v = near.pos.map((k, j) => k + near.v[j] * T - from[j] - (j === 2 ? 4.9 * T * T : 0)),
            L = Math.hypot(...v) || 1;
          b.guns.shoot(from, v.map(k => (k / L) * 745 + (b.rand() - 0.5) * 95), b.fleet.crew.A, b.rand() < 0.4);
        }
      }
      r.order = q.out ? 'Home, south-east' : `Get close and fire at the gas. Hits: ${q.hits}`;
      if (q.out) { r.lit ??= t; if (t - r.lit > 11) return r.end('won', 'Nothing left but smoke', `Five men were in her. It was Christiansen's victory, by the count of the time his fourth in the air.`); }
      else if (t > 420) r.end('lost', 'She got away', 'Your petrol says it is time to go home, and she is still flying.');
      else if (r.me.rounds <= 0 && (r.dry ??= t) && t - r.dry > 15) r.end('lost', 'Out of rounds', 'She sails on, full of holes, and does not burn.');
    },
  },
};
export const SEA = Object.keys(COAST);
