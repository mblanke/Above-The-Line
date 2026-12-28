// The men who keep the aircraft flying, many at a time. The people of people.js are posed once for each thing a man does, and drawn as copies that glide between two poses.
import * as THREE from 'three';
import { SOUND } from './maker.js';
import { Figure, load, frozen, cloth, light } from './people.js';
import { ease } from './pieces.js';

const V = (...q) => new THREE.Vector3(...q), DEG = 180 / Math.PI, FACE = { british_mechanic: ['carl', 'aldous'], british_officer: ['aldous', 'carl'], german_mechanic: ['bern', 'emil'], german_officer: ['emil', 'bern'] }, LATER = { french_mechanic: ['gus', 'aldous'], french_officer: ['fenn', 'bern'], british_early: ['aldous', 'carl'], german_bluse: ['emil', 'bern'] };

Object.assign(FACE, LATER);                 // the French are only fetched when a walk needs them (redress)

// ---------- what a man can do ----------
// arms: a wrist to each point and which way the elbow goes, [right, left], in the man's own space (+z ahead, his left +x). hip, knee: [right, left] in radians. lean: from the hips, forwards. turn: to his left
const both = (x, y, z, out = [-.6, -1, -.2], o = {}) => [[-x, y, z, ...out, o], [x, y, z, -out[0], out[1], out[2], o]], HOLD = { grip: 'hold' }, PALM = { grip: 'flat', fingers: V(0, -.12, 1), palm: V(0, -1, -.12) }, GRASP = { grip: 'fist', fingers: V(.35, .15, 1), palm: V(1, -.35, -.3) }, OVER = { grip: 'fist', fingers: V(.5, -.1, 1), palm: V(.2, -1, 0) }, RAG = { grip: 'fist', fingers: V(-.3, -.1, 1), palm: V(-1, -.3, 0) }, walk = i => { const a = i / 8 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = v => .08 + .85 * Math.max(0, v) ** 1.3; return { hip: [s * .4 + .05, -s * .4 + .05], knee: [k(c), k(-c)], arms: [[-.27, .87 + Math.abs(s) * .02, .06 - s * .2, -.5, -.2, -1, {}], [.27, .87 + Math.abs(s) * .02, .06 + s * .2, .5, -.2, -1, {}]], lean: .05 }; };
const POSE = {
  rest: {}, shift: { turn: .12, hip: [0, .1], knee: [0, .18], look: 18 }, back: { arms: both(.07, .98, -.17, [-1, -.2, -.5]) }, back2: { arms: both(.07, .99, -.17, [-1, -.2, -.5]), turn: -.12, hip: [.09, 0], knee: [.15, 0], look: -20 },
  hips: { arms: both(.2, 1.02, .04, [-1, .1, -.5]) }, hips2: { arms: both(.2, 1.02, .04, [-1, .1, -.5]), turn: .14, lean: .05, look: 16 }, wave: { arms: [[-.36, 1.86, .1, -1, -.2, 0, { grip: 'flat' }], null] }, wave2: { arms: [[-.58, 1.72, .12, -1, -.5, 0, { grip: 'flat' }], null], turn: .05 },
  up: { arms: both(.13, 1.84, .38, [-1, -.3, 0], HOLD), hip: [.2, -.14], knee: [.12, .05], lean: .05, look: 0, nod: 18 }, down: { arms: both(.14, 1.02, .5, [-1, -.3, 0], HOLD), hip: [-.4, .4], knee: [.25, .6], lean: .5, turn: .25 },
  work: { spanner: true, arms: [[-.16, 1.24, .42, -1, -.7, 0, OVER], [.12, 1.18, .44, 1, -.8, 0, {}]], lean: .16, nod: -18 }, work2: { spanner: true, arms: [[-.06, 1.33, .42, -1, -.7, 0, OVER], [.15, 1.15, .45, 1, -.8, 0, {}]], lean: .2, turn: .08, nod: -20 }, high: { spanner: true, arms: [[-.15, 1.72, .42, -.6, -1, 0, GRASP], [.12, 1.62, .42, .6, -1, 0, {}]], hip: [.1, -.1], nod: 14 }, high2: { spanner: true, arms: [[-.06, 1.78, .4, -.6, -1, 0, GRASP], [.14, 1.6, .42, .6, -1, 0, {}]], hip: [.1, -.1], turn: .08, nod: 18 },
  // knee, toe and the other sole at one height, to the millimetre in all three uniforms; heel: how far the foot behind him is lifted
  kneel: { spanner: true, rag: true, arms: [[-.14, 1.09, .5, -1, -.6, 0, GRASP], [.12, 1.06, .5, 1, -.6, 0, RAG]], hip: [-.1, 1.652], knee: [1.832, 1.672], heel: 62, lean: .32, nod: -14 }, kneel2: { spanner: true, rag: true, arms: [[-.05, 1.18, .5, -1, -.6, 0, GRASP], [.15, 1.04, .5, 1, -.6, 0, RAG]], hip: [-.1, 1.652], knee: [1.832, 1.672], heel: 62, lean: .38, turn: .1, nod: -14 },
  // both palms on the cloth of the wing on the trestles, 1.106 m up and .6 m before him; the right one strokes it smooth
  smooth: { arms: [[-.24, 1.135, .56, -1, -.5, -.2, PALM], [.16, 1.135, .52, 1, -.5, -.2, PALM]], lean: .3, hip: [.12, -.1], knee: [.1, .02], nod: -18 }, smooth2: { arms: [[-.05, 1.135, .6, -1, -.5, -.2, PALM], [.18, 1.135, .52, 1, -.5, -.2, PALM]], lean: .34, turn: .06, hip: [.12, -.1], knee: [.1, .02], nod: -20 },
  hold: { arms: [[-.1, 1.28, .5, -1, -.7, 0, HOLD], [.12, 1.28, .5, 1, -.7, 0, HOLD]], hip: [.14, -.12], knee: [.1, 0] }, sit: { arms: both(.13, 1.0, .36, [-1, -.4, -.3]), hip: [1.45, 1.5], knee: [1.4, 1.62], lean: .1 }, sit2: { arms: [[-.13, 1.0, .36, -1, -.4, -.3, {}], [.05, 1.32, .3, 1, -.6, 0, HOLD]], hip: [1.45, 1.5], knee: [1.4, 1.62], turn: .15, look: 15 },
  // in the mess: at the piano, behind a newspaper, and at the mantelpiece with something to drink
  piano: { arms: [[-.2, .82, .42, -1, -.5, -.1, PALM], [.17, .82, .42, 1, -.5, -.1, PALM]], hip: [1.38, 1.42], knee: [1.36, 1.5], lean: .16, nod: -14 }, piano2: { arms: [[-.07, .815, .42, -1, -.5, -.1, PALM], [.3, .82, .42, 1, -.5, -.1, PALM]], hip: [1.38, 1.42], knee: [1.36, 1.5], lean: .19, turn: .04, nod: -10, look: 8 },
  read: { arms: both(.21, 1.03, .4, [-1, -.7, -.1], HOLD), hip: [1.5, 1.42], knee: [1.42, 1.18], lean: -.06, nod: -14 }, read2: { arms: both(.21, 1.05, .4, [-1, -.7, -.1], HOLD), hip: [1.5, 1.42], knee: [1.42, 1.18], lean: -.05, nod: -16, look: 5 },
  drink: { arms: [[-.2, 1.13, .3, -1, -.8, 0, HOLD], [.05, 1.0, .17, 1, -.3, -.2, {}]], hip: [.1, -.06], knee: [.14, 0] }, drink2: { arms: [[-.16, 1.2, .3, -1, -.8, 0, HOLD], [.05, 1.0, .17, 1, -.3, -.2, {}]], turn: .1, hip: [.12, -.04], knee: [.16, 0], look: 14 },
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['walk' + i, walk(i)])),
};
// at the wheel, with both hands down on the chock
for (const k of ['kneel', 'kneel2']) POSE[k.replace('kneel', 'chock')] = { ...POSE[k], spanner: false, rag: false, arms: both(k === 'kneel' ? .13 : .15, .86, .5, [-1, -.5, 0], { fingers: V(0, -.75, 1), palm: V(0, -1, -.75), grip: 'easy' }) };
const WALK = Array.from({ length: 8 }, (_, i) => 'walk' + i), CLIP = { stand: ['rest', 'shift'], easy: ['back', 'back2'], watch: ['hips', 'hips2'], wave: ['wave', 'wave2'], swing: ['up', 'down'], work: ['work', 'work2'], smooth: ['smooth', 'smooth2'], high: ['high', 'high2'], kneel: ['kneel', 'kneel2'], chock: ['chock', 'chock2'], hold: ['hold', 'hold'], sit: ['sit', 'sit2'], piano: ['piano', 'piano2'], read: ['read', 'read2'], drink: ['drink', 'drink2'], ...Object.fromEntries(WALK.map((k, i) => [k, [k, WALK[(i + 1) % 8]]])) };
export const STRIDE = 1.35, REACH = [26, 900];
const ROOM = 40;

