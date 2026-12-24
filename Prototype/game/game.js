import * as THREE from 'three';
import { Aircraft, Guns, Pilot, TYPES, clamp, dist } from './sim.js';
import { buildAircraft, brokenWing, buildCountry, buildSky, height, SIZE, smokePuff } from './models.js';

const $ = id => document.getElementById(id), DT = 1 / 120, touch = matchMedia('(pointer:coarse)').matches;
const store = { get() { try { return JSON.parse(localStorage.getItem('atl') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('atl', JSON.stringify(v)); } catch { /* private window */ } } };
const opt = Object.assign({ side: 'camel', skill: '.6', control: touch ? 'touch' : 'mouse', assist: 'yes', axes: null }, store.get());
const ground = (n, e) => Math.abs(n) < SIZE / 2 && Math.abs(e) < SIZE / 2 ? height(n, e) : 2;

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, logarithmicDepthBuffer: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xcdbb9b, .000105);
const cam = new THREE.PerspectiveCamera(62, 1, .12, 60000), sunDir = new THREE.Vector3(.72, .46, .52).normalize();
scene.add(new THREE.HemisphereLight(0xbfd6e6, 0x857a4c, 1.35)); const sun = new THREE.DirectionalLight(0xffe2b4, 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 120 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
const sky = buildSky(scene, sunDir); buildCountry(scene, touch);

const P3 = p => new THREE.Vector3(p[1], -p[2], -p[0]), M4 = new THREE.Matrix4();
const models = { camel: buildAircraft('camel'), albatros: buildAircraft('albatros') }; for (const k in models) scene.add(models[k].group);
const wrecks = { camel: brokenWing('camel'), albatros: brokenWing('albatros') }; for (const k in wrecks) { wrecks[k].visible = false; scene.add(wrecks[k]); }
const tracers = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .9 })); tracers.frustumCulled = false; const TB = new Float32Array(200 * 6); tracers.geometry.setAttribute('position', new THREE.BufferAttribute(TB, 3)); scene.add(tracers);
const pmap = smokePuff(), puffs = Array.from({ length: 220 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pmap, transparent: true, depthWrite: false })); s.visible = false; s.u = { life: 0 }; scene.add(s); return s; }); let pi = 0;
function puff(pos, color, size, life, grow = 2, vel = [0, .6, 0]) { const s = puffs[pi = (pi + 1) % puffs.length]; s.visible = true; s.position.copy(pos); s.material.color.set(color); s.scale.setScalar(size); s.u = { life, max: life, grow, size, vel }; }
const flash = new THREE.PointLight(0xffc36a, 0, 9); scene.add(flash);

let me, foe, brain, brain2, guns, mode = 'menu', view = 0, paused = false, clock = 0, over = 0, lookFoe = false, seen = {}, best = { g: 0, v: 0, tail: 0 }, camPos = new THREE.Vector3(), camUp = new THREE.Vector3(0, 1, 0), stick = [0, 0];
const keys = {}, pad = { fire: false, thr: null, x: 0, y: 0, yaw: 0, on: false };

function begin(kind) {
  const a = opt.side, b = a === 'camel' ? 'albatros' : 'camel'; guns = new Guns(); clock = 0; over = 0; seen = {}; best = { g: 0, v: 0, tail: 0 }; stick = [0, 0];
  for (const k in wrecks) wrecks[k].visible = false;
  if (kind === 'menu') { me = new Aircraft('camel', [0, -300, -780], .4, 160); foe = new Aircraft('albatros', [230, -130, -800], .7, 150); brain2 = new Pilot(me, .8); brain = new Pilot(foe, .7); }
  else { me = new Aircraft(a, [-1500, -900, -1300], .55, 160); foe = new Aircraft(b, [100, 250, -1380], .55 + Math.PI - .5, 160); brain = kind === 'duel' ? new Pilot(foe, +opt.skill) : null; brain2 = null; me.assist = opt.assist === 'yes'; if (!brain) foe.pos = [0, 0, 9e4]; }
  mode = kind; paused = false; document.body.dataset.mode = kind === 'menu' ? 'menu' : 'fly'; $('end').hidden = true; $('pause').hidden = true; camPos.copy(P3(me.pos)).add(new THREE.Vector3(6, 3, 12));
  if (kind !== 'menu') { say(kind === 'duel' ? `${TYPES[b].name} ahead, slightly above. Hold ${touch ? 'Look' : 'T'} to keep your eyes on it.` : 'The sky is yours. Try a hard right turn, then a hard left.', 6); sound.start(); $('view').focus(); }
}
let sayT = 0; function say(t, s = 3) { $('say').textContent = t; $('say').classList.add('on'); sayT = s; }

