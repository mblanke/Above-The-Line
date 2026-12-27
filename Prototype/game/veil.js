// The sky draws its clouds over anything that has no depth, and smoke has none, so far clouds showed through black smoke.
// This draws the thick middle of the smoke once more, into the depth picture only. The shader needs a float `d`, how dense it is, and the line VEIL after it.
import * as THREE from 'three';
export const VEIL = '#ifdef SOLID\n if (d < .5) discard; gl_FragColor = vec4(0.); return;\n#endif\n';
export function veil(mesh, scene) {
  const m = mesh.material.clone(); m.uniforms = mesh.material.uniforms; m.defines = { SOLID: 1 }; m.colorWrite = false; m.depthWrite = true; m.blending = THREE.NoBlending; const v = new THREE.Mesh(mesh.geometry, m); v.frustumCulled = false; v.renderOrder = 9; scene.add(v); return v;
}
// A puff only a few pixels wide has no picture left to cut its edge from: it came out as a hard square dot. Below about twenty pixels it fades into a soft round one.
// `u` runs from -1 to 1 across the puff, `a` is its strength.
export const SOFT = 'float softly(float d, vec2 u, float a) { float s = max(length(dFdx(u)), length(dFdy(u))); return mix(d, smoothstep(1., .15, length(u)) * clamp(a, 0., 1.) * .8, smoothstep(.09, .3, s)); }';
