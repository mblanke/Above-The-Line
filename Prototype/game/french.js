// The French side of the award scene: horizon blue, the képi, stripes on the cuff, and the three awards. Medals are in millimetres, y = 0 is where they hang from.
// What each shape is based on, and what is only general knowledge, is in docs/lafayette.md
import * as THREE from 'three';
import { Figure, KIT, skin, stuff, metal } from './figures.js';
import { MAKE, TOOLS, pin } from './medals.js';

const { arm, turned, cross, inset, beads, slabOf, put, link, relief, face, type, wreath, ribbon, stripes, silk, wrap, enamel, mat, pol, TAU, GOLD, SILVER } = TOOLS;
Object.assign(KIT, {
  french: { coat: '#74859a', legs: '#74859a', boot: '#3a2417', cap: '#74859a', band: '#74859a', peak: '#1a1512', belt: '#5a3319', button: '#a08548' },
  mecano: { coat: '#4c5a70', legs: '#4c5a70', boot: '#2a1d12', cap: '#74859a', band: '#74859a', peak: '#1a1512', belt: '#3f2718', button: '#7d7a70' } });

// ---------- the awards ----------
const BRONZE = () => mat('florence', { color: '#8a6440', metalness: .9, roughness: .4, emissive: '#170e06' }), SILK = {
  croix: () => silk('croix', wrap(stripes('croix', 37, '#33553b', [[0, 1, '#a3262c'], [36, 37, '#a3262c'], ...Array.from({ length: 7 }, (_, i) => { const x = 37 / 8 * (i + 1); return [x - .75, x + .75, '#a3262c']; })])), true),
  militaire: () => silk('militaire', wrap(stripes('militaire', 37, '#e0b13a', [[0, 6, '#2f5e3c'], [31, 37, '#2f5e3c']])), true), legion: () => silk('legion', wrap(stripes('legion', 37, '#a5161f', [])), true) };
