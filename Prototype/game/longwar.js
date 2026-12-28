// The long war: a career without a last mission. Three pieces of the front, each held well or badly. The other side always plans something: an attack, a crack squadron sent against you, or
// your own infantry needs help with an attack of theirs. Where you fly and how it goes decides how that ends, and that decides what comes next: how many of them are up, what you fly, and who is left.
// source_ref: UNSOURCED, all of it. The squadron, its men, the attacks and the dates are invented. No real person is in it, so nobody real can die here. The rules in words: docs/long-war.md.
// No graphics, so Node can test it. The page with the map is warpage.js.
import { SIXTY } from './campaign.js';
import { JASTA } from './jasta.js';
import { BRITISH, GERMAN, rung } from './ranks.js';
import { patrol, KINDS } from './patrols.js';
import { muster, pool } from './command.js';
import { NICKNAMES, PAINTED, due, duel } from './rivals.js';
import { clamp, rng } from './sim.js';

const DAY = 864e5, OPEN = Date.UTC(1917, 3, 10), STEP = 5, PEACE = Date.UTC(1918, 10, 11);        // STEP: days from one flight to the next, so that a year is some 73 flights
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const time = i => OPEN + (i * STEP + (i * 7) % 3 - (i ? 1 : 0)) * DAY;
const words = t => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }, about = i => words(time(i)).replace(/ \d{4}$/, '');
export const date = i => words(time(i));

// The pieces of the front, from north to south: metres north of the middle of the map
export const SECTORS = [{ name: 'Vimy and Thélus', short: 'Vimy', at: [3000, 7600] }, { name: 'Roclincourt and the Scarpe', short: 'the Scarpe', at: [-2600, 3000] }, { name: 'Tilloy and Neuville-Vitasse', short: 'Tilloy', at: [-7600, -2600] }];
export const sectorOf = n => n > 3000 ? 0 : n > -2600 ? 1 : 2;

