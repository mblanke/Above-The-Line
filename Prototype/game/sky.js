// The air: a sky that belongs to the sun's position, haze that thickens near the ground, solid clouds you can fly into,
// the shadows they and the houses throw, and the last steps from light to picture (glow, film curve, colour).
import * as THREE from 'three';

// Every surface asks the same question of the air, so land, sky and cloud meet without a seam.
// The fog colour carries the weather: red is how overcast it is, green the sun's bearing (turns), blue its height (radians).
export const AIR = /* glsl */ `
  vec3 sunAt(vec3 w) { float a = w.g * 6.2831853, c = cos(w.b); return vec3(c * sin(a), sin(w.b), -c * cos(a)); }
  vec3 skyAt(vec3 d, vec3 w) {
    float h = max(d.y, 0.), mu = max(dot(d, sunAt(w)), 0.), low = smoothstep(.5, .12, w.b);
    vec3 c = mix(mix(vec3(.075, .2, .47), vec3(.09, .16, .34), low), mix(vec3(.5, .66, .82), vec3(.62, .56, .52), low), exp(-h * 4.4));
    c = mix(c, mix(vec3(.72, .74, .72), vec3(.95, .62, .36), low * (.35 + .65 * mu)), exp(-h * 12.) * .7);
    c += mix(vec3(1., .74, .44), vec3(1.15, .5, .2), low) * (pow(mu, 6.) * .2 + pow(mu, 40.) * .42) * (.3 + .7 * exp(-h * 2.5));
    return mix(c, mix(vec3(.4, .45, .52), vec3(.66, .68, .68), exp(-h * 5.)) * (1. - low * .35), w.r);
  }
  vec3 hazeAt(vec3 ray, vec3 w) { vec3 d = normalize(ray); d.y = max(d.y, 0.) * .35 + .012; return skyAt(normalize(d), w); }
  // How much of a thing still shows through the air between: 1 is clear
  float clear(vec3 ray, float y0, float thick) {
    const float H = 1500.; float a = max(y0, 0.), b = max(y0 + ray.y, 0.), dy = b - a, m = abs(dy) < 4. ? exp(-a / H) : (exp(-a / H) - exp(-b / H)) * H / dy, x = thick * length(ray) * m; return exp(-x - x * x * x * .22);
  }`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vRay;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vRay;\n' + AIR + '\n#endif';
C.fog_fragment =
  '#ifdef USE_FOG\n gl_FragColor.rgb = mix(hazeAt(vRay, fogColor), gl_FragColor.rgb, clear(vRay, cameraPosition.y, fogDensity));\n#endif';

const FULL = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
// Cloud shapes: one tiling block of noise. Red: billows. Green, blue, alpha: rounded lumps, each finer than the last.
const NOISE = /* glsl */ `precision highp float; varying vec2 u; uniform float z;
  vec3 h3(vec3 p, float n) { p = mod(p, n); p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float cells(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i; float d = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int w = -1; w < 2; w++) { vec3 g = vec3(x, y, w), r = g + h3(i + g, n) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
  float grad(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i, s = f * f * f * (f * (f * 6. - 15.) + 10.); float r = 0.; for (int k = 0; k < 8; k++) { vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1. - s, s, g); r += w.x * w.y * w.z * dot(h3(i + g + 7., n) * 2. - 1., f - g); } return r; }
  void main() { vec3 p = vec3(u, z); float a = cells(p, 4.) * .625 + cells(p, 8.) * .25 + cells(p, 16.) * .125, b = cells(p, 8.) * .625 + cells(p, 16.) * .25 + cells(p, 32.) * .125, c = cells(p, 16.) * .7 + cells(p, 32.) * .3;
    float g = 0., k = 1.; for (int o = 0; o < 4; o++) { g += grad(p, 4. * exp2(float(o))) * k; k *= .5; } g = clamp(g * .75 + .5, 0., 1.); gl_FragColor = vec4(g, a, b, c); }`;
