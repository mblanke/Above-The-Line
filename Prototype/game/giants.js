// Draws the night raids: airships with a real skeleton that show their fire through the cloth, searchlight beams, exhaust flames, gun flashes and burning houses.
// Rules are in raiders.js. Everything that shines by itself keeps out of the haze (fog: false) and leaves alpha alone, because the clouds read smoke from it.
import * as THREE from 'three';
import { girth } from './raiders.js';
import { drowned, ground } from './country.js';
import { splash } from './flanders/splash.js';
import { canvas } from './models.js';
import { air } from './sim.js';

const P3 = (p, v = new THREE.Vector3()) => v.set(p[1], -p[2], -p[0]), R = (a = 1) => (Math.random() - .5) * 2 * a, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), COS = Math.cos(.021 * 1.15);
const ADD = { transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// Paint, sides and frames of each ship. sides: how many lengthwise girders. The black belly of L 31 and the lettering are ESTIMATES of what is usual for her class
const LOOKS = { sl11: { sides: 20, frame: 9.9, cloth: 0xc6bfa6, dark: 0, name: 'S.L.11', at: [24, 46] }, l31: { sides: 25, frame: 10, cloth: 0xaeada2, dark: 1, name: 'L31', at: [30, 62] } };

const NOISE = /* glsl */`float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
  float fb(vec2 p) { return ns(p) * .55 + ns(p * 2.3) * .28 + ns(p * 5.1) * .17; }`;
// How far outside the burnt hole a place is, in metres; less than nothing where the cloth has gone. Fire climbs, so the back of the ship goes first
const BURN = /* glsl */`uniform vec4 fire; uniform float clock; varying float vS, vA; ${NOISE}
  float hole(float s, float up) { return fire.w <= 0. ? 1e3 : abs(s - fire.x) - fire.y + (fb(vec2(s * .16, vA * 3.)) - .5) * 15. + (1. - up) * 5. * smoothstep(0., 12., fire.y); }`;
const VERT = /* glsl */`attribute float st, an; varying float vS, vA; uniform float squash, sagging; uniform vec4 fire;`;
// A broken back: both ends lag behind the part that burns
const BEND = /* glsl */`vS = st; vA = an; { float d = (st - fire.x) / 100.; transformed.y -= sagging * d * d * 26.; transformed.y *= squash; }`;

function hull(ship, L) {
  const t = ship.t, N = L.sides, step = 2.5, S = []; for (let x = 0; x < t.L; x += x < 12 || x > t.L - 14 ? 1.25 : step) S.push(x); S.push(t.L); const pos = [], nor = [], st = [], an = [], ix = [], tilt = x => (girth(t, Math.min(t.L, x + .8)) - girth(t, Math.max(0, x - .8))) / 1.6;
  for (let i = 0; i < S.length; i++) for (let j = 0; j < N; j++) for (const k of [0, 1]) { const a = (j + k) / N * 6.28319, m = (j + .5) / N * 6.28319, r = Math.max(.02, i === S.length - 1 || !i ? .02 : girth(t, S[i])), f = .72, x = Math.sin(a) * (1 - f) + Math.sin(m) * f, y = Math.cos(a) * (1 - f) + Math.cos(m) * f, l = Math.hypot(x, y), q = -tilt(S[i]); pos.push(Math.sin(a) * r, Math.cos(a) * r, S[i] - t.L / 2); const n = Math.hypot(1, q); nor.push(x / l / n, y / l / n, q / n); st.push(S[i]); an.push(j + k); }
  const w = N * 2; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * w + j * 2; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(st, 1)); g.setAttribute('an', new THREE.Float32BufferAttribute(an, 1)); g.setIndex(ix); return g;
}
// The girders: lengthwise ones, main rings with their bracing, and lighter rings between
function bones(ship, L) {
  const t = ship.t, N = L.sides, pos = [], nor = [], st = [], an = [], ix = [], at = (s, j, k = .95) => { const a = j / N * 6.28319, r = Math.max(.1, girth(t, clamp(s, .5, t.L - .5)) * k); return new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, s - t.L / 2); }, d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  const beam = (a, b, w, j) => { d.subVectors(b, a).normalize(); u.set(-a.y, a.x, .01).cross(d).normalize(); v.crossVectors(d, u); const o = pos.length / 3; for (const e of [a, b]) for (let k = 0; k < 3; k++) { const q = k * 2.0944, x = u.x * Math.cos(q) + v.x * Math.sin(q), y = u.y * Math.cos(q) + v.y * Math.sin(q), z = u.z * Math.cos(q) + v.z * Math.sin(q); pos.push(e.x + x * w, e.y + y * w, e.z + z * w); nor.push(x, y, z); st.push(e.z + t.L / 2); an.push(j); } for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; ix.push(o + k, o + m, o + k + 3, o + m, o + m + 3, o + k + 3); } };
  for (let j = 0; j < N; j++) for (let s = 1; s < t.L - 1; s += 5) beam(at(s, j), at(Math.min(t.L - 1, s + 5), j), .15, j);
  let n = 0; for (let s = L.frame / 2; s < t.L - 1; s += L.frame / 2, n++) for (let j = 0; j < N; j++) { beam(at(s, j), at(s, j + 1), n % 2 ? .2 : .11, j); if (n % 2 && j % 2 === 0) { const a = at(s, j), b = at(s, j + 2, .8), c = at(s, j + 1, .8); beam(a, c, .08, j); beam(c, b.lerp(at(s, j + 2), 1), .08, j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(st, 1)); g.setAttribute('an', new THREE.Float32BufferAttribute(an, 1)); g.setIndex(ix); return g;
}
// The black cross and the ship's name, painted on both sides
const badge = (L, r) => canvas(1024, 256, c => {
  const cross = (x, y, q) => { c.save(); c.translate(x, y); for (const [w, col] of [[1.12, '#e4dfcc'], [1, '#141312']]) { c.fillStyle = col; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-q * .1 * w, 0); c.quadraticCurveTo(-q * .16 * w, -q * .6, -q * .46 * w, -q * w); c.lineTo(q * .46 * w, -q * w); c.quadraticCurveTo(q * .16 * w, -q * .6, q * .1 * w, 0); c.fill(); } } c.restore(); };
  c.clearRect(0, 0, 1024, 256); cross(800, 128, 100); c.fillStyle = '#171614'; c.font = '700 150px Barlow, Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(L.name, 280, 136);
});

