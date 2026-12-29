// Flights over Flanders in the summer of 1917, over the ground where they happened. Rules only; no graphics here.
// What is known of each, what is guessed and where it comes from: docs/flanders.md. The words "ours" in a fact mark what was made up.
import { Battle, ground, front } from '../battle.js';
import { NightBattle } from '../raiders.js';
import { FAMOUS, count } from '../famous.js';
import { Sortie, bombard } from '../twoseat.js';
import { air } from '../sim.js';
import { SUN } from '../tactics.js';
import { FIELDS, place, seaward } from '../country.js';
import { COAST, SEA } from './coast.js';

const E = Math.PI / 2,
  W = -Math.PI / 2,
  WIKI = 'https://en.wikipedia.org/wiki/',
  AIRMEN = 'https://www.canada.ca/content/dam/themes/defence/caf/militaryhistory/dhh/popular/airmen-ww1-10.pdf',
  shoreAt = e => -seaward(0, e);
const many = (type, n) => Array.from({ length: n }, () => [type]),
  out = (r, side) => r.b.planes.filter(p => p.side === side && p.out).length,
  mine = r => r.b.planes.filter(p => p.side !== r.me.side && p.creditTo === r.me).length;

// The Gotha by day: everybody sees everybody, there are no lights, and the rest is as in the night raids
class DayRaid extends NightBattle {
  sees() {
    return true;
  }
  // By day the fighters come from every side at once, and the gunners share themselves out: they spray more than at night (for play)
  gunner(a, dt) {
    if (!a.raider) return super.gunner(a, dt);
    a.shots = Math.max(0, (a.shots || 0) - dt);
    const R = q => Math.hypot(...q.pos.map((k, i) => k - this.player.pos[i])),
      mine = R(a);
    if (this.planes.filter(q => q !== a && q.raider && !q.out && R(q) < mine).length > 1) return; // the two nearest of them, not all eighteen guns
    for (const p of a.posts) this.man(a, p, dt, 0.3);
  }
}

