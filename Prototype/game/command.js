// The career's rules once others follow you: who is fit to fly, what you order, what a second flight does without you. No graphics, so Node can test it.
// Every promotion widens what you decide. Rank 2 leads a flight: you pick the men, the height and the orders. Rank 3 has the whole squadron:
// a second flight goes out under somebody else, men can be rested, Wing asks for things, and you may send a deputy in your own place.
import { Pilot, air, clamp, rng } from './sim.js';
import { ground } from './battle.js';

export const LEAD = 2, COMMAND = 3, SEATS = 5, WORN = 3, DEPUTY = .7;                       // WORN: flights without a rest before it shows. DEPUTY: how good the enemy is when you stay down, our choice, so that staying down is not murder
export const partOf = (war, day) => { let p = 0; war.parts.forEach((q, i) => { if (day >= war.missions.findIndex(m => m.id === q.start)) p = i; }); return p; };
export const place = (war, id) => war.missions.findIndex(m => m.id === id);
// A pilot who came to fill a gap. He has no name of his own, only a number, and later what the others call him (rivals.js)
export const isNew = (s, m) => /^New pilot/.test(m) || (s.extra || []).includes(m);
const memo = (s, m) => (s.men ||= {})[m] ||= { tired: 0, flown: 0 };

// Everyone who can be given a place on this day, with how good and how tired he is. Real men come and go when they did; new pilots have no name, because we will not invent one
export function pool(s, war) {
  const day = Math.min(s.day, war.missions.length - 1), k = partOf(war, day), part = war.parts[k], end = war.parts[k + 1] ? place(war, war.parts[k + 1].start) : war.missions.length;
  const real = part.men ? part.men.filter(m => !(part.until?.[m] && day >= place(war, part.until[m])) && !(part.since?.[m] && day < place(war, part.since[m]))) : [...new Set(war.missions.slice(day, end).flatMap(m => m.flight))];
  return [...real.filter(m => m !== 'Richthofen'), ...(s.extra || [])].filter(m => !s.lost[m]).map(name => { const q = s.men?.[name] || { tired: 0, flown: 0 }; return { name, tired: q.tired, worn: q.tired >= WORN, skill: skillOf(s, war, name), kills: q.kills || 0 }; });
}
export const skillOf = (s, war, name) => { const q = s.men?.[name] || { tired: 0, flown: 0 }; return clamp((war.skill[name] ?? (isNew(s, name) ? .32 : .42)) + Math.min(.12, q.flown * .02) - Math.max(0, q.tired - WORN + 1) * .08, .15, .95); };
// Never fewer than six men on the strength: the gaps are filled with new pilots at the start of a day
export function muster(s, war) { s.extra ||= []; while (pool(s, war).length < (s.rank >= COMMAND ? 8 : 6)) { s.taken = (s.taken || 0) + 1; s.extra.push(`New pilot ${s.taken}`); } }

export const HEIGHTS = { low: ['Low', 'They notice you late, but whoever is above you stays above you.'], as: ['As ordered', 'The height the job needs.'], high: ['High', 'You start above them. Their guns have longer to find you, and anyone you are guarding is a long way down.'] };
export const ORDERS = { close: ['Stay with me', 'Nobody leaves the formation until the enemy is on top of you.'], usual: ['Use your heads', 'They pick their own fights near you.'], free: ['Attack at will', 'They go for anything they can see. More claims, more empty chairs.'] };
export const SECOND = { rest: ['Rest them', 'Nobody goes, and everyone who stays down recovers.'], escort: ['Look after the camera machines', 'Dull, dangerous, and what everything else is for.'], patrol: ['Offensive patrol', 'Looking for a fight. Victories, and losses.'] };
// What Wing wants from the second flight today: the same answer every time you look
export const wanted = (s, war) => ['escort', 'patrol', 'escort'][(s.day + (s.sorties || 0) + war.id.length) % 3];

// A sensible plan to start from: the men who were really there if they are fit, then the freshest
export function plan(s, war) {
  const d = s.sortie || war.missions[s.day], all = pool(s, war), seats = Math.min(SEATS, Math.max(2, d.flight.filter(m => m !== 'Richthofen').length)), rank = m => (m.worn ? 10 : d.flight.includes(m.name) ? -10 : 0) + m.tired * .12 - m.skill, men = [...all].sort((a, b) => rank(a) - rank(b)).slice(0, seats).map(m => m.name);
  const left = all.filter(m => !men.includes(m.name) && !m.worn), two = s.rank >= COMMAND && left.length >= 3 ? wanted(s, war) : 'rest';
  return { seats, men, height: 'as', orders: 'usual', second: two, away: two === 'rest' ? [] : left.sort((a, b) => b.skill - a.skill).slice(0, 4).map(m => m.name) };
}
// After a man is moved in or out of your flight, the second one makes do with who is left
export function refill(s, war, p) { const left = pool(s, war).filter(m => !p.men.includes(m.name) && !m.worn).sort((a, b) => b.skill - a.skill); p.away = p.second === 'rest' ? [] : left.slice(0, 4).map(m => m.name); if (p.away.length < 2) { p.away = []; p.second = 'rest'; } return p; }

