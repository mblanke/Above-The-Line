// What a two-seater carries under its wings and in its floor: bombs, and a camera that looks straight down. Rules only; seatview.js draws them.
// Sources and what is guessed: docs/two-seaters.md
import { G, air, clamp, toWorld } from './sim.js';
import { ground } from './country.js';

// last: the speed at which it stops gaining, m/s (ESTIMATE). near: metres within which it wrecks a shed (ESTIMATE). k: how large its burst is drawn
export const BOMBS = {
  65: { kg: 29.5, name: '65 lb bomb', last: 215, near: 17, k: 1.15 },
  20: { kg: 9, name: '20 lb bomb', last: 190, near: 14, k: .75 }, 112: { kg: 51, name: '112 lb bomb', last: 240, near: 26, k: 1.5 }, 12.5: { kg: 12.5, name: '12.5 kg bomb', last: 195, near: 15, k: .8 },
};
// One step of a fall. The same sum is used for the fall itself, for the sight and for the picture
export function fall(q, kind, dt) { const v = q.v, w = air.wind, k = G / BOMBS[kind].last ** 2, x = v[0], y = v[1], s = Math.hypot(...v); v[0] -= k * s * x * dt; v[1] -= k * s * y * dt; v[2] += (G - k * s * v[2]) * dt; q.p[0] += (v[0] + (w[0] || 0)) * dt; q.p[1] += (v[1] + (w[1] || 0)) * dt; q.p[2] += v[2] * dt; }
export const down = p => -p[2] <= ground(p[0], p[1]);
// Where a bomb would land if it were let go now, and how long it would take
export function impact(a, kind) { const q = { p: [...a.pos], v: [...a.v] }; let t = 0; for (; t < 40 && !down(q.p); t += .05) fall(q, kind, .05); return { at: [q.p[0], q.p[1]], t }; }

export class Rack {
  constructor(a, kind, n) { this.a = a; this.kind = kind; this.left = this.n = n; this.wait = 0; this.falling = []; this.fell = []; }
  // Let one go. Answers false when there is nothing to drop or the last has only just gone
  drop(b) { const a = this.a; if (!this.left || this.wait > 0 || a.out || a.rolling) return false; this.left--; this.wait = .32; const side = this.left % 2 ? .9 : -.9, p = toWorld(a.q, [0, side, .75]).map((k, i) => k + a.pos[i]); this.falling.push({ p, v: [...a.v] }); b.events.push({ kind: 'bomb away', by: a, at: [...p], v: [...a.v], load: this.kind }); return true; }
  step(b, dt) {
    this.wait = Math.max(0, this.wait - dt); for (const q of this.falling) { fall(q, this.kind, dt); if (down(q.p)) { q.done = true; const at = [q.p[0], q.p[1], -ground(q.p[0], q.p[1])], on = (b.targets || []).filter(t => hits(t, at, this.kind)); for (const t of on) { t.hit = true; if (this.a === b.player) t.mine = true; } this.fell.push(at); b.events.push({ kind: 'bombed', by: this.a, at, load: this.kind, on: on.map(t => [...t.at, -ground(...t.at)]) }); } } this.falling = this.falling.filter(q => !q.done);
  }
}
// target: { at: [north, east], n, e } with half its size to the north and to the east
export const miss = (t, at) => Math.hypot(Math.max(0, Math.abs(at[0] - t.at[0]) - (t.n || 0)), Math.max(0, Math.abs(at[1] - t.at[1]) - (t.e || 0)));
export const hits = (t, at, kind) => miss(t, at) <= BOMBS[kind].near;

// ---------- the camera ----------
// A 4 by 5 inch plate behind a lens of 10 inches: the angles are half the short side and half the long side. Lens and plate: docs/two-seaters.md. 18 plates to a flight is an ESTIMATE
export const LENS = { across: Math.atan(2.5 / 10), along: Math.atan(2 / 10) }, SPOILT = .2, HIGH = 2700, LOW = 900;
export class Camera {
  constructor(a, n = 18) { this.a = a; this.left = this.n = n; this.wait = 0; this.plates = []; }
  // How far the camera leans from the plumb line, in radians
  get lean() { const d = toWorld(this.a.q, [0, 0, 1]); return Math.acos(clamp(d[2])); }
  get high() { const p = this.a.pos; return this.a.alt - ground(p[0], p[1]); }
  // Why a plate now would be no good, in a few words, or nothing
  get fault() { return this.lean > SPOILT ? 'Hold her level' : this.high < LOW ? 'Too low' : this.high > HIGH ? 'Too high' : ''; }
  // Is this place on the ground inside the plate? By the real angle from the lens, so a leaning aeroplane photographs the wrong field
  shows(p, pad = 1) { const a = this.a, l = a.local([p[0], p[1], -ground(p[0], p[1])]); return l[2] > 1 && Math.abs(l[1]) < l[2] * Math.tan(LENS.across) * pad && Math.abs(l[0]) < l[2] * Math.tan(LENS.along) * pad; }
  expose(b, strip) {
    if (!this.left || this.wait > 0 || this.a.out || this.a.rolling) return null; const a = this.a, fault = this.fault; this.left--; this.wait = 2.6; let fresh = 0; if (!fault) for (const c of strip || []) if (!c.seen && this.shows(c.at)) { c.seen = true; fresh++; }
    const p = { n: this.n - this.left, t: b.t, pos: [...a.pos], q: [...a.q], psi: a.psi, high: this.high, fault, fresh }; this.plates.push(p); b.events.push({ kind: 'plate', by: a, n: p.n, fault, fresh }); return p;
  }
  step(b, dt) { this.wait = Math.max(0, this.wait - dt); }
}
