// The airfields as places where people work: sheds, huts and lorries, the men about them, and the drill of starting an engine.
// What is known and what is made up is in docs/airfields.md. In short: the kinds of building at Filescamp come from the squadron's own history, the plan of every field is invented.
import * as THREE from 'three';
import { hash, height, FIELDS } from './country.js';
import { canvas } from './models.js';
import { forest } from './trees.js';
import { whole } from './pieces.js';
import { drape, soft, speck } from './yards.js';
import { Shop } from './maker.js';
import * as B from './sheds.js';
import { parked, driven } from './motors.js';
import { Crew, stroll } from './crew.js';

const V = (...q) => new THREE.Vector3(...q), { PI, sin, cos, hypot, min, max, atan2 } = Math, G = B.GEAR, gear = (k, o) => s => G[k](s, o), car = (k, o) => s => parked(s, k, o);

// ---------- the plans ----------
// Everything is [what, metres north of the middle of the field, metres east, turn]. The sheds look south over the grass; the aircraft stand in front of them at 182 north, and the parade is held at 150 north, 105 west.
const HUTS = [[290, -20], [290, 6], [290, 32], [312, -8], [312, 18], [312, 44], [334, 4], [334, 30]];
const ORCHARD = Array.from({ length: 84 }, (_, i) => [272 + Math.floor(i / 12) * 13 + hash(i, 2) * 3, -46 + (i % 12) * 11.5 + hash(i, 3) * 3]).filter(([n, e], i) => hash(i, 5) > .12 && !HUTS.some(h => Math.abs(h[0] - n) < 8 && Math.abs(h[1] - e) < 6));
const PLAN = {
  filescamp: { kit: 'british_mechanic', chief: 'british_officer', plane: 'nieuport',
    big: smoke => [...[0, 1, 2].map(i => [s => B.ironShed(s, { seed: i + 1, open: i === 2 ? .55 : 1 }), 211.5, -170 + i * 45, 0]), ...[0, 1].map(i => [s => B.bessonneau(s, { seed: i + 4, part: i * .35 + .05 }), 212, -22 + i * 38, 0]), ...HUTS.map(([n, e], i) => [s => B.nissen(s, { smoke: i % 3 ? null : smoke, seed: i }), n, e, (hash(i, 9) - .5) * .1]), [s => B.hut(s, { L: 17, D: 6.4, brick: true, smoke, seed: 3 }), 264, -78, 0, { L: 17, D: 6.4 }], [s => B.hut(s, { L: 12, seed: 5, col: '#86806a' }), 262, -112, .03], [s => B.hut(s, { L: 14, seed: 7, smoke }), 263, -146, 0], [s => B.farm(s, { smoke }), 300, 142, 0], [gear('pole', {}), 186, 82, 0]],
    small: () => [[car('leyland', { body: 'shop' }), 245, -186, PI / 2], [car('leyland'), 246, -164, .1], [car('leyland', { body: 'open' }), 246, -160.5, .06], [car('crossley'), 246, -132, -.05], [car('crossley', { tilted: false }), 246, -128.6, .02], [car('crossley'), 246, -125, 0], [car('crossley'), 254, -62, PI / 2 + .1], [car('leyland'), 197, 40, PI * .52],
      [gear('butts'), 215, -238, 0], [gear('post'), 188, 62, .4], [gear('buckets'), 198.4, -147.5, 0], [gear('buckets'), 198.6, 21.5, 0], [gear('chair'), 257, -84, .2], [gear('chair'), 257.4, -82.3, -.1], [gear('chair'), 256.8, -80.4, -.35], [gear('table'), 256.4, -76, .1]], wing: '#c9ccca' },
  brayelle: { kit: 'german_mechanic', chief: 'german_officer', plane: 'albatros_d3',
    big: smoke => [...[0, 1, 2].map(i => [s => B.woodShed(s, { seed: i + 1, open: i === 1 ? .5 : 1 }), 209.5, -168 + i * 42, 0]), ...[0, 1, 2].map(i => [s => B.tent(s, { seed: i * 2.3 + 1, part: i * .3 }), 207, -40 + i * 30, 0]), [s => B.hut(s, { L: 18, D: 7, brick: true, smoke, col: '#7d776a', seed: 2 }), 258, -150, 0, { L: 18, D: 7 }], [s => B.hut(s, { L: 14, col: '#7d776a', smoke, seed: 4 }), 258, -120, 0], [s => B.hut(s, { L: 14, col: '#857b68', seed: 6 }), 258, -94, 0], [s => B.hut(s, { L: 11, col: '#7d776a', smoke, seed: 8 }), 259, -66, 0], [gear('pole', {}), 186, 82, 0]],
    small: () => [[car('german'), 243, -178, PI / 2], [car('german', { body: 'open' }), 245, -158, .08], [car('german'), 245, -154, 0], [car('german'), 246, -40, PI / 2 + .06], [gear('post'), 189, 58, .4], [gear('post'), 240, -212, 2], [gear('butts'), 215, -238, 0], [gear('buckets'), 198.6, -147, 0], [gear('glass'), 186, -62, PI * .5], [gear('table'), 187.5, -58, .2], [gear('chair'), 189, -60, .4], [gear('chair'), 189.3, -57.8, -.2], [gear('chair'), 188.8, -55.6, -.5]], wing: '#a8a07a' },
  roucourt: { kit: 'german_mechanic', chief: 'german_officer', plane: 'albatros_d3',
    big: smoke => [...[0, 1, 2, 3, 4].map(i => [s => B.tent(s, { seed: i * 1.9 + 3, part: hash(i, 4) * .5 }), 207, -166 + i * 32, 0]), [s => B.woodShed(s, { seed: 9 }), 209.5, 2, 0], [s => B.hut(s, { L: 16, D: 6.5, brick: true, smoke, col: '#7d776a', seed: 3 }), 258, -128, 0, { L: 16, D: 6.5 }], [s => B.hut(s, { L: 14, col: '#857b68', smoke, seed: 5 }), 258, -98, 0], [gear('pole', {}), 186, 82, 0]],
    small: () => [[car('german'), 245, -158, .08], [car('german'), 245, -70, PI / 2], [gear('post'), 189, 58, .4], [gear('buckets'), 198, -148, 0], [gear('glass'), 186, -62, PI * .5], [gear('chair'), 189, -60, .4], [gear('chair'), 189.3, -57.8, -.2]], wing: '#a8a07a' },
};
// Gear and hands that every field has, in front of and between the sheds
const WING = [193.6, -188, .15];
const COMMON = wing => [[gear('cans', { n: 21, seed: 3 }), 197.5, -190.8, .1], [gear('drums'), 200, -147.6, .3], [gear('cans', { n: 14, seed: 5 }), 203, -146.2, 1.5], [gear('crates'), 216, -147.5, .2], [gear('wing', { col: wing }), ...WING], [gear('ladder'), 185.6, -109, .5], [gear('trestle'), 184, -77.8, .2], [gear('bench'), 196.4, -102.6, 1.4], [gear('tyres'), 198, -104, 0], [gear('drums', { col: '#55604a' }), 201, -104, .1], [gear('props'), 197.9, -58.4, 0], [gear('crates', { seed: 8 }), 200, -57.8, .5], [gear('form'), 196.6, -14, .1], [gear('cans', { n: 18, seed: 9 }), 198.6, -3.2, .05], [gear('chocks'), 180.4, -20, 0], [gear('trestle'), 206, -128, 1.2], [gear('bench'), 214, -132, 0], [gear('trestle'), 208, -86, .6], [gear('bench'), 216, -76.5, PI / 2]];
// Trees: [north, east, height, seed]. Over 13 m they are poplars, or elms where the seed is over .8; under it elm, ash or, from .67 up, apple trees
const row = (a, b, step, h, k) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / step); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n + hash(i, k) * 2, a[1] + (b[1] - a[1]) * i / n + hash(i, k + 1) * 2, h * (.82 + hash(i, k + 2) * .36), hash(i, k + 3)]).filter((_, i) => hash(i, k + 4) > .1); };
const TREES = {
  filescamp: () => [...ORCHARD.map(([n, e], i) => [n, e, 5 + hash(i, 8) * 2, .67 + hash(i, 9) * .32]), ...row([352, 92], [352, 200], 9, 12.4, 11), ...row([276, 196], [350, 200], 9, 12, 21), ...row([284, -214], [356, -60], 13, 11, 31), ...row([300, -420], [250, -262], 15, 18, 41)],
  brayelle: () => [...row([276, -240], [276, 130], 14, 19, 51), ...row([276, 130], [120, 330], 14, 19, 61), ...row([288, -190], [292, -40], 8, 8, 71)],
  roucourt: () => [...Array.from({ length: 150 }, (_, i) => [276 + hash(i, 82) * 70, -230 + hash(i, 83) * 330, 9 + hash(i, 84) * 9, hash(i, 85)]), ...row([264, 60], [180, 260], 12, 11, 91)],
};
function trees(list, ground, low) { // [north, east, height, seed] in the world's own metres
  const G = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color(); whole(forest(G, (home, shape, material, L, put, tint) => { const I = new THREE.InstancedMesh(shape, material, L.length); I.userData.put = () => { L.forEach((t, i) => { o.rotation.set(0, 0, 0); put(o, t); o.position.y += ground(t[0], t[1]) - height(t[0], t[1]); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.instanceMatrix.needsUpdate = true; I.computeBoundingSphere(); }; I.userData.put(); if (tint) L.forEach((t, i) => I.setColorAt(i, tint(c, t, i))); I.receiveShadow = true; home.add(I); return I; }, height, list, [], low)); return G;
}

// ---------- the ground they have worn ----------
const PAINT = {
  apron: () => canvas(1024, 512, g => { g.clearRect(0, 0, 1024, 512); g.scale(2, 2); for (let i = 0; i < 240; i++) { const x = hash(i, 1) * 512, y = 128 + (hash(i, 2) - .5) * 190, r = 18 + hash(i, 3) * 46, f = g.createRadialGradient(x, y, 0, x, y, r), c = hash(i, 4) < .5 ? '88,78,62' : '112,101,82'; f.addColorStop(0, `rgba(${c},.34)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const x = hash(i, 11) * 512, y = 60 + hash(i, 12) * 140, a = (hash(i, 13) - .5) * .9 + (i % 3 ? 0 : 1.57), L = 60 + hash(i, 14) * 130; for (const o of [-4.6, 4.6]) { g.strokeStyle = `rgba(56,47,36,${.1 + hash(i, 15) * .16})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - sin(a) * o, y + cos(a) * o); g.quadraticCurveTo(x + cos(a) * L / 2 - sin(a) * o, y + sin(a) * L / 2 + cos(a) * o + 8, x + cos(a) * L - sin(a) * o, y + sin(a) * L + cos(a) * o); g.stroke(); } } soft(g, 512, 256, 34); }),
  road: () => canvas(256, 512, g => { g.fillStyle = '#6f6658'; g.fillRect(0, 0, 256, 512); speck(g, 256, 512, 5200, ['#857b69', '#4f483d', '#9a907c', '#5d5549'], .7, 5); g.fillStyle = 'rgba(56,47,36,.5)'; for (const x of [62, 158]) g.fillRect(x, 0, 36, 512); g.fillStyle = 'rgba(96,100,62,.5)'; for (let i = 0; i < 80; i++) g.fillRect(112 + hash(i, 1) * 30, hash(i, 2) * 512, 4 + hash(i, 3) * 9, 6 + hash(i, 4) * 14); g.globalCompositeOperation = 'destination-out'; for (const [a, b] of [[0, 34], [256, 222]]) { const f = g.createLinearGradient(a, 0, b, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(min(a, b), 0, 34, 512); } }),
  floor: () => canvas(256, 256, g => { g.fillStyle = '#4b4132'; g.fillRect(0, 0, 256, 256); speck(g, 256, 256, 3600, ['#584c3b', '#3a3226', '#66594a'], .7, 4); for (let i = 0; i < 14; i++) { const x = 30 + hash(i, 1) * 196, y = 30 + hash(i, 2) * 196, r = 5 + hash(i, 3) * 22, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(14,12,10,.75)'); f.addColorStop(1, 'rgba(14,12,10,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } soft(g, 256, 256, 10); }),
  worn: () => canvas(512, 256, g => { for (let i = 0; i < 190; i++) { const x = hash(i, 21) * 512, y = 128 + (hash(i, 22) + hash(i, 23) - 1) * 100, r = 14 + hash(i, 24) * 34, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(112,103,70,.14)'); f.addColorStop(1, 'rgba(112,103,70,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 26; i++) { const y = 70 + hash(i, 31) * 116; g.strokeStyle = `rgba(74,62,42,${.08 + hash(i, 32) * .12})`; g.lineWidth = 1.6; for (const o of [0, 5]) { g.beginPath(); g.moveTo(0, y + o); g.bezierCurveTo(170, y + o + (hash(i, 33) - .5) * 26, 340, y + o + (hash(i, 34) - .5) * 26, 512, y + o); g.stroke(); } } soft(g, 512, 256, 40); }),
  // a man's shadow, feet at the near end
  man: () => canvas(64, 256, g => { g.translate(0, 256); g.scale(1, -1); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(16,18,14,.62)'; for (const x of [22, 35]) g.fillRect(x, 6, 8, 118); g.filter = 'blur(7px)'; g.beginPath(); g.ellipse(32, 150, 14, 48, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 216, 7, 13, 0, 0, 7); g.fill(); }),
}, look = {};
// Paint on the ground is drawn straight after the ground and before all else, so that boots and wheels stand on it. Close by, grit and tufts of grass break it up
const NOISE = 'float n1(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(n1(i), n1(i + vec2(1, 0)), f.x), mix(n1(i + vec2(0, 1)), n1(i + vec2(1, 1)), f.x), f.y); }';
const painted = k => look[k] ||= (() => {
  const map = PAINT[k](), rough = k === 'apron' || k === 'worn', m = new THREE.MeshStandardMaterial({ map, vertexColors: k !== 'man', roughness: .97, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); map.anisotropy = 8;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <project_vertex>', `#include <project_vertex>
  vec4 gw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n gw = instanceMatrix * gw;\n#endif\n gp = (modelMatrix * gw).xz;
  { float d = length(mvPosition.xyz), up = abs(dot(mvPosition.xyz / d, (viewMatrix * vec4(0., 1., 0., 0.)).xyz)); gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.3, min(1.6, .5 / max(up, .05)) / d)), 1.); }`);
    if (k !== 'man') s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 gp; ${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 q = mod(gp, 512.); float w = max(length(dFdx(gp)), length(dFdy(gp))), a = 1. - smoothstep(.01, .05, w), b = 1. - smoothstep(.06, .3, w), c = 1. - smoothstep(.4, 2., w);
    float grit = (n2(q * 47.) - .5) * a, clod = (n2(q * 11.) - .5) * b, patchy = (n2(q * 1.7) * .6 + n2(q * .43) * .4 - .5) * c; diffuseColor.rgb *= 1. + grit * .55 + clod * .3 + patchy * .35;
    ${rough ? 'diffuseColor.a *= clamp(1. + patchy * 2.2 - max(0., clod * 1.3 + (n2(q * 26.) - .5) * a) * (1.4 - diffuseColor.a), 0., 1.3); diffuseColor.a = min(diffuseColor.a, 1.);' : ''} }`);
  }; m.customProgramCacheKey = () => 'field' + (k === 'man' ? 2 : +rough); return m;
})();
// Shadows of men beyond the reach of the sharp ones
const shades = w => { const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, -.5).rotateY(0), painted('man'), 80); mesh.renderOrder = -1; mesh.frustumCulled = false; mesh.count = 0; return { mesh, sun: w.sun, at: w.lamp }; };