// The second flight's job, over a quieter piece of the line. Rule-made: it is tagged that way and never shown as history
export function errand(war, day, kind) {
  day = Math.min(day, war.missions.length - 1); const d = war.missions[day], part = war.parts[partOf(war, day)], n = clamp(d.points[0][0] > 0 ? d.points[0][0] - 6000 : d.points[0][0] + 6000, -12000, 12000), theirs = war.side === 'A', deep = theirs ? 1300 : 1500, [a, b] = part.enemy;
  return { id: 'errand', tag: 'generated', job: kind === 'escort' ? 'escort' : 'patrol', ride: d.ride, wind: d.wind, form: !theirs, points: kind === 'escort' ? [[n, deep - 400], [n - 1400, deep - 400]] : [[n, deep]], wards: kind === 'escort' ? 2 : 0, foes: (kind === 'escort' ? [[a, .46], [b, .4], [a, .36]] : theirs ? [[a, .5], [b, .46], [a, .42], [b, .38]] : [[a, .36], [b, .32], [a, .28]]).map(([t, k]) => [t, '', k]), foeAt: theirs ? [n + 200, deep + 1700] : [n + 200, deep - 2200] };
}
// Flies a whole mission without a picture, with one of our own men where you would sit. A generator: take a slice at a time, so the screen never stops for it.
// Uses the same aircraft, guns and pilots as the real thing, so a plan has real consequences
export function* flown(Mission, def, war, { leader, men = [], skill, lost = {}, ease = 1, seed = 1, orders, height, way }) {
  const keep = air.wind, r = rng(seed), m = new Mission({ ...def, flight: men, lead: men[0] }, r, lost, true, ease, war, war.livery?.[leader] || '', { men, orders, skill, height, way }), wind = air.wind; m.me.pilot = leader; const p = new Pilot(m.me, skill?.[leader] ?? .5, r); let look = 0, foe = null, n = 0; air.wind = keep;
  while (!m.done && m.b.t < 920) {
    const was = air.wind; air.wind = wind; for (let i = 0; i < 60 && !m.done; i++, n++) { foe = (look -= 1 / 60) < 0 ? (look = 1, nearest(m)) : foe; if (low(m, foe)) p.go([m.me.pos[0], m.me.pos[1] - 900 * m.dir, -(ground(m.me.pos[0], m.me.pos[1]) + 700)], 1 / 60, ground(m.me.pos[0], m.me.pos[1])); else drive(m, p, foe, 1 / 60); m.step(1 / 60); m.b.take(); } air.wind = was; yield m.b.t;
  }
  const d = m.done || { fate: 'home', ok: false, claims: [], lost: [] }; return { ...d, leader, lost: [...d.lost, ...(d.fate === 'killed' || d.fate === 'prisoner' ? [leader] : [])], all: [...d.claims.filter(c => c.ok).map(() => leader), ...m.b.planes.filter(q => q.side === m.foe && q.out && q.creditTo && q.creditTo !== m.me && men.includes(q.creditTo.pilot)).map(q => q.creditTo.pilot)] };
}
// A flight leader with sense does not follow anyone down to the treetops: he breaks off at 350 m and climbs for home until 600 m
function low(m, foe) { const h = m.me.alt - ground(m.me.pos[0], m.me.pos[1]); if (m.home || m.def.job === 'strafe' && !foe) return m.off = false; m.off = foe && !foe.out ? h < (m.off ? 600 : 350) : false; return m.off; }
const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function nearest(m) { const me = m.me; return m.foesLeft.filter(f => away(f.pos, me.pos) < (m.home ? 450 : m.def.job === 'strafe' && !m.goals.every(g => g.seen) ? 300 : 900)).sort((a, b) => away(a.pos, me.pos) - away(b.pos, me.pos))[0]; }
// One step of a fair pilot who follows the order on the screen. The tests fly every mission with it too
export function drive(m, p, foe, dt) {
  const me = m.me, fl = ground(me.pos[0], me.pos[1]); if (me.crashed || (!me.dead && m.b.avoid(me, fl))) return; const still = pos => ({ pos, v: [0, 0, 0], out: false, speed: 0, nz: 1, phi: 0, local: () => [-1, 0, 0] });
  const q = m.b.balloons.find(q => !q.out), g = m.def.job === 'strafe' && m.goals.find(g => !g.seen);
  if (foe && !foe.out) p.think(foe, dt, fl);
  else if (q && !m.home) { if (away(q.pos, me.pos) < 60) q.skip = m.b.t + 9; if (q.skip > m.b.t) p.go([me.pos[0] + 900, me.pos[1] - 300 * m.dir, -1100], dt, fl); else p.think(still(q.pos), dt, fl); }
  else if (g) dive(m, p, g, dt, fl);
  else p.go(m.b.dodge(me) || m.target || me.pos, dt, fl);
}
// A pass at something on the ground: out to 1,900 m, turn, a shallow dive, fire from 480 m, up at 90 m
function dive(m, p, g, dt, fl) {
  const a = m.me, d = [g.at[0] - a.pos[0], g.at[1] - a.pos[1], -ground(g.at[0], g.at[1]) - a.pos[2]], R = Math.hypot(d[0], d[1]), h = a.alt - fl; if (g.up && (R > 1900 || !g.leg)) g.up = false; if (!g.up && (h < 90 + Math.max(0, a.v[2]) * 2.2 || R < 160)) { g.up = true; g.leg = [a.pos[0] + a.v[0] * 60, a.pos[1] + a.v[1] * 60]; }
  if (!g.up && R < 1300 && h > R * .42 + 40) { g.up = true; g.leg = [a.pos[0] + a.v[0] * 60, a.pos[1] + a.v[1] * 60]; }                 // too steep from here: go over and come back
  if (g.up || R > 1300) return p.go(g.up ? [...g.leg, -(fl + 380)] : [g.at[0], g.at[1], -(fl + 380)], dt, fl);
  const s = a.stick, l = a.local([g.at[0], g.at[1], -ground(g.at[0], g.at[1])]), L = Math.hypot(...l), y = l[1] / L, z = -l[2] / L + .012; let turn = Math.atan2(d[1], d[0]) - a.psi; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); a.trigger = false; s.roll = clamp((clamp(turn * 1.6, -.9, .9) - a.phi) * 1.6); s.pitch = clamp(z * 7 + .02 + a.w[1] * -.8, -.35, .6); s.yaw = clamp(y * 3, -.4, .4); a.throttle = a.speed * 3.6 > a.t.vne * .7 ? 0 : .55; a.trigger = l[0] > 0 && L < 520 && Math.abs(y) < .07 && Math.abs(z) < .07;
}

