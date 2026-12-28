// The music: which piece plays when, and the changes between them. The pieces are written in Tools/music/compose.py.
import { sound } from './sound.js';
export const music = {
  want: null, now: null, volume: 1, level: 'all', heat: 0, buffers: {}, list: null,
  setVolume(v) { this.volume = v; if (this.bus) this.bus.gain.setTargetAtTime(v * .85, sound.ctx.currentTime, .1); }, setLevel(l) { this.level = l; this.scene(this.want, true); },
  // name: a piece in music/tracks.json, or null for silence. fade: seconds for the old piece to die away
  scene(name, again = false, fade = 1.6) { if (name === this.want && !again) return; this.want = name; const play = this.level === 'off' || (name === 'fight' && this.level !== 'all') ? null : name; if (play !== this.now?.name) { this.stop(fade); if (play) this.play(play); } },
  stop(fade) { const n = this.now; this.now = null; if (!n) return; n.over = true; clearTimeout(n.next); if (!n.g) return; const t = sound.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 4); setTimeout(() => n.src.forEach(s => { try { s.stop(); } catch { /* never started */ } }), fade * 1300); },
  async play(name) {
    const c = sound.ctx, n = this.now = { name, src: [] }; if (!c) return; if (!this.bus) { this.bus = c.createGain(); this.bus.connect(sound.end); this.setVolume(this.volume); }
    try { this.list ||= await (await fetch('music/tracks.json')).json(); const T = this.list[name]; for (const k in this.buffers) if (k !== name && k !== 'fight') delete this.buffers[k]; const b = this.buffers[name] ||= await c.decodeAudioData(await (await fetch('music/' + T.file)).arrayBuffer()); if (n.over) return;
      n.g = c.createGain(); n.g.connect(this.bus); let at = c.currentTime + .08; const lay = () => { const s = c.createBufferSource(); s.buffer = b; s.connect(n.g); s.start(at); n.src.push(s); if (n.src.length > 3) n.src.shift(); if (!T.loop) return; at += T.length; const again = () => { if (n.over) return; if (c.state === 'running' && at - c.currentTime < 4) return lay(); n.next = setTimeout(again, 1000); }; n.next = setTimeout(again, 1000); }; lay();        // the next time round starts on the beat while the last notes still ring
    } catch (e) { if (this.now === n) this.now = null; console.warn('No music:', e.message); }
  },
  // Fetches a piece ahead of time, so that it begins on the first picture of a film
  async fetch(name) { const c = sound.ctx; if (!c || this.level === 'off' || this.buffers[name]) return; try { this.list ||= await (await fetch('music/tracks.json')).json(); this.buffers[name] = await c.decodeAudioData(await (await fetch('music/' + this.list[name].file)).arrayBuffer()); } catch (e) { console.warn('No music:', e.message); } },
  // The first press or click: now sound is allowed
  wake() { sound.start(); if (this.want && !this.now?.g && sound.ctx) { this.now = null; this.scene(this.want, true); } },
  // In the air: quiet until the enemy is near, then the fight music until you have been clear of them for a while. near: metres to the closest one still flying; dt: seconds
  fight(near, dt) { this.heat = near < 700 ? Math.min(12, this.heat + dt * 6) : near < 1300 ? this.heat : Math.max(0, this.heat - dt); if (this.want !== 'fight' && this.heat > 9) this.scene('fight', false, 1); else if (this.want === 'fight' && this.heat <= 0) this.scene(null, false, 6); },
  // Which piece belongs to which screen
  own: ['jasta', 'sixty'], // campaigns with a piece of their own; the others keep the theme
  card(id, side, won) { const to = { brief: this.own.includes(side) ? side : side === 'circus' ? 'jasta' : 'theme', tale: 'theme', debrief: won ? 'home' : 'lost', end: won ? 'home' : 'lost', ending: 'theme' }[id]; if (to) this.scene(to); },
};
