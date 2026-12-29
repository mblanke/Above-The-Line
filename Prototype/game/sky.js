// The air: a sky that belongs to the sun's position, haze that thickens near the ground, solid clouds you can fly into,
// the shadows they and the houses throw, and the last steps from light to picture (glow, film curve, colour).
import * as THREE from 'three';
import { picture } from './kit.js';
import { breath } from './pieces.js';
import { conditions, overhead } from './weather.js';
import { NightSky, aloft } from './night.js';

// Every surface asks the same question of the air, so land, sky and cloud meet without a seam.
// The fog colour carries the weather: red is how overcast it is, green the sun's bearing (turns), blue its height (radians).
export const AIR = /* glsl */ `
  vec3 sunAt(vec3 w) { float a = w.g * 6.2831853, c = cos(w.b); return vec3(c * sin(a), sin(w.b), -c * cos(a)); }
  // At night the bearing carries whole turns, which change nothing for sine and cosine: 1 to 64 as the sun sinks to 12 degrees down, 65 to 128 by how much light the moon gives.
  // From then on the bearing and height are the moon's
  float nightOf(vec3 w) { return min(floor(w.g) / 64., 1.); }
  float moonOf(vec3 w) { return max(floor(w.g) - 64., 0.) / 64.; }
  // How much light there is, against a day with the sun up. Real nights are far darker still; the eye, like a camera, opens up
  float dimOf(vec3 w) { return w.g < 1. ? 1. : exp(-nightOf(w) * 3.1) + moonOf(w) * .075; }
  vec3 lampAt(vec3 w) { float n = nightOf(w); return w.g < 1. ? vec3(1.) : w.g < 65. ? vec3(1., .36, .2) * .5 * max(0., 1. - n / .42) : vec3(.66, .8, 1.) * .12 * moonOf(w); }
  vec3 darkSky(vec3 d, vec3 w) {
    float n = nightOf(w), m = moonOf(w), h = max(d.y, 0.); vec3 s = sunAt(w), zen = mix(vec3(.05, .115, .3), vec3(.0032, .0062, .016), sqrt(n)), hor = mix(vec3(.3, .33, .42), vec3(.014, .02, .033), sqrt(n)), c = mix(zen, hor, exp(-h * 3.6));
    if (w.g < 65.) { float a = dot(normalize(d.xz + 1e-5), normalize(s.xz + 1e-5)), g = pow(.5 + .5 * a, 2.4), k = 1. - n;       // the glow over where the sun went down: red below, amber, then pale green; and the earth's own shadow rising opposite
      c += (vec3(1.15, .36, .1) * exp(-h * mix(9., 22., n)) + vec3(.62, .4, .16) * exp(-h * mix(4.4, 10., n)) * .8 + vec3(.12, .2, .16) * exp(-h * 2.6) * .7) * g * k * k * k * 1.15; c += vec3(.3, .13, .17) * exp(-pow((h - .17) / .1, 2.)) * (.5 - .5 * a) * max(0., 1. - n * 2.6); c *= 1. - .35 * smoothstep(.12, 0., h) * (.5 - .5 * a) * max(0., 1. - n * 2.);
    } else { float mu = max(dot(d, s), 0.); c += m * (mix(vec3(.0022, .0055, .015), vec3(.017, .026, .042), exp(-h * 4.2)) + vec3(.6, .72, 1.) * (pow(mu, 5.) * .016 + pow(mu, 60.) * .03 + pow(mu, 900.) * .09)); }
    return mix(c, vec3(.36, .42, .52) * mix(.34, .5, exp(-h * 4.)) * dimOf(w), w.r);
  }
  vec3 skyAt(vec3 d, vec3 w) {
    if (w.g >= 1.) return darkSky(d, w);
    float h = max(d.y, 0.), mu = max(dot(d, sunAt(w)), 0.), low = smoothstep(.5, .12, w.b);
    vec3 c = mix(mix(vec3(.04, .135, .4), vec3(.07, .13, .32), low), mix(vec3(.33, .53, .77), vec3(.56, .5, .5), low), exp(-h * 3.6));
    float toward = .5 + .5 * dot(normalize(d.xz + 1e-5), normalize(sunAt(w).xz + 1e-5)); toward *= toward;
    c = mix(c, mix(mix(vec3(.42, .56, .72), vec3(.88, .77, .6), toward), vec3(.95, .6, .34), low * (.35 + .65 * mu)), exp(-h * 9.) * .78);
    c += mix(vec3(1., .74, .44), vec3(1.15, .5, .2), low) * (pow(mu, 5.) * .26 + pow(mu, 40.) * .42) * (.3 + .7 * exp(-h * 2.5));
    return mix(c, mix(vec3(.4, .45, .52), vec3(.66, .68, .68), exp(-h * 5.)) * (1. - low * .35), w.r);
  }
  vec3 hazeAt(vec3 ray, vec3 w) { vec3 d = normalize(ray); d.y = max(d.y, 0.) * .35 + .012; vec3 c = skyAt(normalize(d), w); if (w.g >= 1. && w.g < 65.) c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * vec3(.94, .98, 1.12), .38) * mix(1., .8, smoothstep(.0, -.12, ray.y / length(ray))); return c; }
  // Red light carries farther through haze than blue, so distant land goes blue before it goes pale
  vec3 veil(float k) { return pow(vec3(clamp(k, 0., 1.)), vec3(.74, 1., 1.42)); }
  // How much of a thing still shows through the air between: 1 is clear
  // Fog lying on the land: thick's whole part is how dense it is, 0 none to 12. It fills everything below its lid and thins out over a few metres. fogged() in weather.js is the same sum
  float spill(float y, float lid) { float x = (lid - y) / 12.; return 12. * (x > 30. ? x : log(1. + exp(x))); }
  float mistAt(vec3 ray, float y0, float thick) { float k = floor(thick); if (k < 1.) return 0.; float lid = 40. + 8. * k, dy = ray.y, m = abs(dy) < 2. ? 1. / (1. + exp(clamp((y0 - lid) / 12., -30., 30.))) : abs(spill(y0, lid) - spill(y0 + dy, lid)) / abs(dy); return 3.5e-4 * exp2(k * .42) * length(ray) * m; }
  float clear(vec3 ray, float y0, float thick) {
    const float H = 1500.; float od = mistAt(ray, y0, thick), a = max(y0, 0.), b = max(y0 + ray.y, 0.), dy = b - a, m = abs(dy) < 4. ? exp(-a / H) : (exp(-a / H) - exp(-b / H)) * H / dy, x = fract(thick) * length(ray) * m; return exp(-x - x * x * x * .22 - od);
  }`;
// Paint without shading (smoke trails, shadows of propellers, ropes) counts as lit by the day, unless it is kept out of the haze (fog: false): that is for things that shine by themselves
for (const k of ['basic', 'points', 'sprite']) {
  const L = THREE.ShaderLib[k];
  L.fragmentShader = L.fragmentShader.replace(
    '#include <opaque_fragment>',
    '#ifdef USE_FOG\n outgoingLight *= dimOf(fogColor);\n#endif\n#include <opaque_fragment>',
  );
}
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vRay;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vRay;\n' + AIR + '\n#endif';
C.fog_fragment =
  '#ifdef USE_FOG\n gl_FragColor.rgb = mix(hazeAt(vRay, fogColor), gl_FragColor.rgb, veil(clear(vRay, cameraPosition.y, fogDensity)));\n#endif';

