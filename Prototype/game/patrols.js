// Ordinary flying days, made up by the game, so that a career is as long as you like. The historical missions stay the milestones: a patrol never moves the date.
// It counts for flights, victories, rank and medals. No real man dies in one: he is hurt and rests, because we do not invent anybody's death. No graphics, so Node can test it.
import { TOWNS, front } from './country.js';
import { clamp, rng } from './sim.js';
import { muster, partOf, place, pool } from './command.js';
import { cast, due, duel } from './rivals.js';

// What each step up takes. settle() in campaign.js goes by the same table
export const CLIMB = [{ flights: 3, wins: 0 }, { flights: 6, wins: 3 }, { flights: 10, wins: 5, post: true }];
export const ready = (s, war) => { const c = CLIMB[s.rank]; return !!c && s.flights >= c.flights && s.victories >= c.wins && (!c.post || s.day >= place(war, war.vacancy)); };
const few = (n, one, many) => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n} more ${n === 1 ? one : many}`;
// The next step, and what is still missing, in one line
export function ahead(s, war) {
  const c = CLIMB[s.rank], step = war.steps[s.rank]; if (!c || !step) return ''; const f = Math.max(0, c.flights - s.flights), v = Math.max(0, c.wins - s.victories), need = [f && few(f, 'flight', 'flights'), v && few(v, 'confirmed victory', 'confirmed victories')].filter(Boolean).join(' and '), wait = c.post && s.day < place(war, war.vacancy) ? war.missions[place(war, war.vacancy)].date.replace(/,.*/, '') : '';
  return `Next: ${step.name}. ${need ? `You need ${need}.` : wait ? '' : 'One more flight will do it.'}${wait ? `${need ? ' ' : ''}The post is free from the mission of ${wait}.` : ''}`.trim();
}

// What each kind of day says. `call` is the order on the screen in flight
const WORDS = {
  patrol: ['Offensive patrol', 'Up and down the lines, looking for a fight.', ['Nothing special is ordered. Go over, stay up there, and make sure nobody has the sky to himself. If they come, fight. If they do not, come home.', 'The usual beat. The infantry like to see us, and the other side should not get used to being alone. Mind the sun.']],
  escort: ['Look after the camera machines', 'Slow machines with cameras. Bring them home.', ['Two slow machines have a strip of trench to photograph and cannot look after themselves. Stay near them. A victory is worth nothing today if they do not come back.', 'The guns need new pictures. That means two machines flying in a straight line, and you above them watching everything else.']],
  intercept: ['Somebody is taking photographs', 'Enemy two-seaters over the lines. Stop them.', ['The telephone has rung: two-seaters over the lines, working. Get up there before they have finished. Their observers can shoot, so do not sit behind them.', 'They are out with their cameras again. Whatever they see today will be shelled tomorrow. Send them down or send them home.']],
  balloon: ['Balloon', 'A balloon is watching. Burn it.', ['A balloon has been up since breakfast, and every battery behind it shoots better for that. Burn it. Go in fast and get out fast: the guns around it know the range.']],
  look: ['Go and look', 'Fly over two villages and come back with what you saw.', ['The staff wants to know what is on the roads. Pass close to both villages, count what you see, and bring it home. Nobody asks you to fight.']],
  strafe: ['Down on the trenches', 'Low, with everybody shooting at you.', ['The infantry asks for help. There is smoke on the place. Dive, fire into it, and climb away. Do not stay low longer than you must.']],
};
// No balloons for the Escadrille: it has no balloon mission, and half of the test flights with its first Nieuport did not burn one
const AFAR = ['lafayette', 'sq24'];       // they flew somewhere else, and no attacks on balloons are known to us
const KINDS = { A: ['patrol', 'escort', 'intercept', 'balloon', 'look', 'strafe'], C: ['patrol', 'intercept', 'escort'] };
const spotters = (war, day) => { const near = [...war.missions.keys()].sort((a, b) => Math.abs(a - day) - Math.abs(b - day)); for (const i of near) { const f = war.missions[i].foes.find(q => q[3] === 'recon'); if (f) return f[0]; } return 'dfw'; };

// One made-up day. The same seed gives the same day
export function patrol(war, s, kind, seed) {
  const r = rng(seed), day = Math.min(s.day, war.missions.length - 1), next = war.missions[day], k = partOf(war, day), [a, b] = war.parts[k].enemy, west = war.side === 'A', pick = l => l[r() * l.length | 0], n = Math.round((r() - .5) * 15000), over = (lo, hi) => Math.round(lo + r() * (hi - lo));
  const all = pool(s, war), fit = all.filter(m => !m.worn), men = (fit.length > 1 ? fit : all).sort((p, q) => q.skill - p.skill), some = men.slice(0, 1).concat(men.slice(1).sort(() => r() - .5)).slice(0, kind === 'balloon' || kind === 'look' ? 2 : 3).map(m => m.name);
  const base = clamp(.33 + .035 * s.rank + .025 * k + (r() - .5) * .08, .28, .56), foes = (c, off = 0) => Array.from({ length: c }, (_, i) => [i % 2 ? b : a, '', +(base + off - i * .035).toFixed(2)]), eyes = (c, t = spotters(war, day)) => Array.from({ length: c }, (_, i) => [t, '', +(.42 - i * .03).toFixed(2), 'recon']);
  const near = [...TOWNS].map(t => ({ t, off: t.at[1] - front(t.at[0]) })), [name, , briefs] = WORDS[kind], d = { id: 'patrol', made: true, tag: 'made', kind, title: name, brief: pick(briefs), ride: next.ride, job: kind, wind: over(3, 9), cloud: +(.2 + r() * .5).toFixed(2), flight: some, lead: some[0], src: [], points: [], foes: [], date: s.day < war.missions.length ? `Before ${next.date.replace(/^[A-Z]/, c => c.toLowerCase())}` : `After ${next.date.replace(/^[A-Z]/, c => c.toLowerCase())}`, fact: 'Nothing we know of. The game made this day up, so that you can fly as often as you like. It counts for your rank and medals, and the war waits for you.' };
  const hour = pick(['', 'early', 'noon', 'evening']); if (hour) d.hour = hour; if (war.wardLivery) d.wardLivery = war.wardLivery; if (!west) d.form = true;
  if (kind === 'patrol') { const e = west ? over(1100, 1900) : over(1800, 3400); Object.assign(d, { points: [[n, e]], foes: foes(3 + (r() < .4)), foeAt: [n + 200, west ? e + 1300 : e - 2400] }); }
  if (kind === 'escort') Object.assign(d, { points: west ? [[n, 700], [n - 1600, 800]] : [[n, 2700], [n + 1300, 2000]], wards: 2, foes: foes(3, -.02), foeAt: [n + 200, west ? 2900 : -1500] });
  if (kind === 'intercept') { const e = west ? -300 : over(2200, 3500); Object.assign(d, { points: [[n, e]], prey: 'two-seaters', foes: [...eyes(2), ...foes(west ? 1 : 2, -.03)], foeAt: [n + 200, west ? 1500 : e - 2300] }); }
  if (kind === 'balloon') Object.assign(d, { points: [[n, 1500]], balloons: [[n, 1500, 900]], late: true, foes: foes(2, -.03), foeAt: [n - 900, 3300] });
  if (kind === 'strafe') Object.assign(d, { points: [[n, 1300]], call: 'Fire into the smoke', late: true, foes: foes(2), foeAt: [n + 400, 3300] });
  if (kind === 'look') { const L = near.filter(q => q.off > 700 && q.off < 3000 && Math.abs(q.t.at[0]) < 11000), one = pick(L), two = L.filter(q => q !== one).sort((p, q) => Math.abs(Math.hypot(p.t.at[0] - one.t.at[0], p.t.at[1] - one.t.at[1]) - 3000) - Math.abs(Math.hypot(q.t.at[0] - one.t.at[0], q.t.at[1] - one.t.at[1]) - 3000))[0]; Object.assign(d, { points: [one, two].map(q => [q.t.at[0], q.off]), foes: [...eyes(1), ...foes(1)], foeAt: [two.t.at[0] + 200, two.off + 1500] }); }
  const [pn, pe] = d.points[0], p = near.sort((q, w) => Math.hypot(q.t.at[0] - pn, q.off - pe) - Math.hypot(w.t.at[0] - pn, w.off - pe))[0]; if (next.foeLivery) d.foeLivery = next.foeLivery; d.where = AFAR.includes(war.id) || war.ground ? 'over the lines' : `${west || pe < 0 ? 'near' : 'around'} ${p.t.name}`; return d;
}
// The board for today: three jobs, the same however often you look, and new ones after every flight
export function board(war, s) {
  muster(s, war); const seed = s.day * 1009 + (s.sorties || 0) * 131 + s.flights * 17 + 7, r = rng(seed), kinds = KINDS[war.side].filter(k => k !== 'balloon' || !AFAR.includes(war.id)).filter(k => k !== 'strafe' || partOf(war, Math.min(s.day, war.missions.length - 1)) > 0 || s.rank > 0), rest = kinds.slice(1).sort(() => r() - .5);
  const l = ['patrol', ...rest.slice(0, 2)].map((k, i) => ({ ...cast(war, s, patrol(war, s, k, seed + i * 7919), seed + i * 7919 + 1), line: WORDS[k][1] })), q = due(s, war); if (q) l[2] = duel(war, s, q, patrol(war, s, 'patrol', seed + 5)); return l;
}
// What is flown today: the patrol you took from the board, or the next historical mission
export const today = (war, s) => s.sortie || war.missions[s.day];