function materials(ship, L, light) {
  const u = { fire: { value: new THREE.Vector4(0, -20, -20, 0) }, squash: { value: 1 }, sagging: { value: 0 }, clock: { value: 0 }, badge: { value: badge(L) }, look: { value: new THREE.Vector4(L.sides, L.frame, L.dark, ship.t.R) }, spot: { value: new THREE.Vector2(...L.at) } };
  const env = { envMap: light || null, envMapIntensity: .3 }, skin = new THREE.MeshStandardMaterial({ color: L.cloth, roughness: .62, metalness: 0, side: THREE.DoubleSide, ...env }), bone = new THREE.MeshStandardMaterial({ color: 0x4a4641, roughness: .7, metalness: .3, ...env });
  skin.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT + ' varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;' + BEND);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BURN + ' varying vec3 vO; uniform sampler2D badge; uniform vec4 look; uniform vec2 spot;').replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      float up = clamp(vO.y / look.w * .5 + .5, 0., 1.), gone = hole(vS, up); if (gone < 0.) discard;
      vec2 cell = vec2(vS / look.y * 2., vA), fw = fwidth(cell), q = abs(fract(cell + .5) - .5); float far = clamp(1. - max(fw.x, fw.y) * 1.6, 0., 1.);
      float ring = 1. - smoothstep(.02, .035 + fw.x, q.x), rib = 1. - smoothstep(.02, .04 + fw.y, q.y), panel = hs(floor(cell * vec2(1., .5)) + 3.);
      vec3 c = diffuseColor.rgb; c *= .93 + .12 * panel; c *= 1. - (.16 * ring + .22 * rib) * far;                                             // seams doped over the girders
      float dirt = fb(vec2(vS * .05, vA * .7)), run = ns(vec2(vS * .9, vA * .18 + 7.)) * smoothstep(.75, .3, up); c *= .84 + .3 * dirt; c = mix(c, c * vec3(.62, .58, .5), run * .55);      // rain streaks and oil below
      float soot = smoothstep(.34, .1, up) * smoothstep(.35, .7, fb(vec2(vS * .022, vA * .4 + 3.))); c = mix(c, vec3(.05, .047, .042), soot * .55);
      float belly = look.z * smoothstep(.47, .43, up + (fb(vec2(vS * .3, 2.)) - .5) * .035); c = mix(c, vec3(.032, .034, .038) * (.7 + .7 * dirt), belly);
      vec2 b = vec2((vS - spot.x) / (spot.y - spot.x + 14.), vO.y / look.w * .95 + .42); if (vO.x > 0.) b.x = 1. - b.x; if (abs(vO.x) > look.w * .45 && b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) { vec4 k = texture2D(badge, vec2(b.x, b.y)); c = mix(c, k.rgb, k.a * (.86 + .1 * dirt)); }
      float char1 = fire.w > 0. ? 1. - smoothstep(0., 9., gone) : 0.; c = mix(c, vec3(.018, .014, .012), char1); diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
      { vec2 g = fract(cell) - .5; vec3 ax = normalize(vec3(1e-6) + dFdx(vViewPosition) * dFdx(vS) + dFdy(vViewPosition) * dFdy(vS)); normal = normalize(normal + ax * (g.x * .16 + (ns(cell * vec2(5., 2.)) - .5) * .09) * far); }                 // cloth hollow between its frames
      `).replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
      if (fire.w > 0.) {        // the hydrogen burns inside: the whole ship lights up like a paper lantern, with her girders black against it
        float d = abs(vS - fire.x) - fire.z, beat = .78 + .44 * fb(vec2(vS * .12 - clock * 2.2, vA * .6 + clock * 1.3)), in1 = d < 0. ? 1. : exp(-d / 15.), g = in1 * beat * (.45 + .75 * up) * fire.w; float shade = 1. - .82 * max(ring * step(.5, fract(cell.x * .5 + .25)), rib) * max(far, .35); 
        vec3 hot = mix(vec3(.2, .008, .001), mix(vec3(.62, .085, .006), vec3(1.1, .4, .06), smoothstep(.8, 1.3, g)), smoothstep(.1, .85, g)) * 1.7; totalEmissiveRadiance += hot * g * shade * (1. - look.z * .35 * step(up, .45));
        float rim = 1. - smoothstep(0., 2.6, gone); totalEmissiveRadiance += vec3(2.6, .95, .16) * rim * (.5 + ns(vec2(vS * 1.7, vA * 6. - clock * 6.)));
      }`);
  }; skin.customProgramCacheKey = () => 'airship-skin';
  bone.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BURN).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float d = fire.y - abs(vS - fire.x), age = max(0., d), k = exp(-age / 34.) * (.4 + .9 * fb(vec2(vS * .2, vA + clock * .4))) * step(0., d) * fire.w; totalEmissiveRadiance += mix(vec3(.5, .035, .002), vec3(1.5, .5, .08), k) * k; }`);
  }; bone.customProgramCacheKey = () => 'airship-bone';
  // the fins and other cloth on the kit's parts burn with the hull
  const inv = { value: new THREE.Matrix4() }, tail = m => { const q = m.clone(); q.onBeforeCompile = s => { Object.assign(s.uniforms, u, { inv }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform mat4 inv; varying float vS, vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 k = inv * modelMatrix * vec4(position, 1.); vS = k.z; vA = k.y * .5 + k.x * .3; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BURN).replace('#include <color_fragment>', '#include <color_fragment>\n float gone = hole(vS, .6); if (gone < 0.) discard; if (fire.w > 0.) diffuseColor.rgb *= smoothstep(0., 9., gone);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (fire.w > 0.) totalEmissiveRadiance += vec3(2.6, .95, .16) * (1. - smoothstep(0., 1.6, gone));'); }; q.customProgramCacheKey = () => 'airship-tail'; return q; };
  return { u, skin, bone, tail, inv };
}

const MANY = 260;
export class Giants {
  // make: builds a kit model from a spec. light: reflections
  constructor({ scene, cam, sky, fx, make, specs, light }) {
    Object.assign(this, { scene, cam, sky, fx, make, specs, env: light, made: {}, on: [], flashes: [], fires: [], lamps: [], t: 0, due: 0 });
    // every small shining thing in one draw: exhausts, muzzles, lamps, fires
    const g = this.dots = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['tint', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(MANY * n), n).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.scale = { value: 500 }; const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { scale: this.scale }, vertexShader: 'attribute vec4 tint; uniform float scale; varying vec3 c; void main() { vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float s = tint.a * scale / max(.1, -p.z), k = max(s, 3.); gl_PointSize = min(k, 700.); c = tint.rgb * min(1., s * s / (k * k)) * exp(p.z / 14000.); }', fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord * 2. - 1.); if (r > 1.) discard; float f = exp(-r * r * 26.) + .16 * exp(-r * r * 5.) * (1. - r); gl_FragColor = vec4(c * f, 0.); }' });
    this.glows = new THREE.Points(g, m); this.glows.frustumCulled = false; this.glows.renderOrder = 7; scene.add(this.glows);
    // one strip of 24 pieces, turned to the eye, for each beam
    const N = 28, P = [], I = []; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) P.push(s, (i / N) ** 1.5, 0); for (let i = 0; i < N; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const b = this.strip = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I);
    this.beam = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { from: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3() }, look: { value: new THREE.Vector4(9000, 9000, 1, 0) }, foot: { value: new THREE.Vector2(1650, 0) }, clock: { value: 0 } },
      vertexShader: `uniform vec3 from, dir; uniform vec4 look; varying vec3 at; void main() { float t = position.y * look.x, r = .7 + t * .0125; vec3 p = from + dir * t, e = cameraPosition - p, s = cross(dir, e); s = length(s) < .001 ? vec3(1., 0., 0.) : normalize(s); p += s * position.x * r * 1.5; at = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform vec4 look; uniform vec2 foot; uniform vec3 from, dir; uniform float clock; varying vec3 at; ${NOISE}
        void main() { vec3 k = vec3(0., dot(at - from, dir), 0.); k.z = .7 + k.y * .0125; k.x = dot(at - from, normalize(cross(dir, cameraPosition - from))) / k.z; float up = at.y; vec3 e = cameraPosition - from - dir * k.y; float d = length(e), off = length(cross(dir, e)), slant = off / max(d, .001), near = smoothstep(20., 800., d) * smoothstep(.4, 3., off / k.z); float a = abs(k.x), core = exp(-a * a * 3.6) * .8 + .32 * smoothstep(1.06, mix(.86, .35, smoothstep(.01, .08, k.z / d)), a), t = k.y, dust = 1. + (.4 * ns(vec2(t * .009 - clock * .25, k.x * 1.7 + look.w)) - .2) * smoothstep(.1, .5, slant); float thick = mix(.5, 1. / max(.2, slant), smoothstep(.03, .4, slant)), I = .105 * (.12 + .88 * near) * pow(1. / (1. + t * .0075), .45) * thick * exp(-t / 9000.) * smoothstep(1., .5, t / look.x) + .5 * exp(-t / 26.);
          I *= mix(1., .34, smoothstep(look.y - 150., look.y + 500., t)); I *= mix(1., 1. - foot.y, smoothstep(foot.x - 60., foot.x + 220., up)); gl_FragColor = vec4(vec3(.74, .87, 1.) * I * core * dust * look.z, 0.); }` });
    // bombs on their way down
    this.bombs = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.16, 1, 3, 8), new THREE.MeshStandardMaterial({ color: 0x23241f, roughness: .6 }), 48); this.bombs.count = 0; this.bombs.frustumCulled = false; scene.add(this.bombs);
    this.spots = []; this.fireLight = null; this.M = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.Q = new THREE.Quaternion();
  }
  // One airship, made once and kept
  body(ship) {
    if (this.made[ship.type]) return this.made[ship.type]; const L = LOOKS[ship.type], spec = structuredClone(this.specs[ship.type]); spec.bodies = spec.bodies.filter(b => b.name !== 'envelope'); spec.bodies.forEach(b => delete b.main); delete spec.livery.fuselage_mark;
    const kit = this.make(spec); kit.position.z = -ship.t.L / 2; if (this.env) kit.traverse(o => { if (o.isMesh && !o.material.envMap) { o.material.envMap = this.env; o.material.envMapIntensity = .4; } }); const g = new THREE.Group(), m = materials(ship, L, this.env); kit.traverse(o => { if (o.isMesh && /doped|linen|cloth/.test(o.material.name)) o.material = m.tail(o.material); }); const skin = new THREE.Mesh(hull(ship, L), m.skin), frame = new THREE.Mesh(bones(ship, L), m.bone); skin.frustumCulled = frame.frustumCulled = false; g.add(kit, skin, frame); g.visible = false; this.scene.add(g); const props = []; kit.traverse(o => { if (o.name.startsWith('propeller')) props.push(o); }); return this.made[ship.type] = { g, kit, skin, frame, props, ...m, fell: 0 };
  }
  begin(run) {
    this.clear(); const b = run.b; this.b = b; if (!b.lamps) return; for (const s of b.ships) { const o = this.body(s); o.g.visible = true; o.fell = 0; }
    for (const l of b.lamps) { const m = new THREE.Mesh(this.strip, this.beam.clone()); m.frustumCulled = false; m.renderOrder = 6; m.material.uniforms.look.value.w = l.seed * 7.3; this.scene.add(m); this.lamps.push(m); }
    // real lamps, for the light that falls on whatever the beams have caught. They exist only during a raid, because every lamp costs every surface something
    this.shine();
  }
  shine() { for (let i = 0; i < 3; i++) { const s = new THREE.SpotLight(0xd6e6ff, 0, 0, Math.acos(COS) * 1.6, 1, 0); this.spots.push(s); this.scene.add(s, s.target); } this.fireLight = new THREE.PointLight(0xff8a3a, 0, 2600, 1.1); this.scene.add(this.fireLight); }
  dim() { for (const s of this.spots.splice(0)) { this.scene.remove(s, s.target); s.dispose(); } if (this.fireLight) this.scene.remove(this.fireLight); this.fireLight = null; }
  // The number of lamps is built into every graphics program, so the first raid needs them all anew, which takes seconds. compile() starts that beside the menu, once, when the page of the raids is opened
  ready(compile) { if (this.b?.lamps || this.lit) return; this.lit = true; this.shine(); try { compile(); } finally { this.dim(); } }
  clear() { for (const o of Object.values(this.made)) o.g.visible = false; for (const m of this.lamps.splice(0)) { this.scene.remove(m); m.material.dispose(); } this.dim(); this.flashes.length = this.fires.length = 0; this.dots.setDrawRange(0, 0); this.bombs.count = 0; this.b = null; }
  flash(p, size, life, tint) { if (this.flashes.length > 90) this.flashes.shift(); this.flashes.push({ p: p.clone(), size, life, t: 0, tint }); }
  // The big engines of an airship, for the sound of the sky round you
  heard(ear, me) { return !this.b?.lamps ? [] : this.b.ships.filter(s => !s.burning).map(s => { const v = P3(s.pos).sub(ear), d = Math.max(1, v.length() - s.L * .3); v.normalize(); return { ac: Object.assign(s, { rpm: 1350, throttle: .9, type: s.type, hp: { engine: s.power ?? 1 } }), d, side: v.dot(this.v.set(1, 0, 0).applyQuaternion(this.cam.quaternion)), pull: -P3(s.v).sub(P3(me.v)).dot(v) }; }); }
  event(e) {
    if (!this.b?.lamps) return; const fx = this.fx;
    if (e.kind === 'nightgun') { const p = P3(e.at); e.big ? this.flash(p, 46, .13, [3, 1.9, .9]) : this.flash(p, 2.2, .05, [3.4, 2, .8]); }
    else if (e.kind === 'archie') this.flash(P3(e.at), 42, .11, [3, 2.1, 1.2]);
    else if (e.kind === 'bomb' && drowned(e.at[0], e.at[1])) splash(fx, P3(e.at), -e.at[2], .8 * e.big);
    else if (e.kind === 'bomb') { const p = P3(e.at).add(new THREE.Vector3(0, 1.5, 0)); fx.blast(p, 1.5 * e.big); this.flash(p, 170 * e.big, .28, [3.4, 2, .9]); if (Math.random() < .55 && this.fires.length < 16) this.fires.push({ p, t: 0, life: 70 + Math.random() * 80, k: .6 + Math.random() * .8 }); fx.mark?.(p, 5 * e.big); }
    else if (e.kind === 'alight') { const p = P3(e.at); this.flash(p, 120, .5, [3, 1.2, .3]); }
    else if (e.kind === 'ship down') { const s = this.b.ships[0]; for (const x of [-.36, -.18, 0, .18, .36]) { const q = P3(s.at([x * s.L, 0, 0])); q.y = Math.max(ground(-q.z, q.x) + 3, q.y - s.R * .5); fx.blast(q, 1.7); this.fires.push({ p: q, t: 0, life: 200, k: 1.7 }); } this.flash(P3(e.at), 420, .7, [3.2, 1.5, .5]); }
  }
  dot(p, size, r, g, b) { if (this.n >= MANY) return; const i = this.n++; this.dots.attributes.position.array.set([p.x, p.y, p.z], i * 3); this.dots.attributes.tint.array.set([r, g, b, size], i * 4); }
  update(dt, high = 540, lag = 0) {
    const b = this.b; if (!b?.lamps) return; this.t += dt; this.n = 0; const cam = this.cam, eye = cam.position; this.scale.value = high / Math.tan(cam.fov * Math.PI / 360); const W = b.weather;
    let blaze = 0, heart = null; for (const s of b.ships) { this.ship(s, dt, lag); if (s.burning) { heart = s; blaze = s.crashed ? Math.max(0, 1 - s.burning / 260) * .8 : Math.min(1, s.burning / 5); } }
    if (this.fireLight) { const f = this.fireLight; if (heart) P3(heart.at([heart.crashed ? 0 : heart.seat, 0, -heart.R * .3]), f.position); f.intensity = blaze * 1500 * (.85 + .15 * Math.sin(this.t * 17) * Math.sin(this.t * 7.3)); }
    const seated = b.player?.look3d && eye.distanceTo(b.player.look3d.group.position) < 3 ? .3 : 1;     // in the seat the eye has got used to the glare on your own wings
    // searchlights
    const held = []; b.lamps.forEach((l, i) => {
      const m = this.lamps[i], u = m.material.uniforms, d = l.dir; P3(l.at, u.from.value); P3(d, u.dir.value); const foot = W ? W.now.foot : 1650, up = Math.max(.05, u.dir.value.y), T = (foot - u.from.value.y) / up, at = [l.at[0] + d[0] * T, l.at[1] + d[1] * T], veil = W ? W.amount(...at) : 0; u.foot.value.set(foot, veil * .92); u.look.value.x = Math.min(9000, 6200 / up); u.look.value.y = l.held?.L ? l.far + 30 : 9000; u.clock.value = this.t;
      const off = this.v.copy(eye).sub(u.from.value), R = off.length(), face = Math.max(0, off.dot(u.dir.value) / R); this.dot(this.w.copy(u.from.value), 9 + 60 * face ** 60, 1.6, 1.9, 2.3); if (veil > .25 && T < 7000) this.dot(this.w.copy(u.from.value).addScaledVector(u.dir.value, T + 40), T * .13, .05 * veil, .06 * veil, .075 * veil); if (face > .99985) this.dot(this.w, 900, .8, .9, 1.1);
      if (l.held) held.push(l); });
    this.spots.forEach((s, i) => { const l = held[i]; if (!l) { s.intensity = 0; return; } const D = l.off(l.held.pos).R, back = Math.min(D, 1500); P3(l.at, s.position).addScaledVector(P3(l.dir, this.v), D - back); s.angle = Math.min(1.2, Math.atan(Math.tan(Math.acos(COS) * 1.6) * D / back)); s.target.position.copy(s.position).addScaledVector(P3(l.dir, this.v), 1000); s.target.updateMatrixWorld(); s.intensity = 1.5 * seated / Math.min(this.spots.length, Math.max(1, held.length)) * (l.held.L ? .95 * (1 - .72 * clamp((l.held.burning || 0) / 5)) : l.held.type === 'gotha' ? .5 : 2.6); });
    // blue flames at the exhausts: the only thing an unlit bomber shows
    for (const a of b.planes) { const m = a.look3d; if (!m?.pipes?.length || a.crashed || a.rpm < 200) continue; const p = m.group.position, D = eye.distanceTo(p); if (D > 2600) continue; const step = Math.max(1, Math.ceil(m.pipes.length / 8)); for (let i = 0; i < m.pipes.length; i += step) { m.group.localToWorld(this.w.copy(m.pipes[i])); this.w.addScaledVector(P3(a.v, this.v), -.004); const k = (.55 + .6 * Math.random()) * (.35 + .65 * a.throttle) * (a.hp?.engine > .05 ? 1 : 0); const own = a === b.player && seated < 1 ? .25 : 1; this.dot(this.w, .55 * (own < 1 ? .5 : 1), .5 * k * own, .62 * k * own, 1.5 * k * own); } }
    for (const f of this.flashes) { f.t += dt; const k = Math.max(0, 1 - f.t / f.life); this.dot(f.p, f.size * (1.2 - .4 * k), ...f.tint.map(c => c * k)); } this.flashes = this.flashes.filter(f => f.t < f.life);
    for (const f of this.fires) { f.t += dt; const k = clamp(f.t / 3) * clamp((f.life - f.t) / 25) * f.k; this.dot(this.w.copy(f.p).setY(f.p.y + 4), 60 * k * (.9 + .2 * Math.sin(this.t * 13 + f.p.x)), 1.1, .42, .1); if (Math.random() < dt * 22 * k) this.fx.add(new THREE.Vector3(f.p.x + R(5) * f.k, f.p.y + .5, f.p.z + R(5) * f.k), 0x1a1410, { size: 1.4 * f.k + Math.random(), grow: 2, life: 1 + Math.random(), heat: 1.2, cool: 1.5, vel: [0, 6, 0], drag: .3, lift: 4, alpha: 1 }); if (Math.random() < dt * 4 * k) this.fx.add(this.w, 0x1a1613, { size: 3, grow: 2.2, life: 18, vel: [R(1), 7, R(1)], drag: .1, alpha: .7, wind: 1 }); } this.fires = this.fires.filter(f => f.t < f.life);
    const B = b.bombs || []; this.bombs.count = Math.min(48, B.length); for (let i = 0; i < this.bombs.count; i++) { P3(B[i].p, this.w); this.Q.setFromUnitVectors(this.v.set(0, 1, 0), P3(B[i].v, new THREE.Vector3()).normalize()); this.M.compose(this.w, this.Q, new THREE.Vector3(1, 1, 1)); this.bombs.setMatrixAt(i, this.M); } this.bombs.instanceMatrix.needsUpdate = true;
    this.dots.setDrawRange(0, this.n); this.dots.attributes.position.needsUpdate = this.dots.attributes.tint.needsUpdate = true;
  }
  ship(s, dt, lag) {
    const o = this.body(s), u = o.u, ax = v => P3(s.at(v).map((k, i) => k - s.pos[i])); this.M.makeBasis(ax([0, 1, 0]), ax([0, 0, -1]), ax([-1, 0, 0])); o.g.quaternion.setFromRotationMatrix(this.M); P3(s.pos.map((k, i) => k - (s.v?.[i] || 0) * lag), o.g.position); u.clock.value = (this.t % 500); o.g.updateMatrixWorld(); o.inv.value.copy(o.g.matrixWorld).invert(); o.inv.value.elements[14] += s.L / 2;
    const turn = 1 - clamp(s.burning / 6); o.props.forEach((p, i) => p.rotation.z += dt * turn * (28 + i % 3)); const lit = s.burning > 0; o.frame.visible = lit; const grow = t => t > 0 ? s.spread(t) : -25, end = s.crashed ? 400 : 0; u.fire.value.set(s.L / 2 - s.seat, lit ? grow(s.burning - 3) + end : -25, lit ? grow(s.burning) + end - 8 : -25, lit ? clamp(s.burning / 1.5) : 0);
    if (s.crashed) o.fell += dt; u.squash.value = s.crashed ? 1 - .55 * clamp(o.fell / 5) : 1; u.sagging.value = lit ? .25 * clamp((s.burning - 6) / 18) : 0; const bare = u.fire.value.y; o.skin.visible = bare < s.L; o.kit.visible = !s.crashed || o.fell < 1; if (s.crashed) { const pos = o.g.position, h = ground(-pos.z, pos.x); pos.y += (h + s.R * .42 - pos.y) * clamp(o.fell / 4); }
    if (!lit || !dt) return; const D = this.cam.position.distanceTo(o.g.position), near = clamp(1500 / D, .35, 1), reach = Math.min(s.L, Math.max(4, u.fire.value.z)), back = Math.max(0, bare), fading = s.crashed ? clamp(1 - o.fell / 60) : 1;
    // flame rides on both fronts of the fire and pours off the top; smoke follows
    const spent = back > s.L * .5 + Math.abs(s.seat), many = dt * 420 * near * fading * clamp(s.burning / 3); for (let i = 0; i < many || Math.random() < many - i && i < many + 1; i++) {
      const side = Math.random() < .5 ? -1 : 1, x = spent || Math.random() < .5 ? clamp(s.seat + side * Math.random() * reach, -s.L * .49, s.L * .49) * (.7 + .3 * Math.random()) : clamp(s.seat + side * (back + R(9)), -s.L * .49, s.L * .49), r = girth(s.t, s.L / 2 - x), a = R(2.1), p = P3(s.at([x, Math.sin(a) * r * .9, -Math.cos(a) * r * (s.crashed ? .3 : .9)])), rise = s.crashed ? 10 : 5; if (s.crashed) p.y = Math.max(p.y, ground(-p.z, p.x) + 1);
      this.fx.add(p, 0x1a120d, { size: 3 + Math.random() * 4, grow: 5 + Math.random() * 5, life: .7 + Math.random() * 1.1, heat: 1 + Math.random() * .4, cool: 1 + Math.random() * .6, glow: .6, vel: [s.v[1] * .7 + R(4), -s.v[2] * .55 + rise + Math.random() * 9, -s.v[0] * .7 + R(4)], drag: .6, lift: 9, alpha: 1 });
      if (Math.random() < .2) this.fx.add(p, 0x1c1714, { size: 4 + Math.random() * 3, grow: 3.4, life: 9 + Math.random() * 9, heat: .35, cool: 1.5, vel: [s.v[1] * .4 + R(3), 5 + Math.random() * 6, -s.v[0] * .4 + R(3)], drag: .5, lift: 1.4, alpha: .8 });
      if (Math.random() < .06) this.fx.chip(p, new THREE.Vector3(R(6), -2, R(6)), [.6 + Math.random(), .02, .5 + Math.random()], 0x1a1512, 7); }
    for (let i = 0; i < 6; i++) { const x = clamp(s.seat + (i - 2.5) / 3 * reach * .8, -s.L * .45, s.L * .45), k = (.7 + .3 * Math.sin(this.t * (9 + i) + i * 2)) * fading * clamp(s.burning / 4); this.dot(P3(s.at([x, 0, -2]), this.w), 190 * k, .055 * k, .018 * k, .003 * k); }
  }
}
