// Draws what traffic.js says is on the roads and railways, lets it be shot at, and keeps the engines smoking.
// Nothing here is remembered from one frame to the next except the heights of the ground, so a watched replay needs no help.
// (A column far off keeps its place for a few frames, until it could have moved by a point of the picture: see `held`.)
import * as THREE from 'three';
import { ground, hash } from './country.js';
import { shape, track, rollingMaterial } from './rolling.js';
import { columns, lanes, rails, trains, train, gone, hiding, along, halted, STRIDE, HALT, PACE } from './traffic.js';

const REACH = { foot: 4800, motor: 6500 }, TRAINS = 13000, FINE = 150, FAIR = 750, TRACK = 1700;
const HORSES = /rider|pair|mule/, BURNS = /lorry|bus|car|ambulance/;
// What each needs to be put out of action, and its shadow: width, length, middle and height
const TOUGH = { four: 1, rider: 2, pair: 3, mule: 2, wagon: 5, cooker: 5, cart: 4, gun: 6, lorry: 6, bus: 7, ambulance: 6, car: 4 };
const SHADE = { four: [2.9, 0.8, 0, 1.7], rider: [0.8, 2.6, 0, 2.2], pair: [2.1, 2.6, 0, 2.2], mule: [1.3, 3.4, 0, 1.6], wagon: [1.9, 7, -0.9, 2], cooker: [1.9, 6.8, -0.8, 1.7], cart: [1.8, 4.4, -0.5, 1.7], gun: [1.9, 14, -3, 1.5], lorry: [2.3, 6.6, 0.1, 2.6], bus: [2.2, 6.6, 0, 3.4], ambulance: [1.9, 4.8, 0, 2.3], car: [1.6, 4, 0, 1.4], engine: [2.8, 10.4, 0, 3.4], tender: [2.7, 6.4, 0, 2.9], van: [2.7, 7.8, 0, 3.3], open: [2.7, 7.2, 0, 2.2], coach: [2.8, 12.8, 0, 3.5], ward: [2.8, 16, 0, 3.5] };
const M = new Float32Array(16);

// A column at least AWAY metres off is worked out anew only when a man in it may have moved by SEEN of the distance, or after LAZY seconds
const AWAY = 500, SEEN = 0.0003, LAZY = 0.5;
class Held {
  constructor(n) { this.M = new Float32Array(n * 16); this.a = new Float32Array(n * 3); this.lots = new Array(n); this.near = []; this.n = 0; }
  begin(T, D, news) { this.T = T; this.D = D; this.news = news; this.n = 0; this.near.length = 0; }
  good(T, D, news, pace) { return D > AWAY && this.news === news && T >= this.T && T - this.T < Math.min(LAZY, (D * SEEN) / pace) && Math.abs(D - this.D) < 60; }
}
// One mesh for each kind, side and distance, filled afresh every frame
class Lot {
  constructor(scene, geometry, material, room) {
    this.gone = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('gone', this.gone);
    this.I = new THREE.InstancedMesh(geometry, material, room);
    this.I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.I.frustumCulled = false;
    this.room = room;
    this.n = 0;
    this.I.visible = false;
    scene.add(this.I);
  }
  add(went, tint, apart = 0, held = null) {
    if (held) { const i = held.n++; held.M.set(M, i * 16); held.a[i * 3] = went; held.a[i * 3 + 1] = tint; held.a[i * 3 + 2] = apart; held.lots[i] = this; }
    if (this.n >= this.room) return;
    this.I.instanceMatrix.array.set(M, this.n * 16);
    this.gone.array[this.n * 3] = went;
    this.gone.array[this.n * 3 + 1] = tint;
    this.gone.array[this.n * 3 + 2] = apart;
    this.n++;
  }
  // The same again, from what a column has kept
  again(h, i) {
    if (this.n >= this.room) return;
    const to = this.I.instanceMatrix.array, a = this.gone.array;
    for (let k = 0, q = this.n * 16, o = i * 16; k < 16; k++) to[q + k] = h.M[o + k];
    for (let k = 0, q = this.n * 3, o = i * 3; k < 3; k++) a[q + k] = h.a[o + k];
    this.n++;
  }
  send() {
    const { I, gone } = this, n = (I.count = this.n);
    I.visible = n > 0;
    if (n) for (const [a, k] of [[I.instanceMatrix, 16], [gone, 3]]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * k);
      a.needsUpdate = true;
    }
    this.n = 0;
  }
}
// Something at x, y, z heading t, nose up by `up`, leaning over by `roll`
function put(x, y, z, t, up, roll = 0) {
  const c = Math.cos(up), s = Math.sin(up), ct = Math.cos(t), st = Math.sin(t), zx = -st * c, zy = -s, zz = ct * c, yx = zy * st, yy = zz * ct - zx * st, yz = -zy * ct, cr = Math.cos(roll), sr = Math.sin(roll);
  M[0] = ct * cr + yx * sr; M[1] = yy * sr; M[2] = st * cr + yz * sr; M[3] = 0;
  M[4] = yx * cr - ct * sr; M[5] = yy * cr; M[6] = yz * cr - st * sr; M[7] = 0;
  M[8] = zx; M[9] = zy; M[10] = zz; M[11] = 0;
  M[12] = x; M[13] = y; M[14] = z; M[15] = 1;
}
const swing = (a, b, f) => { const d = b - a; return a + (d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d) * f; };

