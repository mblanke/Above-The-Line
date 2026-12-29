// Three fights everybody knows, flown over our own ground: none of them happened at Arras. Rules only; no graphics here.
import { Battle, ground, front } from './battle.js';
import { air, ending } from './sim.js';
import { SUN } from './tactics.js';

const WIKI = 'https://en.wikipedia.org/wiki/';
export const FAMOUS = {
  hawker: {
    title: 'Hawker', date: '23 November 1916', where: 'over Bapaume', mine: 'Albatros D.II', hour: 'noon', cloud: .4, wind: 9, foes: [['dh2']],
    brief: 'You are Leutnant von Richthofen, with ten victories. The Englishman below you turns like nobody you have met. He is Major Hawker, who won the Victoria Cross and leads 24 Squadron, though you do not know that yet. His D.H.2 turns tighter than you do. Yours climbs better, and the wind is carrying you both deeper over your own side. Sooner or later he has to run for home.',
    fact: 'They circled down from a great height until Hawker, short of fuel, had to break for his lines. Richthofen\'s guns jammed about fifty yards short of them. He cleared one and fired a last burst, after nine hundred rounds, and Hawker was hit in the head. He fell beside Luisenhof Farm, south of Bapaume. Richthofen called him the British Boelcke.', src: ['Lanoe Hawker', WIKI + 'Lanoe_Hawker'],
    set(r, n = -7000) { const e = front(n) + 3200; r.me = r.b.add({ type: 'albatros_d2', side: 'C', player: true, pilot: 'You', at: [n, e, 2500], heading: .4, kmh: 160 }); r.him = r.b.add({ type: 'dh2', side: 'A', pilot: 'Hawker', skill: .88, at: [n + 520, e + 260, 2440], heading: 3.5, sees: 9e3, kmh: 145 }); r.order = 'Bring him down before he reaches his lines'; },
    tick(r) { const a = r.him; if (a.out) return r.end('won', 'You brought down Hawker', a.cause + '.'); if (r.b.t > 330 && !a.brain.quit) { a.brain.quit = true; r.order = 'He is running for home. Stop him'; } if (r.b.t > 480) a.brain.foe = null; if (a.pos[1] < front(a.pos[0]) - 250) r.end('lost', 'Hawker got home', 'He is over his own trenches, waving. You will hear of him again.'); },
  },
  voss: {
    title: 'Voss, alone', date: '23 September 1917', where: 'over Poelkapelle in Flanders', mine: 'Fokker triplane', hour: 'evening', cloud: .6, wind: 5, foes: [['se5a']],
    brief: 'You are Werner Voss, twenty years old, with forty-eight victories. Your two wingmen could not keep up. Below you is a pair of S.E.5as, and above you, coming down in pairs, is the best flight the British have: McCudden, Rhys-Davids, Hoidge, Maybery, Bowman. Nothing they fly can turn with your triplane, and they are all faster than you. A man on the ground is timing the fight. Last eight minutes.',
    fact: 'Voss had chances to leave and did not take them. He put bullets into nearly every S.E.5a that came at him, and two had to go down. After about eight minutes Hoidge and then Rhys-Davids hit him, and he fell north of Frezenberg. McCudden called him the bravest German airman he had ever fought. Rhys-Davids said, "If I only could have brought him down alive."', src: ['Werner Voss', WIKI + 'Werner_Voss'],
    set(r, n = -2500, over = 600) {
      const e = front(n) + over, at = (dn, de, h) => [n + dn, e + de, h], se = (pilot, skill, p, lead) => r.b.add({ type: 'se5a', side: 'A', pilot, skill, at: p, heading: 1.4, lead, slot: [-40, 45, -8], sees: 9e3, kmh: 180 });
      r.me = r.b.add({ type: 'dr1', side: 'C', player: true, pilot: 'You', at: at(0, 0, 1300), heading: -1.3, kmh: 165 }); se('Hamersley', .3, at(150, -500, 1120)); se('Chidlaw-Roberts', .28, at(60, -640, 1130)); r.order = '';
      r.wave = [[24, [['McCudden', .62], ['Muspratt', .42]], 500], [42, [['Rhys-Davids', .58], ['Cronyn', .38]], -600], [95, [['Hoidge', .56], ['Maybery', .52], ['Bowman', .52]], 300]]; r.come = se;
    },
    tick(r) {
      const t = r.b.t, m = r.me; if (!r.many) { r.many = true; r.b.gang++; } while (r.wave.length && t > r.wave[0][0]) { const [, men, side] = r.wave.shift(); men.forEach(([who, skill], i) => r.come(who, skill, [m.pos[0] + side + i * 60, m.pos[1] - 1150 - i * 50, m.alt + 480 + i * 25])); r.b.events.push({ kind: 'scouts' }); }
      // they came at him in turns: three at a time, while the others climb and wait above
      if (t > (r.turn ?? 0)) { r.turn = t + 22; r.go = ((r.go ?? -1) + 1); const l = r.b.brains.filter(b => b.ac.side === 'A' && !b.ac.out && !b.quit); l.forEach((b, i) => { const on = l.length < 4 || (i - r.go % l.length + l.length) % l.length < 3; b.sees = on ? 9e3 : 0; if (!on) { b.foe = null; const c = m.pos; b.route = [0, 1, 2, 3].map(k => [c[0] + 900 * Math.cos(k * 1.57 + i), c[1] + 900 * Math.sin(k * 1.57 + i), Math.max(m.alt + 450, 900)]); } }); }
      for (const b of r.b.brains) if (b.ac.side === 'A' && (b.ac.hp.engine < .5 || b.ac.hp.pilot < .5)) b.quit = true;
      const left = Math.ceil(480 - t); r.order = left > 0 ? `Hold out: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : ''; const up = r.b.planes.filter(p => p.side === 'A' && !p.out && Math.hypot(p.pos[0] - m.pos[0], p.pos[1] - m.pos[1]) < 6000);
      if (left <= 0) r.end('won', 'Eight minutes', `You are still in the air. Voss was not. ${count(r)}`); else if (!r.wave.length && !up.length) r.end('won', 'The sky is empty', `Nobody has ever done that. ${count(r)}`);
    },
  },
  last: {
    title: 'The last flight', date: '21 April 1918', where: 'over the Somme', mine: 'Red Fokker triplane', hour: 'morning', haze: 1.4, cloud: .35, wind: -7, foes: [['camel'], ['dr1']],
    brief: 'You are the Rittmeister, with eighty victories, in the red triplane. A Camel has just broken out of the fight below you and is running for home, low and alone. He flies like a beginner. An east wind, which is rare here, is pushing all of you over the English side, where every man on the ground has a gun. Get him, and get back. Or let him go, which is what you taught the others to do.',
    fact: 'The Camel was Wilfrid May\'s, on one of his first flights. Richthofen followed him across the Somme, far too low and far too long. Roy Brown dived on him and was credited with the victory, but the bullet came from below and to the right, and most historians now think a machine gunner on the ground fired it. He got the triplane down in a field near Vaux-sur-Somme and died there. He was twenty-five. May lived until 1952.', src: ['Manfred von Richthofen', WIKI + 'Manfred_von_Richthofen'],
    set(r, n = -9500) {
      const e = front(n), low = q => Math.max(0, ground(...q)) + 60, west = [1500, 3500, 6000, 9000].map((d, i) => [n + (i % 2 ? 260 : -260), e - d]); r.me = r.b.add({ type: 'dr1', livery: 'triplane_red', side: 'C', player: true, pilot: 'You', at: [n, e + 900, 420], heading: -Math.PI / 2, kmh: 175 });
      r.him = r.b.add({ type: 'camel', side: 'A', pilot: 'May', job: 'run', skill: .2, at: [n + 30, e + 480, 330], heading: -Math.PI / 2, kmh: 175, route: west.map(q => [...q, low(q)]) }); r.b.add({ type: 'camel', side: 'A', pilot: 'Brown', skill: .5, at: [n + 250, e + 1900, 900], heading: -Math.PI / 2, sees: 9e3, kmh: 185 });
      for (const [i, pilot] of ['Wolfram', ''].entries()) r.b.add({ type: 'dr1', side: 'C', pilot, skill: .45, at: [n + 900 + i * 90, e + 1500, 1000 + i * 40], heading: 1, kmh: 165 }); for (const i of [0, 1]) r.b.add({ type: 'camel', side: 'A', pilot: '', skill: .5, at: [n + 1200 + i * 90, e + 1300, 1080 + i * 30], heading: 3.6, kmh: 165 });
      r.order = 'Catch the Camel, or turn back'; r.gunners = { side: 'A', pilot: '', type: 'camel', hitsMade: 0, kills: 0, ground: true, pos: [0, 0, 0] }; r.heat = 0;
    },
    tick(r, dt) {
      const m = r.me, a = r.him, f = front(m.pos[0]), up = m.alt - ground(m.pos[0], m.pos[1]); if (!a.out) a.throttle = .7;
      if (a.out && !r.got) { r.got = true; r.order = 'Eighty-one. Now get home, east'; } if (!r.got && a.pos[1] < front(a.pos[0]) - 6500) { r.got = 'away'; r.order = 'He is gone. Get home, east'; }
      if (r.got && !m.out && m.pos[1] > f + 500) return r.end(r.got === true ? 'won' : 'lost', r.got === true ? 'Eighty-one, and home' : 'Home without him', r.got === true ? 'You did what he could not: caught his man and got back.' : 'He lives, and so do you. That was the better trade.');
      if (!r.got && r.b.t > 25 && m.pos[1] > f + 1800) return r.end('won', 'You let him go', 'That is your own rule: never follow a man down over his own side. Had he kept it that morning, he would have lived.');
      // the others have fuel for ten minutes, and so has the story
      if (r.got && r.b.t > (r.till ??= r.b.t + 60)) for (const b of r.b.brains) if (b.ac.side === 'A') b.quit = true;
      if (r.b.t > 600 && !m.out) return r.end(r.got === true ? 'won' : 'lost', r.got === true ? 'Eighty-one' : 'Home without him', r.got === true ? 'You caught your man, and nobody has caught you.' : 'He lives, and so do you. That was the better trade.');
      // every rifle and machine gun on the ground, once you are low over the English side
      if (!m.out && up < 330 && m.pos[1] < f - 200 && (r.heat -= dt) < 0) { r.heat = .16 + r.b.rand() * (r.b.rand() < .1 ? 2.2 : .08); if (!r.nest || r.b.rand() < .04) r.nest = [m.pos[0] + (r.b.rand() - .5) * 500, m.pos[1] - r.b.rand() * 350]; const p = [...r.nest, -(ground(...r.nest) + 1.5)], R = Math.hypot(...p.map((k, i) => k - m.pos[i])), T = R / 700, w = () => (r.b.rand() - .5) * 120, aim = m.pos.map((k, i) => k + m.v[i] * T - p[i] - (i === 2 ? 4.9 * T * T : 0)), L = Math.hypot(...aim) || 1; r.b.guns.shoot(p, aim.map(k => k / L * 745 + w()), r.gunners, r.b.rand() < .4); }
    },
  },
};
export const count = r => { const n = r.b.planes.filter(p => p.side !== r.me.side && p.creditTo === r.me).length; return n ? `You brought down ${n}.` : ''; };

export class Famous {
  constructor(id, rand = Math.random, story = FAMOUS[id]) { const s = this.story = story; this.id = id; this.def = { hour: s.hour, cloud: s.cloud, haze: s.haze, foes: s.foes, prey: 'S.E.5as' }; this.late = 1; this.b = new Battle(rand); this.b.flak = () => {}; this.b.sun = SUN[s.hour]; air.wind = [0, s.wind]; s.set(this); }
  get foesLeft() { return this.b.planes.filter(p => p.side !== this.me.side && !p.out); }
  end(how, head, text) { this.result ||= { how, head, text }; }
  step(dt) { this.b.step(dt); if (this.me.out && !this.result) { this.end('dead', ending(this.me), ''); this.order = this.me.broken && this.me.forgive ? 'Bring her down' : ''; } if (!this.result) this.story.tick(this, dt); else if (!this.me.crashed && this.result.how !== 'dead' && this.b.t - (this.at ??= this.b.t) > 5) this.done = true; if (this.me.crashed) { if (this.result.how === 'dead') this.result.head = ending(this.me); this.wait = (this.wait || 0) + dt; if (this.wait > 3) this.done = true; } }
}
export const PAINTS = { triplane_red: { all: '#a81a14', tail: '#a81a14', rudder: '#e9e5d8', wings: '#a81a14' } };
