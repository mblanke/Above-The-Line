// A stand-in crew for the two-seaters. The pilot flies the course of the mission; the gunner is the battle's own, or, with gun: true, somebody who swings the gun by hand at whoever is near.
import { Relief } from '../game/gunseat.js'; import { Pilot, clamp, dist } from '../game/sim.js'; import { ground } from '../game/battle.js'; import { miss } from '../game/stores.js';
export class CrewPilot {
  constructor(m, rand, { gun = false, fight = m.story.work === 'fight' } = {}) { Object.assign(this, { m, rand, gun, fight }); this.r = new Relief(m.me); this.r.begin(); this.r.calm = !!m.me.crew.calm; this.p = new Pilot(m.me, .6, rand); this.wait = 0; m.me.crew.take(gun); }
  step(dt) {
    const { m } = this, a = m.me, c = a.crew, fl = ground(a.pos[0], a.pos[1]); if (a.dead || a.crashed) return; a.trigger = false; if (a.jam && this.rand() < dt * .5) a.jam = 0;
    if (this.gun) { const f = m.b.foes(a).filter(f => dist(f.pos, a.pos) < 450).sort((x, y) => c.lead(x).off + dist(x.pos, a.pos) / 200 - c.lead(y).off - dist(y.pos, a.pos) / 200)[0]; c.trigger = false; if (f) { const q = c.lead(f), dx = Math.atan2(Math.sin(q.az - c.az), Math.cos(q.az - c.az)), x = clamp(dx * 5), y = clamp((q.el - c.el) * 5); c.swing(x, y, dt); c.steady(f, x, y, dt); c.trigger = q.off < .035 && q.R < 300; } }
    const f = this.fight && !this.gun && m.foesLeft.filter(p => !p.brain?.quit).sort((x, y) => dist(x.pos, a.pos) - dist(y.pos, a.pos))[0]; if (f) this.p.think(f, dt, fl); else this.r.step(m.b, dt, 0, 0, m.course, fl);
    if ((this.wait -= dt) < 0 && m.ready && !m.left) { if (m.work()) this.wait = m.rack ? .3 : 3.4; else this.wait = .1; }
  }
}
