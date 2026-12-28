// The two-seaters' own work: photographing the lines, bombing by day and by night, and fighting with a gun at each end. Rules only; no graphics here.
// What is known, what is guessed and where it comes from: docs/two-seaters.md
import { Battle, ground, front } from './battle.js';
import { NightBattle } from './raiders.js';
import { air, clamp, dist, ending } from './sim.js';
import { SUN } from './tactics.js';
import { FIELDS, RAILS, place, town } from './country.js';
import { DROCOURT } from './artois.js';
import { Weather } from './weather.js';
import { Rack, Camera, impact, miss } from './stores.js';

const E = Math.PI / 2, W = -Math.PI / 2, VIMY = 'https://www.canada.ca/en/department-national-defence/maple-leaf/rcaf/2019/04/air-power-and-the-battle-for-vimy-ridge.html', BLOODY = 'https://bjmh.gold.ac.uk/index.php/bjmh/article/download/790/912/1013';
const many = (type, n) => Array.from({ length: n }, () => [type]), flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A strip of ground to photograph: a line and the ground beside it, as places that must each show on a plate
const strip = (line, sides, step = 110) => { const out = []; let L = 0; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], d = flat(a, b), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; for (; L < d; L += step) for (const o of sides) out.push({ at: [a[0] + u[0] * L - u[1] * o, a[1] + u[1] * L + u[0] * o], mid: o === 0 }); L -= d; } return out; };
// The night over the aerodrome. The lights and the guns want you, and nobody comes up to meet you
class Dark extends NightBattle {
  think(b, dt) { return Battle.prototype.think.call(this, b, dt); }
  gunner(a, dt) { return Battle.prototype.gunner.call(this, a, dt); }
  step(dt) {
    super.step(dt); for (const e of this.events) if (e.kind === 'archie' && !e.felt) { e.felt = true; for (const a of this.planes) { if (a.crashed) continue; const R = dist(e.at, a.pos); if (R > 14) continue; this.events.push({ kind: 'torn', a, from: a.local(e.at) }); a.hp.spar = Math.max(0, a.hp.spar - .2); a.hp.controls *= .85; } }
    // machine guns round the field, at whoever is low and lit or close overhead
    if ((this.rattle = (this.rattle ?? 3) - dt) > 0) return; this.rattle = .1; if ((this.pause = (this.pause || 0) - .1) < -1.2) { this.pause = 1 + this.rand() * 2.6; this.nest = this.nests[this.rand() * this.nests.length | 0]; this.prey = this.planes.filter(p => p.raider && !p.out && flat(p.pos, this.nest) < 900 && p.alt < 1100).sort((p, q) => q.lit - p.lit)[0]; } if (this.pause > 0 || !this.prey || this.prey.out) return;
    const p = [...this.nest, -ground(...this.nest) - 2], m = this.prey, T = dist(p, m.pos) / 640, d = m.pos.map((k, i) => k + m.v[i] * T - p[i] - (i === 2 ? 4.9 * T * T : 0)), L = Math.hypot(...d) || 1, w = () => (this.rand() - .5) * (m.lit > .3 ? 60 : 110); this.guns.shoot(p, d.map(k => k / L * 745 + w()), this.men, this.rand() < .5);
  }
}