// Also used by the films (cinema.js), where one man is posed anew for every picture
export { walk };
export { POSE, CLIP, FACE, TOOL };
export function strike(f, o) {
  f.rest(); f.move.set(0, 0, 0); if (o.lean || o.turn) f.lean((o.lean || 0) * DEG, 0, (o.turn || 0) * DEG); if (o.breath !== undefined) f.breathe(o.breath); f.solve();
  if (o.hip) for (const i of [0, 1]) { const L = f.plan.leg[i], S = f.pos[f.id('upperleg01' + '.R.L'.slice(i * 2, i * 2 + 2))], a = L.a.length(), b = L.b.length(), h = o.hip[i], k = o.knee?.[i] || 0, g = h - k, splay = (i ? 1 : -1) * .035; f.leg(i, V(S.x + splay, S.y - a * Math.cos(h) - b * Math.cos(g), S.z + a * Math.sin(h) + b * Math.sin(g)), { knee: V(splay * 3, .001, 1), toe: 8, heel: !i && o.heel ? o.heel : Math.max(-14, Math.min(85, g < 0 ? -g * DEG * .8 : -g * DEG * .4)) }); }
  (o.arms || []).forEach((t, i) => t && f.arm(i, V(...t.slice(0, 3)), { pole: V(...t.slice(3, 6)), ...t[6] })); if (o.look || o.nod) f.look(o.look || 0, o.nod || 0); f.apply();
}
// Two poses in one shape; how far it is from one to the other is given for each copy
function glide(m, key) { const was = m.onBeforeCompile, g = m.clone(); g.onBeforeCompile = s => { was(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pos2, nor2; attribute float iMix;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(normal, nor2, iMix) + vec3(0., 1e-5, 0.));').replace('#include <begin_vertex>', 'vec3 transformed = mix(position, pos2, iMix);'); if (key < 2) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', SOUND + '\n#include <emissivemap_fragment>').replace('#include <opaque_fragment>', 'outgoingLight = min(max(outgoingLight, vec3(0.)), vec3(1.6));     // a buckle a pixel wide must not flash like a lamp\n#include <opaque_fragment>'); }; g.customProgramCacheKey = () => 'glide' + key; return g; }
// ---------- what he holds ----------
// Both lie along y: the spanner points up out of the fist, the rag hangs down from it. An invented size and shape, not a listed tool
const TOOL = {
  spanner: () => { const o = new THREE.Shape(); o.moveTo(-.007, -.055); o.lineTo(.007, -.055); o.lineTo(.0085, .105); o.quadraticCurveTo(.024, .112, .023, .132); o.lineTo(.015, .15); o.lineTo(.0095, .149); o.lineTo(.0095, .13); o.lineTo(-.0075, .127); o.lineTo(-.0075, .146); o.lineTo(-.014, .147); o.quadraticCurveTo(-.025, .13, -.0235, .125); o.quadraticCurveTo(-.021, .11, -.0085, .105); o.closePath(); return { g: new THREE.ExtrudeGeometry(o, { depth: .004, bevelThickness: .0014, bevelSize: .0012, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -.002), color: [.2, .2, .21], look: [.42, .85, 0, .9] }; },
  rag: () => { const g = new THREE.PlaneGeometry(1, 1, 12, 9), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) * 2, t = .5 - a.getY(i), w = .012 + .05 * Math.min(1, t * 1.6) ** .8; a.setXYZ(i, u * w + .012 * t * Math.sin(t * 5), .05 - t * (.24 + .035 * Math.sin(u * 2.4 + 1)), .016 * Math.sin(u * 7.5 + t * 1.5) * Math.min(1, .25 + t * 1.2)); } g.computeVertexNormals(); return { g, color: [.17, .14, .1], look: [.95, 0, .7, .85], both: true }; },
};
// Where a thing held in a hand is, in the man's own space, once he has been posed
export function held(f, o, name) { const H = f.plan.hand[o], M = new THREE.Matrix4().fromArray(f.skeleton.boneMatrices, f.id('wrist' + (o ? '.L' : '.R')) * 16), at = H.w.clone().addScaledVector(H.f, .083).addScaledVector(H.palm, .027).applyMatrix4(M), y = name === 'rag' ? V(0, 1, 0) : H.hinge.clone().multiplyScalar(o ? -1 : 1).transformDirection(M), z = H.palm.clone().transformDirection(M), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(at); }
// Adds it to the shape of the man, so that it costs no drawing of its own
function give(g, f, o, name) {
  const T = TOOL[name](); T.g.applyMatrix4(held(f, o, name));
  const n = g.attributes.position.count, k = T.g.attributes.position.count, sides = T.both ? 2 : 1, out = new THREE.BufferGeometry(); for (const [key, v] of [['position', 0], ['normal', 0], ['color', T.color], ['look', T.look]]) { const a = g.attributes[key], b = new THREE.BufferAttribute(new a.array.constructor((n + k * sides) * a.itemSize), a.itemSize, a.normalized); b.array.set(a.array.subarray(0, n * a.itemSize)); for (let s = 0; s < sides; s++) for (let i = 0; i < k; i++) for (let c = 0; c < a.itemSize; c++) b.setComponent(n + s * k + i, c, v ? v[c] ?? 1 : T.g.attributes[key].getComponent(i, c) * (s && key === 'normal' ? -1 : 1)); out.setAttribute(key, b); }
  const own = T.g.index ? [...T.g.index.array] : Array.from({ length: k }, (_, i) => i), I = [...g.index.array, ...own.map(i => i + n)]; if (T.both) for (let i = 0; i < own.length; i += 3) I.push(own[i] + n + k, own[i + 2] + n + k, own[i + 1] + n + k); out.setIndex(I); return out;
}
const mats = {}, figs = {}, poses = {}; let dark, came = null, here = false;
const material = (part, fig) => mats[part] ||= part === 'coat' ? glide(cloth(), 0) : glide(fig.face.material, 1);
// lod 1 has its face apart, with a picture on it; lod 2 is one piece
const figure = (kit, face, lod) => figs[kit + face + lod] ||= new Figure(kit, { face, lod });
function pose(kit, face, lod, part, name) {
  return poses[[kit, face, lod, part, name]] ||= (() => { const f = figure(kit, face, lod); strike(f, POSE[name]); const src = f[part]; let g = frozen({ group: f.group, coat: src, bones: f.bones, skeleton: f.skeleton }); if (part === 'coat' && lod === 1) { if (POSE[name].spanner) g = give(g, f, 0, 'spanner'); if (POSE[name].rag) g = give(g, f, 1, 'rag'); } if (src.geometry.attributes.uv) g.setAttribute('uv', src.geometry.attributes.uv); const k = [kit, name]; if (part === 'coat') { const a = g.attributes.position.array; let low = 9; for (let i = 1; i < a.length; i += 3) if (a[i] < low) low = a[i]; g.low = low; } else g.low = pose(kit, FACE[kit][0], lod, 'coat', name).low; const a = g.attributes.position.array; for (let i = 1; i < a.length; i += 3) a[i] -= g.low; return g; })();
}

// How far a pose has to be set down for the soles to stand on the ground
export const lowest = (kit, name) => pose(kit, FACE[kit][0], 1, 'coat', name).low;

export class Crew {
  // shade: { mesh, sun() } for the shadows of those too far off for the real ones: mesh is drawn once for each man, long side away from the sun
  constructor(scene, env, shade = null) { this.shade = shade; if (shade) scene.add(shade.mesh); this.group = new THREE.Group(); scene.add(this.group); this.men = []; this.sets = {}; this.todo = []; light.env ||= env; dark ||= glide(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 2); came ||= load(Object.keys(FACE).filter(k => !LATER[k]), ['aldous', 'bern', 'carl', 'emil'], [1, 2]).then(() => here = true).catch(e => console.warn('The crews could not be loaded: ' + e.message)); }
  // at: [north, east]; face: bearing in radians; by: the place whose ground he stands level with, for a man whose hands lie on something
  add(kit, at, face, clip = 'stand', o = {}) { const i = this.made = (this.made ?? -1) + 1, m = { kit, n: at[0], e: at[1], face, clip, t: i * 1.7 % 6, rate: .5 + i * .37 % .5, tall: .95 + i * .37 % .08, who: i % 2, lift: 0, mix: null, tint: .84 + i * .29 % .28, on: true, ...o }; this.men.push(m); this.ready([kit], [clip]); return m; }
  // Other clothes for the same men: { british_mechanic: 'french_mechanic', ... }
  asWas() { for (const m of this.men) if (m.was) { m.kit = m.was; m.was = null; } }
  async redress(to) { await came; const kits = [...new Set(Object.values(to))]; await load(kits, [...new Set(kits.flatMap(k => FACE[k]))], [1, 2]); for (const m of this.men) if (to[m.kit]) { m.was ??= m.kit; m.kit = to[m.kit]; this.ready([m.kit], [m.clip]); } }
  // The shapes that a list of clips will need are made one a frame, the far ones first, so that nothing stops for them
  ready(kits, clips) { for (const l of [2, 1]) for (const k of kits) for (const c of clips.flatMap(c => c === 'walk' ? WALK : c)) for (const w of l === 1 ? [0, 1] : [0]) { const id = [k, l, c, w]; if (this.sets[id] === undefined) { this.sets[id] = null; this.todo.push(id); } } this.todo.sort((a, b) => b[1] - a[1]); }
  make([kit, l, clip, w]) {
    const face = FACE[kit][w], one = part => { const [a, b] = CLIP[clip].map(n => pose(kit, part === 'coat' ? FACE[kit][0] : face, l, part, n)), g = a.clone(); g.setAttribute('pos2', b.attributes.position); g.setAttribute('nor2', b.attributes.normal); g.setAttribute('iMix', this.mixer = new THREE.InstancedBufferAttribute(new Float32Array(ROOM), 1).setUsage(THREE.DynamicDrawUsage)); const I = new THREE.InstancedMesh(g, material(part === 'coat' ? 'coat' : face, figure(kit, face, l)), ROOM); I.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (part === 'coat') I.setColorAt(0, new THREE.Color()); I.customDepthMaterial = dark; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.mix = this.mixer; I.count = 0; this.group.add(I); return I; };
    this.sets[[kit, l, clip, w]] = l === 1 ? [one('coat'), one('face')] : [one('coat')];
  }
  *finish() { while (here && this.todo.length) { this.make(this.todo.shift()); yield; } }
  // Everything now, for when the picture is hidden anyway. On a slow line it does not wait for the men for ever
  async manned() { await Promise.race([came, new Promise(r => setTimeout(r, 5000))]); await ease(this.finish()); }
  draw(dt, cam, ground) {
    if (!here) return; if (this.todo.length) this.make(this.todo.shift()); const all = Object.values(this.sets); for (const s of all) if (s) for (const I of s) I.count = 0; const M = this.M ||= new THREE.Matrix4(), q = new THREE.Quaternion(), p = V(), s = V(), Y = V(0, 1, 0), c = new THREE.Color(), S = this.shade, sun = S?.sun(); let shades = 0; const long = sun && Math.min(6, 1.7 * Math.hypot(sun.x, sun.z) / Math.max(.05, sun.y)), way = sun && Math.atan2(sun.x, sun.z);
    for (const m of this.men) {
      if (!m.on) continue; m.t += dt * m.rate; if (m.live) continue; p.set(m.e, 0, -m.n); const d = Math.hypot(cam.position.x - p.x, cam.position.z - p.z) * Math.min(1, (cam.fov || 60) / 60); if (d > REACH[1]) continue; p.y = ground(...(m.by || [m.n, m.e])) + m.lift - .01; let clip = m.clip, mix = m.mix ?? .5 - .5 * Math.cos(m.t * 2.2);
      if (S && Math.hypot(p.x - S.at.x, p.z - S.at.z) > 10.5 && shades < S.mesh.instanceMatrix.count) { q.setFromAxisAngle(Y, way); s.set(.62, 1, (/kneel|chock|sit/.test(clip) ? .6 : 1) * long + .35); p.y += .02; S.mesh.setMatrixAt(shades++, M.compose(p, q, s)); p.y -= .02; }
      if (clip === 'walk') { const f = ((m.gone || 0) / STRIDE % 1) * 8; clip = 'walk' + Math.floor(f); mix = f % 1; } let set = d < REACH[0] && this.sets[[m.kit, 1, clip, m.who]] || this.sets[[m.kit, 2, clip, 0]]; if (!set) { if (set === undefined) this.ready([m.kit], [m.clip]); continue; } if (set[0].count >= ROOM) continue; q.setFromAxisAngle(Y, Math.PI - m.face); s.setScalar(m.tall); M.compose(p, q, s); for (const I of set) { I.setMatrixAt(I.count, M); I.mix.array[I.count] = mix; I.instanceColor && I.setColorAt(I.count, c.setScalar(m.tint)); I.count++; }
    }
    if (S) { S.mesh.count = shades; S.mesh.visible = shades > 0; S.mesh.instanceMatrix.needsUpdate = true; }
    for (const s of all) if (s) for (const I of s) { I.visible = I.count > 0; if (I.count) { I.instanceMatrix.needsUpdate = I.mix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; } }
  }
}
// Moves a man along a path of points; returns true at the end
export function stroll(m, path, speed, dt, loop = false) {
  m.leg ??= 0; let go = speed * dt; if (m.wait > 0) { m.wait -= dt; m.clip = m.idle || 'stand'; return false; } while (go > 0) { const t = path[m.leg]; if (!t) { if (loop) { m.leg = 0; continue; } m.clip = m.idle || 'stand'; return true; } const dn = t[0] - m.n, de = t[1] - m.e, d = Math.hypot(dn, de), a = Math.atan2(de, dn); if (d > .05) { let q = a - m.face; q = Math.atan2(Math.sin(q), Math.cos(q)); m.face += q * Math.min(1, dt * 7); } if (d <= go) { m.n = t[0]; m.e = t[1]; go -= d; m.gone = (m.gone || 0) + d; m.leg++; if (t[2]) { m.wait = t[2]; if (t[3] !== undefined) m.idle = t[3]; return false; } } else { m.n += dn / d * go; m.e += de / d * go; m.gone = (m.gone || 0) + go; go = 0; } m.clip = 'walk'; } return false;
}
// For looking at them: every clip side by side (test/model.cjs)
export async function lineup(kit, l = 1, env) { const s = new THREE.Group(), C = new Crew(s, env), names = ['stand', 'easy', 'watch', 'wave', 'swing', 'work', 'high', 'kneel', 'hold', 'sit', 'walk', 'chock', 'smooth', 'kneel']; names.forEach((n, i) => { const m = C.add(kit, [i < 7 ? 0 : -2.2, (i % 7 - 3) * 1.15], 2.7, n, { mix: n === 'swing' ? 0 : i % 2 }); if (n === 'walk') m.gone = i * .35; }); REACH[0] = l === 1 ? 99 : -1; await came; await ease(C.finish()); C.draw(0, { position: V() }, () => 0); return s; }
