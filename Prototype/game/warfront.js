// The front line as you see it from the air: guns flashing, shells landing, smoke drifting, gun pits, men in the trenches,
// wagons on the roads, winches under the balloons. What fires and when comes from batteries.js and flak.js.
import { PICTURES } from './soil.js';
import * as THREE from 'three';
import { AIR } from './sky.js';
import { SOFT } from './veil.js';
import { front, gap, ground, hash, WORKS, works, TOWNS, FL, drowned, dryland, beach } from './country.js';
import { BATTERIES, POSTS, KITES, Barrage, barrel, dayOf } from './batteries.js';
const R = (a = 1) => (Math.random() - .5) * 2 * a, V3 = THREE.Vector3;

// Smoke that the graphics card moves by itself: each puff is written once, when it is born, so thousands cost nothing to keep
class Smoke {
  constructor(scene, map, sun, sky, max) {
    this.sky = sky; this.max = max; this.next = 0; this.t = 0; this.from = max; this.to = 0; const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.data = new Float32Array(max * 20); this.data.fill(0); for (let i = 0; i < max; i++) { this.data[i * 20 + 3] = -1e6; this.data[i * 20 + 7] = 1; } this.buf = new THREE.InstancedInterleavedBuffer(this.data, 20).setUsage(THREE.DynamicDrawUsage); ['a', 'b', 'c', 'd', 'e'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); g.instanceCount = max;
    const m = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: map }, sun: { value: sun }, wx: { value: sky.wxv }, thick: sky.shared.thick, now: { value: 0 }, wind: { value: new THREE.Vector2() }, px: { value: .001 } },
      // a: place, birth. b: velocity, life. c: colour, strength. d: size, growth, drag, lift. e: heat, how fast it cools, turn, kind (0 smoke, 1 flash, 2 a ball of fire that shows from far off)
      vertexShader: `attribute vec4 a, b, c, d, e; uniform float now, px; uniform vec2 wind; uniform vec3 sun; varying vec2 u, v; varying vec4 k; varying vec3 lit, ray; varying float hot, kind;
        void main() { float t = now - a.w, f = t / b.w; if (t < 0. || f >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float g = d.z, s = (1. - exp(-g * t)) / g; vec3 p = a.xyz + b.xyz * s + vec3(wind.x, 0., wind.y) * (t - s); p.y += d.w / g * (t - s); float size = d.x + d.y * (1. - exp(-t * 1.4 / max(1., b.w * .35))) * b.w * .5;
          vec4 w = viewMatrix * vec4(p, 1.); float far = length(w.xyz); kind = e.w; if (kind > .5) size = max(size, far * px * (kind > 1.5 ? 5. : 1.6)); float r = e.z + t * (fract(e.z * 7.) - .5) * .25, sn = sin(r), q = cos(r); w.xy += vec2(position.x * q - position.y * sn, position.x * sn + position.y * q) * size;
          ray = transpose(mat3(viewMatrix)) * w.xyz; gl_Position = projectionMatrix * w; u = position.xy; float n = floor(fract(e.z * 3.7) * 4.); v = (position.xy * .5 + .5 + vec2(mod(n, 2.), floor(n / 2.))) * .5; float near = min(1., far / (size * 1.6 + 1.)); k = vec4(c.rgb, c.a * min(1., t * 9. + .3) * pow(1. - f, .8) * near * near); hot = e.x * max(0., 1. - t / e.y);
          vec3 l = (viewMatrix * vec4(sun, 0.)).xyz; lit = vec3(l.x * q + l.y * sn, -l.x * sn + l.y * q, l.z); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 wx; uniform float thick; varying vec2 u, v; varying vec4 k; varying vec3 lit, ray; varying float hot, kind; ${AIR} ${SOFT}
        void main() { float f = clear(ray, cameraPosition.y, thick); if (kind > .5) { float r = length(u), g = max(0., 1. - r); g = g * g * (1. + 5. * smoothstep(.55, 1., g)); gl_FragColor = vec4(k.rgb * g * k.a * (.35 + .65 * f), 0.); return; }
          vec3 t = texture2D(map, v).rgb; float edge = 1. - clamp(k.a, 0., 1.), d = smoothstep(edge * .7, edge * .7 + .95, t.r) * min(1., k.a * 1.35) * smoothstep(1., .5, length(u) + (.5 - t.b) * .35); d = softly(d, u, k.a); if (d < .004) discard;
          float e = .008; vec3 n = normalize(vec3((texture2D(map, v - vec2(e, 0.)).g - texture2D(map, v + vec2(e, 0.)).g) * 2.4 + u.x * .55, (texture2D(map, v - vec2(0., e)).g - texture2D(map, v + vec2(0., e)).g) * 2.4 + u.y * .55, .7));
          float deep = texture2D(map, v + lit.xy * .05).r; vec3 col = k.rgb * (vec3(1.5, 1.34, 1.1) * max(0., dot(n, lit) * .7 + .3) * mix(1., .45, deep * smoothstep(-.2, .8, dot(-u, lit.xy) + .3)) + vec3(.75, .9, 1.1) * .42) * mix(.7, 1., t.g) * dimOf(wx);          // sunlight that wraps round, and the blue light of the sky in the shade
          col = mix(hazeAt(ray, wx), col, f); float core = hot * (.35 + t.b * 1.1) * t.r; vec3 fire = mix(vec3(.75, .09, .01), mix(vec3(1.7, .62, .1), vec3(2.6, 2., 1.1), smoothstep(.75, 1.25, core)), smoothstep(.12, .7, core)) * smoothstep(.04, .3, core); gl_FragColor = vec4(col * d * (1. - min(1., core * 1.3)) + fire * fire * 1.9 * d * (.3 + .7 * f), d * (1. - min(.85, core * .8))); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh); this.col = new THREE.Color();
  }
  add(x, y, z, color, o) {
    const i = this.next, D = this.data, q = i * 20, c = this.col.set(color), v = o.vel || [0, 0, 0]; this.next = (i + 1) % this.max; this.from = Math.min(this.from, i); this.to = Math.max(this.to, i);
    D[q] = x; D[q + 1] = y; D[q + 2] = z; D[q + 3] = this.t + (o.late || 0); D[q + 4] = v[0]; D[q + 5] = v[1]; D[q + 6] = v[2]; D[q + 7] = o.life; const b = o.bright || 1; D[q + 8] = c.r * b; D[q + 9] = c.g * b; D[q + 10] = c.b * b; D[q + 11] = o.alpha ?? .8; D[q + 12] = o.size; D[q + 13] = o.grow || 0; D[q + 14] = o.drag || .5; D[q + 15] = o.lift || 0; D[q + 16] = o.heat || 0; D[q + 17] = o.cool || 1; D[q + 18] = Math.random() * 6.3; D[q + 19] = o.flash || 0;
  }
  update(dt, wind, cam) { this.t += dt; this.mat.uniforms.now.value = this.t; this.mat.blendSrcAlpha = cam.position.y > this.sky.deck.x ? THREE.OneFactor : THREE.ZeroFactor;   // smoke leaves its cover in the picture's alpha, so that sky.js keeps the clouds behind it. From above them it leaves none: the clouds are in front
    this.mat.uniforms.wind.value.set(wind[1], -wind[0]); if (this.to >= this.from) { this.buf.addUpdateRange(this.from * 20, (this.to - this.from + 1) * 20); this.buf.needsUpdate = true; this.from = this.max; this.to = 0; } }          // three.js empties the list of ranges once it has sent them
  clear() { for (let i = 0; i < this.max; i++) this.data[i * 20 + 3] = -1e6; this.from = 0; this.to = this.max - 1; }
}

// ---------- shapes, each one mesh with its own colours ----------
const paint = new THREE.Color(), BANK = 0x5c5342, FLOOR = 0x37302a;
function forge(parts) {
  const P = [], N = [], C = [], E = []; for (const [g, color, at = [0, 0, 0], turn = [0, 0, 0]] of parts) { const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(new THREE.Matrix4().compose(new V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new V3(1, 1, 1))); paint.set(color); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(paint.r, paint.g, paint.b); E.push(color === BANK || color === FLOOR ? 1 : 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('earth', new THREE.Float32BufferAttribute(E, 1)); return g;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), rod = (r, h, n = 8, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), wheel = (r, w = .12) => new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2);
// Everything faces -z. Sizes are of the usual types: 18-pounder and 7.7 cm field guns, 6-inch and 15 cm howitzers
// A bank of thrown-up earth, open at the back
const bank = (r, h) => { const g = new THREE.TorusGeometry(r + h * .5, h, 8, 40, 4.9), p = g.attributes.position; g.rotateX(-Math.PI / 2); g.rotateY(-.877); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z) || 1, out = q - r - h * .5, w = Math.atan2(z, x), k = 1 + (Math.sin(w * 5 + r) * .5 + Math.sin(w * 11 + 2) * .3 + (hash(Math.round(x * 9), Math.round(z * 9)) - .5) * .35) * .22, s = q > r + h * .5 ? 2.7 : 1.1; p.setXYZ(i, x / q * (r + h * .5 + out * s * k), y * k * .95 - .1, z / q * (r + h * .5 + out * s * k)); } g.computeVertexNormals(); return g; };
// Two courses of filled sandbags along the inside of the bank
const bags = r => [0, 1].flatMap(row => { const n = Math.floor(4.6 * r / .66); return Array.from({ length: n }, (_, i) => { const a = -.72 + (i + row * .5) / n * 4.6, k = hash(i, row + r); return [new THREE.SphereGeometry(.5, 6, 4).scale(.74, .34, .42), [0x7d7053, 0x6f6549, 0x8a7c5e][Math.floor(k * 3)], [Math.cos(a) * (r + .12 + row * .1), .5 + row * .27 + k * .05, -Math.sin(a) * (r + .12 + row * .1)], [0, a + Math.PI / 2 + (k - .5) * .3, (k - .5) * .2]]; }); });
const pit = r => [[bank(r, .8), BANK], [new THREE.CylinderGeometry(r + .3, r + .5, 1.2, 20), FLOOR, [0, -.42, 0]], [box(1.6, .5, .8), 0x5f5a48, [r * .5, .3, r * .55]], [box(.9, .35, .7), 0x85754f, [-r * .55, .22, r * .4]]];
const SHAPES = {
  fieldbags: () => forge(bags(3.6)), heavybags: () => forge(bags(5)), flakbags: () => forge(bags(5)),
  field: c => forge([...pit(3.6), [wheel(.67), 0x4a3a28, [-.76, .67, 0]], [wheel(.67), 0x4a3a28, [.76, .67, 0]], [box(1.5, .95, .06), c, [0, 1, -.3]], [rod(.1, 2.4, 8, .075), c, [0, 1.35, -1.1], [-Math.PI / 2 + .28, 0, 0]], [box(.2, .16, 2.3), c, [0, .4, 1.25], [.2, 0, 0]]]),
  heavy: c => forge([...pit(5), [wheel(.8, .28), 0x4a3a28, [-.95, .8, 0]], [wheel(.8, .28), 0x4a3a28, [.95, .8, 0]], [rod(.26, 2.6, 10, .2), c, [0, 2, -.75], [-Math.PI / 2 + .7, 0, 0]], [box(.9, .5, 3.4), c, [0, .7, 1.3], [.16, 0, 0]], [box(.7, .7, .9), c, [0, 1.35, .1]]]),
  flak: c => forge([[box(2, .16, 5.4), c, [0, 1, 0]], ...[-1.7, 1.7].flatMap(z => [-.95, .95].map(x => [wheel(.5, .2), 0x26231f, [x, .5, z]])), [box(1.9, 1.1, 1), c, [0, 1.6, -2.1]], [rod(.3, .9), 0x4c4d42, [0, 1.5, .9]], [rod(.11, 2.6, 8, .08), 0x4c4d42, [0, 2.75, .35], [-.55, 0, 0]], [bank(5, .7), BANK]]),
  winch: c => forge([[box(2.1, .2, 5.6), c, [0, 1, 0]], ...[-1.8, 1.8].flatMap(z => [-1, 1].map(x => [wheel(.52, .22), 0x26231f, [x, .52, z]])), [box(2, 1.3, 1.3), c, [0, 1.7, -2.1]], [wheel(.62, 1.1), 0x5a5348, [0, 1.7, .6]], [box(1.6, .5, 1), 0x4c4a40, [0, 1.35, 1.9]]]),
  man: c => forge([[box(.17, .8, .2), c, [-.11, .4, 0]], [box(.17, .8, .2), c, [.11, .4, 0]], [box(.44, .62, .25), c, [0, 1.1, 0]], [box(.12, .6, .15), c, [-.29, 1.1, -.08], [.4, 0, 0]], [box(.12, .6, .15), c, [.29, 1.1, -.08], [.4, 0, 0]], [new THREE.SphereGeometry(.12, 6, 5), 0xb98a6c, [0, 1.54, 0]]]),
  bowl: () => forge([[new THREE.CylinderGeometry(.08, .22, .1, 9), 0x5b5a3c, [0, 1.65, 0]], [new THREE.CylinderGeometry(.22, .22, .02, 9), 0x5b5a3c, [0, 1.6, 0]]]),
  pot: () => forge([[new THREE.SphereGeometry(.17, 8, 5, 0, 6.3, 0, 1.75), 0x4a5048, [0, 1.55, 0]]]),
};
const COAT = { A: 0x625c44, C: 0x5b5f58 }, STEEL = { A: 0x50523f, C: 0x50565a }, FULL = 9000, MEN = 1500;

// Thrown-up earth takes its grain and lumps from the ground pictures of soil.js
function earthy(m) {
  const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before.call(m, s, r); Object.assign(s.uniforms, PICTURES);
    s.vertexShader = 'attribute float earth; varying float vEarth; varying vec3 vOnMap;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vEarth = earth; { vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vOnMap = (modelMatrix * w).xyz; }');
    s.fragmentShader = 'precision highp sampler2DArray; uniform highp sampler2DArray skin, grain; varying float vEarth; varying vec3 vOnMap;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 lump = vec2(0.); if (vEarth > .5) { vec2 p = vOnMap.xz + vOnMap.y * .6; vec3 a = texture(grain, vec3(p / 2.7, 4.)).rgb, b = texture(grain, vec3(p.yx / 9.1, 8.)).rgb; diffuseColor.rgb *= max(1. + (a * 2. - 1.) * 1.1 + (b * 2. - 1.) * .9, .15); lump = texture(skin, vec3(p / 2.7, 4.)).rg * 2. - 1.; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vEarth > .5) normal = normalize(normal + (viewMatrix * vec4(lump.x, 0., -lump.y, 0.)).xyz * .9);'); };
  m.customProgramCacheKey = () => 'earthy'; return m;
}

export class Warfront {
  constructor(scene, fx, sun, sky, low) {
    this.scene = scene; this.fx = fx; this.low = low; this.smoke = new Smoke(scene, fx.mesh.material.uniforms.map.value, sun, sky, low ? 1800 : 9000); this.mat = earthy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide })); this.O = new THREE.Object3D(); this.shape = {}; this.jobs = []; this.at = null; this.crowd = null; this.made = -1; this.job = [0, 0]; this.chutes = []; this.todo = []; this.heard = () => {}; this.loud = 0; this.hush = 0;
    const silk = new THREE.SphereGeometry(3.6, 14, 6, 0, 6.3, 0, 1.35); silk.scale(1, .8, 1); this.silk = forge([[silk, 0xd9d3bf, [0, 6.6, 0]], ...Array.from({ length: 8 }, (_, i) => [rod(.015, 7.4, 3), 0x8f8973, [Math.cos(i * .785) * 1.75, 3.95, Math.sin(i * .785) * 1.75], [Math.sin(i * .785) * .47, 0, -Math.cos(i * .785) * .47]])]);
    // The guns and banks are put up while the first pictures are drawn. This stands for them before that, with nothing to show, so that their program is built in time
    const first = new THREE.InstancedMesh(this.silk, this.mat, 1); first.count = 0; first.frustumCulled = false; scene.add(first);
    // and this one for the men who jump from a burning balloon: they are drawn one by one, which takes a program of its own
    const jump = new THREE.Mesh(this.silk.clone(), this.mat); jump.geometry.setDrawRange(0, 0); jump.frustumCulled = false; scene.add(jump);
  }
  mesh(kind, color, list, place, home) { const I = new THREE.InstancedMesh(this.shape[kind + color] ||= SHAPES[kind](color), this.mat, Math.max(1, list.length)); I.count = list.length; I.frustumCulled = false; const j = { I, list, place }; home.group.add(I); home.jobs.push(j); home.fresh.push(j); return I; }
  // Puts everything new in its place, stopping for breath so that no picture has to wait
  *settle(home) { for (const j of home.fresh) for (let i = 0; i < j.list.length; i++) { this.set(j, i); if (i % 24 === 23) yield; } home.fresh = []; }
  work(ms) { const t0 = performance.now(); while (this.todo.length) { if (this.todo[0].next().done) this.todo.shift(); if (performance.now() - t0 > ms) return; } }
  set(j, i) { const o = this.O; o.rotation.set(0, 0, 0); o.scale.setScalar(1); j.place(o, j.list[i]); o.updateMatrix(); j.I.setMatrixAt(i, o.matrix); }
  drop(home) { if (home) { this.scene.remove(home.group); home.group.traverse(o => o.isInstancedMesh && o.dispose()); } }
  begin(run) { const date = run.def?.date ?? run.story?.date; this.smoke.clear(); this.day = dayOf(date); this.barrage = new Barrage(date, f => f.k === 'gun' ? this.gun(f) : this.burst(f)); this.at = this.camp = null; this.todo = []; this.hot = false; for (const c of this.chutes.splice(0)) this.scene.remove(c.m); }
  // The balloons that hang over the front every day, apart from the ones a mission is about
  static kites(b, Balloon) { b.kites = KITES.filter(k => !b.balloons.some(q => Math.hypot(q.home[0] - k.n, q.home[1] - k.e) < 2500)).map(k => new Balloon(k.n, k.e, ground(k.n, k.e) + k.alt, k.side)); }

  // ---------- things standing on the ground ----------
  focus(n, e) { this.at = [n, e]; this.barrage.near(n, e); this.todo.push(this.dress(n, e)); }
  *dress(n, e) {
    const H = { group: new THREE.Group(), jobs: [], fresh: [] }, inn = b => Math.hypot(b.n - n, b.e - e) < (this.low ? 4000 : FULL);
    for (const side of ['A', 'C']) {
      const turn = side === 'A' ? -Math.PI / 2 : Math.PI / 2, put = (o, [a, b, t = 0]) => { o.position.set(b, ground(a, b), -a); o.rotation.y = turn + t; }, crews = [];
      for (const kind of ['field', 'heavy', 'flak']) { const list = (kind === 'flak' ? POSTS : BATTERIES).filter(b => b.side === side && b.kind === kind && inn(b)).flatMap(b => Array.from({ length: b.guns }, (_, g) => { const p = barrel(b, g); if (g % 2 === 0) for (let m = 0; m < 3; m++) crews.push([p[0] + (hash(g, m + b.n) - .5) * 5, p[1] + (hash(m, g + b.e) - .5) * 5, hash(m, b.id) * 6]); return [...p, (hash(g, b.id) - .5) * .3]; })); this.mesh(kind, STEEL[side], list, put, H); }
      this.mesh('winch', STEEL[side], KITES.filter(k => k.side === side && inn(k)).map(k => [k.n, k.e]), put, H); for (const k of KITES) if (k.side === side && inn(k)) for (let m = 0; m < 14; m++) crews.push([k.n + (hash(m, k.n) - .5) * 40, k.e + (hash(k.e, m) - .5) * 40, m]); this.mesh('man', COAT[side], crews, put, H);
    }
    yield;
    yield* this.settle(H); this.drop(this.still); this.still = H; this.scene.add(H.group); this.job = [0, 0]; this.made = -1;
  }
  // Men in the trenches, only round where you are
  muster(n, e) { this.camp = [n, e]; this.todo.push(this.line(n, e)); }
  *line(n, e) {
    const H = { group: new THREE.Group(), jobs: [], fresh: [] };
    if (Math.abs(gap(n, e)) < 2600) for (const side of ['A', 'C']) { const list = [], s = side === 'A' ? -1 : 1; for (const o of WORKS) { if (o * s < 0 || Math.abs(o) > 640) continue; const p = works(o, n - MEN, n + MEN); for (let i = 1; i < p.length; i++) { if (i % 60 === 0) yield; const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < L / 3; k++) { const q = hash(Math.round(a[0] * 7) + k, o); if (q > (Math.abs(o) < 100 ? .34 : .13)) continue; const t = hash(k + o, Math.round(a[0])); if (!dryland(...a, 6) || beach(...a)) continue; list.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (q * 40 % 1 - .5) * 2.4]); } } }
      const put = (o, [a, b, t]) => { o.position.set(b, ground(a, b), -a); o.rotation.y = -s * -Math.PI / 2 + t; }; this.mesh('man', COAT[side], list, put, H); this.mesh(side === 'A' ? 'bowl' : 'pot', 0, list, put, H); }
    // sandbags only near by: from farther off they are too small to see, and there are hundreds of pits
    for (const kind of ['field', 'heavy', 'flak']) this.mesh(kind + 'bags', 0, (kind === 'flak' ? POSTS : BATTERIES).filter(b => b.kind === kind && Math.hypot(b.n - n, b.e - e) < MEN).flatMap(b => Array.from({ length: b.guns }, (_, g) => [...barrel(b, g), (hash(g, b.id) - .5) * .3 + (b.side === 'A' ? -Math.PI / 2 : Math.PI / 2)])), (o, [a, b, t]) => { o.position.set(b, ground(a, b), -a); o.rotation.y = t; }, H);
    yield* this.settle(H); this.drop(this.crowd); this.crowd = H; this.scene.add(H.group); this.job = [0, 0]; this.made = -1;
  }
  // Finer ground arrives as you come down: set everything on it again, a little each frame
  refit(made, ms) {
    const all = [...(this.still?.jobs || []), ...(this.crowd?.jobs || [])]; if (this.job[0] === 0 && this.job[1] === 0) { if (made === this.made) return; this.made = made; } const t0 = performance.now(); let [q, i] = this.job; if (q >= all.length) { this.job = [0, 0]; return; }
    for (; q < all.length; q++, i = 0) { const j = all[q], from = i; for (; i < j.list.length; i++) { if (i % 32 === 31 && performance.now() - t0 > ms) break; this.set(j, i); } if (i > from) { j.I.instanceMatrix.addUpdateRange(from * 16, (i - from) * 16); j.I.instanceMatrix.needsUpdate = true; } if (i < j.list.length) { this.job = [q, i]; return; } } this.job = [0, 0];
  }

  // ---------- fire and smoke ----------
  gun({ b, g, heavy }) { const [n, e] = barrel(b, g), s = b.side === 'A' ? 1 : -1; this.muzzle(e + s * 2.5, ground(n, e) + 2, -n, [s * 9, 3, R(2)], heavy ? 1.7 : 1); this.loud = Math.min(1, this.loud + .02); }
  muzzle(x, y, z, v, k) { const S = this.smoke; S.add(x, y + 1, z, 0xffb861, { size: 7 * k, life: .13, flash: 1, alpha: 1, bright: 5 }); for (let i = 0; i < 2; i++) S.add(x, y, z, 0xc9c2b2, { size: 2 * k, grow: 1.6 * k, life: 5 + Math.random() * 5, vel: [v[0] * (1 + i * .7), v[1], v[2]], drag: 1.6, lift: .3, alpha: .7 }); }
  burst({ n, e, heavy, air, side }) {
    const y = ground(n, e), z = -n, S = this.smoke, k = heavy ? 1.9 : 1, d = this.eye ? Math.hypot(e - this.eye.x, y - this.eye.y, z - this.eye.z) : 9e3, many = d < 2500 ? 1 : .5; this.heard(d, e, y, z); this.loud = Math.min(1, this.loud + .012);
    if (air) { const h = y + 7 + Math.random() * 8; S.add(e, h, z, 0xffc26a, { size: 6, life: .1, flash: 1, alpha: 1, bright: 4 }); for (let i = 0; i < 3; i++) S.add(e + R(2), h + R(1), z + R(2), side === 'A' ? 0xdedad0 : 0xb9b3a2, { size: 3.4, grow: 1.4, life: 10 + Math.random() * 9, vel: [R(7), R(3) + .5, R(7)], drag: 1.8, alpha: .74 }); return; }
    S.add(e, y + 2, z, 0xff9a45, { size: 9 * k, life: .15, flash: 1, alpha: 1, bright: 4 }); const chalk = hash(Math.floor(n / 90), Math.floor(e / 90)) < .4, wet = drowned(n, e), soil = wet ? 0xc9d0cc : chalk && (!FL || FL.CHALK) ? 0x9a917d : 0x4a3b29;
    for (let i = 0; i < 9 * many; i++) { const a = Math.random() * 6.3, w = (1.5 + Math.random() * 4) * k, up = (9 + Math.random() * 17) * Math.sqrt(k); S.add(e + R(1), y + .5, z + R(1), i % 3 || wet ? soil : 0x2a231c, { size: 1.5 * k, grow: 2.8 * k, life: 2 + Math.random() * 1.6 * k, vel: [Math.cos(a) * w, up, Math.sin(a) * w], drag: .7, lift: -9.5, alpha: .95 }); }
    // the cloud that stays: a dark foot, torn along by the wind and paler as it thins. Far off, fewer and larger puffs
    for (let i = 0, N = (heavy ? 11 : 7) * (many < 1 ? .7 : 1); i < N; i++) { const h = i / N; S.add(e + R(3.5 * k), y + 2 + h * 17 * k, z + R(3.5 * k), heavy && !wet ? [0x3b352e, 0x4b443b, 0x5f574b][i % 3] : i % 3 ? soil : 0x9b9282, { size: (2.2 + Math.random() * 2.6) * k, grow: (1 + Math.random() * 1.1) * k, life: 9 + Math.random() * 17, vel: [R(5 + h * 4), 3 + h * 15 * k + R(2), R(5 + h * 4)], drag: .75, lift: .7 + h * .6, alpha: .6 + Math.random() * .24 }); }
  }
  // What flak.js reports
  event(e) {
    if (e.kind === 'aagun') { const [n, x] = e.at; this.muzzle(x, ground(n, x) + 3.5, -n, [R(2), 9, R(2)], .8); } else if (e.kind === 'mg') { const [n, x, d] = e.at; this.smoke.add(x, -d + .4, -n, 0xffb861, { size: 1.6, life: .08, flash: 1, alpha: 1, bright: 4 }); }
    else if (e.kind === 'onions') { const v = e.v, p = e.at; this.smoke.add(p[1], -p[2], -p[0], 0xffa23c, { size: 3.2, life: 4.8, vel: [v[1], -v[2], -v[0]], drag: .012, lift: -9.8, flash: 2, alpha: 1, bright: 2.6 }); this.smoke.add(p[1], -p[2], -p[0], 0xfff0c0, { size: .9, life: 4.8, vel: [v[1], -v[2], -v[0]], drag: .012, lift: -9.8, flash: 1, alpha: 1, bright: 7 }); }
    else if (e.kind === 'balloon' && e.q.burning > 0 && !e.q.jumped && !e.q.free) { e.q.jumped = true; const p = e.q.pos; for (let i = 0; i < 2; i++) { const m = new THREE.Group(); m.add(new THREE.Mesh(this.silk, this.mat), new THREE.Mesh(this.shape['man' + COAT[e.q.side]] ||= SHAPES.man(COAT[e.q.side]), this.mat)); m.position.set(p[1] + R(5), -p[2] - 22 - i * 16, -p[0] + R(5)); m.scale.set(.15, 1, .15); this.scene.add(m); this.chutes.push({ m, t: -i * .7, sway: Math.random() * 6 }); } }
  }
  update(dt, cam, wind, made = this.made, ms = .5) {
    if (!this.barrage) return; this.eye = cam.position; const n = -cam.position.z, e = cam.position.x; if (!this.at || Math.hypot(this.at[0] - n, this.at[1] - e) > 3500) this.focus(n, e); if (!this.low && (!this.camp || Math.hypot(this.camp[0] - n, this.camp[1] - e) > 700) && cam.position.y - ground(n, e) < 900) this.muster(n, e); this.work(this.hot ? ms : 1e4); if (this.crowd) this.crowd.group.visible = cam.position.y - ground(n, e) < 900; this.refit(made, ms);
    if (!this.hot) { this.hot = true; for (let t = 0; t < 90; t += .25) { this.smoke.t += .25; this.barrage.step(.25); } }          // the guns have been at it since before you came
    if (dt) { this.barrage.step(dt); this.loud *= Math.exp(-dt * .5); this.hush -= dt;
      for (const c of this.chutes) { c.t += dt; const p = c.m.position, open = Math.min(1, Math.max(.15, (c.t - .8) / 1.2)), g = ground(-p.z, p.x); c.m.scale.set(open, 1, open); c.m.children[1].scale.x = c.m.children[1].scale.z = 1 / open; if (p.y > g) { p.y = Math.max(g, p.y - (open < .9 ? 16 : 5.5) * dt); p.x += wind[1] * dt; p.z -= wind[0] * dt; c.m.rotation.set(Math.sin(c.t * 1.3 + c.sway) * .12, c.sway, Math.cos(c.t * 1.1 + c.sway) * .12); } else { c.m.children[0].visible = false; c.m.rotation.x = c.m.rotation.z = 0; } }
      // a pall of dust and smoke that never quite clears
      this.pall = (this.pall ?? 0) - dt; if (this.pall < 0) { const heavy = this.day === 40; this.pall = heavy ? .5 : 1.6; const a = n + R(6000), b = front(a) + R(900); this.smoke.add(b, ground(a, b) + 45, -a, heavy ? 0x8d867a : 0xa39c8c, { size: 110 + Math.random() * 90, grow: .8, life: 70, alpha: .13, vel: [0, .4, 0], drag: .3 }); } }
    this.smoke.update(dt, wind, cam); this.smoke.mat.uniforms.px.value = Math.tan(cam.fov * Math.PI / 360) / 540;
  }
  // Test aid: let the guns fire for a while before the picture is taken
  warm(secs, cam, wind, also = () => {}) { for (let t = 0; t < secs; t += .1) also(.1), this.update(.1, cam, wind, this.made, 50); }
}
