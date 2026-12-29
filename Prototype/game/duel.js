// What a dogfight tells you: where to aim, whether you are hitting, how he is, and who is behind you. Rules only, no graphics; game.js draws it. All of it is for play, not history, and none of it is there on Brutal
import { dist } from './sim.js';

// The point to put your sight on, so that the bullets and he get there together: ahead of him, and a little above for the fall of the bullets. Only when he is before you and near enough to hit
export function ring(me, foe, far = 450) {
  if (!me.ring || !foe || foe.out || !foe.v || !me.t.rounds || me.crew?.on || me.dead || me.broken) return null;
  const R = dist(me.pos, foe.pos); if (R > far || R < 25 || me.local(foe.pos)[0] < R * .5) return null;
  const t = R / 745 * (1 + .3 * R / 745); return { R, pos: foe.pos.map((k, i) => k + (foe.v[i] - me.v[i]) * t - (i === 2 ? 4.9 * t * t : 0)) };
}
// How he is, in a word or two, or nothing while he is whole
export function state(a) {
  if (a.fire) return 'on fire'; if (a.hp.engine < .3) return 'engine failing'; if (a.brain?.quit && a.job === 'fight') return 'running for home';
  if (a.hp.pilot < .7) return 'pilot hit'; if (a.hp.engine < .72) return 'smoking'; if (a.hp.spar < .6) return 'wings torn'; if (a.hp.fuel < .6) return 'losing petrol'; return '';
}
// Watches your own hits and whoever is behind you
export class Duel {
  constructor() { this.clear(); }
  clear() { this.hit = null; this.flash = 0; this.count = 0; this.tail = null; this.held = 0; this.quiet = 0; }
  // Your round has struck him: true when it should be heard, which is not for every round of a burst
  struck(a) { const again = this.flash > .12 && this.hit === a; this.hit = a; this.flash = .22; this.count++; return !again; }
  // Returns true at the moment to call out. He must have sat there for half a second, and you are not told again for a quarter of a minute
  step(b, me, dt) {
    this.flash = Math.max(0, this.flash - dt); this.quiet -= dt; const f = me.forgive && !me.dead && !me.crashed ? b.trouble?.get(me) : null, near = f && !f.out && !f.fire && f.job === 'fight' && dist(f.pos, me.pos) < 280 ? f : null;
    if (near !== this.tail) { this.tail = near; this.held = 0; } if (!near) return false; this.held += dt; if (this.held < .5 || this.quiet > 0) return false; this.quiet = 15; return true;
  }
}
