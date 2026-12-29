// A stand-in pilot for the night raids. It knows where the raider is once it can see it, and flies there without cleverness.
import { Pilot, toWorld, clamp } from '../game/sim.js'; import { ground } from '../game/battle.js';
export class NightPilot {
  // where: which part of an airship to shoot at, as a share of her half length from the middle; null sprays the whole ship
  constructor(raid, rand, { where = -.55, skill = .8 } = {}) { this.r = raid; this.p = new Pilot(raid.me, skill, rand); this.where = where; this.t = 0; }
  step(dt) {
    const r = this.r, a = r.me, fl = ground(a.pos[0], a.pos[1]), s = r.her; this.t += dt; if (a.dead || a.crashed) return;
    if (a.broken) return this.hold(a.psi, a.alt - 40, .1, dt);                 // a wing is gone: throttle back, keep her level and let her sink, as the screen says. With the engine on she stays up for a quarter of an hour
    if (a.jam && Math.random() < dt * .5) a.jam = 0;
    if (!s) { const T = r.target; if (!T) { const f = r.foesLeft[0]; return this.p.go(f ? [f.pos[0], f.pos[1], f.pos[2] + 100] : [a.pos[0], a.pos[1] + 2000, a.pos[2]], dt, fl); } const foe = r.b.planes.find(p => p.pos === T); this.p.think(foe, dt, fl); if (Math.hypot(...foe.pos.map((k, i) => k - a.pos[i])) > 50 * foe.t.big) a.trigger = false; return; }        // goes in close, as the briefing tells the player to
    if (s.burning) return this.hold(s.psi + 1.57, a.alt, .9, dt);
    // fly along under her, with the slanting line of the gun meeting the chosen part of the hull. The aeroplane is a little the faster: when it has run too far forward it swings from side to side until it has dropped back
    const E = a.t.gun.elev, D = 120, x = (this.where === null ? .8 * Math.sin(this.t * .1) : this.where) * s.L / 2, l = s.local(a.pos), ahead = l[0] - (x - D * Math.cos(E)), side = l[1], h = s.alt - s.R * .7 - D * Math.sin(E), far = Math.hypot(ahead, side);
    if (far > 450) return this.hold(Math.atan2(s.pos[1] + s.v[1] * far / 60 - a.pos[1], s.pos[0] + s.v[0] * far / 60 - a.pos[0]), h, 1, dt);
    if (ahead > 30) this.back = Math.sign(-side) || 1; if (ahead < -45) this.back = 0; const w = this.back ? (side * this.back > 90 ? this.back = -this.back : this.back) * .75 : clamp(-side * .008 - (a.v[1] * Math.cos(s.psi) - a.v[0] * Math.sin(s.psi)) * .03, -.5, .5); this.hold(s.psi + w, h, clamp(.72 - ahead * .008 + (s.speed + 1.5 - a.speed) * .1, .15, 1), dt);
    // is the line of fire on her now?
    const m = a.pos, d = toWorld(a.q, [Math.cos(E), 0, -Math.sin(E)]); let on = false; for (let R = 40; R < 330 && !on; R += 10) on = s.gap(m.map((k, i) => k + d[i] * R)) < 0; a.trigger = on;
  }
  hold(psi, h, throttle, dt) {
    const a = this.r.me, turn = Math.atan2(Math.sin(psi - a.psi), Math.cos(psi - a.psi)), bank = clamp(turn * 1.4, -.65, .65), fast = a.speed * 3.6 / a.t.vne, th = clamp((h - a.alt) * .006, -.3 * clamp((.86 - fast) * 6, -.2, 1), clamp((a.speed - 25) * .035, -.1, .2)), k = Math.min(1, dt * 5), s = a.stick; a.trigger = false; a.throttle = h - a.alt > 15 ? 1 : a.speed * 3.6 > a.t.vne * .75 ? .2 : throttle;
    s.roll += (clamp((bank - a.phi) * 1.6) - s.roll) * k; s.pitch += (clamp((th - a.th) * 2.4 + Math.abs(a.phi) * .15, -.5, .6) - s.pitch) * k; s.yaw = 0;
  }
}
