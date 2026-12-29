// Watching a fight again: the cameras, the director who cuts between them, and the paths drawn in the air.
// Who to look at, and when, is worked out from the tape alone, so it costs nothing in flight and test/replay.test.mjs can check it without a picture.
import * as THREE from 'three';
import { F, HZ } from './recorder.js';

// The number is what game.js calls `view`. The first three are the ones you also have in flight; 9 is the director, who picks among the rest
export const CAMERAS = [
  { view: 9, name: 'Director', hint: 'Cuts between the cameras by itself, slowly where someone goes down' },
  { view: 0, name: 'Cockpit', hint: "The followed pilot's own eyes" },
  { view: 1, name: 'Chase', hint: 'Behind the followed aircraft' },
  { view: 4, name: 'Enemy', hint: 'Over the shoulder of whoever the followed pilot is fighting' },
  { view: 2, name: 'Fly-by', hint: 'From a point in the air as they go past' },
  { view: 3, name: 'Around', hint: 'Drag to walk round, wheel for distance' },
  { view: 5, name: 'Free', hint: 'W A S D to move, Q and E for down and up, drag to look, wheel for speed, Shift to hurry' },
];
export const RATES = [0.1, 0.25, 0.5, 1, 2, 4];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
  P3 = (p, v = new THREE.Vector3()) => v.set(p[1], -p[2], -p[0]);

// ---------- who is fighting whom ----------
// Every hit ties two aircraft together. Balloons and airships count from -1000 up, as on the tape
export class Bouts {
  constructor(tape) {
    this.of = new Map();
    for (const e of tape.events) {
      if (e.kind !== 'hit' && e.kind !== 'down' && e.kind !== 'balloon') continue;
      const a = e.kind === 'balloon' ? e.q : e.a;
      if (a == null || e.by == null || a === e.by || a === -1 || e.by === -1) continue;
      this.add(a, e.t, e.by);
      this.add(e.by, e.t, a);
    }
  }
  add(who, t, foe) {
    if (!this.of.has(who)) this.of.set(who, []);
    this.of.get(who).push({ t, foe });
  }
  // The opponent at this moment: the next one shots pass between if that is soon, otherwise the last one if that was recent
  at(who, t, soon = 9, lately = 5) {
    let best = null,
      cost = 1;
    for (const b of this.of.get(who) || []) {
      const c = b.t >= t ? (b.t - t) / soon : (t - b.t) / lately;
      if (c < cost) {
        cost = c;
        best = b.foe;
      }
      if (b.t > t + soon) break;
    }
    return best;
  }
}