const FULL = 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
// Cloud shapes: one tiling block of noise. Red: billows. Green, blue, alpha: rounded lumps, each finer than the last.
const NOISE = /* glsl */ `precision highp float; varying vec2 u; uniform float z;
  vec3 h3(vec3 p, float n) { p = mod(p, n); p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float cells(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i; float d = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int w = -1; w < 2; w++) { vec3 g = vec3(x, y, w), r = g + h3(i + g, n) - f; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
  float grad(vec3 p, float n) { p *= n; vec3 i = floor(p), f = p - i, s = f * f * f * (f * (f * 6. - 15.) + 10.); float r = 0.; for (int k = 0; k < 8; k++) { vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), w = mix(1. - s, s, g); r += w.x * w.y * w.z * dot(h3(i + g + 7., n) * 2. - 1., f - g); } return r; }
  void main() { vec3 p = vec3(u, z); float a = cells(p, 4.) * .625 + cells(p, 8.) * .25 + cells(p, 16.) * .125, b = cells(p, 8.) * .625 + cells(p, 16.) * .25 + cells(p, 32.) * .125, c = cells(p, 16.) * .7 + cells(p, 32.) * .3;
    float g = 0., k = 1.; for (int o = 0; o < 4; o++) { g += grad(p, 4. * exp2(float(o))) * k; k *= .5; } g = clamp(g * .75 + .5, 0., 1.); gl_FragColor = vec4(g, a, b, c); }`;
const CLOUD = /* glsl */ `precision highp float; precision highp sampler3D; uniform sampler3D noise; uniform vec4 deck; uniform vec2 drift; uniform vec3 wx;     // deck: base, top, cover, thickness
  float amount(vec2 p) { p += drift; float a = textureLod(noise, vec3(p / 21000., .31), 0.).r, b = textureLod(noise, vec3(p / 7300., .77), 0.).r; return max(smoothstep(0., .16, a * .55 + b * .45 - mix(.68, .32, deck.z)), smoothstep(1.05, 1.15, deck.z) * .75); }
  float cloud(vec3 p, float fine) {      // flat grey foot, domed body, cauliflower head: each cloud is as tall as it is wide of its edge
    float h = (p.y - deck.x) / (deck.y - deck.x); if (h <= 0. || h >= 1.) return 0.; float c = amount(p.xz); if (c <= .01) return 0.; vec3 q = p + vec3(drift.x, 0., drift.y); vec4 n = textureLod(noise, q / 4700., 0.);
    float top = c * (1.75 - .75 * c) * (.62 * n.r + .5 * n.g + .5 * n.a), dome = smoothstep(0., .07, h) * (1. - smoothstep(top * .45, top, h)), lump = (n.r * .3 + n.g * .28 + n.b * .22 + n.a * .32 - .62) * 2.9, d = dome * min(1., .45 + c) - .5 + lump * .75; if (deck.z > 1.) { float sheet = smoothstep(1., 1.12, deck.z), sag = (n.r - .5) * .16; d = mix(d, smoothstep(sag, .16 + sag, h + .06) * (1. - smoothstep(.5, .95, h + lump * .1)) - .34 + lump * .3 - .8 * (1. - smoothstep(0., .5, c)), sheet); } if (d <= 0.) return 0.;       // over 1: an unbroken grey layer with a ragged foot
    if (fine < 0.) return clamp(d * .9, 0., 1.); if (fine <= 0.) return clamp(d * 3., 0., 1.);
    float body = d;          // what is left standing far out, where the cloud itself is thin, is mist and not a ball of its own
    // billows bitten out of the edge, deeper in some places than others, then torn: where the air between is dry the rim thins away in threads instead of ending
    vec4 m = textureLod(noise, q / 810., 0.); float e = m.g * .44 + m.b * .28; vec3 w = q + (m.gbr - .5) * 150.; float curl = 0.; if (fine > 1.) { float g = textureLod(noise, w.zxy / 219., 0.).g, b = textureLod(noise, w / 71., 0.).b; e += g * .18 + b * .1; curl = .5 - g * .55 - b * .45; } else e += .137; e = 1. - smoothstep(.39, .6, e); e = mix(e, .85 - e * .8, 1. - smoothstep(.02, .2, h));
    d -= e * mix(.58, .98, smoothstep(.4, .58, n.b)) * (1. - smoothstep(.1, 1., d)); d -= curl * .55 * (1. - smoothstep(.2, 1.1, body)); float rim = smoothstep(.02, .3, body); d = clamp(d * 3.2, 0., 1.); return d * (.35 + .65 * d) * rim * rim;
  }
  float shade(vec3 p, vec3 s) { if (p.y > deck.y || s.y < .05) return 1.; float od = 0.; for (int i = 0; i < 3; i++) { float y = mix(deck.x, deck.y, .08 + float(i) * .13); if (y > p.y) od += cloud(p + s * (y - p.y) / s.y, -1.); } return mix(.16, 1., exp(-od * 4.)); }`;
const LOOK =
  'uniform mat4 back; uniform vec3 eye; uniform highp sampler2D depth; varying vec2 u; vec3 rayAt(vec2 q, float z) { vec4 p = back * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }'; // back works from the eye, so far places keep their digits
const MARCH = /* glsl */ `${CLOUD}${AIR}${LOOK} uniform float thick, tick; uniform vec2 size; uniform vec4 bolt;
  float hg(float c, float g) { return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796; }
  void main() {
    float z = texture2D(depth, u).r; vec3 far = rayAt(u, .5), d = normalize(far); float end = z >= 1. ? 1e6 : length(rayAt(u, z)); if (end < 400.) end = d.y < 0. ? (eye.y - 40.) / -d.y : 1e6;
    float t0 = 0., t1 = 0.; if (eye.y < deck.x) { if (d.y > .001) { t0 = (deck.x - eye.y) / d.y; t1 = (deck.y - eye.y) / d.y; } } else if (eye.y > deck.y) { if (d.y < -.001) { t0 = (deck.y - eye.y) / d.y; t1 = (deck.x - eye.y) / d.y; } } else t1 = d.y > .001 ? (deck.y - eye.y) / d.y : d.y < -.001 ? (deck.x - eye.y) / d.y : 3e4;
    t1 = min(min(t1, end), 34000.); if (t1 <= t0) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    vec2 px = floor(u * size); float jit = fract(52.9829189 * fract(dot(px + 5.588238 * tick, vec2(.06711056, .00583715))));
    vec3 s = sunAt(wx); float mu = dot(d, s), low = smoothstep(.5, .12, wx.b), dark = dimOf(wx), T = 1., where = 0., sum = 0.; vec3 L = vec3(0.), sunC = (wx.g < 1. ? mix(vec3(1., .94, .84), vec3(1.05, .6, .32), low) : lampAt(wx)) * (1. - wx.r * .75) * 9.2, up = skyAt(vec3(0., 1., 0.), wx) * .6 + mix(vec3(.3, .33, .38), vec3(.34, .29, .28), low) * dark, down = vec3(.2, .19, .15);
    // Light that has bounced once, twice and many times inside the cloud: each round reaches deeper and forgets its direction
    vec3 ph = vec3(mix(hg(mu, .78), hg(mu, -.22), .4), mix(hg(mu, .42), hg(mu, -.12), .5) * .62, .0796 * .36); float t = t0, coarse = 1., wide = 0.;
    for (int i = 0; i < STEPS; i++) { if (t > t1 || T < .012) break; float small = FINE + t * .0065, big = small * 3.6; vec3 p = eye + d * (t + jit * (coarse > .5 ? big : small)); 
      if (coarse > .5) { if (cloud(p, 0.) > 0.) { coarse = 0.; wide = 0.; t = max(t0, t - big * .6); } else t += big; continue; }
      float n = cloud(p, t < 7000. ? 2. : 1.); if (n <= 0.) { t += small; if (++wide > 5.) coarse = 1.; continue; } wide = 0.;
      float od = 0., q = 22.; vec3 a = p; for (int k = 0; k < LIGHT; k++) { a += s * q; od += cloud(a, k < 2 ? 1. : 0.) * q; q *= float(LIGHT) > 5. ? 1.75 : float(LIGHT) > 3. ? 2.8 : 4.3; } od *= deck.w;
      float h = (p.y - deck.x) / (deck.y - deck.x); vec3 deep = vec3(exp(-od), exp(-od * .33), exp(-od * .06)); float sugar = 1. - .5 * exp(-n * 4.);
      vec3 c = sunC * dot(ph, deep) * sugar + mix(down * dark, up, .3 + .7 * smoothstep(0., .45, h)) * (.42 + .36 * smoothstep(0., .5, h)) * (1. - .5 * cloud(p + vec3(0., 75., 0.), 1.)) * (1. + wx.r * 1.2); if (bolt.w > .001) c += vec3(.72, .8, 1.) * bolt.w * 4.5 * exp(-length((p - bolt.xyz) * vec3(1., .6, 1.)) / 1100.);          // lit from inside by lightning
      float e = exp(-n * deck.w * small * 1.15), w = T * (1. - e); L += c * w; where += t * w; sum += w; T *= e; t += small;
    }
    if (sum > 0.) { float far = where / sum, q = clear(d * far, eye.y, fract(thick) * .8); vec3 k = veil(q); L = L * k + hazeAt(d, wx) * sum * (1. - k); } gl_FragColor = vec4(L, T);
  }`;
