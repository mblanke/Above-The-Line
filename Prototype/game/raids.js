// The night raids: four real nights and one made up, flown over our own ground. Rules only; raiders.js holds how everything behaves, giants.js draws it.
// What is known, what is guessed and where each night really happened: docs/raids.md.
import { NightBattle } from './raiders.js';
import { ground, front } from './battle.js';
import { air, ending } from './sim.js';
import { place } from './country.js';
import { Weather } from './weather.js';

const WIKI = 'https://en.wikipedia.org/wiki/', TOWN = place(50.349, 2.592), mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;      // Aubigny, behind the British lines, stands in for every target
const by = (p, dn, de, h) => [p[0] + dn, p[1] + de, h];
// The lights and guns round a target
const defend = (b, lamps, guns = 6, wide = 2300) => { b.lights(TOWN[0], TOWN[1], lamps, wide); for (let i = 0; i < guns; i++) b.batteries.push([TOWN[0] + Math.cos(i * 1.1 + .3) * wide * .7, TOWN[1] + Math.sin(i * 1.1 + .3) * wide * .8]); };

export const RAIDS = {
  sl11: {
    title: 'The first one down', date: '3 September 1916, a quarter past two', where: 'over Cuffley in Hertfordshire', mine: 'B.E.2c with one gun pointing up', moon: .2, moonAt: [285, 9], cloud: .22, wind: 3, foes: [], tag: 'reconstructed',
    brief: 'You are Lieutenant Leefe Robinson of 39 Squadron. Sixteen airships set out for England tonight. In two years nobody has shot one down over Britain. You have been up for three hours, you have already lost one behind a cloud, and now the lights have found another. Your gun fires upwards, so you must fly beneath her. You have three drums of a new mixture, and nobody is sure that it works.',
    fact: 'Robinson flew along under her and spread one drum from bow to stern. Nothing happened. He gave her a second along the side. Nothing. Then he went in close behind and put the whole of the third into one place under the tail. "I hardly finished the drum before I saw the part fired at glow." She was the wooden-framed SL 11. All sixteen of her crew died. He was given the Victoria Cross two days later.', src: ['RAF Museum: Destruction of a "baby killer"', 'https://www.rafmuseum.org.uk/blog/destruction-of-a-baby-killer/'],
    set(r) { const p = by(TOWN, 900, -3800, 3500); defend(r.b, 9); r.her = r.b.ship('sl11', p, 1.35, [by(TOWN, 200, 300), [TOWN[0] - 700, TOWN[1] + 6000], [TOWN[0] - 200, front(TOWN[0]) + 6000]]); r.her.bags.forEach(b => b.holes = 2); r.me = r.b.add({ type: 'be2c_night', side: 'A', player: true, pilot: 'You', at: by(p, -640, -560, 3680), heading: 1.0, kmh: 118 }); },
    tick: hunt,
  },
  l31: {
    title: 'Mathy', date: '1 October 1916, ten to midnight', where: 'over Potters Bar', mine: 'B.E.2c with one gun pointing up', moon: .15, moonAt: [262, 7], cloud: .15, wind: -4, foes: [], tag: 'reconstructed',
    brief: 'You are Second Lieutenant Tempest. Heinrich Mathy has raided England fourteen times and come home every time. His L 31 is one of the new giants: almost two hundred metres long, with ten machine guns. Every searchlight north of London is on her, and the shells are bursting round her. Your petrol pump has failed, so you are working the spare by hand, and you cannot climb. You have height on her now. She will drop her bombs and go up like a lift. Dive, and do not let her get above you.',
    fact: 'Tempest dived straight at her through the shell bursts, fired into her bows, went underneath firing, then came round behind her tail. He saw her "begin to go red inside like an enormous Chinese lantern". She shot up, then came down on him, and he had to throw his machine out of her way. Mathy jumped. Some accounts say he was still alive when they found him.', src: ['Wulstan Tempest', WIKI + 'Wulstan_Tempest'],
    set(r) { const p = by(TOWN, 1500, -2300, 3850); defend(r.b, 13, 9); r.her = r.b.ship('l31', p, 2.5, [by(TOWN, -300, -500), [TOWN[0] - 1500, TOWN[1] + 4200], [TOWN[0] + 500, front(TOWN[0]) + 6000]]); r.her.route[0][2] = 'bombs'; r.her.stick = 28; r.me = r.b.add({ type: 'be2c_night', side: 'A', player: true, pilot: 'You', at: by(p, -1100, 900, 4280), heading: -.75, kmh: 118 }); r.me.hp.engine = .94; },
    tick: hunt,
  },
  wickford: {
    title: 'A bomber in the dark', date: '28 January 1918, about ten at night', where: 'over Wickford in Essex', mine: 'Sopwith Camel', moon: 1, moonAt: [150, 58], cloud: .18, wind: 4, foes: [['gotha']], tag: 'reconstructed',
    brief: 'You are Captain Hackwill of 44 Squadron, and Lieutenant Banks is with you. The Gothas come at night now. A single bomber in the dark is a pair of blue exhaust flames and nothing else. The searchlights have just touched one on its way home from London. No fighter pilot has ever brought a bomber down at night over Britain. Come up from behind and below, and mind the tunnel: the man in the tail can shoot down through the floor.',
    fact: 'Hackwill and Banks kept at the Gotha for what their citation calls a considerable time, under fire from it all the while. It went down in flames near Wickford, and its three men were killed. It was the first aeroplane brought down by night fighters over Britain. Both pilots were given the Military Cross.', src: ['George Hackwill', WIKI + 'George_Hackwill'],
    set(r) { const p = by(TOWN, 300, -2600, 3050); defend(r.b, 7, 0); r.prey = [r.b.raider({ type: 'gotha', at: p, heading: 1.5, kmh: 122, route: [by(TOWN, 200, 3000, 3050), [TOWN[0] - 900, front(TOWN[0]) + 9000, 2700]] })]; r.me = r.b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: by(p, -700, -1300, 2950), heading: 1.1, kmh: 165 }); r.b.add({ type: 'camel', side: 'A', pilot: 'Banks', skill: .5, at: by(p, -780, -1380, 2960), heading: 1.1, kmh: 165, lead: r.me, slot: [-50, 60, -10] }); r.order = 'Find the Gotha. The lights are on it'; },
    tick: chase,
  },
  giant: {
    title: 'The giant', date: '10 August 1918, at night', where: 'over Talmas, forty kilometres south-west of Arras', mine: 'Sopwith Camel', moon: .16, moonAt: [262, 8], cloud: .2, wind: -3, foes: [['staaken']], tag: 'reconstructed',
    brief: 'You are Captain Yuille of 151 Squadron, a squadron raised to fly and fight at night. The lights have caught something, and it is not a Gotha. It is as wide as seven Camels are long, with several engines, a crew like a ship\'s, and guns in front, on top and underneath. It is here to bomb. Go in close: at this size it always looks nearer than it is.',
    fact: 'She was R.43. The searchlights held her while she was bombing, and Yuille closed in and set her on fire. One of her bombs went off when she hit the ground, and nobody got out: seven men in one account, nine in another. The aeroplane drawn here is the slightly older R.VI: R.43 was an R.XIV, with a fifth engine.', src: ['Zeppelin-Staaken R.XIV, quoting Haddow and Grosz', 'https://flyingmachines.ru/Site2/Crafts/Craft25535.htm'],
    set(r) { const p = by(TOWN, -1300, 5200, 2600); defend(r.b, 10, 7); r.prey = [r.b.raider({ type: 'staaken', at: p, heading: -1.4, kmh: 112, drops: 18, route: [[...by(TOWN, 0, 500, 2600), 'bombs'], by(TOWN, 1500, -2200, 2650), by(TOWN, 3000, 1500, 2650), [TOWN[0] + 3500, front(TOWN[0]) + 9000, 2600]] })]; r.me = r.b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: by(TOWN, -2400, 1500, 2550), heading: .7, kmh: 165 }); r.order = 'Stop the giant before it reaches the town'; },
    tick: chase,
  },
  night: {
    title: 'One long night', date: 'A night in June 1918', where: 'made up, but typical', mine: 'Sopwith Camel', moon: .85, moonAt: [165, 38], cloud: .25, wind: 2, foes: [['gotha'], ['staaken']], tag: 'generated',
    brief: 'They come one at a time, a few minutes apart, each finding its own way to the town behind you. Three Gothas and one giant. You have a full load of cartridges, two friends in the air, and a ring of searchlights. Stop as many as you can before they bomb, and remember that five hundred rounds is not many.',
    fact: 'Made up. Gothas and giants did bomb behind the British lines at night that summer, but this raid, its pilots and its town are ours.', src: ['Gotha G.V', WIKI + 'Gotha_G.V'],
    set(r) {
      defend(r.b, 12, 7, 2600); r.due = [[0, 'gotha'], [75, 'gotha'], [150, 'staaken'], [225, 'gotha']]; r.prey = []; r.total = r.due.length; r.me = r.b.add({ type: 'camel', side: 'A', player: true, pilot: 'You', at: by(TOWN, 200, 1200, 2500), heading: 1.4, kmh: 165 }); for (const i of [0, 1]) r.b.add({ type: 'camel', side: 'A', pilot: '', skill: .4, at: by(TOWN, -500 + i * 1500, 500, 2750), heading: 1.5, kmh: 160 });
      r.come = type => { const n = (r.b.rand() - .5) * 5000, h = 2200 + r.b.rand() * 700; r.prey.push(r.b.raider({ type, at: by(TOWN, n, 6500, h), heading: -1.57, kmh: 120, drops: type === 'gotha' ? 12 : 18, route: [[...by(TOWN, (r.b.rand() - .5) * 700, 200, h), 'bombs'], by(TOWN, n > 0 ? 2500 : -2500, -1200, h), [TOWN[0] + (n > 0 ? 4000 : -4000), front(TOWN[0]) + 6000, h]] })); };
    },
    tick(r, dt) {
      while (r.due.length && r.b.t >= r.due[0][0]) r.come(r.due.shift()[1]); const down = r.prey.filter(p => p.out).length, home = r.prey.filter(p => gone(p)).length; for (const p of r.prey) if (gone(p)) p.left = true;
      const over = !r.due.length && down + home >= r.total && r.prey.every(p => p.left || p.crashed || p.out && r.b.t - (p.t0 ??= r.b.t) > 12), dry = r.me.spent && r.b.t - (r.empty ??= r.b.t) > 25;
      // As in chase(): once the last bomb is gone and you have seen none of them for two minutes, or it has gone on far too long, the rest have slipped away. A shot-up one can wander over our side for a quarter of an hour
      const up = r.prey.filter(p => !p.out && !p.left); if (r.due.length || !up.length || up.some(p => p.load > 0 || p.brain.route[0]?.[3] === 'bombs' || r.b.sees(r.me, p))) r.lastSeen = r.b.t; const lost = r.b.t - (r.lastSeen ??= r.b.t) > 120 || !r.due.length && r.b.t > 1000;
      r.order = r.me.spent ? 'Out of ammunition' : `Raiders down: ${down} of ${r.total}`; if (over || dry || lost) { const mine = r.prey.filter(p => p.creditTo === r.me).length; r.end(down >= 2 ? 'won' : 'lost', down === r.total ? 'Not one got home' : `${down} of ${r.total} brought down`, `${mine} of them ${mine === 1 ? 'was' : 'were'} yours. ${lost && !over && !dry ? 'The dark has the rest. ' : ''}${r.b.fell ? r.b.fell + ' bombs fell.' : 'Not one bomb fell.'}`); }
    },
  },
};
const gone = p => !p.out && p.pos[1] > front(p.pos[0]) + 700;

