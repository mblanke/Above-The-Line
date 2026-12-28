// The sea, the beach, the dunes and the floods of the Yser, and the crops of a Flemish summer: what soil.js adds to the ground on this front.
// The water is part of the ground: it is painted, and lit as water, where the land lies level at 0. So nothing flickers between two surfaces however far off it is.
import * as THREE from 'three';
import { FL, noise, flooded, seaward, place as at } from '../country.js';

// July to September: ripe wheat and oats, stubble, beet, potatoes and flax, and far more pasture than round Arras. Which field holds what is invented
export const CROPS = [
  { layer: 0, cover: 0.9, odds: 0.38, leaf: ['#5f7638', '#677d3c', '#58703a'] }, // pasture
  { layer: 1, cover: 0.86, odds: 0.22, leaf: ['#a8924f', '#b29a57', '#9c8b4c'] }, // ripe wheat and oats
  { layer: 1, cover: 0.84, odds: 0.17, leaf: ['#4c6630', '#567035', '#486131'] }, // beet, potatoes, beans
  { layer: 3, cover: 0.42, odds: 0.1, leaf: ['#a99a62', '#b3a36c'] }, // stubble
  { layer: 0, cover: 0.86, odds: 0.13, leaf: ['#69703f', '#747846', '#5f6a3a'] }, // left to weeds
];

const FROM = -72000,
  WIDE = 144000,
  POINTS = 1152;