// The head of the Republic, looking left, about 1 high. cap: the soft cap of 1793; otherwise a wreath of corn and laurel in her hair
const marianne = (g, k, cap) => { g.save(); g.scale(k, k); g.beginPath(); for (const [i, p] of [[-.13, -.36], [-.23, -.2], [-.22, -.1], [-.31, .03], [-.235, .06], [-.255, .11], [-.225, .14], [-.24, .19], [-.18, .26], [-.05, .23], [-.02, .42], [-.14, .5], [.24, .5], [.16, .3], [.2, .1], [.16, -.3]].entries()) i ? g.lineTo(...p) : g.moveTo(...p); g.closePath(); g.fill(); g.beginPath(); if (cap) { g.moveTo(-.21, -.2); g.bezierCurveTo(-.24, -.5, .0, -.58, .1, -.46); g.bezierCurveTo(.34, -.46, .42, -.18, .33, .06); g.bezierCurveTo(.3, .2, .2, .2, .1, .16); g.bezierCurveTo(.12, 0, .02, -.12, -.21, -.2); } else { g.ellipse(.04, -.2, .25, .24, 0, 0, 7); g.moveTo(.35, .06); g.ellipse(.22, .06, .13, .16, 0, 0, 7); } g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = .025; g.strokeStyle = '#000'; if (cap) { g.beginPath(); g.moveTo(-.2, -.17); g.bezierCurveTo(-.04, -.1, .05, .02, .07, .17); g.stroke(); } else for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(-.12 + i * .068, -.3 + i * i * .012, .02, .075, .5 + i * .16, 0, 7); g.stroke(); } g.beginPath(); g.arc(-.15, -.08, .02, 0, 7); g.stroke(); g.restore(); };
const around = (g, text, r, px, gap, start = 0) => { for (let i = 0; i < text.length; i++) { g.save(); g.rotate(start + (i - (text.length - 1) / 2) * gap); type(g, text[i], 0, -r, px, 'Arial, sans-serif'); g.restore(); } };
const disc = (G, m, r, thick, z) => put(G, new THREE.CylinderGeometry(r, r * 1.03, thick, 64).rotateX(Math.PI / 2), m, z), rim = (G, m, r, t, z) => put(G, new THREE.TorusGeometry(r, t, 8, 72), m, z), DROP = [[41, -2.2], [39, .5], [26, 1.1], [10, .9], [0, .2]];
// The palm of an army citation: a curved stem with leaves on both sides, 28 mm long
function palm(G, y, m) {
  const L = new THREE.Group(); L.position.set(0, y, 1.9); L.rotation.z = Math.PI / 2 - .12; G.add(L); const at = t => [2.6 * Math.sin(t * 1.9) - 1.3, -14 + 28 * t], leaf = len => { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([.85 * Math.sin(Math.PI * Math.pow(t, .75)), t * len]); } return [...P, ...P.slice(1, -1).reverse().map(([x, z]) => [-x, z])]; };
  put(L, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(...at(i / 11), .5))), 40, .42, 8), m); for (let i = 0; i < 13; i++) { const t = .12 + i / 12 * .86, [x, q] = at(t); for (const o of [-1, 1]) put(L, slabOf(leaf(7.4 * (1 - Math.pow(Math.abs(t - .42) * 1.35, 2)) + 1.2), .8, .3), m, i % 2 * .12, x, q, -o * (.62 - t * .22)); }
}
MAKE.croix = () => {
  const G = new THREE.Group(), C = new THREE.Group(), m = BRONZE(); G.add(C); C.position.y = -24; const p = cross(4, 18.5, 3.2, 9.6, { hollow: 1.5 }); put(C, slabOf(p, 2.2, .5), m); put(C, slabOf(inset(p, -1.4), .5, .2), mat('florencedark', { color: '#5c4029', metalness: .9, roughness: .5 }), 2);
  const blade = [[-.8, -16], [.8, -16], [.8, 17], [0, 19.4], [-.8, 17]], guard = [[-3.2, -13.4], [3.2, -13.4], [3.2, -12.2], [-3.2, -12.2]]; for (const o of [-1, 1]) { const S = new THREE.Group(); S.rotation.z = o * Math.PI / 4; S.position.z = .1 + o * .25; C.add(S); put(S, slabOf(blade, 1.3, .4), m); put(S, slabOf(guard, 1.7, .5), m); put(S, new THREE.SphereGeometry(1.2, 14, 10), m, .7, 0, -16.6); }
  disc(C, m, 8.4, 1.4, 2.4); rim(C, m, 8.2, .42, 3.1); rim(C, m, 5.9, .25, 3.1); const look = { color: '#c08f5c', roughness: .3, deep: 7 }; face(C, relief('croixtext', 18, 18, g => { around(g, 'REPUBLIQUE FRANÇAISE', 6.35, 1.55, .29); }, look), 3.16); face(C, relief('croixhead', 12, 12, g => marianne(g, 10.4, true), look), 3.18);
  link(G, m, -2.6, 2.7, .5); ribbon(G, SILK.croix(), 37, DROP); palm(G, 19, BRONZE()); return G;
};
MAKE.militaire = () => {
  const G = new THREE.Group(), C = new THREE.Group(), s = SILVER(), g = GOLD(); G.add(C); C.position.y = -32; disc(C, s, 11.6, 1.2, .2); wreath(C, s, 12, 15, 5, 1.25, .7, { from: 0, to: TAU }); for (let k = 0; k < 4; k++) { const [x, y] = pol(12, k * Math.PI / 2); put(C, slabOf([[-1.1, -2.2], [1.1, -2.2], [1.1, 2.2], [-1.1, 2.2]], 2.2, .5), g, .5, x, y, k * Math.PI / 2 + Math.PI / 2); }
  disc(C, enamel('bleu', '#1c3f9a'), 9, .5, 1.1); rim(C, g, 9.1, .4, 1.3); rim(C, g, 6.3, .35, 1.3); disc(C, g, 6.2, .8, 1.2); const look = { color: '#e0ad4b', roughness: .22, deep: 7 }; face(C, relief('mmtext', 19, 19, q => { around(q, 'REPUBLIQUE FRANÇAISE', 7.6, 1.6, .26); around(q, '1870', 7.6, 1.5, .24, Math.PI); }, look), 1.42); face(C, relief('mmhead', 12, 12, q => marianne(q, 10.6, false), { ...look, color: '#c98f33' }), 1.68);
  // the trophy it hangs from: a breastplate on crossed guns, with blades and an anchor behind it
  const T = new THREE.Group(); T.position.y = -13; G.add(T); for (const o of [-1, 1]) { const q = put(T, new THREE.CylinderGeometry(1.05, 1.5, 17, 16), s, .2, 0, -.6, o * 1.12); q.scale.z = .8; const e = put(T, new THREE.TorusGeometry(1.15, .35, 8, 20).rotateX(Math.PI / 2), s, .2, -o * 7.5, 3.1, o * 1.12); e.scale.z = .8; for (const [a, l] of [[.42, 9.6], [.7, 9]]) put(T, slabOf([[-.42, 0], [.42, 0], [.42, l - 1.4], [0, l], [-.42, l - 1.4]], .8, .25), s, -.6, 0, 0, -o * a); } put(T, new THREE.TorusGeometry(4.6, .55, 8, 30, Math.PI), s, -.2, 0, -1.6, Math.PI);
  put(T, slabOf([[-2.4, -4.4], [2.4, -4.4], [2.9, -1.4], [3.6, 1.4], [3.1, 3.8], [1.5, 4.4], [.9, 3.4], [-.9, 3.4], [-1.5, 4.4], [-3.1, 3.8], [-3.6, 1.4], [-2.9, -1.4]], 2.4, .9, 4), s, .4); for (const o of [-1, 1]) put(T, new THREE.SphereGeometry(1.4, 16, 12), s, 2.2, o * 1.45, 1.3).scale.z = .45;
  link(G, s, -2.4, 2.9, .5); ribbon(G, SILK.militaire(), 37, DROP); return G;
};
MAKE.legion = () => {
  const G = new THREE.Group(), C = new THREE.Group(), s = SILVER(), g = GOLD(), white = enamel('white', '#efece2'), leaf = enamel('leaf', '#1f6a35'); G.add(C); C.position.y = -39; wreath(C, leaf, 13.6, 22, 4.4, 1.25, .1, { from: Math.PI, to: TAU }); wreath(C, leaf, 13.6, 22, 4.4, 1.5, .1, { from: 0, to: Math.PI, oak: true });
  for (let k = 0; k < 5; k++) { const a = -k * TAU / 5, P = arm(4, 19.4, 2.6, 8.4, { cut: 4.6 }); put(C, slabOf(turned(P, a), 1.8, .5), s); put(C, slabOf(turned(inset(P, -.95), a), .8, .3), white, 1.55); for (const o of [-1, 1]) { const [x, y] = turned([[o * 8.4, 19.6]], a)[0]; put(C, new THREE.SphereGeometry(1.15, 16, 12), s, .9, x, y); } }
  disc(C, s, 7.7, 1.4, 2.3); disc(C, enamel('bleu', '#1c3f9a'), 7.1, .4, 3); rim(C, g, 7.2, .32, 3.15); rim(C, g, 4.9, .3, 3.15); disc(C, g, 4.8, .6, 3); const look = { color: '#e0ad4b', roughness: .22, deep: 7 }; face(C, relief('lhtext', 16, 16, q => { around(q, 'REPUBLIQUE FRANÇAISE', 5.95, 1.32, .265); around(q, '1870', 5.95, 1.25, .25, Math.PI); }, look), 3.24); face(C, relief('lhhead', 10, 10, q => marianne(q, 8.4, false), { ...look, color: '#c98f33' }), 3.38);
  const W = new THREE.Group(); W.position.y = -11.4; W.scale.set(1.12, .92, 1); G.add(W); wreath(W, leaf, 6.2, 11, 3.6, 1.05, .2, { from: Math.PI, to: TAU }); wreath(W, leaf, 6.2, 11, 3.6, 1.3, .2, { from: 0, to: Math.PI, oak: true }); link(G, s, -3, 2.9, .5); ribbon(G, SILK.legion(), 37, DROP); return G;
};
// The pilot's badge: a silver wreath with a star, a wing laid across it
function brevet(fig, x, y) { const G = new THREE.Group(), s = metal('#b9b9b4', .32); wreath(G, s, 17, 22, 5, 1.4, 1, { from: 0, to: TAU }); const P = Array.from({ length: 10 }, (_, i) => pol(i % 2 ? 1.5 : 3.6, i * Math.PI / 5)); put(G, slabOf(P, 1.6, .5), metal('#c39a4a', .3), 1.4, 0, 17); for (let i = 0; i < 9; i++) for (const o of [-1, 1]) { const q = put(G, slabOf([[0, 0], [9.5 - i * .5, -1.6], [10 - i * .5, -.2], [1, 1.7]], 1.2, .4), s, 1.5 - i * .05, o * (1.5 + i * 2.1), 1.8 - Math.pow(i / 8, 2) * 3.2, 0); if (o < 0) q.rotation.y = Math.PI; q.rotation.z = (o > 0 ? -1 : 1) * .5; } return pin(fig, G, x, y, { lift: .0015 }); }

