// How a pilot fights, on top of the flying in sim.js: what he sees, when he attacks, when he leaves, and how the aces differ.
// He uses the same controls, engine and guns as you, and he can only fight what he has noticed.
// The habits of named men come from the sources beside them. Every number is an ESTIMATE that turns the habit into flying.
import { Pilot, TYPES, G, bite, clamp, dist } from './sim.js';
import { TURN } from './region.js';

export const HABITS = {
  height: .4,       // how much he wants to be above before he starts, 0 to 1
  close: 400,       // he holds his fire until this near, in metres. Only the aces do better than fire when it looks right
  loyal: .5,        // how much a friend in trouble matters to him
  eyes: 1,          // how quickly he notices things
  leaves: 0,        // breaks off when he has lost the advantage
  feint: 0,         // plays dead when somebody is on his tail
  stays: 0,         // will not leave a fight, whatever the odds
};
const BATTLE_FLYER = ['Richthofen, The Red Battle Flyer', 'https://www.gutenberg.org/ebooks/41159'], SCOTT = ['Scott, Sixty Squadron R.A.F. (1920)', 'https://www.gutenberg.org/files/47416/old/47416-h/47416-h.htm'];
export const ACES = {
  // "Opens fire at 50 yards" (C. G. Grey's preface). His own notes on air combat have the leader dive out of the sun
  Richthofen: { habits: { height: 1, close: 95, loyal: .7, eyes: 1.6, leaves: .5 }, tag: 'reconstructed', src: [BATTLE_FLYER, ['Richthofen, My experiences in air combat', 'https://www.pressreader.com/uk/iron-cross/20210331/281621013123068']] },
  // "He does not know how to run away." Plays dead when beaten, then climbs back above
  'Lothar v. Richthofen': { habits: { height: 0, close: 190, loyal: .3, eyes: 1.1, feint: 1, stays: 1 }, tag: 'reconstructed', src: [['Richthofen, The Red Battle Flyer, on his brother', 'https://www.wtj.com/archives/richthofen/richthofen_13a.htm']] },
  // Shot while getting two of his patrol out of a crowd
  Binnie: { habits: { loyal: 1.6 }, tag: 'reconstructed', src: [SCOTT] },
  // Fought three scouts all the way back to the lines
  Clark: { habits: { stays: 1 }, tag: 'reconstructed', src: [SCOTT] },
  // Fought when he had the advantage, and went home when he had not
  McCudden: { habits: { height: 1, close: 110, eyes: 1.5, leaves: 1 }, tag: 'reconstructed', src: [['James McCudden', 'https://acepilots.com/wwi/br_mccudden.html']] },
  // Dived on Voss from above and fired at point-blank range
  'Rhys-Davids': { habits: { height: .6, close: 85, stays: 1 }, tag: 'reconstructed', src: [['Werner Voss', 'https://en.wikipedia.org/wiki/Werner_Voss']] },
};

// How two types compare. turn above 1: the first turns tighter. fast above 1: the first is faster
export function match(a, b) { const A = TYPES[a], B = TYPES[b], v = t => Math.cbrt(t.hpPerRpm / (t.cd0 * t.S)); return { turn: (B.m / B.S) / (A.m / A.S), fast: v(A) / v(B) }; }
// Where the sun stands at each hour, as sky.js draws it: north, east, down
// The direction of the sun from a bearing in turns from north and a height in radians, as weather.js gives them
export const toward = ([turn, up]) => { const a = turn * Math.PI * 2 + TURN, c = Math.cos(up); return [c * Math.cos(a), c * Math.sin(a), -Math.sin(up)]; };
export const SUN = Object.fromEntries(Object.entries({ morning: [.32, .5], early: [.262, .24], noon: [.5, .87], evening: [.765, .2] }).map(([k, at]) => [k, toward(at)]));

const cone = (l, w) => l[0] > 0 && Math.hypot(l[1], l[2]) < l[0] * w;