export function uniforms() {
  const d = new Float32Array(POINTS * 4);
  for (let i = 0; i < POINTS; i++) d[i * 4] = FL.shore(FROM + (i / (POINTS - 1)) * WIDE);
  const t = new THREE.DataTexture(d, POINTS, 1, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  // the clock of the waves: asked anew for every picture
  return {
    shoreMap: { value: t },
    tide: {
      get value() {
        return (performance.now() / 1000) % 3600;
      },
    },
  };
}
export const HEAD = `uniform sampler2D shoreMap; uniform float tide; float sea = 0., foam = 0., out0 = -1e5;`;

// Runs before the light: beach and dunes over the painted ground, then the sea over everything
export const SHORE = /* glsl */ `{
    float sx = clamp((at.x - ${FROM.toFixed(1)}) / ${WIDE.toFixed(1)}, 0., .99999) * ${(POINTS - 1).toFixed(1)}; int si = int(sx);
    out0 = at.y - mix(texelFetch(shoreMap, ivec2(si, 0), 0).x, texelFetch(shoreMap, ivec2(si + 1, 0), 0).x, fract(sx)); float d = -out0;
    if (max(abs(at.x), abs(at.y)) > ${(FL ? FL.SIZE / 2 : 0).toFixed(1)}) { wet = 0.; if (ground.b > ground.r) ground = vec3(.13, .14, .062); }          // past the edge of the map the picture is a mirror, and its water means nothing
    if (d < 1500. && d > -60.) {
      float dry = d + (m2 - .5) * 46. + (m3 - .5) * 16., belt = smoothstep(1500., 700., d) * (1. - wet), tuft = m2 * .34 + m3 * .34 + m4 * .32;
      vec3 sand = mix(vec3(.47, .4, .285), vec3(.56, .49, .36), m2 * .5 + m3 * .5), marram = mix(vec3(.15, .165, .085), vec3(.235, .235, .13), m3);
      ground = mix(ground, mix(sand, marram, smoothstep(.4, .58, tuft + (1. - smoothstep(.75, .97, vUp)) * -.3 + smoothstep(100., 700., d) * .16)), belt * (.92 - .45 * smoothstep(300., 1300., d)) * mix(1., bare, sharp));
      float beach = smoothstep(105., 82., dry); ground = mix(ground, sand * (1. + (m4 - .5) * .12), beach);
      ground = mix(ground, vec3(.27, .225, .155), smoothstep(46., 22., d + (m2 - .5) * 20.) * .85); lean *= 1. - beach * .9;        // where the tide has been
    }
    float swash = sin(tide * .42 + ns(at / 90.) * 9.) * 3.5; sea = smoothstep(-1.5, 1.5, out0 + swash * smoothstep(40., 0., abs(out0)) + (m3 - .5) * 5.); wet = max(wet * step(sea, .5), sea);
    if (sea > 0. && px < 26.) {
      // three or four lines of breakers over the sandbanks, then white horses farther out
      float near0 = smoothstep(330., 200., out0), bend = ns(at / 140.) * 34. + ns(at / 37.) * 9., line = fract((out0 + bend) / 74. + tide * .035), crest = smoothstep(.0, .05, line) * smoothstep(.24, .04, line), broken = smoothstep(.36, .62, ns(vec2(at.x / 31. + floor((out0 + bend) / 74. + tide * .035) * 17., out0 / 60.)) * .7 + m4 * .3);
      foam = near0 * crest * broken * .7 + smoothstep(9., 1., out0) * .6 * (.5 + m4 * .5);
      vec2 w = at / vec2(9., 5.) + vec2(tide * .16, -tide * .05); foam = max(foam, smoothstep(.87, .95, ns(w) * .62 + ns(at / 61. + tide * .02) * .38) * .5 * smoothstep(5., 1.5, px) * smoothstep(120., 400., out0));
      foam *= smoothstep(26., 9., px);
    }
  }`;
// After the ground's own colour: the North Sea is green-brown inshore and grey-green outside
export const SEA = /* glsl */ `if (sea > 0.) { float shoal = smoothstep(1700., 60., out0 + (m1 - .5) * 500.); vec3 deep = mix(vec3(.036, .058, .056), vec3(.05, .068, .056), ns(at / 2300.)); deep = mix(deep, vec3(.125, .125, .085), shoal * .75); deep *= .88 + .24 * ns(at / vec2(700., 240.)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(deep, vec3(.72, .74, .72), foam), sea); }`;
// Waves of five lengths. Each fades out as it gets smaller than a dot of the picture, or the far sea would glitter
export const WAVES = /* glsl */ `if (sea > .001) { vec2 g = vec2(0.); float L = 2.6, A = .05, spd = 1.1; mat2 R = mat2(.8, .6, -.6, .8); vec2 u = at; for (int i = 0; i < 5; i++) { float see = smoothstep(L * .55, L * .16, px); if (see > 0.) { vec2 p = u / L + vec2(tide * spd / L * 1.3, tide * spd / L * .5); float a = ns(p), b = ns(p + vec2(.35, 0.)), c = ns(p + vec2(0., .35)); g += (vec2(b - a, c - a) / .35) * A * see; } u = R * u + 17.; L *= 2.9; A *= .72; spd *= 1.6; } g *= smoothstep(-4., 60., out0) * .75 + .25; normal = normalize(mix(normal, (viewMatrix * vec4(-g.x, 1., g.y, 0.)).xyz, sea)); }`;

// ---------- the painted pictures in land.js ----------
const WATER = '#75858a',
  CELL = 8;
let pools = null;
// Each flood as a small picture of its own, 8 m to the dot
function* pool() {
  if (pools) return pools;
  const all = [];
  for (const { box } of FL.flooding(at)) {
    const [s, n, w, e] = box,
      c = document.createElement('canvas'),
      W = (c.width = Math.ceil((e - w) / CELL)),
      H = (c.height = Math.ceil((n - s) / CELL)),
      g = c.getContext('2d'),
      d = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4,
          q = flooded(n - (y + 0.5) * CELL, w + (x + 0.5) * CELL);
        // reeds and drowned grass show through where it is shallow
        const s = Math.max(0, Math.min(1, (noise(n / 210 - y / 17.5, w / 210 + x / 17.5) * 0.6 + noise(n / 60 - y / 5, w / 60 + x / 5) * 0.4 - 0.5) * 6)) * (q < 45 ? 1 : 0.62);
        d.data.set([0x75 - 14 * s, 0x85 - 12 * s, 0x8a - 44 * s, Math.max(0, Math.min(255, 128 + (q / CELL) * 160))], o);
      }
      if (y % 6 === 0) yield;
    }
    g.putImageData(d, 0, 0);
    all.push({ c, n, w, wide: W * CELL, tall: H * CELL });
  }
  return (pools = all);
}
export function* paintWater(g, X, Y, k, n0, e0, size) {
  for (const p of yield* pool()) if (p.n > n0 && p.n - p.tall < n0 + size && p.w < e0 + size && p.w + p.wide > e0) g.drawImage(p.c, X(p.w), Y(p.n), p.wide * k, p.tall * k);
  if (Math.max(seaward(n0 + size, e0), seaward(n0 + size, e0 + size)) < -200) return;
  const edge = off => {
    g.beginPath();
    for (let e = e0 - 300; e <= e0 + size + 300; e += 120) g.lineTo(X(e), Y(FL.shore(e) + off));
  };
  edge(-45);
  g.strokeStyle = '#c9b78d';
  g.lineWidth = 95 * k;
  g.stroke();
  edge(0);
  g.lineTo(X(e0 + size + 300), Y(n0 + size + 40000));
  g.lineTo(X(e0 - 300), Y(n0 + size + 40000));
  g.closePath();
  g.fillStyle = WATER;
  g.fill();
}
