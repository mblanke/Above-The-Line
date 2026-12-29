// Flying with keys. A key is all or nothing and a stick is not, so this stands between them.
import { TWIN, clamp, dist } from './sim.js';

// The bullets' meeting point with an enemy, seen from the seat: how far off the nose it is to the right, upward and in all (radians), and the range
export function aimAt(me, foe) {
  const R = dist(foe.pos, me.pos), t = R / 745 * (1 + .3 * R / 745), g = me.t.gun || TWIN, d = me.local(foe.pos.map((k, i) => k + (foe.v[i] - me.v[i]) * t - (i === 2 ? 4.9 * t * t : 0))), m = Math.hypot(...d) || 1;
  return { R, right: d[1] / m, up: (g.z + g.up * t - d[2]) / m, off: Math.acos(clamp(d[0] / m)) };
}
// From how far, and how far off the nose, the help begins. The level gives the player a longer reach (`reach` on the aircraft, level.js)
const REACH = [380, .24];
// What the keys may help you aim at: the enemy you look at, or a balloon if that is nearer your nose. A balloon hangs still, so it is given the little that aiming needs to know
export function mark(me, foe, balloons = []) {
  let best = foe, off = foe?.v && !foe.crashed ? aimAt(me, foe).off : 9;
  for (const q of balloons) { if (q.out || q.side === me.side || dist(q.pos, me.pos) > 700) continue; const f = q.still ||= { v: [0, 0, 0], phi: 0, nz: 1 }; f.pos = q.pos; const o = aimAt(me, f).off; if (o < off) { off = o; best = f; } }
  return best;
}
export class KeyStick {
  static G = [10.6, 2.3, .4, 28, 3.2, 3.75, 1.9];
  constructor() { this.clear(); }
  clear() { this.x = 0; this.y = 0; this.long = [0, 0]; this.was = null; this.dr = this.du = 0; }
  // kx, ky: the keys now, -1, 0 or 1. Returns roll, pitch and the help's rudder.
  // A tap moves the stick a little, holding brings it to the stop in a third of a second, letting go centres it. With an enemy near the sight it moves less far,
  // and with help on the hands also ease the nose towards the meeting point, a little less when the keys say otherwise (help: how much, 0 to 1). It never fires, and never turns you towards an enemy who is not already before you
  step(kx, ky, me, foe, dt, help = 1) {
    const [a, near] = this.near(me, foe), fine = near ? .15 + .55 * Math.min(1, a.off / .16) : 1;
    // small steps near the sight, but a key held on means it: after most of a second it grows to full again
    const go = (h, k, i) => { this.long[i] = k && h * k >= 0 ? this.long[i] + dt : 0; const top = 1 - near * (1 - Math.min(1, fine + Math.max(0, this.long[i] - .9) * 1.6)), to = k * top, back = !k || h * k < 0 || Math.abs(h) > top + .01, s = dt * (back ? 8 : 3); return h + clamp(to - h, -s, s); };
    this.x = go(this.x, kx, 0); this.y = go(this.y, ky, 1); const [x, y, z] = this.ease(kx, ky, me, foe, a, near, dt, help);
    return [clamp(this.x + x), clamp(this.y + y), z];
  }
  // The same help for a flight stick, a mouse or a thumb. x, y: where the hand holds it. Near the sight small movements of the hand do less, and the stick at its stop still does everything
  steady(x, y, me, foe, dt, help = 1) {
    const [a, near] = this.near(me, foe); this.x = this.y = 0; this.long = [0, 0]; if (!near || !help) { this.was = null; return [x, y, 0]; }
    const soft = v => v * (1 - .45 * near * help * (1 - Math.abs(v))), k = v => Math.abs(v) > .3 ? v : 0, [dx, dy, z] = this.ease(k(x), k(y), me, foe, a, near, dt, help);
    return [clamp(soft(x) + dx), clamp(soft(y) + dy), z];
  }
  // How near the sight he is, 0 to 1
  near(me, foe) { const [NEAR, CONE] = me.reach || REACH, a = foe && !foe.crashed && foe.v ? aimAt(me, foe) : null; return [a, a && a.R < NEAR && a.off < CONE ? Math.min(1, (CONE - a.off) / .12) * Math.min(1, (NEAR - a.R) / 80) : 0]; }
  ease(kx, ky, me, foe, a, near, dt, help) {
    if (!near || !help || me.broken) { this.was = null; return [0, 0, 0]; }
    // how fast the error is closing, so that the nose settles instead of swinging past
    const G = KeyStick.G, was = this.was; this.was = [a.right, a.up, foe]; if (was?.[2] === foe) { const k = Math.min(1, dt * 20); this.dr += ((a.right - was[0]) / dt - this.dr) * k; this.du += ((a.up - was[1]) / dt - this.du) * k; } else this.dr = this.du = 0;
    const ease = (v, k) => v * help * near * (k && v * k < 0 ? .7 : 1), bank = Math.atan2(Math.sin(me.phi - foe.phi), Math.cos(me.phi - foe.phi)), turn = clamp(foe.nz - 1, 0, 2.5) * .12;
    return [ease(clamp(a.right * G[0] + this.dr * G[1] - clamp(bank, -1, 1) * G[2], -.6, .6), kx), ease(clamp(a.up * G[3] + this.du * G[4] + turn, -.35, .75), ky), clamp(a.right * G[5] + this.dr * G[6], -.7, .7) * near * help];
  }
}
// The enemy the game marks for you and the keys help you with. view(p): how far he is from the middle of your view, 0 there, 1 at its edge, 3 behind.
// Once you have an enemy you keep him: another must be clearly the better one for a while, or yours far away and out of sight. In a crowd the mark used to jump every three or four seconds
export class Eye {
  constructor() { this.foe = null; this.other = null; this.t = 0; }
  pick(me, foes, view, dt) {
    const score = p => view(p) + dist(p.pos, me.pos) / 700, best = foes.reduce((a, b) => !a || score(b) < score(a) ? b : a, null), was = this.foe;
    if (!was || !foes.includes(was)) { this.t = 0; return this.foe = best; }
    if (best === was || score(best) > score(was) - .45) this.t = Math.max(0, this.t - dt); else if ((this.t += dt) > (view(best) < .25 ? .6 : 1.6)) { this.t = 0; this.foe = best; }
    return this.foe;
  }
}
