// Keeps count of how evenly the pictures of a flight came, so that "a little choppy" can be looked up afterwards.
// The Windows app keeps the last lines in a file on the player's own computer. Nothing is sent anywhere, and in a browser nothing is kept.
const TOP = 250;
export class Smooth {
  constructor() { this.clear(); }
  clear() { this.n = 0; this.bins = new Uint32Array(TOP + 1); this.work = 0; this.worst = []; this.t = 0; this.away = 0; return this; }
  // ms: since the last picture. own: how long the game itself worked on the last one; the rest of a long wait is the graphics card or another program
  note(ms, own = 0) {
    if (!(ms > 0)) return; if (ms > 5000) { this.away++; return; }                                         // the computer slept, or the window was hidden
    this.n++; this.t += ms; this.work += own; this.bins[Math.min(TOP, Math.round(ms))]++; const w = this.worst;
    if (ms > 25 && this.t > 2000 && (w.length < 6 || ms > w[w.length - 1].ms)) { w.push({ ms: Math.round(ms), own: Math.round(own), at: Math.round(this.t / 1000) }); w.sort((a, b) => b.ms - a.ms); w.length = Math.min(6, w.length); }
  }
  // The wait that this share of the pictures stayed under
  share(k) { let left = this.n * k; for (let i = 0; i <= TOP; i++) if ((left -= this.bins[i]) <= 0) return i; return TOP; }
  over(ms) { let n = 0; for (let i = ms + 1; i <= TOP; i++) n += this.bins[i]; return n; }
  // worst holds the longest waits after the first two seconds, as wait/own@second. One line about the flight, or null when it was too short to say anything
  line(more = {}) {
    if (this.t < 5000) return null;
    return { seconds: Math.round(this.t / 1000), pictures: this.n, middle: this.share(.5), most: this.share(.99), own: +(this.work / this.n).toFixed(1), over20: this.over(20), over34: this.over(34), over50: this.over(50), worst: this.worst.map(w => `${w.ms}/${w.own}@${w.at}`).join(' ').slice(0, 80), away: this.away, ...more };
  }
}
