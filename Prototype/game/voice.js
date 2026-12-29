// People speaking: your orders, your wingmen, the mechanic. The recordings are made by Tools/voices/make.py; a line that has none is silent, and its words are on the screen all the same.
import { sound } from './sound.js';
import { CALLS, aloud } from './voicelines.js';
const GAP = .5, DUCK = .55;                                                   // seconds of quiet between two voices; what is left of the engines while somebody speaks
export const voice = {
  on: true, lang: 'en', list: null, packs: {}, kept: new Map(), last: {}, now: null, asked: 0,
  // Which people you fly with. C: the campaign, if there is one. Lafayette's pilots were Americans in a French squadron. quiet: nobody speaks in the menu, a film, a replay or a lesson
  side(C, theirs, quiet = false) { this.quiet = quiet; this.lang = theirs ? 'de' : C?.id === 'lafayette' ? 'us' : C?.french ? 'fr' : 'en'; this.last = {}; this.hush(); if (!quiet) this.load(); },
  async load() { if (this.none) return; if (this.list) { this.pack(this.lang).catch(() => {}); return; } try { const r = await fetch('voices/list.json'); if (!r.ok) throw Error(r.status); this.list = await r.json(); } catch { this.none = true; } this.pack(this.lang).catch(() => {}); },
  // All recordings in one language are one file; the list says where in it each one lies (Tools/voices/pack.mjs)
  pack(lang) { return this.packs[lang] ??= fetch(`voices/${lang}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { delete this.packs[lang]; throw e; }); },
  hush() { const n = this.now; this.now = null; this.asked++; if (n) { try { n.s.stop(); } catch { /* over already */ } this.duck(1); } },
  duck(k) { sound.out?.gain.setTargetAtTime(.62 * k, sound.ctx.currentTime, .12); },
  // The recordings of one line by one person: several for some lines
  takes(who, line) { const l = this.list?.[this.lang]?.[who]?.[line]; return l?.length ? l : null; },
  // One of the calls. n: which of the wingmen, so that each keeps his own voice
  call(key, n = 0) {
    const C = CALLS[key], c = sound.ctx; if (!C || !this.on || this.quiet || !c) return false; const [who, weight, again] = C, t = c.currentTime;
    if (t < (this.last[key] ?? -1e9) + again || this.now && (this.now.weight >= weight || t < this.now.at + .25)) return false;
    const by = who === 'mate' ? 'mate' + (n % 2 + 1) : who, all = this.takes(by, key); if (!all) return false; this.last[key] = t; this.play(all[Math.random() * all.length | 0], { weight, shout: who !== 'mechanic' }); return true;
  },
  // Somebody on the ground, by the words on the screen
  tell(role, text, address, n = 0) { const c = sound.ctx; if (!this.on || !c) return false; const by = role === 'pilot' ? 'mate' + (n % 2 + 1) : 'mechanic', all = this.takes(by, aloud(text, address, this.lang === 'fr')); this.hush(); if (!all) return false; this.play(all[0], { weight: 5 }); return true; },
  async play([from, size], { weight, shout = false, vol = 1 }) {
    const c = sound.ctx, me = ++this.asked, lang = this.lang, file = lang + from;
    try {
      let b = this.kept.get(file); if (!b) { b = await c.decodeAudioData((await this.pack(lang)).slice(from, from + size)); this.kept.set(file, b); if (this.kept.size > 60) this.kept.delete(this.kept.keys().next().value); }
      if (me !== this.asked || c.state !== 'running') return; if (this.now) { const over = this.now; this.now = null; try { over.s.stop(); } catch { /* over already */ } }
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol * sound.volume; let n = s; if (shout) for (const [type, f] of [['highpass', 260], ['lowpass', 5200]]) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; n = n.connect(q); }   // through the wind
      n.connect(g).connect(sound.end); s.start(); this.now = { s, weight, at: c.currentTime }; this.duck(DUCK); const mine = this.now; s.onended = () => { if (this.now === mine) { this.duck(1); setTimeout(() => { if (this.now === mine) this.now = null; }, GAP * 1e3); } };
    } catch (e) { console.warn('No voice:', e.message); }
  },
  // An enemy sits behind you (duel.js says when): is a man of yours near enough to see it and tell you?
  warn(me, planes) { const at = planes.findIndex(p => p !== me && p.side === me.side && !p.out && Math.hypot(...p.pos.map((k, i) => k - me.pos[i])) < 1200); return at >= 0 && this.call('tail', at); },
};