export class Fighter extends Pilot {
  constructor(ac, skill, rand, habits = {}) { super(ac, skill, rand); this.habits = { ...HABITS, ...habits }; this.plan = 'attack'; this.since = 0; this.next = 0; this.seen = new Map(); this.sham = 0; this.shams = 0; }

  // Would he notice this aircraft in the next second or so? Behind and below is blind, the sun hides, and a novice looks too little
  notices(f, sun, near = 0) {
    const a = this.ac, l = a.local(f.pos), R = Math.hypot(...l) || 1; if (R < 45 || near > 0) return true;
    let p = (.3 + .5 * this.skill) * this.habits.eyes * clamp(1.5 - R / 2600, .15, 1.2);
    if (l[0] < -R * .5) p *= .3; if (l[0] < 0 && l[2] > R * .1) p *= .35; else if (l[2] > R * .6) p *= .5;      // the tail and the lower wings are in the way
    const d = f.pos.map((k, i) => (k - a.pos[i]) / R); if (sun && d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2] > .95) p *= .2;
    return this.rand() < p;
  }

  // The point he wants to be at, flown hard. The same care for the ground and the wings as in Pilot.think
  steer(p, dt, floor, hard = 1) {
    const a = this.ac, s = a.stick, d = a.local(p), m = Math.hypot(...d) || 1, y = d[1] / m, z = -d[2] / m, off = Math.acos(clamp(d[0] / m)); let roll, pull;
    if (off > .14) { const err = Math.atan2(y, z); roll = err * 1.7; pull = Math.abs(err) < 1.2 ? clamp(off * 1.7 * Math.cos(err), 0, hard) : 0; } else { roll = y * 6 - a.phi * .8; pull = clamp(z * 6, -.4, .6); }
    this.hands(roll, pull, dt, floor);
  }
  // Wings level, nose at this angle, on this heading
  hold(th, psi, dt, floor) { const a = this.ac; let t = psi - a.psi; t = Math.atan2(Math.sin(t), Math.cos(t)); this.hands((clamp(t * 1.4, -.9, .9) - a.phi) * 1.8, clamp((th - a.th) * 2.6 + (Math.abs(a.phi) > .4 ? .15 : 0), -.5, .6), dt, floor); }
  hands(roll, pull, dt, floor) {
    const a = this.ac, s = a.stick, g = a.alt - floor, sink = a.v[2]; s.yaw = 0;
    if (g < sink * Math.abs(sink) / 28 + 90 + Math.max(0, sink) * Math.max(0, Math.abs(a.phi) - .5) / a.t.pMax || g < 110 || (Math.abs(a.phi) > 1.7 && g < 330)) { roll = -a.phi * 1.6; pull = Math.abs(a.phi) < 1.1 ? clamp(.35 + sink * .02 + (150 - g) * .003, -.1, 1) : 0; if (g < 110 && sink > 5) pull = Math.max(pull, .8); if (a.speed < 30 && sink < 3) pull = Math.min(pull, .05); pull = Math.min(pull, bite(a, g)); }
    else if ((a.speed - 29 * Math.sin(Math.min(a.th, 0))) * 3.6 > a.t.vne * (a.t.pMax < 1.2 ? .7 : .85)) { roll = -a.phi * 1.6; pull = Math.abs(a.phi) < 1.1 ? .75 : 0; a.throttle = 0; }
    if (a.speed < 30) pull = Math.min(pull, .2);
    const load = a.nz / (a.t.gUlt * (.45 + .55 * a.hp.spar)); if (load > .72) pull = Math.min(pull, clamp((.95 - load) * 2, 0, 1)); if (a.speed * 3.6 > a.t.vne * .72) a.throttle = Math.min(a.throttle, .4);
    if (a.jam && this.rand() < dt * .12) a.jam = 0; const k = Math.min(1, dt * (5 + 6 * this.skill)); s.roll += (clamp(roll) - s.roll) * k; s.pitch += (clamp(pull) - s.pitch) * k; this.spare();
  }
  // Speed and load break wings together. In a fast dive: right way up first, engine off, then pull as hard as she will bear at this speed and no harder
  spare() {
    const a = this.ac, s = a.stick, v = a.speed * 3.6 / a.t.vne, soon = (a.speed - 29 * Math.sin(Math.min(a.th, 0))) * 3.6 / a.t.vne; if (soon < .74 || a.th > -.3) return;
    const steep = a.th < -.95;                                // nearly straight down there is no right way up, and any pull brings her out. The wings still have to be held level: with the stick back and no aileron she screws herself round and round, nose down, all the way to the ground
    if (!steep && Math.abs(a.phi) > 1.4) { a.throttle = 0; a.trigger = false; s.roll = a.phi > 0 ? -1 : 1; s.pitch = 0; return; }
    if (v < .7 && !steep) return; const most = Math.min(1 + (.93 / (v * v * .98) - 1) * 10, .85 * a.t.gUlt * (.45 + .55 * a.hp.spar)); a.throttle = 0; if (steep || v > .8) s.roll = clamp(-a.phi * 1.6); s.pitch = steep || v > .8 || s.pitch > 0 ? clamp((most - a.nz) * .8, 0, 1) : s.pitch;
  }

  turnTo(plan, secs) { if (plan !== this.plan) { this.since = 0; this.plan = plan; } this.keep = secs; }

  // What to do about this man, now. `near`: enough friends are already on him
  decide(foe, floor, near) {
    const a = this.ac, h = this.habits, R = dist(a.pos, foe.pos), l = a.local(foe.pos), o = foe.local(a.pos), up = a.alt - foe.alt, room = a.alt - floor, m = match(a.type, foe.type), k = this.skill, watched = !!foe.t?.gunner;      // a two-seater is taken from below, and stayed with: above it is where its observer shoots best
    const hunted = !foe.out && l[0] < 0 && R < 350 && cone(o, .35);
    if (hunted) {
      if (h.feint && room > 650 && R < 220 && this.since > 2.5 && this.plan === 'defend' && this.shams < 2) { this.shams++; this.sham = 7; return this.turnTo('feint', 5); }
      return this.turnTo('defend', .4);
    }
    const more = a.alt + a.speed ** 2 / 2 / G - foe.alt - foe.speed ** 2 / 2 / G;                  // height and speed together, against his
    if (this.plan === 'zoom' && this.since < 9 && a.speed > 35) return this.turnTo('zoom', .3);
    // Above him with speed in hand, in a machine that turns no better than his: do not follow him round. Once past, or when he turns across, go straight up with it and come down again
    const off = Math.acos(clamp(l[0] / (R || 1)));
    if (!watched && m.turn < 1.05 && k > .35 && !h.stays && R < 320 && more > 70 && a.speed > foe.speed + 4 && a.speed > 40 && off > .6) { this.way = a.psi; return this.turnTo('zoom', 1.5); }
    if (h.leaves > .8 && up < -120 && R > 260 && ((this.way = Math.atan2(a.pos[1] - foe.pos[1], a.pos[0] - foe.pos[0])), true)) return this.turnTo('zoom', 4);
    if (near && !watched && R > 140 && !h.stays) return this.turnTo('cover', .8);
    // Not seen yet, and far enough off to choose the way in: get above, behind and in front of the sun
    if (!watched && R > 420 && h.height * k > .3 && this.stalk < 25 && !this.known(foe)) return this.turnTo('stalk', .8);
    this.turnTo('attack', .25);
  }
  known(foe) { return foe.brain ? foe.brain.foe === this.ac : false; }

  // Nobody turns at his limit for ever. Against the player he eases for a moment now and then, looking for him, and that is the opening: without it one good turning fight could go round for minutes without a shot.
  // slack: how often, set by the level (level.js); half as often on Hard, never on Brutal. Better pilots do it less often and shorter. The numbers are for play (EST)
  slips(foe, R, l, dt) {
    if (!foe.slack || R > 420 || l[0] > R * .7) { if (this.slip > 0) this.slip -= dt; return false; }
    if (this.slip > 0) { this.slip -= dt; return true; }
    if ((this.tired = (this.tired ?? 0) + dt * foe.slack) < (this.lasts ||= 7 + 6 * this.skill + this.rand() * 5)) return false;
    this.tired = 0; this.lasts = 0; this.slip = 2.8 - this.skill; this.jink = l[1] > 0 ? 1 : -1; return true;
  }

  // o: near: enough friends are already on him. sun: where it stands
  fight(foe, dt, floor = 0, o = {}) {
    const a = this.ac; if (a.dead) { a.trigger = false; return; } this.since += dt; this.sham -= dt; if (a.v[2] > 6) floor += a.v[2] * (.4 + .6 * Math.min(Math.abs(a.phi), 2));      // a dive this low is no place to follow anybody
    const R = dist(a.pos, foe.pos), l = a.local(foe.pos);
    if (this.slips(foe, R, l, dt) && a.alt - floor > 260 && a.speed > 32) { a.trigger = false; a.throttle = 1; return this.hands((this.jink * .45 - a.phi) * 1.5, a.th < -.1 ? .4 : .2, dt, floor); }
    this.stalk = this.plan === 'stalk' ? (this.stalk || 0) + dt : R > 900 ? 0 : this.stalk || 0;
    if ((this.next -= dt) <= 0) { this.decide(foe, floor, o.near); this.next = Math.max(this.keep, .15 + (1 - this.skill) * this.rand() * .9); }
    if (this.plan === 'attack') { super.think(foe, dt, floor); this.spare(); if (R > this.habits.close * (foe.t?.gunner ? 1.5 : 1)) a.trigger = false; if (a.heat > .68) this.rest = true; else if (a.heat < .4) this.rest = false; if (this.rest && this.skill > .5 && R > 60) a.trigger = false; return; }     // short bursts, and a gun that jams less
    a.trigger = false; a.throttle = 1; const sun = o.sun || [0, 0, -1];
    if (this.plan === 'stalk') { const w = Math.min(R * .55, 420), f = foe.speed || 1; return this.steer(foe.pos.map((q, i) => i === 2 ? Math.min(a.pos[2] - 15, q - 160) : q + foe.v[i] * (R / 70) - foe.v[i] / f * w * .6 + sun[i] * w * .5), dt, floor, .5); }
    if (this.plan === 'cover') { const f = foe.speed || 1; return this.steer([foe.pos[0] - foe.v[0] / f * 170, foe.pos[1] - foe.v[1] / f * 170, foe.pos[2] - 130], dt, floor, .7); }
    if (this.plan === 'zoom') return this.hold(a.speed > 40 ? .5 : .2, this.way ?? a.psi, dt, floor);
    if (this.plan === 'feint') { a.throttle = 0; return this.hands((1.1 * this.jink - a.phi) * 2, a.th > -.9 ? -.25 : .2, dt, floor); }
    // Somebody is behind him. Far off, or in the machine that turns better, turn into him; otherwise spoil his aim, and turn back the moment he slides past
    const m = foe.local(a.pos), side = l[1] > 0 ? 1 : -1;
    if (R > 170 || match(a.type, foe.type).turn > 1.05 && R > 90) return this.steer(foe.pos, dt, floor);
    if ((this.swap = (this.swap || 0) - dt) <= 0) { const slide = m[0] < 45 || Math.abs(m[1]) > m[0] * .45; if (this.skill > .5 && slide) this.jink = side; else if (this.rand() < .25 + .35 * this.skill) this.jink = -this.jink; this.swap = .9 + this.rand() * (2.4 - this.skill); }
    if (this.skill > .75) return this.hands(this.jink, .8, dt, floor);                             // a corkscrew: measured, it takes half the hits of a tight turn. Only the best know it
    this.hands((this.jink * 1.25 - a.phi) * 1.8, .6 + .4 * this.skill, dt, floor);
  }
}
