// The shapes of everything that moves on the roads and railways: men, horses, wagons, guns, lorries, engines and trucks.
// gone holds how far it has come, its shade, and how far the four men of a rank have spread out. Which of the four a corner belongs to is kept in joint.w, as whole turns on top of the phase.
// Each is one mesh with its own colours, nose towards -z, wheels on the ground, one unit a metre. The graphics card swings the legs
// and turns the wheels: `joint` holds how. Sizes are of the usual types and are estimates unless docs/ground-life.md says otherwise.
import * as THREE from 'three';
import { hash } from './country.js';
import { PICTURES } from './soil.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), paint = new THREE.Color();
class Forge {
  constructor(fine) { this.fine = fine; this.P = []; this.N = []; this.C = []; this.J = []; this.base = new THREE.Matrix4(); this.joint = [0, 0, 0, 0]; this.k = 0; this.who = 0; }
  // Adds a shape. at: middle, turn: about x, y, z. shade darkens the under side a little, as if dirt and shadow gathered there
  put(g, color, at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(...size)).premultiply(this.base); q.applyMatrix4(m); const p = q.attributes.position, n = q.attributes.normal, w = .94 + hash(++this.k, 3.1) * .12;
    for (let i = 0; i < p.count; i++) { paint.set(color).multiplyScalar(w * (.82 + .18 * (n.getY(i) * .5 + .5))); this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); this.C.push(paint.r, paint.g, paint.b); this.J.push(this.joint[0], this.joint[1], this.joint[2], this.joint[3] + this.who * 62.83185); } return this;
  }
  box(w, h, d, c, at, turn) { return this.put(new THREE.BoxGeometry(w, h, d), c, at, turn); }
  // A bar between two points, r0 thick at the first and r1 at the second
  rod(a, b, r0, r1, c, n = 6) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, this.fine ? n : Math.min(n, 4), 1); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), was = this.base.clone(); this.base.multiply(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, V(1, 1, 1))); this.put(g, c); this.base.copy(was); return this; }
  ball(r, c, at, size = [1, 1, 1], turn) { return this.put(new THREE.SphereGeometry(r, this.fine ? 9 : 5, this.fine ? 7 : 3), c, at, turn, size); }
  // A spoked wheel that turns as it rolls
  wheel(r, x, z, c = 0x6b5a40, w = .08, y = r, solid = false) {
    const was = this.joint; this.joint = [-r, y, z, 0]; const n = this.fine ? 16 : 8; if (solid || !this.fine) this.put(new THREE.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2), solid ? c : 0x4c4030, [x, y, z]);
    if (this.fine) { if (!solid) { this.put(new THREE.TorusGeometry(r - .045, .045, 5, n).rotateY(Math.PI / 2), 0x3a352c, [x, y, z], [0, 0, 0], [w / .09, 1, 1]); for (let i = 0; i < 6; i++) this.put(new THREE.BoxGeometry(.035, r * 1.86, .05), c, [x, y, z], [i * Math.PI / 6, 0, 0]); } this.put(new THREE.CylinderGeometry(r * .2, r * .2, w * 1.9, 7).rotateZ(Math.PI / 2), c, [x, y, z]); if (solid) for (let i = 0; i < 5; i++) this.put(new THREE.BoxGeometry(w * 1.04, r * .3, r * .16), 0x23211e, [x, y + Math.cos(i * 1.257) * r * .56, z + Math.sin(i * 1.257) * r * .56], [i * 1.257, 0, 0]); } this.joint = was; return this;
  }
  // Runs f with everything moved by x, z
  shift(x, z, f, y = 0, turn = 0) { const was = this.base.clone(), j = this.joint; this.base.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); this.off = [y, z]; f(this); this.base.copy(was); this.joint = j; this.off = null; return this; }
  // The pieces f adds swing about a point y, z; amp in radians
  swing(amp, y, z, phase, f) { const o = this.off || [0, 0]; this.joint = [amp, y + o[0], z + o[1], phase]; f(this); this.joint = [0, 0, 0, 0]; return this; }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['color', this.C, 3], ['joint', this.J, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; }
}
const SKIN = 0xc49a7c, KIT = { A: { coat: 0x77694a, legs: 0x6b5f45, web: 0x9a8b62, hat: 0x5f5f45, wagon: 0x6a6547, iron: 0x5a5a44, tilt: 0xb5a98a }, C: { coat: 0x6a6f64, legs: 0x5c6058, web: 0x54402c, hat: 0x5b625c, wagon: 0x6b7064, iron: 0x5d625a, tilt: 0x9a9a86 } }, COATS = [0x3f2a1c, 0x2a201a, 0x4d3321, 0x46301f, 0x35302c];

