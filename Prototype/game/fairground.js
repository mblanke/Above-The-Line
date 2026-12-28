// What the challenges put in the sky: the gates down the Scarpe and the strings of toy balloons. The rules are in challenges.js.
// Everything is drawn from the moment of the flight, so watching it again shows the same thing.
import * as THREE from 'three';
import { GATE, where } from './challenges.js';

const COLOURS = { ahead: 0xfff1cf, next: 0xffc21a, done: 0x57b04a, missed: 0x6b2520 },
  TOYS = [0xd3261c, 0x1f62b5, 0xf2efe2, 0x2f8f45, 0xe2701a],
  GOLD = 0xffc21a;
const up = p => new THREE.Vector3(p[1], -p[2], -p[0]);

export class Fairground {
  constructor(scene, fx) {
    this.scene = scene;
    this.fx = fx;
    this.group = null;
  }
  clear() {
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    this.group = null;
  }
  begin(run) {
    this.clear();
    this.toys = run.def?.toys;
    if (!this.toys) return;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.shut = new THREE.Matrix4().makeScale(0, 0, 0);
    if (this.toys.gates.length) this.raise();
    if (run.arcade === 'gunnery' || this.toys.balls.length) this.inflate();
    this.update(run);
  }
  mesh(geometry, count, more = {}) {
    const m = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, ...more }),
      count,
    );
    m.frustumCulled = false;
    m.castShadow = true;
    this.group.add(m);
    return m;
  }
  // Two balloons on cables, and a line of flags from one to the other
  raise() {
    const n = this.toys.gates.length;
    this.stand = [];
    const bag = new THREE.SphereGeometry(1, 24, 16);
    bag.scale(4.6, 5.4, 4.6);
    this.bags = this.mesh(bag, n * 2);
    this.ropes = this.mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 6).translate(0, 0.5, 0), n * 2, { roughness: 1 });
    // a pennant hangs from its top edge
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute([-1.7, 0, 0, 1.7, 0, 0, 0, -5, 0], 3));
    flag.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    this.flags = this.mesh(flag, n * FLAGS, { emissive: 0xffffff, emissiveIntensity: 0.12 });
    this.shown = [];
  }
  inflate() {
    const ball = new THREE.SphereGeometry(1, 20, 14),
      p = ball.attributes.position;
    // drawn in below, like a real toy balloon
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        k = y < 0 ? 1 + y * 0.28 : 1;
      p.setXYZ(i, p.getX(i) * k, y * 1.18, p.getZ(i) * k);
    }
    ball.scale(2.4, 2.4, 2.4);
    ball.computeVertexNormals();
    this.balls = this.mesh(ball, 400, { roughness: 0.28 });
    this.strings = this.mesh(new THREE.CylinderGeometry(0.04, 0.04, 7, 4).translate(0, -6, 0), 400, { color: 0x3b362c });
    this.lit = new Set();
  }
  update(run) {
    if (!this.group) return;
    const t = run.b.t;
    if (this.bags) this.gates(t);
    if (this.balls) this.balloons(t);
  }
  gates(t) {
    const G = this.toys.gates,
      next = G.findIndex(g => g.passed === null || g.passed > t),
      c = new THREE.Color(),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      one = new THREE.Vector3(1, 1, 1),
      Y = new THREE.Vector3(0, 1, 0);
    G.forEach((g, i) => {
      const past = g.passed !== null && g.passed <= t,
        how = past ? (g.ok ? 'done' : 'missed') : i === next ? 'next' : 'ahead',
        is = how + Math.round((g.base || 0) * 2);
      if (this.shown[i] === is) return;
      this.shown[i] = is;
      const right = [-Math.sin(g.psi), Math.cos(g.psi)];
      q.setFromAxisAngle(Y, -g.psi);
      for (const [k, s] of [-1, 1].entries()) {
        const at = up([g.n + right[0] * s * GATE.half, g.e + right[1] * s * GATE.half, -(g.base || 0)]),
          j = i * 2 + k;
        this.ropes.setMatrixAt(j, m.compose(at, q, new THREE.Vector3(1, GATE.top + 3, 1)));
        this.ropes.setColorAt(j, c.set(0x4a4234));
        this.bags.setMatrixAt(j, m.compose(at.clone().setY(at.y + GATE.top + 6), q, one));
        this.bags.setColorAt(j, c.set(COLOURS[how]));
      }
      for (let k = 0; k < FLAGS; k++) {
        const s = ((k + 0.5) / FLAGS) * 2 - 1,
          sag = 3.2 * (1 - s * s),
          at = up([g.n + right[0] * s * GATE.half, g.e + right[1] * s * GATE.half, -((g.base || 0) + GATE.top + 3 - sag)]);
        this.flags.setMatrixAt(i * FLAGS + k, m.compose(at, q, one));
        this.flags.setColorAt(i * FLAGS + k, c.set(k % 2 ? COLOURS[how] : 0xb8261d));
      }
      this.touch(this.bags, this.ropes, this.flags);
    });
  }
  balloons(t) {
    const m = new THREE.Matrix4(),
      c = new THREE.Color(),
      B = this.toys.balls;
    for (let i = 0; i < this.balls.count; i++) {
      const q = B[i],
        on = q && q.from <= t && !(q.popped !== null && q.popped <= t) && !(q.gone !== null && q.gone + 25 <= t);
      if (!on) {
        if (this.lit.has(i) || this.lit.size === 0 || !this.begun) {
          this.balls.setMatrixAt(i, this.shut);
          this.strings.setMatrixAt(i, this.shut);
          this.lit.delete(i);
        }
        continue;
      }
      m.makeTranslation(up(where(q, t)));
      this.balls.setMatrixAt(i, m);
      this.strings.setMatrixAt(i, m);
      if (!this.lit.has(i)) this.balls.setColorAt(i, c.set(q.gold ? GOLD : TOYS[i % TOYS.length]));
      this.lit.add(i);
    }
    this.begun = true;
    this.touch(this.balls, this.strings);
  }
  touch(...l) {
    for (const m of l) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  // A burst: scraps of rubber and a wisp of powder
  event(e, hear) {
    if (e.kind === 'pop') {
      const p = up(e.at),
        c = e.gold ? GOLD : TOYS[Math.floor(Math.random() * TOYS.length)];
      for (let i = 0; i < 16; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 12);
        this.fx.add(p, i % 3 ? c : 0xfff6e0, {
          size: 0.5 + Math.random() * 0.5,
          grow: 0.7,
          life: 0.7 + Math.random() * 0.5,
          alpha: 0.95,
          vel: v.toArray(),
          drag: 2.4,
        });
      }
      this.fx.add(p, 0xfff6e0, { size: 1.6, grow: 4, life: 0.45, alpha: 0.6, vel: [0, 1, 0] });
      hear?.('pop', p);
    } else if (e.kind === 'gate' || e.kind === 'wide') hear?.(e.kind, up(e.at));
  }
}
const FLAGS = 15;
