// The award scene: evening on your own airfield, your aircraft behind you, the men drawn up, and the medal seen from as near as your own hand.
// The airfields, the aircraft and the medals are real. The parade itself is staged for the game.
import * as THREE from 'three';
import { Figure } from './figures.js';
import { MAKE, pin, stars, atThroat, wings } from './medals.js';
import { LOW, decorate, frenchman, rankOf } from './french.js';

const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, V = (...q) => new THREE.Vector3(...q), FACING = -.82;
const FACES = [{ hair: '#4a3524' }, { hair: '#2a211b', lip: 1, skin: '#b07c5e' }, { hair: '#8a6a42', jaw: .94, nose: .8 }, { hair: '#5d3f28', jaw: 1.06, nose: 1.15, skin: '#bd8c6e' }, { hair: '#6d6257', lip: 1, jaw: 1.04, skin: '#ab765a' }];
// Where each award is worn: [x, y] on the chest, and what else the wearer already has on
const WORN = { mc: [.107, 1.3], dso: [.107, 1.3], mc2: [.107, 1.3], dso2: [.107, 1.3], iron2: [.031, 1.352], iron1: [.1, 1.238], house: [.09, 1.345] };

export class Ceremony {
  // w: { scene, cam, sky, sun, sunDir, flash, ground, env, park(type, livery, at, psi) } from the game; at: [north, east]; award: see STEPS in campaign.js; side: A or C
  constructor(w, { at, award, theirs, french = false, mine, lead, before = [] }) {
    Object.assign(this, { w, award, theirs, t: 0 }); const g = this.group = new THREE.Group(), kit = theirs ? 'german' : 'british', crew = theirs ? 'monteur' : 'mechanic', h = this.h = w.ground(...at); this.at = at; this.F = V(Math.sin(FACING), 0, Math.cos(FACING)); this.L = V(Math.cos(FACING), 0, -Math.sin(FACING)); this.O = V(at[1], h, -at[0]);
    const stand = (f, a, b, turn = 0) => { const p = this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b); p.y = w.ground(-p.z, p.x); f.group.position.copy(p); f.group.rotation.y = FACING + turn; g.add(f.group); return f; };
    // you
    const me = this.me = stand(french ? frenchman({ fine: true, look: FACES[0], rank: rankOf(award.id, before) }) : new Figure(kit, { fine: true, look: FACES[0] }), 0, 0); if (!french) wings(me, theirs ? .1 : .107, theirs ? 1.158 : 1.392); const id = award.id, has = k => before.includes(k); this.thing = null;
    if (theirs) { if (has('iron1') || id === 'house' || id === 'merit') pin(me, 'iron1', ...WORN.iron1, { lift: .0015 }); if (id === 'merit') { this.thing = atThroat(me); me.buttons[0].visible = false; this.spot = this.thing.cross; this.low = -.03; } }
    else if (french) { this.thing = this.spot = decorate(me, id, before); this.low = LOW[id]; }
    else { const n = id === 'star3' || has('star3') ? 3 : id === 'star2' || has('star2') ? 2 : 1; for (const o of [1, -1]) { const s = stars(me, o, n); if (o > 0 && /^star/.test(id)) { this.thing = s.at(-1); this.spot = s[Math.floor(n / 2)]; } } if (id.startsWith('dso') && has('mc')) { pin(me, has('mc2') ? 'mc2' : 'mc', .122, 1.298, { lift: .0085 }); } }
    if (WORN[id]) { const [x, y] = WORN[id]; this.thing = this.spot = pin(me, id, x - (id.startsWith('dso') && has('mc') ? .026 : 0), y, { lift: theirs ? .003 : .0085 }); this.low = { mc: -.012, dso: -.012, mc2: -.004, dso2: -.004, iron2: -.014, house: -.016, iron1: 0 }[id]; }
    // the man who gives it
    const co = this.co = french ? frenchman({ look: FACES[2], rank: 'officer', n: 3 }) : new Figure(kit, { look: theirs ? FACES[2] : FACES[4], tall: theirs ? .97 : 1 }); if (theirs) { atThroat(co); co.buttons[0].visible = false; pin(co, 'iron1', ...WORN.iron1, { lift: .0015 }); wings(co, .1, 1.158); } else if (!french) { wings(co, .107, 1.392); stars(co, 1, 1); stars(co, -1, 1); }
    this.stand = stand; stand(co, 1.15, 0, Math.PI);
    // the rest: pilots on the right of the line, then the men who keep the aircraft flying
    this.men = []; for (let i = 0; i < 15; i++) { const row = i < 9 ? 0 : 1, n = row ? i - 9 : i, pilot = !row && n < 4, big = .965 + (i * 7 % 5) * .014, f = french ? frenchman({ look: FACES[(i * 3 + 1) % 5], tall: big, pilot, rank: ['officer', 'adjudant', 'sergent', 'caporal'][n % 4], hat: pilot && i % 3 !== 1 ? 'kepi' : 'side' }) : new Figure(pilot ? kit : crew, { officer: pilot, look: FACES[(i * 3 + 1) % 5], cap: pilot ? 'peaked' : theirs || i % 3 ? 'side' : 'peaked', tall: big }); if (pilot && !french) wings(f, theirs ? .1 : .107, theirs ? 1.158 : 1.392); stand(f, -3.6 - row * 1.15, -3.7 + n * .92 + row * .46, ((i * 5 % 7) - 3) * .012); f.group.position.y -= .004; this.men.push(f); }
    g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m.envMap) { m.envMap = w.env; m.envMapIntensity = m.metalness > .5 ? 1.35 : m.clearcoat > .9 ? 1.1 : .5; m.needsUpdate = true; } }); for (const f of this.men) f.group.traverse(o => o.receiveShadow = false);
    // aircraft: yours behind you, the others along the line
    const place = (type, livery, a, b, turn) => { const p = this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b), d = FACING + turn; return w.park(type, livery, [-p.z, p.x], Math.atan2(Math.sin(d), -Math.cos(d))); };
    this.planes = [place(mine.type, mine.livery, -9.5, 2.6, .42), place(mine.type, lead, -11, -8.8, .3), place(mine.type, theirs ? 'lothar' : french ? 'thaw' : '', -12.5, 14.4, .36), ...(theirs ? [place(mine.type, 'wolff', -14, -20, .3)] : [place(mine.type, french ? 'lafayette' : '', -14, -20, .3)])];
    w.scene.add(g); this.lamp = { box: 0, normal: w.sun.shadow.normalBias, bias: w.sun.shadow.bias }; this.shot = -1; this.pose(0); g.updateMatrixWorld(true);
    this.length = 23; this.role = /^(role|command|galon)/.test(id);
  }
  p(a, b, c) { return this.O.clone().addScaledVector(this.F, a).addScaledVector(this.L, b).add(V(0, c, 0)); }
  // Which picture is being shown at t, and how far through it is
  cut(t) { const C = this.role ? [[0, 5.4], [5.4, 11], [11, 19], [19, 25]] : [[0, 5.4], [5.4, 10.2], [10.2, 18.6], [18.6, 23.6]]; if (t >= C[3][1]) return [4, t - C[3][1], 1e9]; const i = C.findIndex(([a, b]) => t >= a && t < b); return [i, t - C[i][0], C[i][1] - C[i][0]]; }
  // The moment the name of the award comes up
  get named() { return this.t > (this.role ? 6.8 : 10.6); }
  skipTo(t) { this.t = Math.max(this.t, t); }
  pose(t) {
    const [i, s] = this.cut(t), { co, me } = this, near = i === 1 || i === 4 && this.role; if (i !== this.shot) { this.shot = i; this.stand(co, i === 0 ? 1.55 : i === 1 ? .74 : i === 2 ? 3.4 : 1.35, i === 2 ? 2.6 : 0, Math.PI); this.w.sky.fresh = 1; }
    co.rest(); me.rest(); if (this.thing) this.thing.visible = i > 1 || i === 1 && s > 1.5 || i < 0;
    const at = o => { const v = o.getWorldPosition(V()); return co.body.worldToLocal(v); }; me.group.updateMatrixWorld(true); co.group.updateMatrixWorld(true);
    if (near) { const k = ease((s - .1) / .9) * (1 - ease((s - 4.6) / .8)); if (this.role) { const shake = Math.sin(s * 7) * .018 * ease(1 - Math.abs(s - 2.2) / 1.4), m = this.p(.37, -.06, 1.1 + shake); co.reach(0, co.body.worldToLocal(m.clone()), k, [-.5, -1, -.4], .4); me.reach(0, me.body.worldToLocal(m.clone()), k, [-.5, -1, -.4], .4); } else { const v = at(this.spot); v.y += (this.low || 0) - .005; v.z -= .035; const w = Math.sin(s * 3.4) * .005; co.reach(0, v.clone().add(V(-.03, .012 + w, 0)), k, [-1, -.7, 0], -.5); co.reach(1, v.clone().add(V(.034, -.012 - w, 0)), k, [1, -.7, 0], .5); } co.head.rotation.x = .2; }
    else co.head.rotation.x = 0;
    if (i === 0) { const k = ease((s - 1) / .7) * (1 - ease((s - 3.6) / .7)); co.salute(k); me.salute(ease((s - .6) / .7) * (1 - ease((s - 4) / .7))); } if (i === 3 || i === 4 && !this.role) { const q = i === 4 ? 9 : s; me.salute(ease((q - .5) / .7) * (1 - ease((q - 3.6) / .7))); co.salute(ease((q - .9) / .7) * (1 - ease((q - 3.2) / .7))); }
    const b = Math.sin(t * 1.55); me.body.scale.set(1 + b * .0018, 1, 1 + b * .006); co.body.rotation.y = Math.sin(t * .7) * .006;
  }
  // Moves the scene on and aims the camera
  step(dt) {
    this.t += dt; const { cam, sun, sunDir, sky } = this.w, t = this.t, [i, s, len] = this.cut(t); this.pose(t); this.group.updateMatrixWorld(true); const k = Math.min(1, s / len); let from, to, fov = 30, blur = 0, sharp = 0, box = 11, c = this.p(0, 0, 1);
    const mid = this.spot ? this.spot.getWorldPosition(V()).add(V(0, this.low || 0, 0)) : null, close = (u) => { if (/^star/.test(this.award.id)) { from = mid.clone().addScaledVector(this.F, .3).addScaledVector(this.L, .16 - u * .1).add(V(0, .24, 0)); fov = 18; } else { const a = .5 - u * .62; from = mid.clone().addScaledVector(this.F, .43 * Math.cos(a)).addScaledVector(this.L, -.43 * Math.sin(a)).add(V(0, .035 - u * .03, 0)); fov = this.award.id === 'iron1' ? 15 : this.award.id === 'merit' ? 17 : 20; } to = mid.clone(); const side = V().subVectors(from, to).cross(V(0, 1, 0)).normalize(), wide = cam.aspect > 1.2; to.addScaledVector(side, wide ? .042 : 0); if (!wide) to.y -= .03; blur = 1; sharp = from.distanceTo(mid); box = .55; c = mid; };
    const planes = u => { from = this.p(-3.9 - u * .7, 8.6 - u * 1.5, 1.45); to = this.p(-10.2, -.6 - u * .8, 1.5); fov = 42; blur = .3; sharp = 11; box = 13; c = this.p(-8, 0, 1); };
    if (i === 0) { from = this.p(9.2 - 1.5 * ease(k), -3.9 + 1.5 * k, .95 + .35 * k); to = this.p(-.6, .3, 1.42); fov = 31; blur = .25; sharp = from.distanceTo(this.p(.5, 0, 1.3)); }
    else if (i === 1) { if (this.role) { from = this.p(.55, 2.1 - k * .25, 1.45); to = this.p(.35, 0, 1.33); fov = 40; } else { const star = /^star/.test(this.award.id); from = this.p(.72 - .06 * k, star ? 1.2 - k * .1 : -1.24 + k * .1, 1.52); to = this.p(.22, .02, 1.36); fov = 38; } blur = .55; sharp = from.distanceTo(this.p(.12, 0, 1.35)); box = 2.4; c = this.p(.3, 0, 1); }
    else if (i === 2) this.role ? planes(ease(k)) : close(k);
    else if (i === 3) { from = this.p(2.7 - .3 * k, -4.1 + .4 * k, .92 + .1 * k); to = cam.aspect > 1.2 ? this.p(-.75, .3, 1.36) : this.p(.5, 0, 1.3); fov = 36; blur = .4; sharp = from.distanceTo(this.p(.2, 0, 1.4)); box = 7; }
    else this.role ? planes(1 + Math.sin(s * .16) * .12) : close(.5 - .5 * Math.cos(s * .22));
    // the ground must never cover the lens
    from.y = Math.max(from.y, this.w.ground(-from.z, from.x) + .35); if (cam.aspect < 1.2) fov *= 1.45; cam.position.copy(from); cam.up.set(0, 1, 0); cam.lookAt(to); if (cam.fov !== fov || cam.near !== .04) { cam.fov = fov; cam.near = .04; cam.updateProjectionMatrix(); }
    const lit = this.w.flash; if (i === 2 && !this.role || i === 4 && !this.role) { lit.color.set(0xffe6c8); lit.intensity = /^star/.test(this.award.id) ? 1.5 : .5; const star = /^star/.test(this.award.id); lit.position.copy(mid).addScaledVector(this.F, star ? .2 : .34).addScaledVector(this.L, star ? .28 : -.36).add(V(0, star ? .42 : .3, 0)); } else lit.intensity = 0; sky.lens = blur ? { sharp, blur: blur * .012 } : null; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 60); if (this.lamp.box !== box) { this.lamp.box = box; Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = box < 1 ? .0009 : box < 3 ? .004 : .02; sun.shadow.bias = box < 3 ? -.00004 : -.0004; }
  }
  close() { const { scene, cam, sun, sky, flash } = this.w; flash.intensity = 0; flash.color.set(0xffc36a); scene.remove(this.group); this.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = this.lamp.normal; sun.shadow.bias = this.lamp.bias; cam.near = .12; cam.updateProjectionMatrix(); sky.lens = null; }
}
