// What bullets, fire, broken spars and the ground do to an aircraft you can see. The fight itself is in sim.js: this only draws it.
// Everything here follows from the events of the fight (hit, torn, snap, crash) and from time, so the mission recorder can
// play it again, or jump to any moment and rebuild it (see `rebuild`).
// Sizes, times and shapes are ESTIMATES made to be readable at 1 to 200 m. A real .303 hole is about 8 mm; these are 3 to 8 cm.
// Frames: `path` is in the aircraft's own axes (forward, right, down). The model has +x right, +y up, +z aft, with its nose datum at z = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp } from './sim.js';
import { Scars } from './scars.js';
import { whole } from './pieces.js';

const HOLES = 20, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), AX = V(1, 0, 0), AZ = V(0, 0, 1);
const smooth = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const SKINNED = /^(wing_|aileron_|airframe$|tail$|rudder|elevator)/, SOFT = /^(wing_|aileron_|airframe$|tail$|rudder|elevator|struts$|wires$)/, CLOTH = /^(linen|doped|ply|paint|metal)/;
const seedOf = p => { let h = 17; for (const v of p) h = Math.imul(h ^ Math.round(v * 997), 0x5bd1e995) ^ h >>> 13; return h; };

// ---------- the surface: holes, torn edges, burnt cloth, oil ----------
const NOISE = /* glsl */`
  float wh(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
// Bends and crushes. Everything is worked out in the aircraft's own frame (off: where this part hinges), so struts stay on their wings.
// bend: beyond x metres out on one side, how much it curls up and twists. crush: nose squeezed back from z, crumpling, sagging wings. kink: tail bent up and sideways beyond z.
// slab: the ground under a wreck as a plane; what would go below it is flattened against it
const WARP = /* glsl */`
  uniform vec4 bend, crush, slab; uniform vec3 kink, off; varying vec3 vHurt; varying float vLow;
  vec3 warped(vec3 p) { p += off; vec3 o = p;
    if (bend.w != 0.) { float s = max(0., p.x * bend.w - bend.x); p.y += bend.y * s * s + p.z * bend.z * s; p.x -= bend.w * bend.y * bend.y * s * s * s * .6; }
    if (crush.x > -90.) {
      float t = max(0., crush.x - p.z); p.z += t * crush.y; p.xy *= 1. + t * crush.y * (wn(o * 3.1) - .2) * 1.1; p.xy += (vec2(wn(o * 2.3 + 5.), wn(o * 2.3 + 17.)) - .5) * t * crush.y * .9;
      float far = min(1., abs(o.x) * .5 + .5); p.y -= crush.w * o.x * o.x; p += (vec3(wn(o * 1.6 + 3.), wn(o * 1.6 + 11.), wn(o * 1.6 + 29.)) - .5) * vec3(.3, 1., .4) * crush.z * far; p.y += (wn(o * 4.7 + 41.) - .5) * crush.z * .3; }
    if (kink.z > 0.) { float t = max(0., p.z - kink.z); p.y += kink.x * t * t; p.x += kink.y * t * t; } return p - off; }`;
const BEND = `vHurt = position; vLow = 9.; vec3 transformed = warped(position); if (dot(slab.xyz, slab.xyz) > .5) { vec3 at = (modelMatrix * vec4(transformed, 1.)).xyz; float h = dot(slab.xyz, at) - slab.w, low = .02 + .13 * wn((position + off) * 2.6) + .02 * step(0., position.y); if (h < low) { transformed += transpose(mat3(modelMatrix)) * slab.xyz * (low - h); h = low; } vLow = h; }`;
// What is gone: beyond a break (ragged, along the grain if it is wood), inside a hole, burnt away
const GONE = /* glsl */`
  varying vec3 vHurt; varying float vLow; uniform vec4 holes[${HOLES}], cuts[3], burn; uniform vec3 off, grain; uniform int holeN; uniform float fray, jag, stub, ember; float charred = 0., glowing = 0., frayed = 0.;
  void gone() { vec3 o = vHurt + off; float rag = wn(o * grain) * .55 + wn(o * grain * 3.1) * .45, wide = wn(o * 2.7 + 7.) * .6 + wn(o * 6.1 + 3.) * .4;
    for (int i = 0; i < 3; i++) { float d = dot(cuts[i].xyz, vHurt) - cuts[i].w - (rag - .5) * 2. * fray - (wide - .5) * 2. * jag - stub; if (d > 0.) discard; frayed = max(frayed, 1. - smoothstep(0., .05, -d)); }
    for (int i = 0; i < ${HOLES}; i++) { if (i >= holeN) break; vec3 d = vHurt - holes[i].xyz; d.z *= d.z > 0. ? .6 : 1.15; float big = smoothstep(.04, .12, holes[i].w), q = mix(length(d), max(max(abs(d.x), abs(d.z)), abs(d.y)) * .9 + length(d) * .22, big) / holes[i].w - (rag - .5) * .35 - (wn(o * vec3(9., 9., 6.) + holes[i].w) - .5) * .9 * big; if (q < 1.) discard; frayed = max(frayed, 1. - smoothstep(1., mix(1.7, 1.22, big), q)); }
    if (burn.w > 0.) { vec3 d = vHurt - burn.xyz; d.z *= d.z > 0. ? .55 : 1.3; float q = length(d) + (wn(vHurt * 5.) - .5) * .9 + (rag - .5) * .25 - burn.w; if (q < 0.) discard; charred = 1. - smoothstep(.0, .55, q); glowing = 1. - smoothstep(0., .07, q); } }`;
const V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), SHAPE = ['bend', 'crush', 'kink', 'slab', 'off'];
// A copy of a material that can be holed, cut, burnt, oiled, bent and muddied. cuts: up to three planes; what lies beyond one is gone
function hurtful(base, fray = .05, wood = false) {
  const m = base.clone(), U = m.userData.hurt = { holes: { value: Array.from({ length: HOLES }, () => V4()) }, holeN: { value: 0 }, cuts: { value: [0, 1, 2].map(() => V4(0, 0, 0, 1e3)) }, fray: { value: fray }, jag: { value: .2 }, stub: { value: 0 }, grain: { value: wood || V(23, 23, 23) }, burn: { value: V4() }, ember: { value: 0 }, oil: { value: V4() }, mud: { value: 0 }, creased: { value: 0 }, bend: { value: V4() }, crush: { value: V4(-99) }, kink: { value: V() }, slab: { value: V4() }, off: { value: V() } }, key = base.customProgramCacheKey();
  const vert = s => s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE + WARP).replace('#include <begin_vertex>', BEND);
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r); Object.assign(s.uniforms, U); if (s.vertexShader.includes('vHurt')) return; vert(s);      // a cockpit cut into a damaged body: the parts are in already, and only need these values
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if (bend.w != 0. || crush.x > -90. || kink.z > 0.) { vec3 a = normalize(abs(objectNormal.y) < .9 ? cross(objectNormal, vec3(0., 1., 0.)) : cross(objectNormal, vec3(1., 0., 0.))), b = cross(objectNormal, a), o = warped(position); vec3 n = cross(warped(position + a * .04) - o, warped(position + b * .04) - o); if (dot(n, n) > 1e-12) objectNormal = normalize(n); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}${GONE} uniform vec4 oil; uniform float mud, creased;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n gone();')
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .42 + .03, frayed * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .01, .009), charred);
      if (mud > 0.) { float q = wn(vHurt * 3.1) * .5 + wn(vHurt * 11.) * .3 + wn(vHurt * 37.) * .2, k = max(smoothstep(.75, .0, vLow + (q - .5) * 1.1), smoothstep(.6, .72, q) * .8) * mud; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .068, .042) * (.55 + q * .9), k * .93); }
      if (oil.w > 0.) { vec3 d = vHurt - oil.xyz; float run = wn(vec3(vHurt.xy * 15., vHurt.z * .7)) * .65 + wn(vec3(vHurt.xy * 47., vHurt.z * 1.9)) * .35, wide = smoothstep(.95, .3, length(d.xy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .013, .009), wide * smoothstep(-.35, .1, d.z) * smoothstep(5. * oil.w, .2, d.z) * smoothstep(.72 - .42 * oil.w, .86 - .3 * oil.w, run) * .9); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (creased > 0.) { vec3 p = (vHurt.yxz + vHurt.zxy * .4) * vec3(4.5, 3.2, 1.7); float e = .09, q = abs(wn(p) - .5), z = abs(wn(p * 2.7) - .5) * .4; vec3 g = vec3(abs(wn(p + vec3(e, 0, 0)) - .5) - q, abs(wn(p + vec3(0, e, 0)) - .5) - q, abs(wn(p + vec3(0, 0, e)) - .5) - q) / e; g += vec3(abs(wn(p * 2.7 + vec3(e, 0, 0)) - .5) * .4 - z, 0., abs(wn(p * 2.7 + vec3(0, 0, e)) - .5) * .4 - z) / e; normal = normalize(normal - (viewMatrix * vec4(g, 0.)).xyz * creased); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(5., 1.1, .12) * glowing * ember * (.35 + .65 * wn(vHurt * 40.));`);
  };
  m.customProgramCacheKey = () => key + 'hurt';
  const d = m.userData.shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, U); vert(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + GONE).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n gone();'); }; d.customProgramCacheKey = () => 'hurtshade';      // its shadow has the same holes
  return m;
}