// ---------- sound: everything synthesised ----------
const sound = { ctx: null, start() {
  if (this.ctx) return this.ctx.resume(); try { const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = c.createGain(); out.gain.value = .5; out.connect(c.destination);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const N = (f, q, type = 'bandpass') => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { b, g }; };
    this.wind = N(700, .6); this.creak = N(170, 9); this.o = [1, .5, 1.503].map((m, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'square' : 'sawtooth'; o.m = m; const g = c.createGain(); g.gain.value = [.16, .13, .05][i]; o.connect(g); o.g = g; o.start(); return o; });
    const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; this.eng = c.createGain(); this.eng.gain.value = 0; this.o.forEach(o => o.g.connect(lp)); lp.connect(this.eng).connect(out); } catch { this.ctx = null; } },
  burst(f, len, vol) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; const g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + len); },
  tick(ac, quiet) { const c = this.ctx; if (!c) return; const t = c.currentTime, set = (p, v) => p.setTargetAtTime(v, t, .06), f = Math.max(8, ac.rpm / 60 * (ac.type === 'camel' ? 4.5 : 3)); this.o.forEach(o => set(o.frequency, f * o.m)); const q = quiet ? 0 : 1; set(this.eng.gain, q * (ac.rpm < 200 ? 0 : .28 + .3 * ac.throttle * ac.hp.engine)); set(this.lp.frequency, 300 + 500 * ac.throttle); set(this.wind.g.gain, q * clamp((ac.speed - 25) / 60, 0, 1) * .5); set(this.wind.b.frequency, 350 + ac.speed * 14); set(this.creak.g.gain, q * (ac.stress > .72 && !ac.broken ? (ac.stress - .72) * 9 * (.4 + Math.random()) : 0)); set(this.creak.b.frequency, 120 + Math.random() * 160); } };

// ---------- controls ----------
addEventListener('keydown', e => { if (mode === 'menu' || e.target.matches('select,input')) return; keys[e.code] = true; if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  if (e.code === 'KeyC') nextView(); if (e.code === 'KeyT') lookFoe = true; if (e.code === 'KeyJ') clearJam(); if (e.code === 'KeyP' || e.code === 'Escape') pause(); if (e.code === 'Enter' && !$('end').hidden) begin(mode);
  if (e.code === 'KeyG') { me.assist = !me.assist; me.trim = 0; opt.assist = me.assist ? 'yes' : 'no'; say(me.assist ? 'Assisted: your feet handle the rudder' : 'Full control: you fly every surface'); } });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyT') lookFoe = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; pad.fire = false; });
