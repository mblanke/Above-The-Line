// The music: which piece plays when, and the changes between them. The pieces are written in Tools/music/compose.py.
import { sound } from './sound.js';
const FLYING = ['stalk', 'fight', 'blaze', 'down', 'clear'], LAYERS = FLYING.slice(0, 3), BEAT = 60 / 138; // the fight is three layers of the same bars, all running together, and mood says which are heard
export const music = {
  want: null, now: null, volume: 1, level: 'all', heat: 0, close: 0, fury: 0, mood: 0, buffers: {}, list: null,
  setVolume(v) { this.volume = v; if (this.bus) this.bus.gain.setTargetAtTime(v * .85, sound.ctx.currentTime, .1); }, setLevel(l) { this.level = l; this.scene(this.want, true); },
  // name: a piece in music/tracks.json, or null for silence. fade: seconds for the old piece to die away
  scene(name, again = false, fade = 1.6) {
    if (name === this.want && !again) return;
    this.want = name;
    const play = this.level === 'off' || (FLYING.includes(name) && this.level !== 'all') ? null : name;
    if (play !== this.now?.name) { this.stop(fade); if (play) this.play(play); }
  },
  stop(fade) {
    const n = this.now; this.now = null; if (!n) return; n.over = true; clearTimeout(n.next); if (!n.g) return;
    const t = sound.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 4);
    setTimeout(() => n.src.forEach(s => { try { s.stop(); } catch { /* never started */ } }), fade * 1300);
  },
  // The sound of one piece, fetched once
  async take(name) { this.list ||= await (await fetch('music/tracks.json')).json(); return this.buffers[name] ||= await sound.ctx.decodeAudioData(await (await fetch('music/' + this.list[name].file)).arrayBuffer()); },
  async play(name) {
    const c = sound.ctx, n = this.now = { name, src: [] }; if (!c) return; if (!this.bus) { this.bus = c.createGain(); this.bus.connect(sound.end); this.setVolume(this.volume); }
    try {
      const parts = name === 'fight' ? LAYERS : [name]; for (const k in this.buffers) if (k !== name && !FLYING.includes(k)) delete this.buffers[k];
      const all = await Promise.all(parts.map(k => this.take(k))), T = this.list[name]; if (n.over) return;
      n.g = c.createGain(); n.g.connect(this.bus); n.parts = parts.map(() => { const g = c.createGain(); g.connect(n.g); return g; }); if (parts.length > 1) this.blend(n, .01);
      let at = n.from = c.currentTime + .08;
      // the next time round starts on the beat while the last notes still ring
      const lay = () => {
        all.forEach((b, i) => { const s = c.createBufferSource(); s.buffer = b; s.connect(n.parts[i]); s.start(at); n.src.push(s); }); n.src.splice(0, n.src.length - 3 * all.length); if (!T.loop) return; at += T.length;
        const again = () => { if (n.over) return; if (c.state === 'running' && at - c.currentTime < 4) return lay(); n.next = setTimeout(again, 1000); }; n.next = setTimeout(again, 1000);
      }; lay();
    } catch (e) { if (this.now === n) this.now = null; console.warn('No music:', e.message); }
  },
  // How much is heard of each layer of the fight
  blend(n = this.now, k = .5) { if (!n?.parts || n.name !== 'fight') return; [[1, 0, 0], [.35, 1, 0], [.35, 1, 1]][this.mood].forEach((v, i) => n.parts[i].gain.setTargetAtTime(v, sound.ctx.currentTime, k)); },
  // A few notes over the fight, on its next beat
  async cry(name) { const n = this.now; if (n?.name !== 'fight' || !n.parts) return; try { const b = await this.take(name), c = sound.ctx; if (n.over) return; const s = c.createBufferSource(), t = c.currentTime + .03 - n.from; s.buffer = b; s.connect(n.g); s.start(n.from + Math.ceil(t / BEAT) * BEAT); n.src.push(s); } catch (e) { console.warn('No music:', e.message); } },
  // Fetches a piece ahead of time, so that it begins on the first picture of a film
  async fetch(name) { const c = sound.ctx; if (!c || this.level === 'off') return; try { await this.take(name); } catch (e) { console.warn('No music:', e.message); } },
  // The first press or click: now sound is allowed
  wake() { sound.start(); if (this.want && !this.now?.g && sound.ctx) { this.now = null; this.scene(this.want, true); } },
  // In the air: nothing until the enemy is in sight, a heartbeat while you close with them, the fight once you are among them, and all of it when it is you or them.
  // near: metres to the closest one still flying (none left: 1e5); dt: seconds; hot: you are firing at someone close; gone: your own flight is over
  fight(near, dt, { hot = false, gone = false } = {}) {
    if (gone) { if (this.want === 'fight') { this.calm(); this.scene(null, false, 5); } return; }
    const to = (v, up, down, top) => Math.min(top, Math.max(0, v + dt * (up ? up : -down)));
    this.heat = to(this.heat, near < 1600 && 6, near < 2400 ? 0 : 1, 12); this.close = to(this.close, near < 700 && 2, near < 1100 ? .25 : 1, 6); this.fury = to(this.fury, hot && 1.5, near < 1100 ? .4 : 1.5, 6);
    if (this.want !== 'fight') { if (this.heat <= 9) return; this.mood = 0; this.scene('fight', true, 1); }
    const was = this.mood; this.mood = this.fury > (was === 2 ? 0 : 2.5) && this.close > 0 ? 2 : this.close > (was ? 0 : 2) ? 1 : 0; if (was !== this.mood) this.blend(this.now, this.mood > was ? .35 : 1.2);
    // nobody left: if there was a fight, it ends on a major chord
    if (near >= 1e5 && this.heat < 10.5) { const fought = this.fought; this.calm(); this.scene(fought ? 'clear' : null, true, fought ? 2.5 : 5); } else { this.fought ||= this.mood > 0; if (this.heat <= 0) { this.calm(); this.scene(null, false, 6); } }
  },
  calm() { this.heat = this.close = this.fury = this.mood = 0; this.fought = false; },
  // You are hit; you have brought one down
  hurt() { if (this.close > 0) this.fury = Math.min(6, this.fury + 1.2); },
  won() { this.cry('down'); },
  // Which piece belongs to which screen
  own: ['sixty', 'jasta', 'circus', 'lafayette', 'fa62', 'sq24', 'n23'], // campaigns with a piece of their own; any other keeps the theme
  card(id, side, won) { const to = { brief: this.own.includes(side) ? side : 'theme', tale: 'theme', debrief: won ? 'home' : 'lost', end: won ? 'home' : 'lost', ending: 'theme' }[id]; if (to) this.scene(to); },
};
