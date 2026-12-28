// Flight sticks and gamepads. A stick and its throttle can be two separate USB devices, as on the Logitech X56, so every
// control remembers which device it is on. No page needed: the tests hand it pretend devices.
//
// How the browser numbers things on Windows (Chromium, raw_input_gamepad_device_win.cc): axis = HID usage - 0x30, so
// X 0, Y 1, Z 2, Rx 3, Ry 4, Rz 5, hat switch 9. Axes run -1 to 1; a hat at rest reads outside that, above 1 or, where it counts from 1 as on the X56, below -1. Button 1 is number 0.
// The X56, read from a real one on Windows on 2026-12-28: stick 0738:2221 with X, Y, Rz (twist), Rx, Ry, one hat and 17 buttons,
// throttle 0738:a221 with X, Y, Z, Rx, Ry, Rz, slider, dial and 36 buttons, of which the browser hands on the first 32.
// EST: which way the X56 throttle runs, and which X56 button is which. Not yet flown with a real one; "Set up my stick" overrides all of it.

const X56 = { stick: '0738:2221', throttle: '0738:a221' }, HAT = 9, resting = h => Math.abs(h) > 1.01, LEVERS = ['thr', 'thr2'];
// The throttle lever. Its last 4 % at each end count as the stop, so idle and full power are always reached. WAKE: how far it must move before it takes over from
// the keys. PLAY: a tremble smaller than this is not followed. GLIDE: seconds in which the engine follows the hand, so that no movement arrives in steps
const STOP = .96, WAKE = .0075, PLAY = .003, GLIDE = .06, clamp = v => Math.min(1, Math.max(0, v));
const LOOKS = [0, -.65, -1.3, -2, Math.PI * .86, 2, 1.3, .65];                // the eight ways of a hat, clockwise from up; left is positive
export const STEPS = [
  ['roll', 'axis', 'Push the stick fully right'], ['pitch', 'axis', 'Pull the stick fully back'], ['yaw', 'axis', 'Push the right pedal, or twist the stick right'],
  ['back', 'hold', 'Pull the throttle right back and leave it there'], ['thr', 'axis', 'Now push the throttle fully forward'],
  ['fire', 'button', 'Squeeze the trigger'], ['look', 'button', 'Press the button that will watch the enemy'], ['view', 'button', 'Press the button that will change the view'], ['jam', 'button', 'Press the button that will clear a gun jam'],
];