// ---------- starting an engine ----------
// The drill: a man at the propeller, one at each chock, one at a wing tip. He swings, it fires, he walks clear; the chocks come away when the pilot opens up.
// p: an aircraft as the game holds it. For the player the clock is kept by the flight itself (Free in game.js), so the men follow p.boot; for the others it is kept here
class Start {
  constructor(crew, kit, p, hub, w, { own = false, tip = 4.1, wait = 3 } = {}) {
    Object.assign(this, { p, own, t: 0, wait, tip, done: false, kit }); const [n, e] = p.pos, a = own ? p.psi : p.way, f = this.f = [cos(a), sin(a)], r = this.r = [-sin(a), cos(a)], at = this.at = (x, y) => [n + f[0] * x + r[0] * y, e + f[1] * x + r[1] * y]; this.a = a; this.hub = hub; const S = w.spec(p.type), prop = [S.props || S.propeller || S.prop].flat()[0] || {}, W = [S.wheels].flat()[0]; this.back = prop.pusher ? -1 : 1;
    // a wedge of wood in front of each wheel, with the cord that pulls it away
    const wx = this.wx = hub - (W.x - (prop.x || 0)) + W.d * .42, wy = W.y; this.wedges = [-1, 1].map(o => { const s = new Shop(), g = new THREE.Group(); s.at(0, 0, 0, 0); s.box('plank', .46, .17, .2, 0, 0, 0, ['#b9a37c', .95], { rx: .14 }); s.tube('cloth', [o * .2, .1, 0], [o * .85, .16, .1], .011, '#cfc7ae', { n: 4 }); s.close(); for (const m of s.meshes(w.env)) { m.castShadow = m.receiveShadow = true; g.add(m); } const [a1, b1] = at(wx, o * wy); g.position.set(b1, w.ground(a1, b1) - .01, -a1); g.rotation.y = -a; crew.group.add(g); return g; });
    const q = o => ({ ...o, rate: 1 });
    this.swinger = crew.add(kit, at(hub + .62 * this.back, .12), this.back > 0 ? a + PI : a, 'swing', q({ mix: 0, tall: 1 })); this.chock = [-1, 1].map(o => crew.add(kit, at(wx + .12, o * (wy + .72)), a - o * 1.72, 'chock', { rate: .4 })); this.holder = crew.add(kit, at(hub - 1.4, tip + .42), a - PI / 2, 'hold', {}); this.men = [this.swinger, ...this.chock, this.holder];
  }
  // since: [seconds since the swing, seconds since the chocks went], or null for not yet
  step(dt, swung, let_) {
    const { at, hub, tip, swinger: s } = this; if (swung === null) { const k = this.t += dt; s.mix = .08 + .08 * sin(k * 2); return; }
    if (swung < .34) { s.mix = min(1, swung / .2); return; } if (swung < .7) { s.mix = 1; return; } s.mix = null; this.path ||= this.back > 0 ? [at(hub + 2.6, 1.2), at(hub + 1.4, tip + 2.2), at(hub - .6, tip + 2.6)] : [at(hub - 1, 1.3), at(hub - 1, tip + 2.4)]; if (stroll(s, this.path, 1.7, dt)) { s.clip = let_ === null ? 'easy' : 'wave'; this.look(s, dt); }
    if (let_ !== null) { this.wedges.forEach((g, i) => { const m = this.chock[i]; g.position.x += (m.e - g.position.x) * min(1, dt * 6); g.position.z += (-m.n - g.position.z) * min(1, dt * 6); if (let_ > 4) g.visible = false; }); this.chock.forEach((m, i) => { const o = i ? 1 : -1; m.rate = .8; if (stroll(m, [at(hub + .9, o * 2.3), at(hub + 1.3, o * (tip + 1.7)), at(hub - .3, o * (tip + 2.4))], 3.1, dt)) { m.clip = i ? 'wave' : 'watch'; this.look(m, dt); } }); if (stroll(this.holder, [at(hub - 2.2, tip + 1.6), at(hub - 3, tip + 3)], 1.6, dt)) { this.holder.clip = 'watch'; this.look(this.holder, dt); } }
  }
  end() { for (const g of this.wedges) { g.traverse(o => o.isMesh && o.geometry.dispose()); g.removeFromParent(); } }
  look(m, dt) { const a = atan2(this.p.pos[1] - m.e, this.p.pos[0] - m.n) - m.face; m.face += atan2(sin(a), cos(a)) * min(1, dt * 4); }
}

