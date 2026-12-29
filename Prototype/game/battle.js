// A fight with any number of aircraft, balloons and guns on the ground. No graphics: Node can run whole missions.
import { mend } from './repair.js';
import { Aircraft, Guns, air, clamp, dist, toWorld } from './sim.js';
import { ACES, Fighter, SUN, toward } from './tactics.js';
import { drowned, ground, front, torn, SIZE } from './country.js';
import { water } from './floats.js';
import { Flak } from './flak.js';
import { crew } from './gunseat.js';
import { others } from './jump.js';

export const west = p => p[1] < front(p[0]); // on the British side of the lines
export const own = (p, side) => west(p) === (side === 'A');
const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class Balloon {
  constructor(n, e, alt, side) {
    this.home = [n, e];
    this.pos = [n, e, -alt];
    this.side = side;
    this.burning = 0;
    this.hits = 0;
    this.winch = 0;
    this.balloon = true;
  }
  get out() {
    return this.burning > 0;
  }
  // ease: the level may let a balloon burn sooner for the player
  hit(p, rand, ease = 1) {
    const x = (p[0] - this.pos[0]) / 11,
      y = (p[1] - this.pos[1]) / 6,
      z = (p[2] - this.pos[2]) / 5;
    if (x * x + y * y + z * z > 1 || this.burning > 8) return false;
    this.hits++;
    this.winch ||= 1;
    if (!this.burning && rand() < (0.02 + this.hits * 0.0016) * ease) this.burning = 0.01;
    return true;
  }
  step(dt) {
    if (this.burning) {
      this.burning += dt;
      if (this.burning > 1.5) this.pos[2] = Math.min(-ground(...this.home), this.pos[2] + (6 + this.burning * 2) * dt);
    } else if (this.winch) this.pos[2] = Math.min(-ground(...this.home) - 30, this.pos[2] + 4.5 * dt);
  }
}

