// A clumsy pupil in the flying school: the right idea, but late, in taps of a key, and never looking away from the nose. PUPIL knows what each step wants; these hands spoil it.
// node test/clumsy-pupil.mjs [tries] [lesson]     prints how many pass and which steps take longer than 25 seconds
import { School, LESSONS } from '../game/school.js'; import { PUPIL } from './pupil.mjs'; import { KeyStick } from '../game/keys.js'; import { Lookout } from '../game/lookout.js';
import { air, clamp, rng } from '../game/sim.js'; import { ground } from '../game/battle.js';
const DT = 1 / 120, WAIT = .35;
export function clumsy(id, side, seed = 1, most = 420) {
  const run = new School(id, side, 'keys', rng(seed)), m = run.me, K = new KeyStick(), L = new Lookout(), r = rng(seed * 7), seen = [], ux = [0, 0, 0], uy = [0, 0, 0], s = [0, 0], long = [];
  let t = 0, next = 0, jam = 0, step = -1, since = 0, w = {}; air.rough = .5; if (m.rolling) m.pos[2] = -ground(m.pos[0], m.pos[1]) - 1.6; m.gear = { rest: .2, sit: 1.6, tail: 1.6 };
  // u: [until when, unused, which way]. A tap, then hands off, wait and look; with the stick wanted hard over he holds the key
  const tap = (v = 0, u) => {
    if (t < u[0]) return u[2]; if (u[2]) { if (Math.abs(v) > .95 && v * u[2] > 0) { u[0] = t + .15; return u[2]; } u[2] = 0; u[0] = t + .45 + .2 * r(); return 0; }
    if (Math.abs(v) < .12) return 0; u[2] = Math.sign(v); u[0] = t + clamp(Math.abs(v) * .35, .12, .8) * (.8 + .5 * r()); return u[2];
  };
  for (; t < most && !run.done; t += DT) {
    if (run.i !== step) { if (t - since > 25) long.push(`step ${step + 1}: ${Math.round(t - since)} s`); step = run.i; since = t; }
    if ((next -= DT) <= 0) { next = .1; seen.push([t, PUPIL[id](run) || {}]); } while (seen.length > 1 && seen[1][0] <= t - WAIT - .05) seen.shift(); w = seen[0]?.[0] <= t - WAIT ? seen[0][1] : {};
    const kx = tap(w.roll, ux), ky = tap(w.pitch, uy), k = Math.min(1, DT * 14); if (w.throttle !== undefined) m.throttle += clamp(w.throttle - m.throttle, -.7 * DT, .7 * DT);
    const [x0, y0, z] = K.step(kx, ky, m, run.foe, DT, m.assist), [x, y] = L.hands(m, x0, y0, DT); s[0] += (x - s[0]) * k; s[1] += (y - s[1]) * k; m.stick.roll = s[0]; m.stick.pitch = s[1]; m.stick.yaw += ((w.yaw || z) - m.stick.yaw) * Math.min(1, DT * 6);
    m.trigger = !!w.fire; run.eyes = { glance: !!w.back, look: !!w.look }; if (m.jam && (jam += DT) > 2) m.jam = jam = 0; run.step(DT); run.b.take();
  }
  return { run, t, long, passed: !!run.result?.passed };
}
if (process.argv[1]?.endsWith('clumsy-pupil.mjs')) {
  const n = +(process.argv[2] || 4), only = process.argv[3];
  for (const l of LESSONS) { if (only && l.id !== only) continue; const all = []; for (let i = 1; i <= n; i++) for (const side of ['sixty', 'jasta']) all.push(clumsy(l.id, side, i));
    console.log(l.id.padEnd(11), `${all.filter(a => a.passed).length} of ${all.length}`, all.map(a => `${Math.round(a.t)} s${a.passed ? '' : ` STUCK at step ${a.run.i + 1}${a.run.me.cause ? ', ' + a.run.me.cause : ''}`}${a.long.length ? ` (${a.long.join(', ')})` : ''}`).join(' | ')); }
}