// ---------- one field ----------
class Field {
  constructor(name, w) {
    const P = PLAN[name], [N, E] = FIELDS[name], g = this.group = new THREE.Group(); Object.assign(this, { name, w, P, at: [N, E], smoke: [], made: -1, shops: [] }); this.crew = new Crew(g, w.env, shades(w)); const chimneys = [];
    const rope = new Shop(), lay = (list, fine) => { const s = new Shop(); if (fine) s.fine = fine; for (const [f, n, e, turn] of list) { const h = w.ground(N + n, E + e), before = chimneys.length; s.item(N + n, E + e); if (fine) fine.item(N + n, E + e); s.at(E + e, h, -(N + n), turn); f(s); for (const c of chimneys.slice(before)) this.smoke.push(V(...c).applyMatrix4(s.m)); chimneys.length = before; } s.close(); fine?.close(); s.items.forEach(q => q.h = w.ground(q.n, q.e)); return s; }, show = (s, near) => { const G = new THREE.Group(); G.near = near; for (const m of s.meshes(w.env)) { m.geometry.computeBoundingSphere(); G.add(m); } g.add(G); s.group = G; this.shops.push(s); return G; };
    const all = P.big(chimneys), mess = all.find(q => q[4]), big = lay(all.filter(q => q !== mess), rope), small = lay([...COMMON(P.wing), ...P.small()]); for (const q of rope.items) q.h = w.ground(q.n, q.e); this.big = show(big); if (mess) { this.hut = show(lay([mess])); this.big.add(this.hut); this.mess = { n: N + mess[1], e: E + mess[2], turn: mess[3], ...mess[4] }; } this.small = show(small, 2600); this.ropes = show(rope, 700); this.wood = TREES[name]().map(([n, e, h, t]) => [N + n, E + e, h, t]); this.trees = trees(this.wood, w.ground, w.low); this.big.add(this.trees); this.small.traverse(o => o.castShadow = true);
    // paths and worn ground, each cut into pieces that lie on the slope
    const flat = (k, list, cell = 6) => { const m = drape(list.map(([n, e, t, l, d, s = 1]) => [N + n, E + e, t, l, d, s]), painted(k), .06, cell); m.receiveShadow = true; m.renderOrder = -2; m.frustumCulled = true; m.geometry.computeBoundingSphere(); g.add(m); this.lying.push(m); }; this.lying = []; const road = (a, b, w) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 9), t = atan2(b[0] - a[0], b[1] - a[1]); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * (i + .5) / n, a[1] + (b[1] - a[1]) * (i + .5) / n, t + PI / 2, w, L / n + .3]); };
    flat('worn', [...[-300, -180, -60, 60, 180, 300].map(e => [146, e, 0, 150, 46]), [118, -200, .1, 160, 40]], 8); flat('apron', [...[-205, -150, -95, -40, 15, 62].map((e, i) => [188 + i % 2 * 2, e, (hash(i, 3) - .5) * .12, 74, 34, .95]), [248, -150, 0, 90, 26], [250, -70, 0, 70, 24]], 6); flat('road', [...road([237, -250], [237, 96], 5.4), ...road([237, 96], [272, 142], 4.6), ...road([237, -250], [300, -420], 5), ...road([192, 74], [237, 74], 4.6)]); flat('floor', P.big([]).filter(q => /Shed|bessonneau|tent/.test(q[0])).map(([f, n, e]) => /tent/.test(f) ? [n, e, 0, 16, 16.4] : /wood/.test(f) ? [n, e, 0, 19.4, 21.4] : [n, e, 0, 20.6, 25.2]), 4);
    // the sock on its pole
    const sock = this.sock = new THREE.Group(); let at = sock; for (let i = 0; i < 6; i++) { const r = .46 - i * .055, c = new THREE.Mesh(new THREE.CylinderGeometry(r - .055, r, .62, 14, 1, true).rotateZ(-PI / 2).translate(.31, 0, 0), sockCloth(i)); const j = new THREE.Group(); j.add(c); j.position.x = i ? .6 : 0; at.add(j); at = j; } sock.position.set(E + 82, w.ground(N + 186, E + 82) + 8.8, -(N + 186)); this.small.add(sock);
    this.people();
    // a tender on its rounds: along the road behind the sheds, round the end and back past the noses of the hangars
    if (!w.low) { const d = this.van = driven(name === 'filescamp' ? 'crossley' : 'german', {}, w.env); d.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.small.add(d); this.route = { leg: 0, n: N + 237, e: E - 150, face: PI / 2, wait: 6, path: [[237, 66, 0], [230, 74, 0], [198, 74, 0], [191.6, 66, 9], [191.6, -196, 7], [198, -205, 0], [230, -205, 0], [237, -196, 0], [237, -110, 16]].map(([n, e, t]) => [N + n, E + e, t]) }; }
  }
  // Those who are at work whatever happens. What they do is typical, not recorded
  people() {
    const { crew: c, at: [N, E], P: { kit, chief }, w } = this, put = (n, e, face, clip, o) => c.add(kit, [N + n, E + e], face, clip, o), out = PI; this.walkers = [];
    // two riggers smooth the cloth of the wing from either side: along it, away from its middle, and how tall, since it is thicker near the nose
    for (const [x, z, face, tall] of [[-1.7, .85, 0, 1], [.35, -.95, PI, 1.022]]) { const [n, e, a] = WING; put(n + x * sin(a) - z * cos(a), e + x * cos(a) + z * sin(a), face - a, 'smooth', { tall, by: [N + n, E + e] }); }
 put(192.7, -186.2, .1, 'kneel'); put(196.2, -101.2, -PI / 2, 'work'); put(184.6, -109.2, .4, 'high'); put(214.9, -132, PI, 'work'); put(216, -75.4, -PI / 2, 'work'); put(207, -127, PI / 2, 'high');
    for (const [n, e, a, k] of [[197.6, -13.4, out, 'sit'], [197.6, -14.6, out + .3, 'sit'], [195, -13, .4, 'easy'], [247.4, -182.6, -PI / 2, 'work'], [247.2, -180.4, PI, 'watch']]) put(n, e, a, k, k === 'sit' ? { lift: .0 } : {}); if (w.low) return;
    for (const [n, e, a, k] of kit === 'british_mechanic' ? [[257.2, -84, out, 'sit'], [257.5, -82.2, out + .2, 'sit'], [255, -76.4, .2, 'easy'], [255.2, -78.6, .6, 'watch'], [189.5, -34, 1.9, 'watch'], [188.6, -32.4, -1.4, 'easy']] : [[189.2, -60, out, 'sit'], [189.5, -57.8, out - .2, 'sit'], [185.2, -62, PI * 1.5, 'work'], [187.3, -64, 1.9, 'watch'], [189, -34, 1.9, 'watch'], [188, -32.4, -1.4, 'easy']]) c.add(chief, [N + n, E + e], a, k, { rate: .4 });
    const walk = (path, o = {}) => { const p = path.map(([n, e, t, k]) => [N + n, E + e, t, k]), m = c.add(kit, p[0], 0, 'walk', o); m.leg = 1; this.walkers.push([m, p, 1.25 + hash(this.walkers.length, 6) * .3]); };
    walk([[197.4, -191, 5, 'kneel'], [186, -146, 0], [184.4, -140.8, 12, 'work'], [190, -160, 0]]); walk([[199, -146, 4, 'kneel'], [188, -121, 0], [184.6, -111.6, 9, 'work'], [189, -130, 0]]); walk([[204, -88, 8, 'work'], [189, -88, 0], [188.5, -52, 6, 'watch'], [196, -57, 7, 'work'], [196, -84, 0]]); walk([[242, -160, 6, 'work'], [240, -106, 0], [224, -104, 0], [200, -102, 8, 'work'], [224, -102.6, 0], [240, -120, 0]]); walk([[252, -112, 5, 'stand'], [239, -100, 0], [239, -58, 0], [226, -58, 0], [201, -56.6, 9, 'work'], [226, -59, 0], [240, -80, 0]]); walk([[210, -40, 11, 'work'], [195, -38, 0], [194, 2, 7, 'easy'], [205, 10, 9, 'work'], [195, -6, 0]]); walk([[241, 20, 4, 'stand'], [241, -90, 3, 'stand']]); walk([[260, 40, 5, 'easy'], [241, 30, 0], [226, 38, 0], [200, 38, 8, 'work'], [226, 39.4, 0]]);
  }
  // planes: those parked in front, each { pos, psi, look3d, ... }; me: the player's own, if they are starting here
  attend(planes, me) {
    this.leave(); const { crew: c, P: { kit } } = this; this.line = planes.map((p, i) => { p.way = p.psi || PI; const f = [cos(p.way), sin(p.way)], at = (x, y) => [p.pos[0] + f[0] * x - f[1] * y, p.pos[1] + f[1] * x + f[0] * y]; const hub = hubOf(p), q = { p, hub, at, t: -14 - i * 34, men: [] }; q.idle = i % 4 === 0 ? [[hub - .7, 1.15, -PI / 2, 'work'], [hub - .5, -1.2, PI / 2, 'high'], [-4.6, 1.5, -PI / 2, 'watch']] : i % 4 === 1 ? [[hub - 1.2, 2.2, PI / 2 - 3.6, 'kneel'], [-1.2, 1.1, -PI / 2, 'work']] : i % 4 === 2 ? [[hub + .9, .2, PI, 'high'], [-.6, -1.15, PI / 2, 'work'], [hub + .3, 3.4, PI + .4, 'watch']] : [[-4.4, -1, PI / 2, 'work'], [hub - .9, 1.3, -PI / 2, 'work']]; q.men = q.idle.map(([x, y, a, k]) => c.add(kit, at(x, y), p.way + a, k)); return q; });
    this.dark = []; for (const q of this.line) q.p.look3d.group.traverse(o => o.isMesh && o.castShadow && this.dark.push(o)); if (me) this.mine = new Start(c, kit, me, hubOf(me), this.w, { own: true, tip: me.t.b / 2 }); this.extra = [...this.line.flatMap(q => q.men), ...(this.mine?.men || [])]; if (this.mine) c.ready([kit], ['wave', 'swing', 'walk', 'easy', 'watch', 'kneel', 'hold']);
  }
  leave() { for (const o of this.dark || []) o.castShadow = true; this.dark = null; const gone = new Set(this.extra || []); for (const q of this.line || []) { q.start?.men.forEach(m => gone.add(m)); q.start?.end(); } this.mine?.end(); this.crew.men = this.crew.men.filter(m => !gone.has(m)); this.line = []; this.mine = null; this.extra = []; }
  // One of the parked aircraft has its engine run up: the drill, half a minute of running, then quiet
  run(q, dt) {
    const p = q.p; q.t += dt; if (q.t < 0) return; if (!q.start) { q.men.forEach(m => m.on = false); q.start = new Start(this.crew, this.P.kit, p, q.hub, this.w, { tip: p.t.b / 2 }); q.prop = 0; } const t = q.t - 4, S = q.start; S.step(dt, t > 0 ? t : null, null); let to = 0; if (t > .16 && t < .34) p.rpm = 90; if (t > .34) { to = t < 9 ? 420 : t < 17 ? 1050 : t < 24 ? 600 : t < 26 ? 420 : 0; if (!q.lit) { q.lit = 1; p.rpm = 260; this.puff(p, q.hub, 9); } p.throttle = to > 700 ? .9 : .2; p.rpm += (to - p.rpm) * min(1, dt * (to ? 1.6 : .9)); if (p.rpm < 4) p.rpm = 0; }
    if (p.rpm) this.w.place(p, dt); if (t > 34) { S.men.forEach(m => { m.on = false; }); this.crew.men = this.crew.men.filter(m => !S.men.includes(m)); q.men.forEach(m => m.on = true); S.end(); q.start = null; q.lit = 0; q.t = -70 - hash(p.pos[1], Math.floor(this.clock || 0)) * 60; p.rpm = 0; }
  }
  puff(p, hub, n) { const f = [cos(p.way ?? p.psi), sin(p.way ?? p.psi)], h = -p.pos[2]; for (let i = 0; i < n; i++) this.w.fx.add(V(p.pos[1] + f[1] * (hub - .6) + (hash(i, 1) - .5) * 1.4, h + .1 + hash(i, 2) * .5, -(p.pos[0] + f[0] * (hub - .6)) + (hash(i, 3) - .5) * 1.4), 0xb4b7ba, { size: .25, grow: 1.5, life: 1.2 + hash(i, 4) * 1.2, alpha: .5, vel: [-f[1] * 3.4, .5, f[0] * 3.4], drag: 1.4 }); }
  // Set everything on the ground again once finer ground has come in
  settle(made) {
    if (made === this.made) return; this.made = made; for (const s of this.shops) { const by = {}; for (const m of s.group.children) if (m.isMesh && m.name) by[m.name] = m.geometry.attributes.position; const touched = new Set(); for (const q of s.items) { const h = this.w.ground(q.n, q.e), d = h - q.h; if (Math.abs(d) < .03) continue; q.h = h; for (const k in q.to) { const a = by[k]; for (let i = (q.from[k] || 0) + 1; i < q.to[k]; i += 3) a.array[i] += d; touched.add(a); } } for (const a of touched) a.needsUpdate = true; }
    for (const I of this.trees.children) I.userData.put(); for (const m of this.lying) { const a = m.geometry.attributes.position, y = a.array; for (let i = 1; i < y.length; i += 3) y[i] = this.w.ground(-y[i + 1], y[i - 1]) + m.userData.lift; a.needsUpdate = true; }
  }
  step(dt, { hush = false } = {}) {
    const { w, w: { cam, fx } } = this, d = hypot(cam.position.x - this.at[1], cam.position.y - 100, -cam.position.z - this.at[0]); this.clock = (this.clock || 0) + dt; this.group.visible = d < 15000; this.small.visible = d < 2600; this.ropes.visible = d < 900; this.crew.group.visible = !hush && d < 1300; if (d > 2600) return;
    const wind = w.wind(), speed = hypot(...wind), to = speed > .3 ? atan2(wind[1], wind[0]) : 1.9, lift = min(1, speed / 7); this.sock.rotation.y = PI / 2 - to + sin(this.clock * .7) * .16; let j = this.sock.children[0]; for (let i = 0; j; i++, j = j.children.find(o => o.isGroup)) { j.rotation.z = -(1 - lift) * (i ? .16 : .42) + sin(this.clock * 3.1 - i * .9) * .05; j.rotation.y = sin(this.clock * 2.3 - i * .8) * .05; }
    if (dt && d < 1500 && (this.next = (this.next || 0) - dt) < 0) { this.next = .28; for (const p of this.smoke) if (Math.random() < .5) fx.add(p.clone(), 0x8f8f8c, { size: .22, grow: .75, life: 5 + Math.random() * 4, alpha: .2, vel: [wind[1] * .6 + .5, 1.1, -wind[0] * .6 - .2], drag: .15, lift: .15 }); }
    if (this.van && dt) { const r = this.route, was = [r.n, r.e]; if (r.wait > 0) r.wait -= dt; else { const t = r.path[r.leg], a = atan2(t[1] - r.e, t[0] - r.n), q = atan2(sin(a - r.face), cos(a - r.face)); r.v = min(4.4, (r.v || 0) + dt * 1.2); r.face += max(-dt * .75, min(dt * .75, q)); r.n += cos(r.face) * r.v * dt; r.e += sin(r.face) * r.v * dt; if (hypot(t[0] - r.n, t[1] - r.e) < 3.2) { r.leg = (r.leg + 1) % r.path.length; if (t[2]) { r.wait = t[2]; r.v = 0; } } } this.van.roll(hypot(r.n - was[0], r.e - was[1])); } if (this.van) { const r = this.route, h = w.ground(r.n, r.e), a = w.ground(r.n + cos(r.face) * 1.7, r.e + sin(r.face) * 1.7), b = w.ground(r.n - cos(r.face) * 1.7, r.e - sin(r.face) * 1.7); this.van.position.set(r.e, (a + b) / 2, -r.n); this.van.rotation.set(atan2(a - b, 3.4), -r.face, 0, 'YXZ'); }
    if (hush) return; for (const [m, p, v] of this.walkers || []) stroll(m, p, v, dt, true); for (const q of this.line || []) this.run(q, dt);
    if (this.mine) { const M = this.mine, b = M.p.boot; M.step(dt, b ? (b.swung ? b.t - b.swung : null) : 9, b ? (b.let ? b.t - b.let : null) : 9); if (b?.lit && !M.lit) { M.lit = 1; this.puff(M.p, M.hub, 12); } if (!b && hypot(M.p.pos[0] - this.at[0], M.p.pos[1] - this.at[1]) > 1500) for (const m of M.men) m.on = false; } this.crew.draw(dt, cam, w.ground);
  }
}
const sockCloth = i => look['sock' + i % 2] ||= new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe6dfcc : 0xb8412a, side: THREE.DoubleSide, roughness: .95 });
const hubOf = p => { const o = p.look3d.props?.[0] || p.look3d.group; p.look3d.group.updateMatrixWorld(true); const v = o.getWorldPosition(V()), a = p.way ?? p.psi; return (-v.z - p.pos[0]) * cos(a) + (v.x - p.pos[1]) * sin(a); };