const nextView = () => { view = (view + 1) % 3; say(['Cockpit', 'Chase', 'Fly-by'][view], 1.2); };
const pause = on => { if (mode === 'menu' || !$('end').hidden) return; paused = on ?? !paused; $('pause').hidden = !paused; sound.tick(me, paused); if (paused) $('resume').focus(); };
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
let clearing = 0; function clearJam() { if (me.jam && !clearing) { clearing = 1.6; say('Working the cocking handle', 1.6); } }
const V = $('view'); let mx = 0, my = 0;
V.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = V.getBoundingClientRect(), s = Math.min(r.width, r.height) * .38; mx = clamp((e.clientX - r.left - r.width / 2) / s); my = clamp((e.clientY - r.top - r.height / 2) / s); });
V.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && mode !== 'menu') { e.button === 0 ? pad.fire = true : lookFoe = true; } }); addEventListener('pointerup', e => { if (e.pointerType !== 'touch') { pad.fire = false; if (e.button === 2) lookFoe = false; } }); V.addEventListener('contextmenu', e => e.preventDefault());
V.addEventListener('wheel', e => { me.throttle = clamp(me.throttle - Math.sign(e.deltaY) * .06, 0, 1); }, { passive: true });
{ const z = $('stickpad'); let id = null, ox, oy; z.addEventListener('pointerdown', e => { id = e.pointerId; z.setPointerCapture(id); ox = e.clientX; oy = e.clientY; }); z.addEventListener('pointermove', e => { if (e.pointerId === id) { pad.x = clamp((e.clientX - ox) / 70); pad.y = clamp((e.clientY - oy) / 70); $('nub').style.transform = `translate(${pad.x * 38}px,${pad.y * 38}px)`; } }); const up = () => { id = null; pad.x = pad.y = 0; $('nub').style.transform = ''; }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
  const hold = (el, f) => { el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); f(true); }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => f(false)); }; hold($('tfire'), v => pad.fire = v); hold($('tlook'), v => lookFoe = v); $('tview').onclick = nextView; $('tthr').oninput = e => me.throttle = +e.target.value; $('tjam').onclick = clearJam; $('tpause').onclick = () => pause(); }
// Gamepad or flight stick. Axes are learned by moving them once.
let learn = null; const gp = () => { try { return [...navigator.getGamepads()].filter(Boolean).find(g => g.axes.length > 1); } catch { return null; } };
const STEPS = [['roll', 'Push the stick fully right'], ['pitch', 'Pull the stick fully back'], ['yaw', 'Push the right pedal, or twist right'], ['thr', 'Move the throttle to full']];
$('learn').onclick = () => { const g = gp(); if (!g) { $('learnsay').textContent = 'No stick found. Plug it in, press any button on it, then try again.'; return; } learn = { i: 0, base: [...g.axes], out: {}, wait: 0 }; $('learnsay').textContent = STEPS[0][1]; };
$('skip').onclick = () => { if (learn) advance(); }; function advance() { const g = gp(); learn.i++; learn.wait = 1; if (learn.i >= STEPS.length) { opt.axes = learn.out; store.set(opt); learn = null; $('learnsay').textContent = `Set for ${(g?.id || 'your stick').slice(0, 40)}.`; } else $('learnsay').textContent = STEPS[learn.i][1] + (learn.i > 1 ? ' (or Skip)' : ''); }
function learning(dt) { if (!learn) return; const g = gp(); if (!g) return; if (learn.wait > 0) { learn.wait -= dt; if (learn.wait <= 0) learn.base = [...g.axes]; return; } g.axes.forEach((v, i) => { if (learn && Math.abs(v - learn.base[i]) > .7) { learn.out[STEPS[learn.i][0]] = [i, Math.sign(v - learn.base[i])]; advance(); } }); }