// Each frame looks at the clouds from slightly different depths; this keeps a running average that follows the eye
const KEEP = /* glsl */ `${LOOK} uniform sampler2D now, was; uniform mat4 ahead; uniform vec3 moved; uniform vec4 deck; uniform vec2 px; uniform float fresh;
  void main() { vec4 c = texture2D(now, u), lo = c, hi = c, m = vec4(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec4 k = texture2D(now, u + vec2(x, y) * px); lo = min(lo, k); hi = max(hi, k); m += k; } m /= 9.;
    vec3 d = normalize(rayAt(u, .5)); float t = eye.y < deck.x ? (deck.x + 250. - eye.y) / max(d.y, .02) : eye.y > deck.y ? (eye.y - deck.y + 250.) / max(-d.y, .02) : 1500.; vec4 q = ahead * vec4(d * clamp(t, 300., 20000.) + moved, 1.); vec2 v = q.xy / q.w * .5 + .5; bool ok = q.w > 0. && min(min(v.x, v.y), min(1. - v.x, 1. - v.y)) > 0. && fresh < .5;
    vec4 wide = (hi - lo) * .35; gl_FragColor = ok ? mix(clamp(texture2D(was, v), lo - wide, hi + wide), mix(m, c, .6), .07) : m; }`;
const MIX = /* glsl */ `${CLOUD}${AIR}${LOOK} uniform sampler2D light, clouds, tall; uniform vec2 small; uniform float thick, tallOn; uniform mat4 tallAt;
  // Fog seen from above is a slow sea: long swells, and small billows on them
  float swell(vec2 p) { p += drift * .3; return (textureLod(noise, vec3(p / 5200., .13), 0.).r - .5) * 62. + (textureLod(noise, vec3(p.yx / 1700., .57), 0.).g - .55) * 26. + (textureLod(noise, vec3(p / 610., .83), 0.).b - .5) * 9.; }
  vec3 fogTop(vec3 c, vec3 r, float L, vec3 s) {
    float lid = 40. + 8. * floor(thick); vec3 d = r / L; if (eye.y < lid - 20. || d.y > -.002) return c;
    float t = max(0., (eye.y - lid - 34.) / -d.y), end = min(L, (eye.y - lid + 34.) / -d.y), go = (end - t) / 14.; if (go <= 0.) return c; float a = t, was = 0.; bool hit = false;
    for (int i = 0; i < 14; i++) { vec3 p = eye + d * t; float over = p.y - lid - swell(p.xz); if (over < 0.) { t = mix(a, t, was / max(was - over, .01)); hit = true; break; } was = over; a = t; t += go; } if (!hit) t = end;
    vec3 p = eye + d * t; float e = 14. + t * .012, h = swell(p.xz); vec3 n = normalize(vec3(h - swell(p.xz + vec2(e, 0.)), e * .55, h - swell(p.xz + vec2(0., e)))); float k = 0.; for (int i = 1; i < 4; i++) { float q = float(i * i) * 26.; k += max(0., swell(p.xz + s.xz * q) - h - s.y * q); }
    float low = smoothstep(.5, .12, wx.b), into = pow(max(0., dot(d, s)), 5.); vec3 sun = wx.g < 1. ? mix(vec3(1., .94, .84), vec3(1.05, .68, .42), low) : lampAt(wx), up = skyAt(vec3(0., 1., 0.), wx);
    vec3 fog = .86 * sun * (1. - wx.r * .8) * (max(0., dot(n, s) * .7 + .3) * .95 + into * .35) * exp(-k * .05) + (up * .55 + .22 * dimOf(wx)) * (.6 + .4 * smoothstep(-30., 20., h));
    float body = (1. - exp(-mistAt(r, eye.y, thick))) * exp(-t * fract(thick) * .6) * smoothstep(lid - 20., lid + 30., eye.y); return c + (fog - hazeAt(r, wx)) * body; }
  #include <packing>
  uniform float nooks, folk;      // folk: up to how many metres away men are what is looked at; 0 for nobody
  // Which way a surface faces, from the depth around it. Nothing where that cannot be told
  vec3 faces(vec3 r) {
    vec2 px = 1. / vec2(textureSize(depth, 0)); vec3 e = rayAt(u + vec2(px.x, 0.), texture2D(depth, u + vec2(px.x, 0.)).r) - r, w = r - rayAt(u - vec2(px.x, 0.), texture2D(depth, u - vec2(px.x, 0.)).r), n = rayAt(u + vec2(0., px.y), texture2D(depth, u + vec2(0., px.y)).r) - r, s = r - rayAt(u - vec2(0., px.y), texture2D(depth, u - vec2(0., px.y)).r);
    vec3 up = normalize(cross(dot(e, e) < dot(w, w) ? e : w, dot(n, n) < dot(s, s) ? n : s)); if (dot(up, r) > 0.) up = -up; return dot(up, up) > .5 ? up : vec3(0.);
  }
  // The same for broad flat things only: walls, roofs, boards. w says how flat it is within a good half metre. A man, a leaf or a cowling gets nothing: the depth shows his triangles. Nor does what is right at the lens: half a metre around it is outside the picture
  vec4 broad(vec3 r, float L, vec3 up) {
    if (up == vec3(0.) || L < 2.) return vec4(0.); float per = .01 / length(normalize(rayAt(u + vec2(0., .01), .5)) - normalize(rayAt(u, .5))); vec2 px = 1. / vec2(textureSize(depth, 0)), go = max(vec2(px.x / px.y, 1.) * max(.6, L * .004) / L * per, px * 2.); float even = 1.;
    for (int i = 0; i < 2; i++) { float best = 9.; for (int j = 0; j < 2; j++) { vec2 v = u + go * (i < 1 ? vec2(1., 0.) : vec2(0., 1.)) * (float(j) * 2. - 1.); if (min(v.x, v.y) < 0. || max(v.x, v.y) > 1.) continue; vec3 at = rayAt(v, texture2D(depth, v).r); if (L - length(at) > 1.) { v = u + (v - u) * .25; at = rayAt(v, texture2D(depth, v).r); } if (L - length(at) > 1.) continue; vec3 k = at - r; float off = abs(dot(k, up)) / max(length(k), 1e-4); v = mix(u, v, .45); k = rayAt(v, texture2D(depth, v).r) - r; if (L - length(k + r) < 1.) { float deep = abs(dot(k, up)); off = max(off, deep / max(length(k), 1e-4) * smoothstep(.05, .1, deep) * smoothstep(45., 30., L)); } best = min(best, off); } if (best < 9.) even *= smoothstep(.2, .07, best); }        // something standing in front, such as a man, says nothing about the wall behind him. The spot halfway must lie in the same plane too: two men side by side are no wall
    return vec4(up, even);
  }
  // How much of the open sky a spot can see: dark under wings, in cockpits, where walls, trunks and trench sides meet the ground
  float open(vec3 r, float L, vec3 up) {
    if (up == vec3(0.)) return 1.; vec2 px = 1. / vec2(textureSize(depth, 0));
    float reach = clamp(L * .035, .22, 9.), per = .01 / length(normalize(rayAt(u + vec2(0., .01), .5)) - normalize(rayAt(u, .5))), hid = 0.; float turn = float(int(gl_FragCoord.x) & 1); vec2 go = vec2(px.x / px.y, 1.) * reach / L * per;
    for (int i = 0; i < 12; i++) { float n = float(i) + (turn + .5) * .5, q = sqrt(n / 12.), b = (float(i * 2) + turn) * 2.39996; vec2 v = u + vec2(cos(b), sin(b)) * q * go; float z = texture2D(depth, v).r; if (z >= 1.) continue; vec3 p = rayAt(v, z) - r; float m = length(p); hid += max(dot(p, up) / max(m, 1e-4) - .1, 0.) * smoothstep(reach * 2., reach * .7, m); }
    return 1. - min(hid / 12. * 1.9, .75) * smoothstep(1100., 500., L);
  }
  void main() {
    vec3 c = texelFetch(light, ivec2(u * vec2(textureSize(light, 0))), 0).rgb; if (!(c.r + c.g + c.b < 1e4 && c.r + c.g + c.b > -1.)) { c = vec3(0.); float n = 0.; for (int i = 0; i < 4; i++) { vec3 k = texture2D(light, u + (vec2(i & 1, i >> 1) * 2. - 1.) * 1.5 / vec2(textureSize(light, 0))).rgb; if (k.r + k.g + k.b < 1e4 && k.r + k.g + k.b > -1.) { c += k; n++; } } c /= max(n, 1.); } c = max(c, 0.); float z = texture2D(depth, u).r;
    if (z >= 1.) { vec2 q = 1. / vec2(textureSize(depth, 0)); vec4 k = vec4(texture2D(depth, u + vec2(q.x, 0.)).r, texture2D(depth, u - vec2(q.x, 0.)).r, texture2D(depth, u + vec2(0., q.y)).r, texture2D(depth, u - vec2(0., q.y)).r); float lone = max(max(k.x, k.y), max(k.z, k.w)); if (lone < 1.) z = lone; }        // sky through a hairline in the ground
    if (z < 1.) { vec3 m = vec3(0.); float top = 0., g = dot(c, vec3(.3, .6, .1)); for (int i = 0; i < 4; i++) { vec3 k = texture2D(light, u + (i < 2 ? vec2(float(i) * 2. - 1., 0.) : vec2(0., float(i) * 2. - 5.)) / vec2(textureSize(light, 0))).rgb; m += k; top = max(top, k.r + k.g + k.b > -1. ? dot(k, vec3(.3, .6, .1)) : 1e5); } if (g > top * 1.2 && g < 1.5 && top < 1e4) c = m / 4.; }        // a lone pale dot; tracers are far brighter and stay
    vec3 s = sunAt(wx); bool sky = z >= 1.; float smoke = clamp(1. - texture2D(light, u).a, 0., 1.); vec3 r = rayAt(u, sky ? .5 : z); float L = sky ? 1e6 : length(r);
    // Each pixel looks in twelve directions, its neighbour in twelve others, and the two share what they saw: no pattern of dots. Two and not four: many cards work out only one slope for a block of four
    vec3 up = L < 1100. && nooks > .5 ? faces(r) : vec3(0.); float seen = nooks > .5 && L < 1100. ? open(r, L, up) : 1.;
    { float mean = seen + (.5 - float(int(gl_FragCoord.x) & 1)) * dFdx(seen); if (abs(dFdx(L)) < L * .012 + .02) seen = mean; }
    // left: what remains in shade is the light of the sky. A wall that faces away from the sun has no more than that to begin with, and loses nothing
    if (!sky) { vec3 p = eye + r; float lit = mix(shade(p, s), 1., wx.r * .8);
      if (tallOn > .5 && L > 13. && L < 1500.) { vec4 q = tallAt * vec4(p, 1.); vec3 k = q.xyz / q.w; vec2 rim = min(k.xy, 1. - k.xy); float in1 = smoothstep(0., .06, min(rim.x, rim.y)); if (in1 > 0. && k.z < 1.) { float a = 0., T = float(textureSize(tall, 0).x); for (int i = 0; i < 5; i++) { vec2 o = i < 1 ? vec2(0.) : vec2(i & 1, (i >> 1) & 1) * 2. - 1.; vec2 g = k.xy * T + o * .9 - .5, f = fract(g); g = (floor(g) + .5) / T; float e = 1. / T, b = k.z - .0001; vec4 w = vec4(step(b, unpackRGBAToDepth(texture2D(tall, g))), step(b, unpackRGBAToDepth(texture2D(tall, g + vec2(e, 0.)))), step(b, unpackRGBAToDepth(texture2D(tall, g + vec2(0., e)))), step(b, unpackRGBAToDepth(texture2D(tall, g + e)))); a += mix(mix(w.x, w.y, f.x), mix(w.z, w.w, f.x), f.y); } lit *= mix(1., mix(.08, 1., a / 5.), in1 * smoothstep(13., 22., L)); } }
      if (nooks < .5 && L < 1100. && lit < .999) up = faces(r); if (lit < .999 || seen < .999) { vec3 k = veil(clear(r, eye.y, thick)); vec3 h = hazeAt(r, wx) * (1. - k) * (1. - smoke), body = max(c - h, 0.); float level = max(s.y, 0.), sunny = level; if (lit < .999) { vec4 b = broad(r, L, up); sunny = mix(level, max(dot(b.xyz, s), 0.), b.w * smoothstep(1100., 300., L) * smoothstep(folk * .7, folk + .01, L)); } float left = clamp(1.5 / (1.5 + 4.6 * sunny), .27, .85); c = mix(h + body * mix(mix(vec3(1.), vec3(.75, 1., 1.5), min(1., (1. - left) * 1.7)) * left, vec3(1.), lit) * seen, c, smoke); } }
    if (L >= 400.) { vec4 k = vec4(0.); for (int i = 0; i < 4; i++) k += texture2D(clouds, u + (vec2(i & 1, i >> 1) - .5) * small); k /= 4.; c = mix(c * k.a + k.rgb, c, smoke); if (sky && thick >= 1.) { vec3 d = normalize(r); c = mix(c, hazeAt(vec3(d.x, d.y * .4, d.z), wx), (1. - exp(-min(mistAt(d * 30000., eye.y, thick), 60.))) * (1. - smoke)); } }        // smoke leaves no depth, only its cover in alpha: keep the clouds behind it
    else if (eye.y > deck.x - 60. && eye.y < deck.y + 60.) { float od = 0.; for (int i = 0; i < 6; i++) od += cloud(eye + r * (float(i) + .5) / 6., 1.) * L / 6.; float T = exp(-od * deck.w * mix(.45, 1., smoothstep(20., 130., L))); vec4 k = vec4(0.); for (int i = 0; i < 4; i++) k += texture2D(clouds, u + (vec2(i & 1, i >> 1) - .5) * small); k /= 4.; vec3 grey = mix((mix(vec3(.2, .19, .15) * dimOf(wx), skyAt(vec3(0., 1., 0.), wx) * .6 + .33 * dimOf(wx), .68) * .46 * (1. + wx.r * 1.5) + vec3(.2, .185, .16) * dimOf(wx) * (1. - wx.r)), k.rgb / max(1. - k.a, .05), smoothstep(.95, .5, k.a)); c = c * T + grey * (1. - T); }
    if (thick >= 1.) c = max(vec3(0.), fogTop(c, sky ? normalize(r) * 60000. : r, sky ? 60000. : L, s));
    gl_FragColor = vec4(c, 1.);
  }`;
