// A fight you put together yourself: which aircraft, how many, how good, where, how high, at what hour and in what weather.
// Rules only; no graphics here, so Node can fly them. The page that fills one in is fightdesk.js.
import { broke } from './leave.js'; import { PILOTS_GUN } from './gunseat.js';
import { Battle, front, ground } from './battle.js';
import { TYPES, air, clamp, dist } from './sim.js'; import './pioneers.js'; import './later-types.js'; import './lafayette-types.js'; import './early-types.js';
import { town } from './country.js';
import { Weather, conditions } from './weather.js';

// side: whose machine it was. ceil: height in metres where this game's version still climbs half a metre a second, measured with test/ceiling.mjs, not a historical figure
export const MACHINES = {
  nieuport: { side: 'A', ceil: 5800 }, dh2: { side: 'A', ceil: 3600 }, spad: { side: 'A', ceil: 5500 }, triplane: { side: 'A', ceil: 6400 }, camel: { side: 'A', ceil: 5900 }, se5a: { side: 'A', ceil: 5300 }, nieuport11: { side: 'A', ceil: 4900 }, nieuport_fr: { side: 'A', ceil: 5800 },
  albatros_d2: { side: 'C', ceil: 5200 }, albatros_d3: { side: 'C', ceil: 4400 }, albatros: { side: 'C', ceil: 4400 }, dr1: { side: 'C', ceil: 6100 }, d7: { side: 'C', ceil: 4900 }, fokker_e3: { side: 'C', ceil: 3600 },
  bristol: { side: 'A', ceil: 6000 }, strutter: { side: 'A', ceil: 5800 }, fe2b: { side: 'A', ceil: 3100 }, be2c: { side: 'A', ceil: 2300 }, re8: { side: 'A', ceil: 2600 }, dfw: { side: 'C', ceil: 3500 }, morane: { side: 'A', ceil: 5300 }, lvg: { side: 'C', ceil: 2500 },
  fokker_e1: { side: 'C', ceil: 2600 }, fokker_e4: { side: 'C', ceil: 3300 }, halberstadt: { side: 'C', ceil: 6300 }, bristol_scout: { side: 'A', ceil: 4600 }, fb5: { side: 'A', ceil: 2100 }, morane_l: { side: 'A', ceil: 2400 }, albatros_c1: { side: 'C', ceil: 2700 }, roland: { side: 'C', ceil: 4200 },
  dh5: { side: 'A', ceil: 6800 }, nieuport28: { side: 'A', ceil: 5700 }, spad13: { side: 'A', ceil: 6400 }, fk8: { side: 'A', ceil: 3800 }, dh9: { side: 'A', ceil: 5400 }, breguet: { side: 'A', ceil: 5100 }, farman: { side: 'A', ceil: 4500 }, caudron_r4: { side: 'A', ceil: 3800 }, aviatik: { side: 'C', ceil: 2400 },
  fokker_d2: { side: 'C', ceil: 4700 }, fokker_d3: { side: 'C', ceil: 5300 }, morane_n: { side: 'A', ceil: 3800 }, morane_bb: { side: 'A', ceil: 5600 },
};
export const SKILLS = [['.25', 'Green'], ['.6', 'Veteran'], ['.97', 'Ace']];
export const HEIGHTS = [['500', '500 m'], ['1300', '1,300 m'], ['2500', '2,500 m'], ['4000', '4,000 m'], ['5000', '5,000 m']];
export const PLACES = [['Arras', 'Arras'], ['Vimy', 'Vimy'], ['Lens', 'Lens'], ['Monchy-le-Preux', 'Monchy']];
export const STARTS = [['even', 'Head on'], ['above', 'You are above'], ['below', 'They are above'], ['hunt', 'You are behind them'], ['hunted', 'They are behind you']];
export const WAVES = [['1', 'Once'], ['3', 'Three times']];
// Each row: value, name on the button, how the sentence says it, and what it adds to the flight's def. A new hour or weather needs a row here and nothing else
export const HOURS = [
  ['dawn', 'First light', 'First light', { hour: 'dawn' }], ['early', 'Early', 'Early morning', { hour: 'early' }], ['morning', 'Morning', 'Morning', { hour: 'morning' }], ['noon', 'Noon', 'Noon', { hour: 'noon' }],
  ['evening', 'Evening', 'Evening', { hour: 'evening' }], ['dusk', 'Dusk', 'Dusk', { hour: 'dusk' }], ['night', 'Moonlight', 'A moonlit night', { hour: 'night', moon: 1 }], ['dark', 'Dark night', 'A dark night', { hour: 'night', moon: .1 }],
];
export const WEATHERS = [
  ['clear', 'Clear', 'under a clear sky', { weather: 'clear' }], ['cloud', 'Broken cloud', 'among broken cloud', { weather: 'cloud' }], ['overcast', 'Overcast', 'under a grey sky', { weather: 'overcast' }], ['mist', 'Mist', 'with mist on the ground', { weather: 'mist' }],
  ['rain', 'Rain', 'in rain', { weather: 'rain' }], ['storm', 'Storm', 'in a thunderstorm', { weather: 'storm' }], ['snow', 'Snow', 'in snow', { weather: 'snow' }], ['fog', 'Fog', 'with fog on the ground', { weather: 'fog' }],
];
export const CELL = { w: 480, h: 336, n: 12 };                                              // one aircraft in silhouettes.png (test/silhouettes.cjs), in the order of MACHINES, n to a row
export const MOST = 12, FLIGHTS = 3;                                            // aircraft on a side, you included, and different flights on a side

