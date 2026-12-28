// Leaving an aircraft by parachute: who has one, how the fall goes, and what becomes of the man. No graphics: Node can test all of it. Drawn by canopy.js.
// What is sourced and what is estimated is in docs/parachutes.md. The parachute is the Heinecke: a pack pulled open by a line made fast to the aircraft, a silk canopy 6.4 m across, and no way to steer it.
import { G, air, density, toWorld } from './sim.js';
import { drowned, front, ground } from './country.js';

// The first jump from an aircraft known to have saved a German airman in combat. The packs were handed out earlier that year; the month is not certain
export const SINCE = '1918-04-01';
export const FAILED = 1 / 3; // "a full third of the first 70 airmen to bail out died" (HistoryNet)
export const HOLD = { doomed: 0.6, sound: 1.4 }; // seconds on the key: longer from an aircraft that still flies, so that nobody leaves her by mistake
const MASS = 95, // man, clothes and pack, kg. EST
  BODY = 0.7, // drag area of a man in thick clothes, m2. EST
  SILK = 0.75 * Math.PI * 3.2 ** 2, // drag area of the open canopy, m2: 21 feet across (Abbott), and the usual .75 for a round one. EST. It comes down at about 8 m/s
  LINE = 0.9, // seconds until the line has pulled the pack open. EST
  FILL = 1.7, // seconds for the canopy to fill. EST
  EVERY = 0.05; // seconds between the points of the path that are kept

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// '21 April 1918', with or without a time of day behind it, as 1918-04-21
export function iso(date = '') {
  const m = /(\d{1,2}) ([A-Z][a-z]+) (\d{4})/.exec(date),
    i = m ? MONTHS.indexOf(m[2]) : -1;
  return i < 0 ? '' : `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
// Did airmen of this side have parachutes on this day? In a fight without a date the aircraft tells the year: only the D.VII is of 1918 alone
export const had = (side, date, type = '') => side === 'C' && (iso(date) ? iso(date) >= SINCE : type === 'd7');
// Everyone: the player always has one, and it always opens. As it was: only if airmen of his side had them, and one in three fails
export const CHUTES = { all: { name: 'You always have one', real: false }, real: { name: 'Only if pilots really had them', real: true } };

// One man's way down, worked out whole at the moment he jumps, so that a replay can ask for any part of it.
// pos and v as in sim.js: metres north, east and down; v through the air, which itself moves with the wind
export class Jump {
  constructor({ pos, v, works = true, wind = air.wind, floor = ground, wait = 0 }) {
    this.works = works;
    this.wait = wait; // the second man of a crew goes a moment later
    this.path = [];
    const p = [...pos],
      u = [...v];
    let t = 0,
      next = 0;
    for (;;) {
      if (t >= next - 1e-9) {
        this.path.push([...p, ...u]);
        next += EVERY;
      }
      const low = -p[2] < 400 && -p[2] <= floor(p[0], p[1]) + 0.05;
      if (low || t > 1500) break;
      const dt = 0.01,
        k = (0.5 * density(-p[2]) * (BODY + SILK * this.open(t) ** 2)) / MASS,
        V = Math.hypot(...u),
        slow = 1 / (1 + k * V * dt); // worked out from the far end of the step: steady however hard the canopy pulls
      u[2] += G * dt;
      for (let i = 0; i < 3; i++) {
        u[i] *= slow;
        p[i] += (u[i] + (wind[i] || 0)) * dt;
      }
      t += dt;
    }
    this.land = t; // seconds from the jump to the ground
    this.sink = u[2]; // how fast he meets it
    this.hit = Math.hypot(...u); // and with what speed in all: low down he still has that of his aircraft
    this.at = [p[0], p[1]];
    this.fell = -pos[2] + p[2]; // metres, all told
  }
  // How far the canopy has filled, 0 to 1
  open(t) {
    const k = Math.min(1, Math.max(0, (t - LINE) / FILL));
    return this.works ? k * k * (3 - 2 * k) : 0.06 * k;
  }
  // Where he is t seconds after jumping
  when(t) {
    t = Math.max(0, t - this.wait);
    const down = t >= this.land,
      x = Math.min(t, this.land) / EVERY,
      i = Math.min(Math.floor(x), this.path.length - 1),
      a = this.path[i],
      b = this.path[Math.min(i + 1, this.path.length - 1)],
      f = down ? 1 : x - i,
      q = a.map((k, n) => k + (b[n] - k) * f);
    return {
      t,
      pos: q.slice(0, 3),
      v: q.slice(3),
      open: this.open(t),
      out: Math.min(1, Math.max(0, t / LINE)),
      down,
      since: Math.max(0, t - this.land),
    };
  }
}

// What becomes of someone who came down by parachute.
// real: the rules of the strictest level, where a hard landing can kill. luck: 0 to 1, drawn once at the jump
export function landing(j, side, { real = false, luck = 0.5 } = {}) {
  const [n, e] = j.at,
    gap = (e - front(n)) * (side === 'A' ? 1 : -1), // metres beyond the front line, on the enemy's side
    wet = drowned(n, e),
    hurt = j.hit > 11,
    dead = real && j.hit > 19;
  if (dead)
    return {
      alive: false,
      fate: 'killed',
      cause: j.works ? 'Jumped too low. The parachute had no time to open' : 'Jumped, but the parachute did not open',
    };
  const where = wet
    ? 'in the water'
    : `${Math.abs(gap) < 950 ? `${Math.max(50, Math.round(Math.abs(gap) / 50) * 50)} m` : `${(Math.abs(gap) / 1000).toFixed(1)} km`} ${gap > 0 ? 'on their side of' : 'behind'} the lines`;
  // The chance of getting back unseen, by night: nearly certain from between the trenches, small from far behind them. Invented
  const back = gap <= 0 || luck < (gap < 150 ? 0.95 : gap < 800 ? 0.7 : gap < 3000 ? 0.4 : 0.2);
  const cause = `Jumped by parachute and came down ${where}`;
  if (!back) return { alive: true, fate: 'prisoner', cause: `${cause}. They were waiting for you` };
  if (hurt)
    return {
      alive: true,
      fate: 'wounded',
      cause: `${cause}, hard${gap > 0 ? '. You crawled back after dark' : '. The stretcher-bearers found you'}`,
    };
  return {
    alive: true,
    fate: 'landed',
    cause:
      gap > 0 ? `${cause}. You hid until dark and walked back` : `${cause}${wet ? '. A boat picked you up' : ', on your own two feet'}`,
  };
}

// The aircraft is lost, and the ground is not what will tell him so
export const doomed = a => !a.man && !a.dead && !a.crashed && !a.rolling && ((!!a.broken && !a.forgive) || a.fire > 0.8);
// Badly hurt, but it can still be brought down: a wing gone where flying is forgiving
export const choice = a => !a.man && !a.dead && !a.crashed && !a.rolling && !!a.broken && !!a.forgive;
export const able = a => !a.man && !a.dead && !a.crashed && !a.rolling && !a.boot;

// Everyone in this aircraft leaves it. Returns what a.man then holds.
// The aircraft flies on by itself (sim.js), and counts as lost from this moment
export function bail(b, a, { real = false, works = true, luck = 0.5 } = {}) {
  const from = (x, y, z) => toWorld(a.q, [x, y, z]),
    seats = a.t.gunner
      ? [
          [-0.4, 0],
          [a.t.gunner.x ?? -1.4, 1.4],
        ]
      : [[-0.4, 0]],
    side = a.phi > 0 ? 1 : -1, // over the lower side of the cockpit
    push = from(-1.5, 2.6 * side, -1.2),
    over = from(-1.5, -2.6 * side, -1.2); // the second man goes over the other side
  const jumps = seats.map(([x, wait], i) => {
    const o = from(x, 0.75 * side * (i ? -1 : 1), -0.6);
    return new Jump({
      pos: a.pos.map((k, n) => k + o[n] + wait * (a.v[n] + (air.wind[n] || 0))),
      v: a.v.map((k, n) => k + (i ? over : push)[n]),
      works,
      wait,
    });
  });
  a.trigger = false;
  a.cause ||= 'Abandoned in the air';
  a.man = { jump: jumps[0], from: b.t, ahead: 0, ...landing(jumps[0], a.side, { real, luck }) };
  b.events.push({ kind: 'jump', a, jumps });
  return a.man;
}
// Seconds since he jumped, on his own clock (it can be put forward: see skip in canopy.js), and whether his part is over
export const since = (b, man) => b.t - man.from + man.ahead;
export const settled = (b, man) => since(b, man) > man.jump.land + 4;

// Computer pilots who had parachutes: Germans from April 1918. Called once a step; draws no numbers from the fight's own chance, so that every other fight stays as it was
const chance = (a, k) => {
  const x = Math.sin(a.pos[0] * 12.9898 + a.pos[1] * 78.233 + k * 37.719) * 43758.5453;
  return x - Math.floor(x);
};
export function others(b) {
  for (const a of b.planes) {
    if (a === b.player || a.side !== 'C' || !able(a)) continue;
    if (!doomed(a)) {
      a.wants = undefined;
      continue;
    }
    // One in four stays with her or cannot get out; the rest take one to three seconds to make up their minds. Both invented
    a.wants ??= chance(a, 1) < 0.25 ? Infinity : b.t + 1 + 2 * chance(a, 2);
    if (b.t < a.wants || a.alt - ground(a.pos[0], a.pos[1]) < 80) continue;
    bail(b, a, { real: true, works: chance(a, 3) >= FAILED, luck: chance(a, 4) });
  }
}
