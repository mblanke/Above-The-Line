// Shows the ground as a tree of tiles. Four big tiles make the world; any tile close enough is swapped for the four finer
// ones inside it, down to one height every half metre. Uses measured ground if Tools/terrain/arras.py has built it.
import * as THREE from 'three';
import { live, grid, gridding, SIZE } from './country.js';
import { ease } from './pieces.js';
import { HASH, GROUND } from './region.js';
import { FULL, sizeOf, rich, makeTile, meshOf, rimOf } from './tiles.js';

export async function openGround(base = GROUND, st = 1) {
  let index = null; try { const r = await fetch(base + 'index.json'); if (r.ok) index = await r.json(); if (index?.cells !== 256 || !index.levels) index = null; } catch { index = null; }
  await ease(gridding());
  const s = new Stream(new URL(base, document.baseURI).href, index, st); await s.pin(5); live.height = (n, e) => s.height(n, e); return s;
}

// How many workers make ground. While the game starts everybody waits for them, so a processor with many cores gets more; in flight no more than three are kept busy (room)
export const helpers = cores => Math.max(1, Math.min(cores >= 12 ? 8 : 3, cores - 1));

export class Stream {
  constructor(base, index, st) {
    this.base = base; this.measured = !!index; this.photo = index?.photo || null; this.prints = new Map(); this.span = index ? index.levels : null; this.root = index ? index.root : 9; this.split = !!index?.split; this.low = index && !this.split ? Math.min(...Object.keys(index.levels).map(Number)) : 0; if (st > 1) this.low = Math.max(this.low, 1);
    this.tiles = new Map(); this.clock = 0; this.reach = 1.5; this.ink = []; this.st = st; this.news = []; this.group = new THREE.Group(); this.shown = []; this.busy = 0; this.calls = new Map(); this.stats = { shown: 0, made: 0 }; this.last = {};
    const m = 256 / st + 1, ix = [], rim = rimOf(m); for (let y = 0; y < m - 1; y++) for (let x = 0; x < m - 1; x++) { const a = y * m + x, b = a + m; ix.push(a, b, a + 1, b, b + 1, a + 1); } for (let r = 0; r < rim.length; r++) { const a = rim[r], b = rim[(r + 1) % rim.length], c = m * m + r, d = m * m + (r + 1) % rim.length; ix.push(a, b, c, b, d, c); } this.index = new THREE.BufferAttribute(new Uint32Array(ix), 1);
    this.crew = []; try { for (let i = 0; i < helpers(navigator.hardwareConcurrency || 2); i++) { const w = new Worker(new URL('./ground-worker.js' + HASH, import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { const f = this.calls.get(d.id); this.calls.delete(d.id); f?.(d); }; w.onerror = () => { this.crew = []; for (const [id, f] of this.calls) { this.calls.delete(id); f({ lost: true }); } }; if (!this.measured) w.postMessage({ grid: grid() }); this.crew.push(w); } } catch { this.crew = []; }
  }
  has(k, i, j) { if (k < this.low || k > this.root) return false; if (!this.span) { const R = 2 ** (this.root - k); return i >= -R && i < R && j >= -R && j < R && (k > 3 || rich(k + 1, i >> 1, j >> 1)); } if (!k && this.split) return this.has(1, i >> 1, j >> 1) && rich(1, i >> 1, j >> 1); const s = this.span[k]; return !!s && i >= s[0] && i < s[1] && j >= s[2] && j < s[3]; }
  tile(k, i, j) { const id = k + '/' + i + '/' + j; let t = this.tiles.get(id); if (!t) this.tiles.set(id, t = { id, k, i, j, h: null, g: null, mesh: null, used: this.clock, tries: 0 }); return t; }
  async make(t, st) {
    t.busy = true; t.tries++; const { k, i, j } = t; let d = null;
    if (this.crew.length) d = await new Promise(ok => { this.calls.set(t.id, ok); this.crew[this.calls.size % this.crew.length].postMessage({ id: t.id, k, i, j, st, base: this.base, measured: this.measured }); });
    if (!d || d.lost) { let h = null; try { h = await makeTile(k, i, j, this.base, this.measured); } catch { /* counted as missing */ } d = { h, g: h && st ? meshOf(h, k, st) : null }; }
    if (d.h) { t.h = d.h; t.g = d.g; this.stats.made++; if (t.k < 6) this.news.push(t); } t.busy = false;
  }
  // Keep one whole level in memory, so there is always some ground under everything
  async pin(k) { const R = Math.ceil(Math.max(26000, SIZE / 2 + 1000) / sizeOf(k)), all = []; for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) if (this.has(k, i, j)) { const t = this.tile(k, i, j); t.pinned = true; all.push(t); } let next = 0; await Promise.all(Array.from({ length: Math.max(6, this.crew.length * 2) }, async () => { while (next < all.length) await this.make(all[next++], 0); })); }
  // Height from the finest tile in memory, on the same triangles the screen draws
  height(n, e) {
    // The question is mostly asked again a few metres on: the same tile answers until a new one has come
    const S0 = sizeOf(this.low), i0 = Math.floor(e / S0), j0 = Math.floor(n / S0), L = this.last; let t = L.t;
    if (L.i !== i0 || L.j !== j0 || L.made !== this.stats.made || L.size !== this.tiles.size) {
      t = null; for (let k = this.low, i = i0, j = j0; k <= this.root && !t; k++, i >>= 1, j >>= 1) { const q = this.tiles.get(k + '/' + i + '/' + j); if (q?.h) t = q; }
      L.i = i0; L.j = j0; L.made = this.stats.made; L.size = this.tiles.size; L.t = t;
    }
    if (!t) return null;
    const S = sizeOf(t.k), c = S / 256, u = (e - t.i * S) / c, v = ((t.j + 1) * S - n) / c, x = Math.min(255, Math.floor(u)), y = Math.min(255, Math.floor(v)), p = u - x, q = v - y, o = y * FULL + x, h = t.h, a = h[o], b = h[o + FULL], d = h[o + 1], f = h[o + FULL + 1];
    return (p + q <= 1 ? a + p * (d - a) + q * (b - a) : f + (1 - p) * (b - f) + (1 - q) * (d - f)) / 100 - 100;
  }
  hang(t) {
    const g = new THREE.BufferGeometry(), S = sizeOf(t.k), { P, Q, ix, lo, hi } = t.g; g.setIndex(ix ? new THREE.BufferAttribute(ix, 1) : this.index); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const dug = new THREE.InterleavedBuffer(Q, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(dug, 3, 0, true)); g.setAttribute('mark', new THREE.InterleavedBufferAttribute(dug, 1, 3, true)); g.boundingBox = new THREE.Box3(new THREE.Vector3(0, lo, 0), new THREE.Vector3(S, hi, S)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = t.mesh = new THREE.Mesh(g, this.materials?.[t.k] || this.material); m.position.set(t.i * S, 0, -(t.j + 1) * S); m.receiveShadow = true; m.renderOrder = -3; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); t.hi = hi; t.g = null; this.group.add(m); if (this.photo && t.k <= 4) this.picture(t);
  }
  // The air photo for this tile. The four half-metre tiles inside a 256 m one share its picture
  picture(t) {
    const k = Math.max(1, t.k), i = t.k ? t.i : t.i >> 1, j = t.k ? t.j : t.j >> 1, S = sizeOf(k), [w, e, s, n] = this.photo; if (i * S < w || (i + 1) * S > e || j * S < s || (j + 1) * S > n) return; const id = k + '/' + i + '/' + j; let p = this.prints.get(id);
    if (!p) { p = { users: new Set(), mat: null }; this.prints.set(id, p); fetch(`${this.base}photo/${id}.jpg`).then(r => r.ok ? r.blob() : null).then(b => b && createImageBitmap(b, { imageOrientation: 'flipY' })).then(b => { if (!b || !this.prints.has(id)) return; const x = new THREE.Texture(b); x.flipY = false; x.anisotropy = 8; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.needsUpdate = true; p.tex = x; this.ink.push(() => { if (this.prints.get(id) !== p) return; this.give?.(x); p.mat = this.pictured(x, i * S, j * S, S); for (const u of p.users) if (u.mesh) u.mesh.material = p.mat; }); }).catch(() => { /* stays on the wide picture */ }); }
    p.users.add(t); t.print = id; if (p.mat) t.mesh.material = p.mat;
  }
  unpicture(t) { const p = this.prints.get(t.print); t.print = null; if (!p) return; p.users.delete(t); if (!p.users.size) { [...this.prints].forEach(([id, q]) => q === p && this.prints.delete(id)); p.tex?.image.close?.(); p.tex?.dispose(); p.mat?.dispose(); } }
  far(t, n, e, alt) { const S = sizeOf(t.k), x = Math.max(t.i * S - e, 0, e - (t.i + 1) * S), y = Math.max(t.j * S - n, 0, n - (t.j + 1) * S); return Math.hypot(x, y, Math.max(0, alt - (t.hi ?? 80))); }
  ready(t) { t.used = this.clock; if (t.mesh) return true; this.want.push(t); return false; }
  pick(t, n, e, alt) {
    const k = t.k - 1; if (this.has(k, t.i * 2, t.j * 2) && this.has(k, t.i * 2 + 1, t.j * 2 + 1) && this.far(t, n, e, alt) < sizeOf(t.k) * this.reach * .5) { const kids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => this.tile(k, t.i * 2 + a, t.j * 2 + b)), ok = kids.map(q => this.ready(q)).every(Boolean); if (ok) { for (const q of kids) this.pick(q, n, e, alt); return; } }
    if (t.mesh) this.show.push(t);
  }
  // Call once a frame. Returns how many tiles it is still waiting for; one just hung still counts, as finer tiles inside it may be wanted next
  // In flight a new tile is first drawn as nothing at all, wherever it lies: that hands it to the graphics card on its own. Otherwise the four that replace a bigger one, or all that came while you looked the other way, go over in one picture
  update(n, e, alt, budget = 3) {
    if (this.fresh) { const m = this.fresh.mesh; this.fresh = null; if (m) { m.visible = false; m.frustumCulled = true; m.geometry.setDrawRange(0, Infinity); } }
    this.clock++; this.show = []; this.want = []; for (const i of [-1, 0]) for (const j of [-1, 0]) { const t = this.tile(this.root, i, j); t.pinned = true; if (this.ready(t)) this.pick(t, n, e, alt); }
    for (const t of this.shown) if (t.mesh) t.mesh.visible = false; for (const t of this.show) t.mesh.visible = true; this.shown = this.show; this.stats.shown = this.show.length;
    this.want.sort((a, b) => b.k - a.k || this.far(a, n, e, alt) - this.far(b, n, e, alt)); const t0 = performance.now(), calm = budget < 10, room = this.crew.length ? Math.min(this.crew.length, calm ? 3 : 8) * 2 : 1; let left = 0, hung = 0;      // in flight, hand the graphics card little at a time: many tiles or photos in one picture are felt as a jerk
    if (calm) this.ink.shift()?.(); else for (const f of this.ink.splice(0)) f();
    for (const t of this.want) { if (t.g) { left++; if (performance.now() - t0 < budget && !(calm && (hung || this.ink.length && this.clock % 2))) { this.hang(t); hung++; if (calm) { const m = (this.fresh = t).mesh; m.visible = true; m.frustumCulled = false; m.geometry.setDrawRange(0, 0); } } } else if (t.busy) left++; else if (t.tries < 4) { left++; if (this.busy < room) { this.busy++; this.make(t, this.st).finally(() => this.busy--); } } }
    if (this.clock % 120 === 0) for (const [id, t] of this.tiles) if (this.clock - t.used > 900 && !t.busy) { if (t.mesh) { if (t.print) this.unpicture(t); this.group.remove(t.mesh); if (t.mesh.geometry.index === this.index) t.mesh.geometry.index = null; t.mesh.geometry.dispose(); t.mesh = null; t.tries = 0; } if (!t.pinned) this.tiles.delete(id); } return left;
  }
  // Before a flight starts: wait until the ground is complete
  async settle(n, e, alt, ms = 15000) { const t0 = performance.now(); while (performance.now() - t0 < ms && this.update(n, e, alt, 40)) await new Promise(r => setTimeout(r, 2)); }
}
