// The award scene: evening on your own airfield, your aircraft behind you, the men drawn up, and the medal seen from as near as your own hand.
// The airfields, the aircraft and the medals are real. The parade itself is staged for the game.
import * as THREE from 'three';
import { Figure, load, light, mapping, closeup } from './people.js';
import { LIFT } from './soil.js';
import { MAKE, pin, atThroat, wings } from './medals.js';
import { wear, extra, TRESSE, sight } from './insignia.js';
import { GALONS, LOW, brevet, decorate } from './french.js';

const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V = (...q) => new THREE.Vector3(...q), FACING = -.82;
// Where each award is worn: [x, y] on the chest, metres
export const BADGE = { C: [.1, 1.158], A: [.125, 1.343] }, WORN = { mc: [.104, 1.297], dso: [.104, 1.297], mc2: [.104, 1.297], dso2: [.104, 1.297], iron2: [-.0175, 1.334], iron1: [.1, 1.238], house: [.09, 1.345] };
// The men, their clothes and their faces. Fetched before the scene is built; the second time they are already there
const FRENCH = { kit: 'french_officer', crew: 'french_mechanic', me: 'aldous', co: 'bern', men: ['fenn', 'emil', 'gus', 'carl', 'hob', 'dirk', 'aldous', 'bern'], extra: GALONS };
// What officers wore in a campaign, where it is not the coat of 1917: the wrapped-over jacket of 1916, the blouse with hidden buttons in 1918. docs/insignia.md
export const COAT = { sq24: 'british_early', circus: 'german_bluse' };
export const cast = (theirs, french, id) => french ? FRENCH : ({ kit: COAT[id] || (theirs ? 'german_officer' : 'british_officer'), crew: theirs ? 'german_mechanic' : 'british_mechanic', me: theirs ? 'emil' : 'aldous', co: theirs ? 'carl' : 'bern', men: theirs ? ['hob', 'aldous', 'fenn', 'dirk', 'gus', 'emil', 'carl', 'bern'] : ['carl', 'emil', 'fenn', 'hob', 'gus', 'aldous', 'dirk', 'bern'], extra: theirs ? TRESSE : [] });
// nco: you are not yet an officer, and wear the plainer tunic of the men
export const ready = (theirs, french = false, nco = false, id = '') => { const c = cast(theirs, french, id); const near = nco || !french ? [c.kit, c.crew] : [c.kit]; return Promise.all([load(near, [c.me, c.co], [0], c.extra), load([c.kit, c.crew], c.men, [1]), closeup(...near)]); };

// Metal and enamel mirror the sky of the field; cloth only a little
const shine = (g, env) => g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh) return; const m = o.material; if (m.envMap !== env) { m.envMap = env; m.envMapIntensity = m.metalness > .5 ? 1.25 : m.clearcoat > .9 ? 1.1 : .6; m.needsUpdate = true; } });
// Everything a ceremony of this side is made of, built once ahead of time and in pieces (pieces.js), for the graphics card to get its programs ready. Nobody sees it. Returns the group, and close() for when that is done
export function* wardrobe(theirs, french, awards, env, id = '') {
  light.env = env; const C = cast(theirs, french, id), g = new THREE.Group(), men = [], man = (kit, o) => { const f = new Figure(kit, o); men.push(f); g.add(f.group); return f; };
  const me = man(C.kit, { face: C.me, ...(french ? { extra: ['galon_caporal'] } : {}) }); yield; man(C.kit, { face: C.co }); yield; for (const [i, face] of C.men.entries()) { man(i % 2 ? C.kit : C.crew, { face, lod: 1, seed: i }); yield; }
  yield* mapping(C.kit, 'front'); yield* mapping(C.kit, 'top'); yield; if (!french) { yield* mapping(C.crew, 'front'); yield; } french ? brevet(me) : wings(me, ...BADGE[theirs ? 'C' : 'A']); yield; if (theirs) { atThroat(me); wear(me, 'hauptmann'); } else if (!french) { wear(me, 'colonel'); yield; wear(man(C.kit, { face: C.men[0], lod: 1 }), 'captain', 'cuff'); yield; wear(man(C.crew, { face: C.men[1], lod: 1 }), 'flight'); } yield;
  for (const id of awards) { if (WORN[id]) pin(me, id, ...WORN[id]); else if (french) decorate(me, id, []); yield; }
  shine(g, env); return { group: g, close: () => men.forEach(f => f.skeleton.dispose()) };
}