const CLOUD = /* glsl */ `precision highp float; precision highp sampler3D; uniform sampler3D noise; uniform vec4 deck; uniform vec2 drift; uniform vec3 wx;     // deck: base, top, cover, thickness
  float amount(vec2 p) { p += drift; float a = textureLod(noise, vec3(p / 21000., .31), 0.).r, b = textureLod(noise, vec3(p / 7300., .77), 0.).r; return smoothstep(0., .16, a * .55 + b * .45 - mix(.68, .32, deck.z)); }
  float cloud(vec3 p, float fine) {      // flat grey foot, domed body, cauliflower head: each cloud is as tall as it is wide of its edge
    float h = (p.y - deck.x) / (deck.y - deck.x); if (h <= 0. || h >= 1.) return 0.; float c = amount(p.xz); if (c <= .01) return 0.; vec3 q = p + vec3(drift.x, 0., drift.y); vec4 n = textureLod(noise, q / 4700., 0.);
    float top = c * (.42 + .75 * n.r), dome = smoothstep(0., .07, h) * (1. - smoothstep(top * .45, top, h)), lump = (n.r * .35 + n.g * .4 + n.b * .25 - .56) * 2.6, d = dome * min(1., .45 + c) - .5 + lump * .75; if (d <= 0.) return 0.; if (fine < 0.) return clamp(d * .9, 0., 1.); if (fine <= 0.) return clamp(d * 3., 0., 1.);
    // three sizes of billow bitten out of the edge; near the foot they turn inside out into wisps
    vec4 m = textureLod(noise, q / 810., 0.); float e = m.g * .55 + m.b * .27; e += fine > 1. ? textureLod(noise, q.zxy / 219., 0.).g * .18 : .1; e = 1. - smoothstep(.3, .82, e); e = mix(e, .8 - e * .8, 1. - smoothstep(.02, .16, h)); d -= e * .5 * (1. - smoothstep(.15, .8, d)); return clamp(d * 5., 0., 1.);
  }
  float shade(vec3 p, vec3 s) { if (p.y > deck.y || s.y < .05) return 1.; float od = 0.; for (int i = 0; i < 3; i++) { float y = mix(deck.x, deck.y, .08 + float(i) * .13); if (y > p.y) od += cloud(p + s * (y - p.y) / s.y, -1.); } return mix(.16, 1., exp(-od * 4.)); }`;
const LOOK =
  'uniform mat4 back; uniform vec3 eye; uniform highp sampler2D depth; varying vec2 u; vec3 rayAt(vec2 q, float z) { vec4 p = back * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }'; // back works from the eye, so far places keep their digits