export class Columns {
  constructor(scene, smoke, sun, low) {
    this.scene = scene; this.smoke = smoke; this.sun = sun; this.low = low;
    this.mat = rollingMaterial();
    this.lots = {};
    this.near = []; // what can be shot at from here
    this.clock = 0;
    this.hits = new Map();
    this.wrecks = [];
    this.puff = 0;
    const soft = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { dark: { value: 0.5 } },
      vertexShader: 'varying vec2 u; varying float far; void main() { u = position.xz * 2.; vec4 p = viewMatrix * instanceMatrix * vec4(position, 1.); far = length(p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec2 u; varying float far; uniform float dark; void main() { vec2 q = 1. - smoothstep(.62, 1., abs(u)); gl_FragColor = vec4(.02, .025, .03, q.x * q.y * dark * (1. - smoothstep(500., 760., far))); }',
    });
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft, 900);
    this.shade.frustumCulled = false; this.shade.renderOrder = 1; this.shades = 0; scene.add(this.shade);
    this.way = new THREE.InstancedMesh(track(), rollingMaterial(true), 760);
    this.way.count = 0; this.way.frustumCulled = false; this.way.receiveShadow = true; scene.add(this.way);
    // Everything is made now, while the game loads, so that nothing stutters when a new kind of wagon comes into sight
    for (const set of [columns.map(c => [c.lane.side, c.units]), trains.map(q => [q.side, q.cars])]) for (const [side, units] of set) for (const [kind] of units) if (!this.lots[kind + side + 0]) for (const fine of low ? [0, 1] : [0, 1, 2]) this.lot(kind, side, fine);
    for (const l of rails) { l.r = new Float32Array(l.count); l.rSeen = new Int32Array(l.count).fill(-1); }
    for (const l of new Set([...lanes.map(l => l.line), ...rails])) l.g = new Float32Array(l.count);
  }
  // A new flight: another hour of the timetable, and nothing hit yet. A replay already knows what will be hit, and when
  begin(run) {
    const date = String(run.def?.date ?? run.story?.date ?? '');
    let k = 7; for (const c of date + (run.def?.id ?? '')) k = (k * 31 + c.charCodeAt(0)) % 9973;
    this.late = run.tape?.hour ?? 5000 + k; this.run = run;
    for (const l of lanes) l.halts.length = 0;
    for (const c of columns) c.struck.length = 0;
    for (const q of trains) q.stop = Infinity;
    this.news = {}; this.leap = {}; this.hits.clear(); this.wrecks = []; this.down = new Map(); this.said = 0;
    if (run.tape) { this.late += run.tape.t0; for (const e of run.tape.events) if (e.kind === 'struck') this.suffer(e, e.t); }
  }
  get now() { return (this.run?.b?.t ?? 0) + (this.late ?? 5000); }
  // Something on the ground is hit at time t of the fight
  suffer(e, t) {
    t += this.late; this.news = {};
    if (e.train != null) { trains[e.train].stop = t; return; }
    const c = columns[e.col];
    if (e.halt) { c.lane.halts.push(t); c.struck.push(t); }
    if (e.out) { const id = e.col + ':' + e.unit; this.down.set(id, t); this.wrecks.push({ c, u: c.units[e.unit], t }); }
  }
  // ---------- ground ----------
  // Height at a point of a line and 4 m to its right. Read again when finer ground arrives, a few at a time
  tall(l, i) { if (l.seen[i] !== this.made && (l.seen[i] < 0 || this.budget-- > 0)) { const t = l.turn[i], n = l.n[i], e = l.e[i]; l.h[i] = ground(n, e); l.g[i] = ground(n - Math.sin(t) * 4, e + Math.cos(t) * 4) - l.h[i]; l.seen[i] = this.made; } return l.h[i]; }
  // Railways are laid level: a bank carries them over every dip, never under the ground
  level(l, i) {
    if (l.rSeen[i] !== this.made && (l.rSeen[i] < 0 || this.budget > 40)) {
      const R = 4, at = j => this.tall(l, Math.max(0, Math.min(l.count - 1, j))); let sum = 0;
      for (let k = -R; k <= R; k++) { let top = -1e9; for (let j = -R; j <= R; j++) top = Math.max(top, at(i + k + j)); sum += top; }
      l.r[i] = sum / (2 * R + 1) + 0.75; l.rSeen[i] = this.made; this.budget -= 9;
    }
    return l.r[i];
  }
  // ---------- drawing ----------
  lot(kind, side, fine) { const id = kind + side + fine; return (this.lots[id] ||= new Lot(this.scene, shape(kind, side, fine), this.mat, kind === 'four' ? [2600, 700, 220][fine] : [900, 320, 90][fine])); }
  shadow(kind, x, y, z, t, up) {
    if (this.shades >= 900) return;
    const [w, l, mid, h] = SHADE[kind], s = this.sun, k = Math.min(1.6, 1 / Math.max(0.2, s.y)) * h * 0.5, ct = Math.cos(t), st = Math.sin(t), sx = -s.x * k, sz = -s.z * k, a = Math.abs(sx * ct + sz * st), b = Math.abs(-sx * st + sz * ct);
    put(x + sx - st * mid, y + 0.07, z + sz + ct * mid, t, up);
    const W = (w + a * 1.4) * 1.25, L = (l + b * 1.4) * 1.12;
    for (let i = 0; i < 3; i++) { M[i] *= W; M[8 + i] *= L; }
    this.shade.instanceMatrix.array.set(M, this.shades++ * 16);
  }
  fineness(d) { return d < FINE && !this.low ? 2 : d < FAIR ? 1 : 0; }
  // The place of one unit. off: metres to the right of the middle of the road, going its way
  where(c, back, went, out) {
    const l = c.lane.line, s = along(c, back, went), f = s / STRIDE, i = Math.max(0, Math.min(l.count - 2, Math.floor(f))), k = f - i, w = c.lane.way; let t = swing(l.turn[i], l.turn[i + 1], k);
    const h0 = this.tall(l, i), h1 = this.tall(l, i + 1), g = l.g[i] + (l.g[i + 1] - l.g[i]) * k, off = c.lane.off * w;
    out.n = l.n[i] + (l.n[i + 1] - l.n[i]) * k - Math.sin(t) * off; out.e = l.e[i] + (l.e[i + 1] - l.e[i]) * k + Math.cos(t) * off;
    out.y = h0 + (h1 - h0) * k + (g * off) / 4 + 0.04; out.up = Math.atan((h1 - h0) / STRIDE) * w; out.t = w > 0 ? t : t + Math.PI; return out;
  }
  update(dt, cam, made, me) {
    if (!this.run) return;
    this.made = made; this.budget = 2500; const T = this.now, x0 = cam.position.x, y0 = cam.position.y, z0 = cam.position.z, look = cam.getWorldDirection((this.dir ||= new THREE.Vector3())), p = {}, reach = this.low ? 0.45 : 1;
    this.near.length = 0; this.shades = 0;
    // columns out of reach are left alone until the eye, at 120 m/s, could have come near them; a jump of the eye or of the clock asks them all again
    const was = this.eye ||= [x0, z0, T]; if (Math.abs(x0 - was[0]) + Math.abs(z0 - was[1]) > 60 + 120 * Math.abs(T - was[2]) || T < was[2] || T - was[2] > 2) this.leap = {}; was[0] = x0; was[1] = z0; was[2] = T;
    for (const c of columns) {
      if (c.leap === this.leap && T < c.idle) continue;
      const L = c.lane, went = gone(L, T), l = L.line, i = Math.min(l.count - 1, Math.floor(along(c, c.long / 2, went) / STRIDE)), dx = l.e[i] - x0, dz = -l.n[i] - z0, D = Math.hypot(dx, dz), R = REACH[L.sort] * reach;
      if (D - c.long > R + 240) { c.idle = T + (D - c.long - R) / 120; c.leap = this.leap; }
      if (D - c.long > R || (D > c.long + 400 && dx * look.x + dz * look.z < -c.long - 300)) continue;
      const away = D - c.long; let held = null;
      if (away > AWAY) {
        held = c.held ||= new Held(c.units.length);
        if (held.good(T, away, this.news, PACE[L.sort])) { for (let q = 0; q < held.n; q++) held.lots[q].again(held, q); for (const q of held.near) this.near.push(q); continue; }
        held.begin(T, away, this.news);
      }
      const hide = hiding(c, T), still = halted(L, T);
      for (let u = 0; u < c.units.length; u++) {
        const [kind, back] = c.units[u], out = this.down.size ? this.down.get(c.id + ':' + u) : undefined, lost = out !== undefined && T >= out; this.where(c, back, lost ? gone(L, out) : went, p);
        let x = p.e, z = -p.n, y = p.y; const d = Math.hypot(x - x0, y - y0, z - z0); if (d > R) continue;
        const fine = this.fineness(d), tint = 0.86 + hash(c.id, u) * 0.28; let step = went + (HORSES.test(kind) || kind === 'four' ? 0 : back), t = p.t, up = p.up, roll = 0, apart = 0;
        if (kind === 'four' && (hide >= 0 || lost)) {
          // off the road and flat on the ground, and back again when it is over
          const q = hash(u, c.id + 5), side = q < 0.5 ? -1 : 1, far = lost ? 2 + q * 4 : 7 + ((q * 7) % 1) * 20, since = lost ? T - out : hide, go = lost ? Math.min(1, since) : Math.min(1, since / (far / 4), (HALT - since) / (far / 2)), turn = side * (1.2 + ((q * 13) % 1) * 0.7), down = lost ? Math.min(1, since / 0.7) : Math.max(0, Math.min(1, (since - far / 4) * 1.6, (HALT - far / 2 - since) * 0.8));
          x += (Math.cos(t) * side + Math.sin(t) * (q - 0.5)) * far * go; z += (Math.sin(t) * side - Math.cos(t) * (q - 0.5)) * far * go; y = ground(-z, x) + 0.04; if (go > 0.02) t += turn; step += go * far * (since < HALT / 2 ? 1 : -1); up = -1.5 * down; y += 0.12 * down; apart = lost ? 0.5 * down : 0.5 * go + 0.5 * down;
        } else if (lost) {
          const s = Math.min(1, (T - out) / 1.2), side = hash(u, c.id) < 0.5 ? -1 : 1, off = went - gone(L, out) > 0.5 ? 1 : 0;
          if (HORSES.test(kind)) { roll = side * 1.45 * s; y += 0.25 * s; } else { roll = 0.09 * side * s; t += 0.22 * side * s; }
          x += Math.cos(t) * 2.6 * off; z += Math.sin(t) * 2.6 * off;
        } else if (hide >= 0 && still) t += Math.sin(hide * 0.9 + u) * 0.05;
        put(x, y, z, t, up, roll); this.lot(kind, L.side, fine).add(step, lost && BURNS.test(kind) ? 0.22 : tint, apart, held);
        if (d < 700 && fine && !(kind === 'four' && up < -0.5)) this.shadow(kind, x, y, z, t, p.up);
        if (d < 1500 && !lost) { const q = { c, u, kind, x, y: y + 1, z, r: SHADE[kind][1] / 2 + 0.6, ct: Math.cos(t), st: Math.sin(t) }; this.near.push(q); held?.near.push(q); }
      }
    }
    this.railway(dt, T, x0, y0, z0, me);
    this.lay(x0, z0, y0);
    for (const k in this.lots) this.lots[k].send();
    const S = this.shade; S.count = this.shades; S.visible = this.shades > 0; S.instanceMatrix.clearUpdateRanges(); S.instanceMatrix.addUpdateRange(0, this.shades * 16); S.instanceMatrix.needsUpdate = true; S.material.uniforms.dark.value = 0.5 * Math.min(1, Math.max(0, this.sun.y) * 3);
    if (dt) for (const w of this.wrecks) {
      const age = T - w.t; if (age < 0 || age > 200 || !BURNS.test(w.u[0]) || Math.random() > dt * 6) continue;
      this.where(w.c, w.u[1], gone(w.c.lane, w.t), p); if (Math.hypot(p.e - x0, -p.n - z0) > 7000) continue;
      const k = age < 120 ? 1 : (200 - age) / 80, r = () => (Math.random() - 0.5) * 2.4;
      if (k === 1) this.smoke.add(p.e + r(), p.y + 1.6, -p.n + r(), 0x2a2320, { size: 1.5, grow: 0.9, life: 0.9, vel: [0, 3.5, 0], heat: 1.6, cool: 0.7, alpha: 0.8 });
      this.smoke.add(p.e + r(), p.y + 3, -p.n + r(), 0x35312c, { size: 1.6, grow: 1.35, life: 11, vel: [0, 4.5, 0], drag: 0.4, lift: 0.8, alpha: 0.5 * k });
    }
  }
  // The place of a point s metres along a railway, on the left-hand track of a train going `way`
  rail(l, s, way, out) { const f = s / STRIDE, i = Math.max(0, Math.min(l.count - 2, Math.floor(f))), k = f - i, t = swing(l.turn[i], l.turn[i + 1], k), a = this.level(l, i), b = this.level(l, i + 1); out.x = l.e[i] + (l.e[i + 1] - l.e[i]) * k - Math.cos(t) * 1.8 * way; out.z = -(l.n[i] + (l.n[i + 1] - l.n[i]) * k + Math.sin(t) * 1.8 * way); out.y = a + (b - a) * k; return out; }
  railway(dt, T, x0, y0, z0, me) {
    const A = {}, B = {}; this.engines = []; this.puff += dt;
    for (const q of trains) {
      const { s, way, v } = train(q, T), l = q.line, i = Math.max(0, Math.min(l.count - 1, Math.round(s / STRIDE))); if (Math.hypot(l.e[i] - x0, -l.n[i] - z0) - q.long > TRAINS * (this.low ? 0.5 : 1)) continue;
      for (const [k, [kind, back]] of q.cars.entries()) {
        const half = SHADE[kind][1] * 0.33; this.rail(l, s - way * (back - half), way, A); this.rail(l, s - way * (back + half), way, B);
        const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2, z = (A.z + B.z) / 2, dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z, t = Math.atan2(dx, -dz), d = Math.hypot(x - x0, y - y0, z - z0); if (d > TRAINS) continue;
        put(x, y, z, t, Math.atan2(dy, Math.hypot(dx, dz))); this.lot(kind, q.side, d < 230 && !this.low ? 2 : d < 1500 ? 1 : 0).add(s * way, 0.88 + hash(q.id, k) * 0.24);
        if (d < 700) this.shadow(kind, x, y - 0.25, z, t, Math.atan2(dy, Math.hypot(dx, dz)));
        if (kind !== 'engine') continue;
        const e = { q, x, y: y + 2.4, z, r: 5.6, ct: Math.cos(t), st: Math.sin(t) }; if (d < 1500) this.near.push(e); this.engines.push(e);
        // Drivers shut the steam off when they hear an aircraft, and stay dark till it has gone
        const heard = me && Math.hypot(me.pos[1] - x, me.pos[0] + z) < 1800 && -me.pos[2] - y < 900, hurt = T > q.stop, fx = x + Math.sin(t) * 4, fz = z - Math.cos(t) * 4; if (!dt || d > 9000) continue;
        if (hurt && T - q.stop < 50 && Math.random() < dt * 14) for (const m of [-1, 1]) this.smoke.add(x + Math.cos(t) * m, y + 2, z + Math.sin(t) * m, 0xe6e4df, { size: 1.2, grow: 2.6, life: 4, vel: [Math.cos(t) * m * 7, 3, Math.sin(t) * m * 7], drag: 1.4, lift: 1.4, alpha: 0.6 });
        const rate = hurt ? 0 : heard ? 0.7 : v > 0.5 ? 5.5 : 1.2; if (Math.random() < rate * dt) this.smoke.add(fx, y + 4.4, fz, v < 5 && !heard ? 0x4f4c48 : 0xd8d2c6, { size: 1.1, grow: heard ? 0.6 : 1.05, life: heard ? 4 : 12 + Math.random() * 7, vel: [Math.sin(t) * v * 0.6, heard ? 1.5 : 5.5, -Math.cos(t) * v * 0.6], drag: 0.8, lift: 0.5, alpha: heard ? 0.2 : 0.3 + Math.random() * 0.25 });
      }
    }
  }
  // Rails, sleepers and the bank under them, only close by: further off the line painted on the ground will do
  lay(x0, z0, y0) {
    if (this.laid && this.laid.made === this.made && Math.hypot(this.laid.x - x0, this.laid.z - z0) < 120) return;
    if (this.laid && this.laid.made !== this.made && performance.now() - this.laid.at < 700 && Math.hypot(this.laid.x - x0, this.laid.z - z0) < 120) return;
    this.laid = { x: x0, z: z0, made: this.made, at: performance.now() }; this.budget = 4000; const I = this.way, A = {}, B = {}, R = this.low ? 600 : TRACK; let n = 0;
    for (const l of rails) for (let s = 5; s < l.L - 16 && n < 760; s += 10) { const i = Math.floor(s / STRIDE); if (Math.hypot(l.e[i] - x0, -l.n[i] - z0) > R) { s += 40; continue; } this.rail(l, s - 5, 0, A); this.rail(l, s + 5, 0, B); const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, h = Math.hypot(dx, dz); put((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, Math.atan2(dx, -dz), Math.atan2(dy, h)); I.instanceMatrix.array.set(M, n++ * 16); }
    if (this.budget <= 40) this.laid.made = -1;                  // not all of it could be measured on the new ground this time: the rest would lie under it, so go on soon
    I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = true;
  }
  // ---------- under fire ----------
  // Bullets that reach the ground: earth jumps where they strike, and what they hit suffers. Gives the news for the recorder
  shoot(list, film) {
    const news = [];
    for (const b of list) {
      if (b.earth) continue; const [n, e, d] = b.p; if (d < -420) continue; const g = ground(n, e); if (-d - g > 3.5) continue; const x = e, y = -d, z = -n;
      if (!film && b.by?.side) for (const q of this.near) {
        const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) + Math.abs(dz) > 12 || (q.c ? q.c.lane.side : q.q.side) === b.by.side) continue;
        const [w, , mid, h] = SHADE[q.kind || 'engine'], behind = dz * q.ct - dx * q.st, over = dx * q.ct + dz * q.st; if (Math.abs(over) > w / 2 + 0.5 || Math.abs(behind - mid) > q.r || y > q.y + h) continue;
        b.earth = true; b.life = 0; this.strike(q, b, news); break;
      }
      if (!b.earth && y < g + 0.3) { b.earth = true; this.smoke.add(x, g + 0.2, z, 0x8a7b60, { size: 0.35, grow: 1.6, life: 1.1, vel: [0, 5, 0], drag: 2.2, lift: -4, alpha: 0.75 }); }
    }
    return news;
  }
  strike(q, b, news) {
    const at = [...b.p], id = q.c ? q.c.id + ':' + q.u : 't' + q.q.id, hits = (this.hits.get(id) || 0) + 1, T = this.now; this.hits.set(id, hits); let e;
    if (!q.c) { if (hits < 14 || T > q.q.stop) return; e = { kind: 'struck', at, train: q.q.id, by: b.by }; }
    else { const halt = hiding(q.c, T) < 0 && !halted(q.c.lane, T), out = hits >= TOUGH[q.kind] && !this.down.has(id); if (!halt && !out) return; e = { kind: 'struck', at, col: q.c.id, unit: q.u, halt, out, what: q.kind, by: b.by }; }
    this.suffer(e, this.run.b.t); news.push(e);
  }
  // One short line for the pilot, and not again for a while
  tell(e, say) {
    const text = e.train != null ? 'Engine hit. The train is stopping.' : e.out && /lorry|car/.test(e.what) ? 'Lorry on fire.' : e.halt ? 'The column is scattering.' : ''; if (!text || (e.halt && this.now < this.said)) return;
    this.said = this.now + 20; say(e.what === 'car' && e.out ? 'Staff car on fire.' : text, 2.5);
  }
}
