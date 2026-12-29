// The airfield on foot, through your own eyes: out of the mess, past the sheds and the men, to your own aircraft, and up into its seat.
// Nobody has to come this way: every flight can still be started from the menu and from the orders.
// The walls you cannot walk through are in solid.js, the men who look back at you in company.js, the mess in clubroom.js, what stands in the sheds in fittings.js.
import * as THREE from 'three';
import { Solids } from './solid.js';
import { Company } from './company.js';
import { Clubroom } from './clubroom.js';
import { Fittings } from './fittings.js';
import { Figure, load } from './people.js';
import { POSE, STRIDE, strike } from './crew.js';
import { sir, speak } from './talk.js';
import { ease } from './pieces.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  { PI, sin, cos, abs, min, max, hypot, atan2, exp } = Math,
  cl = (v, a = -1, b = 1) => max(a, min(b, v)),
  wrap = a => atan2(sin(a), cos(a)),
  soft = (dt, k) => 1 - exp(-dt * k);
const EARTH = new THREE.Color(0.86, 0.78, 0.66);
const EYE = 1.68, // height of your eyes, metres
  GIRTH = 0.27, // half your width
  WALK = 1.75, // metres a second
  HURRY = 4.2;
export const BOX = 13.5; // half the width of the patch round you in which shadows are sharp

const HTML = `<section id="foot" aria-label="On foot" hidden>
<i id="fdot"></i><p id="fdo"></p><p id="fsay" aria-live="polite"></p><p id="fkeys"></p><p id="fwhere"></p>
<div id="ftouch"><div id="fpad"><i></i></div><button id="fact">Use</button><button id="fleave">Pause</button></div>
<div id="frest" hidden><h2 id="fname"></h2><button class="go" id="fon">Carry on</button><button id="fgo">Straight to the aircraft</button><button id="fback">Menu</button></div></section>`;