export const START = { mine: 'camel', ours: [{ type: 'camel', n: 2, skill: '.6' }], theirs: [{ type: 'dr1', n: 3, skill: '.6' }], place: 'Arras', height: '2500', start: 'even', hour: 'noon', weather: 'cloud', waves: '1' };
const has = (list, v) => list.some(q => q[0] === v);
export const row = (list, v) => list.find(q => q[0] === v);
// Whatever was saved, by whatever version of the game, comes out as a fight that can be flown
export function tidy(p) {
  const q = structuredClone(START); if (!p || typeof p !== 'object') return q; if (Object.hasOwn(MACHINES, p.mine)) q.mine = p.mine;
  for (const [k, list] of [['place', PLACES], ['height', HEIGHTS], ['start', STARTS], ['hour', HOURS], ['weather', WEATHERS], ['waves', WAVES]]) if (has(list, p[k])) q[k] = p[k];
  for (const [k, most] of [['ours', MOST - 1], ['theirs', MOST]]) { if (!Array.isArray(p[k])) continue; let left = most; const l = p[k].filter(f => f && Object.hasOwn(MACHINES, f.type)).slice(0, FLIGHTS).map(f => { const n = clamp(Math.round(+f.n) || 1, 1, Math.max(left, 1)); if (left < 1) return null; left -= n; return { type: f.type, n, skill: has(SKILLS, f.skill) ? f.skill : '.6' }; }).filter(Boolean); if (l.length || k === 'ours') q[k] = l; }
  return q;
}
export const total = (plan, k) => plan[k].reduce((s, f) => s + f.n, k === 'ours' ? 1 : 0);

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const some = f => f.n === 1 ? `${/^(Ai|Al|Ar|Av|F\.E|R\.E|S\.E)/.test(TYPES[f.type].name) ? 'an' : 'a'} ${TYPES[f.type].name}` : `${NUM[f.n]} ${TYPES[f.type].name}s`, join = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const cap = s => s[0].toUpperCase() + s.slice(1), how = f => ({ '.25': 'green', '.6': 'veteran', '.97': 'ace' })[f.skill];
export const title = p => { const l = {}; for (const f of [{ type: p.mine, n: 1 }, ...p.ours]) l[f.type] = (l[f.type] || 0) + f.n; const m = {}; for (const f of p.theirs) m[f.type] = (m[f.type] || 0) + f.n; const s = o => Object.entries(o).map(([type, n]) => `${n} ${TYPES[type].name}${n > 1 ? 's' : ''}`).join(', '); return `${s(l)} against ${s(m)}`; };
export function describe(p) {
  const all = p.theirs.every(f => f.skill === p.theirs[0].skill), many = total(p, 'theirs') > 1, w = how(p.theirs[0]), men = all ? (many ? { green: ', all of them green', veteran: ', all veterans', ace: ', every one an ace' } : { green: ', a green pilot', veteran: ', a veteran', ace: ', an ace' })[w] : '';
  const one = many ? 'They are' : 'It is', where = { even: `${one} coming straight at you.`, above: `You are ${rise(p)} m above.`, below: `${one} ${rise(p)} m above you.`, hunt: 'You are behind and above, and have not been seen.', hunted: `${one} already behind you.` }[p.start];
  return `You fly ${some({ type: p.mine, n: 1 })}${p.ours.length ? `, with ${p.ours.length === 1 && p.ours[0].type === p.mine ? `${NUM[p.ours[0].n]} more` : join(p.ours.map(some))}` : ', alone'}, against ${join(p.theirs.map(some))}${men}. ${row(HOURS, p.hour)[2]} over ${p.place}, ${row(HEIGHTS, p.height)[1]} up, ${row(WEATHERS, p.weather)[2]}. ${where}${p.waves === '3' ? ' Two more flights like the first will follow, and your guns are filled before each.' : ''}`;
}
// What to know before flying it: machines too high for their engines, and those with nothing to shoot forward
export function warnings(p) {
  const out = [], types = [...new Set([p.mine, ...p.ours.map(f => f.type), ...p.theirs.map(f => f.type)])], h = +p.height, low = types.filter(t => MACHINES[t].ceil < h);
  if (low.length) out.push(`${cap(join(low.map(t => `the ${TYPES[t].name}`)))} cannot hold ${row(HEIGHTS, p.height)[1]} and will sink lower.`);
  const lie = layer(p), W = lie.now, far = Math.round(W.sees / 10) * 10; if (lie.in) out.push(`The cloud runs from ${lie.foot} to ${lie.top} m, and you start inside it.`); else if (lie.over) out.push(`You start above the cloud, which ends at ${lie.top} m.`);
  if (W.night > .5) out.push(`At night nobody sees an aircraft without lights from more than about ${far} m, so ${far < 250 ? 'you will have to look for each other' : 'you start close together'}.`);
  if (PILOTS_GUN[p.mine]) out.push('You have one gun in the nose, and your observer has his.'); else if (unarmed(p.mine)) out.push(`You have no gun of your own in the ${TYPES[p.mine].name}. Your observer shoots when an enemy comes within 260 m of his gun.`); return out;
}
// How far one side starts above the other: less at night, when they would not see each other
const rise = p => conditions(skyOf(p)).night > .5 ? 100 : 400;
// and so how far you are above or below the height chosen
const lift = p => rise(p) * ({ above: .5, below: -.5, hunt: .25, hunted: -.25 }[p.start] || 0);
// Where the fight begins, seen from an unbroken layer of cloud, if there is one that day. The heights in the sentence are above the sea, in round figures
export const skyOf = p => ({ ...row(HOURS, p.hour)[3], ...row(WEATHERS, p.weather)[3] });
const layer = p => { const now = conditions(skyOf(p)), h = Math.max(0, ground(...town(p.place))) + Math.max(+p.height + lift(p), 250 + Math.max(0, lift(p) * 2)), solid = now.cover > 1, say = m => (Math.round(m / 10) * 10).toLocaleString('en-GB'); return { now, in: solid && h > now.foot && h < now.top, over: solid && h >= now.top, foot: say(now.foot), top: say(now.top) }; };
// Rain and snow fall under the cloud. Someone who has just chosen them wants to see them, so a fight above it comes down to the highest height below
export const under = p => { if (!/rain|snow|storm/.test(p.weather) || !layer(p).over && !layer(p).in) return p; const h = HEIGHTS.map(q => q[0]).filter(h => { const l = layer({ ...p, height: h }); return !l.over && !l.in; }).pop(); return h ? { ...p, height: h } : p; };
// Machines whose only gun is the observer's
export const unarmed = type => !TYPES[type].rounds;
// These go on with their work and defend themselves; the rest come after you
const meek = type => unarmed(type) && !TYPES[type].gunner?.front;

