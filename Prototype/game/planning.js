// Planning a flight yourself, once you command. You choose where to go, the way there, the hour and the height, and that decides what you meet:
// the enemy's patrols keep to their own pieces of sky, batteries shoot better the nearer you pass, and whoever comes out of the sun is seen late.
// On a historical day the target, the hour and the enemy are given, and the way there is yours. No graphics, so Node can test it.
import { front } from './country.js';
import { POSTS } from './batteries.js';
import { KINDS, patrol } from './patrols.js';
import { COMMAND, hq, partOf } from './command.js';
import { SUN } from './tactics.js';
import { TURN } from './region.js';
import { clamp, rng } from './sim.js';

export const WIDE = 13000, REACH = 2500;                    // metres across the planning map; how far off your way a patrol still finds you (our choice)
const SPEED = 40, PETROL = 660, LIGHT = 1.9, HARD = 2.6;    // cruising, m/s; seconds of petrol for the flight on the map: ours, so that a long way round costs something; battery distance, km
export const HOURS = { early: ['Early', 'The sun is low in the east. Few are up, and pictures come out dark.'], '': ['Morning', 'The usual hour, and everybody else thinks so too.'], noon: ['Noon', 'The sun is high. Best light for pictures, and the most company.'], evening: ['Evening', 'The sun is low in the west. Pictures come out dark.'] };
const [LEFT, RIGHT] = TURN ? ['West', 'East'] : ['North', 'South'];          // up on the map, and down it
export const ROUTES = { straight: ['Straight in', 'The short way. You come from where they expect you.'], north: [`${LEFT} about`, `Round to the ${LEFT.toLowerCase()} and in from behind.`], south: [`${RIGHT} about`, `Round to the ${RIGHT.toLowerCase()} and in from behind.`], own: ['Drawn by you', 'Pull the crosses on the map to where you want to fly.'] };
export const LEVELS = { low: ['Low, 800 m', 'They notice you late, but whoever is above you stays above you.'], as: ['1,250 m', 'The usual height.'], high: ['High, 1,700 m', 'You start above them. Their guns have longer to find you.'] };
const GAIN = {
  look: 'You will know for two plans exactly where they fly.', escort: 'With their pictures you know for two plans exactly where they fly.',
  balloon: 'Without it their batteries shoot badly for two plans.', intercept: 'What they do not photograph, they do not know. For two plans nobody waits for you.',
  strafe: 'They keep a patrol at home for two plans to guard the place.', patrol: 'A beaten patrol stays at home for two plans.',
};
export const gain = d => GAIN[d.kind];
const WINS = { look: 'know', escort: 'know', balloon: 'blind', intercept: 'quiet', strafe: 'fewer', patrol: 'fewer' };
const SAID = { know: 'You know exactly where their patrols fly for the next two plans.', blind: 'Their batteries will shoot badly for the next two plans.', quiet: 'They do not know what you are up to for the next two plans.', fewer: 'One of their patrols will stay at home for the next two plans.' };
const far = (a, b) => Math.hypot(a[0] - b[0], front(a[0]) + a[1] - front(b[0]) - b[1]);
// Distance from a point to a line of points, all as [north, metres east of the front]
function off(p, line) {
  const P = [p[0], front(p[0]) + p[1]], L = line.map(([n, e]) => [n, front(n) + e]); let best = 1e9;
  for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = [b[0] - a[0], b[1] - a[1]], t = clamp(((P[0] - a[0]) * d[0] + (P[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1), 0, 1); best = Math.min(best, Math.hypot(P[0] - a[0] - d[0] * t, P[1] - a[1] - d[1] * t)); }
  return best;
}
const seedOf = s => s.day * 1511 + (s.sorties || 0) * 173 + s.flights * 29 + 11, had = (s, k) => (s.edge?.[k] || 0) > 0;
export const may = s => s.rank >= COMMAND;
// A day with a script of its own, or a duel, is flown as it was
export const fixed = d => !!(d.act || d.duel);

// What is worth doing today, and where the enemy flies. The same answer every time you look
export function situation(war, s) {
  const seed = seedOf(s), r = rng(seed), west = war.side === 'A', dir = west ? 1 : -1, day = Math.min(s.day, war.missions.length - 1), mid = clamp(war.missions[day].points[0][0], -5500, 5500);
  const some = KINDS[war.side].filter(k => k !== 'balloon' || !['lafayette', 'sq24'].includes(war.id)), kinds = [...some.slice(0, 1), ...some.slice(1).sort(() => r() - .5), 'patrol', 'intercept'].slice(0, 5).sort(() => r() - .5);
  const targets = kinds.map((k, i) => { const want = mid + (i - 2) * 2100; let best = null, low = 1e9; for (let j = 0; j < 40 && low > 700; j++) { const d = patrol(war, s, k, seed * 7 + i * 101 + j * 13), ns = d.points.map(p => p[0]), q = Math.max(...ns.map(n => Math.abs(n - mid))) > 5000 ? 1e6 : Math.abs(ns[0] - want); if (q < low) { low = q; best = d; } } return best; }).filter(Boolean);
  const [a, b] = war.parts[partOf(war, day)].enemy, skill = Math.max(...targets.flatMap(d => d.foes.filter(f => f[3] !== 'recon').map(f => f[2]))) - .03, beats = [-3700, 0, 3700].map((n, i) => {
    const at = [mid + n + (r() - .5) * 1500, west ? 900 + r() * 2900 : -1500 + r() * 3300], busy = Object.keys(HOURS).sort(() => r() - .5).slice(0, 2), miss = had(s, 'know') ? 0 : 500 + r() * 1000, turn = r() * 6.3;
    return { id: i, at, hours: busy, high: r() < .4 ? 300 : 0, foes: [[a, '', +skill.toFixed(2)], [b, '', +(skill - .04).toFixed(2)]], told: had(s, 'know') || i !== (seed % 3), seen: [at[0] + Math.cos(turn) * miss, at[1] + Math.sin(turn) * miss] };
  });
  return { seed, mid, dir, targets, wish: seed % targets.length, beats: had(s, 'fewer') ? beats.slice(0, 2) : beats, view: { n0: mid, e0: front(mid) + (west ? 900 : 700), S: WIDE } };
}
// Where the flight comes onto the map: behind your own lines on the west side, over your own ground on the east side
const gate = (d, dir) => dir > 0 ? d.from ?? -1900 : d.points[0][1] + (d.run || 2900);
export function way(d, route, dir) {
  const [n, e] = d.points[0], g = gate(d, dir), s = route === 'south' ? -1 : 1; return route === 'straight' ? [[n - 400 * dir, g]] : [[n + s * 2200, g], [n + s * 2100, e + 300 * dir], [n + s * 900, e + 900 * dir]];
}
// The plan that is on the table when you sit down: fly it as it is and nothing is wrong with it
export function usual(war, s, sit = situation(war, s)) { const own = !!s.sortie?.planned || !s.sortie && s.day >= war.missions.length; return { own, target: sit.wish, route: 'straight', way: null, hour: '', height: 'as' }; }

const line = (p, d) => [...(p.way || []), d.points[0]];
const chosen = (war, s, p, sit) => p.own ? sit.targets[p.target] || sit.targets[0] : s.sortie || war.missions[s.day];
export const target = chosen;
// What the plan means: how long, who is likely to be there, the sun, the guns. truth: also what the reports do not say
export function weigh(war, s, p, sit = situation(war, s)) {
  const d = chosen(war, s, p, sit), dir = sit.dir, full = p.way ? line(p, d) : [...way(d, 'straight', dir), d.points[0]]; let long = 0, over = 0, guns = 0, steps = 0;
  for (let i = 1; i < full.length; i++) { const L = far(full[i - 1], full[i]), n = Math.max(1, Math.round(L / 200)); long += L; for (let k = 0; k < n; k++) { const q = [full[i - 1][0] + (full[i][0] - full[i - 1][0]) * k / n, full[i - 1][1] + (full[i][1] - full[i - 1][1]) * k / n]; if (q[1] * dir < 0) continue; over += L / n; steps++; guns += near(q, war.side); } }
  const tail = full.at(-2), v = [d.points[0][0] - tail[0], front(d.points[0][0]) + d.points[0][1] - front(tail[0]) - tail[1]], hour = p.own ? p.hour : d.hour || '', sun = SUN[hour || 'morning'], H = sun && Math.hypot(sun[0], sun[1]), glare = sun && sun[2] > -.7 ? (v[0] * sun[0] + v[1] * sun[1]) / (Math.hypot(...v) * H || 1) : 0;
  const active = p.own ? sit.beats.filter(b => b.hours.includes(hour)) : [], met = active.filter(b => off(b.at, full) < REACH), told = active.filter(b => b.told && off(b.seen, full) < REACH), last = s.ways?.at(-1);
  return { d, full, long, time: long / SPEED, over: over / SPEED, guns: steps ? guns / steps : 9, glare, behind: glare < -.45, blind: glare > .45, hour, active, met, told,
    late: p.own && over / SPEED > 95 && !had(s, 'quiet'), twice: p.own && !had(s, 'quiet') && !!last && last.hour === hour && Math.abs(last.n - full[0][0]) < 1200 && Math.abs(last.to - d.points[0][0]) < 2500 };
}
const near = (q, side) => { let low = 9; for (const o of POSTS) if (o.side !== side) low = Math.min(low, Math.hypot(o.n - q[0], o.e - front(q[0]) - q[1]) / 1000); return low; };
const min = t => { const m = Math.round(t / 30) / 2; return m <= .5 ? 'half a minute' : m === 1 ? 'one minute' : `${Math.floor(m) || ''}${m % 1 ? '½' : ''} minutes`; };
// The same in words, for the sheet beside the map. good: true, false, or undefined when it is neither
export function expect(war, s, p, sit = situation(war, s), w = weigh(war, s, p, sit)) {
  const out = [], say = (t, good) => out.push({ t, good }), high = p.height === 'high';
  const slow = w.time > 210; say(`${(w.long / 1000).toFixed(1)} km to the target, about ${min(w.time)}.${!slow ? '' : p.own ? ' Little petrol is left for a fight.' : ' Nobody waits for you there.'}`, slow ? false : undefined);
  if (w.behind) say('You come out of the sun. They will see you late.', true); else if (w.blind) say('You fly into the sun. They will see you first.', false);
  if (p.own) {
    const m = w.told.length; say(m ? `${m === 1 ? 'A reported patrol is' : `${m} reported patrols are`} close to your way at this hour.` : 'No reported patrol is near your way at this hour.', !m);
    if (w.late) say('You are over their side for a long time first. They will telephone.', false);
    if (w.twice) say('The same way at the same hour as last time. They will be waiting.', false);
  }
  if (w.guns < LIGHT || (high && w.guns < HARD)) say('You pass close to their batteries.', false); else if (w.guns > HARD && w.over > 30) say('You keep clear of most of their batteries.', true);
  return out;
}
// The flight itself, made from the plan. Goes where a made-up patrol goes: s.sortie
export function compile(war, s, p, sit = situation(war, s)) {
  const w = weigh(war, s, p, sit), d = w.d, scouts = d.foes.filter(f => f[3] !== 'recon'), eyes = d.foes.filter(f => f[3] === 'recon'), foes = [...eyes, ...scouts.slice(0, Math.max(1, Math.min(2, scouts.length)))], a = scouts[0] || sit.beats[0].foes[0], pair = [[a[0], '', a[2]], [a[0], '', +(a[2] - .04).toFixed(2)]];
  const packs = w.met.slice(0, 2).map(b => ({ at: b.at.map(Math.round), high: b.high, foes: b.foes, told: b.told })); if (w.late || w.twice) packs.push({ at: [Math.round(d.points[0][0] - 500), Math.round(d.points[0][1] + 1500 * sit.dir)], high: 250, foes: pair, told: true, wait: true });
  const def = { ...d, foes, planned: true, title: d.title, hour: p.hour || undefined, wind: d.wind, packs, charted: true, petrol: PETROL, sees: Math.round(2600 * (w.behind ? .62 : w.blind ? 1.1 : 1) * (p.hour === 'early' ? .85 : 1)), fact: 'Nothing we know of. You planned this one yourself, and the game made up the rest. It counts for your rank and medals, and the war waits for you.', wish: p.target === sit.wish };
  if (had(s, 'blind')) def.archie = 1.6; if (p.way) def.way = p.way.map(q => q.map(Math.round)); if (!def.hour) delete def.hour; return def;
}
// How the plan held up, in a few sentences. m: what the mission wrote down on the way (Mission.log)
export function verdict(war, d, p, m) {
  const out = []; if (!m) return out; const packs = m.packs || [], met = packs.filter(q => q.met), sly = met.filter(q => !q.told);
  if (d.planned) {
    if (packs.some(q => q.wait && q.met)) out.push('They were waiting for you over the target.');
    if (sly.length) out.push('You met a patrol that no report had mentioned.'); else if (packs.length && !met.length) out.push(`${packs.length === 1 ? 'A patrol was' : 'Two patrols were'} up near your way and never found you.`); else if (!packs.length) out.push('Your way kept clear of all their patrols.');
  }
  if (m.first) out.push(m.first.up > 120 ? `When it came to a fight you were ${Math.round(m.first.up / 50) * 50} m above them.` : m.first.up < -120 ? `When it came to a fight they were ${Math.round(-m.first.up / 50) * 50} m above you.` : 'When it came to a fight you were at the same height.');
  if (m.dry) out.push('Petrol sent you home.'); else if (m.there) out.push(`You were over the target after ${min(m.there)}.`); else if (!m.ok) out.push('You never reached the target.');
  return out.slice(0, 4);
}
// What it does to the squadron. Call it once, after settle()
export function settleUp(war, s, d, p, r) {
  if (!d.planned) return []; const said = [], edge = s.edge ||= {}; for (const k in edge) if (--edge[k] <= 0) delete edge[k];
  (s.ways ||= []).push({ n: (d.way || way(d, 'straight', war.side === 'A' ? 1 : -1))[0][0], to: d.points[0][0], hour: d.hour || '' }); if (s.ways.length > 4) s.ways.shift();
  if (r.ok) { const k = WINS[d.kind], dark = k === 'know' && (d.hour === 'early' || d.hour === 'evening'); if (dark) said.push('The pictures are too dark to be of use. Go when the sun is higher.'); else { edge[k] = 2; said.push(SAID[k]); } if (d.wish) { s.rep += 2; said.push(`${hq(war)} had asked for this one, and is pleased.`); } }
  else if (d.wish) { s.rep--; said.push(`${hq(war)} had asked for this one and hears that it failed.`); }
  return said;
}
