// People speaking: your orders, your wingmen, the mechanic. The recordings are made by Tools/voices/make.py; a line that has none is silent, and its words are on the screen all the same.
import { sound } from './sound.js';
import { CALLS, aloud } from './voicelines.js';
const GAP = .5, DUCK = .55;                                                   // seconds of quiet between two voices; what is left of the engines while somebody speaks
export const voice = {
  on: true, lang: 'en', list: null, kept: new Map(), last: {}, now: null, asked: 0,
  // Which people you fly with
  side(id, theirs) { this.lang = theirs ? 'de' : id === 'lafayette' ? 'us' : 'en'; this.last = {}; this.hush(); this.load(); },
  async load() { if (this.list || this.none) return; try { const r = await fetch('voices/list.json'); if (!r.ok) throw Error(r.status); this.list = await r.json(); } catch { this.none = true; } },
  hush() { const n = this.now; this.now = null; this.asked++; if (n) { try { n.s.stop(); } catch { /* over already */ } this.duck(1); } },
  duck(k) { sound.out?.gain.setTargetAtTime(.62 * k, sound.ctx.currentTime, .12); },
  // The recordings of one line by one person: several for some lines
  takes(who, line) { const l = this.list?.[this.lang]?.[who]?.[line]; return l?.length ? l : null; },
  // One of the calls. n: which of the wingmen, so that each keeps his own voice
  call(key, n = 0) {
    const C = CALLS[key], c = sound.ctx; if (!C || !this.on || !c) return false; const [who, weight, again] = C, t = c.currentTime;
    if (t < (this.last[key] ?? -1e9) + again || this.now && (this.now.weight >= weight || t < this.now.at + .25)) return false;
    const by = who === 'mate' ? 'mate' + (n % 2 + 1) : who, all = this.takes(by, key); if (!all) return false; this.last[key] = t; this.play(all[Math.random() * all.length | 0], { weight, shout: who !== 'mechanic' }); return true;
  },
  // Somebody on the ground, by the words on the screen
  tell(role, text, address, n = 0) { const c = sound.ctx; if (!this.on || !c) return false; const by = role === 'pilot' ? 'mate' + (n % 2 + 1) : 'mechanic', all = this.takes(by, aloud(text, address)); this.hush(); if (!all) return false; this.play(all[0], { weight: 5 }); return true; },
  async play(file, { weight, shout = false, vol = 1 }) {
    const c = sound.ctx, me = ++this.asked;
    try {
      let b = this.kept.get(file); if (!b) { b = await c.decodeAudioData(await (await fetch('voices/' + file)).arrayBuffer()); this.kept.set(file, b); if (this.kept.size > 60) this.kept.delete(this.kept.keys().next().value); }
      if (me !== this.asked || c.state !== 'running') return; if (this.now) { const over = this.now; this.now = null; try { over.s.stop(); } catch { /* over already */ } }
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol * sound.volume; let n = s; if (shout) for (const [type, f] of [['highpass', 260], ['lowpass', 5200]]) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; n = n.connect(q); }   // through the wind
      n.connect(g).connect(sound.end); s.start(); this.now = { s, weight, at: c.currentTime }; if (shout) this.duck(DUCK); const mine = this.now; s.onended = () => { if (this.now === mine) { this.duck(1); setTimeout(() => { if (this.now === mine) this.now = null; }, GAP * 1e3); } };
    } catch (e) { console.warn('No voice:', e.message); }
  },
  // Watches your back, ten times a second: somebody behind you with his nose on you, while a man of yours is near enough to see it
  watch(me, planes) {
    if (!this.on || !this.list || me.out || me.rolling) return; const near = (a, b) => Math.hypot(...a.pos.map((k, i) => k - b.pos[i]));
    const at = planes.findIndex(p => p !== me && p.side === me.side && !p.out && near(p, me) < 1200); if (at < 0) return;
    if (planes.some(f => { if (f.side === me.side || f.out || f.tame || near(f, me) > 320) return false; const l = f.local(me.pos), m = me.local(f.pos); return l[0] > 0 && Math.hypot(l[1], l[2]) < l[0] * .3 && m[0] < 0 && Math.hypot(m[1], m[2]) < -m[0]; })) this.call('tail', at);
  },
};
