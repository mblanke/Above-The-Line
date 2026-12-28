// The second seat as you see it: the gunner's eye behind his gun, the look straight down through the sight or the camera, the bombs on their way, what they do, and the plates.
// Rules are in gunseat.js, stores.js and twoseat.js. What is guessed: docs/two-seaters.md
import * as THREE from 'three';
import { Relief } from './gunseat.js';
import { BOMBS, LENS, down, fall, impact } from './stores.js';
import { drowned, ground } from './country.js';
import { splash } from './flanders/splash.js';
import { rollingMaterial, shape, track } from './rolling.js';
import { TYPES, clamp } from './sim.js';

const P3 = p => new THREE.Vector3(p[1], -p[2], -p[0]), V = (...q) => new THREE.Vector3(...q), MANY = 40, INK = '#f3ead2', RED = '#e2503a';

export class SeatView {
  // o: scene, cam, sky, fx, sun, sunDir, renderer, stream: () => stream, scars, say, sound, place(a, full)
  constructor(o) {
    Object.assign(this, o); this.bombs = []; this.fires = []; this.plates = []; this.wanted = []; this.down = false; this.relief = null;
    // one bomb: a blunt nose with its fuse, a belly, a tapering tail and four fins inside a ring; long axis along -z
    const parts = [new THREE.LatheGeometry([[0, -.34], [.018, -.34], [.02, -.3], [.034, -.29], [.056, -.25], [.068, -.18], [.07, -.08], [.062, .04], [.042, .16], [.02, .26], [.016, .36], [0, .36]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2), new THREE.CylinderGeometry(.075, .075, .1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, .31)]; for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(.004, .06, .13).translate(0, .045, .3).rotateZ(i * Math.PI / 2)); const pos = [], nor = []; for (const p of parts) { const g = p.toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xb0a06a, roughness: .5, metalness: .1, side: THREE.DoubleSide }), MANY); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.scene.add(this.mesh); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.look = V(0, 0, 0);
    // trucks standing in a yard, on two more pairs of rails beside the main line
    this.trucks = ['van', 'open'].map(k => { const g = shape(k, 'C', 1); g.setAttribute('gone', new THREE.InstancedBufferAttribute(new Float32Array(240), 3)); const I = new THREE.InstancedMesh(g, rollingMaterial(), 80); I.castShadow = I.receiveShadow = true; return I; }); this.rails = new THREE.InstancedMesh(track(), rollingMaterial(true), 140); this.rails.receiveShadow = true; for (const I of [...this.trucks, this.rails]) { I.count = 0; I.frustumCulled = false; this.scene.add(I); }
    const c = this.glass = document.createElement('canvas'); c.id = 'sightglass'; c.hidden = true; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; document.getElementById('hud').prepend(c); this.g = c.getContext('2d');
  }
  begin(run, me, film) { this.clear(); if (run.def?.sidings) this.lay(run.def.sidings()); this.run = run; this.me = me; this.film = film; if (!film) { document.body.classList.toggle('crewed', !!me.crew); document.body.classList.toggle('laden', !!run.work);  this.plates = []; this.relief = me.crew ? new Relief(me) : null; if (this.relief) this.relief.calm = !!me.crew.calm; } }
  clear() { document.body.classList.remove('crewed', 'laden'); this.bombs.length = this.fires.length = this.wanted.length = 0; this.mesh.count = 0; for (const I of [...this.trucks, this.rails]) I.count = 0; this.down = false; this.glass.hidden = true; this.run = this.me = null; }
  get manned() { return !this.film && !!this.me?.crew?.on && !this.me.crashed; }
  // Is the eye somewhere other than in the pilot's seat?
  get away() { return this.manned || this.down; }

  // ---------- keys ----------
  swap() {
    const c = this.me?.crew; if (!c || this.me.out) return this.say(c ? '' : 'There is nobody else on board', 2); c.take(!c.on); this.down = false; if (c.on) { this.relief.begin(); this.say(`The ${c.T.name} is yours. ${this.run.course === undefined ? 'He holds his course' : 'He knows the way'}${matchMedia('(pointer:coarse)').matches ? '' : '. W A S D tell him where to go'}`, 5); } else { this.me.stick.roll = this.me.stick.pitch = this.me.stick.yaw = 0; this.me.settle(); this.say('You have her', 2); } return true;
  }
  peer(on = !this.down) { if (this.me?.out) on = false; this.down = on; if (on && !this.told && this.run.camera) { this.told = 1; this.say('Hold her level and let the marks come into the frame', 4); } }
  work() {
    const r = this.run, m = this.me; if (!r.work) return this.say(m.crew ? 'No bombs and no camera today' : '', 2); if (r.rack && !r.rack.left) return this.say('The racks are empty', 2); if (r.camera && !r.camera.left) return this.say('No plates left', 2);
    const p = r.work(); if (p && r.camera) this.say(p.fault ? `Spoilt. ${p.fault}` : p.fresh ? `Plate ${p.n}` : `Plate ${p.n}, and nothing new on it`, 1.6);
  }
  // While you are at the gun. aim: [right, up], order: what you tell the pilot, [right, up]
  man(dt, aim, order, fire, foe, help) {
    const m = this.me, c = m.crew; if (m.out) { c.take(false); return; } const near = this.run.b.foes(m).filter(f => Math.hypot(...f.pos.map((k, i) => k - m.pos[i])) < 420).map(f => [f, c.lead(f).off]).sort((a, b) => a[1] - b[1])[0]; const k = near && near[1] < .12 ? .45 + near[1] * 4.5 : 1;       // small steps near the mark
    c.swing(aim[0] * k, aim[1] * k, dt); if (help && near) c.steady(near[0], aim[0], aim[1], dt); c.trigger = !!fire; m.trigger = false; this.relief.step(this.run.b, dt, order[0], order[1], this.run.course || null, ground(m.pos[0], m.pos[1]));
  }

  // ---------- what happens ----------
  event(e, quiet, far, side) {
    const fx = this.fx;
    if (e.kind === 'bomb away') { this.bombs.push({ p: [...e.at], v: [...e.v], load: e.load }); if (this.bombs.length > MANY) this.bombs.shift(); }
    else if (e.kind === 'bombed') {
      let i = -1, low = 80; this.bombs.forEach((q, k) => { const d = Math.hypot(q.p[0] - e.at[0], q.p[1] - e.at[1]); if (d < low) { low = d; i = k; } }); if (i >= 0) this.bombs.splice(i, 1);
      const K = BOMBS[e.load].k, p = P3(e.at), at = p.clone().add(V(0, 1, 0)); if (drowned(e.at[0], e.at[1])) { splash(fx, p, p.y, .5 + K * .5); if (!quiet) this.sound.shell(far(p) * .55, side(p)); return; }          // a bomb in the sea; a ship that is hit draws her own fire (flanders/navy.js)
      fx.blast(at, 1.5 * K); this.earth(at, K); this.wreck(p, 11 * K); this.scars?.crater(p.x, p.z, V(1, 0, 0), .9 + K * .8, true, (e.at[0] * 7 + e.at[1]) | 0, 36); if (e.on) for (const t of e.on) if (!this.fires.some(f => f.p.distanceTo(P3(t)) < 6)) this.fires.push({ p: P3(t).add(V((Math.random() - .5) * 12, 1.5, (Math.random() - .5) * 8)), age: 0 }); if (!quiet) this.sound.shell(far(p) * .55, side(p));
    } else if (e.kind === 'plate' && e.by === this.me && !this.film) { this.wanted.push(this.run.camera.plates.at(-1)); this.blink = .12; if (!quiet) this.sound.play('cock', .35, { rate: 1.6 }); }
    else if (e.kind === 'drum on' && !quiet && e.a === this.me) { this.sound.cock?.(); }
    else if (e.kind === 'hunted' && !quiet && !this.film) this.say(this.manned ? 'Scouts! Here they come' : 'Scouts coming for you. M takes the rear gun', 4);
  }
  // Canvas and timber, or a loaded truck, burn far higher than an aeroplane does: long flames over the whole of it, and smoke lit from below
  blaze(f, dt) {
    const k = Math.min(1, f.age / 5) * Math.max(0, 1 - f.age / 240) * (this.run.def?.sidings ? .5 : 1), R = a => (Math.random() - .5) * 2 * a, at = (y = 0) => f.p.clone().add(V(R(8 * k), y, R(5 * k))); if (k < .05) return;
    for (let n = dt * 46 * k; n > 0; n--) if (Math.random() < n) this.fx.tongue(at(R(1)), { x: R(.3), y: 1, z: R(.3) }, { x: R(1), y: 3 + Math.random() * 3, z: R(1) }, (.9 + Math.random() * 1.3) * k, (4 + Math.random() * 7) * k, .5 + Math.random() * .5, .8 + Math.random() * .3);
    if (Math.random() < dt * 7 * k) this.fx.add(at(4 * k), 0x2a201a, { size: 2.2 * k, grow: 2.2 * k, life: 3 + Math.random() * 2, heat: .75, cool: .3, glow: 1, vel: [R(1), 6, R(1)], drag: .2, lift: .3, alpha: .8 }); if (Math.random() < dt * 9) this.fx.sparks(at(3), { x: 0, y: 7, z: 0 }, 1, 3, 3);
  }
  lay(at) {
    const one = new THREE.Vector3(1, 1, 1), up = V(0, 1, 0), high = d => { let s = 0; for (const k of [-40, -20, 0, 20, 40]) s += ground(...at(d + k)); return s / 5 + .62; }, set = (I, d, off, more) => { const a = at(d - 6), b = at(d + 6), p = at(d), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = p[0] - u[1] * off, e = p[1] + u[0] * off, slope = Math.atan2(high(d + 6) - high(d - 6), 12), i = I.count++; this.q.setFromEuler(new THREE.Euler(slope, Math.atan2(-u[1], u[0]), 0, 'YXZ')); this.M.compose(V(e, high(d), -n), this.q, one); I.setMatrixAt(i, this.M); if (more) I.geometry.attributes.gone.setXYZ(i, 0, more, 0); };
    for (let d = -330; d <= 330; d += 10) for (const s of [-9.4, 9.4]) if (this.rails.count < 140) set(this.rails, d, s); let k = 0; for (const s of [-11.2, -7.6, 7.6, 11.2]) for (let d = -300 + (k * 37) % 50, run = 4 + k % 5; d < 300; d += 9) { if (run-- < 0) { run = 3 + (k * 7) % 9; d += 26 + (k * 13) % 60; } const I = this.trucks[k++ * 5 % 8 < 4 ? 0 : 1]; if (I.count < 80) set(I, d, s, (k * .618) % 1 + .01); }
    for (const I of [...this.trucks, this.rails]) { I.instanceMatrix.needsUpdate = true; if (I !== this.rails) I.geometry.attributes.gone.needsUpdate = true; }
  }
  // A truck near a bomb comes apart
  wreck(p, near) { for (const I of this.trucks) { const G = I.geometry.attributes.gone, P = I.instanceMatrix.array; for (let i = 0; i < I.count; i++) { const d = Math.hypot(P[i * 16 + 12] - p.x, P[i * 16 + 14] - p.z); if (d < near) { G.setZ(i, Math.max(G.getZ(i), 1 - d / near * .6)); G.needsUpdate = true; } } } }
  // Earth thrown up in a tall narrow fan, with chalk in it
  earth(p, k) { const R = a => (Math.random() - .5) * 2 * a; for (let i = 0; i < 46 * k + 10; i++) { const s = Math.random(); this.fx.add(p, s < .25 ? 0x8d8676 : s < .6 ? 0x4b3c2b : 0x33291f, { size: (1 + Math.random() * 1.4) * k, grow: 3 + Math.random() * 4, life: 3 + Math.random() * 6, vel: [R(9), 9 + Math.random() * 24 * k, R(9)], drag: 1.5, lift: -2, alpha: .9 }); } }
  update(dt) {
    let n = 0; for (const q of this.bombs) { if (dt) fall(q, q.load, dt); q.late = down(q.p) ? (q.late || 0) + dt : 0; } this.bombs = this.bombs.filter(q => q.late < .4); for (const q of this.bombs) { const to = V(q.v[1], -q.v[2], -q.v[0]).normalize(); this.q.setFromUnitVectors(V(0, 0, -1), to); const s = BOMBS[q.load].kg > 30 ? 1.7 : 1; this.M.compose(P3(q.p), this.q, V(s, s, s)); this.mesh.setMatrixAt(n++, this.M); } this.mesh.count = n; if (n) this.mesh.instanceMatrix.needsUpdate = true;
    if (dt) for (const f of this.fires) { f.age += dt; f.p.y = ground(-f.p.z, f.p.x) + 1.5; this.fx.pyre(f.p, dt, f.age * .35); this.blaze(f, dt); } this.blink = Math.max(0, (this.blink || 0) - dt);
  }

  // ---------- where the eye is ----------
  // Returns the field of view when it has placed the camera, or 0
  aim(g, wide) {
    if (this.down) { const cam = this.run.camera; this.below(g, cam ? this.fov(wide) : 42, cam ? 0 : this.ahead()); return this.cam.fov; } if (!this.manned) return 0;
    const c = this.me.crew, G = this.me.look3d.guns.filter(q => q.info.free), i = c.T.guns.indexOf(c.gun), gun = G[Math.min(i, G.length - 1)]; if (!gun) return 0; g.updateMatrixWorld(true); const long = gun.info.grip || .3; gun.rig.updateWorldMatrix(true, false); this.cam.position.copy(gun.rig.localToWorld(V(0, .2, long + .4))); gun.rig.getWorldQuaternion(this.cam.quaternion); return wide > 1 ? 66 : 78;
  }
  // The plate fills three quarters of the height of the screen
  fov(wide) { const half = Math.tan(LENS.along) / .74; return Math.atan(Math.max(half, Math.tan(LENS.across) / .86 / wide)) * 360 / Math.PI; }
  // The bombsight leans forward, so that the place the bomb would hit stands a little above the middle
  ahead() { const r = this.run, m = this.me; if (!r.rack) return 0; const I = impact(m, r.rack.kind).at, far = Math.hypot(I[0] - m.pos[0], I[1] - m.pos[1]); return clamp(Math.atan2(far, m.alt - ground(...I)) - .1, 0, .9); }
  below(g, fov, lean = 0) { const c = this.cam; c.position.copy(g.localToWorld(V(0, -2.4, 0))); c.quaternion.copy(g.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2 + lean)); c.fov = fov; }
  // Is this gunner's figure in the way of his own eyes?
  hide(on) { const c = this.me?.crew; if (c) c.eye = on; }

  // ---------- the overlay ----------
  draw() {
    const on = this.run && this.me && !this.me.crashed && !this.film && (this.down || this.manned && this.inside); this.glass.hidden = !on; if (!on) return; const c = this.glass, W = c.clientWidth || innerWidth, H = c.clientHeight || innerHeight, k = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } const g = this.g; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; this.down ? (this.run.camera ? this.frame(g, W, H) : this.bombsight(g, W, H)) : this.ring(g, W, H);
  }
  spot(p, W, H) { const v = P3(p).project(this.cam); return v.z < 1 ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] : null; }
  text(g, t, x, y, size = 17, col = INK) { g.font = `700 ${size}px Barlow, Arial, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#000a'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
  // Where the gun shoots at 200 metres, and what is in its way
  ring(g, W, H) {
    const c = this.me.crew, m = this.me, d = c.way, at = c.gun.at, R = 200, t = R / 745 * 1.06, w = [0, 1, 2].map(i => at[i] + d[i] * R), L = m.look3d.group.localToWorld(V(w[1], -w[2], -w[0])); L.y -= 4.9 * t * t; const q = [-L.z, L.x, -L.y], s = this.spot(q, W, H); if (!s) return; const [x, y] = s, bad = c.block, col = bad || c.reload ? RED : INK, r = Math.min(W, H) * .052;
    g.lineWidth = 3.4; g.strokeStyle = '#0007'; for (let pass = 0; pass < 2; pass++) { g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x + 2, y); g.arc(x, y, 1.6, 0, 7); for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); } g.stroke(); g.lineWidth = 1.5; g.strokeStyle = col; }
    if (bad) this.text(g, { tail: 'Your own tail', wing: 'Your own wing', propeller: 'Your own propeller', pilot: 'Your pilot', body: 'Your own aircraft' }[bad], x, y - r * 1.35 - 12, 17, RED); else if (c.reload) this.text(g, 'Changing the drum', x, y - r * 1.35 - 12, 17, RED); else if (c.spent) this.text(g, 'Out of ammunition', x, y - r * 1.35 - 12, 17, RED);
  }
  level(g, x, y, r) { const m = this.me, lim = .3, a = clamp(m.phi / lim), b = clamp((m.th - .03) / lim), bad = Math.hypot(m.phi, m.th) > .2; g.fillStyle = '#10151bcc'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.stroke(); g.fillStyle = bad ? RED : '#d8e07a'; g.beginPath(); g.arc(x - a * r * .75, y + b * r * .75, r * .24, 0, 7); g.fill(); }
  shade(g, W, H, hole) { g.fillStyle = '#0b0c0df2'; g.beginPath(); g.rect(0, 0, W, H); hole(); g.fill('evenodd'); }
  frame(g, W, H) {
    const r = this.run, h = H * .74, w = h * Math.tan(LENS.across) / Math.tan(LENS.along), s = Math.min(1, W * .86 / w), a = w * s, b = h * s, x = (W - a) / 2, y = (H - b) / 2; this.shade(g, W, H, () => g.roundRect(x, y, a, b, 6)); if (this.blink) { g.fillStyle = '#000'; g.fillRect(x, y, a, b); }
    g.strokeStyle = '#f3ead299'; g.lineWidth = 1.5; for (const [i, j] of [[.5, 0], [.5, 1], [0, .5], [1, .5]]) { g.beginPath(); g.moveTo(x + a * i, y + b * j); g.lineTo(x + a * (i + (.5 - i) * .08), y + b * (j + (.5 - j) * .11)); g.stroke(); }
    g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); if (!r.left) for (const q of r.strip) if (!q.seen) { const p = this.spot([...q.at, -ground(...q.at)], W, H); if (!p) continue; for (const [lw, col] of [[4, '#0008'], [1.8, '#ffd75e']]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(p[0] - 5, p[1]); g.lineTo(p[0] + 5, p[1]); g.moveTo(p[0], p[1] - 5); g.lineTo(p[0], p[1] + 5); g.stroke(); } } g.restore();
    this.level(g, x + a - 34, y + b - 34, 24); if (!r.left && r.hint) this.text(g, r.hint === 'Now' ? 'Now: N' : r.hint, W / 2, y + b - 18, 20, r.hint === 'Now' ? '#ffd75e' : INK);
  }
  bombsight(g, W, H) {
    const r = this.run, R = Math.min(W, H) * .42, x = W / 2, y = H * .54; this.shade(g, W, H, () => g.arc(x, y, R, 0, 7)); g.strokeStyle = '#f3ead2aa'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); for (const t of r.b.targets || []) if (!t.mine) { const p = this.spot([...t.at, -ground(...t.at)], W, H); if (!p) continue; for (const [lw, col] of [[4, '#0008'], [1.8, '#ffd75e']]) { g.lineWidth = lw; g.strokeStyle = col; g.strokeRect(p[0] - 7, p[1] - 7, 14, 14); } }
    const I = r.rack && impact(this.me, r.rack.kind).at, p = I && this.spot([...I, -ground(...I)], W, H); if (p) { const near = Math.hypot(p[0] - x, p[1] - y), out = near > R * .94, q = out ? [x + (p[0] - x) / near * R * .9, y + (p[1] - y) / near * R * .9] : p, col = r.ready ? RED : INK; for (const [lw, c] of [[5, '#0009'], [2.2, col]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y + R); g.lineTo(q[0], q[1] + 20); g.moveTo(q[0] - 26, q[1]); g.lineTo(q[0] + 26, q[1]); g.moveTo(q[0], q[1] - 26); g.lineTo(q[0], q[1] + 20); g.stroke(); g.beginPath(); g.arc(q[0], q[1], 13, 0, 7); g.stroke(); } } g.restore();
    this.level(g, x + R * .82, y + R * .82, 24); if (!r.left && r.hint) this.text(g, r.hint === 'Now' ? 'Now: N' : r.hint, x, y + R - 22, 20, r.hint === 'Now' ? '#ffd75e' : INK);
  }

  // ---------- the plates ----------
  // Takes the pictures that were asked for: one more look straight down, drawn before the picture you see, and kept small and grey. settle: finish the ground first (tests only)
  develop() {
    for (const p of this.wanted.splice(0)) {
      const c = this.cam, was = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, a: c.aspect }, g = this.me.look3d.group, el = this.renderer.domElement; this.below(g, 1); const asp = el.width / el.height; c.fov = Math.atan(Math.max(Math.tan(LENS.along), Math.tan(LENS.across) / asp)) * 360 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); { const d = c.getWorldDirection(V(0, 0, 0)), L = p.high / Math.max(.3, -d.y); p.foot = [-c.position.z - d.z * L, c.position.x + d.x * L]; } this.sky.fresh = 1; this.sky.render();      // foot: the place in the middle of the picture, which is not straight below when she leans
      const half = Math.tan(c.fov * Math.PI / 360), h = el.height * Math.tan(LENS.along) / half, w = h * Math.tan(LENS.across) / Math.tan(LENS.along), out = document.createElement('canvas'); out.width = 500; out.height = 400; const x = out.getContext('2d', { willReadFrequently: true }); x.drawImage(el, (el.width - w) / 2, (el.height - h) / 2, w, h, 0, 0, 500, 400); this.print(x, p); p.picture = out; this.plates.push(p);
      c.position.copy(was.p); c.quaternion.copy(was.q); c.fov = was.f; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.sky.fresh = 1;
    }
  }
  // An orthochromatic plate of 1917: blind to red, bright in blue, with grain, soft corners and a number scratched into the edge
  print(x, p) {
    const d = x.getImageData(0, 0, 500, 400), a = d.data, seen = new Uint32Array(256), L = new Float32Array(200000); for (let i = 0, j = 0; i < a.length; i += 4, j++) { L[j] = a[i] * .08 + a[i + 1] * .57 + a[i + 2] * .35; seen[Math.min(255, L[j] | 0)]++; } let lo = 0, hi = 255, n = 0; while (n < 1600) n += seen[lo++]; n = 0; while (n < 1000) n += seen[hi--]; const span = Math.max(36, hi - lo);
    for (let j = 0, i = 0; j < L.length; j++, i += 4) { const u = j % 500 / 250 - 1, v = (j / 500 | 0) / 200 - 1, e = 1 - .2 * (u * u + v * v) ** 1.5, k = clamp((L[j] - lo) / span, 0, 1), s = k * k * (3 - 2 * k) * .55 + k * .45, y = clamp((.1 + s * .8) * e + (Math.random() - .5) * .07, 0, 1); a[i] = 26 + y * 214; a[i + 1] = 24 + y * 206; a[i + 2] = 20 + y * 184; } x.putImageData(d, 0, 0);
    if (p.fault) { x.globalAlpha = .55; x.fillStyle = '#d8cfb4'; x.fillRect(0, 0, 500, 400); x.globalAlpha = 1; } const t = `${p.n}   ${Math.round(p.high / 10) * 10} m`; x.font = 'italic 17px Georgia, serif'; x.fillStyle = '#f4ecd6'; x.strokeStyle = '#0009'; x.lineWidth = 3; x.strokeText(t, 12, 388); x.fillText(t, 12, 388);
  }
  // The plates laid over one another on a table, as the map-makers did, each where it was taken
  mosaic(width = 900) {
    const P = this.plates.filter(p => p.picture && !p.fault); if (!P.length) return null; const box = P.flatMap(p => { const hw = p.high * Math.tan(LENS.across), hh = p.high * Math.tan(LENS.along), c = Math.cos(p.psi), s = Math.sin(p.psi); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [p.foot[0] + i * hh * c - j * hw * s, p.foot[1] + i * hh * s + j * hw * c]); });
    const a = P[0].foot, z = P.at(-1).foot, along = P.length > 1 ? Math.atan2(z[1] - a[1], z[0] - a[0]) : P[0].psi, C = Math.cos(along), S = Math.sin(along), uv = p => [p[0] * C + p[1] * S, -(-p[0] * S + p[1] * C)], U = box.map(uv), lo = [0, 1].map(i => Math.min(...U.map(q => q[i]))), hi = [0, 1].map(i => Math.max(...U.map(q => q[i]))), k = Math.min((width - 40) / (hi[0] - lo[0]), 420 / (hi[1] - lo[1])), out = document.createElement('canvas'); out.width = Math.round((hi[0] - lo[0]) * k + 40); out.height = Math.round((hi[1] - lo[1]) * k + 40); const g = out.getContext('2d'); g.fillStyle = '#4a3a29'; g.fillRect(0, 0, out.width, out.height);
    // the flight runs from left to right; a plate's top is the way she was flying
    for (const p of P) { const q = uv(p.foot), w = p.high * Math.tan(LENS.across) * 2 * k, h = p.high * Math.tan(LENS.along) * 2 * k; g.save(); g.translate((q[0] - lo[0]) * k + 20, out.height - ((q[1] - lo[1]) * k + 20)); g.rotate(p.psi - along + Math.PI / 2); g.shadowColor = '#000a'; g.shadowBlur = 9; g.shadowOffsetY = 3; g.fillStyle = '#ece4cf'; g.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); g.shadowColor = 'transparent'; g.drawImage(p.picture, -w / 2, -h / 2, w, h); g.restore(); } return out;
  }
}
export const crewed = type => !!TYPES[type].gunner;
