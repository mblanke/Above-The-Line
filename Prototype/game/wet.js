// Weather you can see and hear: falling rain and snow, drops on the pilot's goggles, lightning, and snow or rain lying on the land.
import * as THREE from 'three';
import { AIR } from './sky.js';

// Shared by every surface on the ground: how much snow lies on it, and how wet it is, 0 to 1
export const LAND = { snowy: { value: 0 }, soaked: { value: 0 } };
export const PANEL = { light: 1 };                                                       // how strongly the dials in the cockpit shine by themselves
// m.userData.snow: how much of the surface it can cover, .93 unless said otherwise (bare twigs hold little).
// Lets snow lie on, and rain darken, a plain material: roofs, walls, sheds. The fields have their own version in soil.js
export function weathered(m) {
  if (m.userData.weathered) return m; m.userData.weathered = true; const before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    before.call(this, s, r); Object.assign(s.uniforms, LAND); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float snowy, soaked;\nvoid main() {').replace('#include <lights_physical_fragment>', `
      { float up = (vec4(normal, 0.) * viewMatrix).y, s = snowy * smoothstep(.35, .75, up); diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .42 * soaked), vec3(.74, .78, .84), s * ${(m.userData.snow ?? .93).toFixed(2)}); roughnessFactor = mix(roughnessFactor, roughnessFactor * (up > .3 ? .5 : .8), soaked); }
      #include <lights_physical_fragment>`);
  }; m.customProgramCacheKey = function () { return key.call(this) + 'weathered'; }; return m;
}

// Buildings: walls and roofs turned away from the sun are not black, because the sunlit fields and the houses opposite throw warm light back at them. The light from the sky alone leaves that out.
// How much is judged by eye, at 4K, in sun, rain, snow, dusk and moonlight
export function facing(m) {
  if (m.userData.facing) return m; m.userData.facing = true; const before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    before.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
      { float up = (vec4(normal, 0.) * viewMatrix).y, high = max((vec4(directionalLights[0].direction, 0.) * viewMatrix).y, 0.); vec3 back = directionalLights[0].color * vec3(1., .86, .7) * (.14 + .20 * high) * (1. - .25 * max(up, 0.));
        reflectedLight.indirectDiffuse += back * BRDF_Lambert(material.diffuseColor); }
#endif`);
  }; m.customProgramCacheKey = function () { return key.call(this) + 'facing'; }; return m;
}

