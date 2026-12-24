// Turns an aircraft spec (JSON) into a three.js model. See Models/SPEC.md.
// Spec frame, metres: x aft of the nose datum, y to the pilot's right, z up. three.js: (y, z, x), nose toward -Z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const P = ([x, y, z]) => new THREE.Vector3(y, z, x), rad = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t;
const list = v => v == null ? [] : Array.isArray(v) ? v : [v];
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------- paint ----------
const RINGS = { roundel_gb: ['#22365f', '#ece6d6', '#b3262a'], roundel_fr: ['#b3262a', '#ece6d6', '#3f6ea8'], roundel_be: ['#b3262a', '#e6b93a', '#161514'], roundel_it: ['#b3262a', '#ece6d6', '#3f7a4a'], roundel_ru: ['#b3262a', '#2f5fa0', '#ece6d6'], roundel_us: ['#b3262a', '#2f4f90', '#ece6d6'] };
function mark(g, kind, x, y, r) {
  if (RINGS[kind]) { g.fillStyle = '#ece6d6'; g.beginPath(); g.arc(x, y, r * 1.05, 0, 7); g.fill(); [1, .66, .33].forEach((k, i) => { g.fillStyle = RINGS[kind][i]; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); }); }
  else if (kind === 'star_us') { g.fillStyle = '#2f4f90'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ece6d6'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .38 : r * .97; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.fillStyle = '#b3262a'; g.beginPath(); g.arc(x, y, r * .3, 0, 7); g.fill(); }
  else if (kind === 'cross_balken') { for (const [k, w, c] of [[1, .42, '#ece6d6'], [1, .27, '#161514']]) { g.fillStyle = c; g.fillRect(x - r * k, y - r * w / 2, r * 2 * k, r * w); g.fillRect(x - r * w / 2, y - r * k, r * w, r * 2 * k); } }
  else if (kind === 'cross_pattee') for (const [k, c] of [[1.12, '#ece6d6'], [1, '#161514']]) { g.fillStyle = c; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(-r * .1 * k, 0); g.quadraticCurveTo(-r * .16 * k, -r * .6, -r * .5 * k, -r * k); g.lineTo(r * .5 * k, -r * k); g.quadraticCurveTo(r * .16 * k, -r * .6, r * .1 * k, 0); g.fill(); g.restore(); } }
}
function camo(g, w, h, c, px) {
  if (!c) return; const col = c.colors;
  if (c.style === 'lozenge') { const s = Math.max(4, .42 * px); for (let j = -1; j < h / (s * .75) + 1; j++) for (let i = -1; i < w / s + 1; i++) { g.fillStyle = col[(i * 2 + j * 3 + ((i * j) % 3 + 30)) % col.length]; g.beginPath(); const x = (i + (j % 2 ? .5 : 0)) * s, y = j * s * .75; for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * Math.PI / 3 + .52) * s * .6, y + Math.sin(k * Math.PI / 3 + .52) * s * .56); g.fill(); } }
  else if (c.style === 'bands') { const n = c.count || col.length; for (let i = 0; i < n; i++) { g.fillStyle = col[i % col.length]; const x = w * i / n, d = h * .35; g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + w / n + d + 2, 0); g.lineTo(x + w / n - d + 2, h); g.lineTo(x - d, h); g.fill(); } g.fillStyle = col[0]; g.beginPath(); g.moveTo(0, 0); g.lineTo(h * .35, 0); g.lineTo(-h * .35, h); g.fill(); }
  else if (c.style === 'patches') for (let i = 0; i < 26; i++) { g.fillStyle = col[i % col.length]; const x = rnd() * w, y = rnd() * h, r = px * (.5 + rnd()); g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * .7) * r * (.6 + rnd() * .8), y + Math.sin(k * .7) * r * (.5 + rnd() * .7)); g.fill(); }
}
function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const FIN = { linen: [.8, 0], doped: [.6, 0], ply: [.42, 0], wood: [.45, 0], metal: [.38, .7], paint: [.45, .05], dark: [.9, 0], steel: [.4, .75], glass: [.1, .1], rubber: [.95, 0], leather: [.8, 0] };
const COL = { linen: '#d8c9a0', doped: '#5b5132', ply: '#b98444', wood: '#8a5a2c', metal: '#a3a6a5', paint: '#777f78', dark: '#1b1815', steel: '#4b4f54', glass: '#bcd4da', rubber: '#3a3834', leather: '#5a3c26' };