export class Battle {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.guns = new Guns(rand);
    this.planes = [];
    this.brains = [];
    this.balloons = [];
    this.kites = [];
    this.bursts = [];
    this.events = [];
    this.t = 0;
    this.archie = 0;
    this.player = null;
    this.sun = SUN.morning;
    this.gang = 2; // measured, two veterans against a lone Camel: 11 hits a minute. With a gang of 1 it was 3
  }
  // o: type, side, pilot, skill, at [n,e,alt], heading, lead, slot, route, job
  add(o) {
    const a = new Aircraft(o.type, [o.at[0], o.at[1], -o.at[2]], o.heading || 0, o.kmh || 145);
    a.side = o.side;
    a.pilot = o.pilot || '';
    a.job = o.job || 'fight';
    a.livery = o.livery || '';
    if (o.weak) {
      a.hp.spar = o.weak;
      a.weak = true;
    }
    this.planes.push(a);
    if (o.player) {
      this.player = a;
      a.forgive = a.you = true;
      crew(a); // the other man, if she has two seats: gunseat.js
      return a;
    }
    const b = new Fighter(a, o.skill ?? 0.5, this.rand, o.habits || ACES[o.pilot]?.habits);
    Object.assign(b, {
      lead: o.lead,
      slot: o.slot || [0, 0, 0],
      route: (o.route || []).map(p => [...p]),
      look: this.rand() * 1.2,
      foe: null,
      sees: o.sees || 1500,
      timid: o.timid ?? 0.0,
    });
    a.brain = b;
    this.brains.push(b);
    return a;
  }
  foes(a) {
    const w = this.weather;
    return this.planes.filter(p => p.side !== a.side && !p.out && (!w || w.sight(a, p)));
  } // only those he can see: cloud, fog and night hide the rest
  // Where the sun stands for this pilot. None once it has set, or under an unbroken layer of cloud
  glare(a) {
    const W = this.weather?.now;
    if (!W) return this.sun;
    return W.sun[1] <= 0 || (W.cover > 1 && a.alt < W.top) ? null : toward(W.sun);
  }
  // Who has this pilot noticed? Two-seaters at work are big and slow and trail shell bursts: they are not hard to find. A friend close by who has seen something rocks his wings
  watch(b) {
    const a = b.ac,
      sun = this.glare(a);
    for (const f of this.foes(a)) {
      const R = dist(a.pos, f.pos);
      if (R > b.sees) {
        b.seen.delete(f);
        continue;
      }
      if (b.notices(f, sun, this.t - (a.hurt ?? -9) < 3 && a.lastHit === f)) b.seen.set(f, this.t);
    }
    for (const x of this.brains)
      if (x !== b && x.seen && x.ac.side === a.side && !x.ac.out && dist(x.ac.pos, a.pos) < 220)
        for (const [f, t] of x.seen) if (this.t - t < 2 && !b.seen.has(f) && this.rand() < 0.5) b.seen.set(f, this.t);
  }
  aware(b, f) {
    return !b.seen || f.job !== 'fight' || this.t - (b.seen.get(f) ?? -99) < 9;
  }
  // A novice left alone with two or more of them goes home
  deserted(a) {
    const near = this.planes.filter(p => !p.out && p.job === 'fight' && !p.brain?.quit && dist(p.pos, a.pos) < 1800);
    return !near.some(p => p !== a && p.side === a.side) && near.filter(p => p.side !== a.side).length > 1;
  }
  // The enemy most nearly in a position to shoot this aircraft down
  behind(a) {
    let best = null,
      R = 330;
    for (const f of this.foes(a)) {
      const l = f.local(a.pos),
        d = Math.hypot(...l);
      if (
        d < R &&
        l[0] > 0 &&
        Math.hypot(l[1], l[2]) < l[0] * 0.4 &&
        a.local(f.pos)[0] < d * 0.2 &&
        (f.job === 'fight' || f === this.player)
      ) {
        R = d;
        best = f;
      }
    }
    return best;
  }
  // Friends already on the same man. With other enemies about, one attacks and the rest stay above as a reserve; a man on his own gets `gang` of them
  before(b) {
    const a = b.ac,
      R = dist(a.pos, b.foe.pos),
      near = p => !p.out && p.job === 'fight' && !p.brain?.quit && dist(p.pos, a.pos) < 1500;
    if (this.planes.filter(p => p.side === a.side && near(p)).length <= this.planes.filter(p => p.side !== a.side && near(p)).length)
      return false;
    return (
      this.brains.filter(
        x =>
          x !== b &&
          x.foe === b.foe &&
          x.ac.side === a.side &&
          !x.ac.out &&
          x.plan === 'attack' &&
          dist(x.ac.pos, b.foe.pos) < Math.min(R, 260),
      ).length >= (this.planes.some(p => p.side !== a.side && p !== b.foe && near(p)) ? 1 : this.gang)
    );
  }
  choose(b) {
    const a = b.ac;
    let best = null,
      low = 1e9;
    for (const f of this.foes(a)) {
      const R = dist(a.pos, f.pos);
      if (R > b.sees || !this.aware(b, f) || (f.brain?.sham > 0 && b.skill < 0.8)) continue;
      if (!this.open && a.side === 'C' && f.pos[1] < front(f.pos[0]) - 1600) continue; // they seldom crossed the lines
      const busy = this.brains.filter(x => x !== b && x.foe === f && x.ac.side === a.side).length,
        onMe = f.brain?.foe === a || (f === this.player && R < 300 && f.local(a.pos)[0] > 0);
      const s =
        R +
        busy * 420 -
        (onMe ? 300 : 0) -
        (f.job !== 'fight' && a.job === 'fight' ? 250 : 0) -
        (f === b.foe ? 160 : 0) -
        (f === b.grudge ? 350 : 0) - // he has a score to settle with this one
        (b.habits && R < 900 && this.brains.some(x => x !== b && x.ac.side === a.side && !x.ac.out && this.trouble.get(x.ac) === f)
          ? 500 * b.habits.loyal
          : 0);
      if (s < low) {
        low = s;
        best = f;
      }
    }
    return best;
  }
  // Look ahead: if a friend and I will pass too close in the next few seconds, the higher one climbs, the lower one eases down, and both turn away
  dodge(a) {
    for (const p of this.planes) {
      if (p === a || p.crashed || p.side !== a.side) continue;
      const d = p.pos.map((k, i) => k - a.pos[i]),
        v = p.v.map((k, i) => k - a.v[i]),
        R = Math.hypot(...d),
        vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
      if (R > 260) continue;
      const t = vv < 1 ? 0 : clamp(-(d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / vv, 0, 4),
        miss = Math.hypot(...d.map((k, i) => k + v[i] * t));
      if (miss > 26 || (t === 0 && R > 22)) continue;
      const over = Math.abs(d[2]) > 1 ? d[2] > 0 : this.planes.indexOf(a) < this.planes.indexOf(p),
        away = a.local(p.pos)[1] > 0 ? 1 : -1;
      return [
        a.pos[0] + a.v[0] * 3 + away * Math.sin(a.psi) * 90,
        a.pos[1] + a.v[1] * 3 - away * Math.cos(a.psi) * 90,
        a.pos[2] + (over ? -50 : 35),
      ];
    }
    return null;
  }
  think(b, dt) {
    const a = b.ac,
      fl = ground(a.pos[0], a.pos[1]);
    if (a.dead || a.crashed || a.man) return;
    if ((b.look -= dt) <= 0) {
      b.look = 0.7 + this.rand() * 0.8;
      if (a.job === 'fight') {
        if (b.seen) this.watch(b);
        const f = this.choose(b);
        if (f && !b.foe && !this.met) {
          this.met = true;
          this.events.push({ kind: 'contact' });
        }
        b.foe = f;
        if (
          a.hp.pilot < (a.lastHit?.punch > 1 ? 0.3 : 0.5) || // one of your heavier hits does not send him home at once
          a.hp.engine < 0.45 ||
          (a.spent && a.t.rounds && !a.t.gunner?.front) ||
          (b.habits && !b.habits.stays && a.hp.spar < (a.weak ? 0.35 : 0.55))
        )
          b.quit = true;
        if (b.habits && b.skill < 0.45 && !b.habits.stays && !b.quit && f && this.deserted(a)) b.quit = true;
      }
    }
    if (b.fight && a.job === 'fight' && !b.quit) {
      const f = this.trouble.get(a);
      if (f && f !== b.foe && this.aware(b, f)) {
        b.foe = f;
        b.next = 0;
      }
    }
    // On the way home with somebody behind him he still fights for his life; nobody flies on straight and level
    if (b.fight && b.quit) {
      const f = this.trouble.get(a);
      if (f && !this.avoid(a, fl)) return b.fight((b.foe = f), dt, fl, { sun: this.glare(a) });
    }
    const homeE = a.side === 'A' ? -1 : 1;
    if (b.quit && !(b.foe && dist(a.pos, b.foe.pos) < 260 && b.foe.local(a.pos)[0] > 0))
      return b.go([a.pos[0], a.pos[1] + homeE * 3000, -Math.max(500, a.alt - 60)], dt, fl);
    if (this.avoid(a, fl)) return;
    if (!(b.foe && dist(a.pos, b.foe.pos) < 350)) {
      const p = this.dodge(a);
      if (p) return b.go(p, dt, fl);
    }
    if (b.goHome && b.foe && dist(a.pos, b.foe.pos) > 420) b.foe = null; // homeward bound: fight only what is on top of you
    if (b.foe && !b.foe.out) return b.fight ? b.fight(b.foe, dt, fl, { near: this.before(b), sun: this.glare(a) }) : b.think(b.foe, dt, fl);
    {
      const p = a.job === 'fight' && !b.goHome && this.weather?.lost(a);
      if (p) return b.go(p, dt, fl);
    } // lost him in the cloud: go and look where he was
    if (b.lead && !b.lead.out) {
      const w = toWorld([Math.cos(b.lead.psi / 2), 0, 0, Math.sin(b.lead.psi / 2)], b.slot);
      return b.go(
        b.lead.pos.map((k, i) => k + w[i] + b.lead.v[i] * 1.2),
        dt,
        fl,
        b.lead.speed,
      );
    }
    if (b.route.length) {
      const p = b.route[0];
      if (away(a.pos, p) < 260) {
        b.route.push(b.route.shift());
        b.laps = (b.laps || 0) + 1;
      }
      b.go([p[0], p[1], -p[2]], dt, fl);
      if (a.job !== 'fight') {
        a.throttle = clamp(0.6 + (34 - a.speed) * 0.08, 0.15, 1);
        this.swerve(b, dt);
      }
      return;
    } // two-seaters at work go at a cruise
    b.go([a.pos[0], a.pos[1] + homeE * 3000, a.pos[2]], dt, fl);
  }
  // A two-seater alone with somebody behind it swings from side to side: harder to hit, and the observer sees past the tail. Only a practised crew does it (EST). In formation they keep station and cover each other
  swerve(b, dt) {
    const a = b.ac,
      f = this.trouble.get(a);
    if (
      !f ||
      b.skill < 0.5 ||
      !b.habits ||
      this.brains.some(x => x !== b && !x.ac.out && x.ac.job === a.job && x.ac.side === a.side && dist(x.ac.pos, a.pos) < 400)
    )
      return;
    b.sway = (b.sway || 0) + dt;
    a.throttle = 1;
    a.stick.roll = clamp((Math.sin(b.sway * 1.1) * (0.35 + 0.5 * b.skill) - a.phi) * 1.6);
  }
  avoid(a, fl) {
    // a collision is coming: one goes over, the other under
    const near = this.closing(a);
    if (near) {
      const l = near.l,
        up = Math.abs(l[2]) < 2 ? near.first : l[2] > 0;
      a.stick.roll = Math.abs(l[1]) < 1 ? 0.5 : l[1] > 0 ? -0.8 : 0.8;
      a.stick.pitch = up ? 0.8 : a.alt - fl > 150 ? -0.45 : 0;
      // low down, only as far over as he can pull out of: rolled past the vertical to miss a friend at 140 m, he went into the ground instead
      if (a.alt - fl < 400 && Math.abs(a.phi) > 1.1) {
        if (a.stick.roll * a.phi > 0) a.stick.roll = -Math.sign(a.phi) * 0.8;
        if (Math.abs(a.phi) > 1.6) a.stick.pitch = 0;
      }
      a.stick.yaw = 0;
      a.trigger = false;
      return true;
    }
    return false;
  }
  // The aircraft this one is about to hit, and which way it will pass
  closing(a) {
    const me = this.planes.indexOf(a);
    for (let i = 0; i < this.planes.length; i++) {
      const p = this.planes[i];
      if (p === a || p.crashed) continue;
      const d = p.pos.map((k, j) => k - a.pos[j]),
        R = Math.hypot(...d);
      if (R > 260) continue;
      const v = p.v.map((k, j) => k - a.v[j]),
        vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2],
        t = vv > 1 ? -(d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / vv : 0;
      if (R > 15 && (t < 0 || t > 1.7)) continue;
      const c = d.map((k, j) => k + v[j] * Math.max(0, t));
      if (Math.hypot(...c) < 13 || R < 15) return { l: a.local(c.map((k, j) => k + a.pos[j])), first: me < i };
    }
    return null;
  }
  // Observers with a gun that swings
  gunner(a, dt) {
    const g = a.t.gunner;
    if (!g || a.out || a.crew?.step(this, dt)) return;
    if (a.mark && !a.mark.crashed) {
      const l = a.local(a.mark.pos),
        d = Math.hypot(...l) || 1;
      a.aim = d < 600 ? [(l[0] - g.x) / d, l[1] / d, (l[2] - g.z) / d] : null;
    }
    a.gt = (a.gt ?? this.rand() * 2) - dt;
    if (a.gt > 0) return;
    let f = null,
      R = 260;
    for (const p of this.foes(a)) {
      const d = dist(p.pos, a.pos),
        l = a.local(p.pos);
      if (d < R && (g.front ? (l[0] > -d * 0.1 ? l[2] < d * 0.6 : l[2] < -d * 0.25) : l[0] < d * g.arc && l[2] < d * 0.35)) {
        R = d;
        f = p;
      }
    }
    a.mark = f;
    if (!f) {
      a.aim = null;
      a.gt = 0.4;
      return;
    }
    a.gb = (a.gb || 0) + 1;
    a.gt = a.gb % 9 ? 0.11 : 1.1 + this.rand() * 1.4;
    const m = toWorld(a.q, [g.x, 0, g.z]).map((k, i) => k + a.pos[i]),
      t = R / 700,
      aim = f.pos.map((k, i) => k + (f.v[i] - a.v[i]) * t - m[i] - (i === 2 ? 4.9 * t * t : 0)),
      L = Math.hypot(...aim),
      j = () => (this.rand() - 0.5) * 2 * g.spread * (a.wild || 1) * 745;
    this.guns.shoot(
      m,
      aim.map((k, i) => (k / L) * 745 + a.v[i] + j()),
      a,
      a.gb % 3 === 0,
    );
    a.flash = 0.03;
    a.crew?.spend();
    this.events.push({ kind: 'shot', by: a, swung: true });
  }
  // Everything the ground throws at aircraft: flak.js
  flak(dt) {
    (this.aa ||= new Flak(this)).step(dt);
  }
  // With forgiving handling, the player's first touch with an enemy tears both machines and throws them apart instead of taking a wing off (his own men are let through).
  // With wings that are already in rags it is the real thing. Returns true when tearing is all that happens
  brush(a, b) {
    const me = this.player;
    if (!me?.forgive || (a !== me && b !== me) || a.broken || b.broken) return false;
    if (this.t < (me.touched || 0)) return true;
    if (me.hp.spar < 0.31) return false;
    me.touched = this.t + 3;
    const him = a === me ? b : a,
      d = me.pos.map((k, i) => k - him.pos[i]),
      far = Math.hypot(...d) || 1;
    for (const [x, y, way] of [
      [me, him, 1],
      [him, me, -1],
    ]) {
      const from = x.local(y.pos);
      x.hp.spar = Math.max(0, x.hp.spar - 0.35);
      x.lean += Math.sign(from[1]) * 3;
      x.v = x.v.map((k, i) => k + ((way * d[i]) / far) * 5);
      this.events.push({ kind: 'torn', a: x, from });
    }
    this.events.push({ kind: 'brush', a: me, him });
    return true;
  }
  step(dt) {
    this.t += dt;
    this.weather?.step(dt, this.planes, this.rand);
    const was = this.planes.map(p => p.out);
    if ((this.check = (this.check || 0) - dt) <= 0) {
      this.check = 0.2;
      this.trouble = new Map(this.planes.filter(p => !p.out).map(p => [p, this.behind(p)]));
    }
    for (const b of this.brains) this.think(b, dt);
    for (const a of this.planes) {
      if (a.crashed) continue;
      const br = a.broken,
        was = [...a.v];
      if (a.mending) {
        const fixed = mend(a, dt); // small repairs (repair.js)
        if (fixed) this.events.push({ kind: 'mended', a, what: fixed.what, text: fixed.r.done });
      }
      if (a.forgive) a.room = a.alt - ground(a.pos[0], a.pos[1]); // she pulls harder when the ground is close (handling.js)
      a.step(dt);
      if (this.guns.fire(a)) {
        a.flash = 0.03;
        this.events.push({ kind: 'shot', by: a });
      }
      if (this.guns.fireTop(a)) {
        a.flash = 0.03;
        this.events.push({ kind: 'shot', by: a, top: true });
      }
      this.gunner(a, dt);
      if (!br && a.broken) this.events.push({ kind: 'snap', a, how: a.how });
      if (a.you && a.t.floats && drowned(a.pos[0], a.pos[1])) {
        const w = water(a, ground(a.pos[0], a.pos[1]), dt); // your own seaplane alights on the water and leaves it again (floats.js)
        if (w === 'crash')
          a.cause = a.cause.replace('hit the ground', 'fell into the water').replace('Flew into the ground', 'Hit the water too hard');
        if (w) this.events.push({ kind: w, a, was, at: [...a.pos], wet: true });
      } else if (a.gear && !a.t.floats && !(a.alt < 12 && drowned(a.pos[0], a.pos[1]))) {
        const w = a.wheels(ground, dt, torn(a.pos[0]) * Math.max(0, 1 - Math.abs(a.pos[1] - front(a.pos[0])) / 1500));
        if (w) this.events.push({ kind: w, a, over: w === 'landed' && a.cause.startsWith('Nosed'), was, at: [...a.pos] });
      } else if (a.ground(ground(a.pos[0], a.pos[1]))) {
        if (drowned(a.pos[0], a.pos[1]))
          a.cause = a.landed
            ? 'Came down in the water'
            : a.cause.replace('hit the ground', 'fell into the water').replace('Flew into the ground', 'Flew into the water');
        this.events.push({ kind: a.landed && !a.battered ? 'landed' : 'crash', a, was, at: [...a.pos] });
      }
    }
    for (let i = 0; i < this.planes.length; i++)
      for (let j = i + 1; j < this.planes.length; j++) {
        const a = this.planes[i],
          b = this.planes[j];
        // your own men are let through where flying is forgiving: a formation is hard enough to keep with keys
        if ((a.forgive || b.forgive) && a.side === b.side) continue;
        if (!a.crashed && !b.crashed && dist(a.pos, b.pos) < 4.2 && !this.brush(a, b))
          for (const [x, y] of [
            [a, b],
            [b, a],
          ])
            if (!x.broken) {
              x.snap(Math.sign(x.local(y.pos)[1]) || 1, 'Collided in the air', 'cut');
              x.downedBy = y;
              this.events.push({ kind: 'snap', a: x, how: 'cut' });
            }
      }
    this.guns.step(
      dt,
      this.planes,
      (ac, p, body, path, zone, by) => {
        ac.hurt = this.t;
        this.events.push({ kind: 'hit', a: ac, p, body, path, zone, by });
      },
      [...this.balloons, ...this.kites],
    );
    for (const q of [...this.balloons, ...this.kites]) {
      const b = q.burning;
      q.step(dt);
      if (q.burning && !b) this.events.push({ kind: 'balloon', q });
      if (!q.lit && q.burning) {
        q.lit = true;
        this.events.push({ kind: 'balloon', q });
      }
    }
    this.flak(dt);
    if (this.chutes) others(this); // the Germans had parachutes by the day of this fight
    this.planes.forEach((p, i) => {
      if (!was[i] && p.out) {
        p.downAt = [...p.pos];
        const d = (p.downedBy?.nest ? null : p.downedBy) || (p.lastHit && !p.lastHit.balloon ? p.lastHit : null);
        p.creditTo = d;
        p.witness =
          own(p.pos, d ? d.side : 'A') || this.planes.some(q => d && q !== d && q.side === d.side && !q.out && dist(q.pos, p.pos) < 1800);
        this.events.push({ kind: 'down', a: p, by: d });
      }
    });
  }
  take() {
    const e = this.events;
    this.events = [];
    return e;
  }
}
export { air, clamp, dist, ground, front, SIZE };
