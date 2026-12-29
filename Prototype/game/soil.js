// The surface of the land: which crop stands in each field, how its rows run, what the soil, grass, mud and shell holes
// look like from a cockpit and from the ground. Fields and shell holes are worked out again at every pixel, so their edges
// stay sharp however low you fly; the painted pictures in land.js only take over where a field is a few pixels wide.
import * as THREE from 'three';
import { SIZE, front, scar, scarred, torn, PIT, FIELDS, FL, OLD, lean } from './country.js';
import { BRICK, uniforms as waves, words as watery } from './flanders/water.js';
import { ACROSS, F, G, blocks, ROWS, TURF, WIDE, block, holes, pack, rgb, vec } from './crops.js';
import { LAND } from './wet.js';

function fieldMap() {
  const N = G * 2, d = new Float32Array(N * WIDE * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const { A, turn, strips } = block(i - G, j - G), o = (j * N + i) * WIDE * 4; d[o] = A[1]; d[o + 1] = A[0]; d[o + 2] = turn ? 1 : 0; d[o + 3] = strips.length; strips.forEach((s, q) => d.set([s.to, s.layer + s.seed, pack(s.earth), pack(s.leaf)], o + (q + 1) * 4)); }
  const t = new THREE.DataTexture(d, N * WIDE, N, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
// The close-up pictures made by Tools/soil/make.py, one layer under the other: slope and leaf in one, colour against its average in the other
async function skins(t, name) {
  const b = await createImageBitmap(await (await fetch(`ground-skin/${name}.jpg`)).blob(), { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close();
  t.image = { data: new Uint8Array(g.getImageData(0, 0, c.width, c.height).data.buffer), width: c.width, height: c.width, depth: c.height / c.width }; t.dispose(); t.needsUpdate = true;
}

// What differs from one front, or one line of a front, to the next: numbers for the program, never words in it. It is the largest program of the game, the graphics card
// takes many seconds to build it, and the browser keeps built programs by their words. So Arras, the Somme and Verdun, on every date, are one program
const plain = {
  land: { value: new THREE.Vector4(SIZE, blocks(SIZE), FL?.SLANT ? 1 : 0, FL?.WASTE ? 1 : 0) },          // metres across; blocks of fields to the middle; is the line laid out square to itself (lean() in country.js); is there an old battlefield (left)
  turfs: { value: Object.values(FIELDS).slice(0, 3).map(([n, e]) => new THREE.Vector2(e, n)) },
  // after six weeks of battle and rain there is hardly a weed left between the holes
  churned: { value: FL ? FL.POUNDED > 2 ? 1.35 : 1.05 : 1 }, weeds: { value: FL ? FL.POUNDED > 2 ? new THREE.Vector2(.62, .74) : new THREE.Vector2(.52, .62) : new THREE.Vector2(.5, .6) },
  pools: { value: FL?.WET < .5 ? new THREE.Vector2(.72, .745) : FL ? new THREE.Vector2(.67, .7) : new THREE.Vector2(.735, .76) },
  // chalk and coal lie under Arras, neither under Flanders, and only chalk under the Somme and Verdun. x: is there chalk, y: does it lie everywhere, z: is there coal, w: does brick lie about in the towns
  below: { value: new THREE.Vector4(FL && !FL.CHALK ? 0 : 1, FL?.CHALK ? 1 : 0, FL ? 0 : 1, FL ? 1 : 0) },
};
// The words of the ground's program, for the front that is loaded or for one that may be loaded next. They must be the same to the letter
function words({ FL }) {
const SEA = !!FL && !FL.DRY, water = SEA ? watery(FL) : null;
const HEAD = /* glsl */`
  precision highp sampler2DArray; varying float vMark, vUp, vLow; uniform sampler2D built, lineMap, photoAll, photoTile, near, over, fields, pits; uniform highp sampler2DArray skin, grain; uniform vec4 photoBox, tileBox; uniform float photoOn, pitRow, cell, snowy, soaked, lift, churned; uniform vec3 box; uniform vec4 land, below; uniform vec2 turfs[3], weeds, pools;
  float hs(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); } vec3 open(float v) { return lin(vec3(floor(v / 65536.), mod(floor(v / 256.), 256.), mod(v, 256.)) / 255.); }
  float cr(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
  float wet = 0.; vec2 lean = vec2(0.); ${SEA ? water.HEAD : ''}
  // ground that was fought over and left behind: from one line to the other on this latitude
  float left(float lx, float e, float v) { vec3 o = mix(texelFetch(lineMap, ivec2(clamp(int(lx), 0, 1023), 1), 0).xyz, texelFetch(lineMap, ivec2(clamp(int(lx) + 1, 0, 1023), 1), 0).xyz, fract(lx)); return o.z * (.82 + v * .9) * smoothstep(-150., 450., e - o.x + v * 700.) * smoothstep(-150., 250., o.y - e + v * 700.); }         // lean: how the small surface tips, east and north
  vec2 knot(ivec2 c) { return texelFetch(fields, ivec2(c.x * ${WIDE}, c.y), 0).xy; }
  // Close-up of one kind of ground. way: the direction its rows run. Gives colour against the average (1) and leaf; tips the surface
  vec4 close(vec2 p, float layer, vec2 way, vec2 dx, vec2 dy, float much) {
    if (much < .004) return vec4(1., 1., 1., layer < .5 ? .86 : layer < 1.5 ? .66 : layer > 2.5 && layer < 3.5 ? .3 : 0.);
    vec2 side = vec2(way.y, -way.x); mat2 M = mat2(side.x, way.x, side.y, way.y) / (layer < .5 ? 3.1 : layer < 3.5 ? 5. : 2.7); vec3 k = textureGrad(skin, vec3(M * p, layer), M * dx, M * dy).rgb, c = textureGrad(grain, vec3(M * p, layer), M * dx, M * dy).rgb;
    // two turned copies in patches, so nothing repeats
    if (layer < .5 || layer > 3.5) { float o = smoothstep(.36, .64, ns(p / 1.9)); mat2 T = mat2(.62, .53, -.53, .62) * M; vec3 b = textureGrad(skin, vec3(T * p + .37, layer), T * dx, T * dy).rgb; vec2 t = mat2(.76, -.65, .65, .76) * (b.rg - .5) + .5; k = mix(k, vec3(t, b.b), o); c = mix(c, textureGrad(grain, vec3(T * p + .37, layer), T * dx, T * dy).rgb, o); }
    vec2 n = vec2(k.r, 1. - k.g) * 2. - 1.; lean += (side * n.x + way * n.y) * much; return vec4(1. + (c * 2. - 1.) * much, layer < .5 ? .5 + k.b * .5 : k.b);
  }
  // The same ground as an airman sees it: a photograph from the air, 34 m across, laid over itself turned and larger
  vec3 above(vec2 p, float layer, float px, float much) {
    if (much < .01) return vec3(1.); float lod = log2(max(px, .01) * 30.1); mat2 M = mat2(.8, .6, -.6, .8) / 34., T = mat2(.35, -.94, .94, .35) / 79.; vec3 a = textureLod(grain, vec3(M * p, layer), lod).rgb, b = textureLod(grain, vec3(T * p, layer), lod - 1.2).rgb;
    if (px < 3.) { vec2 n = textureLod(skin, vec3(M * p, layer), lod).rg * 2. - 1.; n.y = -n.y; lean += vec2(.8 * n.x + .6 * n.y, -.6 * n.x + .8 * n.y) * much * .7; } return max(1. + (a * 2. - 1.) * much + (b * 2. - 1.) * much * .7, .2);
  }`;
const upto = (a, b) => `max(below.y, smoothstep(${a}, ${b}, at.y))`;
const COLOUR = /* glsl */`
  vec2 at = (vMapUv - .5) * land.x, dx = dFdx(at), dy = dFdy(at), q = (at - box.xy) / box.z + .5, lim = min(q, 1. - q); float px = sqrt(length(dx) * length(dy)), inbox = smoothstep(0., .04, min(lim.x, lim.y)), sharp = (1. - smoothstep(2.6, 6.5, px)) * step(max(abs(at.x), abs(at.y)), land.x * .5);          // beyond the map of the fields there is nothing to look up, and nothing divided by nothing is black
  vec3 ground = mix(texture2D(map, vMapUv).rgb, texture2D(near, q).rgb, inbox); wet = smoothstep(mix(-.03, .02, inbox), mix(.07, .05, inbox), ground.b - ground.r);         // only the painted rivers are bluer than red
  float m1 = ns(at / 143.), m2 = ns(at / 41.), m3 = ns(at / 13.), m4 = px < 4. ? ns(at / 3.7) : .5, mott = m1 * .3 + m2 * .32 + m3 * .24 + m4 * .14 - .5;
  // the shelled ground, wide on Vimy and narrow where the line is only weeks old
  float lx = (at.y / land.x + .5) * 1023.; vec2 fl; float reach; ivec2 l0 = ivec2(clamp(int(lx), 0, 1023), 0), l1 = ivec2(clamp(int(lx) + 1, 0, 1023), 0); vec4 here0 = texelFetch(lineMap, l0, 0), both = mix(here0, texelFetch(lineMap, l1, 0), fract(lx));
  if (land.z > .5) { fl = both.xy; reach = abs(at.x - fl.x) / max(1., here0.z); } else { fl = abs(at.x - both.z) / (.25 + .75 * both.w) < abs(at.x - both.x) / (.25 + .75 * both.y) ? both.zw : both.xy; reach = abs(at.x - fl.x); }
  reach = reach / (1050. * (.25 + .75 * fl.y)) + (ns(at / 310.) - .5) * .5 + (m2 - .5) * .22; float mud = (1. - smoothstep(.25, 1.1, reach)) * (.45 + .55 * fl.y); if (land.w > .5) mud = max(mud, left(lx, at.x, (ns(at / 310.) - .5) * .8 + (m2 - .5) * .5)); mud *= (1. - wet) * churned;
  float far = smoothstep(-.012, .012, ground.g - ground.r) * .75 * (1. - wet), leafy = far, bare = 1., sunk = 0.;          // far: how leafy the painted fields are, by their green
           // bare: 0 on roads, streets and water, where no field shows
  if (sharp > 0.) {
    vec2 p = at + vec2(ns(at / 17.) - .5, ns(at.yx / 17. + 40.) - .5) * 3.4 + vec2(ns(at / 4.1 + 9.) - .5, ns(at.yx / 4.1) - .5) * .9; ivec2 c = ivec2(floor(p.x / ${F}.), floor(p.y / ${F}.)) + int(land.y); vec2 A, B, C, D;
    for (int i = 0; i < 4; i++) { A = knot(c); B = knot(c + ivec2(1, 0)); C = knot(c + 1); D = knot(c + ivec2(0, 1)); ivec2 go = ivec2(0); if (cr(B - A, p - A) < 0.) go.y--; else if (cr(D - C, p - C) < 0.) go.y++; if (cr(C - B, p - B) < 0.) go.x++; else if (cr(A - D, p - D) < 0.) go.x--; if (go == ivec2(0)) break; c += go; }
    vec4 head = texelFetch(fields, ivec2(c.x * ${WIDE}, c.y), 0); vec2 a = A, b = B, e = C, d = D; if (head.z < .5) { a = B; b = C; e = D; d = A; }
    vec2 E = b - a, H = d - a, K = (e - d) - E, h = p - a; float k2 = -cr(E, K), k1 = cr(h, K) - cr(E, H), k0 = cr(h, H), t; if (abs(k2) < 1.) t = -k0 / k1; else { float w = sqrt(max(k1 * k1 - 4. * k2 * k0, 0.)), g = -.5 * (k1 + (k1 < 0. ? -w : w)), t1 = g / k2, t2 = k0 / g; t = abs(t1 - .5) < abs(t2 - .5) ? t1 : t2; }
    float from = 0.; vec4 S; for (int i = 1; i < ${WIDE - 1}; i++) { S = texelFetch(fields, ivec2(c.x * ${WIDE} + i, c.y), 0); if (S.x >= t || float(i) >= head.w) break; from = S.x; }
    vec2 q0 = mix(a, b, t), way = mix(d, e, t) - q0; float L = length(way), s = dot(p - q0, way) / (L * L), W = length(mix(E, e - d, s)), rim = min(min(t - from, S.x - t) * W, min(s, 1. - s) * L);
    way = normalize(mix(d - a, e - b, (from + S.x) * .5)); vec2 side = vec2(way.y, -way.x), o = at - A; float layer = floor(S.y), seed = fract(S.y); vec3 earth = open(S.z), leaf = open(S.w); vec2 run = vec2(dot(o, side), dot(o, way));
    float turf = 0.; for (int i = 0; i < 3; i++) { vec2 z = abs(p - turfs[i]) - vec2(${TURF.half[1] - TURF.round}., ${TURF.half[0] - TURF.round}.); float sd = length(max(z, 0.)) + min(max(z.x, z.y), 0.) - ${TURF.round}.; if (abs(sd) < rim) rim = abs(sd); if (sd < 0.) { turf = smoothstep(0., -14., sd); rim = -sd; layer = 0.; seed = .3; leaf = ${vec(TURF.leaf)}; earth = ${vec(TURF.earth)}; } }
    if (layer > .5 && min(s, 1. - s) * L < 7. + seed * 4.) { way = side; run = run.yx; }          // the headland, where the team turned
    float streak = (ns(vec2(run.x / 1.9, run.y / 80.) + seed * 90.) - .5) * smoothstep(1.6, .5, px) * .5 + (ns(vec2(run.x / 7.3, run.y / 210.) + seed * 70.) - .5) * .7; if (layer < .5) streak *= .3;
    vec4 k = close(o + seed * 40., layer, way, dx, dy, smoothstep(.9, .12, px)); float thin = clamp(1. + (mott * 1.7 + streak * .7) * (layer < .5 ? .55 : 1.3), 0., 1.25), cover = min(k.a * thin, 1.); earth *= 1. - (m1 - .5) * .5 + (m3 - .5) * .25; if (layer < .5) leaf = mix(leaf, leaf * vec3(1.14, 1.05, .9), smoothstep(.45, .75, ns(at / 23. + 7.) * .6 + m3 * .4));
    vec3 field = mix(earth, leaf * (1. + mott * .5), cover) * (1. + streak * .42);
    float balk = 1. - smoothstep(.35, 1.1, rim + (m4 - .5) * 1.1); if (balk > .01) { vec4 g = close(o, 0., vec2(.8, .6), dx, dy, balk * smoothstep(.9, .12, px)); field = mix(field, vec3(.115, .12, .052) * (.75 + m3 * .6) * g.rgb, balk * .85); } field *= k.rgb * above(at + seed * 50., layer < .5 ? 6. : 8., px, bare * (layer < .5 ? .5 : layer < 1.5 ? .34 : .5) * smoothstep(6.5, 3., px)); leafy = mix(far, cover, sharp);
    vec4 on = texture2D(over, q + (vec2(m4, ns(at.yx / 3.7 + 5.)) - .5) * 2.4 / box.z * smoothstep(4., 1., px)) * (1. - turf); vec3 what = lin(on.rgb / max(on.a, .004)); bare = 1. - on.a; float green = smoothstep(-.01, .02, what.g - what.r); if (on.a > .02 && px < .9) { lean *= bare; vec4 g = close(at - box.xy, green > .5 ? 0. : 5., vec2(.96, .28), dx, dy, on.a * (1. - wet) * smoothstep(.9, .12, px)); what *= g.rgb; }
    if (below.w > .5) ${BRICK}
    field = mix(field, what * (1. + mott * .5), on.a); wet = mix(wet, smoothstep(.02, .05, what.b - what.r) * on.a, inbox); ground = mix(ground, field, sharp * inbox + sharp * (1. - inbox) * step(on.a, -1.));
  }
  ground *= 1. + mott * .5 * (1. - wet);
  if (photoOn > .5 && at.x > photoBox.x && at.x < photoBox.y && at.y > photoBox.z && at.y < photoBox.w) {        // the old air photo, tinted for April
    vec2 pa = vec2((at.x - photoBox.x) / (photoBox.y - photoBox.x), (at.y - photoBox.z) / (photoBox.w - photoBox.z)), pt = (at - tileBox.xy) / tileBox.z; float v = tileBox.z > 0. ? texture2D(photoTile, pt).r : texture2D(photoAll, pa).r;
    float crisp = smoothstep(7., 2., px); if (crisp > 0.) { float lod = log2(max(px, .01) * 51.2); v += crisp * ((textureLod(grain, vec3(at / 20., 8.), lod).g - .5) * .3 + (textureLod(grain, vec3(at.yx / 7.3, 0.), lod + 1.45).g - .5) * .26 + (m4 - .5) * .07); }          // the photo knows nothing finer than a metre or two: grain decides where one kind of ground ends and the next begins
    float crop = ns(at / 260.) * .6 + ns(at / 90.) * .4; vec3 lo = vec3(.05, .058, .028), mid = mix(vec3(.17, .125, .075), vec3(.095, .125, .045), smoothstep(.35, .6, crop)), hi = mix(vec3(.34, .295, .2), vec3(.225, .255, .115), smoothstep(.4, .65, crop)); vec3 tint = v < .46 ? mix(lo, mid, smoothstep(.12, .46, v)) : mix(mid, hi, smoothstep(.46, .85, v));
    vec2 edge = min(pa, 1. - pa); float show = (1. - mud * .9) * (1. - texture2D(built, vMapUv).r * .85) * smoothstep(0., .02, min(edge.x, edge.y)) * .94 * (1. - wet);
    if (px < .9 && show > .01) { lean *= 1. - show; float grass = smoothstep(-.004, .012, tint.g - tint.r); vec4 g = close(at - box.xy, grass > .5 ? 0. : 3., vec2(.8, .6), dx, dy, show * smoothstep(.9, .12, px)); tint *= mix(vec3(1.), g.rgb, .85) * (1. + mott * .35); } if (show > .01) tint *= above(at + 31., tint.g > tint.r ? 6. : 8., px, .5 * crisp); ground = mix(ground, tint, show);
  }
  { // churned earth, with weeds holding on between the holes
    float torn1 = smoothstep(.38, .62, mud * 1.05 + mott * .9); float white = smoothstep(.5, .72, ns(at / 190. + 3.) * .55 + m2 * .3 + m3 * .15) * ${upto('10400.', '8200.')} * below.x, slick = smoothstep(.52, .68, ns(at / 96. + 11.) * .6 + m3 * .4); vec3 turned = mix(vec3(.135, .1, .065), vec3(.25, .205, .145), smoothstep(.35, .7, m1 * .5 + m3 * .5)), weed = vec3(.12, .13, .055); turned = mix(turned, vec3(.4, .375, .31), white * .75) * (1. - slick * .5); vec3 dirt = mix(turned, weed, smoothstep(weeds.x, weeds.y, ns(at / 128. + 5.) * .5 + m2 * .25 + m3 * .15 + m4 * .1) * (1. - white) * .85);
    if (torn1 * bare > .01) { float n = torn1 * mix(1., bare, sharp); if (px < .9) { lean *= 1. - n; dirt *= close(at - box.xy, 4., vec2(.6, .8), dx, dy, n * smoothstep(.9, .12, px)).rgb; } if (px < 6.5) dirt *= above(at, 8., px, n * .75 * smoothstep(6.5, 3., px)); ground = mix(ground, dirt * (1. + mott * .6), n * .92); float belt = abs(at.x - fl.x); belt = smoothstep(16., 4., min(abs(belt - 60.), abs(belt - 150.)) + (m3 - .5) * 18.) * smoothstep(.3, .6, m4 * .5 + m2 * .5); ground = mix(ground, vec3(.085, .055, .036), belt * n * .6);        // rust and trodden grass under the wire
      vec2 pw = at + (vec2(ns(at / 1.9), ns(at.yx / 1.9 + 7.)) - .5) * 3.; wet = max(wet, smoothstep(pools.x, pools.y, ns(pw / 6.1) * .42 + ns(pw / 19. + 4.) * .3 + m2 * .28 + slick * .07 - white * .1) * n * smoothstep(.98, .995, vUp) * smoothstep(4., 1.5, px) * .95); }
    // every shell hole: a bowl with a broken rim, earth thrown out in rays, damp or water at the bottom, weeds in the old ones
    if (px < 5. && reach < 3.) { vec2 w = at + (vec2(m4, ns(at.yx / 2.3 + 3.)) - .5) * 1.5; ivec2 c0 = ivec2(floor(at / ${PIT}.)); float fade = smoothstep(5., 1.6, px);
      for (int y = -1; y < 2; y++) { int row = c0.y + y - int(pitRow); if (row < 0 || row >= ${ROWS}) continue; vec2 z = texelFetch(pits, ivec2(0, row), 0).xy * 255.; int j0 = int(z.x * 256. + z.y + .5) - 32768;
        for (int x = -1; x < 2; x++) { int col = c0.x + x - j0; if (col < 0 || col >= ${ACROSS}) continue; vec4 k = texelFetch(pits, ivec2(col + 1, row), 0); if (k.a < .3) continue; float r = k.b * 9.107; vec2 m = (vec2(c0.x + x, c0.y + y) + k.rg) * ${PIT}., v = w - m; float turn = atan(v.y, v.x) + r * 9., d = length(v) / r / (1. + .13 * sin(turn * 2.) + .08 * sin(turn * 3. + 2.)); if (d > 2.4) continue;
          float id = hs(m), show = fade * smoothstep(.35, 1.1, r / px), old = smoothstep(.45, .75, id), a = atan(v.y, v.x), ray = ns(vec2(a * 3.2 + id * 40., d * 1.3 + id * 9.)), flung = smoothstep(2.4, 1., d + (ray - .5) * 1.3) * smoothstep(.75, 1.05, d), bowl = 1. - smoothstep(.78, 1.04, d), here = cell > 0. ? smoothstep(.9, 1.6, r / cell) : 0.;
          vec3 spoil = mix(vec3(.2, .155, .1), vec3(.36, .32, .25), smoothstep(.45, .8, m1 * .6 + id * .4)); ground = mix(ground, mix(spoil, weed, old * .6) * (.8 + m4 * .4), flung * show * (.62 - old * .34)); ground = mix(ground, mix(mix(vec3(.085, .064, .043), spoil * .8, smoothstep(.2, 1., d)), weed * .8, old * .55), bowl * show * .85); sunk = max(sunk, (1. - smoothstep(.25, 1.02, d)) * fade * smoothstep(.35, 1.1, r / px));
          if (k.a > .8 && r > 2.) wet = max(wet, (1. - smoothstep(.5, .6, d)) * fade * smoothstep(1.6, 3.6, r / px)); vec2 dir = v / max(length(v), .01); lean -= dir * show * (1. - here) * (d < 1. ? .95 * smoothstep(0., .5, d) * (1. - smoothstep(.86, 1., d)) : -.42 * smoothstep(1., 1.12, d) * (1. - smoothstep(1.2, 1.9, d))); } } }
  }
  { float pool = smoothstep(.86, .97, -vMark), trod = smoothstep(.12, .5, -vMark), up = smoothstep(.06, .62, vMark), lime = smoothstep(.42, .78, ns(at / 27.) * .45 + ns(at / 240. + 7.) * .55) * ${upto('9800.', '7600.')} * below.x;          // what the digging left: chalk or brown earth thrown up, mud trodden down, water
    vec3 g = vec3(1.); if (px < .9 && up + trod > .02) g = close(at - box.xy, lime > .4 ? 5. : 4., vec2(.28, .96), dx, dy, max(up, trod) * .6 * smoothstep(.9, .12, px)).rgb; ground = mix(ground, mix(vec3(.19, .135, .085), vec3(.44, .4, .32), lime) * (.8 + m4 * .4) * g, up * .62); ground = mix(ground, mix(vec3(.075, .055, .036), vec3(.2, .185, .15), lime * .6) * g, trod * .8 * (1. - pool)); wet = max(wet, pool); }
  float cut = smoothstep(.93, .72, vUp); if (cut > .01) { float chalk = ns(at / 5.) * .5 + ns(at / 31.) * .5, coal = smoothstep(9200., 10600., at.y) * below.z; ground = mix(ground, mix(mix(vec3(.17, .125, .08), vec3(.5, .47, .4), smoothstep(.3, .75, chalk) * below.x), vec3(.07, .063, .058) * (.7 + chalk * .7), coal), cut * .8); }        // turned earth and chalk on steep cuts
  ground *= 1. - sunk * .6 * (1. - wet);          // little sky reaches the bottom of a hole, whichever side the sun is on
  if (soaked > 0.) { float trodden = max(mud, 1. - bare), low = smoothstep(.71 - .13 * trodden, .77 - .13 * trodden, m3 * .2 + m4 * .42 + ns(at / 1.4 + 3.) * .38) * smoothstep(.985, .998, vUp) * smoothstep(4., 1., px); ground *= 1. - .25 * soaked; wet = max(wet, soaked * mix(.02 + .05 * trodden, .85, low)); }          // rain: darker earth with a dull shine; puddles a few metres across, most of them where the ground is trodden
  ${SEA ? water.SHORE : ''}
  ground *= lift;
  if (snowy > 0.) { float s = smoothstep(.12, .5, snowy * .72 + mott * .75 + (m4 - .5) * .22 - leafy * .08 - mud * .24 - length(lean) * .34 - smoothstep(.95, .75, vUp) * .5 - (1. - bare) * .1); ground = mix(ground, vec3(.7, .745, .82) * (.93 + mott * .18), s * .95); lean *= 1. - s * .7; }          // snow: blown thin on ridges of plough, trodden and torn away at the front
  ground = mix(vec3(dot(ground, vec3(.3, .59, .11))) * vec3(1.05, 1., .88), ground, .66); ground = mix(ground, ground * vec3(1.06, .98, .86), ns(at / 900.)); diffuseColor.rgb = mix(ground, vec3(.045, .058, .055), wet);
  ${SEA ? water.SEA : ''}`;
const TILT = /* glsl */`#include <normal_fragment_maps>
  ${SEA ? water.WAVES : ''} if (wet > 0.${SEA ? ' && sea < .5' : ''}) { float a = ns(at / 2.3) + ns(at.yx / 5.1) * .6, b = ns(at.yx / 2.1 + 9.) + ns(at / 4.7) * .6; normal = normalize(mix(normal, (viewMatrix * vec4((a - .8) * .035, 1., (b - .8) * .035, 0.)).xyz, wet)); }          // ripples
  { vec2 l = lean * (1. - wet); normal = normalize(normal * sqrt(max(.12, 1. - min(dot(l, l), .88))) + (viewMatrix * vec4(l.x, 0., -l.y, 0.)).xyz); }
#if NUM_DIR_LIGHTS > 0
  { vec3 s = directionalLights[0].direction; float high = dot(s, (viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(normal + s * leafy * (1. - wet) * .5 * smoothstep(.5, .12, high)); }          // blades stand up: a low sun shines on their sides, though it only grazes the ground
#endif`;
return { HEAD, COLOUR, TILT, gleam: SEA ? '(1.5 - .75 * sea)' : '1.5', shade: SEA ? '\n' + water.SHADE : '' };
}
export const HERE = words({ FL });
// The ground of Flanders as it will be once that front is loaded, on either line
export async function abroad() { return words({ FL: await import('./flanders/land.js') }); }

// How much lighter the ground is drawn, for a scene staged on it in low light
export const LIFT = { value: 1 };
// The ground pictures, for other things made of earth: gun pits and banks
export const PICTURES = { skin: { value: null }, grain: { value: null } };
export function buildSoil() {
  const blank = (...c) => Object.assign(new THREE.DataArrayTexture(new Uint8Array(9 * 4).map((_, i) => c[i % 4]), 1, 1, 9), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, unpackAlignment: 1, needsUpdate: true }), skin = blank(128, 128, 90, 255), grain = blank(128, 128, 128, 255);
  PICTURES.skin.value = skin; PICTURES.grain.value = grain;
  const LN = 1024, TWO = OLD ? 2 : 1, line = new Float32Array(LN * 4 * TWO); for (let i = 0; i < LN; i++) { const q = (i / (LN - 1) - .5) * SIZE; line[i * 4] = front(q); line[i * 4 + 1] = torn(q); line[i * 4 + 2] = FL?.SLANT ? lean(q) : scar(q); line[i * 4 + 3] = scarred(q); if (OLD) line.set([OLD.from(q), OLD.to(q), OLD.how], (LN + i) * 4); } const lineMap = new THREE.DataTexture(line, LN, TWO, THREE.RGBAFormat, THREE.FloatType); lineMap.needsUpdate = true;
  const pits = new THREE.DataTexture(new Uint8Array((ACROSS + 1) * ROWS * 4), ACROSS + 1, ROWS), pitRow = { value: 0 };
  return {
    uniforms: { skin: { value: skin }, grain: { value: grain }, lineMap: { value: lineMap }, fields: { value: fieldMap() }, pits: { value: pits }, pitRow, lift: LIFT, ...plain, ...(FL && !FL.DRY ? waves() : {}) },
    ready: Promise.all([skins(skin, 'relief'), skins(grain, 'tone')]).catch(e => console.warn('ground close-ups missing: ' + e.message)),
    // digging works out the holes round a place, focus shows them
    digging: holes, focus([d, row]) { pits.image.data.set(d); pits.needsUpdate = true; pitRow.value = row; },
    // Turns a plain material into ground. own: uniforms of this one material. W: the words, if not those of this front
    dress(m, shared, own, W = HERE) {
      m.onBeforeCompile = s => { Object.assign(s.uniforms, shared, own, LAND);
        s.vertexShader = 'attribute float mark; uniform vec4 land; varying float vMark, vUp, vLow;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if (dot(objectNormal, objectNormal) < 1e-6) objectNormal = vec3(0., 1., 0.);').replace('#include <uv_vertex>', `#include <uv_vertex>\n vec4 onMap = modelMatrix * vec4(position, 1.); vUp = normal.y / max(length(normal), 1e-4); vLow = position.y; vMark = mark; vMapUv = vec2(onMap.x, -onMap.z) / land.x + .5;`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', W.HEAD + '\nvoid main() {').replace('#include <map_fragment>', W.COLOUR).replace('#include <normal_fragment_maps>', W.TILT).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, .62, soaked), .3, wet);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + W.shade + '\n reflectedLight.directSpecular = mix(reflectedLight.directSpecular, min(reflectedLight.directSpecular, vec3(.22, .21, .19)), wet);\n if (wet > .01) { vec3 n = normalize((vec4(normal, 0.) * viewMatrix).xyz), v = normalize(vRay), b = reflect(v, n); b.y = abs(b.y); reflectedLight.indirectSpecular += skyAt(b, fogColor) * (.03 + .97 * pow(1. - max(dot(-v, n), 0.), 4.)) * wet * ' + W.gleam + '; }'); };
      m.customProgramCacheKey = () => W === HERE ? 'ground' : 'ground abroad'; return m;
    },
  };
}
