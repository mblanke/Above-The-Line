// Puts the missions of the two campaigns that belong to the Somme on their real places, when that front is loaded. Over Arras nothing changes
import { SOMME, LINE } from '../region.js';
import { place, front } from '../country.js';
import { MOVES } from './when.js';

const DEEP = 6500; // metres east of the lines, on the same latitude
export function settle(campaign, missions) {
  if (!SOMME) return;
  for (const m of missions) {
    const [line, ...at] = MOVES[campaign][m.id] || [];
    if (line !== LINE) continue;
    const was = m.points.map(p => [...p]),
      to = at.map(([a, b]) => {
        const [n, e] = place(a, b);
        return [n, Math.min(DEEP, e - front(n))];
      });
    // the enemy keeps his distance from the first point, but where the line slants a step north is a long way
    const move = ([n, e]) => [to[0][0] + (n - was[0][0]) * 0.5, to[0][1] + (e - was[0][1])];
    m.foeAt = move(m.foeAt);
    if (m.balloons) m.balloons = m.balloons.map(([n, e, h]) => [...move([n, e]), h]);
    m.points = to;
    // no more than five or six kilometres to fly before you are there
    if (campaign === 'sq24' && to[0][1] > 4000) m.from = to[0][1] - 5500;
    delete m.moved;
  }
}