// Hunting an airship from below
function hunt(r) {
  const s = r.her, m = r.me, b = r.b; if (s.burning) { r.order = s.crashed ? '' : s.burning < 14 ? 'She is alight! Get out from under her' : ''; if (s.crashed || s.burning > 95) { r.after ??= b.t; if (b.t - r.after > 5) r.end('won', r.story === RAIDS.l31 ? 'L 31 is down' : 'She is down', `It took you ${mmss(r.lit)}, and ${s.hits} hits. ${b.fell ? b.fell + ' bombs had fallen.' : ''}`.trim()); } r.lit ??= b.t; return; }
  if (m.spent) { r.empty ??= b.t; r.order = 'That was the last drum'; if (b.t - r.empty > 6) return r.end('lost', 'She got away', `All your ammunition is gone. You hit her ${s.hits} times, spread over too much of her.`); return; }
  const R = s.gap(m.pos), over = m.alt > s.alt - 20; if (s.pos[1] > front(s.pos[0]) + 900 || R > 7000) return r.end('lost', 'She got away', 'She is over the lines and on her way home.');
  r.order = R > 900 ? 'Close in on the airship' : over ? 'Get below her. Your gun points up' : m.drums === 0 ? 'Last drum. Every round into one place' : s.hits > 45 ? 'No good spread out. Put a whole drum into one place' : 'Stay under her, put the ring on her and fire';
}
// Hunting bombers
function chase(r) {
  const b = r.b, p = r.prey[0], m = r.me; if (p.out) { r.order = ''; r.after ??= b.t; if (p.crashed || b.t - r.after > 25) r.end('won', p.type === 'gotha' ? 'The Gotha is down' : 'The giant is down', `${p.creditTo === m ? 'She was yours.' : p.creditTo?.pilot ? `${p.creditTo.pilot} had the last of it.` : ''} ${b.fell ? b.fell + ' bombs had fallen.' : ''}`.trim()); return; }
  if (gone(p)) return r.end('lost', p.type === 'gotha' ? 'The Gotha got home' : 'The giant got home', b.fell ? `${b.fell} bombs fell on the town.` : 'It is back over its own lines.'); if (m.spent) { r.empty ??= b.t; const friend = b.planes.find(q => q.side === 'A' && q !== m && !q.out && !q.spent); if (b.t - r.empty > (friend ? 100 : 30)) return r.end('lost', 'Nothing left to fire', 'It flew on into the dark.'); r.order = friend ? `Out of ammunition. It is up to ${friend.pilot} now` : 'Out of ammunition'; return; }
  // With a shot-up engine you can fall behind for good. After two minutes without a sight of it, or far too long over the town, the night is over
  const sees = b.sees(m, p); if (sees || !r.seen) r.lastSeen = b.t; if (b.t - r.lastSeen > 120 || b.t > 1000) return r.end('lost', 'It slipped away', b.fell ? `${b.fell} bombs fell on the town, and the dark did the rest.` : 'The dark has it. But it dropped nothing on the town.');
  r.seen ||= b.sees(m, p); r.order = !b.sees(m, p) ? r.seen ? 'Lost it. Watch for the exhausts and the searchlights' : 'Look for it where the beams meet' : b.fell && p.type === 'staaken' ? 'It has bombed. Do not let it get home' : 'Get in close, behind and below';
}

