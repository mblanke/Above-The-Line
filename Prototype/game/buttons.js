// Which button of a flight stick does what: the list of jobs, how each device comes set out, and what the buttons are called.
// No page needed. stick.js reads the devices, stickpage.js shows this list and lets the player change it.
// The names on the X56 stick are those in Logitech's own profile for it, read on a real one on 2026-12-28. Its throttle's buttons go by number.

export const X56 = { stick: '0738:2221', throttle: '0738:a221' };
// press: done once each time the button goes down. The others work for as long as it is held
export const JOBS = [
  { id: 'fire', does: 'Fire' },
  { id: 'look', does: 'Hold to watch the enemy' },
  { id: 'view', does: 'Cockpit, chase or fly-by', press: true },
  { id: 'jam', does: 'Clear a gun jam, or repair', press: true },
  { id: 'attack', does: 'Flight: attack the one I see', press: true },
  { id: 'free', does: 'Flight: attack at will', press: true },
  { id: 'close', does: 'Flight: close up on me', press: true },
  { id: 'cover', does: 'Flight: cover me', press: true },
  { id: 'home', does: 'Flight: go home', press: true },
  { id: 'drop', does: 'Drop a bomb, or take a picture', press: true },
  { id: 'gunner', does: 'Take the rear gun, or fly again', press: true },
  { id: 'sight', does: 'Look straight down, to aim', press: true },
  { id: 'ahead', does: 'Look ahead again' },
  { id: 'photo', does: 'Photograph for the logbook', press: true },
  { id: 'pause', does: 'Pause', press: true },
  { id: 'leave', does: 'Straight home, when all is done', press: true },
  // Two buttons together, held: nobody leaves an aircraft by brushing against one
  { id: 'chute', does: 'Parachute, first button' },
  { id: 'guard', does: 'Parachute, second button' },
];
export const ORDERS = ['attack', 'free', 'close', 'cover', 'home'];
const S = X56.stick, ON_STICK = { fire: 0, look: 1, view: 2, ahead: 3, jam: 4, attack: 6, free: 7, close: 8, cover: 9, sight: 10, home: 11, gunner: 12, drop: 13, chute: 5, guard: 3 };
export const forX56 = () => Object.fromEntries(Object.entries(ON_STICK).map(([k, i]) => [k, [S, i]]));
export const forGamepad = n => ({ attack: [n, 5], drop: [n, 6], chute: [n, 8], pause: [n, 9], guard: [n, 10] });

const NAMES = ['trigger', 'A', 'B', 'thumb stick, pressed', 'D', 'little finger lever', ...['H1', 'H2'].flatMap(h => ['up', 'right', 'down', 'left'].map(w => `${h} ${w}`)), 'mode 1', 'mode 2', 'mode 3'];
export const called = b => !b ? '' : b[0] === S ? NAMES[b[1]] || `button ${b[1] + 1}` : b[0] === X56.throttle ? `throttle button ${b[1] + 1}` : `button ${b[1] + 1}`;

const same = (a, b) => !!a && !!b && a.length === 2 && b.length === 2 && a[0] === b[0] && a[1] === b[1];
// 'ahead' may share the button that is half of the parachute: looking ahead does no harm
const friends = (a, b) => [a, b].includes('ahead') && [a, b].some(k => k === 'chute' || k === 'guard');
// The player's own choices over the usual ones. A button the player has given a job loses its usual one; null is a job with no button
export function merge(usual, saved, here) {
  const m = { ...usual };
  for (const [k, b] of Object.entries(saved || {})) {
    if (b && !here(b[0])) continue;
    delete m[k + '2'];
    if (!b) { delete m[k]; continue; }
    for (const o of Object.keys(m)) if (o !== k && !saved[o] && same(m[o], b) && !friends(o, k)) delete m[o];
    m[k] = b;
  }
  return m;
}
// Gives button b the job k. taken: the jobs that lose it, so the player can be told
export function assign(saved, map, k, b) {
  const taken = Object.keys(map).filter(o => o !== k && same(map[o], b) && !friends(o, k)), out = { ...saved, [k]: b };
  for (const o of taken) if (JOBS.some(j => j.id === o)) out[o] = null; else delete out[o];
  return { saved: out, taken: taken.map(o => o.replace(/2$/, '')) };
}
// What stays when the axes and the first buttons are learned anew: every other job the player has set, unless its button was just used
export function kept(saved, learned, steps) {
  const out = {}; for (const { id } of JOBS) if (saved && id in saved && !steps.includes(id) && !Object.entries(learned).some(([k, b]) => same(b, saved[id]) && !friends(k, id))) out[id] = saved[id]; return out;
}
// Back to the usual buttons, with the axes left as they were
export const usualButtons = saved => { const out = Object.fromEntries(Object.entries(saved || {}).filter(([k]) => !JOBS.some(j => j.id === k))); return Object.keys(out).length ? out : null; };

// How the stick answers: gain is how much she turns for a small movement, against 1 for a full one. dead: the play in the middle
export const FEEL = { calm: .25, normal: .45, quick: .75 };
export function curve(v, how = 'normal', dead = .05) { const a = Math.min(1, Math.max(0, Math.abs(v) - dead) / (1 - dead)), g = FEEL[how] ?? FEEL.normal; return a && Math.sign(v) * a * (g + (1 - g) * a); }
// A twisting stick turns a little with every push to the side, and a real X56 was seen to rest up to 6 % off its middle: a wider dead zone, wider still while banking. EST
export const twist = (v, roll = 0, how = 'normal') => curve(v, how, .12 + .1 * Math.min(1, Math.abs(roll)));
