// What two games flying together say to each other. No graphics and no network here: bytes go in and out, so Node can test it with a bad line.
//
// Two kinds of thing go over. Where every aircraft is, thirty times a second: only the newest counts, and a lost one is never sent again.
// And words, such as "you were hit": each arrives once and in order, sent again until the other side has it.
// Nothing that arrives is trusted. The friend's game may be older, broken or altered: every number is checked here before the fight sees it, and what does not fit is dropped
import { MACHINES, HEIGHTS, HOURS, PLACES, SKILLS, STARTS, WEATHERS } from './fight.js';
import { TYPES, clamp } from './sim.js';
import { SIZE } from './country.js';
import { clean } from './named.js';

export const PROTOCOL = 1, // both games must have the same one: add 1 whenever anything here, or how the fight is laid out, changes
  BIG = 1200, // bytes in a packet, the same as in App/shell/wire.cjs
  WORD = 700,
  MOST = 14; // aircraft in a shared fight, so that all fit in one packet
const HEAD = 15;

// ---------- the line ----------
// now: this computer's clock in milliseconds. The host's clock is the clock of the fight
export class Line {
  constructor({ send, hear, sky = () => {}, host, now = () => performance.now() }) {
    Object.assign(this, { send, hear, sky, host, read: now });
    this.zero = now() - 1000; // so that 0 can mean "nothing heard yet"
    this.out = []; // words not yet known to have arrived: { n, bytes, at }
    this.next = 0;
    this.want = 0; // the number of the next word expected
    this.early = new Map();
    this.theirs = 0;
    this.got = 0;
    this.trips = [];
    this.rtt = 120;
    this.offset = null;
    this.last = -1e9;
    this.dead = false;
  }
  now() {
    return this.read() - this.zero;
  }
  // The clock both share, in seconds. Null until the other side has answered
  get time() {
    return this.host ? this.now() / 1000 : this.offset === null ? null : (this.now() + this.offset) / 1000;
  }
  say(word) {
    const bytes = new TextEncoder().encode(JSON.stringify(word));
    if (bytes.length > WORD) throw new Error('too long to say: ' + word.k);
    if (this.out.length > 600) this.dead = true; // the other side has taken nothing for a long time
    else this.out.push({ n: this.next++, bytes, at: -1e9 });
  }
  // Call it often. sky: the bytes from packSky, or nothing. Sends only when there is a reason to
  pump(sky = null) {
    const t = this.now(),
      again = Math.max(60, this.rtt * 1.3),
      due = this.out.filter((w, i) => i < 200 && t - w.at > again);
    if (!sky && !due.length && t - this.last < 100) return;
    const v = new DataView(new ArrayBuffer(BIG)),
      room = BIG - HEAD - (sky?.length || 0);
    let i = HEAD,
      n = 0;
    for (const w of due) {
      if (i - HEAD + w.bytes.length + 6 > room || n === 255) break;
      v.setUint32(i, w.n);
      v.setUint16(i + 4, w.bytes.length);
      new Uint8Array(v.buffer).set(w.bytes, i + 6);
      i += 6 + w.bytes.length;
      w.at = t;
      n++;
    }
    v.setUint32(0, t);
    v.setUint32(4, this.theirs);
    v.setUint16(8, Math.min(65535, t - this.got));
    v.setUint32(10, this.want);
    v.setUint8(14, n);
    if (sky) {
      new Uint8Array(v.buffer).set(sky, i);
      i += sky.length;
    }
    this.last = t;
    this.send(new Uint8Array(v.buffer, 0, i));
  }
  take(bytes) {
    if (bytes.length < HEAD || bytes.length > BIG) return;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      t = this.now(),
      sent = v.getUint32(0),
      echo = v.getUint32(4),
      held = v.getUint16(8),
      ack = v.getUint32(10);
    if (sent > this.theirs) {
      this.theirs = sent;
      this.got = t;
    }
    if (echo && held < 60000) this.clock(t, sent, t - echo - held);
    if (ack <= this.next) while (this.out.length && this.out[0].n < ack) this.out.shift();
    let i = HEAD;
    for (let k = v.getUint8(14); k > 0; k--) {
      if (i + 6 > bytes.length) return;
      const n = v.getUint32(i),
        long = v.getUint16(i + 4);
      i += 6;
      if (i + long > bytes.length) return;
      if (n >= this.want && n < this.want + 300 && !this.early.has(n)) this.early.set(n, bytes.slice(i, i + long));
      i += long;
    }
    while (this.early.has(this.want)) {
      const w = this.early.get(this.want);
      this.early.delete(this.want++);
      let word = null;
      try {
        word = JSON.parse(new TextDecoder().decode(w));
      } catch {
        /* not a word */
      }
      if (word && typeof word === 'object' && !Array.isArray(word)) this.hear(word);
    }
    if (i < bytes.length) this.sky(bytes.subarray(i));
  }
  // How far their clock is from ours. The quickest answer of the last ten seconds is the best measure
  clock(t, sent, rtt) {
    if (rtt < 0 || rtt > 5000) return;
    this.trips = this.trips.filter(q => t - q.t < 10000 && this.trips.length < 400);
    this.trips.push({ t, rtt, off: sent + rtt / 2 - t });
    const best = this.trips.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    this.rtt += (rtt - this.rtt) * 0.1;
    this.offset = best.off;
  }
}