export class Raid {
  constructor(id, rand = Math.random) { const s = this.story = RAIDS[id]; this.id = id; this.raid = true; this.def = { hour: 'night', moon: s.moon, moonAt: s.moonAt, cloud: s.cloud, haze: s.haze ?? 1, wind: s.wind, foes: s.foes, prey: 'the raider' }; this.late = s.foes.length; this.b = new NightBattle(rand); this.b.moon = s.moon; this.b.def = this.def; this.b.weather = new Weather(this.def); this.order = ''; air.wind = [0, s.wind]; s.set(this); }
  // What the marker points at, once you can see it
  get target() { const p = this.her || (this.prey || []).filter(p => !p.out && !p.left && this.b.sees(this.me, p)).sort((a, b) => Math.hypot(a.pos[0] - this.me.pos[0], a.pos[1] - this.me.pos[1]) - Math.hypot(b.pos[0] - this.me.pos[0], b.pos[1] - this.me.pos[1]))[0]; return p && !p.crashed ? p.pos : null; }
  get foesLeft() { return [...(this.her && !this.her.burning ? [this.her] : []), ...(this.prey || []).filter(p => !p.out)]; }
  get close() { const s = this.her, m = this.me; return !!s && s.gap(m.pos) < 900 && m.alt < s.alt; }    // near enough to need no pointer, and not hidden under your own nose
  sees(p) { return p.crashed || this.b.sees(this.me, p); }
  end(how, head, text) { this.result ||= { how, head, text }; }
  step(dt) { this.b.step(dt); if (this.me.out && !this.result) { this.end('dead', ending(this.me), ''); this.order = this.me.broken && this.me.forgive ? 'Bring her down' : ''; } if (!this.result) this.story.tick(this, dt); else if (!this.me.crashed && this.result.how !== 'dead' && this.b.t - (this.at ??= this.b.t) > 4) this.done = true; if (this.me.crashed) { if (this.result.how === 'dead') this.result.head = ending(this.me); this.wait = (this.wait || 0) + dt; if (this.wait > 3) this.done = true; } }
}
export { TOWN };
