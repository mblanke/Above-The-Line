// One fight flown by two people on two computers. No graphics here, so Node can fly both ends of it (test/shared.test.mjs).
//
// Who decides what:
//   Each game flies its own player, and only it knows how his aircraft is. The host's game also flies everybody else. All the others are puppets: they are
//   shown where their own game says they are, carried on from the last word by speed and turn, because a word is always a little old when it arrives.
//   Whoever fires decides whether he hit, by what he saw on his own screen. Whoever is hit works out what it did to him.
//   The host's game says when it is over.
import { Fight } from './fight.js';
import { air, clamp, dist, rng, toWorld } from './sim.js';
import { ground } from './battle.js';
import { packSky, readSky, tidy } from './friendly.js';

export const FAIR = { frail: 2.8, wide: 1.5 }; // against each other a hit counts as on any other aeroplane, not the forgiving third (handling.js): with 1.7 only 3 of 10 stand-in duels ended in 400 s, with 2.8 it was 8. Rounds may pass a little wide, because of the line. Choices for play
const REFILL = 20, // seconds from the last round to full guns
  SHOWN = 4, // seconds of the fight after it is decided
  LOST = 1.2; // seconds an aircraft is carried on without news before it is held where it is

// The two aircraft and the rest, as the fight builder wants it. In this order they are the same on both computers
export function lay(p, host, guest) {
  const more = (type, n) => (n ? [{ type, n, skill: '.6' }] : []);
  return {
    mine: host,
    ours: [...(p.mode === 'together' ? [{ type: guest, n: 1, skill: '.6' }] : []), ...more(host, p.mates)],
    theirs: p.mode === 'together' ? [{ type: p.foe, n: p.foes, skill: p.skill }] : [{ type: guest, n: 1, skill: '.6' }, ...more(guest, p.mates)],
    place: p.place,
    height: p.height,
    hour: p.hour,
    weather: p.weather,
    start: p.mode === 'together' ? p.start : 'even',
    waves: '1',
  };
}

// Turns q by the body rates w for t seconds
function turned(q, w, t) {
  const [a, b, c, d] = q,
    h = t / 2,
    [x, y, z] = w,
    r = [a - h * (b * x + c * y + d * z), b + h * (a * x + c * z - d * y), c + h * (a * y - b * z + d * x), d + h * (a * z + b * y - c * x)],
    l = Math.hypot(...r) || 1;
  return r.map(k => k / l);
}
// Between two attitudes, the short way
function blend(p, q, k) {
  const s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1,
    r = p.map((x, i) => x * (1 - k) + q[i] * s * k),
    l = Math.hypot(...r) || 1;
  return r.map(x => x / l);
}

// Takes the strings of an aircraft: from now on it does what the other game says
function puppet(a, run) {
  Object.assign(a, { puppet: true, brain: null, news: null, acc: [0, 0, 0] });
  a.learn = (r, t) => {
    const old = a.news;
    if (old && t <= old.t) return;
    const gap = old ? t - old.t : 9;
    a.acc = gap < 0.3 ? r.v.map((k, i) => clamp((k - old.v[i]) / gap, -60, 60)) : [0, 0, 0];
    a.news = { ...r, t };
    if (!old || dist(a.pos, r.pos) > 80) Object.assign(a, { pos: [...r.pos], q: [...r.q], v: [...r.v] });
  };
  a.step = dt => {
    const n = a.news;
    a.cool -= dt;
    a.heat = 0;
    a.age += dt;
    if (a.top) a.top.cool -= dt;
    if (!n || a.crashed) return;
    const late = run.clock - n.t,
      h = clamp(late, -0.1, LOST),
      bend = clamp(h, -0.1, 0.3),
      wind = [air.wind[0], air.wind[1], 0],
      k = 1 - Math.exp(-dt * 10);
    a.v = n.v.map((x, i) => x + a.acc[i] * bend);
    a.w = n.w;
    // carried on by its own speed, and drawn towards where it must be by now: no jump when news comes
    a.pos = a.pos.map((x, i) => {
      const on = late < LOST ? x + (a.v[i] + wind[i]) * dt : x,
        must = n.pos[i] + (n.v[i] + wind[i]) * h + a.acc[i] * (bend * bend * 0.5 + bend * (h - bend));
      return on + (must - on) * k;
    });
    a.q = blend(turned(a.q, n.w, late < LOST ? dt : 0), turned(n.q, n.w, bend), k);
    const low = ground(a.pos[0], a.pos[1]);
    if (a.alt < low + 1) a.pos[2] = -(low + 1);
    a.attitude();
    a.speed = Math.hypot(...a.v);
    Object.assign(a, { surf: n.surf, throttle: n.throttle, rpm: n.rpm, stress: n.stress, nz: n.nz, dry: n.dry, aim: n.aim, left: n.away, fire: n.fire ? n.fire + Math.max(0, late) : 0 });
    Object.assign(a.hp, n.hp);
    a.trigger = n.gun || n.top;
    a.rounds = Math.max(1, n.rounds);
    a.drums = n.drums;
    a.reload = 0;
    a.jam = n.gun ? 0 : 1;
    if (a.top) Object.assign(a.top, { rounds: 90, reload: n.top ? 0 : 1 });
    if (n.dead || n.crashed || n.broken) {
      a.cause ||= n.cause;
      a.downedBy = run.b.planes[n.by] || a.downedBy;
    }
    a.dead = n.dead;
    a.how = n.how;
    a.broken = n.broken;
  };
  a.ground = h => {
    const n = a.news;
    if (!n?.crashed) return false;
    Object.assign(a, { crashed: true, landed: n.landed, battered: n.battered, v: [0, 0, 0], trigger: false });
    a.pos = [n.pos[0], n.pos[1], -(h + 1)];
    a.q = n.q;
    a.attitude();
    return true;
  };
  a.snap = () => {}; // only its own game can break it
}