// Who stands in the line, from the right: his rank, and where he wears it. The first four fly. In 1917 an officer could have his rank on the cuff or on the shoulder
const LINE = { A: [['captain', 'cuff'], ['first'], ['second', 'cuff'], ['sergeant', 'crew'], ['flight'], , ['corporal'], , , ['sergeant'], , , ['corporal']], C: [['ober'], ['leutnant'], ['leutnant'], ['vizefeldwebel', 'crew'], ['vizefeldwebel'], , ['unteroffizier'], , , ['unteroffizier']], F: [['officer'], ['adjudant'], ['sergent'], ['caporal'], ['adjudant'], , ['sergent'], , , ['caporal']] };
const DEG = Math.PI / 180, hash = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
// A slow, never quite repeating drift from -1 to 1
const sway = (t, i, k) => Math.sin(t * (.31 + .17 * hash(i, k)) + 6.3 * hash(i, k + 1)) * .6 + Math.sin(t * (.73 + .3 * hash(i, k + 2)) + 6.3 * hash(i, k + 3)) * .4;
// How one man of the line stands at t. The officers and every fourth man are at attention: heels together, thumbs on the seams. The others stand easy, each in his own way
// beside: how far to the side of the pilot in front he stands; glad: 0 to 1, something good has just happened in front of him
export function bearing(f, i, pilot, beside, t = 0, glad = 0) {
  const r = k => hash(i, k), stiff = pilot || i % 4 === 1, slack = stiff ? .3 : 1, side = r(1) < .5 ? -1 : 1, J = f.plan.B.J, foot = o => J[f.id('foot' + (o ? '.L' : '.R'))].clone(), way = stiff ? 0 : Math.floor(r(10) * 4.999), hip = way >= 3 || way === 0 && r(3) < .5;
  // A man at ease does not stay on one leg: every ten seconds or so he puts his weight on the other, heel up, a small step, down again. load: 1 all on the left leg, -1 on the right
  const spell = 8 + 7 * r(18), go = t / spell + r(19), turn = Math.floor(go), late = (go - turn) * spell / 1.3, other = turn % 2 ? -1 : 1, load = !hip ? 0 : stiff ? side : side * other * (2 * ease(late) - 1), stepping = hip && !stiff && late < 1 ? Math.sin(Math.PI * late) : 0;
  f.rest(); const shift = sway(t * .5, i, 20), lean = stiff ? shift * .005 : hip ? load * .036 + .010 * shift : side * .008 + shift * .02, wide = stiff ? -.052 : hip ? .008 + r(2) * .02 : .02 + r(2) * .05; f.move.set(lean, -(stiff ? .004 : .006 + wide * wide * .5) - .004 * stepping, stiff ? 0 : sway(t * .4, i, 24) * .008);
  for (const o of [0, 1]) { const s = o ? 1 : -1, free = hip ? cl(-s * load, 0, 1) : 0, to = foot(o); to.x += s * (wide + .035 * free); to.z += free * (.05 + .05 * r(4)); if (!stiff && !hip) to.z += s * (r(4) - .5) * .05; to.y += .012 * stepping * free; f.leg(o, to, { toe: (stiff ? 18 : 8 + r(5 + o) * 14) + free * 9, knee: V(s * (stiff ? .3 : .16 + .16 * free), 0, 1), heel: stepping * 9 * (s * side * other < 0 ? 1 : 0) }); }
  const breath = Math.sin(t * (1.35 + .35 * r(6)) + 6 * r(7));
  f.lean((stiff ? -1.8 : hip ? .6 : -.6) + (r(7) - .5) * 4 * slack + breath * .3, -lean * 62 + shift * .3, (r(9) - .5) * 9 * slack + sway(t * .6, i, 28) * 3 * slack); f.breathe(breath * .8);
  if (way === 1 || way === 2) for (const o of [0, 1]) f.arm(o, V((o ? 1 : -1) * .07, .985 + (o ? .025 : 0), -.178 - (o ? .012 : 0)), { pole: V(o ? 1 : -1, -.25, -.45), fingers: V((o ? -1 : 1) * .6, -.8, -.08), palm: V(0, .1, -1), grip: 'clasp' });
  else if (way === 3) for (const o of [0, 1]) f.arm(o, V((o ? 1 : -1) * (.085 + .01 * o), .965 + (o ? .012 : 0), .2), { pole: V(o ? 1 : -1, -.45, -.6), fingers: V((o ? -1 : 1) * .8, -.58, .14), palm: V(0, -.15, -1), grip: 'clasp' });
  else if (way === 4) f.arm(side > 0 ? 1 : 0, V((side > 0 ? 1 : -1) * .175, 1.055, .125), { pole: V(side, -.45, -.6), fingers: V(-side * .72, -.55, .35), palm: V(-side * .3, -.25, -1), grip: 'hold' });
  for (const o of [0, 1]) if (way === 0 || way === 4 && o !== (side > 0 ? 1 : 0)) f.hang(o, stiff ? .5 : 1 + .8 * r(30 + o));
  // most watch what goes on in front of them; now and then one looks at his neighbour, the aircraft or the sky, and his eyes go there before his head does
  const to = Math.atan2(-beside, 3.9) / DEG, every = 5 + 5 * r(11), c = Math.floor(t / every + r(12)), u = (t / every + r(12) - c) * every, bored = k => hash(i * 7 + k, 31) < (stiff ? .12 : .3) ? [(hash(i + k, 32) - .5) * 70, (hash(i + k, 33) - .35) * 14] : [to, -1.5], a = bored(c - 1), b = bored(c), q = ease(u / .8), e = ease(u / .12), at = j => a[j] + (b[j] - a[j]) * e, neck = stiff ? .3 : .62;
  const yaw = (a[0] + (b[0] - a[0]) * q) * neck + sway(t, i, 40) * 1.6, up = (a[1] + (b[1] - a[1]) * q) * .6 + (r(13) - .6) * 5 + sway(t, i, 44) * 1.1; const word = !stiff && r(23) < .4 ? cl(glad * 2 - .9, 0, 1) : 0, aside = word * (r(24) < .5 ? -1 : 1) * 24, yes = glad * (r(25) < .5 ? 1 : 0) * 5 * Math.max(0, Math.sin(t * 6.5 + 6 * r(26))) * (Math.sin(t * 1.3 + 6 * r(27)) > .2 ? 1 : 0); f.look(yaw + aside, up - yes, (r(14) - .5) * 7 * slack + sway(t, i, 48) * .8);
  f.live(t + 9 * r(15), { yaw: cl(at(0) - yaw, -16, 16), up: cl(at(1) - up, -9, 9), smile: cl((r(16) < .3 ? .22 + .1 * sway(t, i, 52) : 0) + glad * (.25 + .6 * r(20)) * (r(21) < .8 ? 1 : .2), 0, 1), raise: Math.max(0, sway(t, i, 56) - .72) + glad * .3 * r(22), frown: r(17) < .35 ? .25 * (1 - glad) : 0, talk: word });
}