// ---------- the men ----------
const oval = (P, rx = .0905, rz = .11, z0 = -.008) => { const g = new THREE.LatheGeometry(P.map(([a, b]) => new THREE.Vector2(a, b)), 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * rx, p.getY(i), p.getZ(i) * rz + z0); g.computeVertexNormals(); return g; }, made = {};
const visor = () => made.visor ||= skin((x, y, z) => { const r = Math.hypot(x / .0905, (z + .008) / .11), out = Math.hypot(x / .086, (z - .018) / .118), drop = .05 - Math.max(0, z - .07) * .5 - x * x * 1.6; return Math.max((out - 1) * .086, (.97 - r) * .0905, Math.abs(y - drop) - .0016, .02 - z); }, [-.1, .0, .0, .1, .07, .15], .0024);
function kepi(fig, officer) {
  const hat = new THREE.Group(), cloth = stuff('#74859a'), gold = metal('#b98f3e', .4), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; hat.add(o); return o; }; hat.position.y = .006; hat.rotation.set(-.03, 0, -.03); fig.head.add(hat);
  add(made.body ||= oval([[.975, .04], [1, .042], [1.004, .062], [.985, .1], [.95, .132], [.935, .138], [.9, .14], [.6, .137], [0, .1355]]), cloth); const v = add(visor(), stuff('#15110e', 'leather', { clearcoat: 1, clearcoatRoughness: .12 })); v.castShadow = true; add(made.cord ||= oval([[1.01, .054], [1.028, .057], [1.028, .061], [1.01, .064]]), stuff('#241a13', 'leather'));
  for (const o of [-1, 1]) { const b = add(new THREE.SphereGeometry(.0062, 14, 10), gold); b.position.set(o * .0875, .059, .02); } if (officer) for (let i = 0; i < officer; i++) add(oval([[.99 - i * .008, .09 + i * .011], [1.003 - i * .009, .092 + i * .011], [1.001 - i * .009, .096 + i * .011], [.985 - i * .008, .098 + i * .011]]), gold);
}
// Stripes on both cuffs. kind: caporal, sergent, adjudant, officer; n: how many
const RANK = { caporal: ['#2c3446', 2, .5], sergent: ['gold', 1, .5], adjudant: ['silver', 1, 0], officer: ['gold', 1, 0] };
function galons(fig, kind, n) { const [c, k, slant] = RANK[kind], m = c === 'gold' ? metal('#c79a45', .42) : c === 'silver' ? metal('#c9c8c2', .4) : stuff(c); for (const { f, o } of fig.arms) for (let i = 0; i < (n || k); i++) { const g = new THREE.TorusGeometry(.0492, .0036, 8, 48); g.rotateX(Math.PI / 2); g.scale(1, 1.15, 1.02); const t = new THREE.Mesh(g, m); t.position.set(0, -.19 + i * .0125, .005); t.rotation.set(slant * .6, 0, 0); t.scale.z = 1 / Math.cos(slant * .6); t.castShadow = t.receiveShadow = true; f.add(t); void o; } }
// pilot: true for one with a badge; rank: see RANK
export function frenchman({ look, fine = false, tall = 1, pilot = true, rank = 'sergent', n = 0, hat = 'kepi' } = {}) { const f = new Figure(pilot ? 'french' : 'mecano', { fine, look, tall, officer: false, cap: hat === 'side' ? 'side' : 'none' }); if (hat === 'kepi') kepi(f, rank === 'officer' ? n || 1 : 0); if (pilot) { brevet(f, -.092, 1.238); galons(f, rank, n); } return f; }
// What you wear by now. ORDER is the order on the chest, starting from the middle
const ORDER = ['legion', 'militaire', 'croix'];
export const rankOf = (id, before) => { const k = [...before, id]; return k.includes('galon3') ? 'officer' : k.includes('galon2') ? 'adjudant' : k.includes('galon1') ? 'sergent' : 'caporal'; };
export function decorate(me, id, before) { const list = ORDER.filter(k => k === id || before.includes(k)), gap = .0405, x0 = .1 - (list.length - 1) * gap / 2; let thing = null; list.forEach((k, i) => { const G = pin(me, k, x0 + i * gap, 1.318, { lift: .0085, k: .96 }); if (k === id) thing = G; }); return thing; }
export const LOW = { croix: -.008, militaire: -.014, legion: -.016 };