export function build(spec) {
  seed = 7; const root = new THREE.Group(); root.name = spec.slug; const L = spec.livery || {}, cache = {}, buckets = {}, report = { area: 0, parts: {}, warnings: [] };
  const material = (finish = 'paint', color, map) => { const key = finish + (color || '') + (map ? map.uuid : ''); return cache[key] ||= Object.assign(new THREE.MeshStandardMaterial({ color: map ? 0xffffff : color || COL[finish] || '#888', roughness: (FIN[finish] || FIN.paint)[0], metalness: (FIN[finish] || FIN.paint)[1], map: map || null, side: THREE.DoubleSide, transparent: finish === 'glass', opacity: finish === 'glass' ? .45 : 1 }), { name: `${finish}_${(color || 'std').replace('#', '')}` }); };
  // parts go in named nodes; geometry is merged per node and material
  const put = (node, geo, mat) => { const b = buckets[node] ||= new Map(); if (geo.index) geo = geo.toNonIndexed(); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); if (!geo.attributes.normal) geo.computeVertexNormals(); (b.get(mat) || b.set(mat, []).get(mat)).push(geo); };
  const count = k => report.parts[k] = (report.parts[k] || 0) + 1, both = (o, f) => { f(1); if (o.mirror) f(-1); };
  const M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  const rod = (node, a, b, r, mat, flat = 1, n = 6) => { const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return; const g = new THREE.CylinderGeometry(r, r, len, n); const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()); g.scale(flat, 1, 1); g.applyMatrix4(M.compose(a.clone().add(b).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1))); put(node, g, mat); };

  // ---------- bodies ----------
  for (const b of list(spec.bodies)) both(b, s => {
    let S = b.sections.map(q => { const [x, w, t, bo, sq = 2, y = 0, z = 0] = q; return [x, w, t + z, bo + z, sq, y]; });
    if (b.smooth) { const o = [], m = 6; for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < m; k++) { const t = k / m, g = j => { const a = S[Math.max(0, i - 1)][j], c = S[i][j], d = S[i + 1][j], e = S[Math.min(S.length - 1, i + 2)][j]; return .5 * (2 * c + (d - a) * t + (2 * a - 5 * c + 4 * d - e) * t * t + (3 * c - a - 3 * d + e) * t * t * t); }; o.push([lerp(S[i][0], S[i + 1][0], t), Math.max(.005, g(1)), g(2), g(3), g(4), g(5)]); } o.push(S[S.length - 1]); S = o; }
    const n = b.sides || 24, p = [], uv = [], ix = [], x0 = S[0][0], X = S[S.length - 1][0] - x0, oy = (b.y || 0) * s, oz = b.z || 0;
    const ring = ([x, w, t, bo, sq, y]) => { for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, f = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / sq); p.push(oy + y * s + w * f(Math.sin(a)), oz + (t + bo) / 2 + (t - bo) / 2 * f(Math.cos(a)), x); uv.push((x - x0) / X, j / n); } };
    S.forEach(ring); for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, c = a + n + 1; ix.push(a, c, a + 1, c, c + 1, a + 1); }
    if (!b.open) for (const [k, d] of [[0, 1], [S.length - 1, 0]]) { const q = S[k], c = p.length / 3; p.push(oy + q[5] * s, oz + (q[2] + q[3]) / 2, q[0]); uv.push(k ? 1 : 0, .5); for (let j = 0; j < n; j++) { const a = k * (n + 1) + j; ix.push(...(d ? [c, a, a + 1] : [c, a + 1, a])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const fin = b.finish || 'doped', H = Math.max(...S.map(q => q[2] - q[3])), px = Math.min(220, 1600 / X), base = b.color || (b.main ? L.fuselage : null) || COL[fin];
    let map; if (b.main || b.paint || b.camo || fin === 'ply') map = cache['map' + b.name] ||= paint(Math.max(64, X * px), Math.max(64, H * 3 * px), (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h); camo(c, w, h, b.camo || (b.main ? L.fuselage_camo : null), px); if (b.belly || (b.main && L.belly)) { c.fillStyle = b.belly || L.belly; c.fillRect(0, h * .36, w, h * .28); }
      if (fin === 'ply') for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(70,35,8,${rnd() * .13})`; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 8, w * .6, y - 8, w, y + 3); c.stroke(); } else for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(0,0,0,.025)'; c.fillRect(rnd() * w, rnd() * h, 40, 2); }
      for (const q of list(b.paint)) { c.fillStyle = q.color; const a = (q.from - x0) / X * w, z = (q.to - x0) / X * w; c.fillRect(a, 0, z - a, h); }
      const f = L.fuselage_mark; if (b.main && f) for (const y of [.25, .75]) { c.save(); c.translate((f.x - x0) / X * w, h * y); if (y < .5) c.rotate(Math.PI); c.scale(1, h / (H * 3.1) / px * 1.0); mark(c, f.kind || L.marking, 0, 0, f.r * w / X); c.restore(); }
    });
    put(b.node || 'airframe', g, material(fin, base, map)); count('body');
  });

  // ---------- wings ----------
  const W = {};
  for (const w of list(spec.wings)) {
    const half = w.span / 2, y0 = w.root_y || 0, tc = w.tip_chord ?? w.chord, tl = w.tip_len ?? (w.tip === 'square' ? .05 : w.chord * .45), th = w.thickness ?? .06, cam = w.camber ?? .05, tip = w.tip || 'round';
    const chordAt = a => { // leading and trailing edge offsets at distance a from the centreline
      const f = (a - y0) / (half - y0), base = lerp(w.chord, tc, f); let le = (a - y0) * Math.tan((w.sweep || 0) * rad), te = le + base; const e = (a - (half - tl)) / tl;
      if (e > 0) { const k = Math.min(1, e); if (tip === 'round') { const c = 1 - Math.sqrt(Math.max(0, 1 - k * k)); le += base * .42 * c; te -= base * .5 * c; } else if (tip === 'raked') le += base * .75 * k; else if (tip === 'raked_neg') te -= base * .75 * k; else if (tip === 'ellipse') { const c = 1 - Math.sqrt(Math.max(0, 1 - k * k)); le += base * .25 * c; te -= base * .65 * c; } else te -= base * .04 * k; }
      if (w.cutout && a < w.cutout.half_width) te -= w.cutout.depth * Math.min(1, (w.cutout.half_width - a) / (w.cutout.half_width * .35)); if (w.wash && a > half * .6) te += w.wash * ((a - half * .6) / (half * .4)) ** 2; return [le, Math.max(le + .02, te)]; };
    const point = (y, c, face = 0) => { const a = Math.min(half, Math.abs(y)), [le, te] = chordAt(a), k = te - le, z = w.z + (a - y0) * Math.tan((w.dihedral || 0) * rad) + (w.gull ? w.gull * Math.max(0, 1 - a / (half * .25)) * -1 : 0); return new THREE.Vector3(y, z + k * (cam * Math.sin(Math.PI * Math.pow(c, .75)) + face * (a >= half - .001 ? 0 : th) * 1.5 * Math.sqrt(c) * (1 - c) * .9), w.x + le + k * c); };
    W[w.name] = { ...w, point, half };
    const N = w.ribs || Math.max(10, Math.round((half - y0) / .36)), sub = 2, C = 9, px = Math.min(130, 2000 / w.span), all = (c0) => c0; let area = 0;
    const maps = {}; for (const [f, base, on] of [[1, w.color || L.upper || COL.linen, list(L.mark_upper).includes(w.name)], [-1, w.color_under || L.lower || w.color || COL.linen, list(L.mark_lower).includes(w.name)]]) maps[f] = paint(w.span * px, Math.max(48, w.chord * 1.3 * px), (c, cw, ch) => { c.fillStyle = base; c.fillRect(0, 0, cw, ch); camo(c, cw, ch, f > 0 ? w.camo || L.camo : w.camo_under || L.camo_under, px); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,240,210'},.03)`; c.fillRect(rnd() * cw, rnd() * ch, 40, 2); } if (on) for (const s of [-1, 1]) mark(c, L.marking, cw / 2 + s * (w.mark_y ?? half * .78) * px, ch * .5, (w.mark_r ?? w.chord * .36) * px); for (let i = -N; i <= N; i++) { const x = cw / 2 + i / N * half * px; c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, Math.max(1, .02 * px), ch); } c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(0, ch * .15, cw, 2); c.fillRect(0, ch * .65, cw, 2); });
    for (const s of [1, -1]) for (const f of [1, -1]) {
      const p = [], uv = [], ix = [], T = [];
      for (let i = 0; i <= N * sub; i++) T.push(y0 + (half - y0) * i / (N * sub)); const fine = []; for (let i = 1; i < 8; i++) fine.push(half - tl * (1 - Math.sin(i / 8 * Math.PI / 2))); const Y = [...T, ...fine].sort((a, b) => a - b);
      Y.forEach((a, i) => { for (let j = 0; j <= C; j++) { const c = (j / C) ** 1.25, v = point(a * s, c, f); if (i % 2 && a < half - tl) v.y -= .004 * f; p.push(v.x, v.y, v.z); uv.push(.5 + a * s / w.span, 1 - c); } if (f > 0 && s > 0 && i) { const A = chordAt(Y[i - 1]), B = chordAt(a); area += (a - Y[i - 1]) * (A[1] - A[0] + B[1] - B[0]); } });
      for (let i = 0; i < Y.length - 1; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; ix.push(...(f * s > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); put(`wing_${w.name}_${s > 0 ? 'R' : 'L'}`, g, material('linen', 'wing', maps[f]));
    }
    if (!w.tailplane) report.area += area; count('wing');
  }

  // ---------- struts and wires ----------
  const strut = material('wood', spec.strut_color), wire = material('steel', '#33322e'), wr = spec.wire_r ?? .0045;
  for (const b of list(spec.bays)) {
    const U = W[b.upper], D = W[b.lower]; if (!U || !D) { report.warnings.push(`bay names an unknown wing: ${b.upper}/${b.lower}`); continue; }
    const yu = b.y_upper ?? b.y, yl = b.y_lower ?? b.y, [f, r] = [b.front ?? .13, b.rear ?? .68], fl = b.front_lower ?? f, rl = b.rear_lower ?? r, t = b.r ?? .032;
    for (const s of [1, -1]) {
      const uf = U.point(yu * s, f), ur = U.point(yu * s, r), lf = D.point(yl * s, fl), lr = D.point(yl * s, rl), lm = D.point(yl * s, (fl + rl) / 2), um = U.point(yu * s, (f + r) / 2), S = b.style || 'pair', q = (a, c) => rod('struts', a, c, t, strut, .5);
      if (S === 'V') { q(uf, lm); q(ur, lm); } else if (S === 'I') rod('struts', um, lm, t * 2.4, strut, .3); else { q(uf, lf); q(ur, lr); if (S === 'N') q(ur, lf); if (S === 'X') { q(uf, lr); q(ur, lf); } }
      if (b.wires !== false) { const yi = (b.inner ?? .4) * s, w = (a, c) => rod('wires', a, c, wr, wire, 1, 3); w(D.point(yi, fl), uf); w(D.point(yi, rl), ur); w(U.point(yi, f), S === 'V' || S === 'I' ? lm : lf); if (S !== 'V' && S !== 'I') { w(U.point(yi, r), lr); w(uf, lr); w(ur, lf); } }
    } count('bay');
  }
  for (const r of list(spec.rods)) both(r, s => { const f = ([x, y, z]) => P([x, y * s, z]); const q = r.pts; for (let i = 0; i < q.length - 1; i++) rod(r.node || 'struts', f(q[i]), f(q[i + 1]), r.r ?? .025, material(r.finish || 'wood', r.color), r.flat ?? 1, 8); count('rod'); });
  for (const r of list(spec.cables)) both(r, s => { for (let i = 0; i < r.pts.length - 1; i++) rod('wires', P([r.pts[i][0], r.pts[i][1] * s, r.pts[i][2]]), P([r.pts[i + 1][0], r.pts[i + 1][1] * s, r.pts[i + 1][2]]), r.r ?? wr, wire, 1, 3); });

  // ---------- flat surfaces: tail, fins, rudders ----------
  for (const t of list(spec.surfaces)) both(t, s => {
    let q = t.pts.map(a => [...a]); if (t.plane === 'h' && t.symmetric !== false) q = [...q, ...q.slice().reverse().map(([x, y]) => [x, -y])].filter((a, i, l) => !i || Math.hypot(a[0] - l[i - 1][0], a[1] - l[i - 1][1]) > 1e-3);
    if (t.smooth !== false) { const c = new THREE.CatmullRomCurve3(q.map(a => new THREE.Vector3(a[0], a[1], 0)), true, 'centripetal'); q = c.getPoints(q.length * 6).slice(0, -1).map(v => [v.x, v.y]); }
    const d = t.thickness ?? .035, sh = new THREE.Shape(q.map(a => new THREE.Vector2(...a))), g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), p = g.attributes.position, tilt = (t.cant || 0) * rad;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = p.getY(i), h = p.getZ(i) - d / 2; if (t.plane === 'h') p.setXYZ(i, a, (t.z || 0) + h + Math.abs(a) * Math.tan((t.dihedral || 0) * rad), x); else { const z = a - (t.pivot_z || 0); p.setXYZ(i, ((t.y || 0) + h + z * Math.sin(tilt)) * s, a, x); } }
    g.computeVertexNormals(); const col = t.color || (t.role === 'rudder' ? L.rudder : null) || L.tail || L.fuselage || COL.linen; let map; const u = g.attributes.uv, xs = q.map(a => a[0]), ys = q.map(a => a[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    for (let i = 0; i < u.count; i++) { const e = i; const X = p.getZ(e), A = t.plane === 'h' ? p.getX(e) : p.getY(e); u.setXY(e, (X - x0) / (x1 - x0), (A - y0) / (y1 - y0)); }
    const px = 160 / Math.max(.4, Math.min(3, x1 - x0)); if (t.stripes || t.mark || t.camo) map = paint((x1 - x0) * px, (y1 - y0) * px, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); camo(c, w, h, t.camo, px); if (t.stripes) { const a = ((t.stripes_from ?? x0) - x0) / (x1 - x0) * w; t.stripes.forEach((k, i) => { c.fillStyle = k; c.fillRect(a + (w - a) * i / t.stripes.length, 0, (w - a) / t.stripes.length + 1, h); }); } if (t.mark) mark(c, t.mark.kind || L.marking, (t.mark.x - x0) / (x1 - x0) * w, h - (t.mark.z - y0) / (y1 - y0) * h, t.mark.r * px); });
    put(t.role === 'rudder' ? 'rudder' + (t.mirror ? (s > 0 ? '_R' : '_L') : '') : t.role === 'elevator' ? 'elevator' : 'tail', g, material(t.finish || 'linen', col, map)); count(t.plane === 'h' ? 'hsurface' : 'vsurface');
  });

  // ---------- engines, propellers, wheels, guns, crew ----------
  const steel = material('steel'), black = material('dark');
  const place = (g, x, y, z) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(y, z, x));
  let ei = 0; for (const e of list(spec.engines)) both(e, s => { const k = e.scale || 1, y = (e.y || 0) * s, node = e.type === 'rotary' ? `engine_${ei}` : 'airframe', n = e.cyl || (e.type === 'v12' ? 12 : e.type === 'v8' ? 8 : e.type === 'inline6' ? 6 : e.type === 'inline4' ? 4 : 9); ei++;
    if (e.type === 'rotary' || e.type === 'radial') { const R = (e.r || .45) * k; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = new THREE.CylinderGeometry(R * .15, R * .17, R * .62, 10); c.translate(0, R * .68, 0); c.rotateZ(-a); put(node, place(c, e.x, y, e.z || 0), steel); } const h = new THREE.CylinderGeometry(R * .4, R * .4, R * .5, 18); h.rotateX(Math.PI / 2); put(node, place(h, e.x, y, e.z || 0), steel); }
    else { const v = e.type[0] === 'v', per = v ? n / 2 : n, pitch = (e.pitch || .19) * k, box = new THREE.BoxGeometry(.34 * k, .36 * k, per * pitch + .1); put(node, place(box, e.x + per * pitch / 2, y, (e.z || 0) - .1 * k), steel); for (let i = 0; i < per; i++) for (const b of v ? [-1, 1] : [0]) { const c = new THREE.CylinderGeometry(.07 * k, .075 * k, .36 * k, 12); c.translate(0, .28 * k, 0); c.rotateZ(-b * .62); put(node, place(c, e.x + (i + .5) * pitch, y, e.z || 0), steel); } }
    count('engine'); });
  let pi = 0; for (const q of list(spec.props)) both(q, s => { const node = `propeller_${pi++}`, y = (q.y || 0) * s, R = q.d / 2, n = q.blades || 2, wood = material('wood', q.color || '#7a4a22'); for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(.075 * q.d, R, .035, 3, 10, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / R + .5, k = .42 + 1.5 * t * (1.25 - t), a = lerp(1.0, .3, t) * (q.pusher ? -1 : 1), X = p.getX(j) * k, Z = p.getZ(j) * (1.6 - t); p.setXYZ(j, X * Math.cos(a) - Z * Math.sin(a), p.getY(j) + R / 2, X * Math.sin(a) + Z * Math.cos(a)); } g.computeVertexNormals(); g.rotateZ(i / n * Math.PI * 2); put(node, place(g, q.x, y, q.z || 0), wood); } const h = new THREE.CylinderGeometry(.09, .09, .14, 16); h.rotateX(Math.PI / 2); put(node, place(h, q.x, y, q.z || 0), steel); if (q.spinner) { const c = new THREE.SphereGeometry(q.spinner.r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2); c.rotateX(-Math.PI / 2); c.scale(1, 1, q.spinner.len / q.spinner.r); put(node, place(c, q.x + .06, y, q.z || 0), material('paint', q.spinner.color || L.fuselage)); } count('prop'); });
  for (const q of list(spec.wheels)) both(q, s => { const R = q.d / 2, g = new THREE.TorusGeometry(R * .86, R * .15, 8, 26), c = new THREE.CylinderGeometry(R * .8, R * .8, R * .16, 22); g.rotateY(Math.PI / 2); c.rotateZ(Math.PI / 2); put('gear', place(g, q.x, (q.y || 0) * s, q.z), material('rubber')); put('gear', place(c, q.x, (q.y || 0) * s, q.z), material('linen', q.color || '#b9ac8b')); count('wheel'); });
  for (const q of list(spec.guns)) both(q, s => { const y = (q.y || 0) * s, a = (q.elev || 0) * rad, back = q.aft ? -1 : 1, len = q.len || .8, g1 = new THREE.CylinderGeometry(.032, .032, len, 10), g2 = new THREE.BoxGeometry(.07, .11, .36); g1.rotateX(Math.PI / 2); g1.translate(0, 0, -len / 2 - .1); for (const g of [g1, g2]) { g.rotateX(a); if (q.aft) g.rotateY(Math.PI); put('guns', place(g, q.x, y, q.z), steel); } if (q.kind === 'lewis') { const d = new THREE.CylinderGeometry(.11, .11, .07, 18); d.translate(0, .09, -.1 ); if (q.aft) d.rotateY(Math.PI); put('guns', place(d, q.x, y, q.z), steel); } if (q.ring) { const t = new THREE.TorusGeometry(q.ring, .025, 6, 28); t.rotateX(Math.PI / 2); put('guns', place(t, q.ring_x ?? q.x + .3 * back, y, q.ring_z ?? q.z - .16), steel); } count('gun'); });
  for (const q of list(spec.cockpits)) { const y = q.y || 0, r = q.r || .3, d = new THREE.CircleGeometry(r, 24); d.scale(.85, 1.2, 1); d.rotateX(-Math.PI / 2); put('airframe', place(d, q.x, y, q.z + .012), black); const t = new THREE.TorusGeometry(r, .03, 8, 28); t.scale(.85, 1.2, 1); t.rotateX(Math.PI / 2); put('airframe', place(t, q.x, y, q.z + .01), material('leather')); if (q.crew !== false) { const face = q.faces === 'aft' ? 1 : -1, h = new THREE.SphereGeometry(.13, 14, 10), f = new THREE.SphereGeometry(.1, 12, 8), b = new THREE.CapsuleGeometry(.18, .12, 4, 10); f.translate(0, -.02, .055 * face); b.translate(0, -.27, 0); for (const [g, m] of [[h, material('leather', '#4b3323')], [f, material('leather', '#c99b7b')], [b, material('leather', '#4a3a2a')]]) put('crew', place(g, q.x + .03, y, q.z + .27), m); count('crew'); } if (q.screen) { const g = new THREE.PlaneGeometry(.42, .2); g.rotateX(-.6); put('airframe', place(g, q.x - r * 1.35, y, q.z + .1), material('glass')); } }
  for (const q of list(spec.boxes)) both(q, s => { const [l, w, h] = q.size, g = new THREE.BoxGeometry(w, h, l); if (q.pitch) g.rotateX(q.pitch * rad); put(q.node || 'airframe', place(g, q.x, (q.y || 0) * s, q.z), material(q.finish || 'metal', q.color)); count('box'); });

  for (const [name, b] of Object.entries(buckets)) { const g = new THREE.Group(); g.name = name; let i = 0; for (const [m, gs] of b) { const mesh = new THREE.Mesh(mergeGeometries(gs), m); mesh.name = `${name}_${i++}`; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
    const pr = /^propeller_(\d+)/.exec(name) || /^engine_(\d+)/.exec(name); if (pr) { const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()); g.children.forEach(m => m.geometry.translate(-c.x, -c.y, -c.z)); g.position.copy(c); } root.add(g); }
  root.updateMatrixWorld(true); report.box = new THREE.Box3(); for (const c of root.children) { if (c.name === 'guns') continue; const q = new THREE.Box3().setFromObject(c); if (c.name.startsWith('propeller')) { q.min.x = q.max.x = c.position.x; q.min.y = q.max.y = c.position.y; } report.box.union(q); } /* published sizes ignore the propeller disc and the guns */ root.userData = { slug: spec.slug, name: spec.name }; return { root, report, wings: W };
}