export class OnFoot {
  // w: { scene, cam, sky, sun, sunDir, ground, fields, sound, music, flash, env, stage (the canvas), touch, most }
  // o: { field, me, name (of the field), theirs, french, coat (awards.js), facts (talk.js), room (clubroom.js), from: 'mess' | 'plane', aboard(), leave(), leaveWord, read: {book, paper}, shop }
  constructor(w, o) {
    Object.assign(this, { w, o });
    if (!document.getElementById('foot')) document.body.insertAdjacentHTML('beforeend', HTML);
    const $ = (this.$ = id => document.getElementById(id));
    this.v = [0, 0];
    this.look = [0, 0]; // yaw to the left of north, and up
    this.want = [0, 0];
    this.gone = 0;
    this.t = 0;
    this.keys = {};
    this.drag = null;
    this.stop = new AbortController();
    this.resting = false;
    this.boarding = null;
    this.dark = 0;
    this.shed = 0;
    this.eye = V(0, 0, 0);
    this.captions = 0;
    this.hinted = 0;
    this.pad = [0, 0];
    $('foot').hidden = false;
    $('frest').hidden = true;
    $('fname').textContent = o.name;
    $('fback').textContent = o.leaveWord || 'Menu';
    $('fwhere').textContent = o.name;
    $('fkeys').innerHTML = '';
    for (const [k, t] of [
      ['WASD', 'walk'],
      ['Mouse', 'look'],
      ['Shift', 'run'],
      ['E', 'use, talk, climb in'],
      ['Right button', 'look closely'],
      ['Esc', 'pause'],
    ]) {
      const s = document.createElement('span'),
        b = document.createElement('b');
      b.textContent = k;
      s.append(b, ' ' + t);
      $('fkeys').append(s);
    }
    $('fkeys').classList.add('on');
    this.listen();
  }
  // Everything that takes time, in pieces, behind the dark page
  async build() {
    const { w, o } = this,
      { field: f, me } = o;
    this.mess = null;
    if (f.mess) {
      this.mess = new Clubroom({ env: w.env, ground: w.ground, flash: w.flash }, { mess: f.mess, theirs: o.theirs, ...o.room });
      w.scene.add(this.mess.group);
      f.hut.visible = false;
      await null;
    }
    this.fittings = new Fittings(f, { env: w.env, ground: w.ground, theirs: o.theirs });
    w.scene.add(this.fittings.group);
    this.solids = new Solids();
    await ease(this.walls());
    if (o.french) await f.crew.redress({ british_mechanic: 'french_mechanic', british_officer: 'french_officer' });
    else if (o.coat) await f.crew.redress({ [f.P.chief]: o.coat });
    this.crowd();
    const kits = [...new Set(f.crew.men.map(m => m.kit))];
    this.men = new Company(w.scene, w.most);
    const flyer = o.theirs ? 'german_flyer' : 'british_flyer';
    // your own shadow: a man who is never drawn himself
    await load([flyer], [], [1]).then(() => {
      this.self = new Figure(flyer, { lod: 1 });
      this.self.group.traverse(q => {
        if (!q.isMesh) return;
        q.material = q.material.clone();
        q.material.colorWrite = q.material.depthWrite = false;
        q.receiveShadow = false;
      });
      w.scene.add(this.self.group);
    });
    this.coming = this.men
      .fetch(kits)
      .then(() => !this.over && this.men.rehearse(this.seat().eye))
      .catch(e => console.warn('The men stay as they were: ' + e.message));
    await Promise.race([this.coming, new Promise(r => setTimeout(r, 8000))]);
    this.place(o.from || 'mess');
    return this;
  }
  *walls() {
    const { w, o, solids: S } = this,
      { field: f } = o,
      ground = (x, z) => w.ground(-z, x);
    w.scene.updateMatrixWorld();
    for (const s of f.shops) {
      if (s.group === f.ropes || s.group === f.hut) continue;
      for (const m of s.group.children) {
        if (!m.isMesh || !m.geometry.attributes.position || m.name === '') continue;
        const P = m.geometry.attributes.position.array;
        for (let i = 0; i < P.length; i += 27000) {
          S.triangles(P.subarray(i, i + 27000), null, null, ground);
          yield;
        }
      }
    }
    for (const m of this.fittings.group.children) S.triangles(m.geometry.attributes.position.array, null, m.matrixWorld.elements, ground);
    yield;
    if (this.mess) {
      const base = this.mess.foot + 0.2;
      for (const m of [...this.mess.inner.children, ...this.mess.outer.children]) {
        // curtains, plates and what hangs on the walls are no hindrance
        if (/linen|china|print/.test(m.name)) continue;
        S.triangles(m.geometry.attributes.position.array, null, m.matrixWorld.elements, () => base);
        yield;
      }
    }
    for (const [n, e, h] of f.wood || []) S.post(e, -n, h > 13 ? 0.32 : 0.2);
    for (const p of [o.me, ...(f.line || []).map(q => q.p), ...(o.parked || [])]) {
      const L = p.look3d;
      L.group.updateMatrixWorld(true);
      const skip = new Set(L.props);
      L.group.traverse(m => {
        if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.visible || skip.has(m) || skip.has(m.parent)) return;
        const P = m.geometry.attributes.position;
        if (P.count > 40 && !P.isInterleavedBufferAttribute) S.triangles(P.array, m.geometry.index?.array, m.matrixWorld.elements, ground);
      });
      yield;
    }
  }
  // Men who are only there while somebody can walk up to them, and the gear in the mess
  crowd() {
    const { mess, o } = this,
      { field: f } = o,
      c = f.crew;
    this.extra = [];
    if (!mess || c.men.length === 0) return;
    const kit = o.french ? 'french_officer' : o.coat || f.P.chief,
      turn = o.field.mess.turn,
      put = (x, z, face, clip, q = {}) => {
        const p = mess.world(x, 0, z),
          m = c.add(kit, [-p.z, p.x], PI - (face + turn), clip, { rate: 0.4, fixed: /sit|read|piano/.test(clip), room: true, ...q });
        this.extra.push(m);
        return m;
      };
    // in the chairs by the fire, at the piano, at the long table and at the bar
    const [a, b, , d] = mess.seats;
    put(a[0] + sin(a[2]) * 0.06, a[1] + cos(a[2]) * 0.06, a[2], 'read', { lift: -0.02, tall: 1, who: 0 });
    put(d[0] + sin(d[2]) * 0.06, d[1] + cos(d[2]) * 0.06, d[2], 'sit', { lift: -0.02, who: 1 });
    put(b[0] - 0.7, b[1] - 0.15, 0.9, 'drink', { who: 1 });
    put(mess.piano[0], mess.piano[1], PI, 'piano', { who: 1, lift: 0.0 });
    const l = mess.chairs;
    for (const i of [1, 4]) if (l[i]) put(l[i][0], l[i][1], l[i][2], 'sit', { who: i % 2 });
    put(mess.bar[0] + 0.55, mess.bar[1] + 0.2, -PI / 2 + 0.3, 'drink', { who: 0, rate: 0.3 });
    c.ready([kit], ['sit', 'read', 'drink', 'piano', 'easy', 'stand']);
    // until you climb in, the men at your own aircraft stand easy
    this.rest = f.mine?.men.map(m => [m, m.clip]) || [];
    for (const [i, [m]] of this.rest.entries()) if (i !== 1) m.clip = i === 0 ? 'easy' : 'watch';
    this.mineAt = f.mine?.swinger;
    if (this.mineAt) {
      const q = f.mine.at(f.mine.hub - 0.9, 2.1);
      this.post = { n: this.mineAt.n, e: this.mineAt.e, face: this.mineAt.face };
      Object.assign(this.mineAt, { n: q[0], e: q[1], face: f.mine.a + PI / 2 });
    }
  }
  floor(x, z) {
    return this.mess?.floor(x, z) ?? this.w.ground(-z, x);
  }
  // Where the pilot's eyes are when he sits, and the two places beside the cockpit from which he climbs in
  seat() {
    const L = this.o.me.look3d,
      g = L.group;
    g.updateMatrixWorld(true);
    return {
      eye: g.localToWorld(L.eye.clone()),
      left: g.localToWorld(L.eye.clone().add(V(-1.15, 0, L.step))),
      right: g.localToWorld(L.eye.clone().add(V(1.15, 0, L.step))),
      q: g.getWorldQuaternion(new THREE.Quaternion()),
    };
  }
  place(where) {
    const m = this.mess;
    if (where === 'mess' && m) {
      const p = m.world(m.door - 0.9, 0, 0.9);
      this.stand(p.x, p.z, -PI / 2 + 0.36 + this.o.field.mess.turn, -0.04);
    } else {
      const s = this.seat(),
        f = V(0, 0, -1).applyQuaternion(s.q),
        x = s.left.x + (s.left.x - s.eye.x) * 3.4 + f.x * 4.6,
        z = s.left.z + (s.left.z - s.eye.z) * 3.4 + f.z * 4.6;
      this.stand(x, z, atan2(-(s.eye.x - x), -(s.eye.z - z)), -0.02);
    }
  }
  stand(x, z, yaw, up = 0) {
    [this.x, this.z] = this.solids.walk(x, z, 0.001, 0, GIRTH);
    this.h = this.floor(this.x, this.z);
    this.look = [yaw, up];
    this.want = [yaw, up];
    this.v = [0, 0];
    this.dark = this.mess?.deep(this.x, this.z) || 0;
    this.aim();
  }
  // ---------- hands and eyes ----------
  listen() {
    const { signal } = this.stop,
      { stage } = this.w,
      $ = this.$,
      on = (t, k, f, q) => t.addEventListener(k, f, { signal, ...q });
    on(window, 'keydown', e => {
      if (this.away) return;
      if (this.resting) {
        if (e.code === 'Escape' || e.code === 'KeyP') this.pause(false);
        else if (/^Arrow(Up|Down)$/.test(e.code)) {
          const l = ['fon', 'fgo', 'fback'].map($),
            i = l.indexOf(document.activeElement);
          l[cl(i + (e.code === 'ArrowDown' ? 1 : -1), 0, 2)].focus();
          e.preventDefault();
        }
        return;
      }
      this.keys[e.code] = true;
      if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'KeyE' || e.code === 'Enter') this.act();
      if (e.code === 'KeyF') this.act(1);
      if (e.code === 'Escape' || e.code === 'KeyP') this.pause(true);
      if (e.code === 'KeyH') $('fkeys').classList.toggle('on');
    });
    on(window, 'keyup', e => (this.keys[e.code] = false));
    on(window, 'blur', () => (this.keys = {}));
    on(stage, 'contextmenu', e => e.preventDefault());
    on(stage, 'pointerdown', e => {
      if (this.away || this.resting) return;
      if (e.pointerType === 'mouse') {
        if (e.button === 2) this.close = true;
        else if (document.pointerLockElement === stage) this.act();
        else {
          this.drag = [e.clientX, e.clientY];
          // the promise is refused in some windows; dragging works everywhere
          try {
            stage.requestPointerLock?.()?.catch?.(() => {});
          } catch {
            /* dragging it is */
          }
        }
      } else this.drag = [e.clientX, e.clientY, e.pointerId];
    });
    on(window, 'pointerup', e => {
      if (e.button === 2) this.close = false;
      if (!this.drag?.[2] || this.drag[2] === e.pointerId) this.drag = null;
    });
    on(window, 'pointermove', e => {
      if (this.away || this.resting || this.boarding) return;
      const held = document.pointerLockElement === stage;
      let dx = 0,
        dy = 0;
      if (held) [dx, dy] = [e.movementX, e.movementY];
      else if (this.drag && (!this.drag[2] || this.drag[2] === e.pointerId)) {
        dx = -(e.clientX - this.drag[0]) * -1.5;
        dy = (e.clientY - this.drag[1]) * 1.5;
        this.drag[0] = e.clientX;
        this.drag[1] = e.clientY;
      } else return;
      if (abs(dx) > 400 || abs(dy) > 400) return; // some browsers throw in a leap now and then
      const k = 0.0021 * (this.w.cam.fov / 62);
      this.want[0] -= dx * k;
      this.want[1] = cl(this.want[1] - dy * k, -1.35, 1.3);
    });
    on(document, 'pointerlockchange', () => {
      if (document.pointerLockElement === stage) this.locked = true;
      else if (this.locked) {
        this.locked = false;
        if (!this.away && !this.boarding && !this.resting) this.pause(true); // Esc gave the mouse back: that is also how you ask for the menu
      }
    });
    on($('fon'), 'click', () => this.pause(false));
    on($('fgo'), 'click', () => {
      this.pause(false);
      this.board(true);
    });
    on($('fback'), 'click', () => this.o.leave());
    on($('fact'), 'click', () => this.act());
    on($('fleave'), 'click', () => this.pause(true));
    const pad = $('fpad'),
      nub = pad.firstElementChild,
      push = e => {
        const r = pad.getBoundingClientRect(),
          a = (e.clientX - r.left - r.width / 2) / (r.width / 2),
          b = (e.clientY - r.top - r.height / 2) / (r.height / 2),
          l = max(1, hypot(a, b));
        this.pad = [a / l, -b / l];
        nub.style.transform = `translate(${(a / l) * 36}px,${(b / l) * 36}px)`;
      };
    on(pad, 'pointerdown', e => {
      pad.setPointerCapture(e.pointerId);
      push(e);
    });
    on(pad, 'pointermove', e => pad.hasPointerCapture(e.pointerId) && push(e));
    for (const k of ['pointerup', 'pointercancel'])
      on(pad, k, () => {
        this.pad = [0, 0];
        nub.style.transform = '';
      });
  }
  release() {
    this.locked = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  pause(on) {
    if (this.boarding) return;
    this.resting = on;
    this.keys = {};
    this.close = false;
    this.$('frest').hidden = !on;
    if (on) {
      this.release();
      this.$('fon').focus({ preventScroll: true });
    } else {
      this.w.stage.focus({ preventScroll: true });
      try {
        this.w.stage.requestPointerLock?.()?.catch?.(() => {});
      } catch {
        /* dragging works too */
      }
    }
  }
  // Something else fills the screen (a book, a newspaper), or it is over
  leaveFor(f) {
    this.away = true;
    this.release();
    this.$('foot').hidden = true;
    this.keys = {};
    f();
  }
  back() {
    this.away = false;
    this.$('foot').hidden = false;
    this.w.stage.focus({ preventScroll: true });
  }
  // A game controller, if there is one: left stick walks, right stick looks, the lowest button uses
  controller(dt) {
    const p = navigator.getGamepads?.().find?.(q => q?.connected && q.mapping === 'standard');
    if (!p) return [0, 0, 0];
    const dz = v => (abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    this.want[0] -= dz(p.axes[2] || 0) * dt * 2.6;
    this.want[1] = cl(this.want[1] - dz(p.axes[3] || 0) * dt * 1.8, -1.35, 1.3);
    const a = p.buttons[0]?.pressed;
    if (a && !this.button) this.act();
    this.button = a;
    return [dz(p.axes[0]), -dz(p.axes[1]), p.buttons[10]?.pressed || p.buttons[7]?.pressed ? 1 : 0];
  }
  // ---------- what there is to do ----------
  spots() {
    const { mess, o } = this,
      l = [],
      s = this.seat(),
      gap = p => hypot(p.x - this.eye.x, p.z - this.eye.z);
    if (!this.boarding)
      l.push({
        at: s.eye,
        d: min(gap(s.left), gap(s.right)) + 0.6,
        reach: 2.7,
        wide: 0.9,
        word: `Climb in`,
        more: o.shop && 'paint her',
        act: () => this.board(),
        other: o.shop && (() => this.leaveFor(o.shop)),
        first: 1,
      });
    for (const m of this.men?.men || [])
      if (m.m.clip !== 'walk' && m.m.clip !== 'swing') {
        const at = m.group.position.clone();
        at.y = this.eye.y - 0.1;
        l.push({
          at,
          d: gap(at),
          reach: 2.6,
          wide: 0.42,
          word: `Talk to the ${m.kit.endsWith('mechanic') ? 'mechanic' : 'pilot'}`,
          act: () => this.talk(m),
        });
      }
    if (mess && this.dark > 0) {
      const p = q => mess.world(q.x, q.y, q.z);
      if (o.read?.book) l.push({ at: p(mess.book), reach: 1.7, word: 'Read the squadron book', act: () => this.leaveFor(o.read.book) });
      if (o.read?.paper) l.push({ at: p(mess.paper), reach: 1.9, word: 'Read the newspaper', act: () => this.leaveFor(o.read.paper) });
      l.push({
        at: p(mess.gramophone),
        reach: 1.8,
        word: this.playing ? 'Stop the gramophone' : 'Put the record on',
        act: () => this.record(),
      });
    }
    return l;
  }
  // The one you are looking at
  sought() {
    const f = V(0, 0, -1).applyQuaternion(this.w.cam.quaternion);
    let best = null,
      top = 0;
    for (const s of this.spots()) {
      const v = s.at.clone().sub(this.eye),
        d = s.d ?? hypot(v.x, v.z);
      if (d > s.reach) continue;
      const a = f.angleTo(v),
        k = (1 - a / (s.wide || 0.36)) * (1.4 - d / s.reach);
      if (k > top) [best, top] = [s, k];
    }
    return best;
  }
  act(other) {
    if (this.resting || this.boarding || this.away) return;
    const s = this.sought();
    if (s) (other ? s.other : s.act)?.();
  }
  talk(m) {
    const { o } = this,
      f = o.field,
      own = f.mine?.men.includes(m.m),
      role = own ? 'own' : m.kit.endsWith('mechanic') ? 'mechanic' : 'pilot',
      text = speak(m.m, role, { ...o.facts(), heard: (this.heard ||= new Set()) });
    const secs = 1.4 + text.length * 0.052;
    m.say(secs);
    this.w.voice?.tell(role, text, sir(o.facts()), Math.abs(Math.round(m.m.n * 7 + m.m.e)));
    this.caption(own ? 'Your mechanic' : role === 'pilot' ? 'A pilot' : 'A mechanic', text, secs + 1.6);
  }
  caption(who, text, secs) {
    const p = this.$('fsay'),
      b = document.createElement('b');
    b.textContent = who;
    p.replaceChildren(b, text);
    p.classList.add('on');
    this.captions = secs;
  }
  record() {
    this.playing = !this.playing;
    this.w.sound.play('creak', 0.12, { rate: 1.6 });
    this.w.music.scene(this.playing ? this.o.tune || 'home' : null, false, 0.6);
  }
  // Up on the step, a leg over the side, and down into the seat. far: from anywhere on the field, with a dark moment between
  board(far = false) {
    if (this.boarding) return;
    const s = this.seat(),
      near = p => hypot(p.x - this.x, p.z - this.z),
      side = near(s.left) <= near(s.right) ? -1 : 1,
      L = this.o.me.look3d,
      at = (x, y, z) => L.group.localToWorld(L.eye.clone().add(V(x * side, y, z)));
    if (far || near(side < 0 ? s.left : s.right) > 3.2) {
      const p = side < 0 ? s.left : s.right;
      this.stand(p.x, p.z, atan2(-(s.eye.x - p.x), -(s.eye.z - p.z)), 0.02);
    }
    const from = this.w.cam.position.clone(),
      foot = side < 0 ? s.left : s.right,
      low = V(foot.x, this.floor(foot.x, foot.z) + EYE, foot.z);
    const way = [
      from,
      low,
      at(0.86, max(0.24, low.y + 0.34 - s.eye.y), L.step * 0.9),
      at(0.36, min(0.46, L.room(L.step * 0.5)), L.step * 0.5),
      at(0.02, min(0.3, L.room(0.1)), 0.1),
      s.eye,
    ];
    this.boarding = {
      t: 0,
      long: 4.3,
      path: new THREE.CatmullRomCurve3(way, false, 'centripetal'),
      q0: this.w.cam.quaternion.clone(),
      side,
      low: hypot(from.x - low.x, from.z - low.z),
      done: false,
      steps: 0,
      away: !this.mess?.inside(this.x, this.z),
    };
    this.$('fdo').classList.remove('on');
    this.$('fdot').hidden = true;
    this.$('fkeys').classList.remove('on');
    this.$('fsay')?.classList.remove('on');
    if (this.playing) this.record();
    // the men take their places
    if (this.mineAt) Object.assign(this.mineAt, this.post);
    for (const [m, c] of this.rest || []) m.clip = c;
  }
  climb(dt) {
    const b = this.boarding,
      { cam, sound } = this.w,
      L = this.o.me.look3d,
      ease_ = k => k * k * (3 - 2 * k);
    b.t += dt;
    const k = min(1, b.t / b.long),
      // to the machine at a walk, a pause with a foot on the step, then over
      u = k < 0.26 ? (k / 0.26) * 0.2 : k < 0.62 ? 0.2 + ease_((k - 0.26) / 0.36) * 0.42 : 0.62 + ease_((k - 0.62) / 0.38) * 0.38;
    b.path.getPoint(min(1, u), cam.position);
    cam.position.y += sin(k * PI * 5) * 0.012 * (1 - k);
    // the eyes are on the step, then on the seat, then ahead
    const s = this.seat(),
      M = new THREE.Matrix4(),
      up = V(0, 1, 0),
      see = p => new THREE.Quaternion().setFromRotationMatrix(M.lookAt(cam.position, p, up)),
      dash = L.group.localToWorld(L.eye.clone().add(V(0, -0.42, -0.62))),
      seat = L.group.localToWorld(L.eye.clone().add(V(0, -0.75, -0.1))),
      q = b.q0.clone();
    const part = (a, c) => ease_(cl((k - a) / (c - a), 0, 1));
    if (cam.position.distanceTo(seat) > 0.2) q.slerp(see(seat), part(0, 0.3));
    q.slerp(see(dash), part(0.42, 0.72));
    q.slerp(s.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.045, 0, 0))), part(0.72, 1));
    cam.quaternion.copy(q);
    cam.rotateZ(-b.side * 0.09 * sin(part(0.3, 0.95) * PI));
    for (const [i, at, name, vol, rate] of [
      [1, 0.28, 'boards', 0.5, 0.8],
      [2, 0.5, 'creak', 0.3, 1.5],
      [3, 0.66, 'boards', 0.4, 1.1],
      [4, 0.9, 'creak', 0.4, 1.1],
    ])
      if (k > at && b.steps < i) {
        b.steps = i;
        sound.play(name, vol, { rate });
      }
    const fov = innerWidth < innerHeight ? 80 : 70;
    cam.fov += (fov - cam.fov) * part(0.5, 1);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.eye.copy(cam.position);
    [this.x, this.z] = [cam.position.x, cam.position.z];
    this.aboard = k > 0.6; // from here on the cockpit is drawn whole
    if (k >= 1 && !b.done) {
      b.done = true;
      this.o.aboard();
    }
  }
  // ---------- each picture ----------
  aim() {
    const { cam } = this.w,
      still = matchMedia('(prefers-reduced-motion:reduce)').matches,
      p = (this.gone / 0.74) * PI,
      go = min(1, hypot(...this.v) / WALK),
      k = still ? 0 : go * (hypot(...this.v) > 2.6 ? 1.5 : 1);
    this.eye.set(
      this.x + cos(this.look[0]) * sin(p) * 0.012 * k,
      this.h + EYE + (abs(sin(p)) - 0.6) * 0.03 * k + sin(this.t * 1.3) * 0.0025,
      this.z - sin(this.look[0]) * sin(p) * 0.012 * k,
    );
    cam.position.copy(this.eye);
    cam.up.set(0, 1, 0);
    cam.quaternion.setFromEuler(new THREE.Euler(this.look[1], this.look[0], sin(p) * 0.0022 * k, 'YXZ'));
    const fov = (innerWidth < innerHeight ? 74 : 62) * (this.close ? 0.46 : 1);
    if (abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * (this.t ? 0.16 : 1);
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }
  walk(dt) {
    const K = this.keys,
      c = this.controller(dt);
    this.want[0] += ((K.ArrowLeft ? 1 : 0) - (K.ArrowRight ? 1 : 0)) * dt * 1.9;
    const s = soft(dt, 26);
    this.look[0] += wrap(this.want[0] - this.look[0]) * s;
    this.look[1] += (this.want[1] - this.look[1]) * s;
    let side = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + c[0] + this.pad[0],
      ahead = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) + c[1] + this.pad[1];
    const l = max(1, hypot(side, ahead));
    side /= l;
    ahead /= l;
    const fast = (K.ShiftLeft || K.ShiftRight || c[2]) && ahead > 0,
      speed = (fast ? HURRY : WALK) * (this.dark > 0.5 ? 0.86 : 1) * (ahead < 0 ? 0.7 : 1),
      a = this.look[0],
      to = [(cos(a) * side - sin(a) * ahead) * speed, (-sin(a) * side - cos(a) * ahead) * speed],
      k = soft(dt, 9);
    this.v = this.v.map((v, i) => v + (to[i] - v) * k);
    if (hypot(...this.v) < 0.02) this.v = [0, 0];
    const others = [],
      f = this.o.field;
    for (const m of f.crew.men)
      if (m.on && hypot(m.e - this.x, -m.n - this.z) < 2.5) others.push([m.e, -m.n, /kneel|chock/.test(m.clip) ? 0.42 : 0.24]);
    if (f.van) {
      const q = f.van.position,
        r = f.van.rotation.y;
      for (const o of [-1.3, 0, 1.3]) others.push([q.x - sin(r) * o, q.z - cos(r) * o, 0.95]);
    }
    const [x, z] = this.solids.walk(this.x, this.z, this.v[0] * dt, this.v[1] * dt, GIRTH, others),
      d = hypot(x - this.x, z - this.z),
      step = Math.floor(this.gone / 0.74);
    if (dt) this.v = this.v.map((v, i) => (abs(v) > 0.3 && d < hypot(...this.v) * dt * 0.4 ? v * 0.5 : v));
    this.x = x;
    this.z = z;
    this.gone += d;
    if (Math.floor(this.gone / 0.74) !== step && d) {
      const wood = this.mess?.floor(x, z) != null;
      this.w.sound.play(wood ? 'boards' : 'step', (wood ? 0.2 : 0.13) * (fast ? 1.5 : 1), {
        side: step % 2 ? 0.12 : -0.12,
        rate: 0.92 + Math.random() * 0.16,
      });
    }
    this.h += (this.floor(x, z) - this.h) * soft(dt, 13);
  }
  shadow() {
    if (!this.self) return;
    const g = this.self.group;
    g.visible = !this.boarding;
    if (!g.visible) return;
    const f = ((this.gone / STRIDE) % 1) * 8,
      go = min(1, hypot(...this.v) / 1.2),
      A = POSE['walk' + Math.floor(f)],
      B = POSE['walk' + ((Math.floor(f) + 1) % 8)],
      m = f % 1,
      two = k => [0, 1].map(i => (A[k][i] * (1 - m) + B[k][i] * m) * go);
    strike(this.self, {
      hip: two('hip'),
      knee: two('knee'),
      lean: 0.05 * go,
      arms: A.arms.map((a, i) => [...a.slice(0, 6).map((v, j) => v * (1 - m) + B.arms[i][j] * m), { k: go }]),
    });
    g.position.set(this.x + sin(this.look[0]) * 0.1, this.h, this.z + cos(this.look[0]) * 0.1);
    g.rotation.y = PI + this.look[0];
  }
  step(dt) {
    const { w } = this;
    if (this.resting || this.away) dt = 0;
    this.t += dt;
    if (this.boarding) this.climb(dt);
    else {
      if (dt) this.walk(dt);
      this.aim();
    }
    // the eye gets used to the room
    const m = this.mess,
      deep = m ? m.deep(this.x, this.z) : 0;
    this.dark += (deep - this.dark) * (dt ? soft(dt, 3.2) : 0);
    const k = this.dark;
    this.shed += ((this.fittings?.deep(this.x, this.z) || 0) - this.shed) * (dt ? soft(dt, 2.4) : 0);
    const shed = this.shed,
      sky = w.sky;
    // by night it is the lamps that light the men in the mess, not the sky
    sky.roof = 1 - k * 0.55 + shed * 2.6 + (k * sky.night * 0.62) / max(0.05, sky.glowing);
    sky.lamplit = k;
    // eyes that are used to the night do not stay so in a lit room
    sky.bright = (1.02 + k * (this.o.night ? 0.5 : 0.75) + shed * 1.25) / (1 + (max(0.65, sky.open) - 1) * k);
    // under a roof the light comes off boards and earth, not out of a blue sky
    this.blue ||= sky.fill.color.clone();
    sky.fill.color.copy(this.blue).lerp(EARTH, max(k, shed) * 0.75);
    this.fittings?.light(min(1.2, sky.glowing * 0.75) / max(1, sky.open));
    if (m) {
      const near = m.step(dt, this.eye, this.playing);
      if (this.eye.distanceTo(m.group.position) < 14 || k > 0) {
        const p = m.world(m.hearth.x - 0.34, m.hearth.y + 0.24, 0);
        w.flash.position.copy(p);
        w.flash.color.setHex(0xff8a3a);
        w.flash.distance = 7;
        w.flash.intensity = 1.5 * near * max(k, 0.2);
      } else w.flash.intensity = 0;
    }
    if (dt) this.shadow();
    const ahead = V(-sin(this.look[0]), 0, -cos(this.look[0]));
    this.men?.step(
      dt,
      this.o.field.crew.men,
      this.eye,
      ahead,
      (x, z) => this.floor(x, z),
      q => (q.room ? 0.42 : 1),
    );
    // the sharp shadows fall a little ahead of you, where you are looking
    const focus = V(this.x, this.h + 1, this.z).addScaledVector(ahead, k > 0.5 ? 3 : 8.5 * max(0.25, cos(this.look[1])));
    const px = (BOX * 2) / 2048; // moved by whole points of the shadow picture, so that its edges do not crawl
    focus.set(Math.round(focus.x / px) * px, focus.y, Math.round(focus.z / px) * px);
    w.sun.target.position.copy(focus);
    w.sun.position.copy(focus).addScaledVector(w.sunDir, 60);
    // words
    const $ = this.$;
    if (this.captions > 0 && (this.captions -= dt) <= 0) $('fsay').classList.remove('on');
    if (this.t > 14 && !this.hinted) {
      this.hinted = 1;
      $('fkeys').classList.remove('on');
    }
    if (this.t > 5) $('fwhere').classList.add('gone');
    if (dt && !this.boarding) {
      const s = this.captions > 1 ? null : this.sought(), // while somebody speaks, nothing stands in front of his face
        t = s ? `${w.touch ? '' : 'E   '}${s.word}${s.more ? `      F   ${s.more}` : ''}` : '';
      if (t !== this.word) {
        this.word = t;
        const p = $('fdo');
        p.classList.toggle('on', !!s);
        if (s) {
          p.replaceChildren();
          const key = (c, q) => {
            const b = document.createElement('b');
            b.textContent = c;
            p.append(...(w.touch ? [] : [b]), q);
          };
          key('E', s.word);
          if (s.more && !w.touch) key('F', s.more[0].toUpperCase() + s.more.slice(1));
        }
        $('fact').hidden = !s;
      }
      $('fdot').hidden = this.captions > 1;
      $('fdot').classList.toggle('on', !!s);
    }
  }
  // A picture that leaves nothing out, drawn while the page is still dark: else the graphics card is handed each thing at the moment you turn towards it.
  // Returns what puts it back
  everything() {
    const { o } = this,
      cut = [];
    for (const g of [
      this.mess?.group,
      this.fittings?.group,
      this.self?.group,
      o.me.look3d.group,
      ...o.field.shops.map(s => s.group),
      ...(this.men?.idle || []).map(m => m.group),
    ])
      g?.traverse(q => {
        if (!q.frustumCulled) return;
        q.frustumCulled = false;
        cut.push(q);
      });
    return () => {
      for (const q of cut) q.frustumCulled = true;
    };
  }
  close_() {
    if (this.over) return;
    this.over = true;
    this.stop.abort();
    this.release();
    this.$('foot').hidden = true;
    for (const k of ['fsay', 'fdo']) this.$(k).classList.remove('on');
    this.$('fwhere').classList.remove('gone');
    const { w, o } = this,
      f = o.field;
    this.men?.close();
    if (this.self) {
      this.self.group.removeFromParent();
      this.self.skeleton.dispose();
    }
    this.mess?.close();
    this.fittings?.close();
    if (f.hut) f.hut.visible = true;
    const gone = new Set(this.extra);
    f.crew.men = f.crew.men.filter(m => !gone.has(m));
    if (this.playing) w.music.scene(null, false, 1.5);
    w.sky.roof = 1;
    w.sky.lamplit = 0;
    if (this.blue) w.sky.fill.color.copy(this.blue);
    w.flash.intensity = 0;
    w.flash.color.setHex(0xffc36a);
    w.flash.distance = 9;
  }
}