export const JOBS = {
  ridge: {
    title: 'The ridge on glass', date: 'The first week of April 1917', where: 'Vimy Ridge', mine: 'B.E.2c', type: 'be2c', hour: 'morning', cloud: .22, wind: 6, foes: many('albatros_d3', 3), tag: 'generated', work: 'photo',
    brief: 'In a few days the Canadians will climb that ridge, and they want to see every trench on it first. Fly along the German lines at about 2,000 metres, straight and level, while the plates are exposed. The B.E. is slow and your observer sits in front of you, under the wing and among the wires. Three Nieuports are above you. The Albatroses have seen you too.',
    fact: 'This flight is made up; the work was not. 16 Squadron and its B.E.2s did the bulk of the flying for the Canadian Corps at Vimy, and by early March they had photographed every German position on the ridge. The men flew low and straight, and were almost always escorted. In April 1917 the corps squadrons paid for these pictures with some of the heaviest losses of the war.', src: ['Royal Canadian Air Force: Air power and the battle for Vimy Ridge', VIMY],
    set(r) {
      const a = 3300, z = 6300, line = [0, 1, 2, 3, 4].map(i => { const n = a + (z - a) * i / 4; return [n, front(n) + 430]; }), h = 2050; r.film(line, [-330, 0, 330], h); r.me = r.b.add({ type: 'be2c', side: 'A', player: true, pilot: 'You', at: [a - 2600, front(a) - 1300, h], heading: .55, kmh: 118 });
      for (let i = 0; i < 3; i++) r.b.add({ type: 'nieuport', side: 'A', pilot: '', skill: .5, at: [a - 2650 - i * 40, front(a) - 1250 + i * 50, h + 260], heading: .5, kmh: 150, lead: r.me, slot: [-60 - 40 * i, (i - 1) * 90, -230], sees: 1300 });
      r.hunters('albatros_d3', [.45, .35, .3], [1250, 900, 420], .13);
    }, tick: photograph,
  },
  thirteenth: {
    title: 'Six of 59 Squadron', date: '13 April 1917, morning', where: 'between Vitry and Étaing', mine: 'R.E.8', type: 're8', hour: 'early', cloud: .3, wind: 7, foes: many('albatros_d3', 5), tag: 'reconstructed', work: 'photo',
    brief: 'Six R.E.8s of 59 Squadron are over the line from Drocourt to Quéant, fourteen kilometres behind the front. One machine carries the camera, and today it is yours. The other five are there to protect it. Your escort has not turned up. Get the line on your plates, then go home in one piece, and keep close to the others: Douai is just over there.',
    fact: 'The escort never found them. Jasta 11, led by Richthofen, shot down all six in about five minutes, and most of the twelve men were killed. Here you have the camera; which of the six carried it, and how they flew, is ours. So is the height, and the Albatroses come in two groups to give you a chance.', src: ['Bloody April Revisited, British Journal for Military History', BLOODY],
    set(r) {
      const T = DROCOURT.p.map(p => place(...p)), on = n => { let i = 1; while (i < T.length - 1 && T[i][0] > n) i++; const [a, b] = [T[i - 1], T[i]], k = (n - a[0]) / (b[0] - a[0]); return [n, a[1] + (b[1] - a[1]) * k]; }, a = 1800, z = -1100, h = 2100; r.film([0, 1, 2, 3].map(i => on(a + (z - a) * i / 3)), [-330, 0, 330], h);
      r.me = r.b.add({ type: 're8', side: 'A', player: true, pilot: 'You', at: [a + 2300, on(a)[1] - 1100, h], heading: 2.75, kmh: 135 });
      [[-45, 45], [-45, -45], [-90, 95], [-90, -95], [-120, 0]].forEach(([x, y], i) => r.b.add({ type: 're8', side: 'A', pilot: '', job: 'work', skill: .4, at: [a + 2300 - x * -.9, on(a)[1] - 1100 + y, h + 10 + i * 6], heading: 2.75, kmh: 135, lead: r.me, slot: [x, y, -10 - i * 5] }));
      r.hunters('albatros_d3', [.62, .5, .4], [-1300, 1000, 450], .13); r.hunters('albatros_d3', [.5, .4], [-300, -1500, 550], 1);
    }, tick: photograph,
  },
  yard: {
    title: 'The yard at Hénin-Liétard', date: '13 April 1917, evening', where: 'Hénin-Liétard, twelve kilometres over the lines', mine: 'F.E.2b', type: 'fe2b', hour: 'evening', cloud: .3, wind: 7, foes: many('albatros_d3', 3), tag: 'reconstructed', work: 'bomb',
    brief: 'Everything the Germans at Arras eat and fire comes along this railway. 25 Squadron is going to break it. Four of you, with eight bombs each, to the yard at Hénin-Liétard and back. Look through the sight and let go when the cross lies on the rails. You have a man in the nose with two guns and nothing at all in front of him. Jasta 11 shot down six machines before breakfast, and it is still about.',
    fact: 'It was a large raid, and 25 Squadron lost three of its F.E.2ds on it. Richthofen, Festner and Wolff of Jasta 11 claimed bombers near Hénin that evening. The history we follow says they were F.E.2ds, with a stronger engine than the F.E.2b you fly here; others call them F.E.2bs. How many bombs each carried is our estimate, and so is every course and height.', src: ['Bloody April Revisited, British Journal for Military History', BLOODY],
    sidings: () => henin().at, set(r) {
      const { c, at } = henin(), h = 1500; r.bomb([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(i => ({ at: at(i * 55), n: 16, e: 16 })), '20', 8, 3, h);
      const back = at(-600), run = Math.atan2(c[1] - back[1], c[0] - back[0]), start = at(-4200); r.me = r.b.add({ type: 'fe2b', side: 'A', player: true, pilot: 'You', at: [start[0], start[1], h], heading: run, kmh: 125 }); r.run = run;
      [[-55, 55], [-55, -55], [-110, 0]].forEach(([x, y], i) => r.mate({ type: 'fe2b', at: [start[0] + x * Math.cos(run) - y * Math.sin(run), start[1] + x * Math.sin(run) + y * Math.cos(run), h + 15 + i * 12], heading: run, kmh: 125, lead: r.me, slot: [x, y, -15 - i * 10], skill: .5 }));
      r.b.add({ type: 'spad', side: 'A', pilot: '', skill: .5, at: [start[0] - 100, start[1] - 100, h + 350], heading: run, kmh: 165, lead: r.me, slot: [-120, 60, -300], sees: 1200 }); r.hunters('albatros_d3', [.62, .45, .4], [-1500, -500, 450], .6);
    }, tick: bombard,
  },
  brayelle: {
    title: 'A visit to La Brayelle', date: 'The night of 5 April 1917', where: 'La Brayelle, Richthofen\'s aerodrome at Douai', mine: 'F.E.2b', type: 'fe2b', hour: 'night', day: '1917-04-05', cloud: .15, wind: 4, foes: [], tag: 'reconstructed', work: 'bomb', night: true,
    brief: 'You are with 100 Squadron, the first in the Royal Flying Corps raised to bomb by night. This is its first raid. Eleven of you go, one after another, to the aerodrome where Jasta 11 sleeps. You have twelve small bombs. The hangars stand in one long row on the north side of the field, so fly along the row and let them go one by one. They have searchlights, and by now they are awake.',
    fact: 'The squadron dropped 128 bombs of twenty pounds and four of forty that night. Four hangars were reported on fire, and one F.E. did not come back. Richthofen wrote about being bombed in his bed at Douai. The nearly full moon is real. The plan of the field, the lights, the guns and the height you come in at are ours.', src: ['No. 100 Squadron RAF, quoting FlyPast, April 2007', 'https://en.wikipedia.org/wiki/No._100_Squadron_RAF'],
    set(r) {
      const [n, e] = FIELDS.brayelle, h = 750, b = r.b; r.bomb([...[0, 1, 2].map(i => ({ at: [n + 209.5, e - 168 + i * 42], n: 9, e: 15 })), ...[0, 1, 2].map(i => ({ at: [n + 207, e - 40 + i * 30], n: 9, e: 11 }))], '20', 12, 2, h); r.run = E;
      b.lights(n + 200, e, 6, 1500); for (let i = 0; i < 4; i++) b.batteries.push([n + Math.cos(i * 1.6) * 900, e + Math.sin(i * 1.6) * 1100]); b.nests = [[n + 40, e - 260], [n + 260, e + 160], [n - 120, e + 120]]; b.men = { side: 'C', pilot: '', type: 'albatros_d3', hitsMade: 0, kills: 0, ground: true, balloon: true, nest: true, pos: [0, 0, 0], t: {} };
      const mark = a => Object.assign(a, { raider: true, lit: 0, alarm: 0 }); r.me = mark(b.add({ type: 'fe2b', side: 'A', player: true, pilot: 'You', at: [n + 60, e - 4600, h], heading: E, kmh: 118 }));
      for (const [i, d] of [-1500, 1300].entries()) mark(r.mate({ type: 'fe2b', at: [n + 209 + (i ? 60 : -40), e - 4600 - d, h + 90 + i * 60], heading: E, kmh: 118, skill: .5, route: [[n + 208, e - 900, h + 60], [n + 208, e + 900, h + 60], [n + 2600, e - 200, h + 100], [n + 2000, front(n) - 6000, h + 200]] }));
    }, tick: bombard,
  },
  bristol: {
    title: 'Fly her like a scout', date: 'April 1917', where: 'east of Arras', mine: 'Bristol F.2A', type: 'bristol', hour: 'morning', cloud: .4, wind: 6, foes: many('albatros_d3', 4), tag: 'generated', work: 'fight',
    brief: '48 Squadron took the new Bristol over the lines on the 5th, six of them, flown the way two-seaters are always flown: in tight formation, leaving it to the observers. Four did not come back. You think they got it wrong. She is as fast as an Albatros and stronger, and she has a gun at each end. Attack with the front one. Let the man behind look after your tail.',
    fact: 'This fight is made up, but the lesson is real. On 5 April Jasta 11 shot down four of 48 Squadron\'s six Bristols on their first patrol. Crews then began to fly her like a single-seater, with the pilot\'s gun as the main weapon and the observer covering the tail, and the Bristol quickly turned the tables.', src: ['The Fighter Built for Two, HistoryNet', 'https://www.historynet.com/the-fighter-built-for-two/'],
    set(r) {
      const n = -900, e = front(n) + 3800, h = 1900; r.me = r.b.add({ type: 'bristol', side: 'A', player: true, pilot: 'You', at: [n, e, h], heading: E, kmh: 165 }); r.b.add({ type: 'bristol', side: 'A', pilot: '', skill: .5, at: [n - 60, e - 70, h + 10], heading: E, kmh: 165, lead: r.me, slot: [-60, 70, -10], sees: 2200 });
      r.hunters('albatros_d3', [.5, .4, .35, .3], [300, 1900, 60], 0); r.need = 3;
    },
    tick(r) { const down = r.foes.filter(p => p.out).length, off = r.foes.filter(p => !p.out && p.brain.quit).length; r.order = `Down or driven off: ${down + off} of ${r.need}`; if (down + off >= r.need) return r.end('won', down >= r.foes.length ? 'Not one of them got away' : 'They have had enough', `${down} down, ${off} driven off damaged or beaten. ${guns(r)}`); },
  },
  dfw: {
    title: 'Counting the English guns', date: 'The first week of April 1917', where: 'behind the British lines north of Arras', mine: 'D.F.W. C.V', type: 'dfw', hour: 'noon', cloud: .3, wind: 5, foes: many('nieuport', 3), tag: 'generated', work: 'photo',
    brief: 'The English have been bombarding for days, and the staff want to know from where. Their batteries stand almost wheel to wheel behind the lines. Photograph them. You go alone, as German two-seaters do, with height and a good engine instead of an escort. Hold her level through their shells until you have the pictures, then nose down and home to the east.',
    fact: 'This flight is made up. The D.F.W. C.V carried a fixed gun for the pilot and a Parabellum on a ring for the observer. The places of the British batteries here are ours, laid out by rule and not from a map.', src: ['DFW C.V', 'https://en.wikipedia.org/wiki/DFW_C.V'],
    set(r) {
      const a = 4300, z = 1500, h = 2350, line = [0, 1, 2, 3].map(i => { const n = a + (z - a) * i / 3; return [n, front(n) - 2100]; }); r.film(line, [-380, 0, 380], h); r.me = r.b.add({ type: 'dfw', side: 'C', player: true, pilot: 'You', at: [a + 2500, front(a) - 700, h], heading: -2.6, kmh: 140 });
      r.hunters('nieuport', [.5, .4, .35], [-1300, 700, 350], .13);
    }, tick: photograph,
  },
};
// A point so many metres along a railway from the place c on it
// The railway where it comes nearest to the town, and the place so many metres further along it
const henin = () => { const T = town('Hénin-Liétard'), R = RAILS[1], c = R.reduce((b, p) => flat(p, T) < flat(b, T) ? p : b); return { c, at: along(R, c) }; };
function along(R, c) { const i = R.indexOf(c); return d => { let k = i, s = Math.sign(d) || 1, left = Math.abs(d), p = c; for (;;) { const q = R[k + s]; if (!q) return p; const L = flat(p, q); if (L >= left) return [p[0] + (q[0] - p[0]) * left / L, p[1] + (q[1] - p[1]) * left / L]; left -= L; p = q; k += s; } }; }
const guns = r => { const g = r.me.crew, n = r.b.planes.filter(p => p.side !== r.me.side && p.creditTo === r.me).length; return `${n ? `You two brought down ${n}. ` : ''}${g?.fired ? `The gunner's gun fired ${g.fired} rounds.` : ''}`.trim(); };

// The work is done: now home. It is over when you cross the lines, or when you are well away and nobody is left to follow
function home(r, head, text) {
  const m = r.me, dir = m.side === 'A' ? -1 : 1, near = r.waves.length || r.b.planes.some(p => p.side !== m.side && !p.out && !p.brain?.quit && dist(p.pos, m.pos) < 1500), on = Math.abs(m.pos[1] - r.left[1]) > 2600 && (m.pos[1] - r.left[1]) * dir > 0; r.clear = near || !on ? r.b.t : r.clear ?? r.b.t;
  r.order = 'Home, ' + (dir < 0 ? 'west' : 'east'); r.goal = [m.pos[0], front(m.pos[0]) + dir * 900, -Math.max(700, m.alt - 200)]; if ((m.pos[1] - front(m.pos[0])) * dir > 700 && r.b.t - r.leftAt > 6 || r.b.t - r.clear > 6) r.end('won', head(), text());
}
function photograph(r) {
  const c = r.camera, seen = r.strip.filter(q => q.seen).length / r.strip.length, pc = Math.round(seen * 100); r.share = seen; if (!r.left && (seen >= .8 || !c.left && seen >= .5)) { r.left = [...r.me.pos]; r.leftAt = r.b.t; r.b.events.push({ kind: 'word', text: 'That is all of it. Home!', s: 4 }); }
  if (r.left) return home(r, () => seen > .97 ? 'Every trench on glass' : 'They have their pictures', () => `${pc} per cent of the strip is on your plates, with ${c.n - c.left} exposed. ${guns(r)}`); if (!c.left) return r.end('lost', 'No plates left', `Only ${pc} per cent of the strip came out. Somebody will have to go again.`);
  const next = r.next(); r.goal = [next[0], next[1], -r.height]; const lack = r.strip.filter(q => !q.seen), on = lack.filter(q => c.shows(q.at)).length; r.ready = on >= Math.min(12, lack.length) && !c.fault && !c.wait; r.order = `Photographed: ${pc} %. ${c.left} plates left`; r.hint = c.fault && on ? c.fault : r.ready ? 'Now' : c.wait && on ? 'Changing the plate' : on ? 'Wait' : 'Follow the marks';
}
export function bombard(r) {
  const k = r.rack, all = r.b.targets.filter(t => t.hit).length, hit = r.b.targets.filter(t => t.mine).length, what = r.story.what || (r.story.night || r.story.sheds ? 'hangars' : 'places on the line'); r.hitsOn = hit; r.aimed = impact(r.me, k.kind); const c = r.middle; r.goal = [...c, -ground(...c) - 5]; r.near = Math.min(...r.b.targets.map(t => t.mine ? 1e9 : miss(t, r.aimed.at)));
  if (!r.left && (!k.left && !k.falling.length || hit === r.b.targets.length)) { r.left = [...r.me.pos]; r.leftAt = r.b.t; r.b.events.push({ kind: 'word', text: hit >= r.need ? 'Well hit. Home!' : 'All gone. Home!', s: 4 }); } for (const m of r.mates || []) if (!m.a.out) { const at = impact(m.a, k.kind).at; if (m.rack.left && r.b.targets.some(t => miss(t, at) < 60) && r.b.rand() < .009) m.rack.drop(r.b); }
  if (r.left) { if (hit < r.need) return r.end('lost', r.story.sea ? 'All of them in the sea' : 'Scattered over the fields', `You hit ${hit} of the ${what}. You needed ${r.need}.`); return home(r, () => r.story.head || (r.story.night ? 'They will not sleep tonight' : 'The line is cut'), () => `You hit ${hit} ${what}. Between you all, ${all} of ${r.b.targets.length} are wrecked. ${guns(r)}`); }
  r.order = `Bombs left: ${k.left}. Hit: ${hit} of ${r.need}`; r.ready = r.near < 10; r.hint = r.ready && k.left ? 'Now' : flat(r.me.pos, c) < 2500 ? 'Wait for the cross' : '';
}

export class Sortie {
  constructor(id, rand = Math.random) {
    const s = this.story = JOBS[id] || id; this.id = s.id || id; this.def = { hour: s.hour, cloud: s.cloud, haze: s.haze, wind: s.wind, foes: s.foes, sea: s.sea, sidings: s.sidings, prey: s.foes.length ? 'enemy scouts' : '', ...(s.day ? { date: s.day, time: '23:40' } : {}) }; this.late = s.foes.length; const b = this.b = s.night ? new Dark(rand) : new Battle(rand); this.raid = !!s.night; b.def = this.def; b.weather = new Weather(this.def); if (!s.night) b.sun = SUN[s.hour] || SUN.morning; b.targets = []; this.foes = []; this.waves = []; this.order = ''; this.hint = ''; this.goal = null; air.wind = [0, s.wind]; s.set(this);
    if (this.strip) this.camera = new Camera(this.me); if (this.load) this.rack = new Rack(this.me, ...this.load); for (const m of this.mates || []) m.rack = new Rack(m.a, ...this.load); if (this.me.raider) this.me.crew.calm = true;
  }
  // Lines for the card at the end
  get rows() { const c = this.camera, k = this.rack, g = this.me.crew; return [...(c ? [['Plates exposed', `${c.plates.length} of ${c.n}`]] : []), ...(k ? [['Bombs dropped', `${this.load[1] - k.left} of ${this.load[1]}`], ['Targets hit by you', String(this.b.targets.filter(t => t.mine).length)]] : []), ['Rounds from the second seat', String(g.fired)]]; }
  film(line, sides, height) { this.line = line; this.strip = strip(line, sides); this.height = height; this.need = .8; this.b.wild = 1.5; }
  bomb(targets, kind, n, need, height) { this.b.targets = targets; this.load = [kind, n]; this.need = need; this.height = height; this.middle = [0, 1].map(i => targets.reduce((s, t) => s + t.at[i], 0) / targets.length); }
  mate(o) { const a = this.b.add({ job: 'work', side: 'A', pilot: '', ...o }); (this.mates ||= []).push({ a }); return a; }
  // Enemies who know you are there and come for you once so much of the work is done (0 to 1). from: where they appear, metres north, east and up of you. Pictures, bombs and home all count as work
  hunters(type, skills, from, share) { this.waves.push({ type, skills, from, share }); this.expected = (this.expected || 0) + skills.length; }
  come({ type, skills, from }) { const m = this.me, h = Math.atan2(-from[1], -from[0]), side = m.side === 'A' ? 'C' : 'A', c = Math.cos(h), s = Math.sin(h); let lead = null; skills.forEach((skill, i) => { const x = -55 * i, y = 50 * (i % 2 ? 1 : -1) * Math.ceil(i / 2), a = this.b.add({ type, side, pilot: '', skill, at: [m.pos[0] + from[0] + x * c - y * s, m.pos[1] + from[1] + x * s + y * c, m.alt + from[2] + i * 15], heading: h, kmh: 170, sees: 4200, lead, slot: [x, y, -i * 10], route: [[m.pos[0], m.pos[1], m.alt + 150]] }); lead ||= a; this.foes.push(a); }); if (this.b.t > 3) this.b.events.push({ kind: 'hunted' }); }
  get done01() { return this.left ? 1 : this.strip ? this.share || 0 : this.rack ? 1 - this.rack.left / this.rack.n * (1 - 1e-9) - (this.rack.left ? .01 : 0) : 1; }
  // The next piece of the strip that is not yet on a plate, as the pilot sees his way along it: always from the near end to the far one, and back again for what was missed
  next() {
    const m = this.me.pos, all = this.strip.filter(q => !q.seen); if (!all.length) return this.line[0]; const a = this.line[0], z = this.line.at(-1), L = flat(a, z), u = [(z[0] - a[0]) / L, (z[1] - a[1]) / L], s = p => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], here = s(m), lo = Math.min(...all.map(q => s(q.at))), hi = Math.max(...all.map(q => s(q.at)));
    if (!this.leg) this.leg = 1; if (this.leg > 0 && here > hi + 350) this.leg = -1; else if (this.leg < 0 && here < lo - 350) this.leg = 1; const to = clamp(here + this.leg * 650, lo - 420, hi + 420), i = clamp(to / L, 0, 1) * (this.line.length - 1), k = Math.min(this.line.length - 2, Math.floor(i)), f = i - k, p = [0, 1].map(j => this.line[k][j] + (this.line[k + 1][j] - this.line[k][j]) * f), over = to - clamp(to, 0, L); return [p[0] + u[0] * over, p[1] + u[1] * over];
  }
  // Where the other man should fly while you are at the gun
  get course() {
    const m = this.me; if (this.left) return [this.goal[0], this.goal[1], Math.max(900, m.alt - 60)]; if (this.strip) return [...this.next(), this.height]; if (this.rack) { const c = this.middle, x = m.pos[0] - c[0], y = m.pos[1] - c[1], u = [Math.cos(this.run), Math.sin(this.run)], s = x * u[0] + y * u[1], o = -x * u[1] + y * u[0]; if (s > 900) this.round = true; if (s < -2300) this.round = false; if (this.round) return [c[0] - u[0] * 2800 - u[1] * 500, c[1] - u[1] * 2800 + u[0] * 500, this.height]; const t = s + 700; return [c[0] + u[0] * t - u[1] * o * -.35, c[1] + u[1] * t + u[0] * o * -.35, this.height]; }
    const f = this.foes.filter(p => !p.out).sort((p, q) => dist(p.pos, m.pos) - dist(q.pos, m.pos))[0]; return f && dist(f.pos, m.pos) > 700 ? [f.pos[0], f.pos[1], f.alt + 40] : null;
  }
  get target() { return this.goal; }
  // The marks on the ground: what is still to be photographed or bombed
  get marks() { if (this.left) return []; if (this.strip) return this.strip.filter(q => q.mid && !q.seen).filter((_, i, l) => i % Math.ceil(l.length / 7) === 0).map(q => ({ pos: [...q.at, -ground(...q.at)], text: '' })); return this.b.targets.filter(t => !t.mine && flat(this.me.pos, t.at) < 1800).slice(0, 8).map(t => ({ pos: [...t.at, -ground(...t.at) - 4], text: '' })); }
  get foesLeft() { return this.foes.filter(p => !p.out); }
  sees(p) { return p.crashed || !this.b.sees || this.b.sees(this.me, p); }
  // N: let a bomb go, or expose a plate
  work() { return this.rack ? this.rack.drop(this.b) : this.camera ? this.camera.expose(this.b, this.strip) : null; }
  end(how, head, text) { this.result ||= { how, head, text }; }
  step(dt) {
    const b = this.b, m = this.me; b.step(dt); if (!m.out) this.waves = this.waves.filter(w => this.done01 < w.share || this.come(w)); for (const a of this.foes) if (!a.out && a.brain.route.length) a.brain.route = [[m.pos[0] + m.v[0] * 5, m.pos[1] + m.v[1] * 5, m.alt + 150]]; this.rack?.step(b, dt); for (const q of this.mates || []) q.rack.step(b, dt); this.camera?.step(b, dt);
    if (m.out && !this.result) this.end('dead', ending(m), ''); if (!this.result) this.story.tick(this, dt); else if (!m.crashed && this.result.how !== 'dead' && b.t - (this.at ??= b.t) > 4) this.done = true; if (m.crashed) { if (this.result.how === 'dead') this.result.head = ending(m); this.wait = (this.wait || 0) + dt; if (this.wait > 3) this.done = true; }
  }
}