// ---------- the gate ----------
export function check(spec, built) {
  const errors = [], notes = [...built.report.warnings], D = spec.dims || {}, b = built.report.box, size = { span: b.max.x - b.min.x, length: b.max.z - b.min.z, height: b.max.y - b.min.y, wing_area: built.report.area }, table = [];
  for (const [k, tol] of [['span', .02], ['length', .04], ['height', .1], ['wing_area', .1]]) { const t = D[k]; if (t == null) { if (!(k === 'wing_area' && spec.kind !== 'aeroplane')) notes.push(`${k}: no published figure given`); continue; } const e = size[k] / t - 1; table.push({ k, target: t, got: +size[k].toFixed(2), pct: +(e * 100).toFixed(1), ok: Math.abs(e) <= tol }); if (Math.abs(e) > tol) errors.push(`${k} is ${size[k].toFixed(2)}, should be ${t} (${(e * 100).toFixed(1)}%, limit ${tol * 100}%)`); }
  for (const k of ['slug', 'name', 'nation', 'kind', 'role', 'service_from', 'engine', 'livery']) if (!spec[k]) errors.push(`missing field: ${k}`);
  const sourced = list(spec.sources).some(s => /^https?:\/\/(?!example)/.test(s.url || '')); if (!sourced) { if (spec.confidence === 'low' && list(spec.sources).some(s => s.url === 'UNSOURCED')) notes.push('UNSOURCED dimensions'); else errors.push('no source URL. Give one, or set confidence low and url UNSOURCED'); } if (!['good', 'fair', 'low'].includes(spec.confidence)) errors.push('confidence must be good, fair or low');
  const n = built.report.parts; if (spec.kind === 'aeroplane') { for (const [k, m] of [['body', 1], ['wing', 1], ['prop', 1], ['engine', 1], ['hsurface', 1], ['vsurface', 1]]) if ((n[k] || 0) < m && !(k === 'hsurface' && list(spec.wings).some(w => w.tailplane))) errors.push(`needs at least ${m} ${k}`); if (!n.crew) errors.push('nobody is flying it: add cockpits'); }
  // loose parts: every node must touch another
  const boxes = built.root.children.map(c => [c.name, new THREE.Box3().setFromObject(c).expandByScalar(.06)]); for (const [a, x] of boxes) if (boxes.length > 1 && !boxes.some(([c, y]) => c !== a && x.intersectsBox(y))) errors.push(`${a} floats free of the aircraft`);
  let tris = 0; built.root.traverse(o => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; }); if (tris > 120000) errors.push(`${tris} triangles, limit 120000`); if ([...Object.values(size)].some(v => !Number.isFinite(v))) errors.push('geometry has invalid numbers');
  return { ok: !errors.length, errors, notes, table, tris, parts: n };
}
