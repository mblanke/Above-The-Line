// Two whole games in one process, with a pretend line between them that is as slow and leaky as you like. Used by shared.test.mjs; the pilots are stand-ins
import { Shared } from '../game/shared.js';
import { Line, readWord, tidy } from '../game/friendly.js';
import { Pilot, dist, rng } from '../game/sim.js';
import { ground } from '../game/battle.js';

export const LINES = { home: { lag: 2, jitter: 1, loss: 0 }, town: { lag: 20, jitter: 6, loss: 0.005 }, ocean: { lag: 75, jitter: 20, loss: 0.02 }, awful: { lag: 150, jitter: 90, loss: 0.15 } };

export class TwoGames {
  // skew: how much later the second computer was started, in ms. spoil: changes what the guest sends
  constructor({ plan = {}, host = 'camel', guest = 'camel', line = LINES.town, seed = 5, skew = 987654, spoil = null, skills = [0.75, 0.75], fps = [60, 60] } = {}) {
    this.t = 5000;
    this.dice = rng(seed);
    this.wire = [];
    this.bytes = [0, 0];
    this.ends = [0, 1].map(i => {
      const end = { i, log: [], frame: 0, left: 0, fps: fps[i], cut: false };
      end.line = new Line({
        host: i === 0,
        now: () => this.t + (i ? skew : 0),
        send: b => {
          this.bytes[i] += b.length;
          if (this.cut || this.dice() < line.loss) return;
          const go = () => this.wire.push({ at: this.t + line.lag + this.dice() * line.jitter, to: 1 - i, b: spoil && i ? spoil(b.slice()) : b.slice() });
          go();
          if (this.dice() < line.loss) go(); // some arrive twice
        },
        hear: w => {
          const q = readWord(w);
          end.log.push(w.k);
          if (q) end.run.hear(q);
        },
        sky: b => end.run.sky(b),
      });
      const names = ['Anna', 'Bert'];
      end.run = new Shared({ id: 1, seed: 1234 + seed, plan: tidy(plan), host, guest, hosting: i === 0, names, say: w => end.line.say(w), show: b => end.line.pump(b), time: () => end.line.time });
      end.pilot = new Pilot(end.run.me, skills[i], rng(seed * 7 + i));
      end.fly = dt => {
        const { me, foesLeft } = end.run,
          foe = foesLeft.sort((a, b) => dist(a.pos, me.pos) - dist(b.pos, me.pos))[0],
          g = ground(me.pos[0], me.pos[1]);
        if (me.crashed) return;
        if (foe) end.pilot.think(foe, dt, g);
        else end.pilot.go([me.pos[0] + 3000, me.pos[1], me.pos[2]], dt, g);
      };
      return end;
    });
  }
  get runs() {
    return this.ends.map(e => e.run);
  }
  // One millisecond after another
  go(secs, each = () => {}) {
    for (let k = 0; k < secs * 1000; k++) {
      this.t++;
      const due = this.wire.filter(w => w.at <= this.t);
      if (due.length) {
        this.wire = this.wire.filter(w => w.at > this.t);
        for (const w of due) this.ends[w.to].line.take(w.b);
      }
      for (const e of this.ends) {
        if (this.t % 50 === e.i * 7) e.line.pump();
        e.left += 1;
        if (e.stopped || e.left < 1000 / e.fps) continue;
        e.frame += Math.min(e.left, 50) / 1000;
        e.left = 0;
        while (e.frame >= 1 / 120 && !e.run.done) {
          e.fly(1 / 120);
          e.run.step(1 / 120);
          e.frame -= 1 / 120;
          for (const q of e.run.b.take()) e.log.push(q.kind), (e.events ||= []).push(q);
        }
      }
      each(this);
      if (this.runs.every(r => r.done)) return true;
    }
    return false;
  }
}
