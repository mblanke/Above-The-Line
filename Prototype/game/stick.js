// Flight sticks and gamepads. A stick and its throttle can be two separate USB devices, as on the Logitech X56, so every
// control remembers which device it is on. No page needed: the tests hand it pretend devices.
//
// How the browser numbers things on Windows (Chromium, raw_input_gamepad_device_win.cc): axis = HID usage - 0x30, so
// X 0, Y 1, Z 2, Rx 3, Ry 4, Rz 5, hat switch 9. Axes run -1 to 1; a hat at rest reads outside that, above 1 or, where it counts from 1 as on the X56, below -1. Button 1 is number 0.
// The X56, read from a real one on Windows on 2026-12-28: stick 0738:2221 with X, Y, Rz (twist), Rx, Ry, one hat and 17 buttons,
// throttle 0738:a221 with X, Y, Z, Rx, Ry, Rz, slider, dial and 36 buttons, of which the browser hands on the first 32.
// Its stick's buttons (github.com/marwatk/elite-dangerous-bindings, SaitekX56): 1 trigger, 2 A, 3 B, 4 pressing the little thumb stick, 5 D by the little finger,
// 6 the lever, 7 to 14 the two four-way switches. Rx and Ry are the thumb stick.
// EST: which way the X56 throttle runs, that its thumb stick counts up as down. Which button does what is in buttons.js.

import { X56, JOBS, forX56, forGamepad, merge, assign, kept, usualButtons, called } from './buttons.js';
const HAT = 9, resting = h => Math.abs(h) > 1.01, LEVERS = ['thr', 'thr2'];
// The throttle lever. Its last 4 % at each end count as the stop, so idle and full power are always reached. WAKE: how far it must move before it takes over from
// the keys. PLAY: a tremble smaller than this is not followed. GLIDE: seconds in which the engine follows the hand, so that no movement arrives in steps
const STOP = .96, WAKE = .0075, PLAY = .003, GLIDE = .06, clamp = v => Math.min(1, Math.max(0, v));
const LOOKS = [0, -.65, -1.3, -2, Math.PI * .86, 2, 1.3, .65];                // the eight ways of a hat, clockwise from up; left is positive
export const STEPS = [
  ['roll', 'axis', 'Push the stick fully right'], ['pitch', 'axis', 'Pull the stick fully back'], ['yaw', 'axis', 'Push the right pedal, or twist the stick right'],
  ['back', 'hold', 'Pull the throttle right back and leave it there'], ['thr', 'axis', 'Now push the throttle fully forward'],
  ['fire', 'button', 'Squeeze the trigger'], ['look', 'button', 'Press the button that will watch the enemy'], ['view', 'button', 'Press the button that will change the view'], ['jam', 'button', 'Press the button that will clear a gun jam'],
  ['gx', 'axis', 'Push the little thumb stick on the stick right, to look around'], ['gy', 'axis', 'Push the little thumb stick up'],
];

// One name for a device, the same every time it is plugged in. Chrome writes "(Vendor: 0738 Product: 2221)", Firefox "0738-2221-Name"
export function nameOf(id) { const m = id.match(/Vendor: ([0-9a-f]{4}) Product: ([0-9a-f]{4})/i) || id.match(/^([0-9a-f]{4})-([0-9a-f]{4})-/i); return m ? `${m[1]}:${m[2]}`.toLowerCase() : id; }
const plain = id => id.replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').slice(0, 40) || 'your stick';

function usual(pads) {
  const of = n => pads.find(p => nameOf(p.id) === n), s = of(X56.stick), t = of(X56.throttle);
  if (s || t) return { ...s && { roll: [X56.stick, 0, 1], pitch: [X56.stick, 1, 1], yaw: [X56.stick, 5, 1], gx: [X56.stick, 3, 1], gy: [X56.stick, 4, -1], ...forX56() }, ...t && { thr: [X56.throttle, 0, -1], thr2: [X56.throttle, 1, -1] } };
  const p = pads.find(q => q.axes.length > 1); if (!p) return {}; const n = nameOf(p.id), all = { roll: [n, 0, 1], pitch: [n, 1, 1], yaw: [n, 2, 1], fire: [n, 0], look: [n, 1], view: [n, 3], jam: [n, 2] };
  return p.mapping === 'standard' ? { ...all, ...forGamepad(n), fire2: [n, 7], look2: [n, 4], up: [n, 12], down: [n, 13], left: [n, 14], right: [n, 15], behind: [n, 11] } : all;
}

