// Develops the photographs of a flight. In the air nothing is drawn or copied for them: a press of the key notes only the moment and where the camera was.
// When you have landed and are reading the report, each moment is built up again from the tape (recorder.js) behind the page, a few milliseconds at a time, and drawn once.
import * as THREE from 'three';
import { breath } from './pieces.js';

const V = () => new THREE.Vector3(),
  WIDE = 1500; // points across a print

// Where the photographer is. a, b: positions (three's axes) of what is in the picture; sun: the way to the light. Returns { from, to, fov }
export function stand(kind, { a, b = null, others = [], sun, psi = 0, wind = null }) {
  const up = new THREE.Vector3(0, 1, 0);
  if ((kind === 'fall' || kind === 'near') && b && a.distanceTo(b) < 170 && a.distanceTo(b) > 6) {
    // he fills the front of the picture, and you are behind him: or the other way about where that is the better light
    const line = b.clone().sub(a),
      far = line.length();
    line.normalize();
    const side = new THREE.Vector3().crossVectors(line, up).normalize();
    if (side.dot(sun) < 0) side.negate();
    const from = a.clone().addScaledVector(line, -11).addScaledVector(side, 5.5).addScaledVector(up, 2.4),
      to = a.clone().addScaledVector(line, Math.min(9, far * 0.3));
    return { from, to, fov: 44 };
  }
  if (kind === 'flight' && others.length) {
    const all = [a, ...others],
      mid = all.reduce((s, p) => s.add(p), V()).divideScalar(all.length),
      R = Math.max(...all.map(p => p.distanceTo(mid)));
    // from beyond your own machine, so that the largest one is yours and the rest stand behind it
    const out = a.clone().sub(mid).setY(0);
    if (out.lengthSq() < 1) out.set(sun.x, 0, sun.z);
    out.normalize();
    const lit = new THREE.Vector3(sun.x, 0, sun.z).normalize();
    out.addScaledVector(lit, 0.45).normalize();
    const from = a
      .clone()
      .addScaledVector(out, 13)
      .add(new THREE.Vector3(0, 2.8, 0));
    return { from, to: a.clone().lerp(mid, Math.min(0.4, 7 / Math.max(R, 1))), fov: 46 };
  }
  if (kind === 'wreck') {
    // well back and on the side the wind comes from, or there is nothing in the picture but smoke
    const d = new THREE.Vector3(sun.x, 0, sun.z).normalize();
    if (wind?.lengthSq() > 1) d.multiplyScalar(0.5).addScaledVector(wind.clone().setY(0).normalize(), -1).normalize();
    return {
      from: a
        .clone()
        .addScaledVector(d, 27)
        .add(new THREE.Vector3(0, 7, 0)),
      to: a.clone().add(new THREE.Vector3(0, 1.5, 0)),
      fov: 40,
    };
  }
  // one machine alone: three quarters from ahead or from behind, on the side of the light
  const best = [2.45, -2.45, 0.75, -0.75]
    .map(k => {
      const h = -psi + k,
        d = new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
      return { d, s: d.dot(sun) + (Math.abs(k) > 2 ? 0.25 : 0) };
    })
    .sort((p, q) => q.s - p.s)[0].d;
  const R = kind === 'balloon' ? 75 : 12.5;
  return {
    from: a
      .clone()
      .addScaledVector(best, R)
      .add(new THREE.Vector3(0, kind === 'balloon' ? -6 : 2.2, 0)),
    to: a.clone(),
    fov: kind === 'balloon' ? 42 : 40,
  };
}

// Which part of the canvas becomes the print, and how large that is
export function crop({ width: w, height: h }, wide = 3 / 2) {
  const k = wide || w / h,
    cw = Math.min(w, h * k),
    ch = cw / k,
    pw = Math.round(Math.min(wide ? WIDE : 1920, Math.max(cw, 900)));
  return { x: (w - cw) / 2, y: (h - ch) / 2, cw, ch, pw, ph: Math.round(pw / k) };
}
// The middle of the canvas as a print. wide: its shape, or null for the whole of it
export function print(canvas, wide = 3 / 2) {
  const { x, y, cw, ch, pw, ph } = crop(canvas, wide),
    out = document.createElement('canvas');
  out.width = pw;
  out.height = ph;
  const g = out.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, x, y, cw, ch, 0, 0, pw, ph);
  return out;
}
export const bottle = c =>
  new Promise((ok, no) => c.toBlob(b => (b ? ok({ blob: b, w: c.width, h: c.height }) : no(new Error('No picture'))), 'image/jpeg', 0.88));

