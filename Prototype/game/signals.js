// Orders in the air. Nobody had a radio, so you signal, and a man obeys only once he has seen you. No graphics: Node can test it.
// It is put around one battle from outside, and only touches the men who follow the player:
//   choose()  whom a man may go for under his order     think()  rocks his wings when he answers     step()  signals on their way
//
// What is known and what is ours (docs/signals.md has the links):
//   documented  Bishop carried a "Very" pistol to signal with in the air; at a meeting place he fired a red light and the other Nieuport answered
//   our choice  what every other signal means, the green and white lights, how far each can be seen, how many cartridges you have
import { clamp, dist } from './sim.js';

export const NEAR = 350, FAR = 2200, CARTRIDGES = 10, RELOAD = 3;             // metres a rocking wing and a light can be seen; lights you carry; seconds to load the next
// far: what a man too distant to read your hands makes of the light alone. He can see "attack" but not whom
export const ORDERS = {
  attack: { key: 'KeyI', word: 'attack him', light: 'green', far: 'free', tell: 'You point him out', now: 'attacking', does: 'Signal: attack the one I see' },
  free: { key: 'KeyU', word: 'at will', light: 'green', tell: 'You wave them in', now: 'fighting at will', does: 'Signal: attack at will' },
  cover: { key: 'KeyO', word: 'cover me', light: 'red', two: true, tell: 'You ask for cover', now: 'covering you', does: 'Signal: cover me' },
  close: { key: 'KeyK', word: 'close up', light: 'red', tell: 'You call them in', now: 'closing up', does: 'Signal: close up on me' },
  home: { key: 'KeyL', word: 'go home', light: 'white', tell: 'You send them home', now: 'going home', does: 'Signal: go home' },
};
export const ORDER_KEYS = Object.fromEntries(Object.entries(ORDERS).map(([id, o]) => [o.key, id]));
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