// Until 2026-12-28 the setup could take a throttle that had only now been heard for a stick being moved, and put flying on the X56's levers. Such settings are thrown away
const muddled = m => ['roll', 'pitch', 'yaw'].some(k => m?.[k]?.[0] === X56.throttle) || m?.thr?.[0] === X56.stick;
// The browser gives every axis as exactly 0 until the device sends its first report, and the X56 throttle sends none while it lies still
const heard = p => p.mapping === 'standard' || p.axes.some(v => v !== 0);

export class Sticks {
  // saved: what "Set up my stick" learned. old: the axes alone, as versions before this kept them, for the first device found
  constructor(saved = null, old = null, pads = () => navigator.getGamepads()) { this.saved = muddled(saved) ? null : saved; this.old = old; this.get = pads; this.held = {}; this.lever = null; this.main = 'thr'; this.hats = new Set(); this.learn = null; this.before = null; this.mute = new Set(); this.free = {}; this.want = null; }
  pads() { try { return [...this.get()].filter(p => p && p.connected !== false && (p.axes.length || p.buttons.length)); } catch { return []; } }
  known() { return this.pads().some(p => Object.values(X56).includes(nameOf(p.id))); }
  map(pads = this.pads()) {
    const here = new Set(pads.map(p => nameOf(p.id))), m = usual(pads);
    if (this.old && !this.saved && !this.known()) { const p = pads.find(q => q.axes.length > 1); if (p) for (const [k, [i, s]] of Object.entries(this.old)) m[k] = [nameOf(p.id), i, s]; }
    return merge(m, this.saved, n => here.has(n));
  }
  describe() {
    const pads = this.pads(), n = new Set(pads.map(p => nameOf(p.id))), s = n.has(X56.stick), t = n.has(X56.throttle);
    if (!pads.length) return 'No stick found yet. Plug it in and press any button on it.';
    if (s || t) return s && t ? 'X56 stick and throttle found.' : s ? 'X56 stick found. Press a button on the throttle too.' : 'X56 throttle found. Press a button on the stick too.';
    return `${pads.map(p => plain(p.id)).join(' and ')} found.`;
  }
  // a new flight: the lever's place counts at once, and a button or switch already down has not been pressed
  begin() { this.lever = null; this.learn = this.want = null; this.late = false; this.free = {}; this.held = {}; for (const k of this.down()) this.held[k] = true; }
  // The jobs whose button is down now
  down() { const pads = this.pads(), m = this.map(pads); return JOBS.map(j => j.id).filter(k => m[k] && pads.find(p => nameOf(p.id) === m[k][0])?.buttons[m[k][1]]?.pressed); }
  // The buttons and their jobs, for the page and the pause screen: { id, does, name }
  jobs() { const m = this.map(); return JOBS.map(j => ({ ...j, name: called(m[j.id]) })); }
  name(k) { return called(this.map()[k]); }
  // Changing one: ask for it, then call wanted() every frame until it says what was pressed. Switches that are down already don't count
  choose(k) { this.learn = null; this.want = k && this.pads().length ? { k, was: this.snap() } : null; return !!this.want; }
  wanted() {
    const W = this.want; if (!W) return null;
    for (const p of this.snap()) {
      const was = W.was.find(q => q.n === p.n); if (!was) { W.was.push(p); continue; }
      const i = p.b.findIndex((d, j) => d && !was.b[j]); if (i < 0) { was.b = p.b; continue; }
      const b = [p.n, i], { saved, taken } = assign(this.saved, this.map(), W.k, b); this.saved = saved; this.want = null; this.held[W.k] = true; return { k: W.k, name: called(b), taken };
    }
    return null;
  }
  clear(k) { this.saved = { ...this.saved, [k]: null }; this.want = null; }
  reset() { this.saved = usualButtons(this.saved); this.want = null; }
  // One press looked at outside a flight, as on the pause screen
  tapped(k) { const d = this.down().includes(k), was = this.held[k]; this.held[k] = d; return d && !was; }
  // Where a lever stands, 0 to 1 and a little beyond at the stops. null: there is none, or nothing heard from it yet, which the browser gives as exactly 0
  place(k, m, by) { const raw = m[k] && by[m[k][0]]?.axes[m[k][1]]; return raw ? (raw * m[k][2] / STOP + 1) / 2 : null; }
  // Two levers, as on the X56: the one moved last is the throttle, linked together or not. have: where the throttle is now, perhaps set by a key
  follow(m, by, dt, have) {
    const at = {}; for (const k of LEVERS) { const v = this.place(k, m, by); if (v !== null) at[k] = v; } if (!(this.main in at)) this.main = LEVERS.find(k => k in at); if (!this.main) { this.main = 'thr'; this.late = true; return null; }
    const L = this.lever; if (!L) { this.lever = { from: at, aim: at[this.main], out: clamp(at[this.main]), live: false, still: 0 }; if (!this.late || have === null) return this.lever.out; this.lever.out = have; this.lever.live = true; return have; }     // first heard in mid-flight: glide there
    for (const k in at) L.from[k] ??= at[k]; const moved = k => Math.abs(at[k] - L.from[k]), other = LEVERS.find(k => k !== this.main && k in at);
    if (other && moved(other) > .05 && moved(this.main) < WAKE) { this.main = other; L.aim = at[other]; }
    if (moved(this.main) > WAKE) { if (!L.live) L.out = have ?? L.out; L.live = true; L.still = 0; L.from = at; }
    if (!L.live) return null; const v = at[this.main], was = L.aim; L.aim = Math.min(v + PLAY, Math.max(v - PLAY, L.aim)); L.still = L.aim === was ? L.still + dt : 0;
    const to = clamp(L.aim); L.out += (to - L.out) * (1 - Math.exp(-dt / GLIDE)); if (Math.abs(to - L.out) < .002) { L.out = to; if (L.still > .3) { L.live = false; L.from = at; } } return L.out;
  }
  // For the Controls page: turn the lever round, and say where it stands
  flip() {
    const m = this.map(); if (!m.thr) return 'No throttle lever found. Press a button on the throttle, then try again.';
    this.saved = { ...this.saved }; for (const k of LEVERS) delete this.saved[k]; for (const k of LEVERS) if (m[k]) this.saved[k] = [m[k][0], m[k][1], -m[k][2]]; this.begin(); return 'Turned round. Push the lever fully forward: it should say 100 %.';
  }
  // In words, for checking it all before a flight
  now() {
    const pads = this.pads(), by = {}; if (!pads.length) return ''; for (const p of pads) by[nameOf(p.id)] ||= p; const m = this.map(pads), pc = (k, less, more, play = 5) => { const v = Math.round((m[k] && by[m[k][0]]?.axes[m[k][1]] || 0) * (m[k]?.[2] || 1) * 100); return Math.abs(v) < play ? 'in the middle' : `${Math.abs(v)} % ${v < 0 ? less : more}`; };
    const v = this.power(), a = pc('roll', 'left', 'right'), b = pc('pitch', 'forward', 'back'); return `Now: stick ${a === b ? a : [a, b].filter(t => t !== 'in the middle').join(', ')}. Rudder ${pc('yaw', 'left', 'right', 12)}. ${v === null ? 'Throttle not heard yet: move the lever.' : `Throttle ${Math.round(v * 100)} %.`}`;
  }
  power() { const pads = this.pads(), by = {}; for (const p of pads) by[nameOf(p.id)] ||= p; const m = this.map(pads), v = this.place(this.main, m, by) ?? this.place('thr', m, by); return v === null ? null : clamp(v); }
  // Where everything is now, called every frame. thr is null unless the lever is moving, so the number keys still work beside it
  read(dt = 1 / 60, have = null) {
    const pads = this.pads(), by = {}; for (const p of pads) by[nameOf(p.id)] ||= p; const m = this.map(pads);
    const axis = k => m[k] ? (by[m[k][0]]?.axes[m[k][1]] || 0) * m[k][2] : 0, down = k => !!(m[k] && by[m[k][0]]?.buttons[m[k][1]]?.pressed), press = k => { const d = down(k), was = this.held[k]; this.held[k] = d; return d && !was; };
    // A device first heard from now: what is down on it was down before
    for (const [n, p] of Object.entries(by)) if (!heard(p)) this.mute.add(n); else if (this.mute.delete(n)) for (const { id } of JOBS) if (m[id]?.[0] === n && down(id)) this.held[id] = true;
    // Half of the parachute counts only once it has been seen up in this flight, so that no switch left down can be one of the two
    const armed = k => { if (m[k] && heard(by[m[k][0]]) && !down(k)) this.free[k] = m[k].join(); return !!m[k] && this.free[k] === m[k].join() && down(k); }, one = armed('chute'), two = armed('guard');
    const did = JOBS.filter(j => j.press && press(j.id)).map(j => j.id), thr = this.follow(m, by, dt, have);
    let glance = down('behind') ? LOOKS[4] : down('left') ? LOOKS[6] : down('right') ? LOOKS[2] : 0;
    for (const [n, p] of Object.entries(by)) { const h = p.axes[HAT]; if (h === undefined) continue; if (resting(h)) this.hats.add(n); else if (this.hats.has(n)) glance = LOOKS[Math.round((h + 1) * 3.5) % 8]; }
    return { roll: axis('roll'), pitch: axis('pitch'), yaw: axis('yaw'), thr, nudge: down('up') - down('down'), fire: down('fire') || down('fire2'), look: down('look') || down('look2'), view: did.includes('view'), jam: did.includes('jam'), did, jump: one && two, glance, gaze: [axis('gx'), axis('gy'), down('ahead')] };
  }

