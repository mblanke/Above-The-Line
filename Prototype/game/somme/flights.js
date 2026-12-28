// Flights over the Somme, over the ground where they happened. Rules only; no graphics here.
// What is known of each, what is guessed and where it comes from: docs/somme.md. The words "ours" in a fact mark what was made up.
import { front } from '../battle.js';
import { FAMOUS, Famous, count } from '../famous.js';
import { Flown } from '../flanders/flights.js';
import { place } from '../country.js';
import '../pioneers.js';

const E = Math.PI / 2,
  W = -Math.PI / 2;
const down = (r, side) => r.b.planes.filter(p => p.side === side && p.out).length,
  mine = r => r.b.planes.filter(p => p.side !== r.me.side && p.creditTo === r.me).length;

export const SOMME = {
  ball: {
    title: 'Three in one evening',
    date: '22 August 1916',
    where: 'between Bapaume and Vaux',
    mine: 'Nieuport 17',
    hour: 'evening',
    cloud: 0.35,
    wind: 6,
    foes: [['roland'], ['roland'], ['roland'], ['roland'], ['roland']],
    brief:
      'You are Albert Ball of 11 Squadron, twenty years old last week, and you hunt alone. There are Rolands ahead over Bapaume, the fat two-seaters the men call Walfisch. They are faster than you are. But nobody in one can see what is underneath him, and that is where you like to be. Get close, tip the gun back and shoot upwards. When the drum is empty, there are always more of them.',
    fact: 'Ball destroyed three Roland C.IIs on this one flight, the first west of Bapaume at about seven and the others near Vaux in the next three quarters of an hour. He was the first in the Royal Flying Corps to do that. Then he fought fourteen Germans far behind their lines and came back shot to pieces, with hardly any petrol. How many Rolands there are here, where each one flies and the weather are ours.',
    src: ['Albert Ball, citing Shores 1990 and Bowyer 2004', 'https://en.wikipedia.org/wiki/Albert_Ball'],
    set(r) {
      const [n, e] = place(50.094, 2.792);
      r.me = r.b.add({ type: 'nieuport', side: 'A', player: true, pilot: 'You', at: [n, e - 900, 2150], heading: E, kmh: 160 });
      // they go round over the same few kilometres, as machines at work do
      const ring = at => [0, 1, 2, 3].map(q => [at[0] + 1500 * Math.sin(q * 1.57), at[1] + 2200 * Math.cos(q * 1.57), at[2]]);
      r.come = (k, at, heading) => {
        let lead = null;
        for (let i = 0; i < k; i++) {
          const a = r.b.add({ type: 'roland', side: 'C', pilot: '', skill: 0.44 - 0.04 * i, at: [at[0] - 70 * i, at[1] + 60 * i, at[2] + 20 * i], heading, kmh: 145, lead, job: 'work', slot: [-60 * i, 55 * (i % 2 ? 1 : -1), 10], route: lead ? [] : ring(at), sees: 1500 });
          lead ||= a;
        }
      };
      r.come(3, [n + 120, e + 200, 2400], E);
    },
    tick(r) {
      if (!r.more && (down(r, 'C') >= 2 || r.b.t > 150)) {
        r.more = true;
        const m = r.me.pos;
        r.come(2, [m[0] - 1300, m[1] + 1500, Math.max(1500, r.me.alt + 250)], W);
        r.b.events.push({ kind: 'word', text: 'More of them, from the south-east!', s: 4 });
      }
      const n = mine(r),
        left = r.b.planes.filter(p => p.side === 'C' && !p.out && !p.brain.quit).length;
      r.order = `Yours: ${n} of 3`;
      if (n >= 3) return r.end('won', 'Three, like Ball', 'Nobody in the Royal Flying Corps had done that before this evening.');
      if ((r.more && !left) || r.b.t > 600) r.end(n ? 'won' : 'lost', n ? 'The sky is empty again' : 'They all got away', count(r) || 'Not one of them fell to you.');
    },
  },
  // The same fight as among the famous ones, over the ground it was fought over
  hawker: {
    ...FAMOUS.hawker,
    where: 'south of Bapaume, where it happened',
    set(r) {
      FAMOUS.hawker.set(r, place(50.056, 2.9)[0]);
    },
  },
  last: {
    ...FAMOUS.last,
    where: 'over the Somme near Vaux, where it happened',
    set(r) {
      FAMOUS.last.set(r, place(49.934, 2.6)[0]);
    },
  },
  bridges: {
    title: 'The bridges of the Somme',
    date: '9 August 1918',
    where: 'over Brie, south of Péronne',
    mine: 'Fokker D.VII',
    hour: 'evening',
    cloud: 0.4,
    wind: 6,
    foes: [['strutter'], ['strutter'], ['strutter'], ['strutter'], ['strutter'], ['camel'], ['camel']],
    brief:
      'Yesterday the front broke in front of Amiens. Everything we have left must come back over the Somme, and everything that is to stop them must come forward over it, on a handful of bridges. The English know that too. Bombers are on their way to the bridge at Brie, with Camels above them. Lothar von Richthofen leads. Go for the bombers and leave the Camels to look for you.',
    fact: 'The Royal Air Force flew some seven hundred sorties against these bridges and did not break one of them. On 9 August, 107 Squadron lost five of twelve D.H.9s in a single attack. Jagdgeschwader I had been reduced from fifty aircraft to eleven. Sopwith two-seaters stand in for the D.H.9s. That you are there, who flies beside you, the numbers and the courses are ours, and nobody has mapped the trenches below for us.',
    src: ['The RAF at the Battle of Amiens, Western Front Association', 'https://www.westernfrontassociation.com/world-war-i-articles/2026/august/the-raf-at-the-battle-of-amiens-8-11-august-1918/'],
    set(r) {
      const [n, e] = place(49.873, 2.925);
      r.bridge = [n, e];
      r.me = r.b.add({ type: 'd7', side: 'C', player: true, pilot: 'You', at: [n + 700, e - 300, 2300], heading: W, kmh: 165 });
      ['Lothar v. Richthofen', 'Löwenhardt', '', ''].forEach((pilot, i) =>
        r.b.add({ type: 'd7', side: 'C', pilot, skill: [0.68, 0.68, 0.5, 0.45][i], at: [n + 640 - 70 * i, e - 240 + 60 * i, 2320 + 10 * i], heading: W, kmh: 165, lead: i ? r.me : null, slot: [-60 * i, 60 * (i % 2 ? 1 : -1), -10], route: i ? [] : [[n, e - 3500, 1900]], sees: 5000 }),
      );
      let lead = null;
      r.bombers = Array.from({ length: 5 }, (_, i) => {
        const s = (i % 2 ? 1 : -1) * ((i + 1) >> 1);
        return r.b.add({ type: 'strutter', side: 'A', pilot: '', job: 'ward', skill: 0.2, at: [n + 70 * s, e - 4600 - 60 * Math.abs(s), 1750 + 12 * i], heading: E, kmh: 135, route: [[n + 60 * s, e, 1750 + 12 * i], [n + 900 + 60 * s, e - 900, 1750], [n + 900 + 60 * s, front(n) - 6000, 1700]] });
      });
      for (let i = 0; i < 2; i++) {
        const a = r.b.add({ type: 'camel', side: 'A', pilot: '', skill: 0.44 - 0.05 * i, at: [n - 200 - 60 * i, e - 5500 - 50 * i, 2450 + 20 * i], heading: E, kmh: 165, lead, slot: [-50 * i, 50 * (i % 2 ? 1 : -1), 10], route: i ? [] : [[n, e - 800, 2350]], sees: 2600 });
        lead ||= a;
      }
    },
    tick(r) {
      const out = r.bombers.filter(b => b.out).length;
      for (const b of r.bombers) if (!b.out && Math.hypot(b.pos[0] - r.bridge[0], b.pos[1] - r.bridge[1]) < 350) b.dropped = true;
      const through = r.bombers.filter(b => b.dropped).length;
      r.order = `Bombers down: ${out} of 2. Over the bridge: ${through}`;
      if (out >= 2) return r.end('won', 'The bridge is still there', `${count(r)} ${through ? through + ' of them got as far as the bridge.' : 'Not one of them got as far as the bridge.'}`.trim());
      const left = r.bombers.filter(b => !b.out && b.pos[1] > front(b.pos[0]) - 500).length;
      if (!left || r.b.t > 600) r.end(out ? 'won' : 'lost', out ? 'One of them stays here' : 'They bombed and went home', 'The bridge still stands. The bombs fell in the marsh. ' + count(r));
    },
  },
};
for (const [id, f] of Object.entries(SOMME)) f.id = id;
export const ORDER = ['ball', 'hawker', 'last', 'bridges'];

export const fly = (id, rand) => new (FAMOUS[id] ? Famous : Flown)(id, rand, SOMME[id]);