function man(f, side, x, z, step = 0, { sit = 0, rifle = true } = {}) {
  const k = KIT[side], leg = f.fine ? .46 : .4; f.shift(x, z, () => {
    if (!sit) for (const s of [-1, 1]) f.swing(leg, .88, 0, step + (s > 0 ? 0 : Math.PI), () => { f.rod([s * .1, .9, 0], [s * .1, .46, .02], .095, .07, k.legs, 5); f.rod([s * .1, .47, .02], [s * .1, .08, .05], .068, .05, side === 'A' ? 0x8a7c58 : 0x2d2823, 5); if (f.fine) f.box(.1, .09, .26, 0x2b221b, [s * .1, .045, -.03]); });
    else for (const s of [-1, 1]) { f.rod([s * .11, .9, .02], [s * .24, .74, -.36], .1, .08, k.legs, 5); f.rod([s * .24, .74, -.36], [s * .25, .3, -.24], .075, .05, 0x2d2620, 5); }
    f.ball(.22, k.coat, [0, 1.16, .01], [.98, 1.5, .62]); if (f.fine) f.put(new THREE.CylinderGeometry(.17, .25, .3, 8), k.coat, [0, .86, .02], [0, 0, 0], [1, 1, .7]);
    for (const s of [-1, 1]) f.swing(rifle && s > 0 ? 0 : sit ? 0 : .34, 1.36, 0, step + (s > 0 ? Math.PI : 0), () => { f.rod([s * .21, 1.38, 0], [s * .27, 1.08, sit ? -.08 : .03], .065, .055, k.coat, 5); f.rod([s * .27, 1.08, sit ? -.08 : .03], sit ? [s * .1, 1.02, -.34] : [s * .24, .84, -.12], .052, .042, k.coat, 5); if (f.fine) f.ball(.048, SKIN, sit ? [s * .1, 1.02, -.36] : [s * .24, .81, -.13]); });
    f.ball(.105, SKIN, [0, 1.6, -.02], [.92, 1.15, 1]); if (side === 'A') { f.put(new THREE.CylinderGeometry(.06, .165, .1, f.fine ? 10 : 6), k.hat, [0, 1.69, -.01]); if (f.fine) f.put(new THREE.CylinderGeometry(.165, .165, .012, 10), k.hat, [0, 1.64, -.01]); } else { f.ball(.135, k.hat, [0, 1.65, .01], [.95, .9, 1.1]); if (f.fine) f.put(new THREE.CylinderGeometry(.13, .165, .09, 9), k.hat, [0, 1.62, .01], [0, 0, 0], [.95, 1, 1.12]); }
    if (!sit) { f.box(.34, .38, .17, k.web, [0, 1.22, .22]); if (rifle) f.rod([.2, .95, .16], [.17, 1.92, .1], .022, .014, 0x33261a, 4); if (f.fine) { f.box(.36, .09, .14, side === 'A' ? 0x6f6a50 : 0x7d5a3c, [0, 1.46, .21]); f.box(.4, .05, .3, k.web, [0, .97, .02]); } }
  });
}
function horse(f, x, z, c = 0, step = 0) {
  const col = COATS[c % COATS.length], dark = 0x1f1814; f.shift(x, z, () => {
    f.ball(.34, col, [0, 1.18, .05], [.86, .92, 2.25]); f.ball(.3, col, [0, 1.26, .55], [.98, 1, 1.05]); f.ball(.27, col, [0, 1.22, -.52], [.92, 1.12, .95]); f.rod([0, 1.28, -.6], [0, 1.83, -1.06], .19, .11, col, 7); f.rod([0, 1.9, -1], [0, 1.6, -1.44], .115, .07, col, 6);
    if (f.fine) { f.box(.05, .4, .12, dark, [0, 1.68, -.8], [.68, 0, 0]); for (const s of [-1, 1]) f.rod([s * .06, 1.93, -.99], [s * .07, 2.05, -1], .03, .008, col, 4); } f.rod([0, 1.34, .82], [0, .72, 1], .05, .08, dark, 5);
    [[-.15, -.5, 0], [.15, -.5, Math.PI], [-.15, .62, Math.PI * .55], [.15, .62, Math.PI * 1.55]].forEach(([lx, lz, p]) => f.swing(.4, 1.05, lz, step + p, () => { f.rod([lx, 1.12, lz], [lx, .58, lz + (lz > 0 ? .08 : 0)], .11, .06, col, 5); f.rod([lx, .59, lz + (lz > 0 ? .08 : 0)], [lx, .08, lz], .055, .045, dark, 5); if (f.fine) f.rod([lx, .1, lz], [lx, 0, lz - .02], .05, .075, dark, 6); }));
  });
}
const rider = (f, side, x, z, c, step) => { horse(f, x, z, c, step); f.box(.42, .1, .62, KIT[side].web, [x, 1.5, z + .05]); f.shift(x, z + .05, () => {}, 0); const was = f.base.clone(); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .66, 0)); man(f, side, x, z + .05, 0, { sit: 1, rifle: false }); f.base.copy(was); };
// A pair in harness at z, with traces running back to it
function pair(f, z, back, c, step) { for (const s of [-1, 1]) { horse(f, s * .48, z, c + (s > 0 ? 1 : 0), step + s * .7); f.put(new THREE.TorusGeometry(.29, .055, 5, f.fine ? 10 : 5), 0x33241a, [s * .48, 1.3, z - .58], [-.45, 0, 0], [.9, 1.2, 1]); if (f.fine) for (const o of [-.27, .27]) f.rod([s * .48 + o, 1.12, z - .5], [s * .48 + o * .9, .95, back], .014, .014, 0x2a2018, 3); } }
const arch = (f, w, h, z0, z1, y, c) => { const R = f.fine ? 9 : 5, g = new THREE.CylinderGeometry(1, 1, z1 - z0, R, f.fine ? 4 : 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); if (f.fine) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = (p.getZ(i) / (z1 - z0) + .5) * 4, k = Math.abs(q - Math.round(q)) < .01 && q > .5 && q < 3.5 ? .97 : 1; p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } } f.put(g, c, [0, y, (z0 + z1) / 2], [0, 0, 0], [w / 2, h, 1]); };