// ---------- the sky ----------
const REC = 56,
  F = { dead: 1, crashed: 2, landed: 4, battered: 8, left: 16, right: 32, dry: 64, gun: 128, top: 256, aim: 512, away: 1024, rear: 2048 }, // left and right: the wing that has gone
  HOW = ['fold', 'lower', 'cut'];
// Why an aircraft was lost goes over as a number, never as words from the other computer
export const CAUSES = [
  'Shot down',
  'Fuel tank set alight',
  'Pilot shot',
  'Burned in the air',
  'The wings folded under the load',
  'The lower wing tore off in the dive',
  'The wings came off in the dive',
  'Collided in the air',
  'Engine gone, landed in a field',
  'Landed in a field',
  'Out of petrol, hit the ground',
  'Engine out, hit the ground',
  'Flew into the ground',
  'Came down in the water',
  'Crashed, and pulled alive from the wreck',
];
const why = text => Math.max(0, CAUSES.findIndex(c => text && text.startsWith(c)));
const i16 = x => clamp(Math.round(x), -32767, 32767),
  i8 = x => clamp(Math.round(x), -127, 127),
  u8 = x => clamp(Math.round(x), 0, 255);

// planes: every aircraft of the fight; mine: which of them this game flies; t: the shared clock
export function packSky(planes, mine, t) {
  const l = planes.map((a, i) => [a, i]).filter(([a]) => mine(a)),
    v = new DataView(new ArrayBuffer(6 + l.length * REC));
  v.setUint8(0, 1);
  v.setUint32(1, Math.max(0, t * 1000));
  v.setUint8(5, l.length);
  let o = 6;
  for (const [a, i] of l) {
    const g = a.top,
      firing = a.trigger && !a.dead && !a.landed,
      main = firing && !a.jam && !a.reload && a.rounds > 0,
      top = firing && g && !g.reload && g.rounds > 0;
    let f = 0;
    for (const [k, on] of Object.entries({
      dead: a.dead,
      crashed: a.crashed,
      landed: a.landed,
      battered: a.battered,
      left: a.broken < 0,
      right: a.broken > 0,
      dry: a.dry,
      gun: main,
      top,
      aim: a.aim,
      away: a.left,
      rear: a.mark && !a.out && a.gt < 0.2,
    }))
      if (on) f |= F[k];
    v.setUint8(o, i);
    v.setUint16(o + 1, f);
    for (let k = 0; k < 3; k++) {
      v.setInt32(o + 3 + k * 4, Math.round(a.pos[k] * 100));
      v.setInt16(o + 23 + k * 2, i16(a.v[k] * 100));
      v.setInt16(o + 29 + k * 2, i16(a.w[k] * 5000));
      v.setInt8(o + 52 + k, i8((a.aim?.[k] || 0) * 127));
    }
    for (let k = 0; k < 4; k++) v.setInt16(o + 15 + k * 2, i16(a.q[k] * 32767));
    v.setInt8(o + 35, i8(a.surf.a * 100));
    v.setInt8(o + 36, i8(a.surf.e * 100));
    v.setInt8(o + 37, i8(a.surf.r * 100));
    v.setUint8(o + 38, u8(a.throttle * 255));
    v.setUint8(o + 39, u8(a.rpm / 10));
    ['engine', 'fuel', 'pilot', 'spar', 'controls'].forEach((k, n) => v.setUint8(o + 40 + n, u8(a.hp[k] * 255)));
    v.setUint8(o + 45, a.fire ? clamp(Math.round(a.fire * 10), 1, 255) : 0);
    v.setUint8(o + 46, u8(a.stress * 100));
    v.setInt8(o + 47, i8(a.nz * 10));
    v.setUint16(o + 48, clamp(a.rounds, 0, 65535));
    v.setUint8(o + 50, a.out ? why(a.cause) + 1 + 32 * Math.max(0, HOW.indexOf(a.how)) : 0);
    v.setUint8(o + 51, a.downedBy ? planes.indexOf(a.downedBy) + 1 : 0);
    v.setUint8(o + 55, u8(a.drums));
    o += REC;
  }
  return new Uint8Array(v.buffer);
}
// { t, planes: [record] }, or null. A record that cannot be true is left out; the rest are kept
export function readSky(bytes) {
  if (bytes.length < 6 || bytes[0] !== 1) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    n = v.getUint8(5),
    planes = [];
  if (n > MOST || bytes.length !== 6 + n * REC) return null;
  for (let o = 6; o < bytes.length; o += REC) {
    const f = v.getUint16(o + 1),
      three = (at, size, scale) => [0, 1, 2].map(k => (size === 4 ? v.getInt32(at + k * 4) : size === 2 ? v.getInt16(at + k * 2) : v.getInt8(at + k)) / scale),
      pos = three(o + 3, 4, 100),
      q = [0, 1, 2, 3].map(k => v.getInt16(o + 15 + k * 2) / 32767),
      long = Math.hypot(...q),
      on = k => (f & F[k]) !== 0,
      aim = three(o + 52, 1, 127),
      end = v.getUint8(o + 50);
    if (Math.abs(pos[0]) > SIZE || Math.abs(pos[1]) > SIZE || pos[2] > 200 || pos[2] < -12000 || long < 0.5) continue;
    planes.push({
      i: v.getUint8(o),
      pos,
      q: q.map(k => k / long),
      v: three(o + 23, 2, 100),
      w: three(o + 29, 2, 5000),
      surf: { a: v.getInt8(o + 35) / 100, e: v.getInt8(o + 36) / 100, r: v.getInt8(o + 37) / 100 },
      throttle: v.getUint8(o + 38) / 255,
      rpm: v.getUint8(o + 39) * 10,
      hp: Object.fromEntries(['engine', 'fuel', 'pilot', 'spar', 'controls'].map((k, n) => [k, v.getUint8(o + 40 + n) / 255])),
      fire: v.getUint8(o + 45) / 10,
      stress: v.getUint8(o + 46) / 100,
      nz: v.getInt8(o + 47) / 10,
      rounds: v.getUint16(o + 48),
      drums: v.getUint8(o + 55),
      cause: end ? CAUSES[(end - 1) % 32] || CAUSES[0] : '',
      how: HOW[Math.floor((end - 1) / 32)] || 'fold',
      by: v.getUint8(o + 51) - 1,
      dead: on('dead'),
      crashed: on('crashed'),
      landed: on('landed'),
      battered: on('battered'),
      broken: on('left') ? -1 : on('right') ? 1 : 0,
      dry: on('dry'),
      gun: on('gun'),
      top: on('top'),
      away: on('away'),
      rear: on('rear'),
      aim: on('aim') && Math.hypot(...aim) > 0.5 ? aim : null,
    });
  }
  return { t: v.getUint32(1) / 1000, planes };
}

