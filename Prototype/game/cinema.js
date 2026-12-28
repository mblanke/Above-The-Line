// Films played live by the game: the opening (opening.js) and the scenes between the chapters (scenes.js).
// A film is a list of sets. Each set is one place in one weather, with its aircraft and men, and the shots taken there.
// Nothing here is a recorded picture: it is the game's own land, sky, aircraft and men, moved by hand and seen through a camera.
import * as THREE from 'three';
import { attitude, path } from './flight-paths.js';
import { Figure, light } from './people.js';
import { bearing } from './awards.js';
import { strike, walk, POSE, STRIDE } from './crew.js';
import { driven } from './motors.js';
import { Shop } from './maker.js';
import { LIFT } from './soil.js';

export const V = (...q) => new THREE.Vector3(...q);
export const ease = t => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
// A place [north, east, height] as the picture knows it
export const at3 = p => V(p[1], p[2], -p[0]);
const PI = Math.PI,
  G = 9.81;
// A hand holding a camera: a slow drift that never quite repeats
const hand = (t, k) => Math.sin(t * 1.13 + k * 2.1) * 0.6 + Math.sin(t * 2.31 + k * 4.7) * 0.3 + Math.sin(t * 5.3 + k) * 0.1;

// ---------- where a tyre meets the grass ----------
// The sun's shadow map is too coarse for the last few centimetres under a wheel, and without them an aircraft seems to float
let dim;
const soft = () =>
  (dim ||= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      q = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    for (const [at, k] of [
      [0, 0.95],
      [0.3, 0.7],
      [0.65, 0.22],
      [1, 0],
    ])
      q.addColorStop(at, `rgba(12,10,7,${k})`);
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  })());
const treads = {};
// The lowest points of each wheel, in the aircraft's own metres: how far to the side, and how far back
function tread(a) {
  return (treads[a.type] ||= (() => {
    const g = a.look3d.group,
      v = V(),
      low = [];
    g.updateMatrixWorld(true);
    g.traverse(o => {
      const p = o.isMesh && !o.isInstancedMesh && !a.look3d.props.includes(o) && o.geometry.attributes.position;
      if (!p || /Circle|Plane/.test(o.geometry.type)) return;
      for (let i = 0; i < p.count; i += 2) {
        g.worldToLocal(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
        if (v.z < 0.9 && v.z > -1.6) low.push([v.y, v.x, v.z]);
      }
    });
    const y = low.reduce((m, q) => Math.min(m, q[0]), 9),
      mean = (l, k) => l.reduce((t, q) => t + q[k], 0) / Math.max(1, l.length);
    return [-1, 1].map(side => low.filter(q => q[0] < y + 0.06 && q[1] * side > 0.1)).filter(l => l.length).map(l => [mean(l, 1), y, mean(l, 2)]);
  })());
}

// ---------- one place, with everybody in it ----------
export class Stage {
  // w: what the game lends (filmWorld in game.js); set: { at, build(stage), shots }
  constructor(w, set) {
    Object.assign(this, { w, set, men: [], planes: [], cars: [], shops: [], later: [], t: 0 });
    this.group = new THREE.Group();
    w.scene.add(this.group);
    light.env = w.env();
    this.b = w.run.b;
  }
  ground(n, e) {
    return this.w.ground(n, e);
  }
  // ---------- aircraft ----------
  plane(type, livery = '', side = 'A', o = {}) {
    const a = this.b.add({ type, livery, side, at: [0, 0, 5000], kmh: 150, pilot: '' });
    a.brain = null;
    a.rounds = 480;
    Object.assign(a, { cineRate: 0, cineOn: false, rpm: 0, ...o });
    this.w.body(a);
    this.planes.push(a);
    a.look3d.group.visible = false;
    return a;
  }
  // Puts it on a line (flight-paths.js) at t. roll, nose: see attitude()
  fly(a, line, t, { roll = 0, nose, rpm = 1350, throttle = 0.9, shake = 1 } = {}) {
    const s = line(t),
      wob =
        Math.sin(t * 1.7 + a.pos[0] * 0.001 + this.planes.indexOf(a) * 2.3) * 0.022 * shake +
        Math.sin(t * 3.9 + this.planes.indexOf(a)) * 0.008 * shake,
      { q, nz } = attitude(s, roll + wob, nose);
    this.put(a, s.at, q, [s.v[0], s.v[1], -s.v[2]], nz);
    const was = a.cinePhi ?? a.phi,
      turn = Math.atan2(Math.sin(a.phi - was), Math.cos(a.phi - was)) / Math.max(1e-3, this.dt || 1 / 60);
    a.cinePhi = a.phi;
    const to = Math.max(-0.35, Math.min(0.35, turn * 0.22));
    a.surf.a += (to - a.surf.a) * Math.min(1, (this.dt || 0.02) * 9);
    a.surf.e = Math.max(-0.3, Math.min(0.3, (nz - 1) * -0.06));
    a.surf.r = a.surf.a * 0.4;
    a.rpm = rpm;
    a.throttle = throttle;
    return a;
  }
  put(a, at, q, v = [0, 0, 0], nz = 1) {
    a.was = a.v;
    a.pos = [at[0], at[1], -at[2]];
    a.q = q;
    a.v = v;
    a.nz = nz;
    a.speed = Math.hypot(...v);
    a.attitude();
    a.cineOn = true;
    return a;
  }
  // On its wheels at [north, east], nose towards psi. tail: 1 down on the skid, 0 up level; up: metres off the grass
  rest(a, [n, e], psi, { tail = 1, up = 0, v = 0, climb = 0, rpm = 0, throttle = 0, roll = 0 } = {}) {
    const { rest, sit, tail: low } = this.w.legs(a),
      pitch = rest * tail + (climb ? Math.atan2(climb, Math.max(1, v)) : 0),
      h = this.ground(n, e) + sit + (low - sit) * tail + up;
    this.press(a, psi, up);
    this.put(a, [n, e, h - (up ? 0 : 0.012)], this.w.euler(roll, pitch, psi), [Math.cos(psi) * v, Math.sin(psi) * v, -climb]);
    a.rpm = rpm;
    a.throttle = throttle;
    return a;
  }
  // The dark under its wheels. They are laid out in dabs(), when the aircraft has its place
  press(a, psi, up) {
    a.dabs ||= tread(a).map(at => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), soft());
      m.renderOrder = 1;
      m.scale.set(0.42, 1, 0.95);
      this.group.add(m);
      return { m, at };
    });
    a.pressed = up < 0.05 ? psi : null;
  }
  dabs() {
    for (const a of this.planes) {
      if (!a.dabs) continue;
      a.look3d.group.updateMatrixWorld(true);
      for (const { m, at } of a.dabs) {
        m.visible = a.cineOn && a.pressed != null;
        if (!m.visible) continue;
        a.look3d.group.localToWorld(m.position.set(...at));
        m.position.y = this.ground(-m.position.z, m.position.x) + 0.015;
        m.rotation.y = -a.pressed;
      }
      a.pressed = null;
    }
  }
  empty(a, on = true) {
    for (const o of a.look3d.crew || []) o.visible = !on;
    a.cineEmpty = on;
  }
  hide(...list) {
    for (const a of list.length ? list : this.planes) {
      a.cineOn = false;
      a.pos = [0, 0, -9000]; // no shadow on the grass, no exhaust
      a.rpm = 0;
      if (a.look3d) a.look3d.group.visible = false;
    }
  }
  // A point of the aircraft: x ahead, y to the right, z up, metres from its middle
  on(a, x, y, z) {
    const w = this.w.toW(a, [x, y, -z]);
    return at3([a.pos[0] + w[0], a.pos[1] + w[1], -a.pos[2] - w[2]]);
  }
  // The same, but level: ahead along its course, right, up
  by(a, x, y, z) {
    const L = Math.hypot(a.v[0], a.v[1]),
      c = L > 0.5 ? a.v[0] / L : Math.cos(a.psi),
      s = L > 0.5 ? a.v[1] / L : Math.sin(a.psi);
    return at3([a.pos[0] + c * x - s * y, a.pos[1] + s * x + c * y, -a.pos[2] + z]);
  }
  // A point measured from the pilot's eye: ahead, right, up
  eye(a, x = 0, y = 0, z = 0) {
    const g = a.look3d.group;
    g.updateMatrixWorld(true);
    return g.localToWorld(a.look3d.eye.clone().add(V(y, z, -x)));
  }
  // How far ahead of its middle the propeller turns
  hub(a) {
    const o = a.look3d.props[0];
    a.look3d.group.updateMatrixWorld(true);
    const v = o.getWorldPosition(V());
    return (-v.z - a.pos[0]) * Math.cos(a.psi) + (v.x - a.pos[1]) * Math.sin(a.psi);
  }
  // The cough of smoke when an engine catches
  puff(a, n = 10) {
    for (let i = 0; i < n; i++) {
      const p = this.on(a, 0.4 + Math.random(), (Math.random() - 0.5) * 1.1, 0.1 + Math.random() * 0.5),
        back = this.on(a, -1, 0, 0).sub(this.on(a, 0, 0, 0)).multiplyScalar(3.4);
      this.w.fx.add(p, 0xb4b7ba, { size: 0.25, grow: 1.5, life: 1.2 + Math.random() * 1.2, alpha: 0.5, vel: [back.x, 0.5, back.z], drag: 1.4 });
    }
  }
  // Its guns, for this step. target: an aircraft the bullets go to; else straight ahead. The swung gun of a two-seater needs a target
  fire(a, dt, { target, wide = 1, swung = false } = {}) {
    const g = (swung && a.t.gunner) || a.t.gun || { x: 1.6, y: 0.18, z: -0.55, rate: 0.06 };
    a.cineRate -= dt;
    while (a.cineRate <= 0) {
      a.cineRate += (g.rate || 0.11) * (swung ? 1 : 1);
      a.rounds = a.rounds > 30 ? a.rounds - 1 : 480;
      const m = this.w.toW(a, [g.x, (a.rounds % 2 ? 1 : -1) * (g.y || 0), g.z]).map((k, i) => k + a.pos[i]),
        r = () => (Math.random() - 0.5) * 9 * wide;
      let v;
      if (target) {
        const R = Math.hypot(...target.pos.map((k, i) => k - m[i])),
          T = R / 700,
          to = target.pos.map((k, i) => k + target.v[i] * T - m[i] - (i === 2 ? (G * T * T) / 2 : 0) - a.v[i] * T),
          L = Math.hypot(...to) || 1;
        v = to.map((k, i) => (k / L) * 745 + a.v[i] + r());
        if (swung) a.aim = this.w.toB(a, to);
      } else v = this.w.toW(a, [745, r(), r() - 6]).map((k, i) => k + a.v[i]);
      this.b.guns.shoot(m, v, a, a.rounds % 3 === 0);
      a.flash = 0.03;
      this.b.events.push({ kind: 'shot', by: a, swung });
    }
  }
  // Bullets strike it: holes, splinters and torn cloth where they go in, from the side of `by`
  hit(a, by, zone = 'body') {
    const j = k => (Math.random() - 0.5) * k,
      x = zone === 'engine' ? 1 : zone === 'tank' ? 0.2 : zone === 'wing' ? 0.3 : -1.2,
      p = [x + j(1.4), zone === 'wing' ? j(a.t.b * 0.8) : j(0.5), -0.1 + j(0.6)],
      d = this.w.toB(a, by ? by.pos.map((k, i) => a.pos[i] - k) : [1, 0, 0]),
      L = Math.hypot(...d) || 1,
      n = d.map(k => k / L),
      w = this.w.toW(a, p).map((k, i) => k + a.pos[i]);
    this.b.events.push({
      kind: 'hit',
      a,
      p: w,
      body: zone !== 'wing',
      zone,
      path: [p.map((k, i) => k - n[i] * 3), p.map((k, i) => k + n[i] * 3)],
    });
  }
  // A shell burst in the air. side: whom it is meant for; the Germans' burst black
  flak(at, side = 'A') {
    this.b.events.push({ kind: 'archie', at: [at[0], at[1], -at[2]], side, near: 99 });
  }
  shell(n, e, heavy = false) {
    this.w.lines.burst({ n, e, heavy });
  }
  // ---------- men ----------
  // act: what he does, a function (figure, t) called for every picture; the others are ready-made ones in Act below
  man(kit, face, [n, e], psi, { lod = 1, tall = 1, seed = this.men.length + 1, act = Act.stand, extra = [], wide = 1, dress } = {}) {
    const f = new Figure(kit, { face, lod, tall, seed, extra });
    f.seed = seed;
    f.start = { n, e, psi, act, on: true, gone: 0, up: 0, nod: undefined };
    Object.assign(f, f.start);
    f.group.scale.x *= wide;
    f.group.scale.z *= 0.5 + wide * 0.5;
    dress?.(f);
    // a badge shines in this sky, not in the one it was made for
    const env = this.w.env();
    f.group.traverse(o => {
      if (o.isMesh && !o.isSkinnedMesh && o.material.envMap !== env) Object.assign(o.material, { envMap: env, envMapIntensity: o.material.metalness > 0.5 ? 1.25 : 0.6, needsUpdate: true });
    });
    this.group.add(f.group);
    this.men.push(f);
    return f;
  }
  // Loose things from maker.js and sheds.js. make(shop): draws round the middle of `place`, turned by turn
  thing([n, e], turn, make, lift = 0) {
    const s = new Shop();
    s.at(0, 0, 0, 0);
    make(s);
    const g = new THREE.Group();
    for (const m of s.meshes(this.w.env())) {
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    g.rotation.y = turn;
    g.position.set(e, this.ground(n, e) + lift, -n);
    Object.assign(g, { n, e, lift });
    this.group.add(g);
    this.shops.push(g);
    return g;
  }
  car(kind) {
    const d = driven(kind, {}, this.w.env());
    d.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
    this.group.add(d);
    this.cars.push(d);
    return d;
  }
  // Drives it to [north, east] facing psi, its wheels turning by the way it went
  drive(d, [n, e], psi) {
    const h = k => this.ground(n + Math.cos(psi) * k, e + Math.sin(psi) * k),
      a = h(1.7),
      b = h(-1.7);
    if (d.was) d.roll(Math.hypot(n - d.was[0], e - d.was[1]));
    d.was = [n, e];
    d.position.set(e, (a + b) / 2, -n);
    d.rotation.set(Math.atan2(a - b, 3.4), -psi, 0, 'YXZ');
  }
  // ---------- one step of everything ----------
  step(dt) {
    this.t += dt;
    const q = this.b.guns;
    q.step(dt, []);
    for (const g of this.shops) g.position.y = this.ground(g.n, g.e) + g.lift;
  }
  settleMen() {
    for (const f of this.men) {
      f.group.visible = f.on;
      if (!f.on) continue;
      f.act(f, this.t + f.seed * 3.1, this);
      f.group.position.set(f.e, this.ground(f.n, f.e) + (f.up || 0), -f.n);
      f.group.rotation.y = PI - f.psi;
    }
    this.group.updateMatrixWorld(true);
  }
  close() {
    this.w.scene.remove(this.group);
    this.group.traverse(o => o.isInstancedMesh && o.dispose());
    for (const f of this.men) f.skeleton.dispose();
  }
}