// ---------- the director ----------
// A cut is { t, end, view, who, foe, slow: [from, to] }. `scenes` are the stretches where something happens
export function direct(tape) {
  const L = tape.length,
    me = tape.planes.indexOf(tape.me),
    cuts = [],
    free = (a, b) => !cuts.some(c => c.t < b - 0.01 && c.end > a + 0.01);
  const claim = (from, to, list) => {
    from = Math.max(0, from);
    to = Math.min(L, to);
    if (to - from < 2 || !free(from, to)) return false;
    // a sliver left over at either end goes to its neighbour, or the picture flickers
    list = list.filter(c => Math.min(to, c.end) - Math.max(from, c.t) > 0.5).map(c => ({ ...c, t: Math.max(from, c.t), end: Math.min(to, c.end) }));
    if (!list.length) return false;
    list[0].t = from;
    list.forEach((c, i) => (c.end = list[i + 1]?.t ?? to));
    cuts.push(...list);
    return true;
  };
  // 1. Everyone who went down, those that concern you first
  const falls = tape.moments.filter(m => m.a != null).sort((p, q) => rank(q) - rank(p) || p.t - q.t);
  for (const m of falls) {
    const by = m.by ?? null,
      t = m.t,
      bag = m.a < -1,
      slow = [t - 0.5, t + 1.1];
    if (bag)
      claim(t - 8, t + 9, [
        { t: t - 8, end: t - 3.5, view: by === me ? 0 : 1, who: by ?? me, foe: m.a },
        { t: t - 3.5, end: t + 1.5, view: 1, who: by ?? me, foe: m.a, slow },
        { t: t + 1.5, end: t + 9, view: 4, who: by ?? me, foe: m.a, wide: true },
      ]);
    else if (by == null || by === m.a)
      claim(t - 5, t + 8, [
        { t: t - 5, end: t - 1, view: 1, who: m.a },
        { t: t - 1, end: t + 8, view: 3, who: m.a, slow, r: 24 },
      ]);
    else {
      const whole = [
        { t: t - 9, end: t - 5.5, view: 1, who: by, foe: m.a },
        { t: t - 5.5, end: t - 2.2, view: by === me ? 0 : 3, who: by, foe: m.a, r: 13 },
        { t: t - 2.2, end: t + 1.3, view: 4, who: by, foe: m.a, slow },
        { t: t + 1.3, end: t + 8, view: 3, who: m.a, r: 24 },
      ];
      claim(t - 9, t + 8, whole) || claim(t - 2.2, t + 5, whole);
    }
    // and where they hit the ground, if it is not long after
    const hit = bag ? null : tape.events.find(e => e.kind === 'crash' && e.a === m.a && e.t > t + 3);
    if (hit && hit.t < t + 90) claim(Math.max(t + 8, hit.t - 5), hit.t + 5, [{ t: 0, end: L, view: 3, who: m.a, r: 46 }]);
  }
  // 2. Your own fighting, whether anyone fell or not
  const mine = tape.events.filter(e => e.kind === 'hit' && (e.a === me || e.by === me) && e.a !== e.by && e.a != null && e.by != null && e.by !== -1);
  for (let i = 0; i < mine.length; ) {
    let j = i;
    while (j + 1 < mine.length && mine[j + 1].t - mine[j].t < 5) j++;
    const from = mine[i].t - 3.5,
      to = mine[j].t + 2.5,
      foe = mine[i].by === me ? mine[i].a : mine[i].by,
      order = mine[i].by === me ? [0, 4, 1] : [4, 1, 3],
      list = [];
    for (let t = from, n = 0; t < to; t += 4.5, n++) list.push({ t, end: t + 4.5, view: order[n % 3], who: me, foe, r: 15 });
    if (!claim(from, to, list)) for (const c of list) claim(c.t, Math.min(c.end, to), [c]);
    i = j + 1;
  }
  cuts.sort((p, q) => p.t - q.t);
  const scenes = [];
  for (const c of cuts) {
    const s = scenes.at(-1);
    if (s && c.t - s.end < 6) s.end = c.end;
    else scenes.push({ t: c.t, end: c.end });
  }
  // 3. The quiet in between: long, slow pictures of you
  const quiet = [2, 3, 1, 2, 0],
    out = [];
  let n = 0;
  const fill = (from, to) => {
    if (to - from < 2.5 && out.length) return void (out.at(-1).end = to);
    const k = Math.max(1, Math.round((to - from) / 9)),
      d = (to - from) / k;
    for (let i = 0; i < k; i++) out.push({ t: from + i * d, end: from + (i + 1) * d, view: quiet[n++ % quiet.length], who: me, r: 19 });
  };
  let at = 0;
  for (const c of cuts) {
    if (c.t > at + 0.01) fill(at, c.t);
    c.t = out.length ? out.at(-1).end : 0;
    out.push(c);
    at = c.end;
  }
  if (at < L) fill(at, L);
  return { cuts: out, scenes };
}
const rank = m => (m.me ? 3 : 0) + (m.mine ? 2 : 0);
export const cutAt = (cuts, t) => {
  let lo = 0,
    hi = cuts.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    cuts[m].t <= t ? (lo = m) : (hi = m - 1);
  }
  return cuts[lo] || null;
};
// How fast time runs in this cut: down to a third around the moment itself, eased in and out
export function pace(cut, t) {
  if (!cut?.slow) return 1;
  const [a, b] = cut.slow,
    k = clamp(Math.min(t - (a - 0.35), b + 0.5 - t) / 0.35, 0, 1);
  return 1 - 0.68 * k * k * (3 - 2 * k);
}

