// Paints one aircraft the way its pilot asked. A scheme is plain data (see EMPTY); coat() bakes it into the model's own pictures.
// The baking is done by the graphics card: each part is laid out flat and every point is painted from where it sits on the aircraft,
// so checks and stripes keep their size round curves and across parts, and stay sharp from a metre away.
// What a surface is (cloth, ribs, dirt, shine) stays with kit.js and models.js: this only says what colour it is.
import * as THREE from 'three';
import { drawBadge, drawNational, drawText } from './badges.js';

export const POTS = { white: ['White', '#e8e3d4'], cream: ['Cream', '#d9c79a'], yellow: ['Yellow', '#d3a324'], ochre: ['Ochre', '#a8762a'], orange: ['Orange', '#c2591d'], red: ['Red', '#a81a14'], wine: ['Wine red', '#611a1d'], pink: ['Pink', '#c98a86'], violet: ['Violet', '#5d4a78'], blue: ['Royal blue', '#27468a'], sky: ['Sky blue', '#7fa6b8'], navy: ['Dark blue', '#1e2a44'], green: ['Green', '#35573a'], olive: ['Olive', '#5a6138'], khaki: ['Khaki brown', '#5f5536'], brown: ['Brown', '#56342a'], grey: ['Grey', '#7f8782'], silver: ['Silver', '#b4b6b2'], black: ['Black', '#1c1b1a'] };
const C = k => POTS[k]?.[1] || k;
// Pattern: [name, how many (low, high, usual), what the count means]
export const PATTERNS = { plain: ['Plain'], band: ['One band'], rings: ['Rings'], stripes: ['Stripes'], checks: ['Checks'], diamonds: ['Diamonds'], spiral: ['Spiral'], zigzag: ['Zigzag'], half: ['Two halves'], rays: ['Sun rays'], tips: ['Tips'], bars: ['Barred band'] };
const ID = Object.keys(PATTERNS);
export const PARTS = { nose: ['Nose', ['plain', 'stripes', 'rings', 'checks', 'spiral', 'diamonds']], body: ['Fuselage', ['plain', 'band', 'bars', 'rings', 'stripes', 'checks', 'diamonds', 'spiral', 'zigzag', 'half']], tail: ['Tail', ['plain', 'stripes', 'rings', 'checks', 'diamonds', 'half']], rudder: ['Rudder', ['plain', 'stripes', 'rings', 'checks', 'diamonds', 'half']], top: ['Wings above', ['plain', 'stripes', 'rings', 'checks', 'diamonds', 'zigzag', 'half', 'rays', 'tips']], under: ['Wings below', ['plain', 'stripes', 'checks', 'rays', 'half', 'tips']], wheels: ['Wheels', ['plain']], struts: ['Struts', ['plain']] };
export const USUAL = { nose: 9, body: 6, tail: 5, rudder: 5, top: 12, under: 12 };
export const EMPTY = () => ({ nose: null, body: null, tail: null, rudder: null, top: null, under: null, wheels: null, struts: null, long: 0, badge: null, text: null });
export const isPlain = s => !s || !Object.keys(PARTS).some(k => s[k]) && !s.badge && !s.text?.t;