  // Setting up: each control is found by using it once. teach() starts, lesson(dt) runs every frame, both return what to tell the player
  snap() { return this.pads().filter(heard).map(p => ({ n: nameOf(p.id), a: [...p.axes], b: p.buttons.map(q => q.pressed) })); }
  teach() { this.want = null; if (!this.pads().length) return this.describe(); this.learn = { i: 0, out: {}, rest: this.snap(), was: this.snap(), wait: 0, back: null }; return this.ask(); }
  ask() { const [k, , text] = STEPS[this.learn.i]; return text + (/roll|pitch/.test(k) ? '' : ' (or Skip)'); }
  skip() { if (!this.learn) return null; if (STEPS[this.learn.i][0] === 'back') this.learn.i++; this.learn.back = null; return this.next(); }
  next() {
    const L = this.learn; L.i++; L.wait = 0; L.was = this.snap(); if (STEPS[L.i]?.[1] === 'hold') { L.wait = 2; L.still = 0; L.seen = this.snap(); } if (L.i < STEPS.length) return this.ask();
    if (Object.keys(L.out).length) { this.before = this.saved; this.saved = { ...kept(this.saved, L.out, STEPS.map(q => q[0])), ...L.out }; } this.begin(); return 'Set. Move everything once and see below whether it is right. If not, press Undo the setup. ' + this.describe();
  }
  // Back to how it was before the last setup, and after that to the usual layout
  undo() { this.saved = this.before; this.before = null; this.begin(); return 'As it was before. ' + this.describe(); }
  lesson(dt) {
    const L = this.learn; if (!L) return null; const now = this.snap(), [k, kind] = STEPS[L.i], used = (n, i) => Object.entries(L.out).some(([q, b]) => b[0] === n && b[1] === i && b.length === 3);
    // A device heard for the first time shows where it stands, which is not a movement, and what is already held down on it, which is not a press
    for (const p of now) if (!L.rest.some(q => q.n === p.n)) { L.rest.push(p); L.was = L.was.filter(q => q.n !== p.n).concat(p); }
    const at = (list, [n, i]) => list.find(q => q.n === n)?.a[i] ?? 0;
    if (L.back) { L.back[2] -= dt; if (Math.abs(at(now, L.back) - at(L.rest, L.back)) > .3 && L.back[2] > 0) return null; L.back = null; }                    // let the last one spring back first
    if (kind === 'hold') {
      // Until the lever has been left alone for a second
      const calm = now.every(p => { const q = L.seen.find(o => o.n === p.n); return q && p.a.every((v, i) => Math.abs(v - q.a[i]) < .02); }); L.wait -= dt; if (calm) L.still += dt; else { L.still = 0; L.seen = now; }
      if (L.wait > 0 || L.still < 1) return null; L.rest = now; return this.next();
    }
    let best = null, far = .7;
    for (const p of now) {
      if (kind === 'button') { const was = L.was.find(q => q.n === p.n), i = p.b.findIndex((d, j) => d && !was?.b[j]); if (i >= 0) { L.out[k] = [p.n, i]; return this.next(); } continue; }
      if (p.n === (k === 'thr' ? X56.stick : X56.throttle)) continue;           // on an X56 it is known which half is which
      const rest = L.rest.find(q => q.n === p.n);
      for (let i = 0; i < p.a.length; i++) { const d = p.a[i] - rest.a[i]; if (i === HAT && (resting(p.a[i]) || resting(rest.a[i])) || used(p.n, i) || Math.abs(d) < far) continue; far = Math.abs(d); best = [p.n, i, Math.sign(d)]; }
    }
    if (best) { L.out[k] = best; if (k !== 'thr') L.back = [best[0], best[1], 4]; return this.next(); }     // the one moved furthest
    L.was = now; return null;
  }
}
