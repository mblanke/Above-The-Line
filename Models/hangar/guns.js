// The machine guns of 1914 to 1918 and what holds them. Built from published lengths; see Models/GUNS.md for what is estimated.
// Gun frame, metres: the bore runs along -Z (muzzle forward), +Y up, +X the gunner's right, origin where the bore crosses the middle of the receiver.
import * as THREE from 'three';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// Blued steel that has been handled: mottled, scratched, and worn paler in patches
let worn = null; export function wornSteel() {
  if (worn) return worn; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#3b4047'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { const x = R() * N, y = R() * N, r = 12 + R() * 60, k = R(), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, k < .5 ? 'rgba(24,27,34,.28)' : k < .85 ? 'rgba(92,98,106,.2)' : 'rgba(96,78,60,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; for (const X of [-N, 0, N]) for (const Y of [-N, 0, N]) g.setTransform(1, 0, 0, 1, X, Y), g.fillRect(x - r, y - r, r * 2, r * 2); } g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 420; i++) { const x = R() * N, y = R() * N, a = R() < .7 ? (R() - .5) * .3 : R() * 6, l = 4 + R() ** 3 * 90; g.strokeStyle = `rgba(${R() < .8 ? '168,174,180' : '20,20,22'},${.08 + R() * .3})`; g.lineWidth = .4 + R() * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '190,194,198' : '15,14,13'},${R() * .35})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); }
  worn = new THREE.CanvasTexture(c); worn.wrapS = worn.wrapT = THREE.RepeatWrapping; worn.colorSpace = THREE.SRGBColorSpace; worn.anisotropy = 8; return worn;
}
// lay a texture on by position, 0.3 m to the repeat, looking from the side the surface faces
export function planar(g) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const X = Math.abs(b.x), Y = Math.abs(b.y), Z = Math.abs(b.z); for (let k = i; k < i + 3; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); uv[k * 2] = (Z > X && Z > Y ? x : z) * 3.3; uv[k * 2 + 1] = (Y > X && Y > Z ? x : y) * 3.3 + .37; } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }

// ---------- shapes ----------
const tube = (r, z0, z1, { x = 0, y = 0, r2 = r, n = 14, open = false } = {}) => { const g = new THREE.CylinderGeometry(r2, r, Math.abs(z1 - z0), n, 1, open); g.rotateX(-Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g; };   // r at z0, r2 at z1 (forward)
const pin = (r, x0, x1, y, z, n = 12) => { const g = new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), n); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y, z); return g; };
const post = (r, y0, y1, x, z, n = 10) => { const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), n); g.translate(x, (y0 + y1) / 2, z); return g; };
const bar = (a, b, r, n = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); return g; };
const hoop = (r, t, n = 24, m = 6, arc = TAU) => new THREE.TorusGeometry(r, t, m, n, arc);
// a block with its long edges broken, so that the light catches them: x0..x1, y0..y1, z0..z1
function block(x0, x1, y0, y1, z0, z1, c = .004) {
  const s = new THREE.Shape([[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return g;
}
// a side plate cut to an outline of [z, y] points, between x0 and x1
function plate(pts, x0, x1) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g; }
// a beam of w by h along [z, y] points, standing square to its own curve
function beam(pts, w, h, off = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map(([z, y]) => V3(0, y, z))), n = 26, p = [], ix = [];
  for (let i = 0; i <= n; i++) { const a = c.getPoint(i / n), t = c.getTangent(i / n), u = V3(0, t.z, -t.y); if (u.y < 0) u.negate(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(sx * w / 2, a.y + u.y * (off + sy * h / 2), a.z + u.z * (off + sy * h / 2)); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } ix.push(0, 2, 1, 0, 3, 2, n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); return q;
}
// The pierced casing round an air-cooled barrel: real holes, with the metal's thickness showing at their edges
function casing(r, z0, z1, { round = 14, along = 5, wide = .5, long = .74, back = .03, front = .03, stagger = false, lip = 0 }) {
  const out = [tube(r, z0, z0 - back, { n: round * 2, open: true }), tube(r, z1 + front, z1, { n: round * 2, open: true })], a0 = z0 - back, L = (a0 - (z1 + front)) / along, W = TAU / round, d = .0022, pos = [];
  for (let j = 0; j < along; j++) for (let i = 0; i < round; i++) {
    const w = W * wide / 2, l = L * long / 2, e = Math.min(l * .9, w * r), hole = []; for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let k = 0; k <= 2; k++) { const t = (sx * sy > 0 ? k : 2 - k) / 2 * Math.PI / 2; hole.push([sx * w * Math.cos(t), sy * (l - e + e * Math.sin(t))]); }
    const H = [...hole.slice(0, 3), ...hole.slice(3, 6), ...hole.slice(6, 9), ...hole.slice(9)], X = W / 2, Y = L / 2, rim = [[X, 0], [X, Y], [0, Y], [-X, Y], [-X, 0], [-X, -Y], [0, -Y], [X, -Y]].map(p => new THREE.Vector2(...p)), hv = H.map(p => new THREE.Vector2(...p)), all = [...rim, ...hv], f = THREE.ShapeUtils.triangulateShape(rim, [hv]);
    const turn = (i + (stagger && j % 2 ? .5 : 0)) * W, at = (p, R) => { const a = turn + p.x; return [Math.sin(a) * R, Math.cos(a) * R, a0 - (j + .5) * L - p.y]; };
    for (const t of f) for (const k of t) pos.push(...at(all[k], r));
    for (let k = 0; k < hv.length; k++) { const p = hv[k], q = hv[(k + 1) % hv.length], A = at(p, r + lip), B = at(q, r + lip), C = at(p, r - d), D = at(q, r - d); pos.push(...A, ...C, ...B, ...B, ...C, ...D); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < pos.length; i += 3) { const R = Math.hypot(pos[i], pos[i + 1]); if (Math.abs(N.getZ(i / 3)) < .01 && Math.abs(N.getX(i / 3) * pos[i] + N.getY(i / 3) * pos[i + 1]) > R * .9) N.setXYZ(i / 3, pos[i] / R, pos[i + 1] / R, 0); } out.push(g); return out;
}
const rivets = (list, x, r = .0032) => list.map(([z, y]) => pin(r, x - .0012, x + .0012, y, z, 6));
// One cartridge, pointing along -Z, its middle at the origin
function round(p, long = .078) { const L = long * .72; return [['brass', tube(.0059, L / 2, -L / 2, { n: 7, r2: .0052 }).translate(p.x, p.y, p.z + long * .14)], ['copper', tube(.0041, 0, -(long - L), { n: 6, r2: .0008 }).translate(p.x, p.y, p.z + long * .14 - L / 2)]]; }

// ---------- the guns ----------
// put(node, geometry, finish). Nodes: gun, and the parts that move: crank, drum, belt
const GUNS = {
  // LMG 08/15, "Spandau": 1.25 m over the muzzle booster, casing 92.5 mm across with 13 cm left solid at the breech and 5 cm at the muzzle
  spandau(put) {
    for (const g of casing(.0463, -.17, -.9, { round: 12, along: 7, wide: .5, long: .72, back: .13, front: .05 })) put('gun', g, 'blued');
    put('gun', tube(.0135, -.17, -.93), 'dark'); put('gun', tube(.0475, -.888, -.905, { n: 28 }), 'blued'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put('gun', tube(.006, -.904, -.9065, { x: Math.cos(a) * .033, y: Math.sin(a) * .033, n: 8 }), 'dark'); }
    put('gun', tube(.021, -.905, -.955), 'blued'); put('gun', tube(.02, -.955, -1.03, { r2: .032, open: true, n: 20 }), 'blued'); put('gun', tube(.0245, -.93, -.944, { n: 8 }), 'steel'); put('gun', hoop(.032, .0022, 20, 5).translate(0, 0, -1.03), 'steel');
    for (const x of [-1, 1]) put('gun', plate([[-.175, -.052], [-.175, .046], [.03, .046], [.05, .034], [.2, .034], [.2, -.1], [-.04, -.1], [-.07, -.062]], x > 0 ? .031 : -.036, x > 0 ? .036 : -.031), 'blued');
    put('gun', block(-.031, .031, -.095, .03, -.17, .198), 'blued'); put('gun', block(-.034, .034, .043, .056, -.1, .035, .005), 'blued'); put('gun', block(-.031, .031, .031, .044, .04, .196, .005), 'blued'); put('gun', pin(.0065, -.04, .04, .048, .037, 10), 'steel'); put('gun', block(-.012, .012, .055, .063, -.02, .02, .003), 'steel');
    put('gun', block(-.055, .055, -.012, .043, -.15, -.052, .006), 'blued'); put('gun', block(-.0555, .0555, .004, .026, -.142, -.06, .002), 'dark'); put('gun', pin(.013, -.058, .058, -.078, -.12), 'steel');                                              // feed block, trunnion
    put('gun', block(-.04, .04, -.108, .04, .198, .208), 'blued'); put('gun', block(-.012, .012, -.05, .02, .208, .218), 'steel'); put('gun', pin(.007, -.022, .022, .028, .214), 'steel'); for (const x of [-1, 1]) { put('gun', bar(V3(x * .03, -.085, .21), V3(x * .03, -.085, .228), .008), 'steel'); }
    put('gun', block(-.052, -.036, -.045, .005, -.13, .1, .007), 'blued'); put('gun', tube(.011, .1, .118, { x: -.044, y: -.02 }), 'steel');                                                                                            // fusee spring box
    put('gun', tube(.0165, -.14, -.21, { y: -.066, open: true }), 'blued'); put('gun', tube(.0145, -.15, -.206, { y: -.066 }), 'dark'); put('gun', block(-.02, .02, -.13, -.1, .03, .11), 'steel'); put('gun', bar(V3(0, -.115, .03), V3(0, -.13, -.17), .007), 'steel');   // case ejector tube; trigger motor for the synchroniser
    for (const s of [.0366, -.0366]) for (const g of rivets([[-.16, .034], [-.16, -.04], [-.03, .034], [-.03, -.088], [.03, -.088], [.09, -.088], [.15, -.088], [.19, -.06], [.19, .02], [.12, .024], [.06, .024]], s)) put('gun', g, 'steel');
    put('crank', pin(.012, 0, .02, 0, 0), 'steel'); put('crank', plate([[-.012, .012], [.02, .014], [.1, .005], [.104, -.006], [.02, -.014], [-.012, -.012]], .008, .015), 'steel'); put('crank', pin(.0085, .012, .052, 0, .098), 'steel'); put('crank', new THREE.SphereGeometry(.011, 10, 8).translate(.054, 0, .098), 'steel');
    return { crank: [.036, -.024, .05], swing: -.62, feed: [.056, .015, -.1], muzzle: [0, 0, -1.04], eject: { at: [0, -.066, -.22], v: [0, -1, -5] }, deck: -.11, long: .081 };
  },
  // Vickers Mk I for aircraft: 1.10 m, louvred casing in place of the water jacket
  vickers(put) {
    for (const g of casing(.0455, -.15, -.735, { round: 10, along: 9, wide: .34, long: .62, back: .03, front: .025, stagger: true, lip: .0024 })) put('gun', g, 'blued');
    put('gun', tube(.0135, -.15, -.77), 'dark'); put('gun', tube(.047, -.722, -.74, { n: 28 }), 'blued'); put('gun', tube(.022, -.74, -.785, { r2: .03 }), 'blued'); put('gun', tube(.03, -.785, -.835, { r2: .024, n: 18 }), 'blued'); put('gun', tube(.024, -.835, -.848, { r2: .016 }), 'steel'); put('gun', tube(.007, -.846, -.85), 'dark'); put('gun', hoop(.0305, .002, 20, 5).translate(0, 0, -.785), 'steel');
    for (const x of [-1, 1]) put('gun', plate([[-.155, -.06], [-.155, .044], [.2, .044], [.2, -.092], [-.1, -.092]], x > 0 ? .03 : -.034, x > 0 ? .034 : -.03), 'blued'); put('gun', block(-.03, .03, -.088, .04, -.15, .198), 'blued');
    put('gun', block(-.033, .033, .042, .054, -.045, .09, .006), 'blued'); put('gun', block(-.031, .031, .042, .05, .094, .198, .005), 'blued'); put('gun', pin(.0055, -.037, .037, .049, .092, 10), 'steel'); put('gun', block(-.008, .008, .05, .086, .1, .106, .002), 'steel'); put('gun', block(-.008, .008, .054, .059, -.02, .06, .002), 'steel');
    put('gun', block(-.053, .053, -.014, .042, -.142, -.05, .006), 'brass'); put('gun', block(-.0535, .0535, .003, .025, -.134, -.058, .002), 'dark'); put('gun', pin(.012, -.05, .05, -.074, -.125), 'steel');
    put('gun', block(-.037, .037, -.096, .042, .198, .207), 'blued'); for (const x of [-1, 1]) { put('gun', bar(V3(x * .032, .012, .205), V3(x * .032, .012, .25), .006), 'steel'); put('gun', post(.0125, -.055, .026, x * .032, .245, 12), 'walnut'); } put('gun', block(-.034, .034, .02, .028, .236, .254, .003), 'steel'); put('gun', block(-.014, .014, -.03, .012, .207, .216), 'steel');
    put('gun', block(-.05, -.034, -.042, .002, -.12, .12, .008), 'blued'); put('gun', tube(.02, -.12, -.135, { x: -.042, y: -.02, r2: .012 }), 'steel'); put('gun', block(-.018, .018, -.122, -.092, .04, .12), 'steel'); put('gun', bar(V3(0, -.108, .04), V3(0, -.125, -.16), .0065), 'steel');
    for (const s of [.0346, -.0346]) for (const g of rivets([[-.145, .034], [-.145, -.05], [-.09, -.082], [-.03, -.082], [.03, -.082], [.09, -.082], [.15, -.082], [.19, -.05], [.19, .03], [.13, .034], [.02, .034]], s)) put('gun', g, 'steel');
    put('crank', pin(.013, 0, .018, 0, 0), 'steel'); put('crank', plate([[-.075, .02], [-.06, .026], [.012, .013], [.012, -.013], [-.012, -.013], [-.07, .006]], .006, .013), 'steel'); put('crank', pin(.009, .01, .04, .015, -.066), 'steel'); put('crank', plate([[0, .01], [.055, -.012], [.055, -.024], [0, -.012]], .006, .012), 'steel');
    return { crank: [.034, -.016, .07], swing: .62, feed: [.054, .014, -.096], muzzle: [0, 0, -.86], eject: { at: [0, -.1, -.08], v: [0, -4, -1] }, deck: -.1, long: .077, light: 'alloy' };
  },
  // Lewis for aircraft, stripped of its cooling casing: 0.965 m, barrel 0.665 m, 97-round double drum
  lewis(put) {
    put('gun', tube(.0125, -.04, -.2, { n: 14 }), 'blued'); put('gun', tube(.0115, -.2, -.66, { r2: .0095, n: 14 }), 'blued'); put('gun', tube(.0135, -.655, -.705, { r2: .0155, n: 14 }), 'steel'); put('gun', tube(.005, -.703, -.7062), 'dark');
    put('gun', tube(.0105, -.05, -.575, { y: -.034 }), 'blued'); put('gun', block(-.012, .012, -.047, .013, -.59, -.553, .004), 'steel'); put('gun', pin(.0055, -.018, .018, -.034, -.572, 8), 'steel'); for (const z of [-.2, -.4]) put('gun', block(-.0135, .0135, -.046, .013, z - .009, z + .009, .005), 'blued'); put('gun', plate([[-.62, .009], [-.628, .044], [-.635, .044], [-.642, .009]], -.002, .002), 'steel');
    put('gun', block(-.024, .024, -.056, .026, -.075, .15, .006), 'blued'); put('gun', block(-.0245, .0245, -.03, -.012, -.05, .11, .001), 'dark'); put('gun', block(-.021, .021, .024, .034, -.06, .13, .004), 'blued'); put('gun', block(.0235, .03, -.004, .014, -.045, .035, .003), 'dark');
    put('gun', pin(.041, -.017, .017, -.08, .035, 22), 'blued'); put('gun', pin(.02, -.02, .02, -.08, .035, 14), 'steel'); put('gun', block(-.02, .02, -.075, -.045, .06, .15), 'blued');                                                                 // the case that holds the clock spring
    put('gun', post(.012, .03, .046, 0, .015, 14), 'steel'); put('gun', block(-.006, .006, .033, .06, .13, .145, .002), 'blued'); put('gun', plate([[.136, .055], [.128, .108], [.134, .112], [.144, .058]], -.011, -.007), 'steel'); put('gun', plate([[.136, .055], [.128, .108], [.134, .112], [.144, .058]], .007, .011), 'steel'); put('gun', bar(V3(-.011, .1, .131), V3(.011, .1, .131), .003), 'steel');
    put('gun', block(-.02, .02, -.05, .02, .15, .172), 'steel'); for (const y of [.012, -.066]) put('gun', bar(V3(0, y, .165), V3(0, y, .245), .0075), 'steel'); put('gun', post(.0145, -.074, .02, 0, .245, 14), 'walnut'); for (const y of [.022, -.076]) put('gun', new THREE.SphereGeometry(.0125, 10, 8).translate(0, y, .245), 'steel'); put('gun', plate([[.172, -.045], [.195, -.02], [.2, -.022], [.182, -.052]], -.003, .003), 'steel'); put('gun', bar(V3(0, -.066, .175), V3(0, -.05, .222), .003), 'steel');
    for (const s of [.0246, -.0246]) for (const g of rivets([[-.065, .014], [-.065, -.045], [.02, -.045], [.12, -.045], [.14, .012]], s)) put('gun', g, 'steel');
    // the drum: a steel pan with pressed ribs, open underneath, where the noses of the bottom layer show
    put('drum', new THREE.LatheGeometry([[.012, .086], [.05, .088], [.098, .086], [.106, .079], [.108, .07], [.108, .006], [.111, 0], [.1055, .001], [.1045, .07]].map(p => new THREE.Vector2(...p)), 36), 'blued'); for (let i = 0; i < 25; i++) { const a = i / 25 * TAU, rib = new THREE.CapsuleGeometry(.0042, .05, 2, 5); rib.translate(.1075, .036, 0); rib.rotateY(a); put('drum', rib, 'blued'); const top = new THREE.CapsuleGeometry(.0032, .03, 2, 5); top.rotateZ(Math.PI / 2); top.translate(.074, .0866, 0); top.rotateY(a); put('drum', top, 'blued'); for (const [f, g] of round(V3(0, 0, -.063))) { g.rotateY(a); g.translate(0, .009, 0); put('drum', g, f); } }
    put('drum', post(.022, .0, .094, 0, 0, 18), 'steel'); put('drum', post(.012, .094, .102, 0, 0, 12), 'steel'); put('drum', hoop(.034, .0055, 16, 6, Math.PI).scale(1, .8, 2.2).translate(0, .088, 0), 'leather'); put('drum', new THREE.CircleGeometry(.104, 30).rotateX(Math.PI / 2).translate(0, .02, 0), 'dark');
    return { drum: [0, .042, .015], step: TAU / 25, muzzle: [0, 0, -.72], eject: { at: [.03, .005, 0], v: [5, 1, 0] }, deck: -.06, long: .077, grip: .245 };
  },
  // Parabellum LMG 14: 1.22 m, barrel 0.70 m, its belt wound on a spool at the side
  parabellum(put) {
    for (const g of casing(.0345, -.14, -.8, { round: 10, along: 8, wide: .5, long: .74, back: .035, front: .03 })) put('gun', g, 'blued'); put('gun', tube(.011, -.14, -.835), 'dark'); put('gun', tube(.0355, -.79, -.803, { n: 24 }), 'blued'); put('gun', tube(.016, -.803, -.84, { r2: .02 }), 'steel'); put('gun', tube(.006, -.838, -.8415), 'dark'); put('gun', plate([[-.755, .034], [-.762, .072], [-.77, .072], [-.778, .034]], -.002, .002), 'steel');
    for (const x of [-1, 1]) put('gun', plate([[-.145, -.036], [-.145, .038], [.175, .038], [.175, -.07], [-.02, -.07], [-.05, -.045]], x > 0 ? .022 : -.026, x > 0 ? .026 : -.022), 'blued'); put('gun', block(-.022, .022, -.066, .034, -.14, .172), 'blued'); put('gun', block(-.024, .024, .036, .046, -.06, .16, .005), 'blued'); put('gun', pin(.005, -.03, .03, .043, -.063, 8), 'steel');
    put('gun', block(-.034, .046, -.012, .034, -.13, -.055, .005), 'blued'); put('gun', block(-.0345, .0465, .002, .022, -.122, -.062, .002), 'dark'); put('gun', plate([[.06, .046], [.06, .058], [.12, .066], [.125, .046]], -.009, .009), 'steel'); put('gun', plate([[.108, .06], [.112, .084], [.118, .084], [.12, .06]], -.009, .009), 'steel');
    put('gun', plate([[.168, .02], [.23, -.004], [.36, .008], [.385, .0], [.385, -.12], [.372, -.128], [.24, -.066], [.168, -.062]], -.018, .018), 'walnut'); put('gun', plate([[.383, .002], [.391, .002], [.391, -.122], [.383, -.126]], -.0185, .0185), 'steel'); put('gun', plate([[.105, -.066], [.155, -.066], [.185, -.155], [.15, -.166]], -.014, .014), 'walnut'); put('gun', hoop(.026, .003, 16, 5, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI).translate(0, -.068, .075), 'steel'); put('gun', plate([[.068, -.07], [.076, -.07], [.07, -.092], [.064, -.09]], -.003, .003), 'steel');
    for (const s of [.0266, -.0266]) for (const g of rivets([[-.135, .028], [-.135, -.026], [.0, -.06], [.08, -.06], [.16, -.06], [.165, .028], [.05, .028]], s)) put('gun', g, 'steel');
    put('drum', pin(.115, -.03, -.026, 0, 0, 34), 'alloy'); put('drum', pin(.115, .026, .03, 0, 0, 34), 'alloy'); put('drum', pin(.094, -.026, .026, 0, 0, 30), 'canvas'); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (const [f, g] of round(V3(0, .1, 0))) { g.rotateY(Math.PI / 2); g.rotateX(a); put('drum', g.scale(.62, 1, 1), f); } } put('drum', pin(.018, -.034, .036, 0, 0, 12), 'steel'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; put('drum', pin(.014, .0295, .0305, Math.sin(a) * .066, Math.cos(a) * .066, 12), 'dark'); } put('gun', bar(V3(.03, -.03, -.095), V3(.075, -.075, -.095), .006), 'steel'); put('gun', plate([[-.125, .022], [-.065, .022], [-.065, .016], [-.125, .016]], .046, .09), 'canvas');
    put('crank', pin(.009, 0, .014, 0, 0, 10), 'steel'); put('crank', plate([[-.01, .008], [.06, .004], [.06, -.006], [-.01, -.008]], .005, .011), 'steel'); put('crank', pin(.007, .008, .034, 0, .055, 10), 'steel');
    return { crank: [.026, -.018, .03], swing: -.6, drum: [.09, -.07, -.095], step: -.075, axis: 'x', muzzle: [0, 0, -.85], eject: { at: [0, -.05, -.15], v: [0, -2, -3] }, deck: -.07, long: .081, grip: .17 };
  },
  // Schwarzlose M.7/12: 0.945 m, barrel 0.53 m
  schwarzlose(put) {
    for (const g of casing(.0445, -.12, -.56, { round: 10, along: 5, wide: .5, long: .74, back: .03, front: .03 })) put('gun', g, 'blued'); put('gun', tube(.0125, -.12, -.6), 'dark'); put('gun', tube(.046, -.55, -.565, { n: 26 }), 'blued'); put('gun', tube(.017, -.565, -.59), 'blued'); put('gun', tube(.018, -.59, -.655, { r2: .036, open: true, n: 18 }), 'blued');
    put('gun', block(-.04, .04, -.09, .05, -.125, .22, .008), 'blued'); put('gun', block(-.036, .036, .05, .066, -.04, .15, .008), 'blued'); put('gun', block(-.06, .055, -.06, .02, -.1, -.01, .007), 'blued'); put('gun', block(-.0605, .0555, -.03, -.006, -.09, -.02, .002), 'dark'); put('gun', post(.02, .066, .09, 0, .02), 'steel'); put('gun', pin(.013, -.052, .052, -.075, -.08), 'steel');
    put('gun', block(-.036, .036, -.08, .045, .22, .232), 'steel'); for (const x of [-1, 1]) { put('gun', bar(V3(x * .034, .02, .232), V3(x * .034, .02, .275), .006), 'steel'); put('gun', post(.0125, -.05, .035, x * .034, .275, 12), 'walnut'); } for (const s of [.0406, -.0406]) for (const g of rivets([[-.11, .04], [-.11, -.075], [.05, -.08], [.12, -.08], [.2, -.08], [.2, .035], [.08, .04]], s)) put('gun', g, 'steel');
    put('crank', pin(.013, 0, .02, 0, 0), 'steel'); put('crank', plate([[-.012, .012], [.012, .012], [.03, -.07], [.012, -.074]], .008, .015), 'steel'); put('crank', pin(.009, .01, .05, -.066, .02), 'walnut');
    return { crank: [.04, .01, .1], swing: .5, feed: [.056, -.018, -.055], muzzle: [0, 0, -.665], eject: { at: [-.045, .0, .02], v: [-4, 1, 0] }, deck: -.1, long: .076 };
  },
  // Fiat-Revelli M1914: 1.18 m, barrel 0.654 m, fed from a box of ten short columns
  revelli(put) {
    for (const g of casing(.041, -.12, -.72, { round: 9, along: 7, wide: .46, long: .72, back: .03, front: .03 })) put('gun', g, 'blued'); put('gun', tube(.012, -.12, -.8), 'blued'); put('gun', tube(.0425, -.71, -.724, { n: 24 }), 'blued'); put('gun', tube(.012, -.77, -.8, { r2: .018 }), 'steel');
    put('gun', block(-.034, .034, -.075, .04, -.125, .26, .007), 'blued'); put('gun', block(-.012, .012, .04, .06, .0, .26, .004), 'steel'); put('gun', post(.009, .05, .09, 0, .2), 'steel'); put('gun', block(-.1, -.034, -.07, .05, -.09, .01, .003), 'alloy'); for (let i = 0; i < 5; i++) put('gun', block(-.1012, -.1, -.062 + i * .021, -.05 + i * .021, -.08, .0, .0004), 'dark'); put('gun', block(-.108, .06, -.082, -.07, -.1, .02, .003), 'steel');
    for (const x of [-1, 1]) { put('gun', bar(V3(x * .034, .0, .26), V3(x * .034, .0, .36), .006), 'steel'); put('gun', post(.013, -.05, .035, x * .034, .36, 12), 'walnut'); } for (const s of [.0346, -.0346]) for (const g of rivets([[-.11, .03], [-.11, -.06], [.06, -.065], [.15, -.065], [.24, -.065], [.24, .03], [.1, .03]], s)) put('gun', g, 'steel');
    return { muzzle: [0, 0, -.81], eject: { at: [.04, 0, 0], v: [4, 1, 0] }, deck: -.09, long: .076, grip: .34 };
  },
  // Hotchkiss: heavy barrel with brass cooling rings, fed by a metal strip from the left
  hotchkiss(put) {
    put('gun', tube(.022, -.1, -.3, { r2: .017, n: 18 }), 'blued'); put('gun', tube(.016, -.3, -.87, { r2: .0135, n: 16 }), 'blued'); for (let i = 0; i < 5; i++) put('gun', tube(.042, -.13 - i * .032, -.142 - i * .032, { n: 26 }), 'brass'); put('gun', tube(.0135, -.1, -.56, { y: -.05 }), 'blued'); put('gun', block(-.015, .015, -.066, .016, -.58, -.54, .005), 'steel'); put('gun', plate([[-.83, .012], [-.838, .05], [-.846, .05], [-.854, .012]], -.002, .002), 'steel');
    put('gun', block(-.029, .029, -.08, .034, -.1, .3, .007), 'blued'); put('gun', block(-.042, .042, -.006, .028, -.075, .005, .004), 'blued'); put('gun', pin(.012, -.05, .05, -.062, -.03), 'steel'); put('gun', plate([[.28, -.07], [.31, -.07], [.37, -.16], [.335, -.17]], -.014, .014), 'walnut'); put('gun', plate([[.26, .034], [.262, .062], [.27, .062], [.274, .034]], -.01, .01), 'steel'); put('gun', bar(V3(.034, -.02, .3), V3(.034, -.02, .36), .008), 'steel');
    put('belt', new THREE.BoxGeometry(.34, .0015, .055).translate(-.02, -.007, 0), 'brass'); for (let i = 0; i < 24; i++) for (const [f, g] of round(V3(-.18 + i * .0138, 0, 0), .08)) put('belt', g, f);
    return { belt: [-.09, .014, -.035], muzzle: [0, 0, -.88], eject: { at: [.045, 0, -.03], v: [4, 1, 0] }, deck: -.09, long: .08, grip: .33, pull: [1, 0, 0], pitch: .0138 };
  },
};

// Which gun is it? The spec may say; otherwise read it from the armament line, then from the nation
export function which(spec, q) {
  const known = k => GUNS[k] ? k : null, free = q.aft || q.ring; if (known(q.kind)) return q.kind; const text = (spec.armament || '').toLowerCase(), has = r => r.test(text), N = spec.nation;
  if (has(/schwarzlose/) || N === 'Austria-Hungary') return 'schwarzlose'; if (N === 'Germany') return free || !has(/spandau|08\/15/) && has(/parabellum/) ? 'parabellum' : 'spandau';
  if (free) return has(/revelli/) ? 'revelli' : 'lewis'; if (has(/vickers/)) return 'vickers'; if (has(/revelli/)) return 'revelli'; if (has(/hotchkiss/)) return 'hotchkiss'; return has(/lewis/) ? 'lewis' : 'vickers';
}

// One gun with everything that belongs to it. Returns parts, and what the game needs to move and fire it.
export function makeGun(spec, q) {
  const kind = which(spec, q), parts = [], put = (node, geo, finish) => parts.push({ node, geo, finish }), info = { kind, ...GUNS[kind](put) }, free = !!(q.aft || q.ring), german = spec.nation === 'Germany' || spec.nation === 'Austria-Hungary';
  if (info.feed && !free) {                                                         // fixed gun: belt up one side, empty belt or links down the other, and its two feet
    const [fx, fy, fz] = info.feed, slope = 1.08, d = V3(Math.cos(slope), -Math.sin(slope), 0), u = V3(Math.sin(slope), Math.cos(slope), 0), pitch = .0152, sheet = info.light || 'blued'; info.belt = [fx, fy, fz]; info.pull = [-d.x, -d.y, 0]; info.pitch = pitch;
    for (let i = 0; i < 9; i++) for (const [f, g] of round(d.clone().multiplyScalar(i * pitch - .012), info.long)) put('belt', g, f); const strip = new THREE.BoxGeometry(9 * pitch, .0022, .032); strip.rotateZ(-slope); strip.translate(d.x * 4 * pitch - u.x * .004, d.y * 4 * pitch - u.y * .004, .012); put('belt', strip, info.light ? 'steel' : 'canvas');
    const wall = (side, from, long, shut) => { const D = V3(d.x * side, d.y, 0), U = V3(u.x * side, u.y, 0), at = (g, a, o, z) => { g.rotateZ(-slope * side); g.translate((side > 0 ? fx : -fx) + D.x * a + U.x * o, fy + D.y * a + U.y * o, fz + z); return g; }; for (const o of [.012, -.014]) put('gun', at(new THREE.BoxGeometry(long, .0018, .094), from + long / 2, o, 0), sheet); for (const z of [-.047, .047]) put('gun', at(new THREE.BoxGeometry(long, .028, .0018), from + long / 2, -.001, z), sheet); if (shut) put('gun', at(new THREE.BoxGeometry(.002, .024, .09), from + .03, -.001, 0), 'dark'); };
    wall(1, .085, .17, true); wall(-1, -.004, .25, false); const D = info.deck; for (const z of [-.12, .15]) { for (const s of [-1, 1]) put('gun', bar(V3(s * .018, D + .02, z), V3(s * .05, D - .16, z), .008), 'steel'); put('gun', block(-.034, .034, D - .004, D + .02, z - .014, z + .014), 'steel'); }
  }
  if (q.foster) {                                                                   // the Foster mounting: a curved rail that lets the gun slide down to the pilot
    const P = q.foster.map(([x, z]) => [x - q.x, z - q.z]); put('mount', beam(P, .005, .026), 'steel'); put('mount', beam(P, .024, .004, .015), 'steel'); put('mount', beam(P, .024, .004, -.015), 'steel');
    const [fx, fz] = q.fork || [q.x - .42, q.z - .16], z = fx - q.x, y0 = fz - q.z; for (const s of [-1, 1]) { put('mount', bar(V3(s * .06, y0, z + .05), V3(s * .017, -.03, z), .007), 'steel'); put('mount', bar(V3(s * .06, y0, z - .07), V3(s * .017, -.03, z), .007), 'steel'); put('mount', plate([[z - .012, -.05], [z - .012, .018], [z + .012, .018], [z + .012, -.05]], s > 0 ? .015 : -.019, s > 0 ? .019 : -.015), 'steel'); } const [bz, by] = P[0]; for (const s of [-1, 1]) for (const e of [.02, .14]) put('mount', bar(V3(s * .07, by - .07, bz + e), V3(0, by - .015, bz + e), .006), 'steel');
    const cable = new THREE.CatmullRomCurve3([V3(.012, -.05, .17), V3(.03, -.09, .24), V3(.1, P.at(-1)[1] - .02, P.at(-1)[0] - .04), V3(.27, P.at(-1)[1] - .3, P.at(-1)[0] + .04)]); put('mount', new THREE.TubeGeometry(cable, 18, .0032, 5), 'dark'); put('gun', block(-.017, .017, -.075, -.052, .06, .13), 'steel'); info.slide = P;
  } else if (free) {
    if (q.ring) {
      const r = q.ring, dx = (q.ring_x ?? q.x + (q.aft ? -.3 : .3)) - q.x, dz = (q.ring_z ?? q.z - .16) - q.z, s = q.aft ? -1 : 1, z = dx * s, flat = g => g.rotateX(Math.PI / 2).translate(0, dz, z);                               // in the gun's frame the gunner is at +z
      if (german) { put('ring', flat(hoop(r, .024, 40, 8).scale(1, 1, .8)), 'walnut'); put('ring', flat(hoop(r, .012, 40, 6)).translate(0, .02, 0), 'steel'); put('ring', flat(hoop(r + .03, .008, 40, 5)).translate(0, -.012, 0), 'steel'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put('ring', post(.007, dz + .012, dz + .034, Math.sin(a) * r, z + Math.cos(a) * r, 6), 'steel'); } const c = V3(0, dz + .02, z - r); for (const x of [-1, 1]) put('ring', bar(V3(x * .13, dz + .02, z - Math.sqrt(r * r - .0169)), V3(0, info.deck - .035, -.03), .0095), 'steel'); put('ring', bar(c, V3(0, info.deck - .03, -.03), .012), 'steel'); put('ring', post(.015, info.deck - .05, info.deck + .012, 0, -.03, 12), 'steel'); }
      else {                                                                        // Scarff pattern: toothed ring and a pair of elevating hoops
        put('ring', flat(hoop(r, .016, 44, 7)), 'alloy'); put('ring', flat(hoop(r + .012, .012, 44, 6)).translate(0, -.026, 0), 'steel'); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, t = new THREE.BoxGeometry(.009, .012, .012); t.translate(0, dz - .008, r - .018); t.rotateY(a); const g = t; g.translate(0, 0, z); put('ring', g, 'steel'); } for (const x of [-1, 1]) { const a = V3(x * r * .93, dz + .01, z), b = V3(x * .075, info.deck - .01, -.03), m = a.clone().lerp(b, .55).add(V3(x * .05, .06, 0)), c = new THREE.QuadraticBezierCurve3(a, m, b); put('ring', new THREE.TubeGeometry(c, 14, .011, 7), 'steel'); put('ring', new THREE.CylinderGeometry(.03, .03, .03, 14).rotateZ(Math.PI / 2).translate(...a.toArray()), 'alloy'); } put('ring', pin(.011, -.078, .078, info.deck - .01, -.03), 'steel'); put('ring', block(-.02, .02, info.deck - .02, info.deck + .012, -.05, -.01), 'steel');
      } info.ring = { at: [0, dz, z], r };
    } else { put('gun', block(-.03, .03, info.deck - .012, info.deck + .012, -.05, -.01), 'steel'); put('ring', post(.012, info.deck - .13, info.deck, 0, -.03, 12), 'steel'); put('ring', post(.019, info.deck - .05, info.deck - .015, 0, -.03, 12), 'steel'); }
  } else if (!info.feed) { const D = info.deck; put('gun', post(.012, D - .17, D, 0, -.02, 10), 'steel'); put('gun', block(-.024, .024, D - .01, D + .014, -.05, .01), 'steel'); }
  info.free = free; return { parts, info };
}
export const KINDS = Object.keys(GUNS);
export const shapes = { tube, pin, post, bar, hoop, block, plate };