const DOWN =
  'uniform sampler2D light; uniform vec2 px; uniform float first; varying vec2 u; void main() { vec3 c = texture2D(light, u).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(light, u + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb; c /= 8.; if (first > .5) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(.95, 2.6, m); c = min(c, vec3(14.)); } gl_FragColor = vec4(c, 1.); }';
const UP =
  'uniform sampler2D light, more; uniform vec2 px; varying vec2 u; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 s = vec2(i & 1, i >> 1) * 2. - 1.; c += texture2D(light, u + px * s * .5).rgb * 2. + texture2D(light, u + px * vec2(s.x, 0.) * float(i < 2)).rgb * .5 + texture2D(light, u + px * vec2(0., s.x) * float(i > 1)).rgb * .5; } gl_FragColor = vec4(c / 10. * .85 + texture2D(more, u).rgb, 1.); }';
const FILM = /* glsl */ `uniform sampler2D light, glow; uniform float bright, aspect, tick, night; varying vec2 u;
  vec3 film(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; c = a / b; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
  void main() { vec3 c = texture2D(light, u).rgb + texture2D(glow, u).rgb * .085; vec2 e = (u - .5) * vec2(aspect, 1.); c *= 1. - .2 * smoothstep(.35, 1.15, length(e)); c = film(c * bright / .6); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, 1.24); c = mix(c, c * c * (3. - 2. * c), .36); c = mix(c * vec3(.97, .995, 1.035), c * vec3(1.03, 1.005, .955), smoothstep(.05, .7, y)); c = mix(c, vec3(y) * vec3(.74, .92, 1.32), night * .55 * smoothstep(.34, .04, y));        // in the dark the eye loses colour and leans to blue
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(.41666)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy + tick, vec2(12.9898, 78.233))) * 43758.5453) - .5) / mix(200., 62., night); gl_FragColor = vec4(c, 1.); }`;