// ---------- what is under the cloth ----------
const GRAIN = { wing: V(7, 95, 95), airframe: V(80, 80, 7) };
const beam = (a, b, r, flat = 1) => { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return null; const g = new THREE.BoxGeometry(r * 2 * flat, L, r * 2); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1))); return g; };
// Two spars, the edges and a web for every rib, along the same lines as the kit's wing
function wingBones(w, side) {
  const out = [], y0 = w.root_y || 0, end = w.half - .12, N = w.ribs || Math.max(10, Math.round((w.half - y0) / .36)), at = (y, c, f = 0) => w.point(y * side, c, f), put = g => g && out.push(g);
  for (let i = 0; i < N; i++) { const a = y0 + (w.half - y0) * i / N, b = Math.min(end, y0 + (w.half - y0) * (i + 1) / N); if (b <= a) break; for (const c of [.13, .66]) put(beam(at(a, c), at(b, c), .017)); put(beam(at(a, .05), at(b, .05), .007)); put(beam(at(a, .94), at(b, .94), .003)); }
  for (let i = 0; i <= N; i++) { const y = Math.min(end, y0 + (w.half - y0) * i / N + .01), p = [], ix = [], C = 9; for (let j = 0; j <= C; j++) { const c = .04 + .9 * j / C, u = at(y, c, .72), d = at(y, c, -.72); p.push(u.x, u.y, u.z, d.x, d.y, d.z); if (j) { const k = j * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); out.push(g); }
  return mergeGeometries(out);
}
// Longerons and formers, from the sections the body was lofted from
function bodyBones(spec) {
  const out = [], put = g => g && out.push(g); for (const b of [].concat(spec.bodies || [])) {
    if (!b.main) continue; const flat = b.shape === 'flat', S = b.sections, x0 = S[0][0] + .12, x1 = S.at(-1)[0] - .08, n = Math.max(4, Math.round((x1 - x0) / .42)); let was = null;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n; let k = 1; while (k < S.length - 1 && S[k][0] < x) k++; const A = S[k - 1], B = S[k], f = clamp((x - A[0]) / (B[0] - A[0]), 0, 1), q = j => (A[j] ?? 0) + ((B[j] ?? 0) - (A[j] ?? 0)) * f, w = q(1) * .84, top = q(2) + (flat ? 0 : A[6] || 0) - .035, bot = q(3) + (flat ? 0 : A[6] || 0) + .035, c = flat ? 1 : q(4) > 2.4 ? .9 : .74;
      const ring = [[w * c, top * c], [w * c, bot * c], [-w * c, bot * c], [-w * c, top * c]].map(([y, z]) => V(y, z, x)); ring.forEach((p, j) => { put(beam(p, ring[(j + 1) % 4], .011)); if (was) put(beam(was[j], p, .014)); }); if (was && i % 2) put(beam(was[0], ring[1], .004)), put(beam(was[3], ring[2], .004)); was = ring;
    }
  } return out.length ? mergeGeometries(out) : null;
}

// ---------- loose cloth ----------
const time = { value: 0 }, clothes = new WeakMap();
function cloth(map, still = false) {
  const had = clothes.get(map) || {}; clothes.set(map, had); if (had[still]) return had[still]; const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .85 });
  m.onBeforeCompile = s => { s.uniforms.beat = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float beat; attribute vec2 lash;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = lash.x, t = beat * (31. + lash.y * 9.) + lash.y * 6.; ' + (still ? 'transformed.y -= k * k * (1.6 + lash.y * 1.5) + k * sin(t * .13) * .05; transformed.z -= k * k * .7;' : 'transformed.y += k * (sin(t - k * 5.) * .16 + sin(t * 1.7 - k * 8.) * .07 + .1); transformed.x += k * k * sin(t * .8 + k * 3.) * .05;') + ' }'); };
  m.customProgramCacheKey = () => 'lash' + still; return had[still] = m;
}
function strip(uv, wide, long, r) {
  const g = new THREE.PlaneGeometry(wide, long, 2, 9), p = g.attributes.position, t = g.attributes.uv, L = new Float32Array(p.count * 2), ph = r();
  for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / long, x = p.getX(i) * (1 - k * (.6 + .35 * ph)) + k * (ph - .5) * wide; t.setXY(i, uv.x + (t.getX(i) - .5) * .008, uv.y + (t.getY(i) - .5) * .03); const ragged = 1 + Math.sin(k * 23 + ph * 40 + (x > 0 ? 2 : 0)) * .22 * k; p.setXYZ(i, x * ragged, Math.abs(x) * .35 + Math.sin(k * 3.1) * long * .12, k * long); L[i * 2] = k * long; L[i * 2 + 1] = ph; }
  g.setAttribute('lash', new THREE.BufferAttribute(L, 2)); g.computeVertexNormals(); return g;
}

