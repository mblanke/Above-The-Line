// Four short challenges that start in the air: waves of enemies, a run of balloons, a race down the Scarpe and a shoot at toy balloons.
// Rules only; no graphics here, so Node can fly them. The page, the scores and the board in the corner are arcade.js; the gates and the toy balloons are drawn by fairground.js.
// None of this is history: they are games, played with the same aircraft over the same ground. They are the same at every difficulty level, so that one score can be held against another.
import { Balloon, Battle, front, ground } from './battle.js';
import { air, clamp, dist } from './sim.js';
import { RIVERS } from './country.js';
import { Weather } from './weather.js';

const TAU = Math.PI * 2;
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

// medals: what gold, silver and bronze take, set from what a stand-in pilot manages (test/challenges.mjs). time: true when the score is a time, and less is better
export const CHALLENGES = {
  waves: {
    title: 'Last man up',
    mine: 'dr1',
    say: 'You, alone in a triplane, against one wave after another. You are patched up and rearmed between waves. How long can you last?',
    count: 'points',
    medals: [2500, 1200, 500],
  },
  balloons: {
    title: 'Balloon run',
    mine: 'camel',
    say: 'Six balloons behind the German lines. Burn them all against the clock, before the guns round them get you.',
    time: true,
    medals: [170, 215, 300],
  },
  race: {
    title: 'The Scarpe race',
    mine: 'se5a',
    say: 'Follow the river, low and flat out, between the balloons and under the flags. A gate you miss costs three seconds.',
    time: true,
    medals: [116, 124, 140],
  },
  gunnery: {
    title: 'Toy balloons',
    mine: 'd7',
    say: 'Ninety seconds, all the rounds you like, and strings of toy balloons. Burst them without letting a string go, and each is worth more.',
    count: 'points',
    medals: [1000, 500, 200],
  },
};
export const MEDALS = ['Gold', 'Silver', 'Bronze'];

// 0 gold, 1 silver, 2 bronze, 3 nothing
export const medalOf = (id, score) => {
  const C = CHALLENGES[id];
  if (score == null) return 3;
  const i = C.medals.findIndex(m => (C.time ? score <= m : score >= m));
  return i < 0 ? 3 : i;
};
export const better = (id, a, b) => a != null && (b == null || (CHALLENGES[id].time ? a < b : a > b));
// 83.4 is 1:23.4
export const clock = s => {
  const k = Math.max(0, Math.round(s * 10));
  return `${Math.floor(k / 600)}:${String(Math.floor((k % 600) / 10)).padStart(2, '0')}.${k % 10}`;
};
export const told = (id, score) =>
  score == null ? 'None yet' : CHALLENGES[id].time ? clock(score) : `${score.toLocaleString('en-GB')} points`;