const MARCH = /* glsl */ `${CLOUD}${AIR}${LOOK} uniform float thick, tick; uniform vec2 size;
  float hg(float c, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796; }
  void main() {
    float z = texture2D(depth, u).r; vec3 far = rayAt(u, .5), d = normalize(far); float end = z >= 1. ? 1e6 : length(rayAt(u, z)); if (end < 400.) end = d.y < 0. ? (eye.y - 40.) / -d.y : 1e6;
    float t0 = 0., t1 = 0.; if (eye.y < deck.x) { if (d.y > .001) { t0 = (deck.x - eye.y) / d.y; t1 = (deck.y - eye.y) / d.y; } } else if (eye.y > deck.y) { if (d.y < -.001) { t0 = (deck.y - eye.y) / d.y; t1 = (deck.x - eye.y) / d.y; } } else t1 = d.y > .001 ? (deck.y - eye.y) / d.y : d.y < -.001 ? (deck.x - eye.y) / d.y : 3e4;
    t1 = min(min(t1, end), 34000.); if (t1 <= t0) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    vec2 px = floor(u * size); float jit = fract(52.9829189 * fract(dot(px + 5.588238 * tick, vec2(.06711056, .00583715))));
    vec3 s = sunAt(wx); float mu = dot(d, s), low = smoothstep(.5, .12, wx.b), T = 1., where = 0., sum = 0.; vec3 L = vec3(0.), sunC = mix(vec3(1., .94, .84), vec3(1.05, .6, .32), low) * (1. - wx.r * .75) * 9.2, up = skyAt(vec3(0., 1., 0.), wx) * .6 + mix(vec3(.3, .33, .38), vec3(.34, .29, .28), low), down = vec3(.2, .19, .15);
    // Light that has bounced once, twice and many times inside the cloud: each round reaches deeper and forgets its direction
    vec3 ph = vec3(mix(hg(mu, .78), hg(mu, -.22), .4), mix(hg(mu, .42), hg(mu, -.12), .5) * .62, .0796 * .36); float t = t0, coarse = 1., wide = 0.;
    for (int i = 0; i < STEPS; i++) { if (t > t1 || T < .012) break; float small = FINE + t * .0065, big = small * 3.6; vec3 p = eye + d * (t + jit * (coarse > .5 ? big : small)); 
      if (coarse > .5) { if (cloud(p, 0.) > 0.) { coarse = 0.; wide = 0.; t = max(t0, t - big * .6); } else t += big; continue; }
      float n = cloud(p, t < 7000. ? 2. : 1.); if (n <= 0.) { t += small; if (++wide > 5.) coarse = 1.; continue; } wide = 0.;
      float od = 0., q = 22.; vec3 a = p; for (int k = 0; k < LIGHT; k++) { a += s * q; od += cloud(a, k < 2 ? 1. : 0.) * q; q *= float(LIGHT) > 5. ? 1.75 : float(LIGHT) > 3. ? 2.8 : 4.3; } od *= deck.w;
      float h = (p.y - deck.x) / (deck.y - deck.x); vec3 deep = vec3(exp(-od), exp(-od * .33), exp(-od * .06)); float sugar = 1. - .5 * exp(-n * 4.);
      vec3 c = sunC * dot(ph, deep) * sugar + mix(down, up, .3 + .7 * smoothstep(0., .45, h)) * (.42 + .36 * smoothstep(0., .5, h)) * (1. - .5 * cloud(p + vec3(0., 75., 0.), 1.)) * (1. + wx.r * 1.2);
      float e = exp(-n * deck.w * small * 1.15), w = T * (1. - e); L += c * w; where += t * w; sum += w; T *= e; t += small;
    }
    if (sum > 0.) { float far = where / sum, k = clear(d * far, eye.y, thick * .8); L = L * k + hazeAt(d, wx) * sum * (1. - k); } gl_FragColor = vec4(L, T);
  }`;
// Each frame looks at the clouds from slightly different depths; this keeps a running average that follows the eye
const KEEP = /* glsl */ `${LOOK} uniform sampler2D now, was; uniform mat4 ahead; uniform vec3 moved; uniform vec4 deck; uniform vec2 px; uniform float fresh;
  void main() { vec4 c = texture2D(now, u), lo = c, hi = c, m = vec4(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec4 k = texture2D(now, u + vec2(x, y) * px); lo = min(lo, k); hi = max(hi, k); m += k; } m /= 9.;
    vec3 d = normalize(rayAt(u, .5)); float t = eye.y < deck.x ? (deck.x + 250. - eye.y) / max(d.y, .02) : eye.y > deck.y ? (eye.y - deck.y + 250.) / max(-d.y, .02) : 1500.; vec4 q = ahead * vec4(d * clamp(t, 300., 20000.) + moved, 1.); vec2 v = q.xy / q.w * .5 + .5; bool ok = q.w > 0. && min(min(v.x, v.y), min(1. - v.x, 1. - v.y)) > 0. && fresh < .5;
    vec4 wide = (hi - lo) * .35; gl_FragColor = ok ? mix(clamp(texture2D(was, v), lo - wide, hi + wide), mix(m, c, .6), .07) : m; }`;
