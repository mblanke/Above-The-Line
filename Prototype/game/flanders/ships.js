// Ships off the coast of Flanders: how they steam, turn, shoot, take a hit and go down. Rules only; no graphics here (navy.js draws them).
// Where a ship is follows from the time alone, so a watched replay needs nothing but the clock. What is known and what is guessed: docs/coast.md
import { Flak } from '../flak.js';
import { TYPES, clamp, dist } from '../sim.js';
import { ground } from '../country.js';

// L, B: length and beam in metres. aa: small guns that can point at aircraft; mg: machine guns. How many there were and how well they shot are ESTIMATES
export const SHIPS = {
  monitor: { name: 'monitor', L: 123.4, B: 26.9, aa: 2, mg: 2, stop: 45, tough: 9 },
  destroyer: { name: 'destroyer', L: 82, B: 8.4, aa: 1, mg: 1, stop: 28, tough: 2 },
  boat: { name: 'torpedo boat', L: 71.5, B: 7.6, aa: 1, mg: 2, stop: 25, tough: 2 },
  launch: { name: 'motor launch', L: 24.4, B: 3.8, aa: 0, mg: 1, stop: 8, tough: 1 },
  drifter: { name: 'drifter', L: 26, B: 5.7, aa: 0, mg: 1, stop: 10, tough: 1 },
};

// A smooth way through some points on the sea, asked for by the metres steamed. Past the last point it goes straight on
export function way(points) {
  const P = points,
    S = [[0, ...P[0]]],
    at = (i, k) => {
      const a = P[Math.max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        d = P[Math.min(P.length - 1, i + 2)];
      return [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * k + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * k * k + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * k ** 3));
    };
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 1; k <= 24; k++) {
      const q = at(i, k / 24),
        l = S.at(-1);
      S.push([l[0] + Math.hypot(q[0] - l[1], q[1] - l[2]), ...q]);
    }
  return s => {
    let lo = 0,
      hi = S.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      S[m][0] <= s ? (lo = m) : (hi = m);
    }
    const a = S[lo],
      b = S[hi],
      k = (s - a[0]) / (b[0] - a[0] || 1);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, Math.atan2(b[2] - a[2], b[1] - a[1])];
  };
}

export class Ship {
  // o: kind, side, name, path (points), kmh, from: metres already steamed along the path
  constructor(o) {
    Object.assign(this, o);
    this.t = SHIPS[o.kind];
    this.way = way(o.path);
    this.v = o.kmh / 3.6;
    this.from ||= 0;
    this.hit = []; // when, and where along her (-0.5 stern to 0.5 bow)
    this.n = this.e = 0;
    this.place(0);
  }
  get out() {
    return this.hit.length >= this.t.tough;
  }
  // Metres steamed by the time t: she loses her way after the blow that stopped her
  run(t) {
    const h = (this.hit[this.t.tough - 1]?.t ?? Infinity) - (this.t0 || 0);
    t -= this.t0 || 0;
    return this.from + this.v * (Math.min(t, h) + (t > h ? this.t.stop * (1 - Math.exp((h - t) / this.t.stop)) : 0));
  }
  place(t) {
    // a replay may ask for a moment before she turned
    const old = this.before;
    if (old && t < old.until) {
      const now = { way: this.way, from: this.from, v: this.v, t0: this.t0, before: old };
      Object.assign(this, old).place(t);
      return Object.assign(this, now);
    }
    const s = this.run(t),
      [n, e, psi] = this.way(s),
      [, , was] = this.way(Math.max(0, s - 40)),
      down = this.out ? Math.max(0, t - this.hit[this.t.tough - 1].t) : 0;
    this.s = s;
    this.at = [n, e];
    this.psi = psi;
    this.speed = this.out ? this.v * Math.exp(-down / this.t.stop) : this.v;
    // she leans out of a turn; a ship that is done for lists to port, settles, and after some minutes is gone
    const turn = Math.atan2(Math.sin(psi - was), Math.cos(psi - was));
    this.list = clamp(turn * this.speed * 0.035, -0.16, 0.16) - Math.min(0.5, down * 0.0028);
    this.sunk = Math.max(0, down - 40) * 0.018;
    // half her size to the north and to the east, for the bombs (stores.js)
    const c = Math.abs(Math.cos(psi)),
      q = Math.abs(Math.sin(psi));
    this.n = (c * this.t.L + q * this.t.B) / 2;
    this.e = (q * this.t.L + c * this.t.B) / 2;
    return this;
  }
  // Leaves her course at the time t for a new one, so many radians off, at a new speed
  turnAway(t, by, kmh) {
    this.place(t);
    const [n, e] = this.at,
      p = this.psi,
      far = [2, 5, 10, 60].map((k, i) => [k * 90, p + by * [0.12, 0.45, 0.85, 1][i]]);
    this.before = { way: this.way, from: this.from, v: this.v, t0: this.t0 || 0, until: t, before: this.before };
    this.way = way([[n - Math.cos(p) * 180, e - Math.sin(p) * 180], [n, e], ...far.map(([d, a]) => [n + Math.cos(a) * d, e + Math.sin(a) * d])]);
    this.from = 180;
    this.v = kmh / 3.6;
    this.t0 = t;
  }
  // Where she will be so many seconds from now if she holds on
  ahead(secs) {
    return [this.at[0] + Math.cos(this.psi) * this.speed * secs, this.at[1] + Math.sin(this.psi) * this.speed * secs];
  }
  // A point on her deck: x metres ahead of her middle, y to starboard, up
  on(x, y = 0, up = 0) {
    const c = Math.cos(this.psi),
      s = Math.sin(this.psi);
    return [this.at[0] + c * x - s * y, this.at[1] + s * x + c * y, -up];
  }
}