// What each side gets, and when: the days are our estimate of when a squadron could have had them. Good work brings yours sooner and keeps theirs away
const D = (y, m, d = 1) => Date.UTC(y, m - 1, d), EVER = -1e15;
export const SHIPS = {
  A: [['nieuport', EVER, 'Nieuport 17'], ['se5a', D(1917, 8), 'S.E.5a'], ['camel', D(1917, 11), 'Camel']],
  C: [['albatros_d3', EVER, 'Albatros D.III'], ['albatros', D(1917, 7), 'Albatros D.V'], ['dr1', D(1917, 11), 'Fokker triplane'], ['d7', D(1918, 5), 'Fokker D.VII']],
};
const THEIRS = {       // what is met: from a day on, the two commonest fighters
  A: [[EVER, 'albatros_d3', 'albatros_d3'], [D(1917, 7), 'albatros', 'albatros_d3'], [D(1917, 12), 'albatros', 'dr1'], [D(1918, 5, 20), 'd7', 'albatros'], [D(1918, 8), 'd7', 'd7']],
  C: [[EVER, 'nieuport', 'nieuport'], [D(1917, 6), 'triplane', 'nieuport'], [D(1917, 9), 'se5a', 'nieuport'], [D(1917, 12), 'camel', 'se5a'], [D(1918, 4), 'se5a', 'bristol']],
};
const WORTH = { patrol: .8, escort: 1, intercept: 1, balloon: 1.2, look: .7, strafe: 1.4, duel: .3 };       // how much a job done helps the men on the ground there
const GAIN = { patrol: 'Fewer of them over our trenches.', escort: 'With the pictures our guns can shoot straight.', intercept: 'What they do not photograph they cannot shell.', balloon: 'Without it their guns are half blind.', look: 'We learn what they are bringing up.', strafe: 'It takes the weight off the infantry.', duel: 'One good man fewer on the other side.' };
const FULL = 14, near = v => clamp(v, -5, 5), round = v => Math.round(v * 100) / 100, some = (n, one, many = one + 's') => `${['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] || n} ${n === 1 ? one : many}`, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// ---------- the state of the war, all of it plain data in s.front ----------
//   turn: flights so far; hold: how each piece of the front is held, -5 to 5; foe: their strength in the air, 0 to 10; stock: machines on the field
//   mine, his: days by which new aircraft come sooner; plan: what is going on now; done: what has been; news: not yet read
export function open(C, s, seed) {
  s.extra = NICKNAMES[C.id].slice(0, 8); s.named = 8; s.men ||= {}; s.extra.forEach((m, i) => s.men[m] = { tired: 0, flown: [6, 5, 4, 3, 2, 2, 1, 1][i] });
  const f = s.front = { turn: s.day, seed, hold: [0, 0, 0], foe: 5, stock: 10, mine: 0, his: 0, plan: null, quiet: 0, won: 0, lost: 0, done: [], diary: [], pick: 0, orders: [], ride: C.type, had: [C.type], news: [], offer: false };
  scheme(C, s, rng(seed)); f.news = [`This war is not in any book, and it has no last page. Three pieces of the front are yours to look after. You cannot be everywhere, so every flight is also a choice of who has to manage without you.`, f.plan.text]; return f;
}
const kindOf = p => ({ attack: 'Their attack', push: 'Our attack', hunters: 'Picked men' })[p.kind];
export const threat = (C, f) => f.plan ? f.plan.kind === 'hunters' ? `${f.plan.who} is against you until about ${about(f.plan.end)}` : f.plan.kind === 'attack' ? `They will attack at ${SECTORS[f.plan.at].short} about ${about(f.plan.end)}` : `We attack at ${SECTORS[f.plan.at].short} about ${about(f.plan.end)}` : 'Quiet on the whole front';
// Something new begins. It looks for the weak place, but not always
function scheme(C, s, r) {
  const f = s.front, last = f.done.at(-1)?.kind, kinds = ['attack', 'push', 'hunters'].filter(k => k !== last && (k !== 'hunters' || f.done.length)), kind = f.done.length ? kinds[r() * kinds.length | 0] : 'attack', weak = f.hold.indexOf(Math.min(...f.hold)), at = r() < .5 ? weak : r() * 3 | 0, long = 5 + (r() * 3 | 0), end = f.turn + long, where = SECTORS[at].name, us = C.side === 'A';
  const p = f.plan = { kind, at, from: f.turn, end, killed: 0, need: 0, flown: 0, cost: [] };
  if (kind === 'attack') p.text = [`They are going to attack between ${where}, about ${about(end)}. New batteries, new dumps, and a great many balloons. If the men there are looked after until then, they will hold.`, `Prisoners all say the same: an attack at ${where}, about ${about(end)}. The infantry has asked for help from the air. So far it has only got you.`][r() * 2 | 0];
  if (kind === 'push') p.text = `Our own infantry attacks at ${where}, about ${about(end)}. The guns need pictures, and the other side must see as little as possible. If it is well prepared, it may even work.`;
  if (kind === 'hunters') { const l = PAINTED[C.side].filter(q => !s.rivals?.[q.id]), q = l[r() * l.length | 0] || PAINTED[C.side][0]; Object.assign(p, { need: ease(f) ? 3 : 4, scheme: q.scheme, who: us ? `The Staffel with ${q.look.toLowerCase()}` : `The squadron with ${q.look.toLowerCase()}` }); f.foe = round(Math.min(10, f.foe + 1.5)); p.text = `${p.who} has moved in opposite ${SECTORS[at].short}. They are picked men, and they have been sent because of you. Bring down ${ease(f) ? 'three' : 'four'} of them by about ${about(end)} and they will be sent away again.`; }
  return p;
}
const shipsFor = (C, f, t) => SHIPS[C.side].filter(q => t + f.mine * DAY >= q[1]);
const met = (C, f, t) => THEIRS[C.side].filter(q => t + f.his * DAY >= q[0]).at(-1).slice(1);

