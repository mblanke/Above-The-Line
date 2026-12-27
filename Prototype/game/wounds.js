// What bullets, fire, broken spars and the ground do to an aircraft you can see. The fight itself is in sim.js: this only draws it.
// Everything here follows from the events of the fight (hit, torn, snap, crash) and from time, so the mission recorder can
// play it again, or jump to any moment and rebuild it (see `rebuild`).
// Sizes, times and shapes are ESTIMATES made to be readable at 1 to 200 m. A real .303 hole is about 8 mm; these are 3 to 8 cm.
// Frames: `path` is in the aircraft's own axes (forward, right, down). The model has +x right, +y up, +z aft, with its nose datum at z = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp } from './sim.js';

const HOLES = 20, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), AX = V(1, 0, 0), AZ = V(0, 0, 1);
const smooth = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const SKINNED = /^(wing_|aileron_|airframe$|tail$|rudder|elevator)/, CLOTH = /^(linen|doped|ply|paint|metal)/;
const seedOf = p => { let h = 17; for (const v of p) h = Math.imul(h ^ Math.round(v * 997), 0x5bd1e995) ^ h >>> 13; return h; };

// ---------- the surface: holes, torn edges, burnt cloth, oil ----------
const NOISE = /* glsl */`
  float wh(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(wh(i), wh(i + vec3(1, 0, 0)), f.x), mix(wh(i + vec3(0, 1, 0)), wh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(wh(i + vec3(0, 0, 1)), wh(i + vec3(1, 0, 1)), f.x), mix(wh(i + vec3(0, 1, 1)), wh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
// A copy of a material that can be holed, cut, burnt and oiled. cuts: up to three planes; what lies beyond one is gone
function hurtful(base, fray = .16) {
  const m = base.clone(), U = m.userData.hurt = { holes: { value: Array.from({ length: HOLES }, () => new THREE.Vector4(0, 0, 0, 0)) }, holeN: { value: 0 }, cuts: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 1e3)) }, fray: { value: fray }, burn: { value: new THREE.Vector4(0, 0, 0, 0) }, ember: { value: 0 }, oil: { value: new THREE.Vector4(0, 0, 0, 0) } }, key = base.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHurt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHurt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vHurt; uniform vec4 holes[${HOLES}], cuts[3], burn, oil; uniform int holeN; uniform float fray, ember; float charred = 0., glowing = 0., frayed = 0.; ${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float rag = wn(vHurt * 23.) * .55 + wn(vHurt * 71.) * .45;
        for (int i = 0; i < 3; i++) { float d = dot(cuts[i].xyz, vHurt) - cuts[i].w - (rag - .5) * 2. * fray; if (d > 0.) discard; frayed = max(frayed, 1. - smoothstep(0., .05, -d)); }
        for (int i = 0; i < ${HOLES}; i++) { if (i >= holeN) break; vec3 d = vHurt - holes[i].xyz; d.z *= d.z > 0. ? .6 : 1.15; float big = smoothstep(.04, .12, holes[i].w), q = length(d) / holes[i].w - (rag - .5) * mix(.35, 1.1, big); if (q < 1.) discard; frayed = max(frayed, 1. - smoothstep(1., mix(1.7, 1.22, big), q)); }
        if (burn.w > 0.) { vec3 d = vHurt - burn.xyz; d.z *= d.z > 0. ? .55 : 1.3; float q = length(d) + (wn(vHurt * 5.) - .5) * .9 + (rag - .5) * .25 - burn.w; if (q < 0.) discard; charred = 1. - smoothstep(.0, .55, q); glowing = 1. - smoothstep(0., .07, q); } }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .3 + .035, frayed * .85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .01, .009), charred);
      if (oil.w > 0.) { vec3 d = vHurt - oil.xyz; float run = wn(vec3(vHurt.xy * 15., vHurt.z * .7)) * .65 + wn(vec3(vHurt.xy * 47., vHurt.z * 1.9)) * .35, wide = smoothstep(.95, .3, length(d.xy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .013, .009), wide * smoothstep(-.35, .1, d.z) * smoothstep(5. * oil.w, .2, d.z) * smoothstep(.72 - .42 * oil.w, .86 - .3 * oil.w, run) * .9); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(5., 1.1, .12) * glowing * ember * (.35 + .65 * wn(vHurt * 40.));`);
  };
  m.customProgramCacheKey = () => key + 'hurt'; return m;
}