// One box of drops round the eye, for ever refilled: each drop leaves on one side and comes in on the other. The card works it all out from one number per drop
const BOX = 34;
const FALL = {
  vertexShader: /* glsl */`attribute vec4 seed; uniform vec3 shift, rel; uniform float snow, much, px, tick; varying vec2 u; varying float k; varying vec3 ray;
    void main() { u = position.xy; if (seed.w > much) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p = seed.xyz * ${BOX}. + shift; if (snow > .5) p += vec3(sin(tick * 1.3 + seed.w * 60.), sin(tick * .9 + seed.w * 90.) * .5, cos(tick * 1.1 + seed.w * 40.)) * .3; p = mod(p, ${BOX}.) - ${BOX / 2}.;
      vec3 q = p + rel * (snow > .5 ? .3 : .62); vec4 a = viewMatrix * vec4(p, 0.), b = viewMatrix * vec4(q, 0.); a.w = b.w = 1.; if (a.z > -.6 || b.z > -.6) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float d = length(p), real = snow > .5 ? .014 + .02 * fract(seed.w * 91.) : .0019, w = max(real, -a.z * px * .85); k = min(1., real / w) * smoothstep(${BOX / 2}., 11., d) * smoothstep(.9, 2.4, d); vec4 c0 = projectionMatrix * a, c1 = projectionMatrix * b;
      vec2 dir = c1.xy / c1.w - c0.xy / c0.w; dir.x *= projectionMatrix[1][1] / projectionMatrix[0][0]; float L = length(dir); dir = L > 1e-5 ? dir / L : vec2(0., 1.); vec2 side = vec2(-dir.y, dir.x), at = position.y < 0. ? a.xy : b.xy; float z = position.y < 0. ? a.z : b.z; vec4 v = vec4(at + side * position.x * w + dir * position.y * (snow > .5 ? w : 0.), z, 1.); ray = p; gl_Position = projectionMatrix * v;
      if (snow > .5) k *= min(1., 2.6 * w / (w + L * -a.z * .12)); }`,                    // a flake drawn out into a streak spreads the same light over more of the picture
  fragmentShader: /* glsl */`uniform vec3 wx; uniform float snow; varying vec2 u; varying float k; varying vec3 ray; ${AIR}
    void main() { float e = snow > .5 ? smoothstep(1., .2, length(u * vec2(1., abs(u.y) > .6 ? 1. : .8))) : (1. - u.x * u.x) * smoothstep(1., .55, abs(u.y)); vec3 c = snow > .5 ? skyAt(vec3(0., 1., 0.), wx) * .75 + vec3(.42, .44, .47) * dimOf(wx) : mix(hazeAt(ray, wx), skyAt(vec3(0., .6, .8), wx), .5) * 1.45 + .05 * dimOf(wx); float a = e * k * (snow > .5 ? .95 : .42); if (a < .004) discard; gl_FragColor = vec4(c * a, a); }`,
};
// Drops on the glass in front of the eyes. Small ones sit still and dry off; big ones gather and are blown outwards by the slipstream
const GOGGLES = /* glsl */`varying vec2 u; uniform sampler2D light; uniform float aspect, much, tick, blown, snow;
  vec3 h(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }
  void main() { vec2 p = (u - vec2(.5, .46)) * vec2(aspect, 1.), bend = vec2(0.); float glint = 0., film = 0.;
    for (int i = 0; i < 2; i++) { float n = i < 1 ? 17. : 9.; vec2 g = p * n + float(i) * 7.3, id = floor(g); vec3 r = h(id + float(i) * 31.); float life = tick * (.09 + .12 * r.z) + r.x * 9., t = fract(life); vec3 q = h(id + floor(life) * 3.7 + 11.); if (q.z > much * (i < 1 ? .75 : .4)) continue; vec2 c = .5 + (q.xy - .5) * .62, d = fract(g) - c; d.x += sin(d.y * 9. + q.x * 6.) * .03; float R = (i < 1 ? .1 + .12 * q.x : .12 + .15 * q.y) * smoothstep(0., .04, t) * (1. - .75 * smoothstep(.55, 1., t)), l = length(d) / max(R, .001); if (l < 1.) { float z = smoothstep(1., .55, l); bend += d / R * l * z * .05 * (snow > .5 ? .5 : 1.); glint += smoothstep(.5, .1, length(d / R - vec2(-.35, .4))) * z; film = max(film, z * .5); } }
    float a = atan(p.y, p.x) * 9.5, lane = floor(a), rad = length(p); vec3 r = h(vec2(lane, 5.)); float s = tick * (.16 + .3 * r.y) * blown + r.x * 20., run = fract(s), head = .1 + run * 1.15; vec3 q = h(vec2(lane, floor(s) + 40.));
    if (q.x < much * .55) { float x = (fract(a) - .3 - .4 * q.y + sin(rad * 23. + q.z * 6.) * .1) / 9.5 * rad, y = rad - head, w = .0085 + .006 * q.z, l = length(vec2(x, y * (y > 0. ? 1. : .5))) / w; vec2 out1 = p / max(rad, .01), side = vec2(-out1.y, out1.x); if (l < 1.) { float z = smoothstep(1., .5, l); bend += (side * x + out1 * y) / w * l * z * .045; glint += smoothstep(.5, .1, length(vec2(x, y) / w - .3)) * z; film = max(film, z * .6); } else if (y < 0. && y > -.26) { float k = (1. + y / .26) * smoothstep(w * .55, 0., abs(x)); bend += side * sign(x) * k * .006; film = max(film, k * .4); } }
    vec2 v = u - bend / vec2(aspect, 1.); vec3 c = texture2D(light, clamp(v, .002, .998)).rgb; if (film > .02) c = mix(c, (c + texture2D(light, clamp(v + .012, .002, .998)).rgb + texture2D(light, clamp(v - .012, .002, .998)).rgb) / 3., film); float y = dot(texture2D(light, vec2(u.x, .9)).rgb, vec3(.33)); gl_FragColor = vec4(c * (1. - film * .34) + glint * .5 * y, 1.); }`;

