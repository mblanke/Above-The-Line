// Aircraft and scenery, all built in code. Model axes: +x east, +y up, -z forward (nose).
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const mat = (color, rough = .75, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

function roundel(g, x, y, r) { for (const [k, c] of [[1.06, '#e8e2cf'], [1, '#22365f'], [.66, '#ece6d6'], [.33, '#b3262a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); } }
function cross(g, x, y, r) {
  for (const [k, c] of [[1.14, '#ece6d6'], [1, '#161514']]) {
    g.fillStyle = c; for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(-r * .1 * k, 0); g.quadraticCurveTo(-r * .16 * k, -r * .6, -r * .5 * k, -r * k); g.lineTo(r * .5 * k, -r * k); g.quadraticCurveTo(r * .16 * k, -r * .6, r * .1 * k, 0); g.fill(); g.restore(); }
  }
}
function fabric(base, ribs, mark, at, camo) {
  return canvas(2048, 384, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    camo?.(g, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,240,210'},.025)`; g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 2); }
    if (mark) for (const x of at) mark(g, x * w, h * .5, h * .38);
    for (let i = 0; i <= ribs; i++) { const x = i / ribs * w; g.fillStyle = 'rgba(0,0,0,.17)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,245,220,.16)'; g.fillRect(x + 3, 0, 4, h); }
    g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, h * .16, w, 4); g.fillRect(0, h * .68, w, 4);
  });
}
// A thin cambered wing with rounded tips. side: 0 both, or +1/-1 for one half
function wing({ span, chord, x = 0, y, z, dih = 0, map, under, side = 0, tip = .3, rake = 0 }) {
  const N = 44, M = 10, g = new THREE.Group();
  for (const face of [1, -1]) {
    const p = [], uv = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const u = side ? (i / N) : (i / N * 2 - 1), s = (side || 1) * u, a = Math.abs(u), k = a > 1 - tip ? Math.sqrt(Math.max(.02, 1 - ((a - 1 + tip) / tip) ** 2)) : 1;
      for (let j = 0; j <= M; j++) {
        const c = j / M, camber = .055 * Math.sin(Math.PI * Math.pow(c, .7)) + face * .018 * Math.sqrt(c) * (1 - c) * 3 + (1 - Math.abs(Math.cos(i / N * Math.PI * 22))) * -.006;
        p.push(x + s * span / 2, y + a * dih * span / 2 + camber * chord, z - chord / 2 + chord * (.45 + (c - .45) * k) + rake * a); uv.push((s + 1) / 2, 1 - c);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1, f = face * (side || 1) > 0; ix.push(...(f ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: face > 0 ? map : under, roughness: .62, side: THREE.DoubleSide, emissiveMap: face > 0 ? map : under, emissive: 0xffffff, emissiveIntensity: face > 0 ? .02 : .16 })); // light glows through doped linen
    m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}
// Fuselage from cross-sections: [z, half width, top, bottom, squareness]
function loft(rows, material, n = 28) {
  const p = [], uv = [], ix = [];
  rows.forEach(([z, w, t, b, sq], i) => { for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / sq), cy = (t + b) / 2; p.push(w * f(s), cy + (t - b) / 2 * f(c), z); uv.push(i / (rows.length - 1), j / n); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}
function rod(a, b, r, material, flat = 1) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), material); m.scale.x = flat; m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; return m; }
function wires(list) { const g = new THREE.BufferGeometry().setFromPoints(list.flat()); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x35332e, transparent: true, opacity: .75 })); }
function flat(points, y, material, vertical = false) {
  const s = new THREE.Shape(points.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false }), m = new THREE.Mesh(g, material);
  if (vertical) { m.rotation.y = -Math.PI / 2; m.position.x = .017; } else { m.rotation.x = Math.PI / 2; m.position.y = y; } m.castShadow = true; return m;
}
const curve = (pts, n = 40) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(p => [p.x, p.y]);
function wheel(x, y, z) { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(.3, .055, 10, 28), mat(0x3a3834, .95)), d = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .05, 24), mat(0xb9ac8b)); d.rotation.x = Math.PI / 2; g.add(t, d); g.rotation.y = Math.PI / 2; g.position.set(x, y, z); return g; }
function gun(x, y, z) { const m = mat(0x4a4f55, .5, .45), g = new THREE.Group(), j = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .72, 14), m); j.rotation.x = Math.PI / 2; j.position.z = -.62; const b = new THREE.Mesh(new THREE.BoxGeometry(.085, .13, .42), m), h = new THREE.Mesh(new THREE.BoxGeometry(.03, .05, .09), mat(0x6d5232)); h.position.set(.06, .03, .1); const mz = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .12, 10), m); mz.rotation.x = Math.PI / 2; mz.position.z = -1.03; g.add(j, b, h, mz); g.position.set(x, y, z); return g; }
function airman(coat, y, z) { const g = new THREE.Group(), h = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 14), mat(0x4b3323, .7)), f = new THREE.Mesh(new THREE.SphereGeometry(.1, 14, 10), mat(0xc99b7b)); f.position.set(0, -.02, -.055); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.19, .2, 6, 14), mat(coat, .9)); b.position.y = -.34; const go = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .04), mat(0x1d1d1d, .2, .3)); go.position.set(0, .015, -.135); g.add(h, f, b, go); g.position.set(0, y, z); return g; }
function dial(g, x, y, r, frac, label, n) { g.fillStyle = '#b08a45'; g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.fill(); g.fillStyle = '#141210'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#efe5cb'; g.font = `600 ${r * .26}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= n.length - 1; i++) { const a = -2.3 + 4.6 * i / (n.length - 1); g.lineWidth = r * .05; g.beginPath(); g.moveTo(x + Math.sin(a) * r * .8, y - Math.cos(a) * r * .8); g.lineTo(x + Math.sin(a) * r * .94, y - Math.cos(a) * r * .94); g.stroke(); g.fillText(n[i], x + Math.sin(a) * r * .6, y - Math.cos(a) * r * .6); } g.font = `500 ${r * .19}px sans-serif`; g.fillText(label, x, y + r * .36); const a = -2.3 + 4.6 * Math.min(1.05, Math.max(0, frac)); g.lineWidth = r * .08; g.beginPath(); g.moveTo(x - Math.sin(a) * r * .15, y + Math.cos(a) * r * .15); g.lineTo(x + Math.sin(a) * r * .72, y - Math.cos(a) * r * .72); g.stroke(); }

export function buildAircraft(type) {
  const g = new THREE.Group(), camel = type === 'camel', wood = mat(0x9a6a38, .5), steel = mat(0x8e9295, .35, .8), body = new THREE.Group(); g.add(body);
  const linen = '#cdbf98', olive = '#5b5132';
  const lozenge = (a) => (c, w, h) => { const col = a; for (let i = 0; i < 3; i++) { c.fillStyle = col[i % col.length]; const x = w * (i / 3); c.beginPath(); c.moveTo(x - 60, 0); c.lineTo(x + w / 3 + 60, 0); c.lineTo(x + w / 3 - 60, h); c.lineTo(x - 180, h); c.fill(); } };
  const top = camel ? fabric(olive, 30, roundel, [.11, .89]) : fabric('#4d5f43', 32, cross, [.1, .9], lozenge(['#4e6042', '#6d5a6e', '#4e6042']));
  const bot = camel ? fabric(linen, 30, roundel, [.11, .89]) : fabric('#a9c0c4', 32, cross, [.1, .9]);
  const lowT = camel ? fabric(olive, 30) : fabric('#4d5f43', 32, null, [], lozenge(['#6d5a6e', '#4e6042', '#6d5a6e']));
  const lowB = camel ? fabric(linen, 30, roundel, [.11, .89]) : fabric('#a9c0c4', 32, cross, [.12, .88]);
  let lowers = [], spin = new THREE.Group(), eye, dashAt;
  if (camel) {
    const cloth = new THREE.MeshStandardMaterial({ roughness: .8, map: canvas(1024, 512, (c, w, h) => { c.fillStyle = '#655a39'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(0,0,0,.03)'; c.fillRect(Math.random() * w, Math.random() * h, 60, 2); } for (const y of [.25, .75]) roundel(c, w * .64, h * y, 62); c.fillStyle = '#e9e2cf'; for (const y of [.25, .75]) c.fillRect(w * .745, h * (y - .1), 16, h * .2); }) });
    body.add(loft([[-1.28, .43, .4, -.46, 2], [-.75, .44, .46, -.46, 2.2], [-.55, .43, .56, -.46, 2.6], [.05, .4, .6, -.46, 3], [.2, .4, .42, -.46, 3.4], [1.0, .37, .42, -.44, 3.6], [1.18, .36, .5, -.42, 3], [2.4, .24, .32, -.3, 3.6], [3.95, .045, .16, -.12, 4]], cloth));
    const cowl = loft([[-1.72, .3, .28, -.34, 2], [-1.76, .4, .4, -.44, 2], [-1.68, .46, .46, -.5, 2], [-1.2, .47, .47, -.5, 2], [-.95, .45, .45, -.49, 2]], mat(0x9c9d99, .3, .75)); cowl.material.side = THREE.DoubleSide; body.add(cowl);
    const cyl = mat(0x4a4744, .5, .6); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .25, 10), cyl), a = i / 9 * Math.PI * 2; c.position.set(Math.sin(a) * .24, Math.cos(a) * .24, 0); c.rotation.z = -a; spin.add(c); } const hub = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .24, 18), cyl); hub.rotation.x = Math.PI / 2; spin.add(hub); spin.position.set(0, -.02, -1.55);
    const W = { map: top, under: bot }, Lw = { map: lowT, under: lowB };
    body.add(wing({ span: 8.53, chord: 1.37, y: 1.32, z: -.42, tip: .16, ...W }));
    for (const s of [-1, 1]) { const w = wing({ span: 8.53, chord: 1.37, y: -.28, z: .02, dih: .087, tip: .16, side: s, ...Lw }); lowers.push(w); body.add(w); }
    const st = []; for (const s of [-1, 1]) { for (const [a, b] of [[-.85, -.4], [.0, .45]]) { body.add(rod(V(s * 2.75, 1.34, a), V(s * 2.75, -.02, b), .035, wood, .45)); body.add(rod(V(s * .62, 1.34, a), V(s * .38, .4, b * .8 - .1), .03, wood, .5)); } st.push([V(s * .62, 1.32, -.85), V(s * 2.75, 0, -.4)], [V(s * .4, -.28, -.4), V(s * 2.75, 1.32, -.85)], [V(s * .43, -.28, -.35), V(s * 2.75, 1.32, -.8)], [V(s * .62, 1.32, 0), V(s * 2.75, 0, .45)], [V(s * .4, -.28, .45), V(s * 2.75, 1.32, 0)], [V(s * 2.75, 1.32, -.85), V(s * 2.75, 0, .45)], [V(s * 2.75, 0, -.4), V(s * 2.75, 1.32, 0)], [V(s * .1, .3, 1.2), V(s * .05, .65, 3.9)]); body.add(rod(V(s * .3, -.4, -.75), V(s * .65, -1.1, -.55), .03, wood, .6), rod(V(s * .3, -.4, .1), V(s * .65, -1.1, -.55), .03, wood, .6), wheel(s * .74, -1.12, -.55)); }
    body.add(wires(st), rod(V(-.7, -1.12, -.55), V(.7, -1.12, -.55), .03, steel));
    const cl = mat(0x655a39, .8), half = curve([[0, 2.95], [.6, 3.0], [1.15, 3.3], [1.28, 3.65], [1.2, 4.2], [.8, 4.45], [.12, 4.3]]); body.add(flat([...half, ...half.slice().reverse().map(p => [-p[0], p[1]])], .12, cl));
    body.add(flat(curve([[3.2, .15], [3.45, .5], [3.85, .62]]).concat([[3.85, .1]]), 0, cl, true));
    const rud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, vertexColors: true }), rg = flat(curve([[3.87, .62], [4.05, .86], [4.4, .82], [4.62, .45], [4.5, -.05], [4.1, -.25], [3.87, -.15]]), 0, rud, true), P = rg.geometry.attributes.position, cc = []; for (let i = 0; i < P.count; i++) { const c = new THREE.Color(P.getX(i) < 4.1 ? 0x22365f : P.getX(i) < 4.34 ? 0xece6d6 : 0xb3262a); cc.push(c.r, c.g, c.b); } rg.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); body.add(rg);
    body.add(gun(-.17, .66, -.15), gun(.17, .66, -.15), rod(V(0, .1, 3.7), V(0, -.42, 4.05), .025, wood));
    eye = V(0, .95, .84); dashAt = V(0, .585, .24);
  } else {
    const ply = new THREE.MeshStandardMaterial({ roughness: .38, map: canvas(1024, 512, (c, w, h) => { c.fillStyle = '#b98444'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(80,40,10,${Math.random() * .12})`; c.beginPath(); const y = Math.random() * h; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 14, w * .6, y - 14, w, y + 5); c.stroke(); } c.fillStyle = 'rgba(60,30,8,.35)'; for (const x of [.3, .5, .72]) c.fillRect(w * x, 0, 2, h); c.fillStyle = '#a8231f'; c.fillRect(w * .84, 0, w * .16, h); for (const y of [.25, .75]) cross(c, w * .66, h * y, 58); }) });
    body.add(loft([[-1.85, .3, .27, -.33, 2], [-1.5, .38, .42, -.44, 2], [-.7, .43, .5, -.52, 2.2], [.1, .43, .52, -.54, 2.3], [.22, .42, .4, -.54, 2.4], [1.02, .39, .4, -.5, 2.4], [1.2, .38, .56, -.48, 2.2], [2.4, .27, .36, -.3, 2.2], [4.3, .05, .16, -.06, 2.2]], ply));
    const sp = new THREE.Mesh(new THREE.SphereGeometry(.3, 24, 16, 0, 7, 0, Math.PI / 2), mat(0xa8231f, .35)); sp.rotation.x = -Math.PI / 2; sp.scale.set(1, 1.35, 1); spin.add(sp); spin.position.set(0, -.03, -1.86);
    const eng = mat(0x34322f, .5, .6); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .3, 12), eng); c.position.set(0, .56, -1.55 + i * .19); body.add(c); } body.add(rod(V(.2, .48, -1.5), V(.42, .42, -.3), .05, mat(0x5a4234, .8, .3)));
    body.add(wing({ span: 9.05, chord: 1.5, y: 1.12, z: -.62, tip: .2, rake: .12, map: top, under: bot }));
    for (const s of [-1, 1]) { const w = wing({ span: 8.73, chord: 1.02, y: -.42, z: -.28, dih: .04, tip: .22, side: s, map: lowT, under: lowB }); lowers.push(w); body.add(w); }
    const st = []; for (const s of [-1, 1]) { body.add(rod(V(s * 2.85, 1.15, -1.1), V(s * 2.8, -.3, -.36), .032, steel, .6), rod(V(s * 2.85, 1.15, -.15), V(s * 2.8, -.3, -.36), .032, steel, .6), rod(V(s * .5, 1.14, -1.1), V(s * .36, .35, -1.0), .025, steel), rod(V(s * .5, 1.14, -.2), V(s * .36, .35, -1.0), .025, steel), rod(V(s * .5, 1.14, -.2), V(s * .38, .4, -.1), .025, steel)); st.push([V(s * .5, 1.14, -1.1), V(s * 2.8, -.3, -.4)], [V(s * .4, -.42, -.5), V(s * 2.85, 1.14, -1.1)], [V(s * .4, -.42, -.2), V(s * 2.85, 1.14, -.15)]); body.add(rod(V(s * .3, -.42, -1.0), V(s * .7, -1.2, -.8), .032, steel, .6), rod(V(s * .3, -.48, -.1), V(s * .7, -1.2, -.8), .032, steel, .6), wheel(s * .8, -1.22, -.8)); }
    body.add(wires(st), rod(V(-.75, -1.22, -.8), V(.75, -1.22, -.8), .03, steel));
    const cl = mat(0x5a6b4c, .7), half = curve([[0, 3.0], [.5, 3.15], [1.25, 3.55], [1.55, 4.0], [1.35, 4.5], [.7, 4.8], [.1, 4.7]]); body.add(flat([...half, ...half.slice().reverse().map(p => [-p[0], p[1]])], .1, cl));
    body.add(flat(curve([[3.15, .2], [3.6, .55], [4.15, .78], [4.65, .72], [4.9, .35], [4.75, -.1], [4.3, -.3], [3.9, -.4], [3.6, -.15]]), 0, mat(0xa8231f, .5), true));
    body.add(gun(-.2, .62, -.12), gun(.2, .62, -.12)); eye = V(0, .95, .86); dashAt = V(0, .575, .28);
  }
  const blade = mat(0x7a4a22, .35), prop = new THREE.Group(); for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.17, 1.24, .035), blade); b.position.y = .62; const h = new THREE.Group(); h.add(b); h.rotation.z = s; b.rotation.y = .4; prop.add(h); }
  prop.position.z = camel ? -.33 : -.12; spin.add(prop);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.28, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvas(256, 256, c => { const r = c.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, 'rgba(70,46,24,.5)'); r.addColorStop(.6, 'rgba(70,46,24,.13)'); r.addColorStop(.95, 'rgba(200,170,90,.16)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 256, 256); }) })); disc.position.set(0, spin.position.y, spin.position.z + prop.position.z); g.add(spin, disc);
  const man = airman(camel ? 0x4a3524 : 0x2f3230, .86, .86); g.add(man);
  // cockpit panel
  const dc = document.createElement('canvas'); dc.width = 768; dc.height = 320; const panel = new THREE.CanvasTexture(dc); panel.colorSpace = THREE.SRGBColorSpace;
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(.6, .25), new THREE.MeshStandardMaterial({ map: panel, roughness: .5, emissiveMap: panel, emissive: 0xffffff, emissiveIntensity: .35 })); dash.position.copy(dashAt); dash.rotation.x = -.35; g.add(dash);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.055, .003, 8, 32), mat(0x111111, .4, .7)), ring2 = ring.clone(); ring2.scale.setScalar(.35); ring.position.set(0, .86, -.3); ring2.position.copy(ring.position); const bead = new THREE.Mesh(new THREE.SphereGeometry(.007), mat(0x111111)); bead.position.set(0, .853, -.95); g.add(ring, ring2, bead, rod(V(0, .6, -.95), V(0, .853, -.95), .003, steel), rod(V(0, .6, -.3), V(0, .805, -.3), .004, steel));
  const update = (ac, dt, full) => {
    spin.rotation.z -= (ac.type === 'camel' ? 1 : 1) * Math.min(ac.rpm / 60 * 6.283 * dt, 2.1); const fast = ac.rpm > 350; prop.visible = !fast || !full; disc.visible = fast;
    lowers.forEach((w, i) => w.visible = !(ac.broken && (i ? 1 : -1) === ac.broken));
    if (full) { const c = dc.getContext('2d'); c.fillStyle = '#6e4524'; c.fillRect(0, 0, 768, 320); c.fillStyle = 'rgba(30,14,4,.18)'; for (let i = 0; i < 20; i++) c.fillRect(0, i * 17, 768, 5); dial(c, 130, 150, 108, (ac.speed * 3.6 - 40) / 240, 'km/h', ['40', '80', '120', '160', '200', '240', '280']); dial(c, 384, 150, 108, ac.alt / 3000, 'metres', ['0', '500', '1000', '1500', '2000', '2500', '3000']); dial(c, 638, 150, 108, ac.rpm / 1600, 'rpm', ['0', '4', '8', '12', '16']); panel.needsUpdate = true; }
  };
  return { group: g, update, eye, man, lowers };
}
export function brokenWing(type) { const c = type === 'camel'; const t = fabric(c ? '#5b5132' : '#4d5f43', 14), g = wing({ span: 8, chord: c ? 1.3 : 1, y: 0, z: 0, side: 1, map: t, under: t }); g.children.forEach(m => m.geometry.translate(-2, 0, 0)); return g; }

// ---------- country ----------
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const SIZE = 14000;
const front = n => 300 + 420 * Math.sin(n / 2100) + 160 * Math.sin(n / 700);          // east coordinate of no man's land
export const height = (n, e) => { const r = Math.exp(-(((e - 2300 - 500 * Math.sin(n / 2600)) / 1100) ** 2)) * 48; return 6 + r + noise(n / 900, e / 900) * 16 + noise(n / 260, e / 260) * 4; };
export function buildCountry(scene, low) {
  const px = low ? 2048 : 4096, k = px / SIZE, r = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const at = (n, e) => [(e + SIZE / 2) * k, (SIZE / 2 - n) * k], trees = [], houses = [];
  const map = canvas(px, px, g => {
    g.fillStyle = '#7f8a4d'; g.fillRect(0, 0, px, px);
    const cols = ['#8c9450', '#b7a765', '#6f7f42', '#a39a5c', '#87663f', '#5f7440', '#c3b274', '#7a8749', '#997a4c'];
    for (let i = 0; i < 2600; i++) { const n = (r() - .5) * SIZE, e = (r() - .5) * SIZE, w = 130 + r() * 260, h = 90 + r() * 170, a = Math.round(noise(n / 1500, e / 1500) * 6) * .35, [x, y] = at(n, e); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(-w * k / 2, -h * k / 2, w * k, h * k); g.fillStyle = 'rgba(40,40,10,.1)'; for (let j = -h / 2; j < h / 2; j += 9) g.fillRect(-w * k / 2, j * k, w * k, 1); g.strokeStyle = '#46562f'; g.lineWidth = 1.6; g.strokeRect(-w * k / 2, -h * k / 2, w * k, h * k); g.restore(); if (Math.abs(e - front(n)) > 900) for (let j = 0; j < 4; j++) { const q = (r() - .5) * w, s = r() < .5 ? h / 2 : -h / 2; trees.push([n - (q * Math.sin(a) + s * Math.cos(a)), e + q * Math.cos(a) - s * Math.sin(a), 5 + r() * 6]); } }
    for (let i = 0; i < 26; i++) { let n = (r() - .5) * SIZE * .95, e = (r() - .5) * SIZE * .95; if (Math.abs(e - front(n)) < 1100) e += 2200; const R = 110 + r() * 190; g.fillStyle = '#3c4f2c'; for (let j = 0; j < 26; j++) { const [x, y] = at(n + (r() - .5) * R * 2, e + (r() - .5) * R * 2); g.beginPath(); g.arc(x, y, R * .4 * k, 0, 7); g.fill(); } for (let j = 0; j < 120; j++) trees.push([n + (r() - .5) * R * 2.2, e + (r() - .5) * R * 2.2, 8 + r() * 7]); }
    const line = (f, w, c, a = 1) => { g.strokeStyle = c; g.lineWidth = Math.max(1, w * k); g.globalAlpha = a; g.beginPath(); for (let n = -SIZE / 2; n <= SIZE / 2; n += 40) { const [x, y] = at(n, f(n)); n === -SIZE / 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.globalAlpha = 1; };
    for (const [c, m, f] of [[-3600, 900, 1900], [4300, 700, 1500]]) line(n => c + m * Math.sin(n / f), 34, '#7b8d8a');
    const towns = []; for (let i = 0; i < 16; i++) { const n = -6200 + 800 * i + r() * 300, e = (i % 2 ? 1 : -1) * (1900 + r() * 3600); towns.push([n, e]); }
    g.strokeStyle = '#cbbd95'; g.lineWidth = 7 * k; for (let i = 2; i < towns.length; i++) { const [a, b] = [towns[i], towns[i - 2]]; g.beginPath(); g.moveTo(...at(...a)); g.lineTo(...at(...b)); g.stroke(); const L = Math.hypot(a[0] - b[0], a[1] - b[1]); for (let s = 0; s < L; s += 38) for (const o of [-9, 9]) { const f = s / L, x = (a[1] - b[1]) / L, y = -(a[0] - b[0]) / L; trees.push([a[0] + (b[0] - a[0]) * f + x * o, a[1] + (b[1] - a[1]) * f + y * o, 13 + r() * 4]); } }
    for (const [n, e] of towns) for (let j = 0; j < 34; j++) { const a = r() * 6.3, R = 25 + r() * 190; houses.push([n + Math.cos(a) * R, e + Math.sin(a) * R, r() * 3.14, j === 0]); const [x, y] = at(n + Math.cos(a) * R, e + Math.sin(a) * R); g.fillStyle = 'rgba(150,132,98,.5)'; g.fillRect(x - 4, y - 4, 9, 9); }
    for (const [w, a] of [[1700, .2], [1250, .4], [800, .65], [480, .8]]) line(front, w, '#6b5940', a);
    for (let i = 0; i < 26000; i++) { const n = (r() - .5) * SIZE, o = (r() + r() + r() - 1.5) * 760, [x, y] = at(n, front(n) + o), R = (2 + r() * r() * 9) * k + .5; g.fillStyle = 'rgba(38,29,18,.55)'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = r() < .4 ? 'rgba(120,130,125,.6)' : 'rgba(168,146,108,.5)'; g.beginPath(); g.arc(x - R * .3, y - R * .3, R * .55, 0, 7); g.fill(); }
    for (const o of [-330, -240, -130, 130, 230, 340]) { g.strokeStyle = '#2f2517'; g.lineWidth = Math.max(1.4, 4 * k); g.beginPath(); let f = 1; for (let n = -SIZE / 2; n < SIZE / 2; n += 26) { f = -f; const [x, y] = at(n, front(n) + o + f * 7); n === -SIZE / 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    const [ax, ay] = at(-600, -2700); g.fillStyle = '#97a160'; g.fillRect(ax - 260 * k, ay - 230 * k, 520 * k, 460 * k);
  });
  const N = 180, geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(-p.getZ(i), p.getX(i))); geo.computeVertexNormals();
  const grain = canvas(256, 256, (g) => { for (let i = 0; i < 9000; i++) { const v = 110 + Math.random() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); } }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1 }); m.onBeforeCompile = s => { s.uniforms.grain = { value: grain }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D grain;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n float gr = texture2D(grain, vMapUv * 320.).r * .6 + texture2D(grain, vMapUv * 61.).r * .4; diffuseColor.rgb *= .55 + gr * .95;'); };
  const land = new THREE.Mesh(geo, m); land.receiveShadow = true; scene.add(land);
  const skirt = new THREE.Mesh(new THREE.RingGeometry(SIZE * .49, 60000, 48), new THREE.MeshStandardMaterial({ color: 0x838a55, roughness: 1 })); skirt.rotation.x = -Math.PI / 2; skirt.position.y = 2; scene.add(skirt);
  const O = new THREE.Object3D(), inst = (geom, material, list, put) => { const I = new THREE.InstancedMesh(geom, material, list.length); list.forEach((t, i) => { put(O, t); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, new THREE.Color().setHSL(.2 + r() * .07, .28 + r() * .15, .2 + r() * .1)); }); scene.add(I); return I; };
  const T = trees.filter(([n, e]) => Math.abs(n) < SIZE / 2 && Math.abs(e) < SIZE / 2 && Math.abs(e - front(n)) > 600), list = low ? T.filter((_, i) => i % 3 === 0) : T;
  const leaf = new THREE.IcosahedronGeometry(.5, 1); inst(leaf, new THREE.MeshStandardMaterial({ roughness: 1 }), list, (o, [n, e, h]) => { o.position.set(e, height(n, e) + h * .5, -n); o.scale.set(h * (h > 12 ? .38 : .75), h, h * (h > 12 ? .38 : .75)); o.rotation.set(0, r() * 6, 0); });
  const wall = new THREE.BoxGeometry(1, 1, 1), roof = new THREE.CylinderGeometry(.001, .72, 1, 4); roof.rotateY(Math.PI / 4); const fix = (I, c) => { for (let i = 0; i < I.count; i++) I.setColorAt(i, new THREE.Color(c[i % c.length])); };
  fix(inst(wall, new THREE.MeshStandardMaterial({ roughness: .95 }), houses, (o, [n, e, a, ch]) => { o.position.set(e, height(n, e) + (ch ? 7 : 2.5), -n); o.rotation.set(0, a, 0); o.scale.set(ch ? 8 : 8, ch ? 15 : 6, ch ? 8 : 13); }), [0xb59a7c, 0xa8765a, 0xc9b698, 0x9a6b50]);
  fix(inst(roof, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), houses, (o, [n, e, a, ch]) => { o.position.set(e, height(n, e) + (ch ? 23 : 7.8), -n); o.rotation.set(0, a, 0); o.scale.set(9.4, ch ? 17 : 5, ch ? 9.4 : 14.4); }), [0x8a4533, 0x5c5653, 0x9b5139]);
  // tented hangars on the airfield
  const tent = new THREE.CylinderGeometry(9, 9, 24, 3, 1); tent.rotateX(Math.PI / 2); tent.rotateZ(Math.PI / 2 * 0); for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(tent, mat(0xb9a67c, .95)); h.scale.y = .8; h.position.set(-2930, height(-600 + i * 40, -2930) + 3, 560 + i * 44 - 60); h.rotation.y = Math.PI / 2; scene.add(h); }
}
export function buildSky(scene, sun) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(45000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: sun } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=max(n.y,0.);float a=max(dot(n,normalize(s)),0.);vec3 c=mix(vec3(.93,.76,.55),vec3(.55,.71,.8),smoothstep(0.,.16,h));c=mix(c,vec3(.13,.33,.56),smoothstep(.1,.85,h));c+=vec3(1.,.62,.28)*pow(a,7.)*.32+vec3(1.,.9,.7)*pow(a,900.)*3.;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -2; scene.add(sky);
  const puff = canvas(256, 256, g => { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.3, R = Math.random() * 62, x = 128 + Math.cos(a) * R * 1.2, y = 136 + Math.sin(a) * R * .7, q = 20 + Math.random() * 36, c = g.createRadialGradient(x, y, 0, x, y, q), w = y > 145 ? '206,196,196' : '255,247,232'; c.addColorStop(0, `rgba(${w},.3)`); c.addColorStop(1, `rgba(${w},0)`); g.fillStyle = c; g.fillRect(0, 0, 256, 256); } });
  const M = [0, 1, 2].map(i => new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: .8, rotation: i * .25 - .2 }));
  for (let i = 0; i < 60; i++) { const x = (hash(i, 1) - .5) * 17000, z = (hash(i, 2) - .5) * 17000, y = 1650 + hash(i, 3) * 500, S = 260 + hash(i, 4) * 420; for (let j = 0; j < 6; j++) { const s = new THREE.Sprite(M[j % 3]); s.position.set(x + (hash(i, j + 9) - .5) * S * 2.1, y + (hash(j, i) - .3) * S * .3, z + (hash(i + 3, j) - .5) * S * 1.2); s.scale.set(S * 1.5, S, 1); scene.add(s); } }
  return sky;
}
export const smokePuff = () => canvas(128, 128, g => { const c = g.createRadialGradient(64, 64, 4, 64, 64, 62); c.addColorStop(0, 'rgba(255,255,255,.75)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); });