// ---------- the two cameras that flying does not have ----------
export class Rig {
  constructor(ground) {
    this.ground = ground;
    this.pos = new THREE.Vector3();
    this.yaw = this.pitch = 0;
    this.speed = 40;
    this.line = null; // from the followed aircraft to its enemy, smoothed so that a close pass does not throw the camera about
    this.foe = null;
    this.keys = {};
  }
  cut() {
    this.line = null;
  }
  // Takes over from wherever the picture is now
  take(cam) {
    this.pos.copy(cam.position);
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    this.yaw = e.y;
    this.pitch = clamp(e.x, -1.5, 1.5);
    this.speed = 40;
  }
  turn(dx, dy) {
    this.yaw += dx * 0.0032;
    this.pitch = clamp(this.pitch + dy * 0.0032, -1.5, 1.5);
  }
  above(v, h) {
    v.y = Math.max(v.y, this.ground(-v.z, v.x) + h);
  }
  free(cam, dt, near) {
    const k = this.keys,
      q = cam.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')),
      go = new THREE.Vector3((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), 0, (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0)).applyQuaternion(q);
    go.y += (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
    if (go.lengthSq()) this.pos.addScaledVector(go.normalize(), dt * this.speed * (k.ShiftLeft || k.ShiftRight ? 5 : 1));
    this.above(this.pos, 1.5);
    const off = this.pos.clone().sub(near);
    if (off.length() > 6000) this.pos.copy(near).add(off.setLength(6000)); // no further from the fight than there is ground to see
    cam.position.copy(this.pos);
    return 55;
  }
  // Over the shoulder of the enemy, with the one they are fighting beyond
  enemy(cam, dt, me, foe, wide) {
    const a = P3(me.pos),
      b = P3(foe.pos),
      size = foe.L ? foe.L * 0.8 : foe.balloon ? 34 : 0,
      want = b.clone().sub(a);
    if (want.lengthSq() < 1) want.set(0, 0, 1);
    want.normalize();
    if (this.foe !== foe || !this.line) this.line = want.clone();
    else if (this.line.lerp(want, 1 - Math.exp(-dt * 5)).lengthSq() > 1e-4) this.line.normalize();
    else this.line.copy(want);
    this.foe = foe;
    const back = (size || 13) * (wide ? 1.5 : 1),
      side = new THREE.Vector3(-this.line.z, 0, this.line.x);
    if (side.lengthSq() < 1e-3) side.set(1, 0, 0);
    side.normalize();
    cam.position.copy(b).addScaledVector(this.line, back).addScaledVector(side, back * 0.4);
    cam.position.y += back * 0.36;
    this.above(cam.position, 2);
    cam.up.set(0, 1, 0);
    // between the two of them, nearer the far one, so that both stay in the picture
    const u = a.sub(cam.position).normalize(),
      v = b.sub(cam.position).normalize();
    cam.lookAt(u.multiplyScalar(0.55).addScaledVector(v, 0.45).add(cam.position));
    return 50;
  }
}

// ---------- the paths ----------
// A ribbon behind each aircraft, as wide as a man is tall and lying in the plane of its wings, so that it shows how they rolled as well as where they went
const SECS = 14,
  STEPS = 84,
  MOST = 24;
export class Paths {
  constructor(scene) {
    const n = MOST * (STEPS + 1) * 2,
      idx = [];
    this.at = new Float32Array(n * 3);
    this.tint = new Float32Array(n * 4);
    for (let j = 0; j < MOST; j++)
      for (let i = 0; i < STEPS; i++) {
        const o = (j * (STEPS + 1) + i) * 2;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.tint, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.scene = scene;
  }
  hide() {
    this.mesh.visible = false;
  }
  draw(run, me) {
    if (!this.mesh.parent) this.scene.add(this.mesh);
    this.mesh.visible = true;
    const T = run.tape.frames,
      now = run.b.t,
      list = run.b.planes.filter(a => !a.crashed).slice(0, MOST),
      per = SECS / STEPS;
    // whole steps of time, so that the ribbon stays where it was laid instead of crawling along with the aircraft
    const base = Math.floor(now / per);
    let o = 0;
    const put = (x, y, z, rx, ry, rz, c, alpha) => {
      const A = this.at,
        C = this.tint,
        w = 0.9;
      for (const s of [-w, w]) {
        A[o * 3] = y + ry * s;
        A[o * 3 + 1] = -(z + rz * s);
        A[o * 3 + 2] = -(x + rx * s);
        C.set(c, o * 4);
        C[o * 4 + 3] = alpha;
        o++;
      }
    };
    for (const a of list) {
      const j = run.all.indexOf(a),
        c = a === me ? GOLD : a.side === 'C' ? RED : BLUE;
      let last = null;
      for (let i = 0; i <= STEPS; i++) {
        const t = i ? (base - i + 1) * per : now,
          f = T[Math.min(T.length - 1, Math.round(t * HZ))];
        if (t >= 0 && f && j < f.n) {
          const d = f.d,
            q = j * F,
            p = i ? [d[q], d[q + 1], d[q + 2]] : a.pos,
            [w, x, y, z] = i ? [d[q + 3], d[q + 4], d[q + 5], d[q + 6]] : a.q;
          if (!last || gap(p, last.p) < 60) last = { p, r: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)] };
        }
        const s = last || { p: a.pos, r: [0, 0, 0] };
        put(...s.p, ...s.r, c, last ? 0.62 * (1 - i / STEPS) ** 1.3 : 0);
      }
    }
    this.mesh.geometry.setDrawRange(0, list.length * STEPS * 6);
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
const GOLD = [1, 0.78, 0.3],
  RED = [0.9, 0.16, 0.1],
  BLUE = [0.3, 0.6, 1];