function steer(dt) {
  let x = 0, y = 0, yaw = 0, fire = pad.fire || keys.Space; const k = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0);
  const kx = clamp(k('ArrowRight', 'ArrowLeft') + k('KeyD', 'KeyA')), ky = clamp(k('ArrowDown', 'ArrowUp') + k('KeyS', 'KeyW')); yaw = k('KeyE', 'KeyQ');
  const thr = k('KeyR', 'KeyF') || k('Equal', 'Minus'); if (thr) me.throttle = clamp(me.throttle + thr * dt * .7, 0, 1);
  const shape = v => { const a = Math.max(0, Math.abs(v) - .05) / .95; return Math.sign(v) * a * (.45 + .55 * a); };
  if (opt.control === 'mouse') { x = shape(mx); y = shape(my); } else if (opt.control === 'touch') { x = shape(pad.x); y = shape(pad.y); }
  else if (opt.control === 'stick') { const g = gp(); if (g) { const A = opt.axes || { roll: [0, 1], pitch: [1, 1], yaw: [2, 1] }, r = n => A[n] ? (g.axes[A[n][0]] || 0) * A[n][1] : 0; x = shape(r('roll')); y = shape(r('pitch')); yaw = clamp(yaw + shape(r('yaw'))); if (A.thr) me.throttle = clamp((r('thr') + 1) / 2, 0, 1); fire ||= g.buttons[0]?.pressed || g.buttons[7]?.pressed; lookFoe = lookFoe && keys.KeyT || g.buttons[1]?.pressed || g.buttons[4]?.pressed || false; if (g.buttons[3]?.pressed) { if (!pad.v) nextView(); pad.v = true; } else pad.v = false; if (g.buttons[2]?.pressed) clearJam(); } }
  if (kx) x = kx; if (ky) y = ky;
  const rate = Math.min(1, dt * (kx || ky ? 5 : 14)); stick[0] += (x - stick[0]) * rate; stick[1] += (y - stick[1]) * rate;
  me.stick.roll = stick[0]; me.stick.pitch = stick[1]; me.stick.yaw += (yaw - me.stick.yaw) * Math.min(1, dt * 6); me.trigger = !!fire;
}

// ---------- one step of the war ----------
function tick(dt) {
  if (brain2) brain2.think(foe, dt, ground(me.pos[0], me.pos[1])); else if (!me.out || !me.dead) steer(dt);
  brain?.think(me, dt, ground(foe.pos[0], foe.pos[1]));
  for (const a of [me, foe]) {
    if (a === foe && !brain) continue; const was = a.broken; a.step(dt);
    if (guns.fire(a)) { const d = cam.position.distanceTo(P3(a.pos)); if (mode !== 'menu') sound.burst(1900, .07, .5 / (1 + d * d / 2500)); a.flash = .03; }
    if (!was && a.broken) { const w = wrecks[a.type]; w.visible = true; w.position.copy(P3(a.pos)); w.u = { v: P3(a.v).multiplyScalar(.8), s: a.broken }; if (mode !== 'menu') sound.burst(2600, .7, a === me ? 1 : .35); }
    if (!a.crashed && a.ground(ground(a.pos[0], a.pos[1]))) { const p = P3(a.pos); for (let i = 0; i < 26; i++) puff(p.clone().add(new THREE.Vector3((Math.random() - .5) * 9, Math.random() * 6, (Math.random() - .5) * 9)), i % 3 ? 0x2c2722 : 0xff9a3c, 5, 3 + Math.random() * 5, 2.2, [0, 2 + Math.random() * 3, 0]); if (mode !== 'menu') sound.burst(500, 1.6, a === me ? 1 : .25); }
  }
  guns.step(dt, [me, foe], (ac, p, body) => { puff(P3(p), body ? 0x5a5148 : 0xd8c9a2, .5, .5, 3); if (ac === me && mode !== 'menu') { sound.burst(3200, .09, .8); shake = .5; } });
  clock += dt; if (clearing > 0 && (clearing -= dt) <= 0) { clearing = 0; me.jam = 0; me.heat = .3; say('Guns clear', 1.5); }
}
let shake = 0;
function effects(dt) {
  for (const s of puffs) if (s.visible) { const u = s.u; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; } const k = u.life / u.max; s.material.opacity = k * .7; s.scale.setScalar(u.size * (1 + (1 - k) * u.grow)); s.position.x += u.vel[0] * dt; s.position.y += u.vel[1] * dt; s.position.z += u.vel[2] * dt; }
  for (const a of [me, foe]) if (!a.crashed && (a.fire || a.hp.engine < .55 || a.dead) && Math.random() < dt * 45) { const p = P3(a.pos), j = () => (Math.random() - .5) * .6; p.add(new THREE.Vector3(j(), j(), j())); puff(p, a.fire ? (Math.random() < .5 ? 0xff8a2a : 0x191512) : 0x6b655e, a.fire ? 1.8 : 1.1, a.fire ? 2.6 : 1.8, 3); }
  if ((me.crashed || foe.crashed) && Math.random() < dt * 8) { const a = foe.crashed ? foe : me; puff(P3(a.pos), 0x25211d, 5, 9, 3, [1.5, 5, .5]); }
  for (const k in wrecks) { const w = wrecks[k]; if (w.visible && w.u) { w.u.v.y -= 6 * dt; w.u.v.multiplyScalar(1 - .5 * dt); w.position.addScaledVector(w.u.v, dt); w.rotation.x += 5 * dt; w.rotation.z += 3 * w.u.s * dt; if (w.position.y < 5) w.visible = false; } }
  let n = 0; for (const b of guns.list) if (b.tracer && n < 200) { const p = P3(b.p), v = P3(b.v).normalize(); TB.set([p.x, p.y, p.z, p.x - v.x * 9, p.y - v.y * 9, p.z - v.z * 9], n * 6); n++; } tracers.geometry.setDrawRange(0, n * 2); tracers.geometry.attributes.position.needsUpdate = true;
}
function place(a, m, dt, full) {
  m.group.visible = !(a === foe && !brain) && !a.crashed; const b = v => P3(toW(a, v)); M4.makeBasis(b([0, 1, 0]), b([0, 0, -1]), b([-1, 0, 0])); m.group.quaternion.setFromRotationMatrix(M4); m.group.position.copy(P3(a.pos)); m.update(a, dt, full); m.man.visible = !full;
  a.flash = Math.max(0, (a.flash || 0) - dt);
}
const toW = (a, v) => { const q = a.q, [w, x, y, z] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };

let flyby = null, headQ = new THREE.Quaternion();
function camera(dt) {
  const mm = models[me.type], g = mm.group, up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion), foeP = P3(foe.pos); let fov = 62;
  if (mode === 'menu') { const p = P3(me.pos), t = performance.now() / 1000; const f = P3(me.v).normalize(), side = new THREE.Vector3(-f.z, 0, f.x).normalize(), want = p.clone().addScaledVector(f, 10 + Math.sin(t * .13) * 5).addScaledVector(side, (innerWidth > 760 ? -8.5 : -10)).add(new THREE.Vector3(0, 1.5 + Math.sin(t * .2) * 2, 0)); camPos.copy(want); cam.position.copy(camPos); cam.up.set(0, 1, 0); const aim = p.clone(); if (innerWidth > 760) aim.addScaledVector(side, -.2).addScaledVector(f, 2.8); else aim.y -= 2.6; cam.lookAt(aim); cam.fov = 48; cam.updateProjectionMatrix(); return; }
  const track = lookFoe && brain && !me.crashed;
  if (me.crashed || view === 2) { if (!flyby || flyby.distanceTo(g.position) > 230 || me.crashed && flyby.distanceTo(g.position) > 60) { const v = P3(me.v); flyby = g.position.clone().addScaledVector(v, me.crashed ? 0 : 1.7).add(new THREE.Vector3(12, me.crashed ? 14 : 3, me.crashed ? 26 : 8)); const h = ground(-flyby.z, flyby.x) + 3; if (flyby.y < h) flyby.y = h; } cam.position.copy(flyby); cam.up.set(0, 1, 0); cam.lookAt(g.position); fov = 40; }
  else if (view === 1) { const want = g.position.clone().addScaledVector(fwd, -13).addScaledVector(up, 3.4); if (track) { const d = foeP.clone().sub(g.position).normalize(); want.copy(g.position).addScaledVector(d, -14).add(new THREE.Vector3(0, 3.5, 0)); } camPos.lerp(want, 1 - Math.exp(-dt * 9)); if (camPos.distanceTo(g.position) > 30) camPos.copy(want); camUp.lerp(up, 1 - Math.exp(-dt * 5)).normalize(); cam.position.copy(camPos); cam.up.copy(track ? new THREE.Vector3(0, 1, 0) : camUp); cam.lookAt(track ? foeP : g.position.clone().addScaledVector(fwd, 30)); }
  else { const eye = mm.eye.clone(); eye.y -= clamp((me.nz - 1) * .008, -.02, .04); cam.position.copy(eye.applyQuaternion(g.quaternion).add(g.position)); const q = new THREE.Quaternion(); if (track) { M4.lookAt(cam.position, foeP, up); q.setFromRotationMatrix(M4).premultiply(g.quaternion.clone().invert()); } else q.setFromEuler(new THREE.Euler(-.045, 0, 0)); headQ.slerp(q, 1 - Math.exp(-dt * 9)); cam.quaternion.copy(g.quaternion).multiply(headQ); fov = innerWidth < innerHeight ? 80 : 68; }
  shake = Math.max(0, shake - dt * 2); const s = shake * .012 + Math.max(0, me.stress - .75) * .03 + (me.flash ? .0025 : 0); cam.rotateX((Math.random() - .5) * s); cam.rotateZ((Math.random() - .5) * s); if (Math.abs(cam.fov - fov) > .1) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
