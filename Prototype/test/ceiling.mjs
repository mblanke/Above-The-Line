// Prints how fast each type climbs at five heights, and the height where it still climbs .5 m/s: the `ceil` figures in game/fight.js. node test/ceiling.mjs (about 15 seconds)
import { Aircraft, TYPES, clamp } from '../game/sim.js'; import '../game/pioneers.js'; import '../game/later-types.js'; import '../game/lafayette-types.js'; import '../game/early-types.js';
export function climb(type, h) {
  let best = -99; for (const V of [26, 29, 32, 35, 38, 42]) {
    const a = new Aircraft(type, [0, 0, -h], 0, V * 3.6); let up = 0;
    for (let t = 0; t < 40; t += 1 / 120) { const th = clamp(.05 + (a.speed - V) * .03, -.3, .35); a.stick.pitch = clamp((th - a.th) * 2, -.6, .6); a.stick.roll = -a.phi * 1.5; a.pos[2] = -h; a.m = a.t.m; a.step(1 / 120); if (t > 25) up -= a.v[2] / 120; } best = Math.max(best, up / 15);
  } return best;
}
if (process.argv[1]?.endsWith('ceiling.mjs')) for (const type of process.argv[2]?.split(',') || Object.keys(TYPES)) { let lo = 0, hi = 8000; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; climb(type, m) > .5 ? lo = m : hi = m; } console.log(type.padEnd(12), [500, 2000, 3000, 4000, 5000].map(h => climb(type, h).toFixed(1)).join('  '), ' ceiling', Math.round(lo / 100) * 100); }