// What the day did to everyone's nerves. Call it after settle(). mine: the men who flew with you; away: the second flight
export function tally(s, war, mine, lost, away = [], made = false) {
  const out = new Set([...mine, ...away]); for (const m of pool(s, war).map(q => q.name)) { const q = memo(s, m); if (out.has(m)) { q.tired++; q.flown++; } else if ((q.tired = Math.max(0, q.tired - 2)) < WORN) delete q.hurt; }
  if (made) for (const m of lost) hurt(s, m); else bury(s, war, lost);
}
// On a day the game made up, a real man is hurt and has to rest. Only the men without a name can die
export const hurt = (s, m) => { if (s.lost[m]) return; if (isNew(s, m)) { s.lost[m] = 'patrol'; s.extra = (s.extra || []).filter(q => q !== m); } else Object.assign(memo(s, m), { tired: WORN + 3, hurt: 1 }); };
const bury = (s, war, lost) => { for (const m of lost) s.lost[m] ||= war.missions[Math.max(0, s.day - 1)].id; s.extra = (s.extra || []).filter(m => !s.lost[m]); };
// The second flight is home, or was never sent (two is null). Returns what to tell the player
export function report(s, war, kind, asked, two, made = false) {
  if (!two) { if (asked && kind === 'rest') { s.rep--; return `The second flight stayed in bed. ${hq(war)} had asked for it.`; } return ''; }
  for (const m of two.all) { const q = memo(s, m); q.kills = (q.kills || 0) + 1; s.unit = (s.unit || 0) + 1; } if (made) for (const m of two.lost) hurt(s, m); else bury(s, war, two.lost); s.rep += (kind === asked ? 1 : 0) + (two.ok ? 1 : 0) - Math.ceil(two.lost.length / 2);
  return `${two.leader}'s flight ${two.ok ? 'did its job' : 'did not do its job'}. ${two.all.length ? `${two.all.length} brought down.` : 'Nothing brought down.'} ${two.lost.length ? `${made ? 'Shot down' : 'Not back'}: ${two.lost.join(', ')}.` : 'Everyone is back.'}`;
}
// What those above think of you, in words
export const hq = war => war.hq || (war.side === 'A' ? 'Wing' : 'Headquarters');
export const standing = (s, war) => hq(war) + (s.rep >= 24 ? ' thinks the world of you' : s.rep >= 14 ? ' is pleased with you' : s.rep >= 4 ? ' has no complaints' : ' is asking questions');