// ---------- what is under the cloth ----------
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
function cloth(map) {
  if (clothes.has(map)) return clothes.get(map); const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .85 });
  m.onBeforeCompile = s => { s.uniforms.beat = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float beat; attribute vec2 lash;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float k = lash.x, t = beat * (31. + lash.y * 9.) + lash.y * 6.; transformed.y += k * (sin(t - k * 5.) * .16 + sin(t * 1.7 - k * 8.) * .07 + .1); transformed.x += k * k * sin(t * .8 + k * 3.) * .05; }'); };
  m.customProgramCacheKey = () => 'lash'; clothes.set(map, m); return m;
}
function strip(uv, wide, long, r) {
  const g = new THREE.PlaneGeometry(wide, long, 2, 9), p = g.attributes.position, t = g.attributes.uv, L = new Float32Array(p.count * 2), ph = r();
  for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / long, x = p.getX(i) * (1 - k * (.6 + .35 * ph)) + k * (ph - .5) * wide; t.setXY(i, uv.x + (t.getX(i) - .5) * .008, uv.y + (t.getY(i) - .5) * .03); p.setXYZ(i, x, 0, k * long); L[i * 2] = k * long; L[i * 2 + 1] = ph; }
  g.setAttribute('lash', new THREE.BufferAttribute(L, 2)); g.computeVertexNormals(); return g;
}

export class Wounds {
  // proto(type): the kit model everything is copied from, with its wings' shapes in userData.wings
  constructor(scene, fx, ground, specs, proto) { Object.assign(this, { scene, fx, ground, specs, proto }); this.pieces = []; this.bones = {}; this.ray = new THREE.Raycaster(); this.hurt = new Set(); this.bone = new THREE.MeshStandardMaterial({ color: 0x9c8258, roughness: .85, side: THREE.DoubleSide }); this.warm = new THREE.Group(); this.warm.visible = false; this.kinds = new Set(); scene.add(this.warm); this.quiet = false; }