export class Ceremony {
  // w: { scene, cam, sky, sun, sunDir, flash, ground, env, park(type, livery, at, psi) } from the game; at: [north, east]; award: see STEPS in campaign.js; side: A or C
  constructor(w, { at, award, theirs, french = false, mine, lead, coats, rung = {}, before = [], id: war = '' }) {
    Object.assign(this, { w, award, theirs, t: 0 }); const g = this.group = new THREE.Group(), h = this.h = w.ground(...at); this.at = at; this.F = V(Math.sin(FACING), 0, Math.cos(FACING)); this.L = V(Math.cos(FACING), 0, -Math.sin(FACING)); this.O = V(at[1], h, -at[0]);
    const stand = (f, a, b, turn = 0) => { const p = this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b); p.y = w.ground(-p.z, p.x); f.group.position.copy(p); f.group.rotation.y = FACING + turn; g.add(f.group); return f; };
    light.env = w.env; const C = cast(theirs, french, war), badge = f => french ? brevet(f) : wings(f, ...BADGE[theirs ? 'C' : 'A']), galon = r => french ? { extra: r ? ['galon_' + r] : [] } : { extra: extra(r) };
    // you
    const me = this.me = stand(new Figure(rung.nco ? C.crew : C.kit, { face: C.me, seed: 1, ...galon(french ? rung.stripes || 'caporal' : rung.badge) }), 0, 0); badge(me); const id = award.id, has = k => before.includes(k); this.thing = null;
    if (french) this.worn = { view: 'stripes' }; if (theirs) { this.worn = wear(me, rung.badge || 'leutnant'); if (has('iron1') || id === 'house' || id === 'merit') pin(me, 'iron1', ...WORN.iron1, { long: .02 }); if (id === 'merit') { this.thing = atThroat(me); this.spot = this.thing.cross; this.low = -.031; } }
    else if (french) { this.thing = this.spot = decorate(me, id, before); this.low = LOW[id]; }
    else { this.worn = wear(me, rung.badge || 'captain'); if (/^star/.test(id)) { const s = this.worn.strap[0]; this.thing = s.at(-1); this.spot = s[Math.floor(s.length / 2)]; } if (id.startsWith('dso') && has('mc')) pin(me, has('mc2') ? 'mc2' : 'mc', .121, 1.296, { lift: .002 }); }
    if (WORN[id]) { const [x, y0] = WORN[id], y = id === 'iron2' && me.kit === 'german_mechanic' ? 1.315 : y0; this.thing = this.spot = pin(me, id, x - (id.startsWith('dso') && has('mc') ? .02 : 0), y, { lift: .002, long: id === 'iron1' ? .02 : id === 'house' ? .055 : .046 }); this.low = { mc: -.012, dso: -.012, mc2: -.004, dso2: -.004, iron2: -.014, house: -.016, iron1: 0 }[id]; }
    if (this.thing) { this.place = this.thing.position.clone(); this.hang = this.spot && id === 'merit' ? this.spot.position.clone() : this.place.clone(); }
    // the man who gives it
    const co = this.co = new Figure(C.kit, { face: C.co, tall: theirs ? .975 : 1, seed: 2, ...galon(french ? 'captain' : '') }); badge(co); if (theirs) { wear(co, 'hauptmann'); if (!coats) atThroat(co); pin(co, 'iron1', ...WORN.iron1, { long: .02 }); } else if (!french) wear(co, rung.level > 2 ? 'colonel' : 'major');
    if (this.thing) { const m = new THREE.MeshStandardMaterial({ color: 0x2a1512, roughness: .5 }), v = new THREE.MeshStandardMaterial({ color: 0x3a2f5a, roughness: 1 }), q = this.box = new THREE.Group(), part = (a, b, c, m, y, z, turn = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(0, y, z); o.rotation.x = turn; o.castShadow = o.receiveShadow = true; q.add(o); }; part(.064, .016, .088, m, 0, 0); part(.056, .002, .08, v, .0085, 0); part(.064, .009, .088, m, .046, .058, -1.25); part(.056, .002, .08, v, .0445, .0525, -1.25); q.rotation.y = -.5; co.group.add(q); }
    this.stand = stand; stand(co, 1.15, 0, Math.PI);
    // the rest: pilots on the right of the line, then the men who keep the aircraft flying
    // The line parts in the middle, so that no raised arm of the two in front covers a face as the camera sees it (test/arms.test.mjs)
    this.men = []; this.line = []; for (let i = 0; i < 15; i++) { const row = i < 9 ? 0 : 1, n = row ? i - 9 : i, pilot = !row && n < 4, rank = LINE[theirs ? 'C' : french ? 'F' : 'A'][i] || [], f = new Figure(pilot && rank[1] !== 'crew' ? C.kit : C.crew, { face: C.men[pilot ? [0, 3, 1, 5][n] : (i * 3 + 1) % 8], lod: 1, seed: i + 3, tall: [.985, 1.03, .945, 1.0, .965, 1.045, .975, 1.015, .935][i * 4 % 9], ...galon(rank[0]) }); if (pilot) badge(f); if (rank[0] && !french) wear(f, ...rank); const side = -3.7 + n * .92 + row * .46 + ({ 5: -.56, 7: 1.17, 8: 1.3, 14: 3.9 }[i] ?? (i === 6 ? 0 : -.5)); stand(f, -3.6 - row * 1.15, side, ((i * 5 % 7) - 3) * .02); const wide = [1, 1.07, .95, 1.03, .97, 1.09, 1.0, .94, 1.05][i * 5 % 9]; f.group.scale.x *= wide; f.group.scale.z *= .5 + wide * .5; this.men.push(f); this.line.push([f, i, pilot, side]); }
    shine(g, w.env);
    // aircraft: yours behind you, the others along the line
    const place = (type, livery, a, b, turn) => { const p = this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b), d = FACING + turn; return w.park(type, livery, [-p.z, p.x], Math.atan2(Math.sin(d), -Math.cos(d))); };
    this.planes = [place(mine.type, mine.livery, -9.5, 2.6, .42), place(mine.type, lead, -11, -8.8, .3), place(mine.type, coats ? coats[0] : theirs ? 'lothar' : french ? (war === 'n23' ? 'n23_casale' : 'thaw') : '', -12.5, 14.4, .36), ...(theirs ? [place(mine.type, coats ? coats[1] : 'wolff', -14, -20, .3)] : [place(mine.type, french ? 'lafayette' : '', -14, -20, .3)])];
    w.scene.add(g); LIFT.value = 2.3; this.lamp = { box: 0, normal: w.sun.shadow.normalBias, bias: w.sun.shadow.bias }; this.shot = -1; this.pose(0); g.updateMatrixWorld(true);
    this.length = 23; this.look = !!(rung.look && this.worn); this.role = /^(role|command|galon)/.test(id);
  }
  p(a, b, c) { return this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b).add(V(0, c, 0)); }
  // Which picture is being shown at t, and how far through it is
  cut(t) { const C = this.role ? [[0, 5.4], [5.4, 11], [11, 19], [19, 25]] : [[0, 5.4], [5.4, 10.2], [10.2, 18.6], [18.6, 23.6]]; if (t >= C[3][1]) return [4, t - C[3][1], 1e9]; const i = C.findIndex(([a, b]) => t >= a && t < b); return [i, t - C[i][0], C[i][1] - C[i][0]]; }
  // The moment the name of the award comes up
  get named() { return this.t > (this.role ? 6.8 : 10.6); }
  skipTo(t) { this.t = Math.max(this.t, t); }
  // Before the curtain: shows views 1 to 3 in turn, then goes back to the start
  rehearse(n) { if (n < 8) this.t = [0, 0, 6.6, 6.6, 12, 12, 20, 20][n]; else { this.t = 0; this.shot = -1; } }
  // How pleased the line is: it starts with the handshake or once the medal hangs, reaches each man a little later than the last, and is gone by the salute
  gladness(i, s, n) { const from = (this.role ? 1.5 : 4.3) + 1.1 * hash(n, 70), at = i === 1 ? s : i === 3 ? s + 7 : 0; return ease((at - from) / .7) * (i === 3 ? 1 - ease((s - .4) / .6) + ease((s - 3.8) / .8) : 1); }
  pose(t) {
    const [i, s] = this.cut(t), { co, me } = this, near = i === 1; if (i !== this.shot) { this.shot = i; this.stand(co, i === 0 ? 1.55 : i === 1 ? .74 : i === 2 ? 3.4 : 1.35, i === 2 ? 2.6 : 0, Math.PI); this.w.sky.fresh = 1; }
    const breath = Math.sin(t * 1.55), his1 = Math.sin(t * 1.3 + 1), after = i > 1 || i === 1 && !this.role && s > 4.1;
    // you, heels together, chest out; he a little easier, his weight on one leg
    for (const [f, ease_, b] of [[me, 0, breath], [co, 1, his1]]) { f.rest(); const J = f.plan.B.J, w = sway(t * .6, ease_ + 60, 1); f.move.set(ease_ * .014 + w * .004, -.0045 - ease_ * .002, 0); for (const o of [0, 1]) { const p = J[f.id('foot' + (o ? '.L' : '.R'))].clone(), k = o ? 1 : -1; p.x += k * (ease_ ? -.018 : -.052); if (ease_ && !o) p.z += .045; f.leg(o, p, { toe: ease_ ? 10 : 18, knee: V(k * .28, 0, 1) }); } f.lean((ease_ ? -.8 : -1.7) + b * .35, -w * .35 - ease_ * .5); f.breathe(b); f.hang(0, ease_ ? 1.2 : .6).hang(1, ease_ ? 1.4 : .6); f.look(sway(t, ease_ + 60, 8) * .9, b * .3 + sway(t, ease_ + 60, 12) * .7, sway(t, ease_ + 60, 16) * .7); }
    if (this.thing) { this.thing.visible = i > 0 || i < 0; this.thing.position.copy(this.place); } if (this.box) this.box.visible = false;
    for (const q of this.line) if (i !== 2 || this.role) { bearing(...q, t, this.gladness(i, s, q[1])); q[0].apply(); }
    let mine = { busy: .25, raise: .3, smile: .15, frown: -.6 }, face = { busy: .8 };
    me.group.updateMatrixWorld(true); co.group.updateMatrixWorld(true); const his = v => co.group.worldToLocal(v);
    if (near && this.role) {                                                // the handshake
      const k = ease(s / 1.1) * (1 - ease((s - 4.1) / .9)), m = this.p(.37, 0, 1.06); for (const f of [co, me]) { f.lean(3 * k).look(0, -2 * k); f.handshake(m, s, 3.7, f === co); }
      face = { busy: .5, smile: .55 * k, talk: s > 1.2 && s < 3.9 ? .9 : 0 }; co.look(sway(t, 9, 3) * 1.5, -2 * k - 3 * Math.max(0, Math.sin((s - 1.4) * 5.5)) * (s > 1.4 && s < 2.6 ? 1 : 0)); me.look(0, -2 * k - 5 * ease((s - 2.7) / .3) * (1 - ease((s - 3) / .4))); mine = { busy: .25, smile: .12 + .42 * ease((s - 1.4) / .8), raise: .3, frown: -.7 };
    } else if (near) {                                                      // he brings it up, sets it in place and takes his hands away
      const star = /^star/.test(this.award.id), throat = this.award.id === 'merit', first = this.award.id === 'iron1', go = ease((s - 0) / 1.35), off = ease((s - 4) / .75), work = Math.sin(s * 3.1) * .004 * go * (1 - off), up = star ? .016 : throat ? -.004 : first ? .012 : .034;
      // the far way: held low in front of him, then carried to its place
      const goal = his(this.thing.parent.localToWorld(this.hang.clone().add(V(0, up, .006)))), from = V(-.02, 1.13, .34), held = from.clone().lerp(goal, go); held.y += Math.sin(go * Math.PI) * .03; held.x += work; const down = -13 * (1 - off), nod = off >= 1 ? -5 * ease((s - 5.1) / .25) * (1 - ease((s - 5.4) / .35)) : 0; co.lean(2 + 5 * go * (1 - off), 0, -3 * go * (1 - off)).breathe(his1).look((star ? -9 : -5) * go * (1 - off), down + nod);
      // you look past him, down at it for a moment while he works, and then at him
      const peep = ease((s - 1.7) / .25) * (1 - ease((s - 2.9) / .3)); me.look((star ? 6 : 0) + 3 * peep, 2.5 + breath * .3 - 5 * peep); mine = { busy: .2, yaw: 5 * peep, up: -13 * peep, smile: .2 + .45 * ease((s - 4.2) / .7), raise: .3, frown: -.7 }; face = { busy: 1 - off * .4, yaw: -3 * (1 - off), up: -9 * (1 - off), frown: .3 * go * (1 - off), smile: .5 * off, talk: ease((s - 4.2) / .2) * .9 };
      // in his other hand he has the case it came in
      const R1 = { fingers: V(-.62, .02, .78), palm: V(.1, 1, .12) }, w1 = V(.2, 1.045 + his1 * .002, .2); co.arm(1, w1, { ...R1, pole: V(.7, -1, -.35), grip: 'easy' }); if (this.box) { this.box.visible = true; this.box.position.copy(co.now(co.plan.B.J[co.id('finger3-1.L')].clone(), 'wrist.L')).add(V(-.022, .021, .018)); }
      const R = star ? { fingers: V(.12, -.38, .92), palm: V(.62, -.72, -.3) } : { fingers: V(.2, .06, .97), palm: V(.72, -.66, -.12) };
      co.arm(0, held.clone().add(V(0, 0, -.004)).lerp(V(-.26, 1.02, .22), off), { ...R, grip: 'pin', hold: true, k: ease((s + .5) / .4) * (1 - ease((s - 4.35) / .7)), pole: V(-.7, -1, -.1).lerp(V(-1, 0, -.4), cl(off * 5, 0, 1)), lift: star ? 4 : 0, by: star ? 20 : 0, soft: star ? .1 : 0 });
      if (go < 1) { const d = this.thing.parent.worldToLocal(co.group.localToWorld(held.clone())).sub(this.thing.parent.worldToLocal(co.group.localToWorld(goal.clone()))); this.thing.position.copy(this.place).add(d); }
    } else if (after) { mine.smile = .3; face.smile = .25; }
    if (i === 0) { const k = ease((s - 1) / .8) * (1 - ease((s - 3.6) / .8)); co.salute(k, true); me.salute(ease((s - .6) / .8) * (1 - ease((s - 4) / .8))); } if (i === 3 || i === 4 && !this.role) { const q = i === 4 ? 9 : s; me.salute(ease((q - .5) / .8) * (1 - ease((q - 3.6) / .8))); co.salute(ease((q - .9) / .8) * (1 - ease((q - 3.2) / .8)), true); }
    me.live(t, mine).apply(); co.live(t, face).apply();
  }
  // Moves the scene on and aims the camera
  step(dt) {
    this.t += dt; const { cam, sun, sunDir, sky } = this.w, t = this.t, [i, s, len] = this.cut(t); this.pose(t); this.group.updateMatrixWorld(true); const k = Math.min(1, s / len); let from, to, fov = 30, blur = 0, sharp = 0, box = 11, c = this.p(0, 0, 1);
    const mid = this.spot ? this.spot.getWorldPosition(V()).add(V(0, this.low || 0, 0)) : null, close = (u) => { if (/^star/.test(this.award.id)) { from = mid.clone().addScaledVector(this.F, .3).addScaledVector(this.L, .16 - u * .1).add(V(0, .24, 0)); fov = 18; } else { const a = .5 - u * .62; from = mid.clone().addScaledVector(this.F, .43 * Math.cos(a)).addScaledVector(this.L, -.43 * Math.sin(a)).add(V(0, .035 - u * .03, 0)); fov = this.award.id === 'iron1' ? 15 : this.award.id === 'merit' ? 17 : 20; } to = mid.clone(); const side = V().subVectors(from, to).cross(V(0, 1, 0)).normalize(), wide = cam.aspect > 1.2; to.addScaledVector(side, wide ? .042 : 0); if (!wide) to.y -= .03; blur = 1; sharp = from.distanceTo(mid); box = .55; c = mid; };
    // a badge of rank, from as near as a man would look at it
    const patch = u => { const f = this.me, q = sight(f, this.worn), at = f.group.localToWorld(q.at.clone()), face = q.face.clone().applyQuaternion(f.group.quaternion), side = V(0, 1, 0).cross(face).normalize(), a = .34 - u * .5; from = at.clone().addScaledVector(face, .55 * Math.cos(a)).addScaledVector(side, .55 * Math.sin(a)).add(V(0, .03 + .03 * u, 0)); fov = 2 * Math.atan(q.high * .72 / .55) / DEG; to = at.clone(); if (cam.aspect > 1.2) to.addScaledVector(V().subVectors(from, at).cross(V(0, 1, 0)).normalize(), q.high * .3); else to.y -= q.high * .2; blur = 1; sharp = from.distanceTo(at); box = .55; c = at; };
    const planes = u => { from = this.p(-3.9 - u * .7, 8.6 - u * 1.5, 1.45); to = this.p(-10.2, -.6 - u * .8, 1.5); fov = 42; blur = .3; sharp = 11; box = 13; c = this.p(-8, 0, 1); };
    if (i === 0) { from = this.p(9.2 - 1.5 * ease(k), -3.9 + 1.5 * k, .95 + .35 * k); to = this.p(-.6, .3, 1.42); fov = 31; blur = .25; sharp = from.distanceTo(this.p(.5, 0, 1.3)); }
    else if (i === 1) { if (this.role) { const wide = cam.aspect > 1.2; from = this.p(.3, -2.35 + k * .2, 1.4); to = this.p(wide ? -.16 : .37, 0, wide ? 1.3 : 1.36); fov = 33; } else { from = this.p(1.48 - .1 * k, -.8 + .08 * k, 1.7); to = this.p(.2, .04, 1.49); fov = 34; } blur = .55; sharp = from.distanceTo(this.p(.12, 0, 1.35)); box = 2.4; c = this.p(.3, 0, 1); }
    else if (i === 2) !this.role ? close(k) : this.look ? patch(ease(k)) : planes(ease(k));
    else if (i === 3) { from = this.p(5.7 - .3 * k, -2.65 + .1 * k, 1.38 + .06 * k);   // far enough round, and high enough, to see the officer's hand at his cap and not behind his neck
      to = cam.aspect > 1.2 ? this.p(-.4, .7, 1.36) : this.p(.5, 0, 1.3); fov = 30; blur = .4; sharp = from.distanceTo(this.p(.2, 0, 1.4)); box = 7; }
    else this.role ? planes(1 + Math.sin(s * .16) * .12) : close(.5 - .5 * Math.cos(s * .22));
    // the ground must never cover the lens
    from.y = Math.max(from.y, this.w.ground(-from.z, from.x) + .35); if (cam.aspect < 1.2) fov *= 1.45; cam.position.copy(from); cam.up.set(0, 1, 0); cam.lookAt(to); if (cam.fov !== fov || cam.near !== .04) { cam.fov = fov; cam.near = .04; cam.updateProjectionMatrix(); }
    const lit = this.w.flash; if (i === 2 && !this.role || i === 4 && !this.role) { lit.color.set(0xffe6c8); lit.intensity = /^star/.test(this.award.id) ? 1.5 : .5; const star = /^star/.test(this.award.id); lit.position.copy(mid).addScaledVector(this.F, star ? .2 : .34).addScaledVector(this.L, star ? .28 : -.36).add(V(0, star ? .42 : .3, 0)); } else if (i === 2 && this.look) { lit.color.set(0xffe6c8); lit.intensity = .7; lit.position.copy(from).addScaledVector(this.L, .3).add(V(0, .25, 0)); } else lit.intensity = 0; sky.lens = blur ? { sharp, blur: blur * .012 } : null; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 60); if (this.lamp.box !== box) { this.lamp.box = box; Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = box < 1 ? (this.role ? .0025 : .0009) : box < 3 ? .004 : .02; sun.shadow.bias = box < 3 ? -.00004 : -.0004; }
  }
  close() { const { scene, cam, sun, sky, flash } = this.w; flash.intensity = 0; LIFT.value = 1; flash.color.set(0xffc36a); scene.remove(this.group); this.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); for (const f of [this.me, this.co, ...this.men]) f.skeleton.dispose(); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = this.lamp.normal; sun.shadow.bias = this.lamp.bias; cam.near = .12; cam.updateProjectionMatrix(); sky.lens = null; }
}