// One name for a device, the same every time it is plugged in. Chrome writes "(Vendor: 0738 Product: 2221)", Firefox "0738-2221-Name"
export function nameOf(id) { const m = id.match(/Vendor: ([0-9a-f]{4}) Product: ([0-9a-f]{4})/i) || id.match(/^([0-9a-f]{4})-([0-9a-f]{4})-/i); return m ? `${m[1]}:${m[2]}`.toLowerCase() : id; }
const plain = id => id.replace(/\s*\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').slice(0, 40) || 'your stick';

function usual(pads) {
  const of = n => pads.find(p => nameOf(p.id) === n), s = of(X56.stick), t = of(X56.throttle);
  if (s || t) return { ...s && { roll: [X56.stick, 0, 1], pitch: [X56.stick, 1, 1], yaw: [X56.stick, 5, 1], fire: [X56.stick, 0], look: [X56.stick, 1], view: [X56.stick, 2], jam: [X56.stick, 3] }, ...t && { thr: [X56.throttle, 0, -1], thr2: [X56.throttle, 1, -1] } };
  const p = pads.find(q => q.axes.length > 1); if (!p) return {}; const n = nameOf(p.id), all = { roll: [n, 0, 1], pitch: [n, 1, 1], yaw: [n, 2, 1], fire: [n, 0], look: [n, 1], view: [n, 3], jam: [n, 2] };
  return p.mapping === 'standard' ? { ...all, fire2: [n, 7], look2: [n, 4], up: [n, 12], down: [n, 13], left: [n, 14], right: [n, 15], behind: [n, 11] } : all;
}

export class Sticks {
  // saved: what "Set up my stick" learned. old: the axes alone, as versions before this kept them, for the first device found
  constructor(saved = null, old = null, pads = () => navigator.getGamepads()) { this.saved = saved; this.old = old; this.get = pads; this.held = {}; this.lever = null; this.main = 'thr'; this.hats = new Set(); this.learn = null; }
  pads() { try { return [...this.get()].filter(p => p && p.connected !== false && (p.axes.length || p.buttons.length)); } catch { return []; } }
  known() { return this.pads().some(p => Object.values(X56).includes(nameOf(p.id))); }
  map(pads = this.pads()) {
    const here = new Set(pads.map(p => nameOf(p.id))), m = usual(pads);
    if (this.old && !this.saved && !this.known()) { const p = pads.find(q => q.axes.length > 1); if (p) for (const [k, [i, s]] of Object.entries(this.old)) m[k] = [nameOf(p.id), i, s]; }
    for (const [k, b] of Object.entries(this.saved || {})) if (here.has(b[0])) { m[k] = b; delete m[k + '2']; } return m;
  }
  describe() {
    const pads = this.pads(), n = new Set(pads.map(p => nameOf(p.id))), s = n.has(X56.stick), t = n.has(X56.throttle);
    if (!pads.length) return 'No stick found yet. Plug it in and press any button on it.';
    if (s || t) return s && t ? 'X56 stick and throttle found.' : s ? 'X56 stick found. Press a button on the throttle too.' : 'X56 throttle found. Press a button on the stick too.';
    return `${pads.map(p => plain(p.id)).join(' and ')} found.`;
  }
  begin() { this.lever = null; this.held = {}; }                               // a new flight: the lever's place counts at once
  // Where a lever stands, 0 to 1 and a little beyond at the stops. null: there is none, or nothing heard from it yet, which the browser gives as exactly 0
  place(k, m, by) { const raw = m[k] && by[m[k][0]]?.axes[m[k][1]]; return raw ? (raw * m[k][2] / STOP + 1) / 2 : null; }
  // Two levers, as on the X56: the one moved last is the throttle, linked together or not. have: where the throttle is now, perhaps set by a key
  follow(m, by, dt, have) {
    const at = {}; for (const k of LEVERS) { const v = this.place(k, m, by); if (v !== null) at[k] = v; } if (!(this.main in at)) this.main = LEVERS.find(k => k in at); if (!this.main) { this.main = 'thr'; return null; }
    const L = this.lever; if (!L) { this.lever = { from: at, aim: at[this.main], out: clamp(at[this.main]), live: false, still: 0 }; return this.lever.out; }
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
  power() { const pads = this.pads(), by = {}; for (const p of pads) by[nameOf(p.id)] ||= p; const m = this.map(pads), v = this.place(this.main, m, by) ?? this.place('thr', m, by); return v === null ? null : clamp(v); }
  // Where everything is now, called every frame. thr is null unless the lever is moving, so the number keys still work beside it
  read(dt = 1 / 60, have = null) {
    const pads = this.pads(), by = {}; for (const p of pads) by[nameOf(p.id)] ||= p; const m = this.map(pads);
    const axis = k => m[k] ? (by[m[k][0]]?.axes[m[k][1]] || 0) * m[k][2] : 0, down = k => !!(m[k] && by[m[k][0]]?.buttons[m[k][1]]?.pressed), press = k => { const d = down(k), was = this.held[k]; this.held[k] = d; return d && !was; };
    const thr = this.follow(m, by, dt, have);
    let glance = down('behind') ? LOOKS[4] : down('left') ? LOOKS[6] : down('right') ? LOOKS[2] : 0;
    for (const [n, p] of Object.entries(by)) { const h = p.axes[HAT]; if (h === undefined) continue; if (resting(h)) this.hats.add(n); else if (this.hats.has(n)) glance = LOOKS[Math.round((h + 1) * 3.5) % 8]; }
    return { roll: axis('roll'), pitch: axis('pitch'), yaw: axis('yaw'), thr, nudge: down('up') - down('down'), fire: down('fire') || down('fire2'), look: down('look') || down('look2'), view: press('view'), jam: press('jam'), glance };
  }

  // Setting up: each control is found by using it once. teach() starts, lesson(dt) runs every frame, both return what to tell the player
  snap() { return this.pads().map(p => ({ n: nameOf(p.id), a: [...p.axes], b: p.buttons.map(q => q.pressed) })); }
  teach() { if (!this.pads().length) return this.describe(); this.learn = { i: 0, out: {}, rest: this.snap(), was: this.snap(), wait: 0 }; return this.ask(); }
  ask() { const [k, , text] = STEPS[this.learn.i]; return text + (/roll|pitch/.test(k) ? '' : ' (or Skip)'); }
  skip() { if (!this.learn) return null; if (STEPS[this.learn.i][0] === 'back') this.learn.i++; return this.next(); }
  next() {
    const L = this.learn; L.i++; L.wait = 0; L.was = this.snap(); if (STEPS[L.i]?.[1] === 'hold') L.wait = 3; if (L.i < STEPS.length) return this.ask();
    this.saved = Object.keys(L.out).length ? L.out : this.saved; this.learn = null; this.begin(); return 'Set. ' + this.describe();
  }
  lesson(dt) {
    const L = this.learn; if (!L) return null; const now = this.snap(), [k, kind] = STEPS[L.i], used = (n, i) => Object.entries(L.out).some(([q, b]) => b[0] === n && b[1] === i && b.length === 3);
    if (kind === 'hold') { L.wait -= dt; if (L.wait > 0) return null; L.rest = now; return this.next(); }
    for (const p of now) {
      if (kind === 'button') { const was = L.was.find(q => q.n === p.n), i = p.b.findIndex((d, j) => d && !was?.b[j]); if (i >= 0) { L.out[k] = [p.n, i]; return this.next(); } continue; }
      const rest = L.rest.find(q => q.n === p.n); if (!rest) { L.rest.push(p); continue; }                                     // a device that only now woke up
      for (let i = 0; i < p.a.length; i++) { const d = p.a[i] - rest.a[i]; if (i === HAT && (resting(p.a[i]) || resting(rest.a[i])) || used(p.n, i) || Math.abs(d) < .7) continue; L.out[k] = [p.n, i, Math.sign(d)]; return this.next(); }
    }
    L.was = now; return null;
  }
}