// A fight nobody asked for
export function surprise(rand = Math.random) {
  const pick = l => l[rand() * l.length | 0], keys = Object.keys(MACHINES), of = side => keys.filter(k => MACHINES[k].side === side && !meek(k)), mine = pick(keys.filter(k => !unarmed(k))), us = MACHINES[mine].side, them = us === 'A' ? 'C' : 'A', skill = () => pick(SKILLS)[0], flight = (side, most) => ({ type: pick(of(side)), n: 1 + (rand() * most | 0), skill: skill() });
  const p = { mine, ours: rand() < .25 ? [] : [{ type: mine, n: 1 + (rand() * 4 | 0), skill: skill() }], theirs: [flight(them, 5)], place: pick(PLACES)[0], start: pick(STARTS)[0], hour: pick(HOURS)[0], weather: pick(WEATHERS)[0], waves: rand() < .2 ? '3' : '1' };
  if (rand() < .4) p.theirs.push(rand() < .5 ? flight(them, 3) : { type: pick(keys.filter(k => MACHINES[k].side === them && TYPES[k].gunner)), n: 1 + (rand() * 2 | 0), skill: '.6' });
  // by day, and not in a layer of cloud: those are better asked for than met by accident
  if (/night|dark/.test(p.hour)) p.hour = 'dusk'; const low = Math.min(...[mine, ...p.ours.map(f => f.type), ...p.theirs.map(f => f.type)].map(t => MACHINES[t].ceil)); let l = HEIGHTS.map(q => q[0]).filter(h => +h <= low && !layer({ ...p, height: h }).in && !layer({ ...p, height: h }).over); if (!l.length) { p.weather = 'cloud'; l = ['1300']; } p.height = pick(l); return tidy(p);
}