// ---------- the course down the river ----------
export const GATE = { half: 30, top: 46, late: 3 };
const EVERY = 430;
export function course(from = -17300, to = -10900) {
  const river = RIVERS.find(r => r.name === 'Scarpe') || RIVERS[0];
  const fine = [];
  for (let i = 1; i < river.p.length; i++) {
    const [a, b] = [river.p[i - 1], river.p[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40));
    for (let k = 0; k < n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  // the bends are eased until an aeroplane can fly them
  const reach = 9,
    line = fine.map((_, i) => {
      const l = fine.slice(Math.max(0, i - reach), i + reach + 1);
      return [l.reduce((s, p) => s + p[0], 0) / l.length, l.reduce((s, p) => s + p[1], 0) / l.length];
    });
  const gates = [];
  let far = EVERY;
  for (let i = 1; i < line.length - 1; i++) {
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
    if (b[1] < from || b[1] > to) continue;
    far += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (far < EVERY) continue;
    far = 0;
    gates.push({ n: b[0], e: b[1], psi: Math.atan2(c[1] - a[1], c[0] - a[0]), passed: null, ok: false });
  }
  return gates;
}

class Challenge {
  constructor(id, { best = null, rand = Math.random } = {}) {
    this.arcade = id;
    this.C = CHALLENGES[id];
    this.best = best;
    this.rand = rand;
    this.score = null;
    this.order = '';
    this.board = { big: '', small: '' };
    this.def = { hour: 'noon', weather: 'clear', foes: [], toys: { gates: [], balls: [] } };
    const b = (this.b = new Battle(rand));
    air.wind = [0, 0];
    b.open = b.met = true;
    b.flak = () => {};
  }
  get foesLeft() {
    return this.b.planes.filter(p => p.side !== this.me.side && !p.out && !p.left);
  }
  begin(at, heading, kmh = 170) {
    this.me = this.b.add({ type: this.C.mine, side: this.side, player: true, pilot: 'You', at, heading, kmh });
    this.me.frail = 0.6;
    this.b.weather ||= new Weather(this.def);
  }
  word(text, s = 2.5) {
    this.b.events.push({ kind: 'word', text, s });
  }
  // Guns never jam here, and there is always another belt
  serve(full) {
    const m = this.me;
    m.jam = 0;
    m.heat = Math.min(m.heat, 0.5);
    if (full || m.rounds < 60) m.rounds = m.t.rounds;
  }
  end(score, head, text) {
    if (this.over) return;
    this.over = { head, text };
    this.score = score;
    this.wait = 0;
  }
  step(dt) {
    const b = this.b,
      m = this.me;
    b.step(dt);
    this.serve();
    if (!this.over) {
      if (m.out) this.fallen();
      else this.play(dt);
    }
    if (this.over && (this.wait += dt) > (m.crashed ? 2 : m.out ? 12 : 2.5)) this.done = true;
  }
  fallen() {
    this.end(null, 'Out of the running', `${this.me.cause || 'You came down'}. Nobody counts a run that ends in a field.`);
  }
  report() {
    return { head: this.over?.head || '', text: this.over?.text || '', rows: this.tally?.() || [], label: 'Other challenges' };
  }
}

// ---------- one wave after another ----------
const LADDER = ['dh2', 'nieuport', 'triplane', 'camel', 'se5a'];
export const wave = k => {
  const n = Math.min(6, 1 + Math.floor(k / 2)),
    top = LADDER[Math.min(LADDER.length - 1, Math.floor((k - 1) / 2))];
  return { n, type: top, skill: Math.min(0.95, 0.15 + 0.08 * k), worth: 100 + 20 * (k - 1) };
};
const PATIENCE = 50; // seconds before the next wave comes, whatever is left of the last
class Waves extends Challenge {
  constructor(o) {
    super('waves', o);
    this.side = 'C';
    this.late = true;
    this.def.hour = 'evening';
    this.points = this.down = this.k = 0;
    this.next = 1.5;
    this.def.foes = [1, 2, 3, 4, 5, 6].flatMap(k => Array.from({ length: wave(k).n }, () => [wave(k).type]));
    const n = -2500,
      e = front(n) + 1500,
      all = this.b.foes;
    this.b.foes = function (a) {
      return all.call(this, a).filter(q => !q.left);
    };
    this.begin([n, e, 1300], -Math.PI / 2);
    this.me.punch = 2.5;
    // One who is badly hit goes down at once, burning, instead of gliding for his lines for minutes
    const guns = this.b.guns,
      hurt = guns.damage;
    guns.damage = (a, body, x, by) => {
      const zone = hurt.call(guns, a, body, x, by),
        h = a.hp;
      if (by === this.me && a.side === 'A' && !a.out && Math.min(h.engine, h.fuel, h.controls, h.spar) < 0.3) {
        a.fire ||= 0.01;
        a.kill('Went down in flames');
      }
      return zone;
    };
    this.opening = 'Alone up here. Not for long.';
  }
  come() {
    const W = (this.W = wave(++this.k)),
      m = this.me,
      way = m.psi + (this.rand() - 0.5) * 0.7,
      r = [Math.cos(way), Math.sin(way)];
    this.since = this.b.t;
    this.men = (this.men || []).filter(a => !a.counted);
    let lead = null;
    for (let i = 0; i < W.n; i++) {
      const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 55,
        far = 1050 + 45 * i;
      const a = this.b.add({
        type: W.type,
        side: 'A',
        pilot: '',
        skill: clamp(W.skill - i * 0.04, 0.1, 1),
        at: [
          m.pos[0] + r[0] * far - r[1] * side,
          m.pos[1] + r[1] * far + r[0] * side,
          Math.max(m.alt + 120, ground(m.pos[0], m.pos[1]) + 600),
        ],
        heading: way + Math.PI,
        lead,
        slot: [-45 * i, side, -8],
        sees: 9e3,
        kmh: 155,
      });
      lead ||= a;
      a.worth = W.worth;
      a.since = this.b.t;
      this.men.push(a);
    }
    // each wave dares a little more, and the bullets count a little more
    this.b.gang = Math.min(4, 1 + Math.floor(this.k / 2));
    m.frail = 0.5 + 0.2 * this.k;
    this.word(`Wave ${this.k}: ${NUM[W.n].toLowerCase()} ${W.n > 1 ? 'of them' : 'man'}, ahead of you`, 3.5);
  }
  play(dt) {
    const m = this.me;
    if (this.men) {
      for (const a of this.men) {
        a.brain.seen?.set(m, this.b.t);
        if (a.counted) continue;
        if (a.out) {
          a.counted = true;
          if (a.creditTo !== m && a.lastHit !== m) continue;
          this.down++;
          // quick work is worth up to half as much again
          const got = Math.round((a.worth * (1 + 0.5 * clamp(1 - (this.b.t - a.since) / 60, 0, 1))) / 10) * 10;
          this.points += got;
          this.gain = { n: got, t: this.b.t };
        } else if (a.brain.quit && dist(a.pos, m.pos) > 700) {
          a.counted = a.left = true;
          const got = a.worth / 2;
          this.points += got;
          this.gain = { n: got, t: this.b.t };
          this.word('One has run for home. Half marks.', 2.5);
        }
      }
      if (this.men.every(a => a.counted)) {
        this.men = null;
        this.next = 5;
        const got = 50 * this.k;
        this.points += got;
        this.gain = { n: got, t: this.b.t };
        this.word(`Wave ${this.k} beaten. Patched up and rearmed.`, 3.5);
        for (const k of ['pilot', 'engine', 'fuel', 'controls', 'spar']) m.hp[k] = Math.min(1, Math.max(m.hp[k], 0) + 0.5);
        m.fire = 0;
        m.lean *= 0.4;
        this.serve(true);
      } else if (this.b.t - this.since > PATIENCE) this.come(); // they do not wait for you to finish
    } else if ((this.next -= dt) <= 0) this.come();
    this.order = this.men ? `Wave ${this.k}: ${this.men.filter(a => !a.counted).length} left` : this.k ? 'Another wave is coming' : '';
    this.board = { big: this.points.toLocaleString('en-GB'), small: `Wave ${Math.max(1, this.k)}` };
  }
  fallen() {
    const k = this.k - 1;
    this.end(
      this.points,
      k > 0 ? `${NUM[k] || k} ${k === 1 ? 'wave' : 'waves'} beaten` : 'The first one got you',
      `Then ${this.me.lastHit?.t?.name ? `a ${this.me.lastHit.t.name}` : 'the ground'} ended it. Up again?`,
    );
  }
  tally() {
    return [['Waves beaten', String(Math.max(0, this.k - (this.men ? 1 : 0)))]];
  }
}

// ---------- six balloons ----------
const STRUNG = 6;
class Quickfire extends Balloon {
  // in a game nobody wants to pour three hundred rounds into one bag
  hit(p, rand) {
    const was = this.burning;
    if (!super.hit(p, rand)) return false;
    if (!was && !this.burning && rand() < 0.03 + this.hits * 0.006) this.burning = 0.01;
    return true;
  }
  // wound down, but never so low that you would have to follow it into the trees
  step(dt) {
    super.step(dt);
    if (!this.burning) this.pos[2] = Math.min(this.pos[2], -ground(...this.home) - 170);
  }
}
class Burning extends Challenge {
  constructor(o) {
    super('balloons', o);
    this.side = 'A';
    this.def.hour = 'morning';
    const n0 = 1500,
      b = this.b;
    delete b.flak;
    b.archie = 4;
    for (let i = 0; i < STRUNG; i++) {
      const n = n0 - i * 1050,
        e = front(n) + (i % 2 ? 3300 : 2500);
      b.balloons.push(new Quickfire(n, e, ground(n, e) + 520 + (i % 3) * 90, 'C'));
    }
    const [n, e] = b.balloons[0].home;
    this.begin([n + 900, e - 1300, ground(n, e) + 850], Math.atan2(1300, -900));
    this.opening = 'Six balloons to burn. The clock is running.';
  }
  play() {
    const left = this.b.balloons.filter(q => !q.out),
      m = this.me;
    const n = left.length,
      t = this.b.t;
    if (n < (this.had ?? STRUNG)) {
      this.splits = [...(this.splits || []), t];
      this.gain = { text: this.best?.splits ? this.pace(this.splits.length - 1, t) : `${NUM[n]} left`, t };
    }
    this.had = n;
    this.target = left.length ? left.reduce((a, q) => (dist(q.pos, m.pos) < dist(a.pos, m.pos) ? q : a)).pos : null;
    this.order = n ? `Balloons left: ${n}` : '';
    this.board = { big: clock(t), small: `${STRUNG - n} of ${STRUNG} burnt` };
    if (!n) this.end(t, 'All six alight', `${clock(t)} from the first dive to the last fire.`);
  }
  pace(i, t) {
    return ahead(t - this.best.splits[i]);
  }
  fallen() {
    const n = STRUNG - (this.had ?? STRUNG);
    this.end(
      null,
      n ? `${NUM[n]} of six` : 'They got you first',
      `${this.me.cause || 'You came down'}. It only counts with all six burnt.`,
    );
  }
  tally() {
    return [['Balloons burnt', `${STRUNG - (this.had ?? STRUNG)} of ${STRUNG}`]];
  }
}
// How you stand against your own best
const ahead = d => (Math.abs(d) < 0.05 ? 'Level' : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`);

// ---------- down the river ----------
class Race extends Challenge {
  constructor(o) {
    super('race', o);
    this.side = 'A';
    this.gates = this.def.toys.gates = course();
    this.i = 0;
    this.missed = 0;
    this.splits = [];
    this.level();
    const g = this.gates[0],
      back = 650,
      n = g.n - Math.cos(g.psi) * back,
      e = g.e - Math.sin(g.psi) * back;
    this.begin([n, e, Math.max(ground(n, e), ground(g.n, g.e)) + 55], g.psi, 190);
    this.opening = 'Under the flags. The clock starts at gate one.';
  }
  // the measured ground may arrive late: gates still ahead are stood on it again
  level() {
    for (let i = this.i; i < this.gates.length; i++) {
      const g = this.gates[i];
      g.base = ground(g.n, g.e);
    }
  }
  play(dt) {
    const m = this.me,
      t = this.b.t,
      g = this.gates[this.i];
    if ((this.look = (this.look || 0) - dt) < 0) {
      this.look = 1;
      this.level();
    }
    const c = Math.cos(g.psi),
      s = Math.sin(g.psi),
      x = m.pos[0] - g.n,
      y = m.pos[1] - g.e,
      along = x * c + y * s,
      side = -x * s + y * c;
    if (along >= 0) {
      const high = m.alt - g.base,
        ok = Math.abs(side) < GATE.half + 2 && high < GATE.top + 2;
      g.passed = t;
      g.ok = ok;
      if (this.i === 0) this.t0 = t;
      if (!ok) {
        this.missed++;
        this.word(
          high >= GATE.top + 2 && Math.abs(side) < GATE.half + 2 ? 'Over the flags! Three seconds.' : 'Outside the gate! Three seconds.',
          2,
        );
      }
      this.b.events.push({ kind: ok ? 'gate' : 'wide', at: [...m.pos] });
      const now = this.time;
      this.splits.push(now);
      if (this.i)
        this.gain = { text: this.best?.splits?.[this.i] != null ? ahead(now - this.best.splits[this.i]) : clock(now), t, bad: !ok };
      this.i++;
    }
    const n = this.gates.length;
    this.board = { big: clock(this.time), small: `Gate ${Math.min(this.i + 1, n)} of ${n}${this.missed ? `, ${this.missed} missed` : ''}` };
    if (this.i === n) {
      this.target = null;
      this.order = '';
      return this.end(
        this.time,
        this.missed ? 'Home, by the long way' : 'A clean run',
        this.missed
          ? `${NUM[this.missed] || this.missed} missed, and ${this.missed * GATE.late} seconds added.`
          : `Every gate, in ${clock(this.time)}.`,
      );
    }
    const q = this.gates[this.i];
    this.target = [q.n, q.e, -(q.base + GATE.top - 12)];
    this.close = dist(this.target, m.pos) < 170;
    this.order = this.i ? 'Next gate' : 'Start';
  }
  get time() {
    return this.t0 == null ? 0 : this.b.t - this.t0 + this.missed * GATE.late;
  }
  tally() {
    return [['Gates', `${this.i - this.missed} of ${this.gates.length}`]];
  }
}

// ---------- toy balloons ----------
export const BALL = { r: 2.4, near: 4.2, secs: 90, rise: 1.3 };
class Gunnery extends Challenge {
  constructor(o) {
    super('gunnery', o);
    this.side = 'C';
    this.balls = this.def.toys.balls;
    this.points = this.burst = 0;
    this.run = 1;
    this.strings = 0;
    const n = -1500,
      e = front(n) + 6500;
    this.begin([n, e, ground(n, e) + 700], 0.6);
    this.release();
    this.opening = 'Ninety seconds. Shoot the balloons.';
  }
  release() {
    const m = this.me,
      t = this.b.t,
      kind = this.strings++ % 4,
      way = m.psi + clamp(m.phi, -1, 1) * 0.5 + (this.rand() - 0.5) * 0.5,
      far = 480,
      low = ground(m.pos[0], m.pos[1]) + 260,
      alt = Math.max(low, m.alt + (this.rand() - 0.5) * 60),
      at = [m.pos[0] + Math.cos(way) * far, m.pos[1] + Math.sin(way) * far],
      right = [-Math.sin(way), Math.cos(way)],
      on = [Math.cos(way), Math.sin(way)];
    for (let i = 0; i < 6; i++) {
      const k = i - 2.5,
        // a row to fly along, a rank across, a ladder, and a ring
        [f, r, u] = [
          [i * 75, 0, i * 5],
          [i * 45, k * 34, 0],
          [i * 60, (i % 2 ? 1 : -1) * 16, k * 9],
          [i * 30, Math.cos((i / 6) * TAU) * 34, Math.sin((i / 6) * TAU) * 24],
        ][kind];
      this.balls.push({
        n: at[0] + on[0] * f + right[0] * r,
        e: at[1] + on[1] * f + right[1] * r,
        alt: alt + u,
        from: t,
        popped: null,
        gone: null,
        gold: i === 5,
      });
    }
  }
  play() {
    const b = this.b,
      m = this.me,
      t = b.t,
      out = this.balls.filter(q => q.popped === null && q.gone === null);
    for (const q of out) {
      const p = where(q, t);
      if (dist(p, m.pos) < BALL.near + 2) {
        q.popped = t;
        b.events.push({ kind: 'pop', at: p, gold: q.gold });
        this.word('Flown into: no points. Shoot them.', 1.5);
        continue;
      }
      for (const s of b.guns.list) {
        if (s.by !== m || s.life <= 0) continue;
        const a = s.p,
          v = s.v,
          d = a.map((k, i) => p[i] - k),
          vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2],
          u = clamp((d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / vv, -1 / 120, 0);
        if (Math.hypot(...d.map((k, i) => k - v[i] * u)) > BALL.near) continue;
        s.life = 0;
        m.hitsMade++;
        q.popped = t;
        this.burst++;
        const got = (q.gold ? 30 : 10) * this.run;
        this.points += got;
        this.gain = { n: got, t };
        b.events.push({ kind: 'pop', at: p, gold: q.gold });
        break;
      }
    }
    const up = this.balls.filter(q => q.popped === null && q.gone === null),
      since = this.balls.at(-1).from;
    if (!up.length) {
      if (this.balls.slice(-6).every(q => q.popped !== null)) {
        this.run = Math.min(6, this.run + 1);
        this.word(`The whole string. Now each counts ${this.run} times.`, 1.8);
      }
      this.release();
    } else if (t - since > 13 || (t - since > 3 && up.every(q => m.local(where(q, t))[0] < -40))) {
      for (const q of up) q.gone = t;
      if (this.run > 1) this.word('Some got away. Back to single points.', 1.8);
      this.run = 1;
      this.release();
    }
    const near = this.balls.filter(q => q.popped === null && q.gone === null).map(q => where(q, t));
    this.target = near.length ? near.reduce((a, p) => (dist(p, m.pos) < dist(a, m.pos) ? p : a)) : null;
    this.close = !!this.target && dist(this.target, m.pos) < 350; // near enough to see which: no marker over it
    const left = BALL.secs - t;
    this.order = this.run > 1 ? `Each counts ${this.run} times` : 'Burst the whole string';
    this.board = { big: this.points.toLocaleString('en-GB'), small: `${Math.max(0, Math.ceil(left))} seconds left` };
    if (left <= 0) {
      this.target = null;
      this.order = '';
      this.end(this.points, 'Time!', `${this.burst} burst in ninety seconds.`);
    }
  }
  fallen() {
    this.end(this.points, 'Down before the bell', `${this.burst} burst before you hit the ground. They still count.`);
  }
  tally() {
    return [['Toy balloons', String(this.burst)]];
  }
}
// Where a toy balloon is at a moment: it rises slowly and sways
export const where = (q, t) => [q.n + Math.sin(t * 0.8 + q.e) * 1.2, q.e, -(q.alt + (t - q.from) * BALL.rise)];

const MAKE = { waves: Waves, balloons: Burning, race: Race, gunnery: Gunnery };
export const challenge = (id, o) => new MAKE[id](o);