const MIX = /* glsl */ `${CLOUD}${AIR}${LOOK} uniform sampler2D light, clouds, tall; uniform vec2 small; uniform float thick, tallOn; uniform mat4 tallAt;
  #include <packing>
  void main() {
    vec3 c = texture2D(light, u).rgb; if (!(c.r + c.g + c.b < 1e4 && c.r + c.g + c.b > -1.)) { c = vec3(0.); float n = 0.; for (int i = 0; i < 4; i++) { vec3 k = texture2D(light, u + (vec2(i & 1, i >> 1) * 2. - 1.) * 1.5 / vec2(textureSize(light, 0))).rgb; if (k.r + k.g + k.b < 1e4 && k.r + k.g + k.b > -1.) { c += k; n++; } } c /= max(n, 1.); } c = max(c, 0.); float z = texture2D(depth, u).r;
    if (z >= 1.) { vec2 q = 1. / vec2(textureSize(depth, 0)); vec4 k = vec4(texture2D(depth, u + vec2(q.x, 0.)).r, texture2D(depth, u - vec2(q.x, 0.)).r, texture2D(depth, u + vec2(0., q.y)).r, texture2D(depth, u - vec2(0., q.y)).r); float lone = max(max(k.x, k.y), max(k.z, k.w)); if (lone < 1.) z = lone; }        // sky through a hairline in the ground
    if (z < 1.) { vec3 m = vec3(0.); float top = 0., g = dot(c, vec3(.3, .6, .1)); for (int i = 0; i < 4; i++) { vec3 k = texture2D(light, u + (i < 2 ? vec2(float(i) * 2. - 1., 0.) : vec2(0., float(i) * 2. - 5.)) / vec2(textureSize(light, 0))).rgb; m += k; top = max(top, dot(k, vec3(.3, .6, .1))); } if (g > top * 1.2 && g < 1.5 && top < 1e4) c = m / 4.; }        // a lone pale dot; tracers are far brighter and stay
    vec3 s = sunAt(wx); bool sky = z >= 1.; float smoke = clamp(1. - texture2D(light, u).a, 0., 1.); vec3 r = rayAt(u, sky ? .5 : z); float L = sky ? 1e6 : length(r);
    if (!sky) { vec3 p = eye + r; float lit = mix(shade(p, s), 1., wx.r * .8);
      if (tallOn > .5 && L > 13. && L < 1500.) { vec4 q = tallAt * vec4(p, 1.); vec3 k = q.xyz / q.w; vec2 rim = min(k.xy, 1. - k.xy); float in1 = smoothstep(0., .06, min(rim.x, rim.y)); if (in1 > 0. && k.z < 1.) { float a = 0., T = float(textureSize(tall, 0).x); for (int i = 0; i < 5; i++) { vec2 o = i < 1 ? vec2(0.) : vec2(i & 1, (i >> 1) & 1) * 2. - 1.; vec2 g = k.xy * T + o * .9 - .5, f = fract(g); g = (floor(g) + .5) / T; float e = 1. / T, b = k.z - .0001; vec4 w = vec4(step(b, unpackRGBAToDepth(texture2D(tall, g))), step(b, unpackRGBAToDepth(texture2D(tall, g + vec2(e, 0.)))), step(b, unpackRGBAToDepth(texture2D(tall, g + vec2(0., e)))), step(b, unpackRGBAToDepth(texture2D(tall, g + e)))); a += mix(mix(w.x, w.y, f.x), mix(w.z, w.w, f.x), f.y); } lit *= mix(1., mix(.08, 1., a / 5.), in1 * smoothstep(13., 22., L)); } }
      if (lit < .999) { float k = clear(r, eye.y, thick); vec3 h = hazeAt(r, wx) * (1. - k), body = max(c - h, 0.); c = mix(h + body * mix(vec3(.27, .34, .47), vec3(1.), lit), c, smoke); } }
    if (L >= 400.) { vec4 k = vec4(0.); for (int i = 0; i < 4; i++) k += texture2D(clouds, u + (vec2(i & 1, i >> 1) - .5) * small); k /= 4.; c = mix(c * k.a + k.rgb, c, smoke); }        // smoke leaves no depth, only its cover in alpha: keep the clouds, and their shadows on the ground, behind it
    else if (eye.y > deck.x - 60. && eye.y < deck.y + 60.) { float od = 0.; for (int i = 0; i < 6; i++) od += cloud(eye + r * (float(i) + .5) / 6., 1.) * L / 6.; float T = exp(-od * deck.w); c = c * T + (mix(vec3(.2, .19, .15), skyAt(vec3(0., 1., 0.), wx) * .6 + .33, .68) * .46 * (1. + wx.r * 1.5) + vec3(.2, .185, .16) * (1. - wx.r)) * (1. - T); }
    gl_FragColor = vec4(c, 1.);
  }`;
const DOWN =
  'uniform sampler2D light; uniform vec2 px; uniform float first; varying vec2 u; void main() { vec3 c = texture2D(light, u).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(light, u + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb; c /= 8.; if (first > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.95, 2.6, m); c = min(c, vec3(14.)); } gl_FragColor = vec4(c, 1.); }';