// A lens that is sharp at one distance: used where the camera is close to something. blur: size of the disc for a point infinitely far away, as a part of the picture's height
const LENS = /* glsl */ `varying vec2 u;
#define v u
 uniform sampler2D light, depth; uniform float sharp, blur, near, far, aspect; float disc(vec2 p) { float d = texture2D(depth, p).r, z = near * far / (far - d * (far - near)); return clamp(blur * (1. - sharp / z), -.014, .014); }
void main() { float c = disc(v), a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283; vec3 s = min(texture2D(light, v).rgb, vec3(mix(60., 2.4, smoothstep(.001, .003, abs(c))))); float w = 1.; for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + .5) / 56.) * .014, q = float(i) * 2.39996 + a; vec2 p = v + r * vec2(cos(q) / aspect, sin(q)); float o = disc(p); if (o > c) o = min(o, max(c, 0.) * 1.3 + .0004); float k = smoothstep(r - .0012, r + .0012, abs(o)); s += min(texture2D(light, p).rgb, vec3(2.4)) * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`;
export const GRADES = {
  4: { steps: 70, fine: 42, light: 3, scale: 0.25, samples: 2, tall: 0 },
  2: { steps: 130, fine: 26, light: 4, scale: 0.5, samples: 4, tall: 4096 },
  1: { steps: 240, fine: 15, light: 6, scale: 0.66, samples: 4, tall: 8192 },
};
const PALE = new THREE.Color().setRGB(0.74, 0.74, 0.72, THREE.LinearSRGBColorSpace);
export class Sky {
  constructor(renderer, scene, cam, sunDir, lamp, fill) {
    Object.assign(this, { renderer, scene, cam, sunDir, lamp, fill });
    this.wx = new THREE.Color(0, 0.35, 0.47);
    this.fog = scene.fog = new THREE.FogExp2(0, 4.1e-5);
    this.fog.color = this.wx;
    this.wxv = new THREE.Vector3();
    this.drift = new THREE.Vector2();
    this.deck = new THREE.Vector4(1650, 2750, 0.5, 0.042);
    this.eye = new THREE.Vector3();
    this.back = new THREE.Matrix4();
    this.scale = 1;
    this.count = 0;
    this.bright = 1;
    this.lamplit = 0;
    this.dusky = 0;
    this.roof = 1; // how much of the sky's own light reaches the eye's surroundings: less under a roof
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
      bolt: { value: new THREE.Vector4() },
    });
    this.mix = this.pass(MIX, {
      ...S,
      light: { value: null },
      clouds: { value: null },
      tall: { value: null },
      small: { value: new THREE.Vector2() },
      tallOn: { value: 0 },
      nooks: { value: 0 },
      folk: { value: 0 },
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
      night: { value: 0 },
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
        uniforms: {
          wx: S.wx,
          noise: S.noise,
          drift: S.drift,
          milk: (this.milk = { value: 0 }),
          pole: (this.pole = { value: new THREE.Vector3() }),
          core: (this.core = { value: new THREE.Vector3() }),
        },
        vertexShader:
          'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform vec3 wx, pole, core; uniform float milk; uniform vec2 drift; varying vec3 d; ${AIR} float sunny(float a) { return smoothstep(.0052, .0044, a) * 200. + 5. * exp(-a * 80.) + .5 * exp(-a * 13.); } void main() { vec3 n = normalize(d), s = sunAt(wx); vec3 c = skyAt(n, wx); float mu = dot(n, s); if (n.y > .015) { vec2 q = n.xz / (n.y + .06) * .16 + drift / 90000.; float w = textureLod(noise, vec3(q.x * .55 + q.y * .3, q.y * 1.7, .4), 0.).r * .6 + textureLod(noise, vec3(q * vec2(1.4, 3.1), .9), 0.).r * .4; w = smoothstep(.5, .8, w) * smoothstep(.02, .22, n.y) * .5; c = mix(c, skyAt(normalize(vec3(n.x, .05, n.z)), wx) * 1.12 + (wx.g < 1. ? vec3(1., .85, .6) * pow(max(mu, 0.), 10.) * .5 : lampAt(wx) * pow(max(mu, 0.), 6.)), w * (1. - wx.r)); } if (wx.g < 1.) c += mix(vec3(1., .9, .72), vec3(1.2, .62, .28), smoothstep(.5, .12, wx.b)) * sunny(length(n - s)) * (1. - wx.r); else if (milk > 0.) { float g = dot(n, pole), k = dot(n, core); if (abs(g) < .5) { float a = textureLod(noise, n * .9 + .3, 0.).r, b = textureLod(noise, n.zxy * 2.3, 0.).r, rift = smoothstep(.1, .0, abs(g + (a - .5) * .12)) * smoothstep(.35, .62, b) * smoothstep(-.2, .5, k); c += vec3(.8, .86, 1.) * exp(-g * g / mix(.016, .034, .5 + .5 * k)) * (.35 + 1.1 * a * b * 2.) * (.6 + .5 * k) * (1. - rift * .75) * smoothstep(.0, .4, n.y) * milk; } } gl_FragColor = vec4(c, 1.); }`,
      }),
    ));
    dome.renderOrder = -5;
    dome.frustumCulled = false;
    scene.add(dome);
    this.heaven = new NightSky(scene);
    // a second lamp that lights nothing: it only draws the long shadows of houses and trees
    const tall = (this.tall = new THREE.DirectionalLight(0xffffff, 1e-6));
    tall.castShadow = false;
    Object.assign(tall.shadow.camera, { left: -850, right: 850, top: 850, bottom: -850, near: 10, far: 5200 });
    tall.shadow.autoUpdate = false;
    tall.shadow.bias = -0.00002;
    scene.add(tall, tall.target);
    this.casters = () => [];
    // Things under way. The long shadows are drawn only now and then, so theirs would stay behind on the ground
    this.movers = () => [];
    this.gone = new Set();
    this.open = 1;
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
    this.nooks = !!G.tall;
    this.tallFor = null;
    this.w = 0;
  }
  // What conditions() in weather.js makes of { hour, weather, cover, haze, grey, moon ... }
  weather(d = {}) {
    overhead(0, 0, 0, [0, 0]); // the first call builds its tables, about 80 ms: here, while things load, and not in flight
    const W = (this.W = conditions(d)),
      n = W.night,
      grey = W.grey,
      moonlit = n >= 0.95,
      [az, el] = moonlit ? W.moonAt : W.sun,
      k = n <= 0 ? 0 : moonlit ? 65 + Math.round(W.moonlight * 63) : Math.max(1, Math.round(n * 63));
    this.night = n;
    this.wx.setRGB(grey, az + k, el, THREE.LinearSRGBColorSpace);
    this.wxv.set(grey, az + k, el);
    this.dim = n <= 0 ? 1 : Math.exp((-Math.min(k, 64) / 64) * 3.1) + (Math.max(0, k - 64) / 64) * 0.075;
    // the lamp stands where most of the light comes from; after sunset that is a broad glow, so it never lies flat on the ground
    const a = az * Math.PI * 2,
      e = n > 0 ? Math.max(el, moonlit ? 0.1 : 0.3) : el,
      c = Math.cos(e),
      low = Math.max(0, Math.min(1, (0.5 - el) / 0.38));
    this.sunDir.set(c * Math.sin(a), Math.sin(e), -c * Math.cos(a));
    this.deck.set(W.foot, W.top, W.cover, this.deck.w);
    if (moonlit) {
      this.lamp.color.setRGB(0.6, 0.77, 1, THREE.LinearSRGBColorSpace);
      this.under = 1 - grey * 0.85;
      this.lamp.intensity = 0.62 * W.moonlight;
    } else if (n > 0) {
      this.lamp.color.setRGB(1, 0.56, 0.38, THREE.LinearSRGBColorSpace);
      this.under = 1 - grey * 0.8;
      this.lamp.intensity = 0.85 * this.dim * (1 - n);
    } else {
      this.lamp.color.setRGB(1, 0.86 - low * 0.22, 0.68 - low * 0.34, THREE.LinearSRGBColorSpace);
      this.under = 1 - grey * (W.cover > 1 ? 0.98 : 0.55); // no sunbeam gets through an unbroken layer
      this.lamp.intensity = 5.7 - low * 0.5;
    }
    this.fill.color.setRGB(0.54 + low * 0.05, 0.67 - low * 0.05, 0.88 - low * 0.12, THREE.LinearSRGBColorSpace);
    this.blue = this.fill.color.clone();
    this.direct = this.lamp.intensity;
    this.ambient = (n > 0 ? 1.55 : 1.36 + low * 0.2) * this.dim * (moonlit ? 0.8 : 1);
    this.above = -1;
    this.soft = (n > 0 && !moonlit) || (W.moonlight < 0.1 && moonlit) ? 0 : 1;
    this.tallFor = null;
    this.tallFrom = null;
    // how far the eye has opened: things that shine by themselves are drawn as bright as by day, so at night they stand out
    this.eyes = 1 + 2.3 * Math.min(1, n * 1.15) ** 1.3;
    this.dusky = Math.max(0, Math.min(1, (n - 0.3) / 0.6));
    this.heaven.set(W);
    this.climb();
    if (this.env) this.mirror();
    const D = Math.PI / 180;
    this.pole.value.set(...aloft(192.86 * D, 27.13 * D, W.star));
    this.core.value.set(...aloft(266.4 * D, -29 * D, W.star));
    return W;
  }
  // What polished metal and doped linen reflect: this sky over a brown earth, made again whenever the weather changes. The picture stays the same object, so materials keep it
  mirror() {
    const R = this.renderer;
    this.gen ||= new THREE.PMREMGenerator(R);
    if (!this.round) {
      this.round = new THREE.Scene();
      this.round.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(50, 32, 24),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            uniforms: { s: { value: this.sunDir }, wx: this.shared.wx },
            vertexShader:
              'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `varying vec3 d; uniform vec3 s, wx; ${AIR} void main() { vec3 n = normalize(d); float h = n.y, a = max(dot(n, s), 0.), k = dimOf(wx); vec3 c = wx.g < 1. ? mix(mix(vec3(.62, .64, .62), vec3(.16, .34, .62), smoothstep(0., .8, h)), vec3(.5, .54, .58), wx.r) : skyAt(n, wx) * 1.3; c = mix(vec3(.16, .15, .09) * k * (1. - wx.r * .3), c, smoothstep(-.06, .03, h)); c += (wx.g < 1. ? mix(vec3(1., .85, .6), vec3(1.1, .6, .3), smoothstep(.5, .12, wx.b)) : lampAt(wx)) * (pow(a, 6.) * .5 + pow(a, 160.) * 7.) * (1. - wx.r); gl_FragColor = vec4(c, 1.); }`,
          }),
        ),
      );
    }
    const was = R.getRenderTarget(),
      t = this.gen.fromScene(this.round, 0, 0.1, 100);
    if (!this.env) {
      this.env = new THREE.WebGLRenderTarget(t.width, t.height, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
      this.env.texture.mapping = t.texture.mapping;
      this.same = this.pass('uniform sampler2D light; varying vec2 u; void main() { gl_FragColor = texture2D(light, u); }', {
        light: { value: null },
      });
    }
    this.same.uniforms.light.value = t.texture;
    this.draw(this.same, this.env);
    t.dispose();
    R.setRenderTarget(was);
    return this.env.texture;
  }
  size() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()),
      q = this.G.scale * this.scale;
    if (s.x === this.w && s.y === this.h && q === this.q) return;
    // when only the clouds change in sharpness, which happens in mid-flight, the big buffers stay: at 5120 x 1440 they are some 250 MB
    const all = s.x !== this.w || s.y !== this.h;
    this.w = s.x;
    this.h = s.y;
    picture.tall.value = s.y;
    this.q = q;
    for (const t of [this.K, ...(this.old || []), ...(all ? [this.A, this.B, ...(this.chain || [])] : [])]) {
      t?.depthTexture?.dispose();
      t?.dispose();
    }
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.K = new THREE.WebGLRenderTarget(Math.max(1, (s.x * q) | 0), Math.max(1, (s.y * q) | 0), o);
    this.old = [0, 1].map(() => this.K.clone());
    this.fresh = 1;
    if (!all) return;
    this.A = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: this.G.samples });
    this.A.depthTexture = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedIntType);
    this.B = new THREE.WebGLRenderTarget(s.x, s.y, o);
    this.chain = [0, 1, 2, 3, 4, 5].map(i => new THREE.WebGLRenderTarget(Math.max(2, s.x >> (i + 1)), Math.max(2, s.y >> (i + 1)), o));
    this.wide = [0, 1, 2, 3, 4].map(() => null);
  }
  // Long shadows are drawn again only when the eye has moved on
  shadows() {
    const t = this.tall,
      e = this.cam.position;
    if (!this.G.tall || !this.soft || e.y > 1400) {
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
      this.gone.clear();
      for (const g of this.movers())
        g.traverse(o => {
          if (!o.isMesh) return;
          this.gone.add(o);
          if (o.passing) return;
          o.passing = true;
          let was = null;
          o.onBeforeShadow = (r, q, c, eye, geo) => {
            if (eye !== t.shadow.camera || !this.gone.has(o)) return;
            was = { ...geo.drawRange };
            geo.setDrawRange(0, 0);
          };
          o.onAfterShadow = (r, q, c, eye, geo) => {
            if (was) geo.setDrawRange(was.start, was.count);
            was = null;
          };
        });
    }
    for (const g of this.tallFrom || [])
      g?.traverse(o => {
        if (o.isMesh) o.castShadow = draw || this.close; // close: a man on foot walks among them, and wants their sharp shadows too
      });
    this.mix.uniforms.tallOn.value = 1;
  }
  // Gets everything ready to draw that is still hidden (muzzle flash, smoke, flying cases), so that the first shot does not stop the picture
  // Builds every program before the fight. hidden: things kept out of sight only to be made ready. One real frame with them in it builds the shadow programs too
  // groups: things that are in the flight, but perhaps not in view yet. All of them is drawn once, also what is hidden or behind you: otherwise the first of a type to fly into view
  // hands its paint, 13 MB of it, to the graphics card in the middle of the fight. The same for one of everything that comes in crowds (vehicles, men) and has nobody in it yet
  warm(hidden = null, groups = []) {
    this.size();
    this.renderer.setRenderTarget(this.A);
    this.renderer.compile(this.scene, this.cam);
    if (hidden) {
      const was = [],
        show = o => {
          if (o.isLight) return;
          was.push([o, { visible: o.visible, frustumCulled: o.frustumCulled, ...(o.isInstancedMesh && { count: o.count }) }]);
          Object.assign(o, { visible: true, frustumCulled: false });
          if (o.count === 0) o.count = 1;
        };
      for (const g of groups) g.traverse(show);
      if (groups.length) this.scene.traverse(o => o.isInstancedMesh && !(o.visible && o.count) && show(o));
      hidden.visible = true;
      const { viewport } = this.A;
      viewport.set(0, 0, 8, 8); // nobody sees it: a corner is enough, and costs next to nothing
      this.renderer.setRenderTarget(this.A);
      this.renderer.render(this.scene, this.cam);
      viewport.set(0, 0, this.A.width, this.A.height);
      hidden.visible = false;
      for (const [o, as] of was.reverse()) Object.assign(o, as); // backwards, in case one was met twice
    }
    this.renderer.setRenderTarget(null);
  }
  // Hands the pictures of everything in the scene to the graphics card one at a time, so that the first picture does not have to wait for all of them together. stop: tells when there is no more time for it
  async pictures(stop) {
    const R = this.renderer,
      all = new Set(),
      met = new Set(), // most things share what they are made of
      look = q => {
        for (const v of [].concat(q))
          if (v?.isTexture && v.version && v.image && v.image.complete !== false && !v.isRenderTargetTexture && !v.isDepthTexture)
            all.add(v);
      };
    this.scene.traverse(o => {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || met.has(m)) continue;
        met.add(m);
        for (const k in m) if (m[k]?.isTexture) look(m[k]);
        const U = R.properties.get(m).uniforms || m.uniforms;
        for (const k in U) look(U[k]?.value);
      }
    });
    for (const m of [this.march, this.mix, this.film]) for (const k in m.uniforms) look(m.uniforms[k].value);
    for (const t of all) {
      if (R.properties.get(t).__version === t.version) continue;
      if (stop()) return;
      R.initTexture(t);
      await breath();
    }
  }
  // Draws what the camera sees a few things at a time, each lot in a corner of the picture, so that the first real one does not have to hand over every new shape and start every program at once.
  // Only for when nobody is flying: the lots are drawn between the pictures. ms: how long the page may be held up by one lot
  async sips(stop, ms = 6) {
    const { scene, cam, renderer: R } = this,
      LOT = 30, // the layer the present lot is on
      all = [],
      lamps = [],
      { viewport } = this.A,
      { autoUpdate } = R.shadowMap;
    scene.traverseVisible(o => (o.isLight ? lamps : o.isMesh || o.isLine || o.isPoints || o.isSprite ? all : []).push(o));
    let size = 8;
    while (all.length && !stop()) {
      const t = performance.now(),
        lot = all.splice(-size),
        seen = cam.layers.mask;
      for (const o of [...lamps, ...lot]) o.layers.enable(LOT);
      cam.layers.set(LOT);
      R.shadowMap.autoUpdate = false;
      viewport.set(0, 0, 8, 8);
      R.setRenderTarget(this.A);
      try {
        R.render(scene, cam);
      } finally {
        R.setRenderTarget(null);
        viewport.set(0, 0, this.A.width, this.A.height);
        R.shadowMap.autoUpdate = autoUpdate;
        cam.layers.mask = seen;
        for (const o of [...lamps, ...lot]) o.layers.disable(LOT);
      }
      await this.done();
      const took = performance.now() - t;
      size = took > ms * 2 ? Math.max(16, size >> 1) : took < ms ? Math.min(256, size * 2) : size;
    }
  }
  // mark: remembers what the graphics card has been given so far. through: whether it has finished that, or two seconds have gone by
  mark() {
    const gl = this.renderer.getContext();
    this.fence = { f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now() };
    gl.flush();
  }
  through() {
    const gl = this.renderer.getContext(),
      q = this.fence;
    if (!q) return true;
    if (q.f && gl.clientWaitSync(q.f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - q.t < 2000) return false;
    gl.deleteSync(q.f);
    this.fence = null;
    return true;
  }
  // Resolves when the graphics card has finished everything it has been given so far
  async done() {
    const gl = this.renderer.getContext(),
      f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
      t = performance.now();
    if (!f) return;
    gl.flush();
    while (performance.now() - t < 4000 && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await breath();
    gl.deleteSync(f);
  }
  // Part of the picture that was just drawn on the screen, rows from the bottom up. It is copied by the graphics card itself, and fetched once it is ready: asked for directly, the page would stand still until the card had drawn everything
  async take(x, y, w, h) {
    const gl = this.renderer.getContext(),
      out = new Uint8Array(w * h * 4),
      b = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, out.length, gl.STREAM_READ);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    await this.done();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteBuffer(b);
    return out;
  }
  // three leaves out the programs that draw things into the shadow map. They depend on the side that is drawn, on a picture and on how the thing is put together, so one of each kind is asked for, set up the way three does it when it draws
  // part: the things to do it for; scene: where they will stand
  shades(part, cam, scene = part) {
    const R = this.renderer,
      made = new Set(),
      plain = (this.dark ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    this.asked ||= new Set();
    const cast = [],
      fog = scene.fog;
    scene.fog = null; // no haze lies over a shadow

    const long = new Set(this.G.tall ? this.casters() : []),
      find = (o, tall) => {
        tall ||= long.has(o); // these only cast while the long shadows are drawn
        if (o.isMesh && (o.castShadow || tall) && !Array.isArray(o.material)) cast.push(o);
        for (const k of o.children) find(k, tall);
      };
    find(part, false);
    for (const o of cast) {
      const m = o.material,
        d = o.customDepthMaterial || plain,
        side = m.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side],
        key = [
          d.uuid,
          side,
          !!m.map,
          !!m.alphaMap,
          m.alphaTest > 0,
          o.isInstancedMesh,
          !!o.instanceColor,
          o.isSkinnedMesh,
          !!o.geometry.morphAttributes.position,
        ].join();
      if (this.asked.has(key)) continue;
      this.asked.add(key);
      const { alphaMap, alphaTest, map } = m;
      Object.assign(d, { side, alphaMap, alphaTest, map });
      o.material = d;
      const kids = o.children;
      o.children = [];
      R.compile(o, cam, scene);
      o.children = kids;
      o.material = m;
      const p = R.properties.get(d).currentProgram;
      if (p) made.add(p);
    }
    scene.fog = fog;
    return made;
  }
  // Starts the programs of everything in a scene and tells when the graphics card has them. three.js has the same, but it stops for good when something is taken away in the meantime
  build(scene, cam) {
    const R = this.renderer,
      left = R.compile(scene, cam);
    const dark = this.shades(scene, cam);
    return new Promise(done => {
      const look = () => {
        for (const m of left) if (R.properties.get(m).currentProgram?.isReady() ?? true) left.delete(m);
        for (const p of dark) if (p.isReady()) dark.delete(p);
        left.size + dark.size ? setTimeout(look, 10) : done();
      };
      setTimeout(look, 10);
    });
  }
  // Asks for the programs of a few things that are not in the scene yet, one thing at a time (pieces.js). Nobody waits for them: the graphics card builds them beside the game
  *ask(group) {
    const { renderer: R, scene, cam } = this,
      all = [],
      seen = new Set();
    group.traverse(o => o.isMesh && all.push(o));
    for (const o of all) {
      const key = [
        [].concat(o.material).map(m => m.uuid),
        o.isSkinnedMesh,
        o.isInstancedMesh,
        o.geometry.morphAttributes.position?.length,
      ].join();
      if (seen.has(key)) continue;
      seen.add(key);
      const kids = o.children;
      o.children = [];
      R.setRenderTarget(this.A);
      R.compile(o, cam, scene);
      this.shades(o, cam, scene);
      R.setRenderTarget(null);
      o.children = kids;
      yield;
    }
  }
  // Has the program of one thing built that will only be needed after the page is loaded again. The browser keeps built programs, and then has it at once
  async ahead(o) {
    const { properties: P } = this.renderer;
    for (const _ of this.ask(o)) await breath();
    for (let i = 0; i < 3000; i++) {
      const p = P.get(o.material).currentProgram;
      if (!p) return;
      if (p.isReady()) return void p.getUniforms(); // asking for something is what makes the browser keep it
      await new Promise(r => setTimeout(r, 50));
    }
  }
  glass() {
    return (this.blur ||= this.pass(LENS, {
      light: { value: null },
      depth: this.shared.depth,
      sharp: { value: 1 },
      blur: { value: 0 },
      near: { value: 0 },
      far: { value: 0 },
      aspect: { value: 1 },
    }));
  }
  // The passes that make the picture out of the drawn scene are the largest programs there are. Started early, they are built while the ground is laid out
  prime() {
    this.size();
    const all = [
      [this.B, [this.march, this.keep, this.mix, this.down, this.up, this.glass()]],
      [null, [this.film]],
    ].flatMap(([target, list]) => {
      this.renderer.setRenderTarget(target);
      return list.map(m => {
        this.quad.material = m;
        return this.build(this.page, this.flat);
      });
    });
    this.renderer.setRenderTarget(null);
    return Promise.all(all);
  }
  // The same without holding everything up: done when the graphics card has them all
  warmLater() {
    this.size();
    this.renderer.setRenderTarget(this.A);
    const done = this.build(this.scene, this.cam);
    this.renderer.setRenderTarget(null);
    return done;
  }
  // Above the layer the sun shines, the haze is thin and the sky is blue again, whatever the weather is on the ground
  climb() {
    const W = this.W;
    if (!W) return;
    const h = Math.max(0, Math.min(1, (this.cam.position.y - W.foot - (W.top - W.foot) * 0.35) / ((W.top - W.foot) * 0.65))),
      k = h * h * (3 - 2 * h);
    if (Math.abs(k - this.above) < 0.002) return;
    this.above = k;
    const grey = W.grey * (1 - k * 0.92);
    this.wx.r = this.wxv.x = grey;
    this.fog.density = 4.1e-5 * (W.haze + (Math.min(W.haze, 1.4) - W.haze) * k) + W.mist;
    this.lamp.intensity = this.direct * (this.under + (1 - this.under) * k);
    this.glowing = this.ambient * (1 + grey * 0.6);
    // under cloud the light comes from grey above, not from blue
    if (this.night <= 0) this.fill.color.copy(this.blue).lerp(PALE, grey * 0.9);
    this.fill.intensity = this.glowing;
    this.open = this.eyes * (W.gloom + ((W.cover > 1 ? 0.78 : 1) - W.gloom) * k);
    this.milk.value =
      ((Math.max(0, this.night - 0.85) / 0.15) * (1 - W.moonlight) ** 3 * (1 - grey) * 0.016) / (1 + (W.haze - 1) * (1 - k));
    this.heaven.veil(grey, 1 + (W.haze - 1) * (1 - k));
  }
  // An eye close to the ground in the shadow of a cloud gets used to the shade within a second or two; from high up the sunlit land all round rules
  adapt() {
    const W = this.W,
      now = performance.now(),
      { x, y, z } = this.cam.position,
      s = this.sunDir,
      up = (W?.foot || 0) + 150 - y;
    this.used = 1;
    if (!W || this.steady || this.night > 0 || W.cover > 1) return; // steady: a staged scene has its own light
    const low = Math.max(0, Math.min(1, (420 - y) / 250)),
      reach = up / Math.max(s.y, 0.05),
      dark =
        low && up > 0 ? overhead(-(z + s.z * reach), x + s.x * reach, W.cover, [this.drift.x, this.drift.y]) * low * (1 - this.wx.r) : 0,
      jump = !this.shade || Math.hypot(x - this.shade.x, z - this.shade.z) > 400,
      k = jump ? 1 : 1 - Math.exp(-(now - this.shade.now) / 900);
    this.shade = { x, z, now, dark: (jump ? 0 : this.shade.dark) * (1 - k) + dark * k };
    this.used = 1 + this.shade.dark * 1.1;
  }
  render() {
    const { renderer: R, cam } = this,
      U = this.mix.uniforms;
    this.climb();
    this.adapt();
    this.size();
    this.count++;
    cam.updateMatrixWorld();
    this.shadows();
    this.dome.position.copy(cam.position);
    this.heaven.update(cam, this.h, 1 / 60);
    this.eye.copy(cam.position);
    const V = cam.matrixWorldInverse.clone().setPosition(0, 0, 0);
    this.back.multiplyMatrices(cam.projectionMatrix, V).invert();
    this.shared.thick.value = this.fog.density;
    const zap = this.wet?.flash || 0;
    if (zap > 0.001 && this.wet.bolt) {
      const p = this.wet.bolt.at;
      this.shared.bolt.value.set(p[1], -p[2], -p[0], zap);
    } else this.shared.bolt.value.w = 0;
    this.fill.intensity = this.glowing * this.roof + zap * 0.9 * Math.exp(-(this.wet?.bolt?.far || 0) / 9000);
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
    // held close to a coat, each triangle of the cloth would get a shade of its own; the men carry their own shade in the folds
    // The flat chest of a man close by is no wall: where broad() took it for one, the shade of a cloud lay on it in ragged patches
    this.mix.uniforms.folk.value = this.lens ? this.lens.sharp * 2.5 : 0;
    this.mix.uniforms.nooks.value = this.nooks && !(this.lens?.sharp < 1) ? 1 : 0;
    this.draw(this.mix, this.B);
    if (this.lens) {
      const l = this.glass(),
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
    if (this.wet && this.wet.drops > 0.02) {
      const g = this.wet.glass;
      if (!this.B2 || this.B2.width !== this.B.width || this.B2.height !== this.B.height) {
        this.B2?.dispose();
        this.B2 = this.B.clone();
      }
      g.uniforms.light.value = this.B.texture;
      g.uniforms.aspect.value = this.w / this.h;
      this.draw(g, this.B2);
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
    F.bright.value = this.bright * this.open * this.used;
    F.night.value = this.dusky * (1 - this.lamplit); // in a lit room the eye keeps its colours
    F.aspect.value = this.w / this.h;
    F.tick.value = this.count % 60;
    this.draw(this.film, null);
  }
}
