// The sea, the beach, the dunes and the floods of the Yser: what soil.js adds to the ground on this front.
// The water is part of the ground: it is painted, and lit as water, where the land lies level at 0. So nothing flickers between two surfaces however far off it is.
import * as THREE from 'three';
import { FL } from '../country.js';

const FROM = -72000,
  WIDE = 144000,
  POINTS = 1152;
// Where the Yser runs over the beach: how far east it meets the sea, and how many metres farther east it lies for each metre inland
export function crossing() {
  const p = FL.RIVERS.find(r => r.name === 'Yser mouth').p,
    at = d => {
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          [u, v] = [a, b].map(([n, e]) => FL.shore(e) - n);
        if (u >= d && v < d) return a[1] + ((b[1] - a[1]) * (u - d)) / (u - v);
      }
      throw Error('The Yser does not reach the sea');
    };
  const e = at(0);
  return [e, (at(100) - e) / 100];
}
export function uniforms() {
  const d = new Float32Array(POINTS * 4),
    [mouth, turn] = crossing();
  // for each distance east: how far north the shore lies, how far east of the river's mouth this is, and how much that shifts per metre inland
  for (let i = 0; i < POINTS; i++) {
    const e = FROM + (i / (POINTS - 1)) * WIDE;
    d.set([FL.shore(e), e - mouth, turn, 0], i * 4);
  }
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
// The plots of the shelled towns, known by the brick red the painter gave them (rubble.js): loose bricks, lumps of plaster, dust between them. what: the painted colour, px: metres to a point of the screen
export const BRICK = /* glsl */ `{ float rub = smoothstep(.24, .32, (what.r - what.g) / max(what.r, .01)) * smoothstep(.09, .13, what.r) * smoothstep(.15, .5, on.a) * (1. - wet) * smoothstep(3., 1.2, px); if (rub > .01) {
    float drift = ns(at / 5.3 + 2.) * .6 + ns(at / 1.7) * .4, thick = smoothstep(.36, .62, drift); vec3 heap = what * mix(.62, 1.12, drift);
    for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.1 : .42, seen = smoothstep(s * .9, s * .35, px); if (seen < .01) continue;
      vec2 g = mat2(.8, .6, -.6, .8) * at / s + float(i) * 17.3, c = floor(g), f = fract(g) - .5; float id = hs(c), a = id * 6.283; if (hs(c + 31.) > thick * .85) continue;
      f -= (vec2(hs(c + 7.), hs(c + 13.)) - .5) * .4; vec2 r = mat2(cos(a), sin(a), -sin(a), cos(a)) * f, h = vec2(.3, .17) * (.7 + hs(c + 19.) * .6); float w = px / s, in1 = (1. - smoothstep(h.x - w, h.x + w, abs(r.x))) * (1. - smoothstep(h.y - w, h.y + w, abs(r.y)));
      vec2 r2 = r + vec2(.07, .05); float dark = (1. - smoothstep(h.x, h.x + .1 + w, abs(r2.x))) * (1. - smoothstep(h.y, h.y + .1 + w, abs(r2.y)));
      float kind = hs(c + 23.); vec3 own = kind < .62 ? vec3(.27, .14, .095) : kind < .86 ? vec3(.43, .385, .31) : vec3(.085, .07, .06); own *= .75 + id * .5;
      heap = mix(heap, heap * .45, dark * seen * .8); heap = mix(heap, own, in1 * seen); lean += (vec2(id, hs(c + 5.)) - .5) * .7 * in1 * seen * rub; }
    what = mix(what, heap, rub); } }`;
// The words of the program. F: this front as flanders/land.js gives it, or as much of it as front.js tells beforehand
export function words(F) {
  const HEAD = `uniform sampler2D shoreMap; uniform float tide; float sea = 0., foam = 0., out0 = -1e5, dune = 0.;`;

  // Runs before the light: beach and dunes over the painted ground, then the sea over everything
  const SHORE = /* glsl */ `{
    float sx = clamp((at.x - ${FROM.toFixed(1)}) / ${WIDE.toFixed(1)}, 0., .99999) * ${(POINTS - 1).toFixed(1)}; int si = int(sx);
    vec3 coast = mix(texelFetch(shoreMap, ivec2(si, 0), 0).xyz, texelFetch(shoreMap, ivec2(si + 1, 0), 0).xyz, fract(sx)); out0 = at.y - coast.x; float d = -out0;
    if (max(abs(at.x), abs(at.y)) > ${(F.SIZE / 2).toFixed(1)}) { wet = 0.; if (ground.b > ground.r) ground = vec3(.13, .14, .062); }          // past the edge of the map the picture is a mirror, and its water means nothing
    if (d < 1500. && d > -60.) {
      float dry = d + (m2 - .5) * 46. + (m3 - .5) * 16., belt = smoothstep(1500., 700., d) * (1. - wet), tuft = m2 * .34 + m3 * .34 + m4 * .32;
      vec3 sand = mix(vec3(.47, .4, .285), vec3(.56, .49, .36), m2 * .5 + m3 * .5), marram = mix(vec3(.15, .165, .085), vec3(.235, .235, .13), m3);
      ground = mix(ground, mix(sand, marram, smoothstep(.4, .58, tuft + (1. - smoothstep(.75, .97, vUp)) * -.3 + smoothstep(100., 700., d) * .16)), belt * (.92 - .45 * smoothstep(300., 1300., d)) * mix(1., bare, sharp));
      if (px < 6.5) {          // grains, ripples and blown litter: a smooth slope of sand in the shade looks like water
        vec3 grit = vec3(1.); if (px < .9) grit = close(at - box.xy, 4., vec2(.6, .8), dx, dy, belt * .8 * smoothstep(.9, .12, px)).rgb; grit *= above(at, 8., px, belt * .6 * smoothstep(6.5, 3., px)); ground *= mix(vec3(1.), grit, mix(1., bare, sharp)); }
      dune = belt * smoothstep(.995, .9, vUp) * (1. - wet);
      if (cut > .01) {          // the side of a hollow in a village: grass and sandy earth, broken up, for a smooth pale slope in the shade looks like water
        vec3 side = mix(vec3(.2, .145, .085), marram * vec3(.85, .85, .7), smoothstep(.4, .6, m4 * .55 + m3 * .45)) * (.7 + .6 * ns(at / 1.3)); if (px < .9) side *= close(at - box.xy, 4., vec2(.6, .8), dx, dy, cut * smoothstep(.9, .12, px)).rgb; if (px < 6.5) side *= above(at, 8., px, .8 * smoothstep(6.5, 3., px));
        ground = mix(ground, side, cut * belt * (1. - mix(1., bare, sharp))); }
      float beach = smoothstep(105., 82., dry); ground = mix(ground, sand * (1. + (m4 - .5) * .12), beach);
      ground = mix(ground, vec3(.27, .225, .155), smoothstep(46., 22., d + (m2 - .5) * 20.) * .85); lean *= 1. - beach * .9;        // where the tide has been
      float mouth = abs(coast.y - coast.z * d) + (m3 - .5) * 9.; wet = max(wet * (1. - beach * smoothstep(44., 60., mouth)), smoothstep(42., 37., mouth) * step(d, 130.));          // no water stands on the sand, neither the painted edge of the sea nor shell holes; only the Yser runs out over it
    }
    float swash = sin(tide * .42 + ns(at / 90.) * 9.) * 3.5; sea = smoothstep(-1.5, 1.5, out0 + swash * smoothstep(40., 0., abs(out0)) + (m3 - .5) * 5.); wet = max(wet * step(sea, .5), sea);
    if (sea > 0. && px < 26.) {
      // three or four lines of breakers over the sandbanks, then white horses farther out
      float near0 = smoothstep(330., 200., out0), bend = ns(at / 140.) * 34. + ns(at / 37.) * 9., line = fract((out0 + bend) / 74. + tide * .035), crest = smoothstep(.0, .09, line) * smoothstep(.26, .07, line), broken = smoothstep(.36, .62, ns(vec2(at.x / 31. + floor((out0 + bend) / 74. + tide * .035) * 17., out0 / 60.)) * .7 + m4 * .3);
      foam = near0 * crest * broken * .7 + smoothstep(9., 1., out0) * .6 * (.5 + m4 * .5);
      vec2 w = at / vec2(9., 5.) + vec2(tide * .16, -tide * .05); w += (vec2(ns(at / 4.3 + 11.), ns(at / 3.1 + 5.)) - .5) * .9; foam = max(foam, smoothstep(.8, .92, ns(w) * .5 + ns(w * 2.3 + 4.) * .16 + ns(at / 61. + tide * .02) * .34) * .5 * smoothstep(5., 1.5, px) * smoothstep(120., 400., out0));
      if (px < 3.) { vec2 l = at + vec2(tide * .5, tide * -.3); float lace = ns(l / 5.7) * .4 + ns(l / 1.9 + 7.) * .35 + ns(l / .7) * .25; foam *= mix(1., smoothstep(.3, .62, lace + foam * .15), smoothstep(3., .7, px)); }          // from close by foam is torn and full of holes, not one white slab
      foam *= smoothstep(26., 9., px);
    }
  }`;
  // After the ground's own colour: the North Sea is green-brown inshore and grey-green outside
  const SEA = /* glsl */ `if (sea > 0.) { float shoal = smoothstep(1700., 60., out0 + (m1 - .5) * 500.); vec3 deep = mix(vec3(.036, .058, .056), vec3(.05, .068, .056), ns(at / 2300.)); deep = mix(deep, vec3(.125, .125, .085), shoal * .75); deep *= .88 + .24 * ns(at / vec2(700., 240.)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(deep, vec3(.72, .74, .72), foam), sea); }`;
  // A shadow on the open sea is faint: most of what the eye gets from water never lay in the shade. So the water keeps part of its sunlight, sheen included. Without it the shade is a bright blue
  const SHADE = /* glsl */ `
    #if NUM_DIR_LIGHTS > 0
      if (dune > .01) reflectedLight.indirectDiffuse += dune * .1 * vec3(1., .82, .58) * directionalLights[0].color * RECIPROCAL_PI * material.diffuseColor;          // sunlit sand all round throws warm light into the shade. How much is by eye
      if (sea > .01) {
        vec3 full = vec3(0.), sheen = vec3(0.), beam;
        beam = directionalLights[0].color * max(dot(normal, directionalLights[0].direction), 0.); full += beam; sheen += beam * BRDF_GGX(directionalLights[0].direction, geometryViewDir, normal, material);
        #if NUM_DIR_LIGHTS > 1
          beam = directionalLights[1].color * max(dot(normal, directionalLights[1].direction), 0.); full += beam; sheen += beam * BRDF_GGX(directionalLights[1].direction, geometryViewDir, normal, material);
        #endif
        full *= RECIPROCAL_PI * material.diffuseColor; reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, max(reflectedLight.directDiffuse, full * .62), sea); reflectedLight.directSpecular = mix(reflectedLight.directSpecular, max(reflectedLight.directSpecular, sheen * .62), sea);
      }
    #endif`;
  // Waves of five lengths. Each fades out as it gets smaller than a dot of the picture, or the far sea would glitter
  const WAVES = /* glsl */ `if (sea > .001) { vec2 g = vec2(0.); float L = 2.6, A = .05, spd = 1.1; mat2 R = mat2(.8, .6, -.6, .8); vec2 u = at; for (int i = 0; i < 5; i++) { float see = smoothstep(L * .55, L * .16, px); if (see > 0.) { vec2 p = u / L + vec2(tide * spd / L * 1.3, tide * spd / L * .5); float a = ns(p), b = ns(p + vec2(.35, 0.)), c = ns(p + vec2(0., .35)); g += (vec2(b - a, c - a) / .35) * A * see; } u = R * u + 17.; L *= 2.9; A *= .72; spd *= 1.6; } g *= smoothstep(-4., 60., out0) * .75 + .25; normal = normalize(mix(normal, (viewMatrix * vec4(-g.x, 1., g.y, 0.)).xyz, sea)); }`;
  return { HEAD, SHORE, SEA, SHADE, WAVES };
}