// ---------- the words ----------
const has = (list, v) => list.some(q => q[0] === v);
const num = (x, a, b, or = a) => (typeof x === 'number' && Number.isFinite(x) ? clamp(x, a, b) : or);
const whole = (x, a, b) => Math.round(num(x, a, b));
const three = (l, most) => (Array.isArray(l) && l.length === 3 && l.every(k => typeof k === 'number' && Math.abs(k) <= most) ? l : null);

// What one of you may fly: a gun of his own in front and nobody behind him
export const FLYABLE = Object.keys(MACHINES).filter(t => TYPES[t].rounds && !TYPES[t].gunner);
export const FOES = Object.keys(MACHINES);
export const MODES = [
  ['together', 'Together'],
  ['against', 'Against each other'],
];
export const EVEN = { mode: 'together', foe: 'albatros_d3', foes: 3, skill: '.6', mates: 0, place: 'Arras', height: '1300', start: 'even', hour: 'noon', weather: 'cloud' };
// Whatever came over the line or was saved, as a fight that can be flown
export function tidy(p) {
  const q = { ...EVEN };
  if (!p || typeof p !== 'object') return q;
  for (const [k, list] of [
    ['mode', MODES],
    ['skill', SKILLS],
    ['place', PLACES],
    ['height', HEIGHTS],
    ['start', STARTS],
    ['hour', HOURS],
    ['weather', WEATHERS],
  ])
    if (has(list, p[k])) q[k] = p[k];
  if (FOES.includes(p.foe)) q.foe = p.foe;
  q.foes = whole(p.foes ?? q.foes, 1, 8);
  q.mates = whole(p.mates ?? q.mates, 0, 3);
  return q;
}
export const machine = t => (FLYABLE.includes(t) ? t : 'camel');
// A word from the other side with everything in it checked, or null. Each kind has its own shape here; a kind that is not here does not exist
const WORDS = {
  me: w => ({ protocol: whole(w.protocol, 0, 1e6), name: clean(w.name) || 'Your friend', mine: machine(w.mine) }),
  plan: w => ({ plan: tidy(w.plan) }),
  start: w => ({ id: whole(w.id, 1, 1e9), seed: whole(w.seed, 0, 2 ** 31), plan: tidy(w.plan), host: machine(w.host), guest: machine(w.guest) }),
  busy: w => ({ id: whole(w.id, 1, 1e9) }),
  here: w => ({ id: whole(w.id, 1, 1e9), sum: whole(w.sum, 0, 2 ** 32) }),
  go: w => ({ id: whole(w.id, 1, 1e9), at: num(w.at, 0, 1e7) }),
  hold: w => ({ id: whole(w.id, 1, 1e9), on: w.on === true }),
  quit: w => ({ id: whole(w.id, 1, 1e9) }),
  over: w => ({ id: whole(w.id, 1, 1e9), won: ['host', 'guest', 'both', 'none'].includes(w.won) ? w.won : 'none' }),
  hit: w => {
    const u = three(w.u, 60),
      v = three(w.v, 60);
    return u && v ? { id: whole(w.id, 1, 1e9), a: whole(w.a, 0, 255), by: whole(w.by, 0, 255), body: w.body === true, x: num(w.x, -5, 2, 0), u, v } : null;
  },
};
export function readWord(w) {
  const k = w?.k;
  if (typeof k !== 'string' || !Object.hasOwn(WORDS, k)) return null;
  const q = WORDS[k](w);
  return q && { k, ...q };
}