export class Wounds {
  // proto(type): the kit model everything is copied from, with its wings' shapes in userData.wings
  constructor(scene, fx, ground, specs, proto) { Object.assign(this, { scene, fx, ground, specs, proto }); this.pieces = []; this.scars = new Scars(scene, ground); this.inks = new WeakMap(); this.bones = {}; this.ray = new THREE.Raycaster(); this.hurt = new Set(); this.bone = new THREE.MeshStandardMaterial({ color: 0x9c8258, roughness: .85, side: THREE.DoubleSide }); this.warm = new THREE.Group(); this.warm.visible = false; this.kinds = new Set(); scene.add(this.warm); this.quiet = false; }

  // Makes the graphics card ready before the fight, so that the first hit does not stop the picture
  prepare(m) {
    m.group.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || !SOFT.test(o.parent?.name || '')) return; const b = o.material, k = [b.customProgramCacheKey(), !!b.map, !!b.envMap, b.transparent, b.side].join(); if (this.kinds.has(k)) return; this.kinds.add(k); const q = new THREE.Mesh(o.geometry, hurtful(b)); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = q.material.userData.shade; this.warm.add(q); if (b.map) for (const still of [false, true]) { const s = new THREE.Mesh(strip(new THREE.Vector2(.5, .5), .1, .3, () => .5), cloth(b.map, still)); s.castShadow = s.receiveShadow = true; this.warm.add(s); } });
    if (!this.kinds.has('bone')) {
      this.kinds.add('bone'); for (const own of [true, false]) { const q = new THREE.Mesh(new THREE.BoxGeometry(), hurtful(this.bone)); q.receiveShadow = q.castShadow = true; if (own) q.customDepthMaterial = q.material.userData.shade; this.warm.add(q); }
      const g = new THREE.PlaneGeometry(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(16), 4)); g.setAttribute('plot', g.attributes.uv); const q = new THREE.Mesh(g, this.scars.earth); q.receiveShadow = true; this.warm.add(q);
      // three keeps one shadow material for all plain things and turns it over as needed, so either side can be asked for late
      for (const side of [THREE.FrontSide, THREE.DoubleSide]) for (const many of [false, true]) { const m = new THREE.MeshStandardMaterial({ side }), b = new THREE.BoxGeometry(), k = many ? new THREE.InstancedMesh(b, m, 1) : new THREE.Mesh(b, m); k.castShadow = true; k.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.warm.add(k); }
    }
    for (const q of this.warm.children) q.frustumCulled = false; this.warm.scale.setScalar(1e-5);
  }

  // The record of one aircraft's injuries, made at its first one
  of(a) {
    const m = a.look3d; if (!m) return null; if (m.wound) return m.wound; const s = this.specs[a.type], body = m.group.children[0], seat = [].concat(s.cockpits || [])[0] || { x: m.cg + .9, z: .4 }, e = [].concat(s.engines || [])[0] || { x: .5, z: 0 }, wings = [].concat(s.wings || []).filter(w => !w.tailplane && !/centre/.test(w.name)), mid = [].concat(s.wings || []).filter(w => /centre/.test(w.name)).reduce((k, w) => Math.max(k, w.span / 2 + .06), 0);
    const w = m.wound = { m, body, spec: s, wings, root: Math.max(.52, mid), skins: [], own: new Map(), flaps: [], extra: [], hidden: [], hits: 0, tank: 0, leak: 0, age: 0, stage: 0, tears: [], seat, tankAt: V(0, (seat.z || 0) - .45, a.t.pusher ? seat.x + .8 : Math.max(.9, seat.x - .75)), engAt: V(0, e.z || 0, e.x), oil: 0, burn: 0, crash: null };
    for (const n of body.children) if (SKINNED.test(n.name)) for (const q of n.children) if (q.isMesh && CLOTH.test(q.material.name)) w.skins.push(q); this.hurt.add(m); return w;
  }
  // This mesh's own copy of its material
  skin(w, mesh, fray) { let m = w.own.get(mesh); if (!m) { const bone = mesh.userData.bone; m = hurtful(mesh.material, fray, bone && GRAIN[/^wing/.test(mesh.parent.name) ? 'wing' : 'airframe']); w.own.set(mesh, m); m.userData.was = mesh.material; m.userData.shadeWas = mesh.customDepthMaterial; mesh.material = m; mesh.customDepthMaterial = m.userData.shade; const o = this.pivot(mesh); m.userData.off = o; const U = m.userData.hurt; if (bone) { U.stub.value = .1; U.jag.value = .32; } U.off.value.copy(o); if (w.shape) for (const k in w.shape) U[k].value.copy ? U[k].value.copy(w.shape[k]) : U[k].value = w.shape[k]; if (w.oil) this.oiled(w, mesh, m); if (w.burn) this.burnt(w, m); } return m.userData.hurt; }
  pivot(mesh) { return mesh.parent?.userData.axis ? mesh.parent.position.clone() : V(); }
  // The frame inside a wing or the body, added once there is a gap to see it through
  frame(w, node) {
    const wing = /^wing_(.+)_([RL])$/.exec(node.name), key = w.spec.slug + node.name; if (!wing && node.name !== 'airframe' || node.userData.bones) return; node.userData.bones = true;
    if (!(key in this.bones)) { const W = this.proto(w.m.type)?.userData.wings?.[wing?.[1]]; this.bones[key] = wing ? W && wingBones(W, wing[2] === 'R' ? 1 : -1) : bodyBones(w.spec); }
    if (!this.bones[key]) return; const q = new THREE.Mesh(this.bones[key], this.bone); q.name = 'bones'; q.castShadow = q.receiveShadow = true; q.userData.bone = true; node.add(q); w.extra.push(q); const U = this.skin(w, q, .12), skin = node.children.find(c => w.own.has(c) && c !== q); if (skin) this.skin(w, skin).cuts.value.forEach((c, i) => U.cuts.value[i].copy(c)); U.burn.value.w = 0;
  }

  // ---------- holes ----------
  hole(w, hit, r, big) {
    const mesh = hit.object; if (mesh.userData.bone) return; const U = this.skin(w, mesh), at = hit.local, L = U.holes.value; let n = U.holeN.value;
    for (let i = 0; i < n; i++) if (Math.hypot(L[i].x - at.x, L[i].y - at.y, L[i].z - at.z) < (L[i].goal || L[i].w) + .12) { const now = L[i].goal || L[i].w, to = Math.min(.36, (big ? Math.max(now, .1) : now) + .05); this.grow(w, L[i], to); if (to > .1) this.frame(w, mesh.parent); return; }   // two holes close together are one tear
    if (n >= HOLES) { let k = 0; for (let i = 1; i < n; i++) if ((L[i].goal || L[i].w) < (L[k].goal || L[k].w)) k = i; n = k; w.tears = w.tears.filter(t => t.h !== L[k]); } else U.holeN.value++;
    const linen = /^(linen|doped)/.test(mesh.material.name); L[n].set(at.x, at.y, at.z, .015 + r() * .022); L[n].goal = 0; if (!big || !linen) return; this.grow(w, L[n], .09 + r() * .13); this.frame(w, mesh.parent);
    if (w.flaps.length - (w.torn || 0) < 9 && mesh.material.map && hit.uv) { const f = new THREE.Mesh(strip(hit.uv, .035 + r() * .06, .1 + r() * .24, r), cloth(mesh.material.map)); f.position.copy(at); f.position.z -= .03; if (hit.face.normal.y < 0) f.scale.y = -1; f.castShadow = f.receiveShadow = true; f.userData.bone = true; mesh.parent.add(f); w.flaps.push(f); w.extra.push(f); }
  }
  grow(w, h, to) { h.goal = to; const t = w.tears.find(t => t.h === h); if (t) t.to = Math.max(t.to, to); else w.tears.push({ h, to }); }
  // Every surface a line through the aircraft crosses. path: from, to, in the aircraft's own axes
  cross(w, from, to, lo = -.6, hi = 1.6) {
    const g = w.m.group, a = V(from[1], -from[2], -from[0]), b = V(to[1], -to[2], -to[0]), d = b.clone().sub(a), at = g.position.clone(), turn = g.quaternion.clone();
    // Worked out with the aircraft at the origin and its rudder and ailerons at rest (they are set again for the next picture), so that a hit lands on the same spot in the film
    for (const q of w.body.children) if (q.userData.axis) q.quaternion.identity(); g.position.set(0, 0, 0); g.quaternion.identity(); g.updateMatrixWorld(true); this.ray.set(a.clone().addScaledVector(d, lo), d.clone().normalize()); this.ray.far = d.length() * (hi - lo);
    const seen = [], all = this.ray.intersectObjects(w.skins.filter(q => q.parent.visible && q.visible), false); for (const h of all) if (!seen.some(q => q.object === h.object && q.point.distanceTo(h.point) < .01)) { h.local = h.object.worldToLocal(h.point.clone()); seen.push(h); } g.position.copy(at); g.quaternion.copy(turn); g.updateMatrixWorld(true); return seen;
  }
  hit(a, e) {
    const w = this.of(a); if (!w || !e.path || w.crash) return; const r = rng(seedOf(e.path[0])), [u, v] = e.path; w.hits++; let on = this.cross(w, u, v);
    if (!on.length) { const f = clamp((u[0] - .2) / Math.max(.01, u[0] - v[0]), 0, 1), x = e.body ? clamp(u[0] + (v[0] - u[0]) * f, -4, .8) : (r() - .5) * .8, y = e.body ? 0 : u[1] + (v[1] - u[1]) * f; on = this.cross(w, [x, y, -2.2], [x, y, 1.2], 0, 1); }        // the fight uses boxes, a little larger than the aircraft: bring it on to the nearest surface
    const tear = r() < .36; on.slice(0, 4).forEach((h, i) => this.hole(w, h, r, tear && i < 2));
    if (e.zone === 'tank') { w.tank++; w.leak = Math.min(1, w.tank * .3); } if (e.zone === 'engine') { w.oil = Math.min(1, w.oil + .2); this.oilAll(w); }
  }
  // A shell burst close by: many small splinters from one point
  torn(a, e) { const w = this.of(a); if (!w || w.crash) return; const r = rng(seedOf(e.from)); for (let i = 0; i < 30; i++) { const to = [1 - r() * 5, (r() - .5) * a.t.b * .85, .6 - r() * 1.6]; this.cross(w, e.from, to, 0, 1.5).slice(0, 2).forEach(h => this.hole(w, h, r, r() < .45)); } }

  oiled(w, mesh, m) { if (!/^(airframe|tail|wing_)/.test(mesh.parent?.name || '')) return; const o = m.userData.off; m.userData.hurt.oil.value.set(w.engAt.x - o.x, w.engAt.y - o.y, w.engAt.z - o.z + .25, w.oil); }
  oilAll(w) { for (const q of w.skins) if (q.parent.name === 'airframe') { this.skin(w, q); this.oiled(w, q, w.own.get(q)); } }
  burnt(w, m) { const o = m.userData.off; m.userData.hurt.burn.value.set(w.tankAt.x - o.x, w.tankAt.y - o.y, w.tankAt.z - o.z, w.burn); }

  // ---------- breaking ----------
  cut(w, node, i, n, d, fray) { for (const q of [...node.children]) if (q.isMesh && !w.flaps.includes(q)) { const o = this.pivot(q), U = this.skin(w, q, q.userData.bone ? .12 : .05); U.cuts.value[i].set(n.x, n.y, n.z, d - n.dot(o)); } }
  hide(w, o) { if (o.visible) { o.visible = false; w.hidden.push(o); } }
  // Part of the aircraft as a thing of its own: the nodes that `take` accepts, kept beyond the plane n.p = d. at: the point it hinges about, in the model's frame
  piece(a, w, take, n, d, at, o = {}) {
    const g = new THREE.Group(), inner = new THREE.Group(), hides = [], parts = {}; inner.position.copy(at).negate(); g.add(inner);
    for (const node of w.body.children) {
      const how = take(node); if (!how || !node.visible) continue; const c = new THREE.Group(); c.position.copy(node.position); c.quaternion.copy(node.quaternion); if (node.userData.axis) c.userData.axis = node.userData.axis; inner.add(c); parts[node.name] = c;
      for (const q of node.children) { if (!q.isMesh || !q.visible) continue; if (w.flaps.includes(q)) { if (how === 'whole' || n.dot(q.position) > d) c.add(q.clone()); continue; } const k = q.clone(), base = q.material.userData.was || q.material, m = hurtful(base, q.userData.bone ? .12 : .05, q.userData.bone && GRAIN[/^wing/.test(node.name) ? 'wing' : 'airframe']), from = q.material.userData.hurt, U = m.userData.hurt; m.name = base.name; m.userData.was = base; k.material = m; k.customDepthMaterial = m.userData.shade; U.off.value.copy(this.pivot(q)); U.jag.value = -.2; U.fray.value = -.05; if (q.userData.bone) { U.fray.value = .12; U.stub.value = .1; U.jag.value = .32; } hides.push(U); if (from) { from.holes.value.forEach((h, i) => U.holes.value[i].copy(h)); U.holeN.value = from.holeN.value; U.burn.value.copy(from.burn.value); U.mud.value = from.mud.value; for (const z of SHAPE) U[z].value.copy(from[z].value); from.cuts.value.forEach((h, i) => U.cuts.value[i].copy(h)); } if (how !== 'whole') { const f = U.cuts.value.find(h => h.w > 900) || U.cuts.value[2]; f.set(-n.x, -n.y, -n.z, -(d - n.dot(this.pivot(q)))); } k.castShadow = true; c.add(k); }
    }
    this.scene.add(g); const p = { g, a, w, at, hides, parts, t: 0, spin: V(), v: V(), hinge: null, down: false, ...o }; this.pieces.push(p); this.carry(p); return p;
  }
  // While it still hangs on, a piece goes where the aircraft goes
  carry(p) { const g = p.w.m.group; g.updateWorldMatrix(true, false); p.g.quaternion.copy(g.quaternion); if (p.hinge) p.g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(p.hinge.axis, p.hinge.to * p.hinge.k)); p.g.position.copy(p.at).add(p.w.body.position).applyMatrix4(g.matrixWorld); }
  // One side of the wings, or only the lower one, gone from `d` metres out
  shed(a, w, side, d, how, low) {
    const S = side > 0 ? 'R' : 'L', n = V(side, 0, 0), lower = w.wings.reduce((p, q) => (q.z < p.z ? q : p), w.wings[0]), upper = w.wings.reduce((p, q) => (q.z > p.z ? q : p), w.wings[0]), mine = low ? [lower] : low === false ? w.wings.filter(q => q !== lower) : w.wings, name = q => `wing_${q.name}_${S}`, flap = q => `aileron_${q.name}_${S}`; if (!lower) return null;
    const near = q => { const l = w.wings.find(k => flap(k) === q.name)?.aileron; return l && (l.from + l.to) / 2 > d; }, at = V(side * d, low ? lower.z : (upper.z + lower.z) / 2, (low ? lower : upper).x + upper.chord * .4);
    for (const q of mine) { const node = w.body.children.find(c => c.name === name(q)); if (node) this.frame(w, node); }
    const p = this.piece(a, w, node => mine.some(q => name(q) === node.name) ? 'cut' : mine.some(q => flap(q) === node.name) ? (near(node) ? 'whole' : null) : /^(struts|wires)$/.test(node.name) && !low ? 'cut' : null, n, d, at, { ...how, far: d, side }), k = side > 0 ? 0 : 1; this.tatters(a, w, p, mine, side, d);
    for (const node of w.body.children) { if (mine.some(q => name(q) === node.name) || (/^(struts|wires)$/.test(node.name) && (!low || node.name === 'wires'))) this.cut(w, node, k, n, d, .1); if (mine.some(q => flap(q) === node.name) && near(node)) this.hide(w, node); }
    for (const f of w.flaps) if (mine.some(q => name(q) === f.parent?.name) && f.position.x * side > d) this.hide(w, f); return p;
  }
  // Torn linen left streaming from both sides of a break
  tatters(a, w, p, mine, side, d) {
    const S = side > 0 ? 'R' : 'L', shapes = this.proto(w.m.type)?.userData.wings, r = rng(Math.round(d * 997) + side), still = !!w.crash;
    for (const q of mine) { const name = `wing_${q.name}_${S}`, node = w.body.children.find(c => c.name === name), W = shapes?.[q.name]; if (!node || !W || !node.visible) continue; for (let i = 0; i < 7; i++) { const c = .1 + .8 * (i + r()) / 7, at = W.point((d - .02) * side, c, .7), hit = this.cross(w, [-at.z, at.x, -at.y - .5], [-at.z, at.x, -at.y + .5], 0, 1).find(h => h.object.parent === node); if (!hit?.uv || !hit.object.material.map) continue;
      for (const [to, out] of [[node, -.03], [p.parts[name], .03]]) { if (!to || r() < .3) continue; const f = new THREE.Mesh(strip(hit.uv, .06 + r() * .16, .14 + r() * r() * .75, r), cloth(hit.object.material.map, still)); f.position.copy(hit.local); f.position.x += side * out; f.rotation.y = (r() - .5) * 1.1; f.castShadow = f.receiveShadow = true; f.userData.bone = f.userData.rag = true; to.add(f); if (to === node) { w.flaps.push(f); w.extra.push(f); w.torn = (w.torn || 0) + 1; } } } }
  }
  snap(a, e, v) {
    const w = this.of(a); if (!w || w.crash) return; const side = Math.sign(a.broken) || 1, how = e.how || 'fold', r = rng(w.hits * 71 + a.type.length * 13 + side); w.r = r; w.side = side; const span = Math.max(...w.wings.map(q => q.span / 2));
    if (how === 'lower') { this.shed(a, w, side, w.root, { curl: [-.05 - r() * .04, .2 + r() * .15], hinge: { axis: AX, to: -1.3, k: 0, time: .16 }, spin: V(-6 - r() * 4, r() * 2 - 1, side * 3), fly: 9 }, true); w.next = { t: 1.1, d: Math.max(w.root, span * .52) }; }
    else { const d = how === 'cut' ? Math.max(w.root, span * (.35 + r() * .25)) : w.root + r() * .25; this.shed(a, w, side, d, { curl: [.055 + r() * .05, (r() - .5) * .22], hinge: { axis: V((r() - .5) * .5, (r() - .5) * .5, 1).normalize(), to: side * (1.25 + r() * .5), k: 0, time: how === 'cut' ? .12 : .34 }, spin: V(r() * 3 - 1.5, r() * 3 - 1.5, side * (4 + r() * 4)), fly: 12 }); }
    if (!this.quiet) this.litter(w, this.world(w, V(side * w.root, .3, w.wings[0].x + .5)), v, 46, 1);
  }
  world(w, p) { w.m.group.updateMatrixWorld(true); return w.body.localToWorld(p); }