export class Shared extends Fight {
  // say: sends a word. show: sends the sky. time: the shared clock, in seconds. names: [host, guest]
  constructor({ id, seed, plan, host, guest, hosting, names, say, show, time }) {
    const p = tidy(plan);
    super(lay(p, host, guest), rng(seed));
    Object.assign(this, { shared: true, id, hosting, p, loose: false, tell1: say, show, time, late: false, holds: { mine: false, theirs: false }, clock: null, dice: rng(seed ^ (hosting ? 77 : 99)), purse: 60, hits: [] });
    this.versus = p.mode === 'against';
    const b = this.b,
      A = this.me,
      B = this.versus ? this.enemies[0] : b.planes[1];
    this.host = A;
    this.guest = B;
    B.job = 'fight';
    this.me = hosting ? A : B;
    this.friend = hosting ? B : A;
    this.name = names[hosting ? 1 : 0];
    this.friend.pilot = this.name;
    this.me.pilot = 'You';
    A.forgive = B.forgive = true;
    A.you = B.you = false;
    this.me.you = true;
    this.friend.known = this.friend.friend = true;
    this.me.brain = null;
    b.player = this.me;
    this.us = this.me.side;
    this.them = this.us === 'A' ? 'C' : 'A';
    b.rand = b.guns.rand = this.dice; // from here on the two computers roll their own dice
    b.brains = hosting ? b.brains.filter(q => q.ac !== B) : [];
    for (const a of b.planes) if (a !== this.me && (!hosting || a === B)) puppet(a, this);
    const mine = (this.own = a => !a.puppet);
    const hurt = b.guns.damage;
    this.harm = (...a) => hurt.apply(b.guns, a);
    // A hit of mine on somebody else's aircraft: he works out what it did. Here only where it struck, for the holes and splinters
    b.guns.damage = (ac, body, x, by) => {
      if (mine(ac)) return this.harm(ac, body, x, by);
      ac.lastHit = by;
      this.hits.push({ body, x, by });
      return !body ? 'wing' : x > 0.7 ? 'engine' : x > -0.1 ? 'tank' : x > -1.1 ? 'crew' : 'tail';
    };
    const swing = b.gunner;
    b.gunner = (a, dt) => (mine(a) ? swing.call(b, a, dt) : this.rear(a, dt));
    b.flak = () => this.suffer(); // inside the step, after the shooting: so that who goes down is noticed in the same step
    this.inbox = [];
    this.sum = b.planes.reduce((n, a) => [...a.type, a.side, Math.round(a.pos[0]), Math.round(a.pos[1])].reduce((m, c) => (Math.imul(m, 31) + (typeof c === 'number' ? c : c.charCodeAt(0))) >>> 0, n), b.planes.length); // the same on both computers, unless the two games are of different versions
    this.fair();
    this.order = '';
    this.opening = this.versus ? `${this.name} is ahead, at your height, coming straight at you.` : this.first();
  }
  // The same rules for both, whatever level each has chosen for himself
  fair() {
    for (const a of [this.host, this.guest]) Object.assign(a, { forgive: true, frail: this.versus ? FAIR.frail : 1, punch: 1, wide: FAIR.wide });
    this.b.chutes = false;
    this.b.gang = 2;
  }
  // The other's observers fire: their rounds are seen, but hit nobody here
  rear(a, dt) {
    const g = a.t.gunner;
    if (!g || a.out || !a.news?.rear || !a.aim) return;
    a.gt = (a.gt ?? 0) - dt;
    if (a.gt > 0) return;
    a.gt = 0.11;
    a.gb = (a.gb || 0) + 1;
    const d = toWorld(a.q, a.aim),
      j = () => (this.dice() - 0.5) * 2 * g.spread * 745;
    this.b.guns.shoot(
      toWorld(a.q, [g.x, 0, g.z]).map((k, i) => k + a.pos[i]),
      d.map((k, i) => k * 745 + a.v[i] + j()),
      a,
      a.gb % 3 === 0,
    );
    a.flash = 0.03;
    this.b.events.push({ kind: 'shot', by: a, swung: true });
  }

