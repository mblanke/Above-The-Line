// The men near you while you walk. Farther off they are the copies of crew.js, which glide between two poses. Within a few metres each becomes a man of his own:
// he breathes and blinks, moves from one thing to the next without a jump, looks round when you come close, and answers when you speak to him.
import * as THREE from 'three';
import { Figure, load } from './people.js';
import { wear } from './insignia.js';
import { POSE, CLIP, FACE, STRIDE, TOOL, strike, held, lowest } from './crew.js';

const V = (...q) => new THREE.Vector3(...q),
  { PI, sin, cos, atan2, hypot, min, max, exp } = Math,
  DEG = 180 / PI,
  turnTo = (a, b) => atan2(sin(b - a), cos(b - a)),
  mixed = (a, b, k) => a + (b - a) * k,
  soft = (dt, speed) => 1 - exp(-dt * speed);
export const NEAR = 9; // metres within which a man may be drawn by himself

// ---------- a pose as plain numbers, so that any two can be mixed ----------
const NONE = [0, 0];
function sample(name, mix, gone) {
  let [a, b] = CLIP[name] || CLIP.stand;
  if (name === 'walk') {
    const f = (((gone || 0) / STRIDE) % 1) * 8;
    a = 'walk' + Math.floor(f);
    b = 'walk' + ((Math.floor(f) + 1) % 8);
    mix = f % 1;
  }
  const A = POSE[a],
    B = POSE[b],
    n = k => mixed(A[k] || 0, B[k] || 0, mix),
    pair = k => [0, 1].map(i => mixed((A[k] || NONE)[i], (B[k] || NONE)[i], mix));
  return {
    names: [a, b],
    mix,
    lean: n('lean'),
    turn: n('turn'),
    look: n('look'),
    nod: n('nod'),
    heel: n('heel'),
    hip: pair('hip'),
    knee: pair('knee'),
    arms: [0, 1].map(i => {
      const p = A.arms?.[i],
        q = B.arms?.[i];
      if (!p && !q) return null;
      const u = p || q,
        v = q || p;
      return { at: [0, 1, 2, 3, 4, 5].map(j => mixed(u[j], v[j], mix)), hand: (mix < 0.5 ? u : v)[6] || {} };
    }),
    spanner: !!A.spanner,
    rag: !!A.rag,
  };
}
const TOOLS = {},
  KEPT = {};
const tool = name =>
  (TOOLS[name] ||= (() => {
    const T = TOOL[name](),
      n = T.g.attributes.position.count,
      fill = (v, k) =>
        new THREE.BufferAttribute(
          Float32Array.from({ length: n * k }, (_, i) => v[i % k] ?? 1),
          k,
        );
    T.g.setAttribute('color', fill(T.color, 3));
    T.g.setAttribute('look', fill(T.look, 4));
    return T.g;
  })());