// ---------- the spec, stripped of the paint that is about to be replaced ----------
const list = v => v == null ? [] : Array.isArray(v) ? v : [v];
// Where the nose paint ends, when the player has not moved it: the back of the cowl, or of the metal at the front
export function noseEnd(spec) { const q = spec.bodies, cowl = q.filter(b => !b.main && b.sections.at(-1)[0] < 1.8 && b.sections[0][0] < .5).map(b => Math.max(...b.sections.map(s => s[0]))), main = q.find(b => b.main), band = list(main.paint).map(p => p.to).filter(x => x > .9 && x < 2); return Math.max(0, ...cowl, ...band) || .95; }
const seat = spec => spec.cockpits[0].x, tailEnd = spec => spec.bodies.find(b => b.main).sections.at(-1)[0];
export const reach = spec => { const a = noseEnd(spec), b = Math.max(a + .05, seat(spec) - .2); return s => a + (b - a) * (s.long || 0); };
const SLIDE = spec => [.9, tailEnd(spec) - .15];        // as far forward and aft as a badge can be moved
export function strip(spec, s) {
  const o = structuredClone(spec), L = o.livery, parts = {}; let n = 0; const tag = (part, c, painted) => { n++; const base = painted ? [255, 255, 255] : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), k = '#' + base.map((v, i) => i === 2 ? (v > 127 ? v - n : v + n) : v).map(v => v.toString(16).padStart(2, '0')).join(''); parts[k.slice(1)] = { part, painted }; return k; };   // one shade apart, so that each part gets its own material and can be told from its name
  const X = noseEnd(spec), marks = { wings: [], tail: [] }, kind = L.marking; L.marking = 'none'; const fm = L.fuselage_mark; delete L.fuselage_mark;
  o.bodies = o.bodies.map(b => { if (b.finish === 'dark') return b; const mid = (b.sections[0][0] + b.sections.at(-1)[0]) / 2, front = !b.main && mid < X, own = front ? s.nose : s.body; if (b.main) { if (s.body) { b = { ...b, finish: 'doped' }; delete b.camo; delete b.belly; delete L.belly; delete L.fuselage_camo; } if (s.nose || s.body) b.paint = list(b.paint).filter(p => !(s.nose && p.from < X)); return { ...b, color: tag('body', b.color || L.fuselage || '#b98444', !!s.body) }; } return own ? { ...b, finish: 'paint', color: tag(front ? 'nose' : 'body', '#fff', true) } : b; });
  o.wings = o.wings.map(w => { w = { ...w }; const kids = { up: list(L.mark_upper).includes(w.name), down: list(L.mark_lower).includes(w.name) }; if (kids.up || kids.down) marks.wings.push({ name: w.name, y: w.mark_y ?? w.span / 2 * .78, r: w.mark_r ?? w.chord * .36, ...kids }); w.color_under = s.under ? '#ffffff' : w.color_under || L.lower || w.color || '#d8c9a0'; w.color = s.top ? '#ffffff' : w.color || L.upper; if (s.top) w.camo = { style: 'none', colors: [] }; if (s.under) w.camo_under = { style: 'none', colors: [] }; return w; });
  o.surfaces = o.surfaces.map(t => { t = { ...t }; const part = t.role === 'rudder' ? 'rudder' : 'tail', was = t.color || (part === 'rudder' && L.rudder) || L.tail || L.fuselage || '#d8c9a0'; if (t.mark) { marks.tail.push({ ...t.mark, kind: t.mark.kind || kind }); delete t.mark; } if (s[part]) { delete t.stripes; delete t.camo; } t.color = tag(part, was, !!s[part]); return t; });
  if (s.nose) o.props = o.props.map(q => q.spinner ? { ...q, spinner: { ...q.spinner, color: tag('nose', '#fff', true) } } : q); else if (s.body) o.props = o.props.map(q => q.spinner ? { ...q, spinner: { ...q.spinner, color: C(s.body.c) } } : q);
  if (s.wheels) o.wheels = o.wheels.map(q => ({ ...q, color: C(s.wheels.c) })); if (s.struts) o.strut_color = C(s.struts.c);
  return { spec: o, parts, marks: { ...marks, body: fm && { ...fm, kind: fm.kind || kind }, kind } };
}