// ---------- the campaign object: the rest of the game sees a list of missions that is always one day longer than you are ----------
const stub = (C, i, ride, eyes) => ({ id: 'd' + i, date: date(i), title: 'A day in the long war', where: 'over the lines', tag: 'made', job: 'patrol', ride, wind: 6, flight: [], lead: null, points: [[0, 1500]], foeAt: [0, 2900], foes: [[eyes, '', .4, 'recon']], src: [], brief: '', fact: '' });
function follow(C, s) {
  if (s && !s.front && !s.heir) open(C, s, (s.salt ?? s.name.length) * 7919 + (Date.now() % 1e6 | 0));
  const f = s?.front, key = f ? `${s.day}/${f.turn}/${f.pick}/${f.ride}/${f.orders.length}/${f.stock}` : ''; if (C.seen === (f || null) && C.key === key) return C; C.seen = f || null; C.key = key; C.push = f ? (f.foe - 5) * .014 + Math.min(.08, f.done.length * .008) : 0;       // how good they are today, read by patrols.js
  const n = f ? f.turn : 0, t = time(n), late = t > D(1917, 8), eyes = C.side === 'A' ? 'dfw' : late ? 're8' : 'be2c'; if (C.side === 'A') { C.ward = late ? ['re8', 'R.E.8'] : ['be2c', 'B.E.2c']; C.wards = late ? 'R.E.8s' : 'B.E.s'; }
  C.missions = Array.from({ length: n + 1 }, (_, i) => stub(C, i, f?.ride || C.type, eyes)); C.parts = [{ start: 'd0', name: 'April 1917', when: 'April 1917', enemy: f ? met(C, f, t) : THEIRS[C.side][0].slice(1), men: [] }];
  if (f) { if (!f.orders.length) f.orders = orders(C, s); C.missions[n] = f.orders[f.pick] || f.orders[0]; C.key = `${s.day}/${f.turn}/${f.pick}/${f.ride}/${f.orders.length}/${f.stock}`; } return C;
}
// Three orders for today, each at another piece of the front where it can be done. The first is the one that matters most
function orders(C, s) {
  const f = s.front, p = f.plan, r = rng(f.seed + f.turn * 7907 + 3), all = KINDS[C.side], first = p ? p.at : r() * 3 | 0, rest = [0, 1, 2].filter(i => i !== first).sort((a, b) => f.hold[a] - f.hold[b]); muster(s, C);
  const kinds = [...all].sort(() => r() - .5), hunt = p?.kind === 'hunters'; if (hunt) kinds.sort((a, b) => (b === 'patrol') - (a === 'patrol'));
  const l = [first, ...rest].map((at, i) => order(C, s, kinds[i], at, f.seed + f.turn * 1009 + i * 7919)), q = due(s, C); if (q && !(f.turn % 2)) l[2] = dress(C, s, duel(C, s, q, l[2]), l[2].sector); return l;
}
function order(C, s, kind, at, seed) {
  const [a, b] = SECTORS[at].at; for (let i = 0; i < 200; i++) { const d = patrol(C, s, i < 60 ? kind : 'patrol', seed + i * 131); if (sectorOf(d.points[0][0]) === at && d.points.every(([n]) => n > a - 900 && n < b + 900)) return dress(C, s, d, at); }       // two villages close together are not found everywhere: then it is an ordinary patrol
}
// Fits a made-up patrol to the war: how many of them, how good, who comes with you, and what hangs on it
export function dress(C, s, d, at = sectorOf(d.points[0][0])) {
  const f = s.front, p = f.plan, hot = p && p.at === at, hunt = hot && p.kind === 'hunters', out = { ...d, id: 'd' + f.turn, date: date(f.turn), sector: at, hot: !!hot, ride: f.ride }; if (d.duel) { out.stake = `${GAIN.duel} Nobody flies anywhere else today.`; out.where = `near ${SECTORS[at].short}`; return out; }
  const plus = hunt ? .05 : 0; let men = d.foes.filter(q => q[3] !== 'recon').map(q => [...q]); if (f.foe >= 7 && men.length < 5) men.push([men[0][0], '', men.at(-1)[2] - .03]); if (f.foe <= 2.5 && men.length > 1) men.pop();
  out.foes = [...d.foes.filter(q => q[3] === 'recon'), ...men.map(q => [q[0], q[1], +clamp(q[2] + plus, .26, .62).toFixed(2), ...q.slice(3)])]; if (hunt) out.foeScheme = p.scheme;
  if (!d.planned) { const size = f.stock < 4 ? 1 : f.stock < 7 ? 2 : f.stock < 11 ? 3 : 4, fit = pool(s, C).filter(m => !m.worn).map(m => m.name), few = d.kind === 'balloon' || d.kind === 'look' ? 1 : 0; out.flight = [...new Set([...d.flight, ...fit])].slice(0, Math.max(1, size - few)); out.lead = out.flight[0]; }
  out.stake = `${GAIN[d.kind]} ${hunt ? `Expect ${p.who.toLowerCase().replace('staffel', 'Staffel')}.` : hot ? (p.kind === 'attack' ? 'This is where they will attack.' : 'This is where we attack.') : f.hold[at] < -2 ? 'It looks bad there.' : p ? `Nobody will be at ${SECTORS[p.at].short} today.` : 'It is quiet there.'}`;
  out.fact = 'Nothing like it that we know of. In the long war the squadron, its men, the attacks and the dates are all made up. Only the aircraft and the ground are real.'; return out;
}

