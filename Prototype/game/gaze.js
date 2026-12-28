// Looking around with the little thumb stick on the flight stick. Held over it swings the view, all the way round and up and down; let go,
// the view waits a moment and glides back to straight ahead, the short way. az: to the left is positive; el: up is positive, both radians
const TURN = 2.6, TILT = 1.4, UP = .5, DOWN = -1.1, WAIT = 1.2, HOME = .28, DEAD = .16;
const soft = v => { const a = Math.max(0, Math.abs(v) - DEAD) / (1 - DEAD); return Math.sign(v) * Math.min(1, a) ** 1.5; };

export class Gaze {
  constructor() { this.clear(); }
  clear() { this.az = this.el = this.rest = 0; this.vx = this.vy = 0; }
  get away() { return Math.abs(this.az) + Math.abs(this.el) > .004; }
  // x: right, y: up, -1 to 1. seat: from the cockpit a head only turns so far. back: straight ahead at once
  step(dt, x, y, seat = false, back = false) {
    const k = 1 - Math.exp(-dt / .07); this.vx += (soft(x) - this.vx) * k; this.vy += (soft(y) - this.vy) * k; if (soft(x) || soft(y)) this.rest = WAIT; else this.rest -= dt; if (back) this.rest = 0;
    this.az -= this.vx * TURN * dt; this.el = Math.min(UP, Math.max(DOWN, this.el + this.vy * TILT * dt)); if (seat) this.az = Math.min(2.7, Math.max(-2.7, this.az)); else if (Math.abs(this.az) > Math.PI) this.az -= Math.sign(this.az) * 2 * Math.PI;
    if (this.rest <= 0) { const h = Math.exp(-dt / HOME); this.az *= h; this.el *= h; if (!this.away) this.az = this.el = 0; }
  }
}