  // ---------- what comes in ----------
  hear(w) {
    if (w.id !== this.id) return;
    if (w.k === 'here' && w.sum === this.sum) this.there = true;
    else if (w.k === 'here') {
      this.greet(); // so that he sees it too
      this.end('none', 'version');
    }
    else if (w.k === 'go' && !this.hosting) this.begins ??= w.at;
    else if (w.k === 'hold') this.holds.theirs = w.on;
    else if (w.k === 'hit') this.inbox.length < 200 && this.inbox.push(w);
    else if (w.k === 'quit') this.end('none', 'quit');
    else if (w.k === 'over' && !this.hosting) this.end(w.won);
  }
  sky(bytes) {
    const s = readSky(bytes),
      now = this.time();
    if (!s || now === null || Math.abs(s.t - now) > 5) return;
    for (const r of s.planes) this.b.planes[r.i]?.puppet && this.b.planes[r.i].learn(r, s.t);
  }
  // Rounds that struck an aircraft of mine on the other screen
  suffer() {
    const b = this.b;
    for (const h of this.inbox.splice(0)) {
      const a = b.planes[h.a],
        by = b.planes[h.by];
      if (!a || !by?.puppet || a.puppet || a.crashed || this.over || this.purse < 1) continue;
      this.purse--; // no gun of the time fires faster than this
      if (!h.body) a.lean += Math.sign(h.u[1] + h.v[1]);
      const zone = this.harm(a, h.body, h.x, by),
        at = toWorld(
          a.q,
          h.u.map((k, i) => clamp((k + h.v[i]) / 2, -6, 6)),
        );
      a.hurt = b.t;
      b.events.push({ kind: 'hit', a, p: a.pos.map((k, i) => k + at[i]), body: h.body, path: [h.u, h.v], zone });
    }
  }