export class Fleet {
  // Joins a battle and runs with it
  constructor(b) {
    this.b = b;
    this.ships = [];
    this.shells = [];
    this.flak = new Flak(b);
    this.crew = Object.fromEntries(['A', 'C'].map(side => [side, { side, pilot: '', type: 'dfw', t: TYPES.dfw, nest: true, balloon: true, ground: true, hitsMade: 0, kills: 0, pos: [0, 0, 0] }]));
    this.fuses = []; // shells on their way up
    b.fleet = this;
    const step = b.step;
    b.step = dt => {
      step.call(b, dt);
      this.step(dt);
    };
  }
  add(o) {
    const s = new Ship(o);
    s.id = this.ships.length;
    s.wait = 1 + this.b.rand() * 3;
    this.ships.push(s);
    return s;
  }
  // For a replay: the same ships, asked for any moment
  pose(t) {
    for (const s of this.ships) s.place(t);
  }
  strike(s, x = 0, by = null) {
    if (s.out) return;
    s.hit.push({ t: this.b.t, x });
    this.b.events.push({ kind: 'ship hit', ship: s.id, x, at: s.on(x * s.t.L, 0, 3), by, end: s.out });
  }
  // A heavy gun: the shell leaves now and comes down on `to` after `secs`
  heavy(from, to, secs, big = 1, what = '') {
    this.b.events.push({ kind: 'broadside', at: from, to, big });
    this.shells.push({ t: this.b.t + secs, to, big, what });
  }
  step(dt) {
    const b = this.b;
    for (const s of this.ships) {
      s.place(b.t);
      if (s.out && b.t - s.hit.at(-1).t > 20) continue;
      this.guns(s, dt);
    }
    for (const q of this.shells)
      if (b.t >= q.t) {
        q.done = true;
        b.events.push({ kind: 'heavy', at: [q.to[0], q.to[1], -ground(q.to[0], q.to[1])], big: q.big, what: q.what });
        this.fell?.(q);
      }
    this.shells = this.shells.filter(q => !q.done);
    for (const q of this.fuses) if (b.t >= q.t) this.flak.burst(q);
    this.fuses = this.fuses.filter(q => b.t < q.t);
  }
  guns(s, dt) {
    const b = this.b,
      r = b.rand,
      top = s.on(0, 0, 6),
      foes = b.planes.filter(p => p.side !== s.side && !p.out);
    if (!foes.length) return;
    let near = null,
      R = 1e9;
    for (const p of foes) {
      const d = dist(p.pos, top);
      if (d < R) [near, R] = [p, d];
    }
    // the gun that throws shells: one every few seconds, and wide of the mark at a machine that turns
    if (s.t.aa && (s.wait -= dt) <= 0) {
      s.wait = (3.4 + r() * 3.2) / s.t.aa;
      if (R < 4200 && near.alt > 120) {
        const T = 0.4 + R / 520,
          wide = 34 + R * 0.028,
          at = near.pos.map((k, i) => k + near.v[i] * T + (r() + r() - 1) * wide * (i === 2 ? 0.7 : 1));
        this.fuses.push({ t: b.t + T, at, p: near });
        b.events.push({ kind: 'deck gun', at: s.on(s.t.L * (r() < 0.5 ? 0.3 : -0.3), 0, 4), to: at });
      }
    }
    // machine guns, once somebody comes close
    if (s.t.mg && R < 750) {
      s.heat = (s.heat ?? 1.2) - dt;
      if (s.heat <= 0) {
        s.heat = r() < 0.1 ? 1 + r() * 2 : 0.13 / s.t.mg;
        const from = s.on(s.t.L * (r() - 0.5) * 0.6, 0, 6),
          T = R / 700,
          d = near.pos.map((k, i) => k + near.v[i] * T - from[i] - (i === 2 ? 4.9 * T * T : 0)),
          L = Math.hypot(...d) || 1;
        b.guns.shoot(from, d.map(k => (k / L) * 745 + (r() - 0.5) * 80), this.crew[s.side], r() < 0.4);
      }
    } else s.heat = 1.2;
  }
}