  // Makes the graphics card ready before the fight, so that the first hit does not stop the picture
  prepare(m) {
    m.group.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || !SKINNED.test(o.parent?.name || '')) return; const b = o.material, k = [b.customProgramCacheKey(), !!b.map, !!b.envMap, b.transparent, b.side].join(); if (this.kinds.has(k)) return; this.kinds.add(k); const q = new THREE.Mesh(o.geometry, hurtful(b)); q.receiveShadow = true; this.warm.add(q); if (b.map) { const s = new THREE.Mesh(strip(new THREE.Vector2(.5, .5), .1, .3, () => .5), cloth(b.map)); s.receiveShadow = true; this.warm.add(s); } });
    if (!this.kinds.has('bone')) { this.kinds.add('bone'); const q = new THREE.Mesh(new THREE.BoxGeometry(), hurtful(this.bone)); q.receiveShadow = true; this.warm.add(q); }
  }

  // The record of one aircraft's injuries, made at its first one
  of(a) {
    const m = a.look3d; if (!m) return null; if (m.wound) return m.wound; const s = this.specs[a.type], body = m.group.children[0], seat = [].concat(s.cockpits || [])[0] || { x: m.cg + .9, z: .4 }, e = [].concat(s.engines || [])[0] || { x: .5, z: 0 }, wings = [].concat(s.wings || []).filter(w => !w.tailplane && !/centre/.test(w.name)), mid = [].concat(s.wings || []).filter(w => /centre/.test(w.name)).reduce((k, w) => Math.max(k, w.span / 2 + .06), 0);
    const w = m.wound = { m, body, spec: s, wings, root: Math.max(.52, mid), skins: [], own: new Map(), flaps: [], extra: [], hidden: [], hits: 0, tank: 0, leak: 0, age: 0, stage: 0, tears: [], seat, tankAt: V(0, (seat.z || 0) - .45, a.t.pusher ? seat.x + .8 : Math.max(.9, seat.x - .75)), engAt: V(0, e.z || 0, e.x), oil: 0, burn: 0, crash: null };
    for (const n of body.children) if (SKINNED.test(n.name)) for (const q of n.children) if (q.isMesh && CLOTH.test(q.material.name)) w.skins.push(q); this.hurt.add(m); return w;
  }
  // This mesh's own copy of its material
  skin(w, mesh, fray) { let m = w.own.get(mesh); if (!m) { m = hurtful(mesh.material, fray); w.own.set(mesh, m); m.userData.was = mesh.material; mesh.material = m; const o = this.pivot(mesh); m.userData.off = o; if (w.oil) this.oiled(w, mesh, m); if (w.burn) this.burnt(w, m); } return m.userData.hurt; }
  pivot(mesh) { return mesh.parent?.userData.axis ? mesh.parent.position.clone() : V(); }
  // The frame inside a wing or the body, added once there is a gap to see it through
  frame(w, node) {
    const wing = /^wing_(.+)_([RL])$/.exec(node.name), key = w.spec.slug + node.name; if (!wing && node.name !== 'airframe' || node.userData.bones) return; node.userData.bones = true;
    if (!(key in this.bones)) { const W = this.proto(w.m.type)?.userData.wings?.[wing?.[1]]; this.bones[key] = wing ? W && wingBones(W, wing[2] === 'R' ? 1 : -1) : bodyBones(w.spec); }
    if (!this.bones[key]) return; const q = new THREE.Mesh(this.bones[key], this.bone); q.name = 'bones'; q.castShadow = q.receiveShadow = true; q.userData.bone = true; node.add(q); w.extra.push(q); const U = this.skin(w, q, .3), skin = node.children.find(c => w.own.has(c) && c !== q); if (skin) this.skin(w, skin).cuts.value.forEach((c, i) => U.cuts.value[i].copy(c)); U.burn.value.w = 0;
  }

  // ---------- holes ----------
  hole(w, hit, r, big) {
    const mesh = hit.object; if (mesh.userData.bone) return; const U = this.skin(w, mesh), at = mesh.worldToLocal(hit.point.clone()), L = U.holes.value; let n = U.holeN.value;
    for (let i = 0; i < n; i++) if (Math.hypot(L[i].x - at.x, L[i].y - at.y, L[i].z - at.z) < (L[i].goal || L[i].w) + .12) { const now = L[i].goal || L[i].w, to = Math.min(.36, (big ? Math.max(now, .1) : now) + .05); this.grow(w, L[i], to); if (to > .1) this.frame(w, mesh.parent); return; }   // two holes close together are one tear
    if (n >= HOLES) { let k = 0; for (let i = 1; i < n; i++) if ((L[i].goal || L[i].w) < (L[k].goal || L[k].w)) k = i; n = k; w.tears = w.tears.filter(t => t.h !== L[k]); } else U.holeN.value++;
    const linen = /^(linen|doped)/.test(mesh.material.name); L[n].set(at.x, at.y, at.z, .015 + r() * .022); L[n].goal = 0; if (!big || !linen) return; this.grow(w, L[n], .09 + r() * .13); this.frame(w, mesh.parent);
    if (w.flaps.length < 9 && mesh.material.map && hit.uv) { const f = new THREE.Mesh(strip(hit.uv, .035 + r() * .06, .1 + r() * .24, r), cloth(mesh.material.map)); f.position.copy(at); f.position.z -= .03; f.castShadow = f.receiveShadow = true; f.userData.bone = true; mesh.parent.add(f); w.flaps.push(f); w.extra.push(f); }
  }
  grow(w, h, to) { h.goal = to; const t = w.tears.find(t => t.h === h); if (t) t.to = Math.max(t.to, to); else w.tears.push({ h, to }); }
  // Every surface a line through the aircraft crosses. path: from, to, in the aircraft's own axes
  cross(w, from, to, lo = -.6, hi = 1.6) {
    const g = w.m.group, a = V(from[1], -from[2], -from[0]), b = V(to[1], -to[2], -to[0]), d = b.clone().sub(a), s = a.clone().addScaledVector(d, lo); g.updateMatrixWorld(true); g.localToWorld(s); d.transformDirection(g.matrixWorld); this.ray.set(s, d); this.ray.far = a.distanceTo(b) * (hi - lo);
    const seen = [], all = this.ray.intersectObjects(w.skins.filter(q => q.parent.visible && q.visible), false); for (const h of all) if (!seen.some(q => q.object === h.object && q.point.distanceTo(h.point) < .01)) seen.push(h); return seen;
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
  cut(w, node, i, n, d, fray) { for (const q of [...node.children]) if (q.isMesh && !w.flaps.includes(q)) { const o = this.pivot(q), U = this.skin(w, q, q.userData.bone ? .3 : fray); U.cuts.value[i].set(n.x, n.y, n.z, d - n.dot(o)); if (!q.userData.bone) q.castShadow = false; } }
  hide(w, o) { if (o.visible) { o.visible = false; w.hidden.push(o); } }
  // Part of the aircraft as a thing of its own: the nodes that `take` accepts, kept beyond the plane n.p = d. at: the point it hinges about, in the model's frame
  piece(a, w, take, n, d, at, o = {}) {
    const g = new THREE.Group(), inner = new THREE.Group(); inner.position.copy(at).negate(); g.add(inner);
    for (const node of w.body.children) {
      const how = take(node); if (!how || !node.visible) continue; const c = new THREE.Group(); c.position.copy(node.position); c.quaternion.copy(node.quaternion); if (node.userData.axis) c.userData.axis = node.userData.axis; inner.add(c);
      for (const q of node.children) { if (!q.isMesh || !q.visible) continue; if (w.flaps.includes(q)) { if (how === 'whole' || n.dot(q.position) > d) c.add(q.clone()); continue; } const k = q.clone(), base = q.material.userData.was || q.material, m = hurtful(base, q.userData.bone ? .3 : .1), from = q.material.userData.hurt, U = m.userData.hurt; m.name = base.name; m.userData.was = base; k.material = m; if (from) { from.holes.value.forEach((h, i) => U.holes.value[i].copy(h)); U.holeN.value = from.holeN.value; U.burn.value.copy(from.burn.value); from.cuts.value.forEach((h, i) => U.cuts.value[i].copy(h)); } if (how !== 'whole') { const f = U.cuts.value.find(h => h.w > 900) || U.cuts.value[2]; f.set(-n.x, -n.y, -n.z, -(d - n.dot(this.pivot(q)))); } k.castShadow = !/^(airframe|struts|wires)$/.test(node.name); c.add(k); }
    }
    this.scene.add(g); const p = { g, a, w, at, t: 0, spin: V(), v: V(), hinge: null, down: false, ...o }; this.pieces.push(p); this.carry(p); return p;
  }
  // While it still hangs on, a piece goes where the aircraft goes
  carry(p) { const g = p.w.m.group; g.updateMatrixWorld(true); p.g.quaternion.copy(g.quaternion); if (p.hinge) p.g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(p.hinge.axis, p.hinge.to * p.hinge.k)); p.g.position.copy(p.at).add(p.w.body.position).applyMatrix4(g.matrixWorld); }
  // One side of the wings, or only the lower one, gone from `d` metres out
  shed(a, w, side, d, how, low) {
    const S = side > 0 ? 'R' : 'L', n = V(side, 0, 0), lower = w.wings.reduce((p, q) => (q.z < p.z ? q : p), w.wings[0]), upper = w.wings.reduce((p, q) => (q.z > p.z ? q : p), w.wings[0]), mine = low ? [lower] : low === false ? w.wings.filter(q => q !== lower) : w.wings, name = q => `wing_${q.name}_${S}`, flap = q => `aileron_${q.name}_${S}`; if (!lower) return null;
    const near = q => { const l = w.wings.find(k => flap(k) === q.name)?.aileron; return l && (l.from + l.to) / 2 > d; }, at = V(side * d, low ? lower.z : (upper.z + lower.z) / 2, (low ? lower : upper).x + upper.chord * .4);
    for (const q of mine) { const node = w.body.children.find(c => c.name === name(q)); if (node) this.frame(w, node); }
    const p = this.piece(a, w, node => mine.some(q => name(q) === node.name) ? 'cut' : mine.some(q => flap(q) === node.name) ? (near(node) ? 'whole' : null) : /^(struts|wires)$/.test(node.name) && !low ? 'cut' : null, n, d, at, how), k = side > 0 ? 0 : 1;
    for (const node of w.body.children) { if (mine.some(q => name(q) === node.name) || (/^(struts|wires)$/.test(node.name) && (!low || node.name === 'wires'))) this.cut(w, node, k, n, d, .1); if (mine.some(q => flap(q) === node.name) && near(node)) this.hide(w, node); }
    for (const f of w.flaps) if (mine.some(q => name(q) === f.parent?.name) && f.position.x * side > d) this.hide(w, f); return p;
  }
  snap(a, e, v) {
    const w = this.of(a); if (!w || w.crash) return; const side = Math.sign(a.broken) || 1, how = e.how || 'fold', r = rng(w.hits * 71 + a.type.length * 13 + side); w.r = r; w.side = side; const span = Math.max(...w.wings.map(q => q.span / 2));
    if (how === 'lower') { this.shed(a, w, side, w.root, { hinge: { axis: AX, to: -1.3, k: 0, time: .16 }, spin: V(-6 - r() * 4, r() * 2 - 1, side * 3), fly: 9 }, true); w.next = { t: 1.1, d: Math.max(w.root, span * .52) }; }
    else { const d = how === 'cut' ? Math.max(w.root, span * (.35 + r() * .25)) : w.root + r() * .25; this.shed(a, w, side, d, { hinge: { axis: AZ, to: side * (1.25 + r() * .5), k: 0, time: how === 'cut' ? .12 : .34 }, spin: V(r() * 3 - 1.5, r() * 3 - 1.5, side * (4 + r() * 4)), fly: 12 }); }
    if (!this.quiet) this.litter(this.world(w, V(side * w.root, .3, w.wings[0].x + .5)), v, 34, 1);
  }
  world(w, p) { w.m.group.updateMatrixWorld(true); return w.body.localToWorld(p); }
  litter(p, v, n, k, life = 9) { const f = this.fx, R = s => (Math.random() - .5) * 2 * s; for (let i = 0; i < n; i++) { const wood = Math.random() < .55; f.chip(p, V(v.x * .7 + R(9 * k), v.y * .7 + R(6 * k) + 2, v.z * .7 + R(9 * k)), wood ? [.025, .025, .15 + Math.random() * .7] : [.12 + Math.random() * .4, .012, .12 + Math.random() * .5], wood ? 0x8a6438 : 0xc2baa2, life * (.7 + Math.random() * .6)); } }

  // ---------- the ground ----------
  // v: the speed it arrived with. The wreck slides, tips and settles in the first two seconds; its rest depends on how steeply it came in
  crash(a, v, burns, at) {
    const w = this.of(a); if (!w || w.crash) return; const g = w.m.group; if (at) g.position.set(at[1], -at[2], -at[0]); const r = rng(seedOf(at || a.pos)), flat = Math.hypot(v.x, v.z), S = v.length(), dive = Math.atan2(-v.y, flat), over = UP.clone().applyQuaternion(g.quaternion).y < -.2, steep = dive > .6 || over && dive > .3, dir = flat > 1 ? V(v.x / flat, 0, v.z / flat) : V(0, 0, -1).applyQuaternion(g.quaternion).setY(0).normalize();
    const nose = V(0, 0, -1).applyQuaternion(g.quaternion), yaw = Math.abs(nose.y) < .95 ? Math.atan2(-nose.x, -nose.z) : Math.atan2(-dir.x, -dir.z), c = w.crash = { t: 0, from: g.position.clone(), q0: g.quaternion.clone(), dir, speed: flat, stop: steep ? 190 : 24, steep, pitch: steep ? -(.72 + r() * .35) : -.1 - r() * .08, roll: (r() - .5) * (steep ? .5 : .36), yaw: yaw + (r() - .5) * (steep ? .7 : 1.7), burns }; c.time = Math.max(.35, c.speed / c.stop); c.far = Math.min(34, c.speed * c.time / 2);
    const lost = r() < .5 ? 1 : -1, cast = k => V(dir.x * flat * k + (r() - .5) * 5, 2.5 + r() * 4 + S * .05, dir.z * flat * k + (r() - .5) * 5), torn = S > 24;
    for (const side of [1, -1]) if (a.broken !== side) { const loose = torn && (side === lost ? S > 30 : r() < .25), d = w.root + r() * (steep ? .3 : .9); w.next = null; const o = to => ({ hinge: { axis: V(0, (r() - .5) * .9, 1).normalize(), to: side * to, k: 0, time: loose ? .12 : .4, stay: !loose }, v: cast(.45), spin: V((r() - .5) * 5, (r() - .5) * 4, (r() - .5) * 6), fly: 0 });
      if (loose || steep) this.shed(a, w, side, d, o(.25 + r() * .5)); else { this.shed(a, w, side, d, o(.05 + r() * .1), true); this.shed(a, w, side, d, o(-.22 - r() * .1), false); } }        // the struts give way and the upper wing comes down on the lower
    const gear = w.body.children.find(q => q.name === 'gear'); if (gear && torn) { this.piece(a, w, q => q === gear && 'whole', AX, 0, V(0, -1, w.m.cg - .3), { v: cast(.7), spin: V(-9, r() * 2, r() * 3), size: .32 }); this.hide(w, gear); }
    if (S > 30 && !a.t.pusher) { const z = w.seat.x + .75 + r() * .5, n = AZ, tail = q => /^(tail|rudder|elevator)/.test(q.name) ? 'whole' : q.name === 'airframe' && 'cut', air = w.body.children.find(q => q.name === 'airframe'); this.frame(w, air); this.piece(a, w, tail, n, z, V(0, .05, z), { hinge: { axis: V(1, (r() - .5) * .9, 0).normalize(), to: (steep ? -1 : 1) * (.25 + r() * .4), k: 0, time: .5, stay: true } }); this.cut(w, air, 2, n, z, .14); for (const q of w.body.children) if (/^(tail|rudder|elevator)/.test(q.name)) this.hide(w, q); }
    for (const q of w.m.props) this.hide(w, q); if (!this.quiet) this.litter(g.position.clone().setY(g.position.y + .5), v, 60, 1, 70);
  }
  // Down in one piece, but on its nose
  over(a) { const w = this.of(a); if (!w || w.crash) return; const g = w.m.group; w.crash = { t: 0, from: g.position.clone(), q0: g.quaternion.clone(), dir: V(), speed: 0, stop: 1, time: .9, far: 0, steep: true, soft: true, pitch: -1.05, roll: .12, yaw: Math.atan2(-V(0, 0, -1).applyQuaternion(g.quaternion).x, -V(0, 0, -1).applyQuaternion(g.quaternion).z) }; for (const q of w.m.props) this.hide(w, q); }
  // Where a wreck lies, given its age
  rest(w) {
    const c = w.crash, g = w.m.group, k = clamp(c.t / c.time, 0, 1), s = c.far * (1 - (1 - k) ** 2), p = c.from.clone().addScaledVector(c.dir, s), G = (x, z) => this.ground(-z, x), y = G(p.x, p.z), n = V(G(p.x - 2, p.z) - G(p.x + 2, p.z), 4, G(p.x, p.z - 2) - G(p.x, p.z + 2)).normalize(), f = smooth(c.t, 0, c.steep ? .45 : Math.min(1.1, c.time)), reach = w.m.cg;
    const low = c.steep ? reach * Math.sin(-c.pitch) + .45 * Math.cos(c.pitch) - (c.soft ? .15 : .55) : .56, to = new THREE.Quaternion().setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(c.pitch, c.yaw, c.roll, 'YXZ'))); g.quaternion.copy(c.q0).slerp(to, f); p.y = c.from.y * (1 - f) + (y + low) * f + (c.steep ? 0 : Math.abs(Math.sin(k * 9)) * .35 * (1 - k) ** 2); g.position.copy(p); g.updateMatrixWorld(true);
  }

  // ---------- time ----------
  // One aircraft, once it has been placed. Called for every picture
  update(a, dt) {
    const m = a.look3d; let w = m?.wound; if (!w && (a.fire || a.dead)) w = this.of(a); if (!w) return; w.age += dt; for (const t of w.tears) t.h.w += (t.to - t.h.w) * Math.min(1, dt * 1.6);
    if (a.dead && !w.slump) w.slump = .001; if (w.slump) { w.slump = Math.min(1, w.slump + dt * 1.4); const q = m.crew[0]; if (q) { const p = V(0, w.seat.z - .15, w.seat.x); q.quaternion.setFromAxisAngle(AX, -.55 * smooth(w.slump, 0, 1)); q.position.copy(p).sub(p.clone().applyQuaternion(q.quaternion)); } }
    if (w.crash && w.burn > 1.2) for (const q of m.crew) this.hide(w, q);
    if (a.fire || w.crash?.burns) {                                               // the cloth burns back from the tank
      if (!w.lit) { w.lit = true; for (const q of [...w.skins]) if (/^(airframe|wing_)/.test(q.parent.name)) { this.skin(w, q); this.frame(w, q.parent); } }
      w.burn = Math.max(w.burn, Math.min(3.9, clamp((a.fire - 1.5) * .13, 0, 1.7) + (w.crash ? w.crash.t * .11 + .5 : 0))); const glow = w.crash ? Math.max(0, 1 - w.crash.t / 90) : 1; for (const [q, s] of w.own) if (!q.userData.bone) { this.burnt(w, s); s.userData.hurt.ember.value = glow; if (w.burn > 1.5) q.castShadow = false; } else s.color.copy(this.bone.color).multiplyScalar(Math.max(.12, 1 - w.burn * .5));
      for (const p of this.pieces) if (p.w === w && p.hinge?.stay) p.g.traverse(q => { if (q.isMesh && q.name === 'bones') q.material.color.copy(this.bone.color).multiplyScalar(Math.max(.12, 1 - w.burn * .5)); const U = q.isMesh && !q.userData.bone && q.material.userData.hurt; if (U) { const o = this.pivot(q); U.burn.value.set(w.tankAt.x - o.x, w.tankAt.y - o.y, w.tankAt.z - o.z, w.burn); U.ember.value = glow; if (w.burn > 1.5) q.castShadow = false; } });
    }
    if (w.next && w.age && (w.wait = (w.wait || 0) + dt) > w.next.t && !w.crash) { const n = w.next, r = w.r; w.next = null; this.shed(a, w, w.side, n.d, { hinge: { axis: AZ, to: w.side * 1.4, k: 0, time: .3 }, spin: V(r() * 3, r() * 3, w.side * 5), fly: 10 }, false); }
    if (w.crash) { const c = w.crash; c.t += dt; this.rest(w); for (const d of m.group.children) if (d.geometry?.type === 'CircleGeometry') d.visible = false; for (const q of w.hidden) q.visible = false; if (dt && !this.quiet && !c.soft && c.t < c.time && !c.steep) for (let i = 0; i < 3; i++) if (Math.random() < dt * 60) this.fx.add(m.group.position.clone().add(V((Math.random() - .5) * 3, -.3, (Math.random() - .5) * 3)), 0x6f5f47, { size: .5, grow: 2.2, life: 1.5 + Math.random() * 2, vel: [c.dir.x * 6, 1.5 + Math.random() * 3.5, c.dir.z * 6], drag: 1.5, lift: -1.5, alpha: .6 }); }
    else for (const q of w.hidden) q.visible = false;
  }
  // Every loose piece, after all aircraft are placed
  step(dt, wind = [0, 0]) {
    time.value += dt; for (const p of this.pieces) {
      p.t += dt; const h = p.hinge; if (h && !p.free) { h.k = Math.min(1, (p.t / h.time) ** 1.6); this.carry(p); if (h.stay || h.k < 1) continue; }
      if (!p.free) { p.free = true; const w = p.w; if (!w.crash) { const v = this.speed(p.a), up = UP.clone().applyQuaternion(w.m.group.quaternion); p.v.copy(v).multiplyScalar(.93).addScaledVector(up, p.fly * .7).add(V(p.w.side || 0, 0, 0).applyQuaternion(w.m.group.quaternion).multiplyScalar(p.fly * .5)); } const c = new THREE.Box3(); if (!p.size) { p.g.updateMatrixWorld(true); c.setFromObject(p.g); const o = c.getCenter(V()), l = p.g.worldToLocal(o.clone()); p.g.children[0].position.sub(l); p.g.position.copy(o); } }
      if (p.down) { if (p.settle < 1) { p.settle = Math.min(1, p.settle + dt * 2.5); p.g.quaternion.copy(p.qa).slerp(p.qb, smooth(p.settle, 0, 1)); } continue; }
      if (!dt) continue; const air = V(wind[1], 0, -wind[0]), d = p.v.clone().sub(air), S = d.length(); p.v.y -= 9.81 * dt; p.v.addScaledVector(d, -Math.min(.9, 9.81 * S / (p.size ? 900 : 130) * dt)); p.g.position.addScaledVector(p.v, dt); const s = p.spin.length(); if (s) p.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(p.spin.clone().divideScalar(s), s * dt * (1 + .4 * Math.sin(p.t * 3))));
      if (!this.quiet && p.t < 5 && Math.random() < dt * 9 && !p.size) this.fx.chip(p.g.position, p.v.clone().add(V((Math.random() - .5) * 5, 1, (Math.random() - .5) * 5)), [.1 + Math.random() * .3, .01, .1 + Math.random() * .3], 0xc2baa2);
      const x = p.g.position.x, z = p.g.position.z, y = this.ground(-z, x) + (p.size || .22); if (p.g.position.y < y) {
        p.g.position.y = y; if (p.size && Math.abs(p.v.y) > 2) { p.v.y *= -.35; p.v.x *= .75; p.v.z *= .75; p.spin.multiplyScalar(.7); continue; } if (p.size && Math.hypot(p.v.x, p.v.z) > 1.5) { p.v.y = 0; p.v.x *= 1 - 1.6 * dt; p.v.z *= 1 - 1.6 * dt; continue; }
        p.down = true; p.settle = 0; p.qa = p.g.quaternion.clone(); const n = V(this.ground(-z, x - 1) - this.ground(-z, x + 1), 2, this.ground(-z + 1, x) - this.ground(-z - 1, x)).normalize(), up = UP.clone().applyQuaternion(p.qa), flip = up.y < 0 ? -1 : 1; p.qb = new THREE.Quaternion().setFromUnitVectors(up, n.multiplyScalar(flip)).multiply(p.qa);
        if (!this.quiet && !p.size) for (let i = 0; i < 8; i++) this.fx.add(p.g.position, 0x8d8068, { size: .5, grow: 1.6, life: 1.5 + Math.random(), vel: [(Math.random() - .5) * 5, 1.5, (Math.random() - .5) * 5], drag: 1.5, alpha: .4 });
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
    const w = m.wound; if (!w) return; for (const q of w.extra) { q.parent?.remove(q); if (w.flaps.includes(q)) q.geometry.dispose(); } for (const [q, s] of w.own) { q.material = s.userData.was; if (!q.userData.bone) q.castShadow = true; s.dispose(); } for (const n of w.body.children) delete n.userData.bones; for (const q of w.hidden) q.visible = true; const c = m.crew[0]; if (c) { c.quaternion.identity(); c.position.set(0, 0, 0); } m.wound = null; this.hurt.delete(m);
  }
  clear() { for (const p of this.pieces.splice(0)) { this.scene.remove(p.g); p.g.traverse(q => q.isMesh && q.material.userData.hurt && q.material.dispose()); } for (const m of [...this.hurt]) this.heal(m); }
  // The recorder has jumped to another moment: do again, without smoke or noise, all that happened before it. place: puts an aircraft where the film has it
  rebuild(film, place, wind) {
    this.clear(); this.quiet = true; const now = film.b.t, list = film.tape.events.filter(e => e.t <= now && /^(hit|torn|snap|crash|landed)$/.test(e.kind)); let t = 0;
    const pass = to => { while (t < to - 1e-6) { const dt = Math.min(1 / 20, to - t); t += dt; for (const p of this.pieces) if (!p.free || !p.down) { this.step(dt, wind); break; } for (const m of this.hurt) if (m.pilotOf) this.update(m.pilotOf, dt); } };
    for (const e of list) { const a = film.who(e.a); if (!a || a.balloon) continue; const moves = /snap|crash|landed/.test(e.kind); if (moves) { film.seek(e.t); for (const m of this.hurt) if (m.pilotOf) place(m.pilotOf); } pass(e.t); if (!a.look3d) continue; a.look3d.pilotOf = a; if (moves) place(a); this.apply(a, e, a.v); }
    film.seek(now); for (const m of this.hurt) if (m.pilotOf) place(m.pilotOf); pass(now); this.quiet = false;
  }
  apply(a, e, v) {
    if (e.kind === 'hit') this.hit(a, e); else if (e.kind === 'torn') this.torn(a, e); else if (e.kind === 'snap') this.snap(a, e, this.speed({ v })); else if (e.kind === 'landed') { if (e.over) this.over(a); } else if (e.kind === 'crash') { const u = this.speed({ v: e.was || a.was || v }); this.crash(a, u, !!a.fire || u.length() > 38, e.at); }
  }
}
