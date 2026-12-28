// What a stand-in pilot scores in each challenge, to set the medals by. node test/challenges.mjs [waves|balloons|race|gunnery] [tries] [skill] [seconds]
import { CHALLENGES, GATE, challenge, medalOf, told, where } from '../game/challenges.js';
import { Pilot, clamp, dist, rng } from '../game/sim.js';
import { ground } from '../game/battle.js';
const DT = 1 / 120,
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Points the nose at p, hard. skill: how steep a bank he dares
const steer = (a, p, skill, floor) => {
  const d = p.map((k, i) => k - a.pos[i]),
    turn = wrap(Math.atan2(d[1], d[0]) - a.psi),
    nose = Math.atan2(-d[2], Math.hypot(d[0], d[1])),
    bank = clamp(turn * (2.4 + skill * 2), -0.6 - skill * 0.7, 0.6 + skill * 0.7);
  a.throttle = 1;
  a.stick.roll = clamp((bank - a.phi) * 2.2);
  const up = a.alt - floor < 14 ? 0.2 : nose;
  a.stick.pitch = clamp(
    (up - a.th) * 5 * Math.cos(a.phi) + Math.min(1, Math.abs(turn) * 2.5) * Math.max(0, Math.abs(a.phi) - 0.2) * 1.1,
    -0.6,
    1,
  );
  a.stick.yaw = 0;
  return Math.hypot(turn, nose - a.th);
};
export function fly(id, skill, seed, secs = 900, watch) {
  const r = rng(seed),
    run = challenge(id, { rand: r }),
    m = run.me,
    p = new Pilot(m, skill, r);
  let foe = null,
    away = 0;
  const wobble = () => (r() - 0.5) * (1 - skill) * 14;
  let off = [0, 0, 0];
  for (let i = 0; i < secs * 120 && !run.done; i++) {
    const g = ground(m.pos[0], m.pos[1]);
    if (i % 60 === 0) off = [wobble(), wobble(), wobble()];
    if (!m.out) {
      if (id === 'waves') {
        if (i % 60 === 0 || foe?.out || foe?.left) foe = run.foesLeft.sort((a, b) => dist(a.pos, m.pos) - dist(b.pos, m.pos))[0];
        foe
          ? p.think(foe, DT, g)
          : p.go([m.pos[0] + 900 * Math.cos(m.psi), m.pos[1] + 900 * Math.sin(m.psi), -Math.max(g + 700, m.alt)], DT, g);
      } else if (run.target) {
        const t = run.target,
          R = dist(t, m.pos);
        m.trigger = false;
        if (id === 'race') {
          const q = run.gates[run.i];
          steer(m, [q.n + off[0] + Math.cos(q.psi) * 40, q.e + off[1] + Math.sin(q.psi) * 40, -(q.base + 24)], skill, g);
        } else if (away > 0) {
          away -= DT;
          p.go([m.pos[0] + 900 * Math.cos(m.psi), m.pos[1] + 900 * Math.sin(m.psi), -m.alt - 40], DT, g);
        } else {
          const e = steer(
            m,
            t.map((k, j) => k + off[j] - (j === 2 ? 0.003 * R : 0)),
            skill,
            g + 60,
          );
          if (R < 330 && e < 0.09) m.trigger = true;
          if (id === 'balloons' && (R < 45 || (R < 320 && m.local(t)[0] < R * 0.4))) away = 4; // past it: fly on, then come round
        }
      }
    }
    run.step(DT);
    run.b.take();
    watch?.(run);
  }
  return run;
}
if (process.argv[1]?.endsWith('challenges.mjs')) {
  const [only, tries = 6, level, secs = 420] = process.argv.slice(2);
  for (const id of only && only !== 'all' ? [only] : Object.keys(CHALLENGES))
    for (const skill of level ? [+level] : [0.35, 0.65, 0.95]) {
      const l = [];
      for (let s = 0; s < +tries; s++) {
        const r = fly(id, skill, 100 + s, +secs);
        l.push(
          `${r.score == null ? `out (${r.me.cause || 'not done'} ${Math.round(r.b.t)} s)` : told(id, r.score).replace(' points', '')}${'GSB-'[medalOf(id, r.score)]}${id === 'race' ? ` m${r.missed}` : id === 'waves' ? ` w${r.k} ${Math.round(r.b.t)}s` : ''}`,
        );
      }
      console.log(id, skill, l.join(', '));
    }
}