const proj = new THREE.Vector3();
function hud(dt) {
  sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); $('black').style.opacity = clamp(me.black * 1.15, 0, .96); if (mode === 'menu') return;
  best.g = Math.max(best.g, me.nz); best.v = Math.max(best.v, me.speed * 3.6);
  const set = (i, v) => { const e = $(i); if (e.textContent !== v) e.textContent = v; }; set('spd', Math.round(me.speed * 3.6) + ' km/h'); set('alt', Math.round(me.alt - ground(me.pos[0], me.pos[1])) + ' m'); set('gee', me.nz.toFixed(1) + ' g'); set('thr', Math.round(me.throttle * 100) + '%'); set('amm', me.jam ? 'Jammed' : String(me.rounds));
  $('amm').classList.toggle('bad', !!me.jam || me.rounds < 50); $('strain').style.width = clamp(me.stress, 0, 1) * 100 + '%'; $('strain').classList.toggle('bad', me.stress > .75);
  if (touch) $('tthr').value = me.throttle;
  const m = $('mark'); if (brain && !foe.crashed) { proj.copy(P3(foe.pos)).project(cam); const R = dist(me.pos, foe.pos), front = proj.z < 1, W = V.clientWidth, H = V.clientHeight; let x = proj.x, y = proj.y; if (!front) { x = -x; y = -y; } const off = !front || Math.abs(x) > .94 || Math.abs(y) > .9; if (off) { const k = Math.max(Math.abs(x) / .92, Math.abs(y) / .84, .001); x /= k; y /= k; } m.hidden = !off && R < 160; m.style.transform = `translate(${(x + 1) / 2 * W}px,${(1 - y) / 2 * H}px)`; m.classList.toggle('off', off); m.firstElementChild.style.transform = off ? `rotate(${Math.atan2(x * W, y * H)}rad)` : ''; set('rng', Math.round(R) + ' m'); const l = foe.local(me.pos); if (l[0] < 0 && Math.hypot(l[1], l[2]) < -l[0] * .4 && R < 250) best.tail += dt; } else m.hidden = true;
  const once = (k, c, t, s) => { if (c && !seen[k]) { seen[k] = 1; say(t, s); } };
  once('jam', me.jam, touch ? 'Gun jam. Tap Clear.' : 'Gun jam. Press J to clear it.', 4); if (!me.jam) seen.jam = 0; once('creak', me.stress > .8 && !me.broken, 'She is creaking. Ease off!', 2.5); if (me.stress < .5) seen.creak = 0;
  once('fire', me.fire, 'You are on fire', 4); once('snap', me.broken, 'A wing is gone', 4); once('eng', me.hp.engine < .3, 'Engine failing. Find a field.', 4); once('edge', Math.max(Math.abs(me.pos[0]), Math.abs(me.pos[1])) > SIZE * .46, 'You are leaving the front. Turn back.', 4); if (Math.max(Math.abs(me.pos[0]), Math.abs(me.pos[1])) < SIZE * .42) seen.edge = 0;
  if (brain && foe.out) once('win', 1, `${TYPES[foe.type].name} down. ${foe.cause}.`, 7);
  if (me.crashed || (brain && foe.crashed && !me.out)) { over += dt; if (over > (me.crashed ? 3 : 5) && $('end').hidden) finish(); }
}
function finish() {
  const won = brain && foe.out && !me.out, both = brain && foe.out && me.out; $('endt').textContent = won ? 'Victory confirmed' : both ? 'Neither came home' : 'Struck off strength';
  $('endc').textContent = won ? `${foe.cause}.` : `${me.cause}.`; const fired = me.t.rounds - me.rounds, rows = [['Time', `${Math.floor(clock / 60)} min ${Math.round(clock % 60)} s`], ['Rounds fired', fired], ['Hits', me.hitsMade], ['On its tail', Math.round(best.tail) + ' s'], ['Hardest pull', best.g.toFixed(1) + ' g'], ['Top speed', Math.round(best.v) + ' km/h']];
  $('endr').replaceChildren(...rows.flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; })); $('end').hidden = false; $('again').focus();
}
// ---------- menu ----------
for (const id of ['side', 'skill', 'control', 'assist']) { const box = $(id); const sync = () => { for (const i of box.querySelectorAll('input')) i.checked = i.value === opt[id]; if (id === 'control') $('stickset').hidden = opt.control !== 'stick'; }; sync(); box.addEventListener('change', e => { opt[id] = e.target.value; store.set(opt); sync(); $('foeis').textContent = opt.side === 'camel' ? 'Albatros' : 'Camel'; }); } $('foeis').textContent = opt.side === 'camel' ? 'Albatros' : 'Camel';
$('duel').onclick = () => begin('duel'); $('free').onclick = () => begin('free'); $('again').onclick = () => begin(mode); $('resume').onclick = () => pause(false); for (const b of document.querySelectorAll('.home')) b.onclick = () => { begin('menu'); sound.tick(me, true); $('duel').focus(); };
function size() { const w = V.clientWidth, h = V.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } new ResizeObserver(size).observe(V); size();