export const FLIGHTS = {
  baron: {
    title: 'Even he could be hit',
    date: '6 July 1917',
    where: 'over Wervicq',
    mine: 'Red Albatros D.V',
    hour: 'morning',
    cloud: 0.35,
    wind: 6,
    foes: many('fe2b', 6),
    brief:
      'You are the Rittmeister. Below you six big pushers of 20 Squadron are coming over the lines, the kind you have shot down since last autumn. They do not run. They fly in a ring, each covering the next, and every one has a man standing in the bow with a gun that reaches farther than yours. Do not come at them from in front.',
    fact: "A bullet from this formation creased Richthofen's skull. Blind and numb for a while, he came to low over the ground, got down near Wervicq and was out of the war for weeks. Captain Cunnell and his gunner Woodbridge were given the credit, but nobody can be sure whose bullet it was. They flew F.E.2ds; the game has the weaker F.E.2b. The colour of your machine, the weather and the courses are ours.",
    src: ['Donald Cunnell, citing Guttman and Dempsey 2009 and Gibbons', WIKI + 'Donald_Cunnell'],
    set(r) {
      const n = -22300,
        e = front(n) + 5200;
      r.me = r.b.add({ type: 'albatros', livery: 'baron', side: 'C', player: true, pilot: 'You', at: [n + 900, e + 1500, 3000], heading: -2.4, kmh: 165 });
      let lead = null;
      for (let i = 0; i < 6; i++) {
        const a = r.b.add({
          type: 'fe2b',
          side: 'A',
          pilot: i ? '' : 'Cunnell',
          skill: i ? 0.34 : 0.48,
          at: [n - 45 * i, e - 700 + 55 * (i % 2 ? i : -i) * 0.5, 2550 + 15 * i],
          heading: E,
          lead,
          slot: [-45 * i, 28 * (i % 2 ? i : -i), -14 * i],
          sees: 5000,
          kmh: 130,
        });
        a.wild = 1.5; // twelve guns in one ring: each shoots wider than one man alone would
        lead ||= a;
      }
      for (const i of [1, 2]) r.b.add({ type: 'albatros', side: 'C', pilot: '', skill: 0.5, at: [n + 900 + 50 * i, e + 1560 + 60 * i, 3040], heading: -2.4, kmh: 165, lead: r.me, slot: [-60 * i, 60 * (i % 2 ? 1 : -1), -15], sees: 5000 });
    },
    tick(r) {
      const n = out(r, 'A');
      r.order = `Break the ring: ${n} of 3 down`;
      for (const b of r.b.brains) if (b.ac.side === 'A' && r.b.t > 420) b.quit = true;
      if (n >= 3) return r.end('won', 'The ring is broken', `You are flying home. That morning he was not. ${count(r)}`);
      if (r.b.t > 480) r.end(n ? 'won' : 'lost', n ? 'They go home with gaps' : 'They all got home', count(r) || 'Not one of them fell to you.');
    },
  },
  black: {
    title: 'The Black Flight',
    date: '21 July 1917',
    where: 'over Passchendaele',
    mine: 'Sopwith Triplane',
    hour: 'evening',
    cloud: 0.3,
    wind: 5,
    foes: many('albatros', 9),
    brief:
      'You are Raymond Collishaw of Naval Ten, leading five Canadians on three wings each. Under you, over the ridge at Passchendaele, is a swarm of Albatros scouts. There are twice as many of them. You have the height, and nothing they fly climbs or turns with a Triplane. You have only one gun, so get close.',
    fact: 'Collishaw, Sharman, Alexander, Reid and Trapp dived on about twenty scouts here, and Collishaw claimed three out of control. We put up nine at a time so that you have a chance. Sharman was dead the next day. The hour, the weather and the heights are ours.',
    src: ['Canadian Airmen and the First World War, Department of National Defence', AIRMEN],
    set(r) {
      const n = -9900,
        e = front(n) + 7600;
      r.me = r.b.add({ type: 'triplane', side: 'A', player: true, pilot: 'You', at: [n, e - 1500, 3700], heading: E, kmh: 165 });
      ['Sharman', 'Alexander', 'Reid', 'Trapp'].forEach((pilot, i) => {
        const s = i % 2 ? 1 : -1,
          k = 1 + (i >> 1);
        r.b.add({ type: 'triplane', side: 'A', pilot, skill: 0.66 - i * 0.03, at: [n + s * 60 * k, e - 1500 - 60 * k, 3720 + 10 * i], heading: E, kmh: 165, lead: r.me, slot: [-60 * k, 60 * s * k, -15], sees: 5000 });
      });
      r.come = (count, side) => {
        const m = r.me.pos;
        let lead = null;
        for (let i = 0; i < count; i++) {
          const at = side ? [m[0] + 1700, m[1] + 1500 + 60 * i, Math.max(1500, r.me.alt + 100)] : [n + 70 * i, e + 200 + 60 * (i % 2 ? i : -i) * 0.5, 3000 + 25 * i];
          const a = r.b.add({ type: 'albatros', side: 'C', pilot: '', skill: 0.46 - 0.03 * (i % 4), at, heading: side ? -2.4 : 0.3, kmh: 160, lead, slot: [-50 * i, 45 * (i % 2 ? i : -i) * 0.6, -10], sees: 3000 });
          lead ||= a;
        }
      };
      r.come(6);
    },
    tick(r) {
      if (!r.more && (out(r, 'C') >= 3 || r.b.t > 100)) {
        r.more = true;
        r.come(3, 1);
        r.b.events.push({ kind: 'word', text: 'More of them, from the north-east!', s: 4 });
      }
      const n = mine(r),
        left = r.b.planes.filter(p => p.side === 'C' && !p.out && !p.brain.quit).length;
      const all = r.b.planes.filter(p => p.side === 'C' && (p.out || p.brain.quit)).length;
      r.order = `Yours: ${n} of 3. All five of you: ${all} of 3 beaten`;
      if (n >= 3) return r.end('won', 'Three, like Collishaw', `He claimed three out of control that evening. The five of you brought down ${out(r, 'C')}.`);
      // the ridge has to be taken: by the clock alone nobody wins it
      if ((r.more && !left) || r.b.t > 480) r.end(all >= 3 ? 'won' : 'lost', all >= 3 ? 'The ridge is yours' : 'They still hold the ridge', `${count(r)} The five of you beat ${all} of them.`);
    },
  },
  gothas: {
    title: 'Gothas over the sea',
    date: '4 July 1917',
    where: 'off Ostend',
    mine: 'Sopwith Camel',
    hour: 'morning',
    cloud: 0.2,
    wind: 4,
    foes: [],
    battle: DayRaid,
    brief:
      'Eighteen Gothas have bombed Harwich and Felixstowe at breakfast time, and now they are coming home along the coast. The Naval squadrons at Dunkirk have been sent up to wait for them, and you are one of the few who found them. Each has a gun in the nose and one behind, and one that fires down through a tunnel in the tail. Get in under the wing, stop one engine, and she will not get home.',
    fact: 'Twenty naval machines went up from Dunkirk that morning. Five found the Gothas and attacked without result. Ours are a smaller part of the formation, fly lower than the 4,300 m reported over England, and are the later G.V, because that is the Gotha we have. That you fly a Camel is our choice.',
    src: ['Ian Castle, Zeppelin and Gotha raids, 4 July 1917', 'https://iancastlezeppelin.co.uk/newpage317f2b09'],
    set(r) {
      const e = -9000,
        n = shoreAt(e) + 5200,
        way = 1.12,
        at = (f, s, h) => [n + Math.cos(way) * f - Math.sin(way) * s, e + Math.sin(way) * f + Math.cos(way) * s, h],
        home = s => [at(16000, s, 3300), at(32000, s, 3100), at(60000, s, 3000)];
      r.prey = [
        [0, 0],
        [-160, 130],
        [-160, -130],
        [-330, 250],
        [-330, -250],
        [-420, 0],
      ].map(([f, s], i) => r.b.raider({ type: 'gotha', at: at(f, s, 3400 + i * 12), heading: way, kmh: 122, route: home(s) }));
      r.me = r.b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: at(-1500, -500, 3900), heading: way, kmh: 165 });
      for (const i of [1, 2]) r.b.add({ type: 'camel', side: 'A', pilot: '', skill: 0.45, at: at(-1560 - 60 * i, -560 - 60 * i, 3930), heading: way, kmh: 165, lead: r.me, slot: [-70 * i, -60 * i, -15], sees: 9000 });
    },
    tick(r) {
      const down = r.prey.filter(p => p.out).length,
        gone = r.prey.every(p => p.out || p.pos[1] > 24500);
      r.order = down ? `Gothas down: ${down}` : 'Bring one down before they are past Zeebrugge';
      if (down >= 2) return r.end('won', 'Two of them in the sea', `Nobody managed that on the day. ${count(r)}`);
      if (gone) r.end(down ? 'won' : 'lost', down ? 'One will not come again' : 'They are home', down ? `Nobody managed that on the day. ${count(r)}` : 'As it was that morning: attacked without result.');
      if (r.me.rounds <= 0 && !r.me.drums && !r.told) {
        r.told = true;
        r.b.events.push({ kind: 'word', text: 'Your belts are empty', s: 4 });
        r.empty = r.b.t;
      }
      if (r.empty && r.b.t - r.empty > 12) r.end(down ? 'won' : 'lost', down ? 'One will not come again' : 'Out of rounds', count(r) || 'They fly on, all six of them.');
    },
  },
  bisseghem: {
    id: 'bisseghem',
    title: 'Low over Bisseghem',
    date: '16 August 1917',
    where: 'Bisseghem aerodrome by Courtrai',
    mine: 'Sopwith Camel',
    type: 'camel',
    hour: 'early',
    cloud: 0.55,
    wind: 7,
    foes: many('albatros', 2),
    sheds: true,
    head: 'Just as in the photograph',
    work: 'bomb',
    brief:
      'You are Lieutenant Crang of 70 Squadron, from Toronto. The infantry attack at Langemarck this morning, and you are to keep the German scouts on the ground. Go in low and alone, twenty kilometres behind the lines, and hit the hangars at Bisseghem. You have four 20 lb bombs and no sight for them: come in level at about 150 metres and let go just before the shed goes under your nose. Then go home at the height of the hedges.',
    fact: 'Crang found the field exactly as in the photograph, let a bomb go from about 500 feet, shot into the two canvas hangars with both guns and came back to set a hangar and a two-seater on fire. The plan of the field, the machine guns and the two scouts that come after you are ours. So is the exact place of the field, which we set by eye. That his squadron had the Camel by then is widely said; the booklet does not name the type.',
    src: ['Canadian Airmen and the First World War, Department of National Defence', AIRMEN],
    set(r) {
      const [n, e] = FIELDS.brayelle,
        h = 170 + ground(n, e);
      r.bomb([...[0, 1, 2].map(i => ({ at: [n + 209.5, e - 168 + i * 42], n: 9, e: 15 })), ...[0, 1, 2].map(i => ({ at: [n + 207, e - 40 + i * 30], n: 9, e: 11 }))], '20', 4, 2, h);
      r.run = E;
      r.me = r.b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: [n + 212, e - 3600, h], heading: E, kmh: 165 });
      r.hunters('albatros', [0.36, 0.28], [1500, 1900, 500], 0.95);
      r.nests = [[n + 40, e - 260], [n + 260, e + 160], [n - 120, e + 120]];
      r.men = { side: 'C', pilot: '', type: 'albatros', hitsMade: 0, kills: 0, ground: true, pos: [0, 0, 0] };
      r.heat = 0;
    },
    tick(r) {
      const b = r.b,
        m = r.me;
      // the machine guns round the field: they need a few seconds to wake up, and shoot badly at something so fast and so low
      const up = m.alt - ground(m.pos[0], m.pos[1]);
      if (!m.out && up < 700 && b.t > (r.heat || 0)) {
        const p = r.nests.map(q => [Math.hypot(q[0] - m.pos[0], q[1] - m.pos[1]), q]).sort((x, y) => x[0] - y[0])[0];
        r.heat = b.t + (b.rand() < 0.12 ? 1.4 + b.rand() * 2 : 0.11);
        if (p[0] < 800 && (r.woken ??= b.t + 4) < b.t) {
          const from = [...p[1], -ground(...p[1]) - 2],
            T = Math.hypot(p[0], up) / 700,
            d = m.pos.map((k, i) => k + m.v[i] * T - from[i]),
            L = Math.hypot(...d) || 1;
          b.guns.shoot(from, d.map(k => (k / L) * 745 + (b.rand() - 0.5) * 95), r.men, b.rand() < 0.5);
        }
      }
      if (r.leftAt && b.t - r.leftAt > 150) for (const q of b.brains) q.quit = true; // they have their own field to see to
      bombard(r);
    },
  },
  guynemer: {
    title: 'Guynemer does not come back',
    date: '11 September 1917',
    where: 'over Poelcapelle',
    mine: 'SPAD',
    hour: 'morning',
    cloud: 0.6,
    wind: 6,
    foes: many('albatros', 3),
    brief:
      'You are Captain Guynemer, twenty-two years old, with more than fifty victories. Beside you flies Lieutenant Bozon-Verduraz. Near Poelcapelle there is a German two-seater, alone, as if nobody had told him who hunts here. Look behind you before you go down, and again after.',
    fact: 'Bozon-Verduraz turned to meet other Germans who were coming down, and when he looked again his captain was gone. A German patrol is said to have found the body; then the shells took it and the machine. Leutnant Wissemann of Jasta 3 was given the credit; the French official account says a two-seater\'s gunner did it. He flew a SPAD XIII; ours is the VII. The two-seater was a Rumpler; ours is a D.F.W. The three scouts and the weather are ours.',
    src: ['Georges Guynemer, French Ministry of Defence, 2007', 'https://www.cheminsdememoire.gouv.fr/sites/default/files/editeur/BrochureGuynemerSGADMPA2007.pdf'],
    set(r) {
      const [n, e] = place(50.917, 2.958);
      r.me = r.b.add({ type: 'spad', side: 'A', player: true, pilot: 'You', at: [n - 300, e - 650, 3750], heading: 1.1, kmh: 180 });
      r.b.add({ type: 'spad', side: 'A', pilot: 'Bozon-Verduraz', skill: 0.6, at: [n - 380, e - 730, 3780], heading: 1.1, kmh: 180, lead: r.me, slot: [-80, -70, -20], sees: 2500 });
      r.him = r.b.add({ type: 'dfw', side: 'C', pilot: '', job: 'run', skill: 0.4, at: [n, e, 3450], heading: 0.4, kmh: 145, route: [[n + 2500, e + 1500, 3400], [n + 3000, e + 9000, 3000]] });
      r.come = () => {
        const m = r.me;
        let lead = null;
        for (let i = 0; i < 3; i++) {
          const a = r.b.add({ type: 'albatros', side: 'C', pilot: i ? '' : 'Wissemann', skill: i ? 0.3 : 0.45, at: [m.pos[0] + 1100 + 50 * i, m.pos[1] + 1500 + 45 * i, m.alt + 650 + 15 * i], heading: -2.2, kmh: 170, lead, slot: [-50 * i, 45 * (i % 2 ? 1 : -1), -10], sees: 6000 });
          lead ||= a;
        }
        r.b.events.push({ kind: 'word', text: 'Scouts above you, in the sun!', s: 4 });
      };
    },
    tick(r) {
      if (!r.wave && (r.b.t > 75 || r.him.out)) {
        r.wave = r.b.t;
        r.come();
      }
      const m = r.me,
        got = r.him.out;
      if (r.wave && (r.b.t - r.wave > 200 || out(r, 'C') - got > 1)) for (const b of r.b.brains) if (b.ac.side === 'C') b.quit = true;
      if (!got && r.him.pos[1] > front(r.him.pos[0]) + 9000) r.away = true;
      r.order = got || r.away ? 'Get home, west' : 'The two-seater. Watch behind you';
      const left = r.b.planes.filter(p => p.side === 'C' && !p.out && p !== r.him && !p.brain.quit).length;
      if (r.wave && (got || r.away) && (m.pos[1] < front(m.pos[0]) - 1200 || !left)) r.end(got ? 'won' : 'lost', got ? 'Guynemer comes back' : 'He got away', got ? `The schoolchildren of France would have had another story. ${count(r)}` : 'But you are alive, and that is more than history allowed.');
      if (r.b.t > 700) r.end(got ? 'won' : 'lost', 'Out of petrol, nearly', count(r) || 'You turn for home with nothing to report.');
    },
  },
  // The same fight as among the famous ones, over the ground it was fought over
  voss17: {
    ...FAMOUS.voss,
    where: 'over Poelcapelle, where it happened',
    set(r) {
      const [n, e] = place(50.917, 2.958);
      FAMOUS.voss.set(r, n, e - front(n));
    },
  },
};
Object.assign(FLIGHTS, COAST);
for (const [id, f] of Object.entries(FLIGHTS)) f.id = id;
export const ORDER = ['baron', 'black', 'gothas', 'bisseghem', 'guynemer', 'voss17', ...SEA];

