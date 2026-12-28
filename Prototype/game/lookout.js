// Somebody who watches the ground for you. In a turning fight a beginner looks at the other man and never at his height: a clumsy stand-in on the keys (test/clumsy.mjs) flew an undamaged aeroplane into the ground in 4 flights of 10.
// So, wherever the aircraft forgives (every level but Brutal) and the handling is Assisted: a warning in good time, and in the last moment hands that level the wings and pull. The aircraft itself flies exactly as before.
import { ground } from './battle.js';
import { clamp } from './sim.js';

// The height needed to come out of this: she goes on falling, faster and faster, while she rolls the right way up, and then the pull bends her path in an arc of about 2 g more than her own weight
export function needs(a) {
  const lean = Math.abs(a.phi), t = Math.max(0, lean - .4) / 1.3 + .45, fall = 9.8 * t * clamp(lean / 1.5), sink = Math.max(0, a.v[2] + fall), v = Math.max(a.speed + fall * .5, 1), dive = Math.asin(clamp(sink / v, 0, 1));
  return Math.max(0, a.v[2] * t + fall * t / 2) + v * v / 15 * (1 - Math.cos(dive));
}
// The height over the ground, here or a little further on where that is higher
export const room = a => Math.min(...[0, 2, 4].map(t => { const n = a.pos[0] + a.v[0] * t, e = a.pos[1] + a.v[1] * t; return a.alt - ground(n, e); }));
const watched = a => a.forgive && a.assist && !a.lesson && !a.rolling && !a.crashed && !a.dead && !a.broken && !a.spin && !a.tow;
// Somebody who means to land comes down slowly, wings level, with the throttle back. With no engine there is nothing else to do
const landing = a => (a.throttle < .7 || a.dry || a.hp.engine < .3) && a.v[2] < 9 && Math.abs(a.phi) < .5;

export class Lookout {
  constructor() { this.clear(); }
  clear() { this.busy = 0; this.next = 0; this.up = 1e4; this.warn = false; this.low = false; }
  // roll and pitch as the hands ask for them now; gives them back, or better ones when it is nearly too late
  hands(a, x, y, dt) {
    this.busy = Math.max(0, this.busy - dt); if (!watched(a)) { this.warn = this.low = false; this.busy = 0; return [x, y]; }
    if ((this.next -= dt) < 0) { this.next = .1; this.up = room(a); } else this.up -= a.v[2] * dt;
    const need = needs(a), sinking = a.v[2] > 2.5 || Math.abs(a.phi) > 1.4 || (this.up < 25 && a.v[2] > 0), calm = landing(a); this.warn = !calm && sinking && this.up < need * 1.6 + 45 + a.v[2] * 3; this.low = !calm && this.up < 220;
    if (calm && this.up < 16 && a.v[2] > 0) return this.flare(a, x, y);
    if (!calm && sinking && this.up < need * 1.15 + (Math.abs(a.phi) > 1.6 ? 90 : 25)) this.busy = .4;
    if (!this.busy) return [x, y];
    const up = Math.abs(a.phi) < 1.25; return [clamp(-a.phi * 1.8), up ? Math.max(y, clamp(.35 + a.v[2] * .06)) : 0];
  }
  // Coming in to land, somebody late on the stick flies straight on into the grass. She is eased back a little, so that she sinks more slowly the lower she is; whatever he pulls himself comes first
  flare(a, x, y) {
    const most = .7 + Math.max(0, this.up - 1.6) * .2, slow = a.alpha > .2 ? 0 : 1; return [x || clamp(-a.phi * 1.5, -.5, .5), Math.max(y, clamp((a.v[2] - most) * .35, 0, .75) * slow * clamp((17 - this.up) / 9, 0, 1) || y)];
  }
}