const ROAD = {
  four(f, side) { for (let i = 0; i < 4; f.who = ++i % 4) man(f, side, (i - 1.5) * .72 + (hash(i, 4) - .5) * .1, (hash(i, 9) - .5) * .22, 0); },
  rider(f, side) { rider(f, side, 0, 0, 2, 0); },
  pair(f, side) { rider(f, side, -.62, 0, 0, 0); rider(f, side, .62, .15, 3, 2); },
  mule(f, side) { horse(f, 0, .6, 1, 0); for (const s of [-1, 1]) { f.box(.32, .46, .62, 0x8a7c56, [s * .45, 1.2, .62]); if (f.fine) f.rod([s * .4, 1.46, .4], [-s * .1, 1.6, .5], .02, .02, 0x3a2c1c, 3); } man(f, side, .35, -1.1, 1, { rifle: false }); },
  wagon(f, side) {
    const k = KIT[side]; pair(f, -3.1, -1.6, 0, 0); f.rod([0, .82, -3.7], [0, .8, -1.2], .05, .06, k.wagon, 5); f.box(1.36, .1, 3.3, k.wagon, [0, .98, .45]); for (const s of [-1, 1]) f.box(.05, .46, 3.3, k.wagon, [s * .7, 1.22, .45]); for (const z of [-1.18, 2.08]) f.box(1.4, .46, .05, k.wagon, [0, 1.22, z]);
    if (side === 'A') { arch(f, 1.5, .86, -.75, 2.05, 1.4, k.tilt); f.box(1.1, .1, .4, 0x4b3a28, [0, 1.55, -1.02]); } else { f.ball(.8, k.tilt, [0, 1.4, .55], [.82, .5, 1.8]); f.box(1.1, .1, .4, 0x4b3a28, [0, 1.55, -1.02]); } f.shift(-.3, -1, () => {}); const was = f.base.clone(); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .72, 0)); man(f, side, -.3, -1.05, 0, { sit: 1, rifle: false }); f.base.copy(was);
    for (const s of [-1, 1]) { f.wheel(.48, s * .8, -.62); f.wheel(.68, s * .8, 1.35); } f.box(1.6, .08, .08, 0x3a342a, [0, .5, -.62]); f.box(1.6, .08, .08, 0x3a342a, [0, .68, 1.35]);
  },
  cooker(f, side) { const k = KIT[side]; pair(f, -3, -1.5, 2, 1); f.rod([0, .82, -3.6], [0, .8, -1.1], .05, .06, k.wagon, 5); f.box(1.3, .7, 1.1, k.wagon, [0, 1.2, -.7]); f.box(1.2, .75, 1.3, 0x2f2c28, [0, 1.15, 1.2]); for (const x of [-.28, .28]) f.put(new THREE.CylinderGeometry(.27, .27, .12, 10), 0x57544c, [x, 1.58, 1.3]); f.rod([0, 1.5, .75], [0, 2.7, .75], .09, .08, 0x26231f, 8); for (const s of [-1, 1]) { f.wheel(.62, s * .78, -.7); f.wheel(.62, s * .78, 1.2); } man(f, side, .2, 2.6, 2, { rifle: false }); },
  cart(f, side) { const k = KIT[side]; horse(f, 0, -1.7, 4, 0); for (const s of [-1, 1]) { f.rod([s * .42, 1.02, -2.4], [s * .45, .95, .2], .04, .05, k.wagon, 5); f.wheel(.7, s * .74, .75); } f.put(new THREE.CylinderGeometry(.52, .52, 1.5, f.fine ? 14 : 7).rotateX(Math.PI / 2), k.wagon, [0, 1.38, .75]); man(f, side, -.8, -2, 1, { rifle: false }); },
  gun(f, side) {
    const k = KIT[side]; for (let i = 0; i < 3; i++) { const z = -8.9 + i * 2.75; pair(f, z, i < 2 ? z + 2.3 : -1.7, i * 2, i * 1.1); const was = f.base.clone(); f.box(.4, .1, .5, 0x4a3524, [-.48, 1.5, z + .05]); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .66, 0)); man(f, side, -.48, z + .05, 0, { sit: 1, rifle: false }); f.base.copy(was); }
    f.rod([0, .85, -3.9], [0, .85, -.6], .05, .06, k.iron, 5); f.box(1.45, .75, .8, k.iron, [0, 1.18, -.25]); for (const s of [-1, 1]) f.wheel(.68, s * .8, -.2, 0x5a4a34); const was = f.base.clone(); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .74, 0)); for (const s of [-1, 1]) man(f, side, s * .35, -.15, 0, { sit: 1, rifle: false }); f.base.copy(was);
    f.box(.3, .22, 2.2, k.iron, [0, .72, 1.4], [-.1, 0, 0]); f.box(1.5, .95, .05, k.iron, [0, 1.15, 2.35]); f.rod([0, 1.12, 2.3], [0, 1.02, 4.4], .1, .075, k.iron, 10); f.rod([0, 1.3, 2.4], [0, 1.24, 3.7], .07, .07, k.iron, 8); for (const s of [-1, 1]) f.wheel(.68, s * .8, 2.55, 0x5a4a34);
  },
  lorry(f, side) {
    const k = KIT[side], c = k.wagon; f.box(.8, .16, 6.1, 0x2c2923, [0, .78, .3]); f.box(.86, .74, 1.15, c, [0, 1.16, -2.35]); f.box(.78, .86, .14, 0x4d4a40, [0, 1.16, -2.98]); if (f.fine) { f.box(.62, .64, .03, 0x1d1c1a, [0, 1.16, -3.06]); for (const s of [-1, 1]) { f.put(new THREE.CylinderGeometry(.11, .09, .16, 9).rotateX(Math.PI / 2), 0x8d7645, [s * .62, 1.36, -2.6]); f.box(.34, .04, 1.1, c, [s * .92, 1.02, -2.3], [0, 0, 0]); } f.rod([-.45, 1.3, -1.7], [-.45, 1.75, -1.35], .02, .02, 0x1d1c1a, 4); f.put(new THREE.TorusGeometry(.2, .02, 4, 12), 0x1d1c1a, [-.45, 1.76, -1.36], [-.7, 0, 0]); }
    f.box(1.9, .95, .06, c, [0, 1.35, -1.72]); f.box(1.9, .5, .55, c, [0, 1.12, -.95]); f.box(1.9, .7, .08, 0x4a3524, [0, 1.65, -.68]); f.box(2, .06, 1.35, k.tilt, [0, 2.56, -1.2]); for (const s of [-1, 1]) f.rod([s * .93, 1.6, -1.72], [s * .93, 2.55, -1.72], .03, .03, c, 4); const was = f.base.clone(); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .5, 0)); for (const s of [-1, 1]) man(f, side, s * .45, -.98, 0, { sit: 1, rifle: false }); f.base.copy(was);
    f.box(2.16, .1, 3.9, 0x7d6c50, [0, 1.16, 1.42]); for (const s of [-1, 1]) f.box(.06, .62, 3.9, c, [s * 1.06, 1.5, 1.42]); f.box(2.16, .62, .06, c, [0, 1.5, 3.35]); arch(f, 2.14, .98, -.5, 3.34, 1.8, k.tilt); for (const s of [-1, 1]) { f.wheel(.47, s * .86, -2.2, c, .16, .47, true); f.wheel(.53, s * .84, 2, c, .3, .53, true); }
  },
  // London B-type bus in army grey-green, its lower windows boarded, men on the open top
  bus(f) {
    const c = 0x5d5f49; f.box(.8, .16, 6.4, 0x2c2923, [0, .72, .2]); f.box(.8, .66, 1, c, [0, 1.05, -2.75]); f.box(.72, .72, .12, 0x4d4a40, [0, 1.06, -3.3]); f.box(1.9, 1.02, .06, c, [0, 1.4, -2.2]); f.box(1.9, .1, .9, c, [0, 2.45, -1.9]); man(f, 'A', -.3, -1.75, 0, { sit: 1, rifle: false });
    f.box(2.05, 1.65, 3.7, c, [0, 1.75, .45]); for (const s of [-1, 1]) { f.box(.04, .62, 3.4, 0x7d6b4c, [s * 1.04, 1.95, .45]); f.box(.05, .5, 4.6, c, [s * 1.02, 2.9, .4]); f.wheel(.47, s * .84, -2.5, c, .16, .47, true); f.wheel(.52, s * .84, 1.45, c, .28, .52, true); } f.box(2.05, .5, .05, c, [0, 2.9, -1.9]); f.box(2.1, .08, 4.9, 0x6d5d44, [0, 2.6, .5]); f.box(2, .1, .9, 0x5a4c38, [0, .75, 2.8]);
    for (let i = 0; i < 5; i++) for (const x of [-.72, -.3, .3, .72]) { if (hash(i, x) < .12) continue; const y = 3.16, z = -1.4 + i * .85; f.ball(.2, KIT.A.coat, [x, y, z], [.95, 1.3, .7]); f.ball(.1, SKIN, [x, y + .33, z - .02]); f.put(new THREE.CylinderGeometry(.06, .16, .09, f.fine ? 9 : 5), KIT.A.hat, [x, y + .43, z]); } if (f.fine) for (let i = 0; i < 7; i++) f.box(.8, .035, .3, c, [.62, .6 + i * .3, 2.75 + (i > 3 ? -.1 : 0)], [0, i * .28, 0]);
  },
  ambulance(f, side) { const c = 0x6d684c; f.box(.7, .14, 4.6, 0x2c2923, [0, .66, .1]); f.box(.76, .6, 1, c, [0, 1, -1.85]); f.box(.68, .68, .1, 0x7d6b3c, [0, 1, -2.4]); f.box(1.5, .7, .05, c, [0, 1.15, -1.3]); f.box(1.7, .06, .95, KIT.A.tilt, [0, 2.32, -1]); man(f, side, -.32, -.75, 0, { sit: 1, rifle: false }); f.box(1.76, 1.55, 2.8, KIT.A.tilt, [0, 1.62, .95]); for (const s of [-1, 1]) { f.box(.02, .8, .8, 0xe4ded0, [s * .89, 1.7, .95]); f.box(.03, .64, .2, 0xa3261f, [s * .9, 1.7, .95]); f.box(.032, .2, .64, 0xa3261f, [s * .9, 1.7, .95]); f.wheel(.42, s * .72, -1.65, c, .12); f.wheel(.42, s * .74, 1.5, c, .2); } f.box(1.1, .02, 1.1, 0xe4ded0, [0, 2.41, .95]); f.box(.9, .025, .28, 0xa3261f, [0, 2.42, .95]); f.box(.28, .026, .9, 0xa3261f, [0, 2.42, .95]); },
  car(f, side) { const c = side === 'A' ? 0x5f5d45 : 0x5a6058; f.box(.72, .55, 1.3, c, [0, .92, -1.25]); f.box(.66, .62, .08, 0x9a8450, [0, .93, -1.94]); f.box(1.36, .56, 2.3, c, [0, .92, .55]); f.box(1.1, .3, .4, 0x3a2c20, [0, 1.25, .1]); f.box(1.1, .36, .4, 0x3a2c20, [0, 1.28, 1.35]); f.box(1.2, .4, .03, 0x9aa09a, [0, 1.42, -.55], [.15, 0, 0]); const was = f.base.clone(); f.base.multiply(new THREE.Matrix4().makeTranslation(0, .12, 0)); for (const [x, z] of [[-.3, 0], [-.3, 1.25], [.3, 1.25]]) man(f, side, x, z, 0, { sit: 1, rifle: false }); f.base.copy(was); for (const s of [-1, 1]) { f.box(.26, .04, 3.4, 0x24231f, [s * .74, .55, 0]); for (const z of [-1.45, 1.35]) { f.wheel(.4, s * .68, z, 0x7d7458, .1); f.box(.28, .04, .8, c, [s * .72, .86, z]); } } },
};