let last = performance.now(), acc = 0, slow = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; learning(dt); if (paused) return;
  acc += dt; while (acc >= DT) { tick(DT); acc -= DT; }
  if (mode === 'menu' && (me.out || foe.out)) { over += dt; if (over > 7 || me.crashed) begin('menu'); }
  for (const a of [me, foe]) place(a, models[a.type], dt, a === me && mode !== 'menu' && view === 0 && !me.crashed); effects(dt); camera(dt); hud(dt);
  const c = models[me.type].group.position; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 60); sky.position.copy(cam.position); const f = me.flash ? me : foe.flash ? foe : null; flash.intensity = f ? 14 : 0; if (f) flash.position.copy(P3(f.pos)).add(P3(toW(f, [1.6, 0, -.9])));
  if (mode !== 'menu') sound.tick(me, false); renderer.render(scene, cam);
  slow = dt > .028 ? slow + dt : Math.max(0, slow - dt); if (slow > 4 && renderer.getPixelRatio() > .8) { renderer.setPixelRatio(renderer.getPixelRatio() * .75); size(); slow = 0; }
}
begin('menu'); document.body.classList.add('ready'); requestAnimationFrame(frame);
window.atl = { get me() { return me; }, get foe() { return foe; }, begin, set view(v) { view = v; }, opt };   // for tests and for Claude Code
