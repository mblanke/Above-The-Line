// Sets houses, trees and gardens on the ground again when finer ground has come in under them. Everything is walked through
// once; after that only what stands on the piece that came. A little each frame, so that flying stays smooth. No graphics.
const CELL = 512,
  EDGE = 24, // metres: a thing may take its height a little beside the place where it stands
  GAP = 32; // things that lie this close in the list go to the graphics card together
const key = (x, y) => (x + 4096) * 8192 + y + 4096;

export class Settler {
  // O: an Object3D to work with; height: north, east -> metres
  constructor(O, height) {
    Object.assign(this, { O, height, due: new Map(), job: 0, i: 0 });
  }
  // News of a tile: its side in metres and its number eastwards and northwards
  came(S, i, j) {
    const c = v => Math.floor(v / CELL);
    for (let x = c(i * S - EDGE); x <= c((i + 1) * S + EDGE); x++)
      for (let y = c(j * S - EDGE); y <= c((j + 1) * S + EDGE); y++) this.due.set(key(x, y), true);
  }
  open(job) {
    const Y = job.yard;
    return Y
      ? { a: Y.geometry.attributes.position, n: Y.geometry.attributes.position.count, o: 1, step: 3 }
      : { a: job.I.instanceMatrix, n: job.list.length, o: 13, step: 16 };
  }
  // The height one thing should have, put in its place. True if that moved it
  set(job, a, i) {
    let o, h;
    if (job.yard) {
      o = i * 3 + 1;
      h = this.height(-a.array[o + 1], a.array[o - 1]) + job.yard.userData.lift;
    } else {
      job.put(this.O, job.list[i]);
      o = i * 16 + 13;
      h = this.O.position.y;
    }
    if (Math.abs(h - a.array[o]) <= 0.04) return false;
    a.array[o] = h;
    return true;
  }
  // Goes on with the work for some ms. all: the jobs as they are now. True once nothing is left to do
  work(all, ms) {
    const t0 = performance.now(),
      late = () => performance.now() - t0 > ms;
    if (all.every(job => !job.set && !job.from)) this.due.clear(); // the walk will see to it
    // whatever is new is walked through from end to end
    for (const job of all) {
      if (job.set) continue;
      const { a, n, o, step } = this.open(job),
        squares = (job.at ||= new Map()); // which things stand in which square of the map
      let i = job.from || 0,
        lo = -1,
        hi = 0,
        full = false;
      for (; i < n; i++) {
        if (i % 64 === 63 && late()) {
          full = true;
          break;
        }
        if (this.set(job, a, i)) {
          if (lo < 0) lo = i;
          hi = i;
        }
        const q = o + i * step,
          k = key(Math.floor(a.array[q - 1] / CELL), Math.floor(-a.array[q + 1] / CELL)),
          l = squares.get(k);
        if (l) l.push(i);
        else squares.set(k, [i]);
      }
      if (lo >= 0) {
        a.addUpdateRange(lo * step, (hi - lo + 1) * step);
        a.needsUpdate = true;
      }
      job.from = i;
      if (full) return false;
      job.set = true;
    }
    // then the squares where ground has come in
    for (const k of this.due.keys()) {
      if (k !== this.k) [this.k, this.job, this.i] = [k, 0, 0];
      for (; this.job < all.length; this.job++, this.i = 0) {
        const job = all[this.job],
          list = job.at.get(k);
        if (!list) continue;
        const { a, step } = this.open(job);
        let lo = -1,
          hi = 0,
          full = false;
        const send = () => {
          if (lo < 0) return;
          a.addUpdateRange(lo * step, (hi - lo + 1) * step);
          a.needsUpdate = true;
          lo = -1;
        };
        for (; this.i < list.length; this.i++) {
          if (this.i % 64 === 63 && late()) {
            full = true;
            break;
          }
          const i = list[this.i];
          if (!this.set(job, a, i)) continue;
          if (lo >= 0 && i - hi > GAP) send();
          if (lo < 0) lo = i;
          hi = i;
        }
        send();
        if (full) return false;
      }
      this.due.delete(k);
      this.k = null;
    }
    return true;
  }
}