// After a defeat the next one is easier to win, and after two easier still: our choice, so that nobody is stuck on the losing side
const ease = f => { let n = 0; while (n < 3 && f.done.at(-1 - n) && !f.done.at(-1 - n).won) n++; return n * .27; };
// ---------- after a flight ----------
// Call once, after settle() and tally(). r: the result; d: the day as it was flown. Returns what to tell the player, most important first
export function turn(C, s, r, d) {
  const f = s.front, p = f.plan, rand = rng(f.seed + f.turn * 3163 + 17), at = d.sector ?? sectorOf(d.points[0][0]), mine = r.absent ? 0 : r.claims.filter(c => c.ok).length, theirs = Object.values(r.life?.men || {}).reduce((a, b) => a + b, 0) + (r.absent ? r.claims.filter(c => c.ok).length : 0), kills = mine + theirs, down = !r.absent && ['wounded', 'killed', 'prisoner'].includes(r.fate), says = [], was = f.hold[at], head = [];
  f.hold[at] = near(was + (r.ok ? (WORTH[d.kind] || .8) + (d.planned && d.wish ? .4 : 0) + Math.min(.6, kills * .2) : -.3)); f.foe -= mine * .25 + theirs * .12; f.stock = clamp(f.stock - r.lost.length - (down ? 1 : 0), 1, FULL); if (f.turn % 2) f.stock = Math.min(FULL, f.stock + 1); for (const m of r.lost) if (s.lost[m] === 'patrol') s.lost[m] = 'd' + f.turn;
  if (p) { if (at === p.at) { p.flown++; p.killed += kills; } p.cost.push(...r.lost); }
  for (let i = 0; i < 3; i++) f.hold[i] = near(f.hold[i] * .97 + (rand() - .5) * .5 - (p && p.at === i ? (p.kind === 'attack' ? .95 + (f.foe - 5) * .04 : p.kind === 'push' ? .75 : .3) - ease(f) : i === at ? 0 : .06));
  f.foe += (5 + Math.min(1.5, f.done.length * .1) + (p?.kind === 'hunters' ? 1.5 : 0) - f.foe) * .12; f.foe = clamp(f.foe, 0, 10); f.turn++; f.news = []; const w = f.hold.map(round); f.hold = w; f.foe = round(f.foe);
  if (p && (f.turn >= p.end || p.kind === 'hunters' && p.killed >= p.need)) head.push(finish(C, s, p, rand)); else if (!p && --f.quiet <= 0) { scheme(C, s, rand); f.news.push(f.plan.text); head.push(threat(C, f) + '.'); }
  else if (p) says.push(p.kind === 'hunters' ? `${some(p.killed, 'of them is', 'of them are')} down. ${some(p.need - p.killed, 'more')} and they go.`.replace('mores', 'more') : `${threat(C, f)}. ${standing(p, f)}`);
  const t = time(f.turn), got = shipsFor(C, f, t).filter(q => !f.had.includes(q[0])); for (const q of got) { f.had.push(q[0]); f.ride = q[0]; f.stock = Math.min(FULL, f.stock + 3); const x = `New machines have come: the ${q[2]}. ${q[1] > t + 6 * DAY ? 'You have them sooner than anybody else.' : 'From tomorrow you fly it.'}`; f.news.push(x); head.push(x); }
  if (f.stock < 4) says.push(`Only ${f.stock} machines are fit to fly. Flights will be small until more come.`); if (t > PEACE && !f.past) { f.past = true; f.news.push('In the real war the guns stopped on 11 November 1918. In this one nobody has told them to.'); }
  f.pick = 0; f.orders = []; follow(C, s); return [...head, ...says];
}
const standing = (p, f) => { const h = f.hold[p.at] - need(p); return h > 1.5 ? 'The men there are ready.' : h > 0 ? 'They should just manage.' : h > -1.5 ? 'It is not enough yet.' : 'It looks bad there.'; };
const need = p => p.kind === 'push' ? 1 : 0;
export const chance = f => f.plan && f.plan.kind !== 'hunters' ? standing(f.plan, f) : f.plan ? `${f.plan.killed} of ${f.plan.need} are down.` : 'Use the time: every flight now makes that piece of the front stronger.';
// How it ended. A defeat costs something, but never the war: the front is patched up, and the next chance comes
function finish(C, s, p, r) {
  const f = s.front, won = p.kind === 'hunters' ? p.killed >= p.need : f.hold[p.at] >= need(p), where = SECTORS[p.at].name; let text;
  if (p.kind === 'attack') text = won ? `They attacked at ${where} and got nowhere. Our guns knew every trench, and theirs were shooting at fields. The infantry has sent over a barrel of something.` : `They attacked at ${where} and broke in. It took three days and every reserve to stop them, and our line there is thin now.`;
  if (p.kind === 'push') text = won ? `The attack at ${where} worked. The infantry is on the ridge they wanted, and they say it was the pictures.` : `The attack at ${where} was stopped in the wire. Their guns had not been silenced, and they knew we were coming.`;
  if (p.kind === 'hunters') text = won ? `${p.who} is gone. They left in lorries, at night, with half of what they brought.` : `${p.who} has been moved somewhere else. They did what they came for.`;
  if (won) { f.won++; f.mine = Math.min(150, f.mine + 10); f.his = Math.max(-60, f.his - 8); f.foe -= 1.2; f.hold[p.at] = near(f.hold[p.at] + .8); f.offer = true; s.rep += 3; } else { f.lost++; f.mine = Math.max(-30, f.mine - 6); f.his = Math.min(60, f.his + 8); f.foe += .5; f.hold[p.at] = Math.max(-1.5, f.hold[p.at]); f.stock = Math.min(FULL, f.stock + 2); s.rep -= 1; }
  f.foe = round(clamp(f.foe, 0, 10)); const cost = p.cost.filter((m, i, a) => a.indexOf(m) === i); if (cost.length) text += ` It cost you ${list(cost.slice(0, 4))}${cost.length > 4 ? ' and others' : ''}.`; if (!won) text += ' Two spare machines have been sent to you.'; f.news.push(text);
  f.done.push({ kind: p.kind, at: p.at, won, on: date(f.turn), head: `${kindOf(p)} at ${SECTORS[p.at].short}`, cost: cost.length }); if (f.done.length > 40) f.done.shift(); f.plan = null; f.quiet = 1 + (r() * 2 | 0); return text;
}
// The second flight, home a moment later
export function second(C, s, two) { const f = s.front; if (!f || !two) return; f.stock = clamp(f.stock - two.lost.length, 1, FULL); f.foe = round(clamp(f.foe - two.all.length * .12, 0, 10)); if (two.ok) { const i = f.hold.indexOf(Math.min(...f.hold)); f.hold[i] = round(near(f.hold[i] + .4)); } }