// All three fields. Each is built the first time you come near it
export class Airfields {
  // w: { scene, cam, fx, ground, wind(), env, place(aircraft, dt), low }
  constructor(w) { this.w = w; this.made = {}; this.tall = []; }
  near(n, e, R = 9000) { for (const [k, [a, b]] of Object.entries(FIELDS)) if (!this.made[k] && hypot(a - n, b - e) < R) { const f = this.made[k] = new Field(k, this.w); this.w.scene.add(f.group); this.list(); } }
  // What throws a long shadow: buildings, trees, lorries and the parked aircraft
  list() { this.tall = Object.values(this.made).flatMap(f => [f.big, f.small, ...f.line?.map(q => q.p.look3d.group) || []]); }
  begin() { for (const f of Object.values(this.made)) f.leave(); this.list(); }
  manned(n, e) { return Promise.all(Object.values(this.made).filter(f => hypot(f.at[0] - n, f.at[1] - e) < 2500).map(f => f.crew.manned())); }
  at(home) { this.near(...home, 10); return Object.values(this.made).find(f => f.at === home || f.at[0] === home[0] && f.at[1] === home[1]); }
  attend(home, planes, me) { this.at(home).attend(planes, me); this.list(); }
  // Engines running on the ground, for the sound
  engines() { return Object.values(this.made).flatMap(f => (f.line || []).filter(q => q.p.rpm > 160).map(q => q.p)); }
  // The buildings throw long shadows; the list only changes when a field is added
  casters(others) { if (others !== this.others || this.tall !== this.had) { this.others = others; this.had = this.tall; this.all = [...others, ...this.tall]; } return this.all; }
  step(dt, made, o) { for (const f of Object.values(this.made)) { const c = this.w.cam.position, d = hypot(c.x - f.at[1], -c.z - f.at[0]); if (d < 6000 && (f.due = (f.due ?? 0) - dt) <= 0) { f.due = .6; f.settle(made); } f.step(dt, o); } }
}