export class Signals {
  constructor(run) {
    const b = this.b = run.b; this.run = run; this.me = this.ac = run.me; this.bank = 0; this.t = 0; this.lights = CARTRIDGES; this.load = 0; this.rock = 0; this.sent = null; this.used = false;
    this.men = b.brains.filter(q => q.lead === run.me && q.ac.side === run.me.side && q.ac.job === 'fight').map((q, i) => ({ q, ac: q.ac, name: q.ac.pilot || `Number ${i + 2}`, order: 'usual', target: null, sees: q.sees, wait: 0, next: null, rock: 0 }));
    this.of = new Map(this.men.map(m => [m.q, m])); if (!this.men.length) return;
    const choose = b.choose, think = b.think, step = b.step;
    b.choose = q => { const m = this.of.get(q); return m && m.order !== 'usual' ? this.pick(m, () => choose.call(b, q)) : choose.call(b, q); };
    b.think = (q, dt) => { think.call(b, q, dt); const m = this.of.get(q); if (m?.rock > 0 && this.pressed(m)) m.rock = 0; if (m?.rock > 0 && !m.ac.dead) { m.rock -= dt; m.ac.stick.roll = sway(m); m.ac.trigger = false; } };
    b.step = dt => { this.step(dt); step.call(b, dt); };
  }
  get leading() { return this.men.length > 0; }
  // Is this enemy after `a` at this moment: hunting him, near, and with his nose towards him
  hunts(f, a, R = 500) { if (f.out || f.brain?.foe !== a && !(f.brain && a === this.me)) return false; const l = f.local(a.pos), d = Math.hypot(...l); return d < R && l[0] > d * .6; }
  pressed(m) { return this.b.foes(m.ac).some(f => dist(f.pos, m.ac.pos) < 700); }
  pick(m, usual) {
    const a = m.ac, foes = this.b.foes(a), near = (l, p) => l.sort((x, y) => dist(x.pos, p.pos) - dist(y.pos, p.pos))[0] || null, self = () => near(foes.filter(f => this.hunts(f, a, 260)), a);
    if (m.order === 'attack') {
      const T = m.target; if (!T || T.out || dist(T.pos, a.pos) > 3500) { m.order = 'usual'; return usual(); }
      // two are enough for one man: the others keep his friends off
      const pair = this.men.filter(o => o.order === 'attack' && o.target === T && !o.ac.out && !o.q.quit).sort((x, y) => dist(x.ac.pos, T.pos) - dist(y.ac.pos, T.pos)).slice(0, 2);
      if (pair.includes(m)) return T; return near(foes.filter(f => f !== T && dist(f.pos, a.pos) < m.sees), a) || T;
    }
    if (m.order === 'cover') {
      // Waiting beside you until somebody is on your tail is too late. So they fight as usual, but whoever is after you comes first,
      // the next man takes the next one, and nobody is followed far from you
      const near = f => dist(f.pos, this.me.pos), after = f => near(f) < 900 && (f.brain?.foe === this.me || this.hunts(f, this.me, 700));
      const score = f => dist(f.pos, a.pos) + near(f) * .3 - (after(f) ? 600 : 0) - (f.brain?.foe === a ? 300 : 0) - (f === m.q.foe ? 160 : 0) + (f.job === 'fight' ? 0 : 900) + this.men.filter(o => o !== m && !o.ac.out && o.q.foe === f).length * 420;
      return foes.filter(f => dist(f.pos, a.pos) < Math.max(1500, m.sees) && near(f) < 1900).sort((x, y) => score(x) - score(y))[0] || null;
    }
    if (m.order === 'free') return usual();
    return self();                                                            // closing up or going home: only fight a man who is on top of you
  }
  // The player signals. target: the enemy he is looking at. Returns what to show, in words
  give(id, target) {
    const o = ORDERS[id], me = this.me; if (!o) return ''; if (!this.leading) return this.run.lead && this.run.lead !== me ? `${this.run.lead.pilot || 'Somebody else'} is leading. You follow.` : 'There is nobody to signal to.';
    if (me.out) return ''; const men = this.men.filter(m => !m.ac.out && !m.q.quit); if (!men.length) return 'There is nobody left to signal to.';
    if (id === 'attack' && (!target || target.out)) return 'Look at an enemy first.'; if (this.t < (this.hold || 0)) return ''; this.hold = this.t + .8;
    const away = men.some(m => dist(m.ac.pos, me.pos) > NEAR), lit = away && this.lights > 0 && this.load <= 0, two = o.two && this.lights > 1; if (lit) { this.lights -= two ? 2 : 1; this.load = RELOAD; this.b.events.push({ kind: 'light', by: me, color: o.light, two }); }
    this.used = true; if (!this.pressed(this)) nod(this); this.gather = id === 'close' || id === 'cover' ? this.t + 7 : 0; this.sent = { id, at: this.t, men: [] };
    for (const m of men) {
      const R = dist(m.ac.pos, me.pos), busy = m.q.foe && !m.q.foe.out && dist(m.q.foe.pos, m.ac.pos) < 250, close = R <= NEAR && this.b.rand() < (busy ? .6 : 1), saw = close || lit && R <= FAR && this.b.rand() < (busy ? .85 : 1);
      m.next = saw ? { id: close ? id : o.far || id, target, light: !close && o.light } : null; m.wait = .5 + this.b.rand() * .8 + (busy ? .8 : 0); this.sent.men.push({ m, saw });
    }
    return `${o.tell}${lit ? `: ${two ? `two ${o.light} lights` : `${o.light} light`}, ${this.lights} left` : away && !this.lights ? '. No lights left' : ''}.`;
  }
  obey(m, { id, target, light }) {
    const q = m.q; m.order = id; m.target = id === 'attack' ? target : null; q.look = 0; q.sees = id === 'free' ? 3500 : m.sees; q.lead = this.me; q.goHome = !!this.run.home;
    if (id === 'close') q.foe = null; if (id === 'home') { const d = m.ac.side === 'A' ? -1 : 1; q.foe = null; q.lead = null; q.goHome = true; q.route = [[m.ac.pos[0], m.ac.pos[1] + d * 9000, Math.max(700, m.ac.alt - 100)]]; }
    // he answers in kind: his own light from far off, a rock of the wings nearby. Nobody does that with an enemy on top of him
    if (light) this.b.events.push({ kind: 'light', by: m.ac, color: light }); if (!this.pressed(m)) nod(m);
  }
  step(dt) {
    this.t += dt; this.load -= dt; const me = this.me, say = (text, s = 3, call, n) => this.b.events.push({ kind: 'word', text, s, call, n });      // call: the same thing spoken (voicelines.js), by man n
    // your own wings rock only while your hands are still: the stick is yours the moment you touch it
    if (this.rock > 0) { this.rock -= dt; const s = me.stick; if (Math.abs(s.roll) > .12 || Math.abs(s.pitch) > .3 || me.trigger || me.rolling || me.dead) this.rock = 0; else s.roll = sway(this); }
    for (const m of this.men) {
      if (m.next && (m.wait -= dt) <= 0) { const n = m.next; m.next = null; if (!m.ac.out && !m.q.quit) this.obey(m, n); }
      if (m.order === 'attack' && m.target) m.q.seen?.set(m.target, this.b.t);       // he has had him pointed out
      if (m.order === 'attack' && m.target?.out) { m.order = 'usual'; m.target = null; m.q.look = 0; }
      if (m.q.quit && !m.left && !m.ac.out) { m.left = true; say(`${m.name} ${m.ac.hp.pilot < .5 ? 'is hit and' : m.ac.hp.engine < .45 ? 'has engine trouble and' : 'is out of rounds and'} turning for home.`, 4, m.ac.hp.pilot < .5 ? 'hurt' : m.ac.hp.engine < .45 ? 'engine' : 'empty', this.men.indexOf(m)); }
      // the first to see them says so
      if (!this.warned && m.q.foe && !this.b.planes.some(p => p !== m.ac && p.side !== m.ac.side && dist(p.pos, me.pos) < 700)) { this.warned = true; nod(m); say(`${m.name} rocks his wings: enemy ${where(me, m.q.foe)}.`, 4, 'enemy ' + where(me, m.q.foe), this.men.indexOf(m)); }
    }
    // the same aircraft cannot catch you while you fly flat out: a leader throttles back
    if (this.gather && this.t > this.gather) { this.gather = 0; if (me.throttle > .75 && this.men.some(m => /close|cover/.test(m.order) && !m.ac.out && !m.q.quit && !m.q.foe && dist(m.ac.pos, me.pos) > 300)) say('They cannot catch you at full throttle. Ease back or circle.', 4); }
    const s = this.sent; if (s && this.t - s.at > 2.8) { this.sent = null; const live = s.men.filter(o => !o.m.ac.out), yes = live.filter(o => o.saw).map(o => o.m.name), no = live.filter(o => !o.saw).map(o => o.m.name); if (live.length) say([yes.length ? yes.length === live.length && yes.length > 2 ? 'They all answer.' : `${list(yes)} ${yes.length > 1 ? 'answer' : 'answers'}.` : '', no.length ? `${list(no)} ${no.length > 1 ? 'have' : 'has'} not seen you.` : ''].filter(Boolean).join(' '), 3, yes.length && 'yes', this.men.indexOf(s.men.find(o => o.saw)?.m)); }
  }
  // One line for each man, for the list on the screen
  roll() { return this.men.map(m => ({ name: m.name, state: m.ac.out ? 'down' : m.q.quit ? 'hurt, going home' : m.order === 'usual' ? m.q.foe ? 'fighting' : 'with you' : m.order === 'close' && dist(m.ac.pos, this.me.pos) < 200 ? 'with you' : ORDERS[m.order].now, gone: m.ac.out })); }
}
// Some twenty degrees to one side, then to the other, twice, and back to the bank he had. m: anything with `ac` and `rock`, the seconds still to go
export const ROCK = 2.2; const sway = m => { const t = ROCK - m.rock, a = m.ac; if (m.from !== m.began) { m.from = m.began; m.bank = Math.abs(a.phi) < .4 ? 0 : a.phi; } return clamp((m.bank + (t < 1.7 ? .42 * Math.sin(t * Math.PI * 4 / 1.7) : 0) - a.phi) * 3.2); };
const nod = m => { if (m.rock > 0) return; m.rock = ROCK; m.began = (m.began || 0) + 1; };
// Where something is, the way a pilot would say it
export function where(me, f) {
  const d = f.pos.map((k, i) => k - me.pos[i]); let a = Math.atan2(d[1], d[0]) - me.psi; a = Math.atan2(Math.sin(a), Math.cos(a)); const R = Math.hypot(d[0], d[1]), up = -d[2];
  return (Math.abs(a) < .4 ? 'ahead' : Math.abs(a) > 2.6 ? 'behind' : a > 0 ? 'to the right' : 'to the left') + (up > Math.max(80, R * .12) ? ', above' : up < -Math.max(80, R * .12) ? ', below' : '');
}