const UP =
  'uniform sampler2D light, more; uniform vec2 px; varying vec2 u; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 s = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(light, u + px * s * .5).rgb * 2. + texture2D(light, u + px * vec2(s.x, 0.) * float(i < 2)).rgb * .5 + texture2D(light, u + px * vec2(0., s.x) * float(i > 1)).rgb * .5; } gl_FragColor = vec4(c / 10. * .85 + texture2D(more, u).rgb, 1.); }';
const FILM = /* glsl */ `uniform sampler2D light, glow; uniform float bright, aspect, tick; varying vec2 u;
  vec3 film(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; c = a / b; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
  void main() { vec3 c = texture2D(light, u).rgb + texture2D(glow, u).rgb * .085; vec2 e = (u - .5) * vec2(aspect, 1.); c *= 1. - .2 * smoothstep(.35, 1.15, length(e)); c = film(c * bright / .6); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, 1.2); c = mix(c, c * c * (3. - 2. * c), .28); c = mix(c * vec3(.97, .995, 1.035), c * vec3(1.03, 1.005, .955), smoothstep(.05, .7, y));
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(.41666)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy + tick, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`;

// A lens that is sharp at one distance: used where the camera is close to something. blur: size of the disc for a point infinitely far away, as a part of the picture's height
const LENS = /* glsl */ `varying vec2 u;
#define v u
 uniform sampler2D light, depth; uniform float sharp, blur, near, far, aspect; float disc(vec2 p) { float d = texture2D(depth, p).r, z = near * far / (far - d * (far - near)); return clamp(blur * (1. - sharp / z), -.014, .014); }
void main() { float c = disc(v), a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283; vec3 s = texture2D(light, v).rgb; float w = 1.; for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + .5) / 56.) * .014, q = float(i) * 2.39996 + a; vec2 p = v + r * vec2(cos(q) / aspect, sin(q)); float o = disc(p); if (o > c) o = min(o, max(c, 0.) * 1.3 + .0004); float k = smoothstep(r - .0012, r + .0012, abs(o)); s += min(texture2D(light, p).rgb, vec3(9.)) * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`;
export const GRADES = {
  4: { steps: 70, fine: 42, light: 3, scale: 0.25, samples: 2, tall: 0 },
  2: { steps: 130, fine: 26, light: 4, scale: 0.5, samples: 4, tall: 4096 },
  1: { steps: 240, fine: 15, light: 6, scale: 0.66, samples: 4, tall: 8192 },
};
export class Sky {
  constructor(renderer, scene, cam, sunDir, lamp, fill) {
    Object.assign(this, { renderer, scene, cam, sunDir, lamp, fill });
    this.wx = new THREE.Color(0, 0.35, 0.47);
    this.fog = scene.fog = new THREE.FogExp2(0, 4.1e-5);
    this.fog.color = this.wx;
    this.wxv = new THREE.Vector3();
    this.drift = new THREE.Vector2();
    this.deck = new THREE.Vector4(1650, 2750, 0.5, 0.03);
    this.eye = new THREE.Vector3();
    this.back = new THREE.Matrix4();
    this.scale = 1;
    this.count = 0;
    this.bright = 1;
    renderer.toneMapping = THREE.NoToneMapping;
    this.flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.page = new THREE.Scene();
    this.page.add(this.quad);
    const N = 128,
      T = (this.noise = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false }));
    T.texture.wrapS = T.texture.wrapT = T.texture.wrapR = THREE.RepeatWrapping;
    T.texture.minFilter = T.texture.magFilter = THREE.LinearFilter;
    const m = this.pass(NOISE, { z: { value: 0 } });
    for (let i = 0; i < N; i++) {
      m.uniforms.z.value = (i + 0.5) / N;
      this.draw(m, T, i);
    }
    m.dispose();
    const S = (this.shared = {
      noise: { value: T.texture },
      deck: { value: this.deck },
      drift: { value: this.drift },
      wx: { value: this.wxv },
      back: { value: this.back },
      eye: { value: this.eye },
      depth: { value: null },
      thick: { value: 0 },
    });
    this.mix = this.pass(MIX, {
      ...S,
      light: { value: null },
      clouds: { value: null },
      tall: { value: null },
      small: { value: new THREE.Vector2() },
      tallOn: { value: 0 },
      tallAt: { value: new THREE.Matrix4() },
    });
    this.keep = this.pass(KEEP, {
      now: { value: null },
      was: { value: null },
      ahead: { value: new THREE.Matrix4() },
      moved: { value: new THREE.Vector3() },
      deck: S.deck,
      back: S.back,
      eye: S.eye,
      depth: S.depth,
      px: { value: new THREE.Vector2() },
      fresh: { value: 1 },
    });
    this.down = this.pass(DOWN, { light: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = this.pass(UP, { light: { value: null }, more: { value: null }, px: { value: new THREE.Vector2() } });
    this.film = this.pass(FILM, {
      light: { value: null },
      glow: { value: null },
      bright: { value: 1 },
      aspect: { value: 1.6 },
      tick: { value: 0 },
    });
    // the dome: sky, sun and high thin cloud
    const dome = (this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(45000, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: { wx: S.wx, noise: S.noise, drift: S.drift },
        vertexShader:
          'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform vec3 wx; uniform vec2 drift; varying vec3 d; ${AIR} void main() { vec3 n = normalize(d), s = sunAt(wx); vec3 c = skyAt(n, wx); float mu = dot(n, s); if (n.y > .015) { vec2 q = n.xz / (n.y + .06) * .16 + drift / 90000.; float w = textureLod(noise, vec3(q.x * .55 + q.y * .3, q.y * 1.7, .4), 0.).r * .6 + textureLod(noise, vec3(q * vec2(1.4, 3.1), .9), 0.).r * .4; w = smoothstep(.5, .8, w) * smoothstep(.02, .22, n.y) * .5; c = mix(c, skyAt(normalize(vec3(n.x, .05, n.z)), wx) * 1.12 + vec3(1., .85, .6) * pow(max(mu, 0.), 10.) * .5, w * (1. - wx.r)); } c += mix(vec3(1., .9, .72), vec3(1.2, .62, .28), smoothstep(.5, .12, wx.b)) * (smoothstep(.99988, .99996, mu) * 90. + pow(max(mu, 0.), 1800.) * 5.) * (1. - wx.r); gl_FragColor = vec4(c, 1.); }`,
      }),
    ));
    dome.renderOrder = -5;
    dome.frustumCulled = false;
    scene.add(dome);
    // a second lamp that lights nothing: it only draws the long shadows of houses and trees
    const tall = (this.tall = new THREE.DirectionalLight(0xffffff, 1e-6));
    tall.castShadow = false;
    Object.assign(tall.shadow.camera, { left: -850, right: 850, top: 850, bottom: -850, near: 10, far: 5200 });
    tall.shadow.autoUpdate = false;
    tall.shadow.bias = -0.00002;
    scene.add(tall, tall.target);
    this.casters = () => [];
    this.grade('2');
    this.weather({});
  }
  pass(fragmentShader, uniforms, defines = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: FULL,
      fragmentShader,
      uniforms,
      defines,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  }
  draw(m, target, layer = 0) {
    this.quad.material = m;
    this.renderer.setRenderTarget(target, layer);
    this.renderer.render(this.page, this.flat);
  }
  grade(d) {
    const G = (this.G = GRADES[d] || GRADES[2]);
    this.march?.dispose();
    this.march = this.pass(
      MARCH,
      { ...this.shared, size: { value: new THREE.Vector2() }, tick: { value: 0 } },
      { STEPS: G.steps, FINE: G.fine.toFixed(1), LIGHT: G.light },
    );
    const t = this.tall;
    t.castShadow = !!G.tall;
    if (G.tall && t.shadow.mapSize.x !== Math.min(G.tall, this.renderer.capabilities.maxTextureSize)) {
      t.shadow.mapSize.setScalar(Math.min(G.tall, this.renderer.capabilities.maxTextureSize));
      t.shadow.map?.dispose();
      t.shadow.map = null;
    }
    this.tallFor = null;
    this.w = 0;
  }
  // hour: morning, noon or evening. cover: 0 to 1. The sun's bearing and height are right for Arras in April.
  weather({ hour = 'morning', cover = 0.45, haze = 1, grey = 0 }) {
    const [az, el] = { morning: [0.32, 0.5], early: [0.262, 0.24], noon: [0.5, 0.87], evening: [0.765, 0.2] }[hour];
    this.wx.setRGB(grey, az, el, THREE.LinearSRGBColorSpace);
    this.wxv.set(grey, az, el);
    const a = az * Math.PI * 2,
      c = Math.cos(el),
      low = Math.max(0, Math.min(1, (0.5 - el) / 0.38));
    this.sunDir.set(c * Math.sin(a), Math.sin(el), -c * Math.cos(a));
    this.deck.z = cover;
    this.deck.x = 1650 + grey * 60;
    this.deck.y = 2400 + cover * 700;
    this.fog.density = 4.1e-5 * haze;
    this.lamp.color.setRGB(1, 0.86 - low * 0.22, 0.68 - low * 0.34, THREE.LinearSRGBColorSpace);
    this.lamp.intensity = (4.5 - low * 0.5) * (1 - grey * 0.55);
    this.fill.color.setRGB(0.58 + low * 0.03, 0.67 - low * 0.05, 0.8 - low * 0.1, THREE.LinearSRGBColorSpace);
    this.fill.intensity = 1.55 + grey * 0.5;
    this.tallFor = null;
    this.tallFrom = null;
  }
  size() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()),
      q = this.G.scale * this.scale;
    if (s.x === this.w && s.y === this.h && q === this.q) return;
    this.w = s.x;
    this.h = s.y;
    this.q = q;
    for (const t of [this.A, this.B, this.K, ...(this.old || []), ...(this.chain || [])]) {
      t?.depthTexture?.dispose();
      t?.dispose();
    }
    const o = { type: THREE.HalfFloatType, depthBuffer: false },
      A = (this.A = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: this.G.samples }));
    A.depthTexture = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType);
    this.B = new THREE.WebGLRenderTarget(s.x, s.y, o);
    this.K = new THREE.WebGLRenderTarget(Math.max(1, (s.x * q) | 0), Math.max(1, (s.y * q) | 0), o);
    this.old = [0, 1].map(() => this.K.clone());
    this.fresh = 1;
    this.chain = [0, 1, 2, 3, 4, 5].map(i => new THREE.WebGLRenderTarget(Math.max(2, s.x >> (i + 1)), Math.max(2, s.y >> (i + 1)), o));
    this.wide = [0, 1, 2, 3, 4].map(() => null);
  }
  // Long shadows are drawn again only when the eye has moved on
  shadows() {
    const t = this.tall,
      e = this.cam.position;
    if (!this.G.tall || e.y > 1400) {
      this.mix.uniforms.tallOn.value = 0;
      return;
    }
    const f = this.cam.getWorldDirection(new THREE.Vector3());
    f.y = 0;
    f.normalize();
    const at = new THREE.Vector3(e.x + f.x * 560, 0, e.z + f.z * 560);
    let draw = false;
    if (!this.tallFor || at.distanceTo(this.tallFor) > 160 || this.casters() !== this.tallFrom) {
      this.tallFor = at;
      this.tallFrom = this.casters();
      t.target.position.copy(at);
      t.position.copy(at).addScaledVector(this.sunDir, 2600);
      t.updateMatrixWorld();
      t.target.updateMatrixWorld();
      t.shadow.needsUpdate = draw = true;
    }
    for (const g of this.tallFrom || [])
      g?.traverse(o => {
        if (o.isMesh) o.castShadow = draw;
      });
    this.mix.uniforms.tallOn.value = 1;
  }
  // Gets everything ready to draw that is still hidden (muzzle flash, smoke, flying cases), so that the first shot does not stop the picture
  // Builds every program before the fight. hidden: things kept out of sight only to be made ready. One real frame with them in it builds the shadow programs too
  warm(hidden = null) {
    this.size();
    this.renderer.setRenderTarget(this.A);
    this.renderer.compile(this.scene, this.cam);
    if (hidden) {
      hidden.visible = true;
      this.renderer.render(this.scene, this.cam);
      hidden.visible = false;
    }
    this.renderer.setRenderTarget(null);
  }
  // The same without holding everything up: done when the graphics card has them all
  warmLater() {
    this.size();
    this.renderer.setRenderTarget(this.A);
    const done = this.renderer.compileAsync(this.scene, this.cam);
    this.renderer.setRenderTarget(null);
    return done;
  }
  render() {
    const { renderer: R, cam } = this,
      U = this.mix.uniforms;
    this.size();
    this.count++;
    cam.updateMatrixWorld();
    this.shadows();
    this.dome.position.copy(cam.position);
    this.eye.copy(cam.position);
    const V = cam.matrixWorldInverse.clone().setPosition(0, 0, 0);
    this.back.multiplyMatrices(cam.projectionMatrix, V).invert();
    this.shared.thick.value = this.fog.density;
    R.setRenderTarget(this.A);
    R.render(this.scene, cam);
    this.triangles = R.info.render.triangles;
    this.shared.depth.value = this.A.depthTexture;
    if (this.tall.shadow.map) {
      U.tall.value = this.tall.shadow.map.texture;
      U.tallAt.value.copy(this.tall.shadow.matrix);
    } else U.tallOn.value = 0;
    this.march.uniforms.size.value.set(this.K.width, this.K.height);
    this.march.uniforms.tick.value = this.count % 64;
    this.draw(this.march, this.K);
    const Q = this.keep.uniforms,
      [was, now] = this.old;
    this.old.reverse();
    Q.now.value = this.K.texture;
    Q.was.value = was.texture;
    Q.px.value.set(1 / this.K.width, 1 / this.K.height);
    Q.ahead.value.copy(this.last || cam.projectionMatrix);
    Q.moved.value.copy(cam.position).sub(this.lastEye || cam.position);
    Q.fresh.value = this.fresh || Q.moved.value.length() > 400 ? 1 : 0;
    this.fresh = 0;
    this.draw(this.keep, now);
    this.last = this.last || new THREE.Matrix4();
    this.last.multiplyMatrices(cam.projectionMatrix, V);
    this.lastEye = (this.lastEye || new THREE.Vector3()).copy(cam.position);
    U.light.value = this.A.texture;
    U.clouds.value = now.texture;
    U.small.value.set(1 / this.K.width, 1 / this.K.height);
    this.draw(this.mix, this.B);
    if (this.lens) {
      const l = (this.blur ||= this.pass(LENS, {
          light: { value: null },
          depth: this.shared.depth,
          sharp: { value: 1 },
          blur: { value: 0 },
          near: { value: 0 },
          far: { value: 0 },
          aspect: { value: 1 },
        })),
        q = l.uniforms;
      if (!this.B2 || this.B2.width !== this.B.width || this.B2.height !== this.B.height) {
        this.B2?.dispose();
        this.B2 = this.B.clone();
      }
      q.light.value = this.B.texture;
      q.sharp.value = this.lens.sharp;
      q.blur.value = this.lens.blur;
      q.near.value = cam.near;
      q.far.value = cam.far;
      q.aspect.value = this.w / this.h;
      this.draw(l, this.B2);
      [this.B, this.B2] = [this.B2, this.B];
    }
    let from = this.B;
    const D = this.down.uniforms,
      P = this.up.uniforms,
      c = this.chain;
    c.forEach((t, i) => {
      D.light.value = from.texture;
      D.px.value.set(1 / from.width, 1 / from.height);
      D.first.value = i ? 0 : 1;
      this.draw(this.down, t);
      from = t;
    });
    this.rise ||= [];
    let g = c[c.length - 1];
    for (let i = c.length - 2; i >= 0; i--) {
      let t = this.rise[i];
      if (!t || t.width !== c[i].width || t.height !== c[i].height) {
        t?.dispose();
        t = this.rise[i] = c[i].clone();
      }
      P.light.value = g.texture;
      P.more.value = c[i].texture;
      P.px.value.set(1 / g.width, 1 / g.height);
      this.draw(this.up, t);
      g = t;
    }
    const F = this.film.uniforms;
    F.light.value = this.B.texture;
    F.glow.value = g.texture;
    F.bright.value = this.bright;
    F.aspect.value = this.w / this.h;
    F.tick.value = this.count % 60;
    this.draw(this.film, null);
  }
}