// What you may ask for after a success
export const REWARDS = {
  machines: ['New machines', (C, s) => { const n = SHIPS[C.side].find(q => !s.front.had.includes(q[0])); return n ? `Four more on the field, and the ${n[2]} six weeks sooner.` : 'Four more on the field.'; }],
  men: ['Two good men', () => 'Two pilots who have been out here before.'],
  rest: ['A quiet week', () => 'Everybody sleeps. The tired are fit again, and all three pieces of the front are put in order.'],
};
export function reward(C, s, k) {
  const f = s.front; if (!f.offer) return; f.offer = false; if (k === 'machines') { f.stock = Math.min(FULL, f.stock + 4); f.mine = Math.min(150, f.mine + 42); }
  if (k === 'men') { const names = NICKNAMES[C.id]; for (let i = 0; i < 2; i++) { let m; do { const j = s.named++, c = Math.floor(j / names.length); m = names[j % names.length] + (c ? ` ${c + 1}` : ''); } while (s.lost[m] || s.men[m]); s.extra.push(m); s.men[m] = { tired: 0, flown: 8, kills: 1 }; } }
  if (k === 'rest') { for (const m of s.extra) if (s.men[m]) { s.men[m].tired = 0; delete s.men[m].hurt; } f.hold = f.hold.map(h => round(near(h + .7))); }
  f.orders = []; f.pick = 0; follow(C, s);
}
export function fly(C, s, type) { const f = s.front; if (!f.had.includes(type)) return; f.ride = type; f.orders = f.orders.map(d => ({ ...d, ride: type })); if (s.sortie) s.sortie.ride = type; follow(C, s); }
export const pick = (C, s, i) => { s.front.pick = i; s.sortie = null; follow(C, s); };
// Words for the page and the menu
export const air = f => f.foe < 2.5 ? 'They hardly show themselves' : f.foe < 4.3 ? 'Fewer of them than usual' : f.foe < 6 ? 'About as many as of us' : f.foe < 7.5 ? 'More of them than of us' : 'They are everywhere';
export const holds = h => h > 2.5 ? 'very strong' : h > .8 ? 'strong' : h > -.8 ? 'steady' : h > -2.5 ? 'weak' : 'close to breaking';