// ---------- what a man can do ----------
export const Act = {
  // At ease, each in his own way: every man's number gives him another way to stand
  stand: (f, t) => {
    bearing(f, f.seed * 4 + 2, false, 4, t);
    f.apply();
  },
  attention: (f, t) => {
    bearing(f, 1, true, 4, t);
    f.apply();
  },
  // Walks from where he is; whoever moves him adds to f.gone, the metres he has come
  walk: (f, t) => {
    const p = walk(((f.gone / (STRIDE * 1.04)) % 1) * 8);
    strike(f, p);
    f.look(Math.sin(t * 0.7 + f.seed) * 5, f.nod ?? -4);
    f.live(t, { busy: 0.6 });
    f.apply();
    grounded(f);
  },
  // Heels together, head bowed
  mourn: (f, t) => {
    bearing(f, 1, true, 4, t);
    f.look(Math.sin(t * 0.4) * 2, -24 - 4 * Math.sin(t * 0.23));
    f.live(t, { busy: 0.2 });
    f.apply();
  },
  // The right hand to the cap. k: a function that says how far, 0 to 1
  salute: k => (f, t) => {
    bearing(f, 1, true, 4, t);
    f.salute(k());
    f.live(t, { busy: 0.3 });
    f.apply();
  },
  // Between two of the ground crew's poses (crew.js), k from 0 to 1
  between: (a, b, k) => f => {
    const A = POSE[a],
      B = POSE[b],
      q = Math.max(0, Math.min(1, typeof k === 'function' ? k() : k)),
      m = (x = 0, y = 0) => x + (y - x) * q,
      two = (x = [0, 0], y = [0, 0]) => x.map((v, i) => m(v, y[i]));
    strike(f, {
      hip: two(A.hip, B.hip),
      knee: two(A.knee, B.knee),
      lean: m(A.lean, B.lean),
      turn: m(A.turn, B.turn),
      look: m(A.look, B.look),
      nod: m(A.nod, B.nod),
      heel: A.heel,
      arms: (A.arms || []).map((t, i) => t && [...t.slice(0, 6).map((v, j) => m(v, B.arms?.[i]?.[j] ?? v)), t[6]]),
    });
    grounded(f);
  },
};
// The lower foot stays on the grass, however far the other is lifted
function grounded(f) {
  const J = f.plan.B.J,
    low = Math.min(
      ...['foot.R', 'foot.L', 'toe1-1.R', 'toe1-1.L'].filter(n => f.id(n) !== undefined).map(n => f.pos[f.id(n)].y - J[f.id(n)].y),
    );
  f.up = -low;
}
// Moves a man along a straight line at a walk: from [n, e] to [n, e], done at k = 1. Returns how far he has come, 0 to 1
export function going(f, from, to, t, speed = 1.35) {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]),
    g = Math.max(0, Math.min(d, t * speed));
  f.n = from[0] + ((to[0] - from[0]) * g) / d;
  f.e = from[1] + ((to[1] - from[1]) * g) / d;
  f.psi = Math.atan2(to[1] - from[1], to[0] - from[0]);
  f.gone = g;
  f.act = Act.walk;
  return g / d;
}