// ---------- one man ----------
class Man {
  constructor(m, seed) {
    const who = m.who ?? 0,
      face = FACE[m.kit][who];
    this.f = new Figure(m.kit, { face, lod: 0, tall: m.tall || 1, seed });
    this.kit = m.kit;
    // his rank: an officer has it on his shoulders. The copies farther off go without
    if (/^(british|german)_(officer|early|bluse)$/.test(m.kit)) wear(this.f, this.f.theirs ? 'leutnant' : who ? 'captain' : 'first');
    this.id = m.kit + face;
    // his own dye and his own light: the same program as every other man's, with other numbers in it
    for (const o of [this.f.coat, this.f.face]) {
      const was = o.material;
      o.material = was.clone();
      o.material.onBeforeCompile = was.onBeforeCompile;
      o.material.customProgramCacheKey = was.customProgramCacheKey;
    }
    this.dye = this.f.coat.material.color.clone();
    this.tools = {};
    this.t = seed * 3.7;
    this.group = this.f.group;
  }
  // Takes over from a copy, in the very pose the copy has
  take(m) {
    this.m = m;
    m.live = this;
    this.group.scale.setScalar(m.tall || 1);
    this.f.coat.material.color.copy(this.dye).multiplyScalar(m.tint ?? 1);
    this.s = null;
    this.head = [0, 0, 0];
    this.said = 0;
    this.home = null;
    this.body = null;
  }
  drop() {
    if (this.m) this.m.live = null;
    if (this.home !== null && this.m) this.m.face = this.home;
    this.m = null;
    this.group.visible = false;
  }
  // eye: where you are looking from, in the world; dim: how light it is where he stands
  step(dt, eye, ground, dim = 1) {
    const { m, f } = this,
      d = hypot(eye.x - m.e, eye.z + m.n);
    this.t += dt;
    const to = sample(m.clip, m.mix ?? 0.5 - 0.5 * cos(m.t * 2.2), m.gone),
      k = this.s ? soft(dt, m.clip === 'walk' ? 14 : 5.5) : 1,
      s = (this.s ||= { arms: [{ on: 0 }, { on: 0 }] });
    for (const n of ['lean', 'turn', 'look', 'nod', 'heel']) s[n] = mixed(s[n] ?? to[n], to[n], k);
    for (const n of ['hip', 'knee']) s[n] = to[n].map((v, i) => mixed(s[n]?.[i] ?? v, v, k));
    to.arms.forEach((a, i) => {
      const q = s.arms[i];
      q.on = mixed(q.on, a ? 1 : 0, k);
      if (!a) return;
      q.at = q.at && q.on > 0.03 ? q.at.map((v, j) => mixed(v, a.at[j], k)) : a.at;
      if (a.hand !== q.hand && (q.wait = (q.wait || 0) + dt) > 0.12) {
        q.hand = a.hand;
        q.wait = 0;
      }
      q.hand ||= a.hand;
    });
    const low = mixed(lowest(m.kit, to.names[0]), lowest(m.kit, to.names[1]), to.mix);
    s.low = mixed(s.low ?? low, low, k);

    // Standing men who are spoken to turn round to you, and back again afterwards
    const way = atan2(eye.x - m.e, -eye.z - m.n),
      talking = this.said > this.t - 5;
    if (/^(stand|easy|watch)$/.test(m.clip) && !m.fixed) {
      if (talking && Math.abs(turnTo(m.face, way)) > 0.5) {
        this.home ??= m.face;
        m.face += turnTo(m.face, way) * soft(dt, 3);
      } else if (!talking && this.home !== null) {
        m.face += turnTo(m.face, this.home) * soft(dt, 1.6);
        if (Math.abs(turnTo(m.face, this.home)) < 0.02) this.home = null;
      }
    } else this.home = null;
    this.body = this.body === null ? m.face : this.body + turnTo(this.body, m.face) * soft(dt, 9);

    // His head follows you, as far as a neck goes
    const rel = turnTo(way, this.body) * DEG - s.turn * DEG * 0.8, // to his left
      up = atan2(eye.y - (this.group.position.y + 1.62 * (m.tall || 1)), max(0.4, d)) * DEG,
      free = m.clip !== 'swing' && m.clip !== 'walk',
      heed = Math.abs(rel) < 105 && d < (talking ? 6 : free ? 3.6 : 2.2) && (talking || sin(this.t * 0.37 + f.seed) > -0.72);
    this.head[2] += ((heed ? 1 : 0) - this.head[2]) * soft(dt, 3.2);
    const a = max(-62, min(62, rel)),
      b = max(-28, min(24, up + s.lean * DEG * 0.9));
    this.head[0] += (a - this.head[0]) * soft(dt, 6);
    this.head[1] += (b - this.head[1]) * soft(dt, 6);
    const h = this.head[2],
      yaw = mixed(s.look, this.head[0], h),
      nod = mixed(s.nod, this.head[1], h);

    strike(f, {
      lean: s.lean,
      turn: s.turn,
      hip: s.hip,
      knee: s.knee,
      heel: s.heel > 4 ? s.heel : 0,
      look: yaw || 0.01,
      nod,
      breath: sin(this.t * (m.clip === 'walk' ? 2.2 : 1.35)),
      arms: s.arms.map(q => (q.at && q.on > 0.02 ? [...q.at, { ...q.hand, k: min(1, q.on * 1.02) }] : null)),
    });
    const words = talking
      ? max(0, sin(this.t * 13.7) * 0.5 + sin(this.t * 8.3) * 0.4 + 0.12) * min(1, (this.said + (this.long || 3) - this.t) * 3)
      : 0;
    f.live(this.t, {
      yaw: h > 0.3 ? max(-20, min(20, rel - yaw)) : 0,
      up: h > 0.3 ? max(-10, min(10, up + s.lean * DEG - nod)) : 0,
      busy: h > 0.3 ? 0.5 : 1,
      smile: talking ? 0.35 : h * 0.16,
      speak: max(0, words),
      raise: talking ? 0.2 + 0.2 * sin(this.t * 1.9) : 0,
    });

    const y = ground(m.by ? m.by[1] : m.e, m.by ? -m.by[0] : -m.n) + (m.lift || 0) - 0.012;
    this.group.position.set(m.e, y - s.low * (m.tall || 1), -m.n);
    this.group.rotation.y = PI - this.body;
    for (const [i, name] of [
      [0, 'spanner'],
      [1, 'rag'],
    ]) {
      if (!to[name]) {
        if (this.tools[name]) this.tools[name].visible = false;
        continue;
      }
      const o = (this.tools[name] ||= (() => {
        const q = new THREE.Mesh(tool(name), this.f.coat.material);
        q.matrixAutoUpdate = false;
        q.castShadow = q.receiveShadow = true;
        this.group.add(q);
        return q;
      })());
      o.visible = true;
      o.matrix.copy(held(f, i, name));
      o.matrixWorldNeedsUpdate = true;
    }
    this.dim = this.dim === undefined ? dim : mixed(this.dim, dim, soft(dt, 6));
    f.coat.material.envMapIntensity = f.face.material.envMapIntensity = 1.1 * this.dim;
    this.group.visible = true;
  }
  say(seconds) {
    this.said = this.t;
    this.long = seconds;
  }
  end() {
    this.drop();
    this.group.removeFromParent();
    // the first of each stays: when its last user goes, the graphics card forgets a program and has to build it again for the next man
    for (const k of ['coat', 'face']) {
      const m = this.f[k].material;
      KEPT[k] ? m.dispose() : (KEPT[k] = m);
    }
    this.f.skeleton.dispose();
  }
}