// Colours to cut rags from: taken from the aircraft's own paint
  inkOf(w) {
    if (w.inks) return w.inks; w.inks = []; for (const q of w.skins) { const m = w.own.get(q)?.userData.was || q.material, im = m.map?.image; if (!im?.width || !/^wing/.test(q.parent.name)) continue; let l = this.inks.get(im); if (!l) { l = []; try { const c = document.createElement('canvas'); c.width = 9; c.height = 3; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 9, 3); const d = x.getImageData(0, 0, 9, 3).data; for (let i = 0; i < d.length; i += 4) l.push(new THREE.Color().setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)); } catch { /* a picture that cannot be read back: plain linen */ } this.inks.set(im, l); } w.inks.push(...l.map(c => c.clone().multiply(m.color).getHex())); }
    w.inks.push(0xb9b09a, 0xaaa28c); return w.inks;
  }
  litter(w, p, v, n, k, life = 9, spread = .4) {
    const F = this.fx.scraps, R = s => (Math.random() - .5) * 2 * s, inks = this.inkOf(w), ink = () => w.burn > .4 && Math.random() < .7 ? 0x1d1917 : inks[Math.floor(Math.random() * inks.length)]; for (let i = 0; i < n; i++) {
      const z = Math.random(), kind = z < .52 ? 'rag' : z < .74 ? 'spar' : z < .86 ? 'rib' : z < .93 ? 'panel' : 'spar', q = V(p.x + R(spread), p.y + R(spread * .5), p.z + R(spread)), u = V(v.x * .72 + R(8 * k), v.y * .72 + R(6 * k) + 2, v.z * .72 + R(8 * k)), T = .02 + Math.random() * .025, size = { rag: .07 + Math.random() ** 3 * .7, spar: [T, T * 1.4, .2 + Math.random() ** 2 * 1.1], rib: .35 + Math.random() * .65, panel: .35 + Math.random() * .45 }[kind]; F.add(kind, q, u, size, ink(), life * (.7 + Math.random() * .6)); }
  }

  // ---------- the ground ----------
  // v: the speed it arrived with. The wreck slides, tips and settles in the first two seconds; its rest depends on how steeply it came in
  // wet: into the sea. No soil is thrown up, and the wreck goes under in ten seconds, before the report comes up
  crash(a, v, burns, at, wet = false) {
    const w = this.of(a); if (!w || w.crash) return; const g = w.m.group; if (at) g.position.set(at[1], -at[2], -at[0]); const r = rng(seedOf(at || a.pos)), flat = Math.hypot(v.x, v.z), S = v.length(), dive = Math.atan2(-v.y, flat), over = UP.clone().applyQuaternion(g.quaternion).y < -.2, steep = dive > .6 || over && dive > .3, dir = flat > 1 ? V(v.x / flat, 0, v.z / flat) : V(0, 0, -1).applyQuaternion(g.quaternion).setY(0).normalize();
    const nose = V(0, 0, -1).applyQuaternion(g.quaternion), yaw = Math.abs(nose.y) < .95 ? Math.atan2(-nose.x, -nose.z) : Math.atan2(-dir.x, -dir.z), c = w.crash = { t: 0, from: g.position.clone(), q0: g.quaternion.clone(), dir, speed: flat, stop: steep ? 190 : 24, steep, pitch: steep ? -(.72 + r() * .35) : -.13 - r() * .09, wet, roll: (r() < .5 ? -1 : 1) * (steep ? r() * .3 : .12 + r() * .2), yaw: yaw + (r() - .5) * (steep ? .7 : 1.7), burns }; c.time = steep ? .22 : Math.max(.35, c.speed / c.stop); c.far = Math.min(34, c.speed * c.time / 2); const hard = clamp(S / 42, .35, 1);
    c.form = { nose: w.m.cg + (steep ? .5 : -.35), squeeze: steep ? .42 + r() * .2 : .2, crumple: (steep ? .42 : .34) * hard, sag: (steep ? .03 : .045 + r() * .03), kink: V((steep ? .035 : -.03) * (.6 + r()), (r() - .5) * .09, w.seat.x + .9) };
    c.t = 99; this.rest(w); const end = g.position.clone(), fwd = V(0, 0, -1).applyQuaternion(g.quaternion).setY(0).normalize(); c.t = 0; c.done = false; const sd = Math.floor(r() * 1e6);
    if (wet) c.scar = null; else if (steep) { end.addScaledVector(fwd, w.m.cg * Math.cos(c.pitch) * .75); c.scar = this.scars.crater(end.x, end.z, dir, .8 + hard * .3, burns, sd); } else c.scar = this.scars.furrow(c.from.x, c.from.z, dir, c.far, burns, sd); this.rest(w);
    for (const node of w.body.children) if (SOFT.test(node.name) && node.visible) for (const q of node.children) if (q.isMesh && !q.userData.rag && !w.flaps.includes(q)) this.skin(w, q); for (const f of w.flaps) f.material = cloth(f.material.map, true);
    const lost = r() < .5 ? 1 : -1, cast = k => V(dir.x * flat * k + (r() - .5) * 5, 2.5 + r() * 4 + S * .05, dir.z * flat * k + (r() - .5) * 5), torn = S > 24;
    for (const side of [1, -1]) if (a.broken !== side) { const loose = torn && (side === lost ? S > 30 : r() < .25), d = w.root + r() * (steep ? .3 : .9); w.next = null; const o = to => ({ curl: [-.03 - r() * .03, (r() - .5) * .12], hinge: { axis: V(0, (r() - .5) * .9, 1).normalize(), to: side * to, k: 0, time: loose ? .12 : .4, stay: !loose }, v: cast(.45), spin: V((r() - .5) * 5, (r() - .5) * 4, (r() - .5) * 6), fly: 0 });
      if (loose || steep) this.shed(a, w, side, d, o(.25 + r() * .5)); else { this.shed(a, w, side, d, o(.05 + r() * .1), true); this.shed(a, w, side, d, o(-.22 - r() * .1), false); } }        // the struts give way and the upper wing comes down on the lower
    const gear = w.body.children.find(q => q.name === 'gear'); if (gear && torn) { this.piece(a, w, q => q === gear && 'whole', AX, 0, V(0, -1, w.m.cg - .3), { v: cast(.7), spin: V(-9, r() * 2, r() * 3), size: .32 }); this.hide(w, gear); }
    if (S > 30 && !a.t.pusher) { const z = w.seat.x + .75 + r() * .5, n = AZ, tail = q => /^(tail|rudder|elevator)/.test(q.name) ? 'whole' : q.name === 'airframe' && 'cut', air = w.body.children.find(q => q.name === 'airframe'); this.frame(w, air); this.piece(a, w, tail, n, z, V(0, .05, z), { hinge: { axis: V(1, (r() - .5) * .9, 0).normalize(), to: (steep ? -1 : 1) * (.25 + r() * .4), k: 0, time: .5, stay: true } }); this.cut(w, air, 2, n, z, .14); for (const q of w.body.children) if (/^(tail|rudder|elevator)/.test(q.name)) this.hide(w, q); }
    for (const q of w.m.props) this.hide(w, q); if (!this.quiet) this.litter(w, (steep ? end : g.position).clone().setY(g.position.y + .5), v.clone().multiplyScalar(steep ? .25 : .4), steep ? 100 : 40, .8, 70, 1.6);
  }
  // Down in one piece, but on its nose
  over(a) { const w = this.of(a); if (!w || w.crash) return; const g = w.m.group; w.crash = { t: 0, from: g.position.clone(), q0: g.quaternion.clone(), dir: V(), speed: 0, stop: 1, time: .9, far: 0, steep: true, soft: true, pitch: -1.05, roll: .12, yaw: Math.atan2(-V(0, 0, -1).applyQuaternion(g.quaternion).x, -V(0, 0, -1).applyQuaternion(g.quaternion).z) }; for (const q of w.m.props) this.hide(w, q); }
  // Where a wreck lies, given its age
  rest(w) {
    const c = w.crash, g = w.m.group, k = clamp(c.t / c.time, 0, 1), s = c.far * (1 - (1 - k) ** 2), p = c.from.clone().addScaledVector(c.dir, s), G = (x, z) => this.ground(-z, x), y = G(p.x, p.z), n = V(G(p.x - 2, p.z) - G(p.x + 2, p.z), 4, G(p.x, p.z - 2) - G(p.x, p.z + 2)).normalize(), f = smooth(c.t, 0, c.steep ? .45 : Math.min(1.1, c.time)), reach = w.m.cg;
    const low = c.steep ? reach * Math.sin(-c.pitch) + .45 * Math.cos(c.pitch) - (c.soft ? .15 : 1.15) : .42, to = new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(c.pitch, c.yaw, c.roll, 'YXZ'))); g.quaternion.copy(c.q0).slerp(to, f); p.y = c.from.y * (1 - f) + (y + low) * f + (c.steep ? 0 : Math.abs(Math.sin(k * 9)) * .35 * (1 - k) ** 2) - (c.wet ? 1.1 * f + 5.4 * smooth(c.t, .8, 10.5) : 0); g.position.copy(p); g.updateMatrixWorld(true);
    if (c.soft) return; const F = c.form, D = n.x * p.x + n.y * y + n.z * p.z; w.shape = { crush: V4(F.nose, F.squeeze * f, F.crumple * f, F.sag * f), kink: V(F.kink.x * f, F.kink.y * f, F.kink.z), slab: V4(n.x, n.y, n.z, D + (c.steep ? -.1 : .0)), mud: c.wet ? 0 : f, creased: .2 * f }; if (c.done) return; c.done = f >= 1 && k >= 1 && !(c.wet && c.t < 11);
    for (const m of w.own.values()) this.mould(m.userData.hurt, w.shape); for (const q of this.pieces) if (q.w === w && q.hinge?.stay) for (const U of q.hides) this.mould(U, w.shape);
  }
  mould(U, shape) { for (const k in shape) if (U[k].value?.copy) U[k].value.copy(shape[k]); else U[k].value = shape[k]; }

  // ---------- time ----------
  // One aircraft, once it has been placed. Called for every picture
  update(a, dt) {
    const m = a.look3d; let w = m?.wound; if (!w && (a.fire || a.dead)) w = this.of(a); if (!w) return; w.age += dt; for (const t of w.tears) t.h.w += (t.to - t.h.w) * Math.min(1, dt * 1.6);
    if (a.dead && !w.slump) w.slump = .001; if (w.slump) { w.slump = Math.min(1, w.slump + dt * 1.4); const q = m.crew[0]; if (q) { const p = V(0, w.seat.z - .15, w.seat.x); q.quaternion.setFromAxisAngle(AX, -.55 * smooth(w.slump, 0, 1)); q.position.copy(p).sub(p.clone().applyQuaternion(q.quaternion)); } }
    if (w.crash && w.burn > 1.2) for (const q of m.crew) this.hide(w, q);
    if (a.fire || w.crash?.burns) {                                               // the cloth burns back from the tank
      if (!w.lit) { w.lit = true; for (const q of [...w.skins]) if (/^(airframe|wing_)/.test(q.parent.name)) { this.skin(w, q); this.frame(w, q.parent); } }
      w.burn = Math.max(w.burn, Math.min(3.9, clamp((a.fire - 1.5) * .13, 0, 1.7) + (w.crash ? w.crash.t * .1 + .12 : 0))); const glow = w.crash ? Math.max(0, 1 - w.crash.t / 90) : 1; for (const [q, s] of w.own) if (!q.userData.bone) { this.burnt(w, s); s.userData.hurt.ember.value = glow; } else s.color.copy(this.bone.color).multiplyScalar(Math.max(.12, 1 - w.burn * .5));
      for (const p of this.pieces) if (p.w === w && p.hinge?.stay) p.g.traverse(q => { if (q.isMesh && q.name === 'bones') q.material.color.copy(this.bone.color).multiplyScalar(Math.max(.12, 1 - w.burn * .5)); const U = q.isMesh && !q.userData.bone && q.material.userData.hurt; if (U) { const o = this.pivot(q); U.burn.value.set(w.tankAt.x - o.x, w.tankAt.y - o.y, w.tankAt.z - o.z, w.burn); U.ember.value = glow; } });
    }
    if (w.next && w.age && (w.wait = (w.wait || 0) + dt) > w.next.t && !w.crash) { const n = w.next, r = w.r; w.next = null; this.shed(a, w, w.side, n.d, { hinge: { axis: AZ, to: w.side * 1.4, k: 0, time: .3 }, spin: V(r() * 3, r() * 3, w.side * 5), fly: 10 }, false); }
    if (w.crash) { const c = w.crash; c.t += dt; this.rest(w); if (c.scar && !c.steep) this.scars.upTo(c.scar, c.t >= c.time + .1 ? 1e3 : c.far * (1 - (1 - clamp(c.t / c.time, 0, 1)) ** 2) + 1.4); for (const d of m.group.children) if (d.geometry?.type === 'CircleGeometry') d.visible = false; for (const q of w.hidden) q.visible = false; if (dt && !this.quiet && !c.soft && c.t < c.time && !c.steep) for (let i = 0; i < 5; i++) if (Math.random() < dt * 60) { if (!i) this.litter(w, m.group.position, c.dir.clone().multiplyScalar(6), 1, .6, 70, 1.5); const v = V(c.dir.x * 5 + (Math.random() - .5) * 9, 2 + Math.random() * 5, c.dir.z * 5 + (Math.random() - .5) * 9); if (i < 2 && !c.wet) this.fx.scraps.add('clod', m.group.position.clone().addScaledVector(c.dir, 1.5), v, .03 + Math.random() ** 3 * .15, 0x4c3c2c, 60); this.fx.add(m.group.position.clone().add(V((Math.random() - .5) * 3, -.3, (Math.random() - .5) * 3)), c.wet ? 0xcfd7d4 : 0x6f5f47, { size: .5, grow: 2.2, life: 1.5 + Math.random() * 2, vel: [c.dir.x * 6, 1.5 + Math.random() * 3.5, c.dir.z * 6], drag: 1.5, lift: -1.5, alpha: .6 }); } }
    else for (const q of w.hidden) q.visible = false;
  }
  // Every loose piece, after all aircraft are placed
  step(dt, wind = [0, 0]) {
    time.value += dt; this.scars.step(dt); for (const p of this.pieces) {
      p.t += dt; const h = p.hinge; if (h && !p.free) { h.k = Math.min(1, (p.t / h.time) ** 1.6); if (p.curl) for (const U of p.hides) U.bend.value.set(p.far, p.curl[0] * h.k, p.curl[1] * h.k, p.side); this.carry(p); if (h.stay || h.k < 1) continue; }
      if (!p.free) { p.free = true; const w = p.w; if (!w.crash) { const v = this.speed(p.a), up = UP.clone().applyQuaternion(w.m.group.quaternion); p.v.copy(v).multiplyScalar(.93).addScaledVector(up, p.fly * .7).add(V(p.w.side || 0, 0, 0).applyQuaternion(w.m.group.quaternion).multiplyScalar(p.fly * .5)); } const c = new THREE.Box3(); if (!p.size) { p.g.updateMatrixWorld(true); c.setFromObject(p.g); const o = c.getCenter(V()), l = p.g.worldToLocal(o.clone()); p.g.children[0].position.sub(l); p.g.position.copy(o); } }
      if (p.down) { if (p.settle < 1) { p.settle = Math.min(1, p.settle + dt * 2.5); p.g.quaternion.copy(p.qa).slerp(p.qb, smooth(p.settle, 0, 1)); if (!p.size) for (const U of p.hides) { U.slab.value.copy(p.slab); U.crush.value.set(-50, 0, .16 * p.settle, .02 * p.settle); U.creased.value = .2; U.mud.value = .8 * p.settle; } } continue; }
      if (!dt) continue; const air = V(wind[1], 0, -wind[0]), d = p.v.clone().sub(air), S = d.length(); p.v.y -= 9.81 * dt; p.v.addScaledVector(d, -Math.min(.9, 9.81 * S / (p.size ? 900 : 130) * dt)); p.g.position.addScaledVector(p.v, dt); const s = p.spin.length(); if (s) p.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(p.spin.clone().divideScalar(s), s * dt * (1 + .4 * Math.sin(p.t * 3))));
      if (!this.quiet && p.t < 5 && Math.random() < dt * 9 && !p.size) this.litter(p.w, p.g.position, p.v, 1, .5);
      const x = p.g.position.x, z = p.g.position.z, y = this.ground(-z, x) + (p.size || .22); if (p.g.position.y < y) {
        p.g.position.y = y; if (p.size && Math.abs(p.v.y) > 2) { p.v.y *= -.35; p.v.x *= .75; p.v.z *= .75; p.spin.multiplyScalar(.7); continue; } if (p.size && Math.hypot(p.v.x, p.v.z) > 1.5) { p.v.y = 0; p.v.x *= 1 - 1.6 * dt; p.v.z *= 1 - 1.6 * dt; continue; }
        p.down = true; p.settle = 0; p.qa = p.g.quaternion.clone(); const n = V(this.ground(-z, x - 1) - this.ground(-z, x + 1), 2, this.ground(-z + 1, x) - this.ground(-z - 1, x)).normalize(), up = UP.clone().applyQuaternion(p.qa), flip = up.y < 0 ? -1 : 1; p.qb = new THREE.Quaternion().setFromUnitVectors(up, n.multiplyScalar(flip)).multiply(p.qa); p.slab = V4(n.x * flip, n.y * flip, n.z * flip, 0); p.slab.w = p.slab.x * x + p.slab.y * (y - .22) + p.slab.z * z; if (!p.size) p.g.traverse(q => { if (q.userData.rag) q.material = cloth(q.material.map, true); });
        if (!this.quiet && !p.size) for (let i = 0; i < 8; i++) this.fx.add(p.g.position, p.w.crash?.wet ? 0xcfd7d4 : 0x8d8068, { size: .5, grow: 1.6, life: 1.5 + Math.random(), vel: [(Math.random() - .5) * 5, 1.5, (Math.random() - .5) * 5], drag: 1.5, alpha: .4 });
      }
    }
  }
  speed(a) { return V(a.v[1], -a.v[2], -a.v[0]); }

  // ---------- smoke, fire and petrol ----------
  // p: the middle of the aircraft; v: its speed. Rotary engines throw oil; water-cooled ones boil first
  smoke(a, dt) {
    const w = a.look3d.wound, m = a.look3d, v = this.speed(a), h = a.hp.engine, at = q => m.group.children[0].localToWorld(q.clone()), F = this.fx; if (!dt || a.crashed) return; const need = a.fire || (h < .72 && !a.dry) || a.dead && w?.oil || w?.leak && !a.dry; if (!need) { a.trail = null; return; } m.group.updateMatrixWorld(true); const s = this.of(a);
    if (a.fire) {
      const k = clamp(.22 + a.fire / 6.5, 0, 1), base = at(s.tankAt.clone().add(V(0, .1, .3))); F.trail(a, base, v, dt, 'fire', k); a.leakTrail = null;
      if (m.group.position.distanceTo(F.eye || base) < 500) for (let i = 0; i < 4; i++) if (Math.random() < dt * 75 * k) { const q = at(s.tankAt.clone().add(V((Math.random() - .5) * .8, .15 + Math.random() * .3, Math.random() * (.3 + 2.6 * k)))); F.add(q, 0x15110f, { size: .13 + .2 * k * Math.random(), grow: .9, life: .22 + Math.random() * .25, heat: 1.45, cool: 2.4, vel: [v.x * .86, v.y * .86 + 1, v.z * .86], drag: .6, alpha: .9 }); } return;
    }
    if ((h < .72 && !a.dry) || a.dead && s.oil) F.trail(a, at(s.engAt.clone().add(V(0, .1, .4))), v, dt, h < .3 ? 'oil' : a.t.spins ? 'blue' : 'steam', clamp((.8 - h) * 1.5, .15, 1)); else a.trail = null;
    if (s.leak && !a.dry) { const o = a.leakTrail ||= {}; F.trail(o, at(s.tankAt.clone().add(V(.25, -.25, .3))), v, dt, 'petrol', s.leak); }
  }

  // ---------- putting it right again ----------
  heal(m) {
    const w = m.wound; if (!w) return; for (const q of w.extra) { q.parent?.remove(q); if (w.flaps.includes(q)) q.geometry.dispose(); } for (const [q, s] of w.own) { q.material = s.userData.was; q.customDepthMaterial = s.userData.shadeWas; s.userData.shade.dispose(); s.dispose(); } for (const n of w.body.children) delete n.userData.bones; for (const q of w.hidden) q.visible = true; const c = m.crew[0]; if (c) { c.quaternion.identity(); c.position.set(0, 0, 0); } m.wound = null; this.hurt.delete(m);
  }
  clear() { for (const p of this.pieces.splice(0)) { this.scene.remove(p.g); p.g.traverse(q => q.isMesh && q.material.userData.hurt && (q.material.userData.shade.dispose(), q.material.dispose())); } this.scars.clear(); for (const m of [...this.hurt]) this.heal(m); }
  // The recorder has jumped to another moment: do again, without smoke or noise, all that happened before it. place: puts an aircraft where the film has it
  rebuild(...a) { whole(this.rebuilding(...a)); }
  // The same in pieces (pieces.js): a long flight with many wrecks takes a third of a second. Whoever gives up on the way must call return() on it
  *rebuilding(film, place, wind) {
    this.clear(); this.quiet = true; try { const now = film.b.t, list = film.tape.events.filter(e => e.t <= now && /^(hit|torn|snap|crash|landed)$/.test(e.kind)); let t = 0;
    // a wreck that has come to rest is not moved again at each step: the time that went by is added up, and it gets all of it at once, but for the last step: how far it has burnt goes by the time before a step
    const owed = new Map(), pay = m => { const dt = owed.get(m); owed.delete(m); if (dt && m.pilotOf) for (const q of [Math.max(0, dt - 1 / 20), Math.min(dt, 1 / 20)]) this.update(m.pilotOf, q); }, lies = c => c && c.t > Math.max(c.time, 1.2) && (!c.wet || c.t > 11);
    const pass = function* (to) { while (t < to - 1e-6) { const dt = Math.min(1 / 20, to - t); t += dt; for (const p of this.pieces) if (!p.free || !p.down) { this.step(dt, wind); break; } for (const m of this.hurt) if (!m.pilotOf) continue; else if (lies(m.wound?.crash)) owed.set(m, (owed.get(m) || 0) + dt); else this.update(m.pilotOf, dt); yield; } }.bind(this);
    for (const e of list) { const a = film.who(e.a); if (!a || a.balloon) continue; const moves = /snap|crash|landed/.test(e.kind); if (moves) { film.seek(e.t); for (const m of this.hurt) if (m.pilotOf) place(m.pilotOf); } yield* pass(e.t); if (!a.look3d) continue; pay(a.look3d); a.look3d.pilotOf = a; if (moves) place(a); this.apply(a, e, a.v); yield; }
    film.seek(now); for (const m of this.hurt) if (m.pilotOf) place(m.pilotOf); yield* pass(now); for (const m of [...owed.keys()]) if (this.hurt.has(m)) pay(m); } finally { this.quiet = false; }
  }
  apply(a, e, v) {
    if (e.kind === 'hit') this.hit(a, e); else if (e.kind === 'torn') this.torn(a, e); else if (e.kind === 'snap') this.snap(a, e, this.speed({ v })); else if (e.kind === 'landed') { if (e.over) this.over(a); } else if (e.kind === 'crash') { const u = this.speed({ v: e.was || a.was || v }); this.crash(a, u, !!a.fire || u.length() > 38, e.at); }
  }
}
