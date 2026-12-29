// What hangs in the sky at night: the real stars, where they stood over Arras at that hour, the Milky Way, and the moon with its own face.
import * as THREE from 'three';
import { TURN } from './region.js';

const R = Math.PI / 180, LAT = 50.29 * R, CT = Math.cos(TURN), ST = Math.sin(TURN);
// East, up, south from a place among the stars, by the sky's clock
export function aloft(ra, dec, star) { const H = star - ra, c = Math.cos(dec), s = Math.sin(dec), x = -Math.sin(H) * c, z = -(s * Math.cos(LAT) - c * Math.cos(H) * Math.sin(LAT)); return [x * CT - z * ST, Math.sin(LAT) * s + Math.cos(LAT) * c * Math.cos(H), z * CT + x * ST]; }          // turned with the map (region.js)
// Added on top of what is there, leaving alpha alone, because the clouds read smoke from it
const ADD = { depthTest: false, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// The dark seas of the moon, at their real places: longitude, latitude, half-widths in degrees, darkness
const SEAS = [[-16, 33, 19, 16, 1], [18, 28, 11, 10, 1], [31, 8, 13, 12, 1], [59, 17, 8, 7, 1.1], [51, -8, 11, 13, .8], [35, -15, 6, 6, .8], [-15, -21, 12, 9, .8], [-39, -24, 7, 7, .95], [-55, 12, 20, 26, .85], [-23, -10, 13, 9, .6], [4, 13, 5, 5, .8], [0, 56, 32, 4, .7], [-43, 44, 5, 5, .7]];

export class NightSky {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.star = 0;
    this.look = { night: { value: 0 }, veil: { value: 0 }, size: { value: 1 }, turn: { value: new THREE.Matrix3() }, tick: { value: 0 } };
    fetch('stars.json').then(r => r.ok ? r.json() : null).then(d => d && this.fill(d)).catch(() => { });
    // the moon: a ball lit from where the sun is
    const P = SEAS.map(([l, b]) => new THREE.Vector3(Math.sin(l * R) * Math.cos(b * R), Math.sin(b * R), Math.cos(l * R) * Math.cos(b * R))), W = SEAS.map(q => new THREE.Vector3(1 / (q[2] * R), 1 / (q[3] * R), q[4]));
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...ADD, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { sun: { value: new THREE.Vector3(0, 0, 1) }, sea: { value: P }, wide: { value: W }, power: { value: 1 }, red: { value: 0 } },
      vertexShader: 'varying vec2 u; void main() { u = position.xy * 1.04; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 sun, sea[${SEAS.length}], wide[${SEAS.length}]; uniform float power, red;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        void main() { float r = length(u), e = fwidth(r), a = 1. - smoothstep(1. - e, 1. + e * .5, r); if (a <= 0.) discard; vec3 n = vec3(u, sqrt(max(0., 1. - r * r))); vec2 w = u * 5. + 3.; float f = ns(w) * .5 + ns(w * 2.3) * .3 + ns(w * 5.1) * .2, d = 0.;
          for (int i = 0; i < ${SEAS.length}; i++) { vec3 q = n - sea[i]; d = max(d, wide[i].z * smoothstep(1.25, .7, length(vec2(q.x, q.y) * wide[i].xy) + (f - .5) * .9)); }
          float ray = smoothstep(.2, .0, length(n - vec3(-.14, -.683, .717)) + (f - .5) * .12) * .25 + smoothstep(.1, .0, length(n - vec3(-.337, .167, .926))) * .22, tone = (1. - .5 * d) * (.86 + .28 * f) + ray, lit = smoothstep(-.03, .22, dot(n, sun)); vec3 c = mix(vec3(.93, .95, 1.), vec3(1., .72, .42), red) * tone * (lit + .012) * power; gl_FragColor = vec4(c * a, a); }` })); this.moon.renderOrder = -3; this.moon.frustumCulled = false; this.group.add(this.moon);
  }
  fill({ n, s }) {
    const P = new Float32Array(n * 3), C = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const ra = s[i * 4] / 20 * R, dec = s[i * 4 + 1] / 20 * R, m = s[i * 4 + 2] / 10, t = Math.max(-.3, Math.min(1.7, s[i * 4 + 3] / 10)); P.set([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], i * 3); const warm = Math.max(0, t - .35) * .6, cold = Math.max(0, .35 - t) * .7; C.set([1 - cold * .55, 1 - warm * .32 - cold * .2, 1 - warm * .8, 10 ** (-.4 * .78 * m)], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('tint', new THREE.BufferAttribute(C, 4));
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: this.look,
      vertexShader: `attribute vec4 tint; uniform mat3 turn; uniform float night, veil, size, tick; varying vec4 k; void main() { vec3 d = turn * position; float air = smoothstep(-.005, .3, d.y), beat = sin(tick * (7. + fract(position.x * 91.) * 9.) + position.y * 400.) * .5 + sin(tick * 13. + position.z * 900.) * .5; float I = tint.a * night * veil * (.12 + .88 * air) * step(0., d.y) * (1. + beat * .32 * (1. - air * .75)); gl_Position = projectionMatrix * modelViewMatrix * vec4(d * 40000., 1.); float s = clamp(1.7 + 1.5 * sqrt(tint.a), 1.7, 4.2) * size; gl_PointSize = s; k = vec4(tint.rgb * mix(vec3(1., .74, .5), vec3(1.), air), I * 5.5 / max(1., size * size * .6)); if (I < .002) gl_Position.w = -1.; }`,
      fragmentShader: 'varying vec4 k; void main() { vec2 q = gl_PointCoord * 2. - 1.; float f = exp(-dot(q, q) * 3.2); gl_FragColor = vec4(k.rgb * k.a * f, 0.); }' }));
    this.stars.renderOrder = -4; this.stars.frustumCulled = false; this.group.add(this.stars); this.set(this.W || null);
  }
  // W: from conditions() in weather.js
  set(W) {
    if (!W) return; this.W = W; this.group.visible = W.night > .25; const x = aloft(0, 0, W.star), y = aloft(Math.PI / 2, 0, W.star), z = aloft(0, Math.PI / 2, W.star); this.look.turn.value.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]);
    this.look.night.value = Math.max(0, W.night - .25) / .75; 
    const [az, el] = W.moonAt, a = az * Math.PI * 2, d = this.at = new THREE.Vector3(Math.cos(el) * Math.sin(a), Math.sin(el), -Math.cos(el) * Math.cos(a)), up = W.night >= .3 && el > -.01; this.moon.visible = up && W.moon > .01;
    // lit edge: towards the west while it grows, the east while it shrinks. Drawn a little over life size, as it looks to the eye
    const k = Math.acos(Math.max(-1, Math.min(1, 2 * W.moon - 1))), way = W.waxing ? 1 : -1, lean = .55 * Math.sin((az - .5) * Math.PI * 2); this.moon.position.copy(d).multiplyScalar(39000); this.moon.scale.setScalar(39000 * .0072); this.moon.up.set(0, 1, 0); this.moon.lookAt(0, 0, 0); this.moon.rotateZ(lean); this.moon.material.uniforms.sun.value.set(Math.sin(k) * way, 0, Math.cos(k)); this.moon.material.uniforms.red.value = Math.max(0, 1 - Math.max(0, el) / .3); this.veil(W.grey, W.haze);
  }
  // What the haze and the grey above the eye take away
  veil(grey, haze) {
    if (!this.W) return; this.look.veil.value = (1 - .6 * this.W.moonlight) * (1 - grey) / (1 + (haze - 1) * .4); this.moon.material.uniforms.power.value = .95 * (1 - grey * .97);
  }
  update(cam, high, dt) { if (!this.group.visible) return; this.group.position.copy(cam.position); this.look.size.value = Math.max(1, high / 900); this.look.tick.value = (this.look.tick.value + dt) % 600; }
}