// ---------- all of them ----------
export class Company {
  // most: how many may be drawn by themselves at once
  constructor(scene, most = 4) {
    this.scene = scene;
    this.most = most;
    this.idle = [];
    this.men = [];
    this.kits = new Set();
    this.made = 0;
  }
  // The finest grade of these uniforms and their faces. The walk begins without waiting for it
  async fetch(kits) {
    if (!this.most) return;
    await load(kits, [...new Set(kits.flatMap(k => FACE[k]))], [0]);
    for (const k of kits) this.kits.add(k);
  }
  // Puts one of each man in the scene, so that his programs and pictures are ready before he is met
  rehearse(at) {
    for (const k of this.kits)
      for (const who of [0, 1]) {
        const o = new Man({ kit: k, who }, ++this.made);
        o.group.position.copy(at);
        this.scene.add(o.group);
        this.idle.push(o);
      }
  }
  hush() {
    for (const o of this.idle) o.group.visible = false;
  }
  // list: the crew's own men; dim(m): how light it is where he is
  step(dt, list, eye, ahead, ground, dim) {
    if (dt) this.hush();
    if (!this.kits.size) return;
    const near = list
      .filter(m => m.on && this.kits.has(m.kit))
      .map(m => {
        const dx = m.e - eye.x,
          dz = -m.n - eye.z,
          d = hypot(dx, dz),
          seen = d < 1.5 || (dx * ahead.x + dz * ahead.z) / d > 0.2;
        return [d + (seen ? 0 : 5) - (m.live ? 0.8 : 0), m];
      })
      .filter(q => q[0] < NEAR)
      .sort((a, b) => a[0] - b[0])
      .slice(0, this.most)
      .map(q => q[1]);
    for (const o of [...this.men])
      if (!near.includes(o.m) || o.m.kit !== o.kit) {
        this.men.splice(this.men.indexOf(o), 1);
        o.drop();
        this.idle.push(o);
      }
    for (const m of near) {
      if (m.live) continue;
      const id = m.kit + FACE[m.kit][m.who ?? 0];
      let i = this.idle.findIndex(o => o.id === id);
      if (i < 0) {
        this.idle.push(new Man(m, ++this.made));
        i = this.idle.length - 1;
        this.scene.add(this.idle[i].group);
      }
      const o = this.idle.splice(i, 1)[0];
      o.take(m);
      this.men.push(o);
    }
    for (const o of this.men) o.step(dt, eye, ground, dim(o.m));
  }
  close() {
    for (const o of [...this.men, ...this.idle]) o.end();
    this.men = [];
    this.idle = [];
  }
}