const RAIL = {
  // An eight-coupled goods engine: boiler, cab, chimney, dome, rods
  engine(f, side) {
    const own = side === 'A', c = own ? 0x5c6157 : 0x46543f, d = own ? 0x383936 : 0x35332f, frame = own ? 0x383936 : 0x5a3026, spokes = own ? 0x4a4c47 : 0x6b3427, steel = 0xa5a29a, brass = 0xa88a45, sooty = 0x2f302e, round = f.fine ? 28 : 9;
    const drum = (r, L, col, y, z, n = round) => f.put(new THREE.CylinderGeometry(r, r, L, n).rotateX(Math.PI / 2), col, [0, y, z]);
    f.box(1.9, .3, 9.6, frame, [0, 1.35, .1]); drum(.82, 6.6, c, 2.55, -1.1); drum(.9, 1.35, sooty, 2.55, -4); drum(.74, .1, 0x474742, 2.55, -4.71, f.fine ? 24 : 9); f.box(1.75, 1.5, 1.9, c, [0, 2.3, 2]);
    f.rod([0, 3.35, -4], [0, 4.1, -4], .23, .27, sooty, 16); f.put(new THREE.CylinderGeometry(.34, .31, .12, 16), sooty, [0, 4.12, -4]); f.ball(.4, c, [0, 3.4, -1.6], [1, 1.1, 1]); f.rod([0, 3.3, .6], [0, 3.72, .6], .2, .16, brass, 10); f.box(2.8, .1, 7.6, d, [0, 1.75, -.9]);
    f.box(2.7, 1.5, .1, c, [0, 2.6, 2.95]); for (const s of [-1, 1]) { f.box(.07, 1.25, 1.75, c, [s * 1.33, 2.35, 3.85]); f.box(.07, .55, .35, c, [s * 1.33, 3.2, 3.1]); f.box(.07, .55, .3, c, [s * 1.33, 3.2, 4.55]); }
    f.box(2.6, .1, 1.9, d, [0, 1.7, 3.9]); f.shift(.7, 4.1, () => man(f, side, 0, 0, 0, { rifle: false, sit: 0 }), 1.75);
    if (f.fine) f.put(new THREE.CylinderGeometry(2, 2, 2.35, 12, 1, true, -.8, 1.6).rotateX(-Math.PI / 2), 0x4a4a45, [0, 2.32, 3.95], [0, 0, 0], [1, .72, 1]); else f.box(2.9, .1, 2.3, d, [0, 3.62, 3.95]);
    for (const s of [-1, 1]) { f.put(new THREE.CylinderGeometry(.34, .34, 1.1, f.fine ? 16 : 6).rotateX(Math.PI / 2), d, [s * 1.18, 1.15, -4]); for (let i = 0; i < 4; i++) f.wheel(.7, s * .76, -2.6 + i * 1.62, spokes, .13); f.wheel(.42, s * .76, -4.4, spokes, .12); f.box(.07, .13, 5, steel, [s * .94, .62, -.17]); f.rod([s * 1.08, 1.15, -3.5], [s * 1.02, .66, -1], .05, .05, steel, 5); f.rod([s * .85, 1.4, -4.98], [s * .85, 1.4, -5.3], .1, .1, d, 8); f.put(new THREE.CylinderGeometry(.21, .21, .06, 12).rotateX(Math.PI / 2), 0x5d5b56, [s * .85, 1.4, -5.33]); }
    f.box(2.5, .34, .16, 0x9a2f22, [0, 1.38, -4.95]);
    if (!f.fine) return;
    // What the eye looks for close by: the bands round the boiler, the smokebox door, rails to hold on to, steps, lamps, pipes and the reversing rod
    for (const z of [-3.2, -1.9, -.6, .75]) drum(.832, .06, own ? 0x4a4d45 : 0x36412f, 2.55, z); drum(.91, .07, 0x4b4a45, 2.55, -3.36); drum(.915, .06, 0x4b4a45, 2.55, -4.64); f.put(new THREE.SphereGeometry(.68, 20, 6, 0, Math.PI * 2, 0, 1.2).rotateX(-Math.PI / 2), 0x3a3b38, [0, 2.55, -4.66], [0, 0, 0], [1, 1, .28]);
    for (const y of [-.24, .24]) f.box(.8, .07, .05, 0x55544e, [-.28, 2.55 + y, -4.86]); f.rod([-.2, 2.55, -4.93], [.2, 2.55, -4.93], .022, .022, steel, 6); f.rod([0, 2.35, -4.95], [0, 2.75, -4.95], .022, .022, steel, 6);
    f.put(new THREE.TorusGeometry(.27, .03, 6, 16).rotateX(Math.PI / 2), brass, [0, 4.19, -4]); f.put(new THREE.CylinderGeometry(.41, .43, .07, 18), 0x4b4a45, [0, 3.36, -1.6]); f.rod([.32, 3.25, 1.6], [.32, 3.72, 1.6], .035, .045, brass, 8);
    for (const s of [-1, 1]) {
      f.rod([s * .93, 2.86, -4.3], [s * .93, 2.86, 2.9], .022, .022, steel, 5); for (const z of [-4.2, -2.2, -.2, 1.8]) f.rod([s * .78, 2.8, z], [s * .94, 2.86, z], .025, .02, d, 5);
      f.box(.05, .2, 9.2, frame, [s * 1.36, 1.66, -.1]); f.rod([s * 1.2, 1.92, -.6], [s * 1.2, 2, 2.9], .03, .03, steel, 5); f.box(.5, .5, 1.1, c, [s * 1.12, 2.05, -1.75]); f.box(.54, .05, 1.14, d, [s * 1.12, 2.31, -1.75]);
      for (const y of [.55, .95]) f.box(.34, .04, .34, d, [s * 1.2, y, 3.9]); for (const z of [3.74, 4.06]) f.rod([s * 1.32, .5, z], [s * 1.32, 1.7, z], .02, .02, d, 4); f.rod([s * 1.38, 1.9, 4.8], [s * 1.38, 3.1, 4.8], .022, .022, steel, 5);
      f.box(.24, .3, .2, 0x2c2c2a, [s * .95, 1.93, -4.72]); f.put(new THREE.CylinderGeometry(.09, .09, .05, 12).rotateX(Math.PI / 2), 0xe6d9ac, [s * .95, 1.94, -4.84]); f.put(new THREE.CylinderGeometry(.35, .35, .05, 16).rotateX(Math.PI / 2), 0x55544e, [s * 1.18, 1.15, -4.57]); f.box(.16, .3, .3, steel, [s * 1.08, 1.15, -3.1]);
      f.box(.03, .3, .62, own ? 0xd9cfae : 0xb9a35a, [s * 1.375, 2.45, 3.85]);                           // its number plate
    }
    f.box(1.1, .5, .05, 0x1a2224, [0, 3.05, 2.89]); for (let i = 0; i < 4; i++) f.rod([0, 1.3 - i * .13, -5.06 - i * .015], [0, 1.18 - i * .13, -5.06], .035, .035, d, 5);
  },
  tender(f, side) { const own = side === 'A', c = own ? 0x5c6157 : 0x46543f; f.box(2.5, 1.35, 5.9, c, [0, 2.05, 0]); f.box(2.7, .16, 6.1, own ? 0x383936 : 0x5a3026, [0, 1.3, 0]); if (f.fine) { for (const x of [-1, 1]) { f.box(.1, .12, 5.96, 0x383936, [x * 1.25, 2.74, 0]); f.box(.03, 1.1, .05, 0x383936, [x * 1.265, 2.05, 0]); for (const z of [-2.8, 2.8]) f.rod([x * 1.3, 1.4, z], [x * 1.3, 2.7, z], .022, .022, 0xa5a29a, 5); } f.box(2.5, .34, .14, 0x9a2f22, [0, 1.38, 3.05]); } f.ball(1, 0x141313, [0, 2.7, .2], [1.02, .42, 2.4]); if (f.fine) for (let i = 0; i < 26; i++) f.box(.3, .24, .3, 0x1b1918, [(hash(i, 1) - .5) * 1.7, 2.95 + hash(i, 5) * .14, (hash(i, 2) - .5) * 3.6], [i, i * 2, 0]); for (const s of [-1, 1]) { f.box(.12, .4, 5.4, 0x2b2b29, [s * .98, .95, 0]); for (const z of [-1.9, 0, 1.9]) f.wheel(.5, s * .76, z, 0x2a2927, .12); } },
  under(f, L) { const d = 0x26241f; f.box(2.4, .18, L - .7, d, [0, 1.12, 0]); for (const s of [-1, 1]) for (const z of [-L * .27, L * .27]) { f.wheel(.48, s * .76, z, 0x33302a, .12, .5); f.box(.12, .36, .5, d, [s * .95, .78, z]); } for (const z of [-1, 1]) for (const s of [-1, 1]) { f.rod([s * .85, 1.12, z * (L / 2 - .4)], [s * .85, 1.12, z * (L / 2 - .02)], .07, .07, d, 6); f.put(new THREE.CylinderGeometry(.18, .18, .05, 9).rotateX(Math.PI / 2), d, [s * .85, 1.12, z * (L / 2)]); } },
  // The covered van marked for forty men or eight horses
  van(f) { const L = 8.2, c = 0x6b5448; RAIL.under(f, L); f.box(2.6, 2.1, L - .9, c, [0, 2.25, 0]); const g = new THREE.CylinderGeometry(1.42, 1.42, L - .7, f.fine ? 9 : 4, 1, false, -1.2, 2.4).rotateX(-Math.PI / 2); f.put(g, 0x55514a, [0, 2.82, 0], [0, 0, 0], [1, .52, 1]); for (const s of [-1, 1]) { f.box(.06, 1.95, 1.7, 0x5c473c, [s * 1.32, 2.25, 0]); if (hash(L, s) > .4) f.box(.02, 1.8, .9, 0x17130f, [s * 1.36, 2.25, .3]); if (f.fine) { for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) f.box(.05, 2.1, .09, 0x4b3a31, [s * 1.31, 2.25, -L / 2 + .75 + i * 1.34]); f.box(.03, .3, .7, 0xb9b0a0, [s * 1.32, 2.5, -2.3]); } } },
  // An open truck with shells or stores under a sheet
  open(f) { const L = 7.6, c = 0x665a4a; RAIL.under(f, L); f.box(2.6, .1, L - .8, c, [0, 1.25, 0]); for (const s of [-1, 1]) { f.box(.08, .8, L - .8, c, [s * 1.28, 1.7, 0]); f.box(2.6, .8, .08, c, [0, 1.7, s * (L / 2 - .42)]); if (f.fine) for (let i = 0; i < 5; i++) f.box(.05, .8, .1, 0x43392e, [s * 1.33, 1.7, -2.9 + i * 1.45]); } f.ball(1, 0x4c4d3c, [0, 1.95, -1.5], [1.18, .62, 1.7]); f.ball(1, 0x545341, [0, 1.95, 1.5], [1.16, .5, 1.75]); },
  coach(f) { const L = 13.2; RAIL.under(f, L); f.box(2.75, 2.3, L - .7, 0x3f4a3a, [0, 2.35, 0]); f.put(new THREE.CylinderGeometry(1.5, 1.5, L - .5, f.fine ? 9 : 4, 1, false, -1.17, 2.34).rotateX(-Math.PI / 2), 0x5b5a55, [0, 2.95, 0], [0, 0, 0], [1, .5, 1]); for (const s of [-1, 1]) for (let i = 0; i < 14; i++) f.box(.03, .72, .52, 0x141a1c, [s * 1.38, 2.72, -5.7 + i * .88]); },
  ward(f) { const L = 16.4; for (const z of [-1, 1]) { for (const s of [-1, 1]) for (const o of [-1.1, 1.1]) f.wheel(.48, s * .76, z * 5.6 + o, 0x33302a, .12, .5); f.box(2.1, .3, 3, 0x26241f, [0, .85, z * 5.6]); } f.box(2.75, 2.45, L - .6, 0x5c5b46, [0, 2.3, 0]); f.put(new THREE.CylinderGeometry(1.5, 1.5, L - .5, f.fine ? 9 : 4, 1, false, -1.17, 2.34).rotateX(-Math.PI / 2), 0x77766e, [0, 2.98, 0], [0, 0, 0], [1, .5, 1]); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) if (i !== 4) f.box(.03, .66, .8, 0x182022, [s * 1.38, 2.62, -7 + i * 1.75]); f.box(.03, 1.5, 1.5, 0xe4ded0, [s * 1.385, 2.3, 0]); f.box(.04, 1.2, .38, 0xa3261f, [s * 1.39, 2.3, 0]); f.box(.042, .38, 1.2, 0xa3261f, [s * 1.39, 2.3, 0]); } f.box(1.5, .02, 1.5, 0xe4ded0, [0, 3.74, 0]); f.box(1.2, .03, .38, 0xa3261f, [0, 3.745, 0]); f.box(.38, .032, 1.2, 0xa3261f, [0, 3.745, 0]); },
};
// What is left of each when it is too far off to make out: a few blocks of the right size and colour
const AFAR = {
  four: (f, k) => { for (const x of [-1.05, -.35, .35, 1.05]) f.who = Math.round(x / .7 + 1.5), f.box(.42, 1.65, .4, k.coat, [x, .86, 0]); },
  rider: (f, k) => { f.box(.5, .7, 1.7, COATS[1], [0, 1.2, 0]); f.box(.35, 1.1, .5, COATS[1], [0, .6, 0]); f.box(.45, .95, .35, k.coat, [0, 1.95, 0]); },
  pair: (f, k) => { f.box(1.6, .7, 1.7, COATS[0], [0, 1.2, 0]); f.box(1.5, .95, .35, k.coat, [0, 1.95, 0]); },
  mule: f => { f.box(1, .7, 1.5, COATS[1], [0, 1.2, .5]); f.box(.4, 1.6, .4, KIT.A.coat, [.35, .85, -1.1]); },
  wagon: (f, k) => { f.box(1.5, .8, 1.9, COATS[0], [0, 1.2, -3.1]); f.box(1.5, .8, 3.3, k.wagon, [0, 1, .5]); f.box(1.4, .8, 2.8, k.tilt, [0, 1.8, .6]); },
  cooker: (f, k) => { f.box(1.5, .8, 1.9, COATS[2], [0, 1.2, -3]); f.box(1.4, 1, 3, k.wagon, [0, 1, .3]); f.box(.2, 1.2, .2, 0x26231f, [0, 2.1, .75]); },
  cart: (f, k) => { f.box(.6, .8, 1.9, COATS[4], [0, 1.2, -1.7]); f.box(1.2, 1.1, 1.5, k.wagon, [0, 1.2, .75]); },
  gun: (f, k) => { for (let i = 0; i < 3; i++) f.box(1.5, .9, 1.9, COATS[i], [0, 1.2, -8.9 + i * 2.75]); f.box(1.6, 1, .8, k.iron, [0, .9, -.2]); f.box(1.6, 1, .5, k.iron, [0, .9, 2.5]); f.box(.25, .25, 2.4, k.iron, [0, 1.1, 3.2]); },
  lorry: (f, k) => { f.box(1.3, 1, 1.3, k.wagon, [0, 1.1, -2.4]); f.box(2, 2, 1.2, k.wagon, [0, 1.6, -1.1]); f.box(2.15, 1.9, 3.9, k.tilt, [0, 1.9, 1.4]); },
  bus: f => { f.box(1.2, 1, 1.3, 0x5d5f49, [0, 1, -2.7]); f.box(2.05, 2.9, 4.4, 0x5d5f49, [0, 1.8, .3]); f.box(1.7, .5, 3.6, KIT.A.coat, [0, 3.4, .4]); },
  ambulance: (f, k) => { f.box(1, .9, 1.2, 0x6d684c, [0, 1, -1.8]); f.box(1.75, 1.9, 3.4, KIT.A.tilt, [0, 1.45, .6]); },
  car: (f, k) => { f.box(1.4, .8, 3.8, k.iron, [0, .85, 0]); f.box(1, .6, .5, k.coat, [0, 1.5, .8]); },
  engine: f => { f.box(1.8, 1.8, 7, 0x484d43, [0, 2.4, -1.4]); f.box(2.7, 2.6, 2, 0x484d43, [0, 2.4, 3.7]); f.box(2.4, 1.2, 9.5, 0x2b2b29, [0, .9, 0]); f.box(.5, 1, .5, 0x2b2b29, [0, 3.7, -4]); },
  tender: f => { f.box(2.6, 2.4, 6, 0x232422, [0, 1.6, 0]); },
  van: f => { f.box(2.6, 2.3, 7.4, 0x6b5448, [0, 2.2, 0]); f.box(2.3, .3, 7.4, 0x55514a, [0, 3.45, 0]); f.box(2.2, .7, 6.4, 0x26241f, [0, .7, 0]); },
  open: f => { f.box(2.6, 1, 6.8, 0x665a4a, [0, 1.65, 0]); f.box(2, .6, 6, 0x4c4d3c, [0, 2.2, 0]); f.box(2.2, .7, 6.4, 0x26241f, [0, .7, 0]); },
  coach: f => { f.box(2.75, 2.5, 12.5, 0x3a4436, [0, 2.3, 0]); f.box(2.4, .4, 12.5, 0x5b5a55, [0, 3.6, 0]); f.box(2.2, .7, 11, 0x26241f, [0, .7, 0]); },
  ward: f => { f.box(2.75, 2.5, 15.8, 0x5c5b46, [0, 2.3, 0]); f.box(2.4, .4, 15.8, 0x77766e, [0, 3.6, 0]); f.box(2.77, 1.4, 1.4, 0xb08a80, [0, 2.3, 0]); f.box(2.2, .7, 14, 0x26241f, [0, .7, 0]); },
};
// fine: 2 close by, 1 further off, 0 in the distance
export const shape = (kind, side, fine) => { const f = new Forge(fine > 1); if (fine) (ROAD[kind] || RAIL[kind])(f, side); else AFAR[kind](f, KIT[side]); return f.done(); };
// Ten metres of double track: stone, sleepers and rails, with a bank under it for uneven ground. Middle at 0, rails' top at 0
export function track() {
  const f = new Forge(true), stone = 0x77706a; const away = []; const lay = (X, Y, color) => { const mid = X.length / 2, D = X.map(() => 0); for (let i = mid; i < X.length; i++) { D[i] = D[i - 1] + (i > mid ? Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) - X[i] + X[i - 1] : 0); D[X.length - 1 - i] = -D[i]; } const g = new THREE.BufferGeometry(), P = []; for (let i = 0; i < X.length - 1; i++) { const a = [X[i], Y[i]], b = [X[i + 1], Y[i + 1]]; away.push(D[i], D[i + 1], D[i + 1], D[i], D[i + 1], D[i]); P.push(a[0], a[1], 5.05, b[0], b[1], 5.05, b[0], b[1], -5.05, a[0], a[1], 5.05, b[0], b[1], -5.05, a[0], a[1], -5.05); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); f.put(g, color); };
  lay([-3.9, -3.5, 3.5, 3.9], [-.62, -.24, -.24, -.62], stone); const from = f.P.length / 3; lay([-15, -11.5, -8, -6.2, -5.2, -4.4, 4.4, 5.2, 6.2, 8, 11.5, 15], [-7.2, -4.9, -2.45, -1.35, -.83, -.6, -.6, -.83, -1.35, -2.45, -4.9, -7.2], 0x55592f); const to = f.P.length / 3;
  for (const c of [-1.8, 1.8]) { for (let i = 0; i < 15; i++) f.box(2.6, .14, .26, hash(i, c) < .5 ? 0x4a3e32 : 0x574a3c, [c + (hash(i, c + 3) - .5) * .08, -.2, -4.66 + i * .667]); for (const s of [-.75, .75]) { f.box(.07, .15, 10.06, 0x5b4a3e, [c + s, -.08, 0]); f.box(.045, .012, 10.06, 0xb8b6b0, [c + s, 0, 0]); } } const g = f.done(), kind = new Float32Array(f.P.length / 3 * 2); for (let i = 0; i < to; i++) { kind[i * 2] = i < from ? 2 : 1; kind[i * 2 + 1] = away[i]; } g.setAttribute('kind', new THREE.BufferAttribute(kind, 2)); return g;         // kind: 2 bed, 1 bank; and how much longer the way down the slope is than its shadow on the map
}
// The bank wears the grass and earth of soil.js, the bed its broken stone: both by their place on the map, so no two lengths look alike
function banked(m) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, PICTURES);
    s.vertexShader = 'attribute vec2 kind; varying float vKind, vDown; varying vec3 vOnMap;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vKind = kind.x; vDown = position.y; { vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vOnMap = (modelMatrix * w).xyz; vec4 x = vec4(1., 0., 0., 0.);\n#ifdef USE_INSTANCING\n x = instanceMatrix * x;\n#endif\n vOnMap += normalize((modelMatrix * x).xyz) * kind.y; }');
    s.fragmentShader = 'precision highp sampler2DArray; uniform highp sampler2DArray skin, grain; varying float vKind, vDown; varying vec3 vOnMap;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 lump = vec2(0.); if (vKind > .5) { vec2 p = vOnMap.xz; vec3 wide = texture(grain, vec3(p / 23., 6.)).rgb, near;
        if (vKind > 1.5) { near = texture(grain, vec3(p / 1.3, 5.)).rgb; lump = texture(skin, vec3(p / 1.3, 5.)).rg * 2. - 1.; diffuseColor.rgb *= max(1. + (near * 2. - 1.) * 1.3 + (wide * 2. - 1.) * .5, .2); }
        else { float bare = smoothstep(.54, .68, wide.g * .6 + texture(grain, vec3(p.yx / 7.1, 8.)).g * .4 + smoothstep(-1.6, -.5, vDown) * .1), layer = bare > .5 ? 4. : 0.; near = texture(grain, vec3(p / 3.1, layer)).rgb; lump = texture(skin, vec3(p / 3.1, layer)).rg * 2. - 1.; diffuseColor.rgb = mix(vec3(.098, .1, .045), vec3(.17, .13, .085), bare) * max(1. + (near * 2. - 1.) * 1.1 + (wide * 2. - 1.) * .9, .2); } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vKind > .5) normal = normalize(normal + (viewMatrix * vec4(lump.x, 0., -lump.y, 0.)).xyz * .8);'); };
  m.customProgramCacheKey = () => 'railway bank'; return m;
}
const MOVE = /* glsl */`attribute vec4 joint; attribute vec3 gone; vec3 moved(vec3 p, out float a) { a = 0.; if (joint.x == 0.) return p; a = joint.x < 0. ? gone.x / joint.x : joint.x * sin(gone.x * 4.1 + joint.w); float s = sin(a), c = cos(a); vec2 q = p.yz - joint.yz; return vec3(p.x, joint.yz + vec2(c * q.x - s * q.y, s * q.x + c * q.y)); }\n`;
export function rollingMaterial(still = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide }); if (still) return banked(m); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', MOVE + 'void main() {').replace('#include <beginnormal_vertex>', 'float swung; vec3 there = moved(position, swung); if (gone.z > 0.) { float k = floor(joint.w / 62.83185 + .01) + fract(gone.y * 91.7) * 7.; there.xy += (fract(sin(k * vec2(12.9, 78.2)) * 437.5) - .5) * vec2(5., 7.) * vec2(1., max(0., gone.z - .5) * 2.) * gone.z; } vec3 objectNormal = normal; { float s = sin(swung), c = cos(swung); objectNormal.yz = vec2(c * normal.y - s * normal.z, s * normal.y + c * normal.z); }').replace('#include <begin_vertex>', 'vec3 transformed = there;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= gone.y;'); }; m.customProgramCacheKey = () => 'rolling'; return m;
}