export class Wet {
  constructor(sky, scene, low) {
    this.sky = sky; this.low = low; const n = low ? 5000 : 24000, g = new THREE.InstancedBufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.U = { shift: { value: new THREE.Vector3() }, rel: { value: new THREE.Vector3() }, snow: { value: 0 }, much: { value: 0 }, px: { value: .001 }, tick: { value: 0 }, wx: sky.shared.wx }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...FALL, uniforms: this.U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false; scene.add(this.mesh);
    this.glass = sky.pass(GOGGLES, { light: { value: null }, aspect: { value: 1.6 }, much: { value: 0 }, tick: { value: 0 }, blown: { value: 1 }, snow: { value: 0 } }); this.drops = 0; this.eye = new THREE.Vector3(); this.v = new THREE.Vector3(); this.moved = new THREE.Vector3(); this.flash = 0; sky.wet = this;
    this.arc = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(26, 28, 38), fog: false, side: THREE.DoubleSide })); this.arc.frustumCulled = false; this.arc.visible = false; scene.add(this.arc);
  }
  // A new flight or a new sky
  begin(W, camera) { this.W = W; LAND.snowy.value = W.lying; LAND.soaked.value = W.wet; PANEL.light = 1 - .8 * W.night; this.drops = 0; this.eye.copy(camera.position); this.moved.set(0, 0, 0); this.flash = 0; this.bolt = null; this.arc.visible = false; }
  // wind: [north, east] metres a second. seated: looking out of the cockpit. speed: through the air, for the drops
  step(dt, cam, wind, high, seated, speed, bolt, now) {
    const W = this.W; if (!W) return; const S = W.snow, much = Math.max(W.rain, S), U = this.U, under = Math.max(0, Math.min(1, (W.foot + 260 - cam.position.y) / 320)), f = much * under; this.v.copy(cam.position).sub(this.eye); this.eye.copy(cam.position); if (this.v.length() > 12) this.v.copy(this.moved); else this.moved.copy(this.v);
    this.mesh.visible = f > .01; if (this.mesh.visible) {
      this.mesh.position.copy(cam.position); const fall = S ? 1.5 : 8, d = [wind[1] * dt, -fall * dt, -wind[0] * dt]; U.shift.value.x += d[0] - this.v.x; U.shift.value.y += d[1] - this.v.y; U.shift.value.z += d[2] - this.v.z; for (const k of ['x', 'y', 'z']) U.shift.value[k] = ((U.shift.value[k] % BOX) + BOX) % BOX;
      // the streak a drop leaves while the shutter of the eye is open, a sixtieth of a second
      const k = dt > .0005 ? 1 / 60 / dt : 0; if (k) U.rel.value.set(d[0] - this.v.x, d[1] - this.v.y, d[2] - this.v.z).multiplyScalar(k); U.snow.value = S ? 1 : 0; U.much.value = f; U.tick.value = (U.tick.value + dt) % 1000; U.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / high;
    }
    this.drops += ((seated ? f * (S ? .45 : 1) : 0) - this.drops) * (seated ? Math.min(1, dt * (f > this.drops ? .5 : .12)) : 1); const G = this.glass.uniforms; G.much.value = this.drops; G.tick.value = (G.tick.value + dt) % 1000; G.blown.value = Math.max(.25, Math.min(1.6, speed / 40)); G.snow.value = S ? 1 : 0;
    if (bolt && bolt !== this.bolt) { this.bolt = bolt; this.flash = 1; this.strike(bolt, cam); } if (this.bolt) { const t = now - this.bolt.t, r = this.bolt.seed; this.flash = t < 0 || t > .7 ? 0 : Math.max(Math.exp(-t * 16), t > .12 + r * .1 ? Math.exp(-(t - .12 - r * .1) * 11) * .8 : 0, t > .34 ? Math.exp(-(t - .34) * 14) * .5 * r : 0); this.arc.visible = this.flash > .22; }
  }
  // Lightning: a crooked channel from the cloud to the ground with a few dead ends, drawn as thin ribbons facing you
  strike({ at, seed }, cam) {
    let s = seed * 1e4 | 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = [], top = new THREE.Vector3(at[1], -at[2], -at[0]), look = cam.position, rib = (a, b, w) => { const d = b.clone().sub(a), n = d.cross(look.clone().sub(a)).normalize().multiplyScalar(w), q = [a.clone().sub(n), a.clone().add(n), b.clone().add(n), b.clone().sub(n)]; for (const i of [0, 1, 2, 0, 2, 3]) P.push(q[i].x, q[i].y, q[i].z); };
    const grow = (from, down, w, deep) => { let p = from.clone(), lean = [(r() - .5) * .8, (r() - .5) * .8]; while (p.y > down) { const L = 16 + r() * 34, q = p.clone().add(new THREE.Vector3((lean[0] + (r() - .5) * 1.5) * L, -L * (.5 + r() * .6), (lean[1] + (r() - .5) * 1.5) * L)); rib(p, q, w); if (deep < 2 && r() < .16) grow(q, q.y - 60 - r() * 220, w * .45, deep + 1); p = q; } }; grow(top, 0, Math.max(.9, top.distanceTo(look) * .0007), 0);
    this.arc.geometry.dispose(); this.arc.geometry = new THREE.BufferGeometry(); this.arc.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  }
  // Rain on the wings and thunder. Made here from noise; sound: the mixer in sound.js
  hear(sound, quiet, now) {
    const c = sound.ctx; if (!c || !this.W) return; const loud = quiet || !this.mesh.visible || this.W.snow ? 0 : this.U.much.value; if (!this.patter) { if (!loud) return; const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() - .5) * .16; for (let i = 0; i < 2600; i++) { const o = Math.random() * (n - 500) | 0, a = .15 + Math.random() ** 3 * .8, f = .12 + Math.random() * .25; for (let k = 0; k < 420; k++) d[o + k] += Math.sin(k * f) * Math.exp(-k / 60) * a * .4; } const s = c.createBufferSource(), h = c.createBiquadFilter(), g = this.patter = c.createGain(); s.buffer = b; s.loop = true; h.type = 'highpass'; h.frequency.value = 700; g.gain.value = 0; s.connect(h).connect(g).connect(sound.out); s.start(); }
    this.patter.gain.setTargetAtTime(loud * .13, c.currentTime, .4); const B = this.bolt; if (B && !B.heard && !quiet && now - B.t > B.far / 340) { B.heard = true; const near = Math.max(0, 1 - B.far / 9500), T = 4 + (1 - near) * 4, n = c.sampleRate * T | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; low = low * .985 + (Math.random() - .5) * .3; const roll = .55 + .45 * Math.sin(t * 5 + B.seed * 9) * Math.sin(t * 2.3 + 1); d[i] = low * roll * Math.min(1, t * (3 + near * 60)) * Math.exp(-t * (.9 - .3 * (1 - near))) * 3; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 160 + near * near * 2600; g.gain.value = .25 + near * .8; s.connect(f).connect(g).connect(sound.out); s.start(); }
  }
}