// Two men shake hands, .74 m apart and facing each other. k: how far their hands have met, 0 to 1; s: seconds since they did
export function shake(a, b, k, s, t) {
  const V3 = (x, y, z) => V(x, y, z);
  for (const f of [a, b]) {
    f.act = () => {};
    f.group.position.set(f.e, f.floor, -f.n);
    f.group.rotation.y = PI - f.psi;
    bearing(f, 1, true, 4, t + f.seed);
    f.group.updateMatrixWorld(true);
  }
  const move = Math.sin(s * 7) * 0.016 * ease(1 - Math.abs(s - 0.9) / 1.2),
    m = V((a.e + b.e) / 2, a.floor + 1.06 + move, -(a.n + b.n) / 2);
  for (const f of [a, b]) {
    const c = f.group.worldToLocal(m.clone());
    f.lean(-1 + 4 * k).look(0, -2 * k);
    f.arm(0, c.add(V3(-0.022, 0.012, -0.098)), { fingers: V3(0.12, -0.06, 1), palm: V3(1, -0.12, -0.1), pole: V3(-0.45, -1, -0.5), grip: 'shake', k });
    f.live(t + f.seed, { busy: 0.5, smile: f === a ? 0.3 * k : 0.5 * k, speak: f === b && s > 0.8 && s < 3 ? 0.28 * Math.abs(Math.sin(s * 6.1) * Math.sin(s * 2.3 + 1)) : 0 });
    f.apply();
  }
}