// A small airship of the coastal patrols: a bag of gas with a car under it. Counts as a balloon for the guns, and steams like a ship
export class Blimp {
  // at: [n, e, altitude]; psi: where she is heading
  constructor(at, psi, side) {
    this.home = [at[0], at[1]];
    this.pos = [at[0], at[1], -at[2]];
    this.psi = psi;
    this.want = psi;
    this.side = side;
    this.v = [0, 0, 0];
    this.nz = 1;
    this.phi = this.th = 0;
    this.name = 'Coastal airship';
    this.kmh = 72;
    this.burning = 0;
    this.hits = 0;
    this.balloon = this.free = true;
    this.model = 'coastal';
    this.L = 59.7;
    this.R = 7;
  }
  get out() {
    return this.burning > 0;
  }
  get alt() {
    return -this.pos[2];
  }
  // which way she points, as an aircraft would say it
  get q() {
    return [Math.cos(this.psi / 2), 0, 0, Math.sin(this.psi / 2)];
  }
  get speed() {
    return Math.hypot(...this.v);
  }
  local(p) {
    const n = p[0] - this.pos[0],
      e = p[1] - this.pos[1],
      c = Math.cos(this.psi),
      s = Math.sin(this.psi);
    return [n * c + e * s, -n * s + e * c, p[2] - this.pos[2]];
  }
  // ease: the level is generous to the player here as well, as with a balloon (battle.js)
  hit(p, rand, ease = 1) {
    const [x, y, z] = this.local(p),
      R = this.R * Math.min(1.6, Math.max(1, ease));
    if ((x / (this.L / 2)) ** 2 + (y / R) ** 2 + (z / R) ** 2 > 1 || this.burning > 8) return false;
    this.hits++;
    // it takes the gas time to mix with air; then any tracer will do (ESTIMATE)
    if (!this.burning && rand() < (0.005 + this.hits * 0.0014) * ease) this.burning = 0.01;
    return true;
  }
  step(dt) {
    const d = Math.atan2(Math.sin(this.want - this.psi), Math.cos(this.want - this.psi));
    if (!this.burning) this.psi += clamp(d, -0.09 * dt, 0.09 * dt);
    const u = (this.burning ? Math.max(0, 1 - this.burning / 6) : 1) * (this.kmh / 3.6);
    if (this.burning) this.burning += dt;
    const floor = -ground(this.pos[0], this.pos[1]);
    this.v = [Math.cos(this.psi) * u, Math.sin(this.psi) * u, this.burning > 1 && this.pos[2] < floor ? 5 + this.burning * 2.2 : 0];
    this.pos = this.pos.map((k, i) => k + this.v[i] * dt);
    this.pos[2] = Math.min(floor, this.pos[2]);
  }
}
