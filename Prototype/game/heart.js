// Where a flight will spend its time. The land is laid out finely (every house, garden and field) in a square of 15 km, and that square is centred here.
import { front } from './country.js';
const REACH = 5000, // the start itself must stay well inside the square
  PULL = 3000; // with nowhere in particular to go, a flight drifts towards the lines

export function heart(run) {
  const [n, e] = run.me.pos,
    goals = [
      ...(run.def?.points || []).map(p => [p[0], front(p[0]) + p[1]]),
      ...(run.line || []),
      ...(run.b?.targets || []).map(t => t.at),
      ...[run.him, run.her, ...(run.prey || [])].flatMap(p => (p ? [p.pos, ...(p.route || p.brain?.route || [])] : [])),
    ].filter(p => Number.isFinite(p?.[0]) && Number.isFinite(p[1])),
    near = (d, most) => Math.max(-most, Math.min(most, d));
  if (!goals.length) return [n, e + near((front(n) - e) * 0.7, PULL)];
  const mid = (i, s) => {
    const all = [s, ...goals.map(p => p[i])];
    return s + near((Math.min(...all) + Math.max(...all)) / 2 - s, REACH);
  };
  return [mid(0, n), mid(1, e)];
}