// ---------- the brush ----------
const VERT = 'attribute vec2 uvw; varying vec3 at, nn; varying vec2 vw, vu; void main() { at = (modelMatrix * vec4(position, 1.)).xyz; nn = mat3(modelMatrix) * normal; vw = uvw; vu = uv; gl_Position = vec4(uv * 2. - 1., 0., 1.); }';
const NOISE = `float h1(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n1(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
const COAT = `precision highp float; varying vec3 at, nn; varying vec2 vw, vu; uniform sampler2D was; uniform bool hasWas, over, noseOver, isNose; uniform vec3 c1, c2, c3, d1, d2; uniform int kind, kindN; uniform vec4 q, qN; uniform vec2 span, spanN; uniform float noseX; uniform int form; ${NOISE}
  // q: how many, where the band sits (0 to 1), how wide, whether it has an edge. span: from and to along the part, metres
  float tri(float t) { return abs(fract(t) - .5) * 4. - 1.; } float sq(float t) { return clamp(tri(t) / max(fwidth(tri(t)), 1e-5), -1., 1.); } float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + .5, 0., 1.); }
  vec3 pattern(int k, vec4 q, vec2 span, vec2 p, float around, vec3 a, vec3 b, vec3 c) {
    float L = span.y - span.x, u = (p.x - span.x) / L, w = p.y, cell = L / q.x, f = 0.;
    if (k == 1) { float h = L * q.z * .5, d = h - abs(p.x - span.x - L * q.y); f = cut(d); if (q.w > .5) { a = mix(a, c, cut(d + .05)); b = mix(c, b, cut(d - .0)); } }
    else if (k == 2) { float x = (p.x - span.x) / cell; f = .5 - .5 * sq(x * .5 + .25 - .0); }
    else if (k == 3) f = form == 0 ? .5 - .5 * sq(around * q.x + .25) : .5 - .5 * sq(w / cell * .5 + .25);
    else if (k == 4) { float x = sq((p.x - span.x) / cell * .5 + .25), y = form == 0 ? sq(around * max(4., floor(q.x * .9 + .5)) + .25) : sq(w / cell * .5 + .5); f = .5 - .5 * x * y; }
    else if (k == 5) { float x = (p.x - span.x) / cell * .5, y = form == 0 ? around * max(4., floor(q.x * .8 + .5)) : w / cell * .8; f = .5 - .5 * sq(x + y) * sq(x - y); }
    else if (k == 6) f = form == 0 ? .5 - .5 * sq((p.x - span.x) / cell * .5 + around * 2.) : .5 - .5 * sq((p.x + w) / cell * .5);
    else if (k == 7) { float z = form == 0 ? abs(fract(around * 4.) - .5) * cell * 1.1 : abs(fract(w / cell * .5) - .5) * cell * 1.4; f = .5 - .5 * sq((p.x - span.x + z) / cell * .5); }
    else if (k == 8) f = form == 1 ? cut(w) : cut(p.x - span.x - L * .5);
    else if (k == 9) { float g = atan(w, p.x - span.x + L * .4) / 3.14159; f = .5 - .5 * sq(g * q.x + .25); }
    else if (k == 10) f = cut(abs(w) - q.y);
    else if (k == 11) { float h = L * q.z * .5, x = p.x - span.x - L * q.y; f = cut(h - abs(x)); b = mix(b, c, .5 - .5 * sq((x + h) / (h * 2.) * q.x * .5 + .25)); }
    return mix(a, b, f); }
  void main() {
    vec3 hand = vec3(n1(at * 7.), n1(at * 7. + 9.), n1(at * 7. + 21.)) - .5, p = at + hand * .012; vec4 old = hasWas ? texture2D(was, vw) : vec4(1.); vec3 col = old.rgb; bool fresh = over;
    vec2 q2 = form == 1 ? vec2(p.z, p.x) : form == 2 ? vec2(p.z, p.y) : vec2(p.z, p.x); float around = vw.y + hand.y * .004, ring = atan(p.x, p.y) * .159155;          // ring: round the thrust line, so that stripes run on from the cowl to the metal behind it
    if (over) col = pattern(kind, q, span, q2, isNose ? ring : around, c1, c2, c3) * mix(vec3(1.), old.rgb, hasWas ? 1. : 0.);
    if (noseOver) { float k = cut(noseX - p.z); vec3 n = pattern(kindN, qN, spanN, q2, ring, d1, d2, d2); col = mix(col, n, k); fresh = fresh || k > .5; }
    if (fresh) { float s = n1(at * (form == 1 ? vec3(60., 60., 12.) : vec3(70., 70., 11.))) * .6 + n1(at * vec3(23., 23., 8.)) * .4; col *= .965 + s * .07; }          // the strokes of a broad brush
    gl_FragColor = vec4(col, 1.); }`;
const STAMP = `precision highp float; varying vec3 at, nn; varying vec2 vw, vu; uniform sampler2D pic; uniform vec4 box; uniform float view, flip; ${NOISE}
  void main() { vec3 n = normalize(nn), p = at + (vec3(n1(at * 11.), n1(at * 11. + 5.), n1(at * 11. + 13.)) - .5) * .005; float face = view < 1.5 ? (view < .5 ? -n.x : n.x) : (view < 2.5 ? n.y : -n.y);
    vec2 d = view < 1.5 ? vec2(view < .5 ? p.z - box.x : box.x - p.z, p.y - box.y) : vec2(view < 2.5 ? p.x - box.x : box.x - p.x, box.y - p.z); d /= box.zw; d.x *= flip; vec4 c = texture2D(pic, d * .5 + .5);
    if (abs(d.x) > 1. || abs(d.y) > 1. || face < .02) discard; float s = n1(at * vec3(60., 60., 6.)); gl_FragColor = vec4(c.rgb * (.94 + s * .1), c.a * smoothstep(.02, .14, face)); }`;
const V3 = c => { const k = new THREE.Color(C(c)); return new THREE.Vector3(k.r, k.g, k.b); };

// Tail parts have one picture for both faces, which would print letters backwards on one of them. Give each face its own half
function halves(meshes, box) {
  const size = box.getSize(new THREE.Vector3()), flat = size.x > size.y * 1.5, v = new THREE.Vector3(), a = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3();
  for (const m of meshes) { const g = m.geometry, p = g.attributes.position, old = g.attributes.uv; g.setAttribute('uvw', old.clone()); const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i += 3) { for (let k = 0; k < 3; k++) a[k].fromBufferAttribute(p, i + k).applyMatrix4(m.matrixWorld); n.subVectors(a[1], a[0]).cross(v.subVectors(a[2], a[0])); const side = (flat ? n.y : n.x) > 0 ? .5 : 0; for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = side + .008 + .484 * (a[k].z - box.min.z) / size.z; uv[(i + k) * 2 + 1] = .008 + .984 * (flat ? (a[k].x - box.min.x) / size.x : (a[k].y - box.min.y) / size.y); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  return flat;
}

// Paint runs a few points past the edge of each part, so that no gap shows at seams, hinges and in the distance
const SPREAD = `precision highp float; varying vec2 vu; uniform sampler2D pic; uniform vec2 px; void main() { vec4 c = texture2D(pic, vu); for (int r = 1; r < 9 && c.a < .5; r++) for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec4 q = texture2D(pic, vu + vec2(cos(a), sin(a)) * px * float(r)); if (q.a > .5) { c = q; break; } } gl_FragColor = vec4(c.rgb, 1.); }`;
const brushes = {}, brush = (name, fragmentShader, uniforms, extra = {}) => { const m = brushes[name] ||= new THREE.ShaderMaterial({ vertexShader: name === 'spread' ? 'varying vec2 vu; void main() { vu = uv; gl_Position = vec4(position.xy, 0., 1.); }' : VERT, fragmentShader, uniforms, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra }); for (const k in uniforms) (m.uniforms[k] ||= {}).value = uniforms[k].value; return m; };
const WET = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
let sheet;
// The three brushes are graphics programs of their own. Started early, they are ready when the first machine is painted; otherwise the game stands still for them
export function mix(renderer) {
  const scene = new THREE.Scene(), was = renderer.getRenderTarget(), pot = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), g = new THREE.PlaneGeometry(2, 2); g.setAttribute('uvw', g.attributes.uv);
  for (const m of [brush('coat', COAT, {}), brush('stamp', STAMP, {}, WET), brush('spread', SPREAD, {})]) scene.add(new THREE.Mesh(g, m)); renderer.setRenderTarget(pot); renderer.compile(scene, new THREE.Camera()); renderer.setRenderTarget(was); pot.dispose();
}

// ---------- the job ----------
// build: from kit.js. fine: 1 for a sharp picture, 2 for half that. Returns the painted model; call root.userData.scrape() when it is no longer needed
export function coat(build, renderer, spec, s, fine = 1) {
  const job = strip(spec, s), { root } = build(job.spec), sets = new Map(), done = [], X = reach(spec)(s), E = tailEnd(spec); root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const m = o.material, node = o.parent.name, hex = m.name.split('_')[1], hit = job.parts[hex]; let set; if (/^(wing|aileron)_/.test(node)) { const n = o.geometry.attributes.normal; let y = 0; for (let i = 0; i < n.count; i++) y += n.getY(i); set = { kind: 'wing', part: y > 0 ? 'top' : 'under', wing: node.split('_').slice(1, -1).join('_') }; set.painted = !!s[set.part]; } else if (hit) set = { kind: /^(tail|rudder|elevator)/.test(node) ? 'tail' : 'body', ...hit }; else { if (node === 'struts') o.userData.part = 'struts'; else if (node === 'gear') o.userData.part = 'wheels'; else if (node === 'airframe' || node.startsWith('propeller')) o.userData.part = 'nose'; return; } o.userData.part = set.part; const S = sets.get(m) || sets.set(m, { ...set, meshes: [] }).get(m); S.meshes.push(o); });
  const ribs = list(spec.bodies).find(b => b.main)?.sections || [], section = x => { const i = ribs.findIndex(q => q[0] >= x); if (i < 0) return null; const b = ribs[i], a = ribs[Math.max(0, i - 1)], f = b[0] > a[0] ? (x - a[0]) / (b[0] - a[0]) : 0, t = a[2] + (b[2] - a[2]) * f, u = a[3] + (b[3] - a[3]) * f; return [(t + u) / 2, t - u]; };          // middle and depth of the fuselage at x
  const places = [], stamps = [], pics = {}, pic = (key, d) => pics[key] ||= Object.assign(new THREE.CanvasTexture(d.c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, premultiplyAlpha: false, wide: d.w }), side = (tex, x, y, r, on, mirror) => { for (const view of [0, 1]) stamps.push({ tex, view, flip: mirror && view ? -1 : 1, box: [x, y, r * tex.wide, r], on }); };
  // the nation's marks first, then the pilot's own
  const nat = k => pic('n' + k, drawNational(k)), K = job.marks, wings = root.userData.wings;
  for (const w of K.wings) for (const o of [1, -1]) { const v = wings[w.name].point(w.y * o, .5); if (w.up) stamps.push({ tex: nat(K.kind), view: 2, flip: 1, box: [v.x, v.z, w.r * 1.06, w.r * 1.06], on: 'top:' + w.name }); if (w.down) stamps.push({ tex: nat(K.kind), view: 3, flip: 1, box: [v.x, v.z, w.r * 1.06, w.r * 1.06], on: 'under:' + w.name }); }
  if (K.body) { const c = section(K.body.x); if (c) side(nat(K.body.kind), K.body.x, c[0], K.body.r * 1.06, 'body'); } for (const t of K.tail) side(nat(t.kind), t.x, t.z, t.r * 1.06, 'tail');
  const upper = K.wings.find(w => w.up) || { name: Object.keys(wings)[0], y: 2.5, r: .4 }, gap = mirror => {          // the clear stretch of fuselage a badge (or letters) gets when the player has not moved it
    const a = Math.max(X + .05, seat(spec) - .3), b = Math.min(E - .2, ...list(spec.surfaces).filter(t => t.plane === 'h').map(t => Math.min(...t.pts.map(q => q[0])))) - .05, m = K.body, fore = m ? [a, m.x - m.r * 1.15] : [a, a + (b - a) * .45], aft = m ? [m.x + m.r * 1.2, b] : [a + (b - a) * .5, b]; return mirror || !s.badge?.k && aft[1] - aft[0] < fore[1] - fore[0] ? fore : aft; }, own = (tex, o, mirror) => { if (o.on !== 'wing') { const [lo, hi] = SLIDE(spec), [ga, gb] = gap(mirror), free = o.at == null, x = free ? (ga + gb) / 2 : lo + (hi - lo) * o.at, c = section(x) || [0, .5], r = Math.min(c[1] * .5, .5) * (o.s || .85); side(tex, x, c[0], free ? Math.min(r, (gb - ga) / 2 / tex.wide) : r, 'body', mirror); places.push([mirror ? 'badge' : 'text', (x - lo) / (hi - lo)]); } if (o.on === 'wing' || o.on === 'both') for (const g of mirror ? [1, -1] : [1]) { const W = wings[upper.name], y = tex.wide > 1.2 && !mirror ? 0 : upper.y * .48, v = W.point(y * g, .5), r = Math.min(W.chord * .36, upper.r) * (o.s || .85); stamps.push({ tex, view: 2, flip: mirror ? g : 1, box: [v.x, v.z, r * tex.wide, r], on: 'top:' + upper.name }); } };
  const b = s.badge, t = s.text; if (b?.k) own(pic('b', drawBadge(b.k, C(b.c), C(b.c2))), b, true); if (t?.t?.trim()) own(pic('t', drawText(t.t.trim(), t.f, C(t.c), t.c2 ? C(t.c2) : null)), t, false);
  const wets = {}, scene = new THREE.Scene(), cam = new THREE.Camera(), keep = { t: renderer.getRenderTarget(), auto: renderer.autoClear, col: renderer.getClearColor(new THREE.Color()), a: renderer.getClearAlpha(), sh: renderer.shadowMap.autoUpdate }; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  const run = (S, mat) => { scene.clear(); for (const m of S.meshes) { if (!m.geometry.attributes.uvw) m.geometry.setAttribute('uvw', m.geometry.attributes.uv); const q = new THREE.Mesh(m.geometry, mat); q.matrixAutoUpdate = false; q.matrix.copy(m.matrixWorld); q.matrixWorld.copy(m.matrixWorld); q.frustumCulled = false; scene.add(q); } renderer.render(scene, cam); };
  for (const [m, S] of sets) {
    const P = s[S.part], nose = s.nose, box = new THREE.Box3(); for (const q of S.meshes) box.expandByObject(q); const mine = stamps.filter(o => S.kind === 'wing' ? o.on === `${S.part}:${S.wing}` : o.on === S.kind && !(S.kind === 'tail' && box.max.x - box.min.x > .8)), noseOver = S.part === 'body' && !!nose; if (!P && !mine.length && !noseOver) continue;
    const flat = S.kind === 'tail' && halves(S.meshes, box), [w, h] = S.kind === 'wing' ? [4096, 512] : S.part === 'body' && box.max.z - box.min.z > 2 ? [4096, 2048] : [1024, 512], rt = new THREE.WebGLRenderTarget(w / fine, h / fine, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, anisotropy: 8 }); done.push(rt);
    if (S.kind === 'body') { rt.texture.wrapT = THREE.RepeatWrapping; } const p = P || { c: 'white' }, n = nose || { c: 'white' }, span = S.part === 'body' ? [X, E] : S.part === 'nose' ? [0, X] : [box.min.z, box.max.z], cnt = (k, q) => q.n || USUAL[k] || 6, tips = upper.y + upper.r * 1.15, wingLong = S.kind === 'wing' ? [box.min.z, box.min.z + wings[S.wing].span] : span, along = S.kind === 'wing' && p.p && !['half', 'rays'].includes(p.p);
    const wet = wets[w + '-' + h] ||= new THREE.WebGLRenderTarget(w / fine, h / fine, { colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearFilter, depthBuffer: false }); renderer.setRenderTarget(wet); renderer.setClearColor(P ? C(p.c) : m.map ? '#777' : m.color, 0); renderer.clear(true, false, false);
    const tone = new THREE.Color(P ? '#ffffff' : m.map ? '#ffffff' : m.color); run(S, brush('coat', COAT, { was: { value: m.map }, hasWas: { value: !!m.map }, over: { value: !!P || !m.map }, noseOver: { value: noseOver }, isNose: { value: S.part === 'nose' }, c1: { value: P ? V3(p.c) : new THREE.Vector3(tone.r, tone.g, tone.b) }, c2: { value: V3(p.c2 || 'white') }, c3: { value: V3(p.c3 || 'black') }, d1: { value: V3(n.c) }, d2: { value: V3(n.c2 || 'white') }, kind: { value: Math.max(0, ID.indexOf(p.p || 'plain')) }, kindN: { value: Math.max(0, ID.indexOf(n.p || 'plain')) }, q: { value: new THREE.Vector4(cnt(S.part, p), p.p === 'tips' ? Math.min(tips, wings[S.wing].span / 2 - .3) : p.at ?? .3, p.w || .12, p.p === 'band' && p.c3 ? 1 : 0) }, qN: { value: new THREE.Vector4(cnt('nose', n), 0, 0, 0) }, span: { value: new THREE.Vector2(...(along ? wingLong : span)) }, spanN: { value: new THREE.Vector2(0, X) }, noseX: { value: X }, form: { value: S.kind === 'wing' ? 1 : S.kind === 'tail' ? (flat ? 1 : 2) : 0 } }));
    for (const o of mine) run(S, brush('stamp', STAMP, { pic: { value: o.tex }, box: { value: new THREE.Vector4(...o.box) }, view: { value: o.view }, flip: { value: o.flip } }, WET));
    renderer.setRenderTarget(rt); renderer.render(sheet ||= new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), (sheet.frustumCulled = false, sheet.material = brush('spread', SPREAD, { pic: { value: wet.texture }, px: { value: new THREE.Vector2(fine / w, fine / h) } }), cam));
    const old = m.map; m.map = rt.texture; if (S.part === 'rudder') Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });          // where fin and rudder overlap, the rudder shows
    m.color.set(0xffffff); m.needsUpdate = true; if (old) done.push(old);
  }
  renderer.setRenderTarget(keep.t); renderer.autoClear = keep.auto; renderer.setClearColor(keep.col, keep.a); renderer.shadowMap.autoUpdate = keep.sh; for (const q of [...Object.values(pics), ...Object.values(wets)]) q.dispose();
  root.userData.scrape = () => { for (const q of done) q.dispose(); root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }; root.userData.noseX = X; root.userData.places = Object.fromEntries(places); return root;
}
export const fonts = () => Promise.all(['400 40px "League Gothic"', '700 40px "Old Standard TT"', '700 40px UnifrakturCook'].map(f => document.fonts.load(f, 'AÄß'))).catch(() => {});