const APART = 1900;
export class Fight {
  constructor(plan, rand = Math.random) {
    const p = this.plan = tidy(plan), b = this.b = new Battle(rand), us = MACHINES[p.mine].side; air.wind = [0, 0]; b.flak = () => {}; b.open = true; b.met = true; this.loose = true;
    this.def = { ...skyOf(p), foes: p.theirs.flatMap(f => Array.from({ length: f.n }, () => [f.type])) }; this.rand = rand; this.us = us; this.them = us === 'A' ? 'C' : 'A'; this.wave = 0; this.waves = +p.waves; this.late = this.waves > 1; this.gone = 0;
    b.weather = new Weather(this.def); const near = this.near = clamp(b.weather.now.sees * .8 / APART, .19, 1);       // at night, start within sight of each other
    const all = b.foes; b.foes = function (a) { return all.call(this, a).filter(q => !q.left); };              // a man who got away is let go
    const at = town(p.place), way = this.way = us === 'A' ? 1.2 : 1.2 - Math.PI, base = Math.max(0, ground(...at)) + +p.height, up = lift(p), back = p.start === 'hunt' ? -700 * Math.max(near, .5) : p.start === 'hunted' ? 0 : -APART / 2 * near;
    this.at = at; this.alt = Math.max(base - Math.abs(up), Math.max(0, ground(...at)) + 250) + Math.abs(up);
    this.me = b.add({ type: p.mine, side: us, player: true, pilot: 'You', at: this.spot(back, 0, up), heading: way, kmh: pace(p.mine) });
    p.ours.forEach((f, i) => this.flight(f, us, back, i ? (i === 1 ? 230 : -230) : 0, up + i * 50, way, i || meek(f.type) ? null : this.me)); this.come(p.start === 'hunt' ? 0 : p.start === 'hunted' ? -650 * Math.max(near, .5) : APART / 2 * near, -up, p.start === 'hunt' || p.start === 'hunted' ? way : way + Math.PI + .1);
    if (p.start === 'hunt') { this.unaware = this.foesLeft.map(a => a.brain); for (const q of this.unaware) { q.sees = 0; q.route = [[at[0] + 9000 * Math.cos(way), at[1] + 9000 * Math.sin(way), q.ac.alt]]; } }
    this.order = this.tell(); this.opening = this.first();
  }
  // Metres ahead of the middle, to the right, and above; around a place, or around you when more arrive
  spot(ahead, right, up, from = this.at, alt = this.alt) { const c = Math.cos(this.way), s = Math.sin(this.way); return [from[0] + ahead * c - right * s, from[1] + ahead * s + right * c, alt + up]; }
  flight(f, side, ahead, right, up, heading, lead, from, alt) {
    const place = this.spot(ahead, right, up, from, alt), c = Math.cos(heading), s = Math.sin(heading), k0 = lead ? 1 : 0, job = meek(f.type) ? 'work' : 'fight', ring = [0, 1, 2, 3].map(k => [place[0] + 900 * Math.cos(heading + k * 1.57), place[1] + 900 * Math.sin(heading + k * 1.57), place[2]]); let first = lead;
    for (let i = 0; i < f.n; i++) {
      const k = i + k0, slot = [-45 * k, 40 * Math.ceil(k / 2) * (k % 2 ? 1 : -1), -8 * k], q = [place[0] + slot[0] * c - slot[1] * s, place[1] + slot[0] * s + slot[1] * c, place[2] - slot[2]];
      const a = this.b.add({ type: f.type, side, pilot: '', job, skill: clamp(+f.skill - i * .03, .15, 1), at: q, heading, lead: first, slot, route: first ? [] : ring, sees: 4500, kmh: pace(f.type) }); first ||= a;
    }
  }
  come(ahead, up, heading, from, alt) { this.wave++; this.since = this.b.t; this.plan.theirs.forEach((f, i) => this.flight(f, this.them, ahead + (i ? 60 : 0), i ? (i === 1 ? 260 : -260) : 0, up + i * 60, heading, null, from, alt)); }
  tell() { return this.waves > 1 ? `Flight ${this.wave} of ${this.waves}` : ''; }
  first() {
    const p = this.plan, one = total(p, 'theirs') === 1; if (unarmed(p.mine) && !PILOTS_GUN[p.mine]) return 'Your observer has the only gun. Fly so that he can use it.';
    return { even: one ? 'Enemy ahead, at your height.' : 'Enemy flight ahead, at your height.', above: `They are ahead, ${rise(p)} m below you.`, below: `They are ahead, ${rise(p)} m above you.`, hunt: 'Just ahead, below you. They have not seen you.', hunted: 'Behind you! Turn!' }[p.start];
  }
  // They fly straight on until somebody comes close or fires
  notice() {
    const b = this.b, ours = b.planes.filter(q => q.side === this.us && !q.out); if (!(b.t > 25 || b.guns.list.some(s => s.by.side === this.us) || this.unaware.some(q => ours.some(o => dist(o.pos, q.ac.pos) < 170)))) return;
    for (const q of this.unaware) { for (const o of ours) q.seen?.set(o, b.t); q.sees = 4500; q.look = .3 + this.rand() * .9; const [n, e] = q.ac.pos, h = q.ac.alt; q.route = [0, 1, 2, 3].map(k => [n + 900 * Math.cos(this.way + k * 1.57), e + 900 * Math.sin(this.way + k * 1.57), h]); } this.unaware = null; b.events.push({ kind: 'word', text: 'They have seen you!' });
  }
  get enemies() { return this.b.planes.filter(p => p.side === this.them); }
  get foesLeft() { return this.enemies.filter(p => !p.out && !p.left); }
  step(dt) {
    const b = this.b, m = this.me; b.step(dt); if (m.crashed) { this.wait = (this.wait || 0) + dt; if (this.wait > 3) this.done = true; return; }
    if (this.unaware) this.notice(); if ((this.look = (this.look || 0) - dt) < 0) { this.look = .5; if (b.t - this.since > 480) for (const a of this.foesLeft) if (a.job === 'work' && !a.brain.quit) { a.brain.quit = true; a.brain.route = [[a.pos[0], a.pos[1] + (a.side === 'A' ? -40000 : 40000), a.alt]]; }      // eight minutes over their work, then home
      for (const a of this.foesLeft) if (dist(a.pos, m.pos) > 6000 || a.brain.quit && !b.planes.some(q => q.side === this.us && !q.out && dist(q.pos, a.pos) < (q === m ? 1500 : 600))) a.left = true; }
    const why = m.spent && !unarmed(m.type) ? 'Out of rounds' : m.hp.engine < .45 ? 'Engine failing' : ''; if (why && !m.out && this.foesLeft.length) {      // in no state to go on: break away and it is over
      if (!this.told) { this.told = true; this.why = why; this.order = `${why}. Break away`; } if (Math.min(...this.foesLeft.map(a => dist(a.pos, m.pos))) > 2500) { this.broke = true; this.done = true; return; }
    } else if (this.told) { this.told = false; this.order = this.tell(); }
    if (m.out || this.foesLeft.length) { this.wait = 0; return; } this.wait = (this.wait || 0) + dt; if (this.wait < 5) return; if (this.wave >= this.waves) { this.done = true; return; }
    this.wait = 0; for (const a of b.planes) if (a.side === this.us && !a.out) { Object.assign(a, { rounds: a.t.rounds, drums: a.t.drums || 0, reload: 0, jam: 0 }); if (a.top) Object.assign(a.top, { rounds: a.t.top.rounds, drums: a.t.top.drums, reload: 0 }); if (a.brain) a.brain.quit = a.hp.pilot < .5 || a.hp.engine < .45; }
    this.way = m.psi; this.come(APART * this.near, 250 * Math.max(this.near, .4), m.psi + Math.PI, m.pos, m.alt); this.told = false; this.order = this.tell(); b.events.push({ kind: 'word', text: `${this.wave < this.waves ? 'Another flight' : 'The last flight'}, ahead and above. Your guns are full.` });
  }
  // What the page after the fight says
  report() {
    const m = this.me, foes = this.enemies, down = foes.filter(p => p.out).length, left = foes.length - down, mates = this.b.planes.filter(p => p.side === this.us && p !== m), won = !m.crashed, was = n => n === 1 ? 'is' : 'are', all = foes.length;
    const rows = [['They lost', `${down} of ${all}`], ...(mates.length ? [['Your side lost', `${mates.filter(p => p.out).length + (m.out ? 1 : 0)} of ${mates.length + 1}`]] : [])]; if (this.waves > 1) rows.push(['Flights met', `${this.wave} of ${this.waves}`]);
    if (!won) return { rows }; if (this.broke) return { head: 'You broke away', text: broke(this), rows }; return { head: down ? 'The sky is yours' : 'They would not stay', text: left ? down ? `${cap(NUM[down] || String(down))} ${was(down)} down. ${cap(NUM[left] || String(left))} got away.` : 'Every one of them got away.' : all === 1 ? 'Your enemy is down.' : all === 2 ? 'Both are down.' : `All ${NUM[all] || all} are down.`, rows };
  }
}
const pace = type => clamp(TYPES[type].vne * .58, 115, 165);