  // ---------- the flight ----------
  // The player has stopped the game, or goes on
  hold(on) {
    if (this.holds.mine === on || this.over) return;
    this.holds.mine = on;
    this.tell1({ k: 'hold', id: this.id, on });
  }
  // The player leaves
  abandon() {
    if (this.over) return;
    this.tell1({ k: 'quit', id: this.id });
    this.over = { won: 'none', why: 'left', t: this.b.t };
  }
  end(won, why = '') {
    if (this.over) return;
    this.over = { won, why, t: this.b.t };
    this.order = '';
    if (this.hosting && !why) this.tell1({ k: 'over', id: this.id, won });
    if (why && !this.going) this.done = true;
  }
  tick(dt) {
    const net = this.time();
    if (net === null) return false;
    // The shared clock, but even: a picture is worked out in several steps at one moment
    if (this.clock === null || Math.abs(net - this.clock) > 0.25) this.clock = net;
    else {
      this.clock += dt;
      this.clock += (net - this.clock) * Math.min(1, dt * 2);
    }
    return true;
  }
  greet() {
    if (this.here) return;
    this.here = true;
    this.tell1({ k: 'here', id: this.id, sum: this.sum });
  }
  ready() {
    if (this.going) return true;
    this.greet();
    if (this.hosting && this.there && this.begins === undefined) {
      this.begins = this.time() + 1.2;
      this.tell1({ k: 'go', id: this.id, at: this.begins });
    }
    if (this.begins !== undefined && this.time() >= this.begins) this.going = true;
    return this.going;
  }
  step(dt) {
    const b = this.b,
      me = this.me;
    if (!this.tick(dt)) return;
    if (!this.ready()) {
      this.order = this.over ? '' : `Waiting for ${this.name}`;
      return;
    }
    if (this.holds.theirs && !this.over) {
      this.order = `${this.name} has stopped the game for a moment`;
      return;
    }
    this.order = me.crashed && !this.over ? `You are down. ${this.name} flies on` : '';
    this.purse = Math.min(60, this.purse + 40 * dt);
    this.hits.length = 0;
    b.step(dt);
    let n = 0;
    b.events = b.events.filter(e => !(e.kind === 'snap' && e.a.puppet && !e.a.broken)); // it only looked like a collision from here
    for (const e of b.events)
      if (e.kind === 'hit' && e.a.puppet && e.path && !e.told) {
        const h = this.hits[n++],
          short = l => l.map(k => Math.round(clamp(k, -59, 59) * 100) / 100);
        e.told = true;
        if (h && !this.over)
          this.tell1({ k: 'hit', id: this.id, a: b.planes.indexOf(e.a), by: b.planes.indexOf(h.by), body: h.body, x: Math.round((h.x || 0) * 100) / 100, u: short(e.path[0]), v: short(e.path[1]) });
      }
    if ((this.next = (this.next || 0) - dt) <= 0) {
      this.next = 1 / 30;
      this.show(packSky(b.planes, this.own, this.clock));
    }
    this.refill(dt);
    if (this.over) {
      if (b.t - this.over.t > (this.over.why ? 1.5 : SHOWN)) this.done = true;
    } else if (this.hosting) this.judge(dt);
  }
  // Out of rounds is no way to end an evening
  refill(dt) {
    const a = this.me;
    this.empty = a.spent && !a.out ? (this.empty || 0) + dt : 0;
    if (this.empty < REFILL) return;
    Object.assign(a, { rounds: a.t.rounds, drums: a.t.drums || 0, reload: 0, jam: 0 });
    if (a.top) Object.assign(a.top, { rounds: a.t.top.rounds, drums: a.t.top.drums, reload: 0 });
    this.b.events.push({ kind: 'word', text: 'Your guns are full again.' });
  }
  // Only on the host's computer
  judge(dt) {
    const { b, host, guest } = this,
      both = [host, guest];
    if (this.unaware) this.notice();
    if ((this.look = (this.look || 0) - dt) < 0 && !this.versus) {
      this.look = 0.5;
      const up = both.filter(a => !a.out);
      for (const a of this.foesLeft) {
        if (b.t > 480 && a.job === 'work') a.brain.quit = true;
        const near = Math.min(...up.map(m => dist(m.pos, a.pos)), 1e9);
        if (up.length && (near > 6000 || (a.brain.quit && near > 1500))) a.left = true;
      }
    }
    const lost = both.filter(a => a.out),
      over = this.versus ? lost.length > 0 : !this.foesLeft.length || lost.length === 2;
    if (!over) return void (this.wait = 0);
    this.wait = (this.wait || 0) + dt;
    if (this.wait < 3) return; // whoever falls to the last burst still counts
    this.end(this.versus ? (lost.length === 2 ? 'none' : host.out ? 'guest' : 'host') : this.foesLeft.length ? 'none' : 'both');
  }
  // Whom to look at once you are down: the friend, while he flies
  get watched() {
    if (!this.me.crashed || this.over) return this.me;
    this.fell ??= this.b.t;
    return this.b.t - this.fell > 4 && !this.friend.crashed ? this.friend : this.me;
  }
  report() {
    const o = this.over || { won: 'none' },
      by = a => this.b.planes.filter(p => p.side !== a.side && p.out && p.creditTo === a).length,
      won = o.won === 'both' || o.won === (this.hosting ? 'host' : 'guest'),
      n = this.name,
      rows = [[`Shot down by ${n}`, String(by(this.friend))]];
    if (!this.versus) rows.push(['They lost', `${this.enemies.filter(p => p.out).length} of ${this.enemies.length}`]);
    if (o.why === 'version') return { head: 'Not the same game', text: `You and ${n} have different versions of the game. Let both update, then try again.`, rows: [] };
    if (o.why === 'busy') return { head: 'Not now', text: `${n} is in another flight. Try again when they are back at the menu.`, rows: [] };
    if (o.why) return { head: 'Broken off', text: o.why === 'quit' ? `${n} has left the fight.` : `The line to ${n} went dead.`, rows };
    if (this.versus)
      return won
        ? { head: 'You won', text: `${n} is down. ${this.friend.cause || 'Shot down'}.`, rows }
        : o.won === 'none'
          ? { head: 'Nobody won', text: 'You are both down.', rows }
          : { head: `${n} won`, text: `${this.me.cause || 'Shot down'}.`, rows };
    if (!won) return { head: 'Both down', text: 'They had the better of you this time.', rows };
    const all = this.enemies.every(p => p.out);
    return { head: 'The sky is yours', text: all ? 'Every one of them is down.' : 'Those who are left have gone home.', rows };
  }
}