// ---------- the two campaigns ----------
const more = (l, extra) => [...l, ...extra];
NICKNAMES.longA = more(NICKNAMES.sixty, ['Crumpet', 'Nibs', 'the Curate', 'Soapy', 'Biffer', 'Uncle', 'Jumbo', 'Mouse', 'Splinter', 'Dusty', 'the Baronet', 'Conkers', 'Smiler', 'Porridge', 'Stilts', 'Bunny', 'Kipper', 'the Squire', 'Taffy', 'Wobbly']);
NICKNAMES.longC = more(NICKNAMES.jasta, ['Pauker', 'der Rote', 'Kater', 'Knirps', 'der Graf', 'Bäcker', 'Locke', 'Onkel', 'der Schweiger', 'Zwerg', 'Spinne', 'der Student', 'Dackel', 'Moritz', 'Max', 'der Förster', 'Krümel', 'Hecht', 'der Jäger', 'Fuchs']);
const long = o => ({ endless: true, paper: 'none', skill: {}, livery: {}, roster: [], real: [], sources: {}, missions: [], parts: [], vacancy: 'd0', end: 'You came through', follow(s) { return follow(this, s); }, turn(s, r, d) { return turn(this, s, r, d); }, second(s, two) { return second(this, s, two); }, ...o, steps: o.ladder.slice(1) });
const top = (id, flights, wins, rank, say, about) => rung(id, 3, flights, wins, rank, rank.split(',')[0], say, about, { stars: 3 });
export const LONG_A = long({
  id: 'longA', side: 'A', type: 'nieuport', ward: ['be2c', 'B.E.2c'], wards: 'B.E.s', name: 'The long war', join: 'Begin the long war', unit: 'The squadron', hq: 'Wing', medals: SIXTY.medals, ranks: SIXTY.ranks,
  about: 'British side. A war that is not in any book and has no last mission. Where you fly decides where the front holds, what comes against you and what you are given to fly.',
  ladder: [BRITISH.sergeant, BRITISH.flight, BRITISH.second, BRITISH.first, BRITISH.captain, rung('role5', 2, 4, 3, 'Captain, deputy to the Major', 'Deputy to the Major', 'When the Major is away, the squadron is yours for the day.', 'Not a new rank: you stay a Captain. But you are next in line.', { stars: 3 }),
    rung('command', 3, 5, 3, 'Major, commanding the squadron', '', 'You are promoted to Major. The squadron is yours.', 'A crown in place of the stars. From now on you decide who flies, and where.', { was: 3, stars: 3 }),
    top('role7', 10, 6, 'Lieutenant-Colonel, still flying', 'You are promoted to Lieutenant-Colonel.', 'A crown and a star. A Lieutenant-Colonel had a wing of several squadrons, and a desk. That you go on flying is our addition.'),
    top('role8', 20, 13, 'Colonel, still flying', 'You are promoted to Colonel.', 'A crown and two stars. No Colonel flew patrols that we know of. This war is longer than the real one, and you have been in all of it.'),
    top('role9', 30, 20, 'Brigadier-General, still flying', 'You are promoted to Brigadier-General.', 'There is nothing above this that still lets you near an aeroplane. That you do is our addition.')],
});
export const LONG_C = long({
  id: 'longC', side: 'C', type: 'albatros_d3', ward: ['dfw', 'DFW'], wards: 'DFWs', name: 'The long war', join: 'Begin the long war', unit: 'The Staffel', hq: 'Headquarters', medals: JASTA.medals, ranks: JASTA.ranks,
  about: 'German side. A war that is not in any book and has no last mission. Where you fly decides where the front holds, what comes against you and what you are given to fly.',
  ladder: [GERMAN.first, GERMAN.sergeant, GERMAN.deputy, GERMAN.leutnant, rung('role5', 2, 3, 2, 'Leutnant, leading a Kette', 'Leader of a Kette', 'You are to lead a Kette of your own. The others follow you now.', 'Not a new rank: you stay a Leutnant. But a Kette, a small flight of its own, now follows you.', { was: 2 }), { ...GERMAN.ober, flights: 4, wins: 3, goal: '4 flights and 3 successes after the step before', about: 'The next real rank, and a slow one: many famous pilots died as Leutnant.' },
    rung('command', 3, 5, 3, 'Oberleutnant, commanding the Staffel', 'Leader of the Staffel', 'The Staffel is yours.', 'You now decide who flies, and where.', { was: 3 }),
    top('role7', 10, 6, 'Hauptmann, commanding the Staffel', 'You are promoted to Hauptmann.', 'A captain. Few fighter pilots got this far: Oswald Boelcke did on 21 May 1916.'),
    top('role8', 20, 13, 'Major, still flying', 'You are promoted to Major.', 'A Major had several Staffeln, and a desk. This war is longer than the real one, and you have been in all of it.'),
    top('role9', 30, 20, 'Oberstleutnant, still flying', 'You are promoted to Oberstleutnant.', 'There is nothing above this that still lets you near an aeroplane. That you do is our addition.')],
});
