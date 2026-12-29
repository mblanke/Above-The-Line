// A propeller at speed: not a pane of glass, but wood smeared round the hub. How much of the view it hides at each distance
// from the hub is worked out from the width of the blades there. How they gather into fans, and how fast those drift, is made by eye.
import * as THREE from 'three';

// Half the width of a blade along its length, as a share of the radius: the same outline as in Models/kit/kit.js
const PLAN = [[.05, .042], [.19, .058], [.36, .079], [.58, .088], [.8, .075], [.94, .048], [1, .012]];
const half = r => { if (r <= PLAN[0][0]) return PLAN[0][1]; for (let i = 1; i < PLAN.length; i++) if (r <= PLAN[i][0]) { const [a, u] = PLAN[i - 1], [b, v] = PLAN[i]; return u + (v - u) * (r - a) / (b - a); } return 0; };
// The share of the circle at r (0 at the hub, 1 at the tip) that n blades cover
export const cover = (r, n = 2) => r <= 0 ? 1 : Math.min(1, n * 2 * half(r) / (2 * Math.PI * r));

export function airscrew(q) {
  const n = q.blades || 2, m = new THREE.MeshLambertMaterial({ color: q.color || '#7a4a22', side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false,
    // the picture's alpha means something see-through in front (sky.js), so the disc leaves its own cover there
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const own = { blades: { value: n }, even: { value: 0 }, come: { value: 1 }, plan: { value: Array.from({ length: 9 }, (_, i) => half(i / 8 || .001)) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vDisc = uv * 2. - 1.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDisc; uniform float blades, even, come, plan[9];').replace('#include <color_fragment>', `#include <color_fragment>
  { float r = length(vDisc), k = min(r, .999) * 8., w = 0.; for (int i = 0; i < 8; i++) if (float(i) <= k && k < float(i) + 1.) w = mix(plan[i], plan[i + 1], k - float(i));
    float hide = min(.92, blades * w / (3.1416 * max(r, .02))), turn = 1. - fract(atan(vDisc.y, vDisc.x) / 6.2832 * blades);          /* it turns clockwise from behind the pilot, so the tail lies anticlockwise */
    float fan = smoothstep(.42, .9, turn) * smoothstep(1., .93, turn), smear = .45 + 3.6 * fan;          // each blade as a camera catches it in about 1/150 of a second: a fan with a soft front edge and a long tail
    hide = mix(pow(hide, .74), hide, even);          // a camera makes more of the thin part near the tips than the bare sum
    hide *= mix(smear, 1.1, even) * smoothstep(1., .955, r);
    // looked at along its edge, there is more wood behind wood
    float slant = max(.22, abs(normalize(vNormal).z)); diffuseColor.a = 1. - pow(1. - clamp(hide, 0., .95), 1. / slant); diffuseColor.a *= come;
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, .05) * mix(.5, .8, fan); }`);
  };
  m.customProgramCacheKey = () => 'airscrew';
  const d = new THREE.Mesh(new THREE.CircleGeometry(q.d / 2, 48), m); d.name = 'airscrew';
  // dt seconds go by. inside: the pilot's own eye, which sees an even haze
  d.turn = (dt, rpm, inside) => { own.even.value = inside ? .75 : 0; const c = Math.min(1, Math.max(0, (rpm - 270) / 80)); own.come.value = c * c * (3 - 2 * c); d.rotation.z -= dt * (5 + rpm / 400); };
  return d;
}