// ---------- the projector ----------
const HTML = `<div id="cfade"></div><div class="cbar"></div><div class="cbar low"></div><p id="ccard"></p><p id="ctext"></p><div id="ctitle"><h2></h2><p></p></div><button id="cskip">Skip</button>`;
const $ = id => document.getElementById(id),
  say = (o, s) => o.textContent !== s && (o.textContent = s);

export class Cinema {
  constructor(w) {
    this.w = w;
    const box = (this.box = document.createElement('section'));
    box.id = 'cinema';
    box.hidden = true;
    box.innerHTML = HTML;
    document.body.append(box);
    $('cskip').onclick = () => this.skip();
    box.onclick = e => e.target === box && this.skip();
    this.film = null;
  }
  get on() {
    return !!this.film;
  }
  // film: { sets }; done: what to do when it is over or skipped
  async play(film, done = () => {}) {
    const mine = (this.film = film);
    Object.assign(this, { done, i: 0, t: 0, state: 'load', stage: null, black: 1, waited: 0, over: false });
    this.box.hidden = false;
    say($('ctext'), '');
    $('ctitle').classList.remove('on');
    this.w.enter();
    this.w.music.scene(null, false, 0.8);
    if (this.film === mine) await this.load(0);
  }
  // One set: the land, the sky, the aircraft and the men, all behind black
  async load(i) {
    const film = this.film,
      set = film.sets[i],
      { w } = this;
    Object.assign(this, { i, state: 'load', waited: 0, black: 1 });
    this.shade();
    // words for the wait: one card, or several that follow each other
    const words = [set.card || ''].flat();
    this.card(words[0]);
    clearInterval(this.turning);
    let page = 0;
    if (words[1]) this.turning = setInterval(() => (++page < words.length && this.state !== 'play' ? this.card(words[page]) : clearInterval(this.turning)), 3400);
    this.stage?.close();
    this.stage = null;
    // each set has its own piece, which begins on its first picture
    const tune = set.music && w.music.fetch(set.music);
    try {
      await w.open(set);
      if (this.film !== film) return;
      const S = (this.stage = new Stage(w, set));
      if (set.men) await w.load(set.men);
      set.build(S);
      w.star(S.planes[0]);
      this.shot = 0;
      this.begin(0);
      this.show(0);
      await w.ready(set, S);
      await tune;
    } catch (e) {
      console.error(e);
      this.finish();
      return;
    }
    if (this.film !== film) return;
    if (this.over) return this.finish();
    this.state = 'warm';
    this.warmed = 0;
  }
  card(text) {
    say($('ccard'), text);
    $('ccard').classList.toggle('on', !!text);
  }
  get set() {
    return this.film.sets[this.i];
  }
  get now() {
    return this.set.shots[this.shot];
  }
  begin(k, quiet = true) {
    const S = this.stage,
      shot = this.set.shots[k];
    this.shot = k;
    this.s = 0;
    this.w.fresh();
    S.b.guns.list = [];
    if (!shot.keep) this.w.wipe();
    S.hide();
    for (const f of S.men) Object.assign(f, f.start);
    S.next = S.dt = 0;
    shot.begin?.(S);
    // what must have happened before the shot opens: smoke that hangs, men in mid-step
    if (shot.pre) {
      this.w.hush(true);
      this.early = true;
      for (let s = -shot.pre; s < 0; s += 1 / 15) this.act(s, 1 / 15, true);
      this.w.hush(false);
      this.early = false;
    }
    this.act(0, 0, quiet);
  }
  // Everything in the shot at s
  act(s, dt, quiet = false) {
    const S = this.stage;
    S.dt = dt;
    this.now.step?.(S, s, dt);
    S.step(dt);
    this.w.tick(dt, quiet);
    S.settleMen();
    for (const a of S.planes) if (a.cineOn) this.w.place(a, dt, a === this.seat);
    S.dabs();
    for (const a of S.planes) if (a.cineOn && a.cineEmpty) for (const o of a.look3d.crew || []) o.visible = false;
    this.aim(s);
    this.w.effects(dt, this.early);
  }
  aim(s) {
    const S = this.stage,
      shot = this.now,
      { cam, sun, sunDir, sky } = this.w,
      c = shot.view(S, s, Math.min(1, s / shot.len));
    const shake = c.shake ?? 0.25,
      d = c.from.distanceTo(c.to),
      t = s + this.i * 7 + this.shot * 3;
    if (!c.free) c.from.y = Math.max(c.from.y, this.w.ground(-c.from.z, c.from.x) + (c.low ?? 0.25));
    c.to.x += hand(t, 1) * 0.004 * d * shake;
    c.to.y += hand(t, 2) * 0.004 * d * shake;
    const tall = cam.aspect < 1.2 ? 1.35 : 1,
      fov = (c.fov || 35) * tall,
      near = c.near || 0.08;
    cam.position.copy(c.from);
    cam.up.copy(c.up || V(0, 1, 0));
    cam.lookAt(c.to);
    if (c.tilt) cam.rotateZ(c.tilt);
    if (cam.fov !== fov || cam.near !== near) {
      cam.fov = fov;
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
    sky.lens = c.blur ? { sharp: c.sharp ?? d, blur: c.blur * 0.012 } : null;
    const at = c.middle || c.to,
      r = c.box || 11;
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(sunDir, 60);
    if (this.r !== r) {
      this.r = r;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = r < 3 ? 0.004 : 0.02;
      sun.shadow.bias = r < 3 ? -0.00004 : -0.0004;
    }
    LIFT.value = c.lift ?? 1.6;
  }
  // Draws shot k as it opens, for the tests and for the rehearsal behind black
  show(k, s = 0) {
    if (this.shot !== k || s < this.s) this.begin(k);
    for (; this.s < s; this.s += 1 / 30) this.act(this.s, 1 / 30, true);
    this.act(this.s, 0, true);
  }
  // Called for every picture
  frame(dt) {
    if (!this.film) return;
    this.waited += dt;
    if (this.state === 'load' || !this.stage) return;
    if (this.state === 'warm') {
      const n = this.set.shots.length;
      // each view twice behind black, so that no cut stumbles later
      if (this.warmed < n * 2) {
        if (this.warmed % 2 === 0) this.show(this.warmed >> 1, Math.min(0.2, this.set.shots[this.warmed >> 1].len));
        this.warmed++;
        this.w.draw(0);
        return;
      }
      if (this.waited < (this.set.card ? (this.set.hold ?? 2.6) : 0.2) || !this.w.through()) return;
      this.w.wipe();
      this.begin(0, false);
      this.state = 'play';
      this.card('');
      if (this.set.music) this.w.music.scene(this.set.music, true, 3);
      this.w.lift();
      dt = 0;
    }
    this.t += dt;
    this.s += dt;
    if (this.s >= this.now.len) {
      if (this.shot + 1 < this.set.shots.length) {
        const more = this.s - this.now.len;
        this.begin(this.shot + 1, false);
        this.s = Math.min(0.05, more);
        dt = this.s;
      } else if (this.i + 1 < this.film.sets.length) return void this.load(this.i + 1);
      else return this.finish();
    }
    this.act(this.s, dt);
    const shot = this.now,
      into = shot.into ?? (this.shot ? 0 : 0.9),
      out = shot.out ?? (this.shot + 1 < this.set.shots.length ? 0 : 0.9);
    this.black = Math.max(into ? 1 - this.s / into : 0, out ? 1 - (shot.len - this.s) / out : 0, 0);
    this.shade();
    const text = (typeof shot.text === 'function' ? shot.text(this.s) : shot.text) || '';
    if (text) say($('ctext'), text);
    $('ctext').classList.toggle('on', !!text && this.s > 0.35 && this.s < shot.len - 0.35);
    const title = shot.title && this.s > (shot.titleAt || 0);
    if (title) {
      say($('ctitle').firstChild, shot.title[0]);
      say($('ctitle').lastChild, shot.title[1] || '');
    }
    $('ctitle').classList.toggle('on', !!title);
    this.w.draw(dt);
  }
  shade() {
    $('cfade').style.opacity = this.black.toFixed(3);
  }
  skip() {
    if (!this.film || this.over) return;
    this.over = true;
    // land and men are never left half made: what is loading is waited for, and only then is the film closed
    if (this.state === 'load') {
      clearInterval(this.turning);
      this.card('One moment');
      $('cskip').hidden = true;
    } else this.finish();
  }
  finish() {
    clearInterval(this.turning);
    const { done, stage, over } = this;
    if (!this.film) return;
    this.film = this.stage = null;
    stage?.close();
    this.box.hidden = true;
    $('cskip').hidden = false;
    this.card('');
    $('ctitle').classList.remove('on');
    $('ctext').classList.remove('on');
    LIFT.value = 1;
    this.r = 0;
    this.w.leave();
    done(!over);
  }
}
export { path };