let hand = null; // the worker that makes the prints; false where there is none
const jobs = new Map();
function helper() {
  if (hand !== null) return hand;
  try {
    if (!window.OffscreenCanvas) throw new Error('not here');
    hand = new Worker(new URL('./print-worker.js', import.meta.url), { type: 'module' });
    hand.onmessage = ({ data: { id, blob, bad } }) => {
      const j = jobs.get(id);
      jobs.delete(id);
      bad ? j?.no(new Error(bad)) : j?.ok(blob);
    };
    hand.onerror = () => {
      hand = false;
      for (const j of jobs.values()) j.no(new Error('No worker'));
      jobs.clear();
    };
  } catch {
    hand = false;
  }
  return hand;
}
let count = 0;
// The same as bottle(print(canvas)), but the page is not held up. To be called right after the picture was drawn.
// take: fetches a part of it back from the graphics card (sky.take)
export async function snap(canvas, wide, take) {
  if (!take || !helper()) return bottle(print(canvas, wide));
  const c = crop(canvas, wide),
    cw = Math.floor(c.cw),
    ch = Math.floor(c.ch),
    { pw: w, ph: h } = c,
    dots = await take(Math.round(c.x), Math.round(canvas.height - c.y - c.ch), cw, ch),
    blob = await new Promise((ok, no) => {
      if (!hand) return no(new Error('No worker'));
      const id = ++count;
      jobs.set(id, { ok, no });
      hand.postMessage({ id, dots, cw, ch, w, h }, [dots.buffer]);
    });
  return { blob, w, h };
}

export class Darkroom {
  // g: what the game lends: begin(tape) puts the film on, alive() says whether we still have the stage, lay(film, shot), back(film, t) winds it (a generator, in pieces), run(film, s) plays it,
  //    aim(film, shot) places the camera, ground() waits for the land, draw() returns the canvas, dry() waits until the graphics card has finished what it was given, take() fetches part of the picture back from it, end() gives the stage back; done(shot, picture)
  constructor(g) {
    this.g = g;
    this.queue = [];
    this.busy = null;
    this.renders = 12; // the clouds are drawn a little at a time and need several pictures to come clear
    this.stats = { made: 0, longest: 0, loading: 0, winding: 0, playing: 0, first: 0, drawing: 0, print: 0 }; // the longest the page was held up, in ms: by placing the camera, by putting the film on, by winding it back, by playing it, by the first picture of a place, by one of those after it, and by the last, which is printed
  }
  // shots: [{ t, kind, ... }]
  add(tape, shots, more = {}) {
    if (tape && shots.length) this.queue.push({ tape, shots: [...shots], tries: 0, ...more });
  }
  get waiting() {
    return this.queue.reduce((n, q) => n + q.shots.length, 0);
  }
  // Works through what is waiting. Safe to call at any time: a second call waits for the first
  work() {
    if (!this.queue.length && !this.busy) return Promise.resolve();
    return (this.busy ||= this.all()
      .catch(e => {
        console.warn('No photographs:', e);
        this.queue.shift();
      })
      .finally(() => (this.busy = null)));
  }
  async all() {
    const { g } = this;
    while (this.queue.length) {
      const job = this.queue[0];
      if (!g.alive()) return;
      if (++job.tries > 4) {
        this.queue.shift();
        continue;
      }
      let film = null;
      try {
        while (job.shots.length) {
          const shot = job.shots[0];
          if (!(await g.lay(job.tape, shot, film)) || !g.alive(film)) return;
          film ||= this.timed(() => g.begin(job.tape), 'loading');
          if (!(await this.wind(film, shot))) return;
          g.aim(film, shot);
          await g.ground();
          if (!g.alive(film)) return;
          this.timed(() => g.aim(film, shot));
          const c = await this.drawn(shot);
          if (!c) return;
          job.shots.shift();
          this.stats.made++;
          await g.done(job, shot, c);
        }
        this.queue.shift();
      } finally {
        if (film) g.end(film);
      }
    }
  }
  // The four seconds before the moment are played without sound, so that the smoke hangs where it should
  async wind(film, shot) {
    const from = Math.max(0, shot.t - 4);
    const back = this.g.back(film, from);
    try {
      for (let on = true; on; ) {
        on = this.timed(() => {
          const t = performance.now();
          while (performance.now() - t < 7) if (back.next().done) return false;
          return true;
        }, 'winding');
        await breath();
        if (!this.g.alive(film)) return false;
      }
    } finally {
      back.return();
    }
    let left = Math.round((shot.t - from) * 30);
    const step = (shot.t - from) / Math.max(1, left);
    while (left > 0) {
      await breath();
      if (!this.g.alive(film)) return false;
      this.timed(() => {
        const t = performance.now();
        do this.g.run(film, step);
        while (--left > 0 && performance.now() - t < 7);
      }, 'playing');
    }
    return true;
  }
  async drawn(shot) {
    for (let i = 1; i < this.renders; i++) {
      this.timed(() => this.g.draw(i === 1), i === 1 ? 'first' : 'drawing');
      await breath();
      await this.g.dry?.(); // or the pictures pile up on the graphics card, and the page has to wait for all of them at once
      if (!this.g.alive()) return null;
    }
    return this.timed(() => snap(this.g.draw(this.renders === 1), shot.kind === 'mine' ? null : 3 / 2, this.g.take), 'print');
  }
  timed(f, what = 'longest') {
    const t = performance.now(),
      r = f();
    this.stats[what] = Math.max(this.stats[what], performance.now() - t);
    return r;
  }
}
