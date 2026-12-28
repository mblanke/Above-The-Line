// Small repairs in the air: one key (the one that clears a jam) puts right the worst thing a pilot could reach from his seat. Holes, spars and broken wings stay as they are until you land.
// What is known of the real thing, and what is made up for play, is in docs/handling.md, "Small repairs"
import { clamp } from './sim.js';

// What can be put right, worst first. secs: how long it takes. when: is it wrong? mend: what a repair gives back. All the numbers are choices for play
export const REPAIRS = [
  {
    id: 'fire',
    secs: 2.5,
    when: a => a.fire > 0,
    mend: a => {
      a.fire = 0;
      if (a.cause === 'Fuel tank set alight' || a.cause === 'Set alight by flaming onions') a.cause = '';
    },
    ask: 'You are on fire! Press J: petrol off, and sideslip the flames away.',
    busy: 'Petrol off, sideslipping',
    done: 'The fire is out',
  },
  {
    id: 'dry',
    secs: 3,
    when: a => a.dry && !a.reserve,
    mend: a => {
      a.dry = false;
      a.reserve = true;
      a.petrol = 0.2;
      a.hp.fuel = Math.max(a.hp.fuel, 0.7);
    },
    ask: 'The tank is empty. Press J for the reserve.',
    busy: 'Turning on the reserve tank',
    done: 'The reserve is feeding. Go home.',
  },
  {
    id: 'leak',
    secs: 4,
    when: a => a.hp.fuel < 0.7 && !a.dry,
    mend: a => {
      a.hp.fuel = 0.8;
    },
    ask: 'Petrol is pouring from the tank. Press J to stop it.',
    busy: 'Plugging the tank',
    done: 'The leak has stopped',
  },
  {
    id: 'engine',
    secs: 5,
    when: a => a.hp.engine < 0.45,
    mend: a => {
      a.hp.engine = Math.min(0.75, a.hp.engine + 0.35);
    },
    ask: 'The engine is badly hit. Press J to nurse it.',
    busy: 'Pumping up the pressure, nursing the engine',
    done: 'She is pulling better',
  },
];
// How many repairs there are in a flight: three where flying is forgiving, one on Brutal
export const fixes = a => (a.forgive ? 3 : 1) - (a.fixed || 0);
// The worst thing that can be put right now, or nothing. Used for the message, and by anything that wants to know whether a fire can still be put out
export const wrong = a => (a.out || a.rolling || fixes(a) <= 0 ? null : REPAIRS.find(r => r.when(a)) || null);
export function begin(a) {
  const r = a.mending ? null : wrong(a);
  // the other man, if he is there, does half of it
  if (r) a.mending = { r, left: r.secs * (a.crew ? 0.5 : 1), hit: a.hurt };
  return r;
}
// One step. Returns 'done' or 'broken off', with the repair, when something happens. Being hit breaks it off, and costs no repair; you can start again
export function mend(a, dt) {
  const m = a.mending;
  if (!m) return null;
  if (a.out || a.hurt !== m.hit || !m.r.when(a)) {
    a.mending = null;
    return a.out ? null : { what: 'broken off', r: m.r };
  }
  m.left -= dt;
  // the slip that keeps the flames off also keeps them from eating the engine and the wings while you work
  if (m.r.id === 'fire') a.fire = clamp(a.fire - dt, 0.01, 60);
  if (m.left > 0) return null;
  a.mending = null;
  a.fixed = (a.fixed || 0) + 1;
  m.r.mend(a);
  return { what: 'done', r: m.r };
}