// One of the fights above, from start to end. The bombing flight is a Sortie like the others of its kind
export class Flown {
  constructor(id, rand = Math.random, story = FLIGHTS[id]) {
    const s = (this.story = story);
    this.id = id;
    this.def = { hour: s.hour, cloud: s.cloud, haze: s.haze, wind: s.wind, foes: s.foes, prey: 'enemy aircraft', sea: s.sea };
    this.late = s.foes.length ? 1 : 0;
    this.b = new (s.battle || Battle)(rand);
    if (!s.battle) this.b.flak = () => {};
    this.b.sun = SUN[s.hour] || SUN.morning;
    this.order = '';
    air.wind = [0, s.wind];
    s.set(this);
  }
  get foesLeft() {
    return [...this.b.planes.filter(p => p.side !== this.me.side && !p.out), ...this.b.balloons.filter(q => q.free && !q.out && q.side !== this.me.side)];
  }
  end(how, head, text) {
    this.result ||= { how, head, text };
  }
  step(dt) {
    this.b.step(dt);
    const m = this.me;
    if (m.out && !this.result) this.end('dead', m.landed ? 'Down in one piece' : 'Killed in action', '');
    if (!this.result) this.story.tick(this, dt);
    else if (!m.crashed && this.result.how !== 'dead' && this.b.t - (this.at ??= this.b.t) > 5) this.done = true;
    if (m.crashed && (this.wait = (this.wait || 0) + dt) > 3) this.done = true;
  }
}
export const fly = (id, rand) => (FLIGHTS[id].work ? new Sortie(FLIGHTS[id], rand) : new Flown(id, rand));
