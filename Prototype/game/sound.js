// What you hear in the air: mixes the sounds made in synth.js. Music is in music.js.
import { clamp } from './sim.js';
import * as S from './synth.js';
const SOUND = 340, many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const sound = {
  ctx: null, others: [], volume: 1, engines: {}, kit: null, todo: [], was: {},
  // Browsers allow no sound until the player has pressed or clicked something
  start() {
    if (this.ctx) { if (!document.hidden) this.ctx.resume(); return; } try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), squash = c.createDynamicsCompressor(), stop = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = .62; this.master = c.createGain(); this.master.gain.value = this.volume; this.end = c.createGain();
      squash.threshold.value = -16; squash.ratio.value = 4; squash.attack.value = .004; squash.release.value = .16; stop.threshold.value = -3; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = .001; stop.release.value = .08; this.out.connect(squash).connect(this.master).connect(this.end).connect(stop).connect(c.destination);
      const B = (d, rate = c.sampleRate) => { const b = c.createBuffer(1, d.length, rate); b.copyToChannel(d, 0); return b; }, R = c.sampleRate, LOW = 12000; this.B = B;      // LOW: enough for sounds with no edge to them, and four times quicker to make
      const loop = (d, side = 0, f = 0, q = 1, type = 'bandpass') => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = d; s.loop = true; g.gain.value = 0; p.pan.value = side; let b = null, n = s; if (f) { b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n = s.connect(b); } n.connect(g).connect(p).connect(this.out); s.start(0, Math.random() * d.duration); return { b, g, s }; };
      const w = [B(S.wind(R, 3)), B(S.wind(R, 8))]; this.air = [loop(w[0], -.75, 700, .5, 'lowpass'), loop(w[1], .75, 700, .5, 'lowpass')]; this.wires = [[.0045, -.35], [.006, .3], [.009, 0]].map(([d, side], i) => Object.assign(loop(w[i % 2], side, 1500, 22), { d }));
      this.buffet = loop(B(S.buffet(LOW), LOW)); this.flap = loop(B(S.flap(R)), .3); this.roll = loop(B(S.roll(LOW), LOW)); this.flames = loop(B(S.flames(R))); this.front = loop(B(S.barrage(LOW), LOW));
      const kit = this.kit = {}, make = (name, n, f) => { kit[name] = []; for (let i = 0; i < n; i++) this.todo.push(() => kit[name].push(B(f(i)))); };
      for (const g in S.GUNS) make(g, 4, n => S.shot(R, g, n)); make('crack', 4, n => S.crack(R, n)); make('shell', 3, n => S.shell(R, n)); make('fragments', 1, () => S.fragments(R)); make('strike', 6, n => S.strike(R, n)); make('smash', 1, () => S.smash(R, 1)); make('wreck', 1, () => S.smash(R, 2)); make('backfire', 1, () => S.backfire(R)); make('creak', 4, n => S.creak(R, n));
      make('cock', 1, () => S.handle(R, S.COCK)); make('drum', 1, () => S.handle(R, S.DRUM)); make('jam', 1, () => S.handle(R, [[.01, 1100, 1], [.05, 640, .6]])); const next = () => { this.todo.shift()?.(); if (this.todo.length) setTimeout(next, 30); }; setTimeout(next, 200);      // one at a time, so the menu never stops for them
      this.mine = this.engine(); this.others = many(4, () => this.engine()); document.addEventListener('visibilitychange', () => document.hidden ? c.suspend() : c.resume());
    } catch (e) { console.warn('No sound:', e.message); this.ctx = null; }
  },
  setVolume(v) { this.volume = v; if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .05); },
  // Makes the engine sounds these aircraft need, before the flight and not during it
  ready(planes) { if (!this.ctx) return; for (const f of this.todo.splice(0)) f(); for (const a of planes) this.loops(S.engineOf(a.type, a.t.spins)); },
  loops(kind) { return this.engines[kind] ||= S.BANDS.map(rpm => this.B(S.engine(this.ctx.sampleRate, kind, rpm))); },
  engine() { const c = this.ctx, lp = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner(); lp.type = 'lowpass'; lp.Q.value = .5; lp.frequency.value = 900; g.gain.value = 0; lp.connect(g).connect(pan).connect(this.out); return { lp, g, pan, src: [], kind: null }; },
  // One engine: two neighbouring loops, each near its own speed, blended for the speed between them
  run(e, kind, rpm, vol, bright, side, shift = 1) {
    const c = this.ctx, t = c.currentTime; if (e.kind !== kind) { for (const s of e.src) s.s.stop(); e.src = this.loops(kind).map(b => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(e.lp); s.start(0, Math.random() * b.duration); return { s, g }; }); e.kind = kind; e.new = true; }
    const x = Math.max(150, rpm), B = S.BANDS; let i = 0; while (i < B.length - 2 && x > B[i + 1]) i++; const k = clamp(Math.log(x / B[i]) / Math.log(B[i + 1] / B[i]), 0, 1); e.src.forEach((s, j) => { const w = j === i ? Math.cos(k * Math.PI / 2) : j === i + 1 ? Math.sin(k * Math.PI / 2) : 0; s.g.gain.setTargetAtTime(w, t, .06); const to = x / B[j] * shift; e.new ? s.s.playbackRate.value = to : s.s.playbackRate.setTargetAtTime(to, t, .06); }); e.new = false;
    e.g.gain.setTargetAtTime(vol, t, .05); e.lp.frequency.setTargetAtTime(bright, t, .1); e.pan.pan.setTargetAtTime(clamp(side, -.9, .9), t, .06);
  },
  // Plays one sound: how loud, from which side, how soon, and how much of its edge is left
  play(name, vol, { side = 0, wait = 0, soft = 0, rate = 1 } = {}) {
    const c = this.ctx; const l = this.kit?.[name]; if (!c || !l?.length || vol < .004) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + wait; s.buffer = l[Math.random() * l.length | 0]; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = vol; p.pan.value = clamp(side, -.9, .9); let n = s; if (soft) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = soft; b.Q.value = .4; n = s.connect(b); } n.connect(g).connect(p).connect(this.out); s.start(t);
  },
  // Sound takes three seconds to cover a kilometre, and loses its edge on the way
  shot(d, own, side, ac = {}, swung = false) { const gun = S.gunOf(ac, swung); if (own) return this.play(gun, .8 + Math.random() * .1, { side: (Math.random() - .5) * .3 }); if (d < 1800) this.play(gun, 1 / (1 + d / 60), { side, wait: d / SOUND, soft: 260 + 7000 * Math.exp(-d / 210) }); },
  shell(d, side) { if (d > 3500) return; const w = d / SOUND, v = 1.3 / (1 + d / 150); this.play('shell', v, { side, wait: w, soft: 240 + 5000 * Math.exp(-d / 230) }); if (d < 90) this.play('fragments', .55 * (1 - d / 110), { side: side * .5, wait: w + .04 }); },
  crash(d, side) { if (d < 2500) this.play('wreck', 1.4 / (1 + d / 90), { side, wait: d / SOUND, soft: 300 + 8000 * Math.exp(-d / 260) }); },
  snap() { this.play('smash', 1.1); this.play('creak', .8, { rate: .7 }); }, hit() { this.play('strike', .75, { side: Math.random() - .5 }); }, bump() { this.play('strike', .5, { rate: .45 }); this.play('creak', .3); }, cock() { this.play('cock', .5, { side: .2 }); },
  // others: [{ ac, d, side, pull }] nearest first; pull is how fast it is closing, metres a second.
  // more: { own: { d, side, pull } when you watch your own aircraft from a fixed point; lines: metres to the front; low: metres above the ground; bullets, right: for rounds passing close }
  tick(ac, quiet, others = [], inside = true, more = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, set = (p, v, k = .07) => p.setTargetAtTime(v, t, k), q = quiet ? 0 : 1, v = ac.speed, w = this.was, far = more.own, E = ac.t.spins, up = !ac.rolling, near = far ? 1.7 / (1 + (far.d / 34) ** 1.3) : 1, doppler = o => SOUND / clamp(SOUND - o.pull, 200, 480);
    // A failing engine drops beats. A rotary has no real tickover: its pilot cuts the spark with a button and lets it catch again
    const sick = ac.hp.engine < .6 && Math.random() < (.6 - ac.hp.engine) * .5; if (sick && !w.sick && q && Math.random() < .35) this.play('backfire', .45 * near); w.sick = sick;
    const blip = E && ac.throttle < .14 && !ac.crashed && (t % 1.7) > (up ? 1 : .62); if (w.blip && !blip && q && ac.rpm > 250) this.play('backfire', .2 * near, { rate: 1.2 }); w.blip = blip;
    const on = ac.rpm < 160 || ac.crashed || ac.dead && ac.hp.engine <= 0 ? 0 : 1, pull = ac.throttle * ac.hp.engine; this.run(this.mine, S.engineOf(ac.type, E), ac.rpm, q * on * near * (sick ? .4 : 1) * (blip ? .16 : 1) * (.5 + .5 * pull), (inside ? 1300 : 2000) + (inside ? 2700 : 4500) * pull * (far ? Math.exp(-far.d / 200) : 1), far ? far.side : 0, far ? doppler(far) : 1);
    // Wind: louder on the cheek you are slipping toward. Wires hum at a fifth of the speed divided by their thickness, as a wire in a stream does
    const blow = clamp((v - 10) / 62, 0, 1.2) ** 1.4, ear = far ? .1 * near : inside ? 1 : .5, slip = clamp((ac.beta || 0) * 3, -.7, .7); this.air.forEach((a, i) => { set(a.g.gain, q * ear * blow * .62 * (1 + (i ? 1 : -1) * slip)); set(a.b.frequency, 260 + v * 17); }); for (const l of this.wires) { set(l.g.gain, q * ear * clamp((v - 33) / 45, 0, 1.2) ** 2 * 1.5); set(l.b.frequency, clamp(.2 * v / l.d, 200, 6000), .15); }
    const flying = up && !ac.crashed; set(this.buffet.g.gain, q * ear * (flying ? clamp(((ac.alpha || 0) - .22) / .1, 0, 1) * clamp(v / 35, 0, 1) * .8 : 0)); set(this.flap.g.gain, q * ear * (flying ? clamp((.92 - ac.hp.spar) * 1.3 + (ac.broken ? .7 : 0), 0, 1) * clamp(v / 50, 0, 1.2) * .5 : 0)); set(this.roll.g.gain, q * (far ? near : 1) * (ac.rolling ? clamp((ac.run ?? v) / 24, 0, 1) * .75 : 0)); set(this.flames.g.gain, q * near * (ac.fire ? .75 : 0), .3);
    const lines = more.lines ?? 1e5, low = more.low ?? 1000; set(this.front.g.gain, q * .5 / (1 + (Math.hypot(lines, low) / 2600) ** 1.6), .5); set(this.front.s.playbackRate, 1);
    if (q) {
      if (ac.stress > .74 && !ac.broken && !ac.crashed && t > (w.creak || 0)) { this.play('creak', clamp((ac.stress - .7) * 3, .1, .9) * ear); w.creak = t + .5 - .35 * clamp((ac.stress - .74) * 4, 0, 1); }
      if (ac === w.ac) { if (ac.reload > 0 && !w.reload) this.play('drum', .5); if (ac.jam && !w.jam) this.play('jam', .6); } w.ac = ac; w.reload = ac.reload > 0; w.jam = ac.jam;
      if (!far) for (const b of more.bullets || []) { if (b.by === ac || b.heard) continue; const p = b.p.map((x, i) => x - ac.pos[i]), u = b.v.map((x, i) => x - ac.v[i]), s = -(p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2); if (s > 0) continue; b.heard = true; const m = p.map((x, i) => x + u[i] * s), d = Math.hypot(...m); if (d < 16) this.play('crack', .75 / (1 + (d / 5) ** 1.5), { side: more.right ? (m[0] * more.right[0] + m[1] * more.right[1] + m[2] * more.right[2]) / (d + .5) : 0 }); }
    }
    this.others.forEach((e, i) => { const o = others[i]; if (!o || quiet || o.ac.rpm < 160) return set(e.g.gain, 0); const k = S.engineOf(o.ac.type, o.ac.t.spins); if (!this.engines[k]) return set(e.g.gain, 0); this.run(e, k, o.ac.rpm, 1.5 / (1 + (o.d / 34) ** 1.3), 300 + 5200 * Math.exp(-o.d / 200), o.side, doppler(o)); });
  } };
