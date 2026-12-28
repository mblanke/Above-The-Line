// Parachutes as you see them, and what the screen does while you hang under one: the key that is held, the cameras, the readouts, the way on to the landing.
// How a man falls and what becomes of him is in jump.js. A canopy is worked out anew for every picture: it is only a few hundred corners.
import * as THREE from 'three';
import { FAILED, HOLD, able, bail, choice, doomed, settled, since } from './jump.js';
import { strike } from './crew.js';
import { Figure, cloth, frozen, load } from './people.js';
import { ground } from './country.js';

const V = (...q) => new THREE.Vector3(...q),
  GORES = 20,
  ROUND = GORES * 4, // corners round the hem
  RINGS = 14,
  WIDE = 2.12, // metres from the middle to the hem of the open canopy
  TALL = 1.7,
  FLAT = 3.2, // from the vent to the hem along the cloth
  LINES = 5.4, // the shroud lines. EST
  HEM = 0.82, // the officer's legs are taken from here down; the coat reaches to .66
  HARNESS = 1.44, // where the lines meet, behind his shoulders
  smooth = (x, a, b) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  },
  up = V(0, 1, 0);

// Silk: seams, a doubled hem, a little dirt
function silk() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#e3dcc9';
  x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${i % 2 ? '120,104,74' : '255,252,240'},${0.012 + Math.random() * 0.03})`;
    x.beginPath();
    x.ellipse(Math.random() * 1024, Math.random() * 256, 4 + Math.random() * 40, 8 + Math.random() * 50, 0, 0, 7);
    x.fill();
  }
  for (let g = 0; g <= GORES; g++) {
    const at = (g / GORES) * 1024;
    x.fillStyle = 'rgba(96,82,58,.5)';
    x.fillRect(at - 2.2, 0, 1, 256);
    x.fillRect(at + 1.2, 0, 1, 256);
    x.fillStyle = 'rgba(150,134,102,.35)';
    x.fillRect(at - 2, 0, 4, 256);
    for (const k of [0.36, 0.68]) {
      x.fillStyle = 'rgba(110,96,70,.38)';
      x.fillRect(at, k * 256 + (g % 2) * 6, 1024 / GORES, 1.5);
    }
  }
  x.fillStyle = 'rgba(140,122,90,.55)';
  x.fillRect(0, 0, 1024, 7);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

class Chute {
  constructor(stuff) {
    this.stuff = stuff;
    const n = (ROUND + 1) * (RINGS + 1),
      uv = new Float32Array(n * 2),
      idx = [];
    for (let j = 0, o = 0; j <= RINGS; j++)
      for (let i = 0; i <= ROUND; i++, o++) {
        uv[o * 2] = i / ROUND;
        uv[o * 2 + 1] = 1 - j / RINGS;
        if (j < RINGS && i < ROUND) idx.push(o, o + ROUND + 1, o + 1, o + 1, o + ROUND + 1, o + ROUND + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.cloth = new THREE.Mesh(g, stuff.silk);
    // each line is a thin strip of three sides, in two pieces so that it can hang slack
    const L = new THREE.BufferGeometry(),
      li = [];
    for (let k = 0; k < GORES; k++)
      for (let s = 0; s < 2; s++)
        for (let e = 0; e < 3; e++) {
          const a = k * 9 + s * 3 + e,
            b = k * 9 + s * 3 + ((e + 1) % 3);
          li.push(a, b, a + 3, b, b + 3, a + 3);
        }
    L.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GORES * 27), 3).setUsage(THREE.DynamicDrawUsage));
    L.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(GORES * 27), 3).setUsage(THREE.DynamicDrawUsage));
    L.setIndex(li);
    this.lines = new THREE.Mesh(L, stuff.cord);
    this.group = new THREE.Group();
    this.group.add(this.cloth, this.lines);
    for (const m of [this.cloth, this.lines]) {
      m.castShadow = true;
      m.receiveShadow = m === this.cloth;
      m.frustumCulled = false;
    }
    this.men = [];
  }
  // The man in his poses, one shown at a time
  man(theirs) {
    if (this.theirs === theirs && this.men.length) return;
    for (const m of this.men) this.group.remove(m);
    this.theirs = theirs;
    this.men = this.stuff.man(theirs).map(g => {
      const m = new THREE.Mesh(g, cloth());
      m.castShadow = m.receiveShadow = true;
      this.group.add(m);
      return m;
    });
  }
  hide() {
    this.group.visible = false;
  }
  // s: from Jump.when(). key: a number of its own for each man, so that two never swing in step. near: metres from the eye. wind: [north, east]
  draw(s, jump, key, near, wind, tilt) {
    const G = this.group,
      down = s.since,
      p = V(s.pos[1], -s.pos[2], -s.pos[0]),
      floor = ground(s.pos[0], s.pos[1]);
    p.y = Math.max(p.y, floor);
    G.visible = !(down > 0 && jump.sink > 19);
    G.position.copy(p);
    if (!G.visible) return;
    // which way the lines run: along the wind in the first second, then straight up, swinging less and less
    const swing = (0.2 + 0.32 * Math.exp(-Math.max(0, s.t - 2.5) / 14)) * smooth(s.open, 0.3, 1) * (s.down ? 0 : 1),
      a = this.axis || (this.axis = V()),
      drift = V(-s.v[1], s.v[2], s.v[0]).normalize();
    a.copy(drift)
      .lerp(up, smooth(s.open, 0.5, 1))
      .normalize();
    a.x += swing * Math.sin(s.t * 1.12 + key) * 0.7;
    a.z += swing * Math.cos(s.t * 0.97 + key * 2) * 0.6;
    a.normalize();
    // on the grass the canopy blows over downwind and loses its air
    const fall = s.down ? smooth(down, 0.3, 3.2) : 0,
      gone = s.down ? smooth(down, 0.8, 5) : 0,
      W = V(wind[1], 0, -wind[0]);
    if (W.lengthSq() < 0.5) W.set(0.7, 0, 0.7);
    W.normalize();
    if (fall) a.lerp(W, fall).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, a),
      out = s.out,
      k = s.open * (1 - 0.72 * gone),
      base = HARNESS + LINES * out * (1 - 0.12 * gone),
      P = this.cloth.geometry.attributes.position.array,
      v = V(),
      hem = [],
      t = s.t,
      low = floor - p.y + 0.04;
    const man = tilt ? 1 : 0;
    this.cloth.visible = this.lines.visible = out > 0.04;
    if (this.cloth.visible) {
      for (let j = 0, o = 0; j <= RINGS; j++) {
        const u = 0.035 + (0.965 * j) / RINGS,
          phi = u * 1.74,
          R = WIDE * Math.sin(phi),
          Y = TALL * Math.cos(phi);
        for (let i = 0; i <= ROUND; i++, o += 3) {
          const th = ((i % ROUND) / ROUND) * Math.PI * 2,
            gore = Math.abs(Math.sin(th * GORES * 0.5)), // 0 on a seam, 1 between two
            breathe = 1 + 0.018 * Math.sin(t * 2.7 + key) + 0.012 * Math.sin(t * 6.1 + th * 3);
          // open: a dome that bulges between its seams. Shut: a long rope of cloth
          const flap = Math.sin(th * 3 + t * 17 - u * 9) * 0.5 + Math.sin(th * 5 - t * 23 + u * 14) * 0.5,
            r1 = R * breathe * (1 + 0.055 * gore * u) - (1 - gore) * 0.03 * u,
            y1 = Y + 0.13 * gore * u ** 5,
            r0 = (0.1 + 0.15 * u) * (1 + 0.35 * flap) * out,
            y0 = FLAT * (1 - u) * out,
            flutter = (1 - k) * k * 1.1 * flap * u;
          let r = r0 + (r1 - r0) * k + flutter * 0.45,
            y = y0 + (y1 - y0) * smooth(k, 0, 0.85) + flutter * 0.3;
          if (gone) r *= 1 + 0.25 * gone * Math.sin(th * 4 + key) + 0.1 * gone * flap * (1 - smooth(down, 4, 9));
          v.set(Math.cos(th) * r, y, Math.sin(th) * r).applyQuaternion(q);
          v.addScaledVector(a, base);
          if (fall) {
            v.y -= fall * (HARNESS - 0.45) * man;
            v.y *= 1 - 0.8 * gone;
            const h = low + 0.05 * (1 + Math.sin(th * 7 + u * 9 + key)) + 0.12 * (1 - u);
            if (v.y < h) v.y = h;
          }
          P[o] = v.x;
          P[o + 1] = v.y;
          P[o + 2] = v.z;
          if (j === RINGS && i < ROUND && i % 4 === 0) hem.push(v.clone());
        }
      }
      const c = this.cloth.geometry;
      c.attributes.position.needsUpdate = true;
      c.computeVertexNormals();
      // the first and last corner of each ring are one place
      const N = c.attributes.normal.array;
      for (let j = 0; j <= RINGS; j++) {
        const m = j * (ROUND + 1) * 3,
          e = m + ROUND * 3;
        v.set(N[m] + N[e], N[m + 1] + N[e + 1], N[m + 2] + N[e + 2]).normalize();
        for (const w of [m, e]) {
          N[w] = v.x;
          N[w + 1] = v.y;
          N[w + 2] = v.z;
        }
      }
      this.cords(
        hem,
        a,
        Math.max(0.0035, near * 0.00028),
        fall,
        W.clone()
          .multiplyScalar(0.16)
          .setY(low + 0.62),
      );
    }
    // the man: tumbling, hanging, then sitting in the grass
    const pose = s.down ? 2 : s.open > 0.45 ? 1 : 0,
      face = pose === 2 ? Math.atan2(-W.x, -W.z) : key * 1.7 + (pose ? 0.35 * Math.sin(s.t * 0.21 + key) : s.t * 0.8);
    this.men.forEach((m, i) => (m.visible = i === pose && !this.blind));
    const m = this.men[pose];
    if (!m) return;
    const lean = pose === 1 ? q.clone() : new THREE.Quaternion();
    if (pose === 0)
      lean.setFromAxisAngle(
        V(1, 0, 0.3).normalize(),
        -0.4 - s.t * 1.1 * (1 - smooth(s.t, 1, 2.4)) - 1.2 * smooth(s.t, 0, 2.4) * (1 - s.open),
      );
    m.quaternion.copy(lean).multiply(new THREE.Quaternion().setFromAxisAngle(up, face));
    // he turns about the place where the lines hold him
    const hold = V(0, HARNESS, -0.13);
    m.position.copy(a).multiplyScalar(HARNESS);
    if (pose === 2) m.position.set(0, low - 0.02, 0);
    else m.position.sub(hold.applyQuaternion(m.quaternion));
  }
  cords(hem, a, w, fall, back) {
    const L = this.lines.geometry.attributes.position.array,
      N = this.lines.geometry.attributes.normal.array,
      from = a.clone().multiplyScalar(HARNESS + (this.blind ? 0.45 : 0.02)),
      x = V(),
      y = V(),
      mid = V(),
      d = V();
    if (fall) from.lerp(back, fall);
    hem.forEach((h, k) => {
      d.copy(h).sub(from).normalize();
      x.set(d.y, -d.x, 0.01).cross(d).normalize();
      y.crossVectors(d, x);
      mid.copy(from).lerp(h, 0.5);
      if (fall) mid.y = Math.max(back.y - 0.6, mid.y - 0.5 * fall);
      [from, mid, h].forEach((c, s) => {
        for (let e = 0; e < 3; e++) {
          const n = (k * 9 + s * 3 + e) * 3,
            p = (e / 3) * Math.PI * 2,
            cx = Math.cos(p),
            sy = Math.sin(p);
          for (const [i, q] of ['x', 'y', 'z'].entries()) {
            N[n + i] = x[q] * cx + y[q] * sy;
            L[n + i] = c[q] + N[n + i] * w;
          }
        }
      });
    });
    this.lines.geometry.attributes.position.needsUpdate = this.lines.geometry.attributes.normal.needsUpdate = true;
  }
}

const both = (x, y, z, pole, o = {}) => [
  [-x, y, z, ...pole, o],
  [x, y, z, -pole[0], pole[1], pole[2], o],
];
const POSES = [
  {
    arms: [
      [-0.62, 1.5, 0.2, -0.3, -1, 0, { grip: 'flat' }],
      [0.55, 1.72, 0.12, 0.3, -1, 0, { grip: 'flat' }],
    ],
    hip: [0.75, 0.2],
    knee: [1.1, 0.75],
    lean: 0.12,
    nod: -12,
  },
  { arms: both(0.17, 1.86, 0.02, [-1, -0.35, 0.35], { grip: 'hold' }), hip: [0.22, 0.06], knee: [0.42, 0.22], lean: 0.02, nod: -16 },
  { arms: both(0.17, 1.13, 0.4, [-1, -0.5, -0.2]), hip: [2.05, 1.85], knee: [1.25, 0.75], lean: 0.24, nod: -4, look: 14 },
];

// Does this corner belong to an arm, the neck or the head?
function limbs(f) {
  const I = f.coat.geometry.attributes.skinIndex.array,
    W = f.coat.geometry.attributes.skinWeight.array,
    is = f.bones.map(q => /arm|wrist|finger|meta|hand|neck|head/.test(q.name));
  return i => {
    let k = i * 4;
    for (let j = 1; j < 4; j++) if (W[i * 4 + j] > W[k]) k = i * 4 + j;
    return is[I[k]];
  };
}
// A canvas strap laid on the coat: for each step along it, the corner of the coat that stands out furthest that way, taken as the man is posed.
// The cut of the harness is a guess: a belt and a strap over each shoulder
function webbing(f, posed) {
  const g = f.coat.geometry,
    R = g.attributes.position.array,
    P = posed.attributes.position.array,
    N = posed.attributes.normal.array,
    arm = limbs(f),
    body = [];
  for (let i = 0; i < R.length / 3; i++) {
    if (!arm(i) && R[i * 3 + 1] > 0.9 && R[i * 3 + 1] < 1.5) body.push(i);
  }
  const furthest = (near, dir) => {
      let best = -1,
        far = -9;
      for (const i of body) {
        const q = R.subarray(i * 3, i * 3 + 3),
          d = near(q) ? dir(q) : -9;
        if (d > far) {
          far = d;
          best = i;
        }
      }
      return best;
    },
    out = { position: [], normal: [], index: [] };
  const lay = (steps, round, corner) => {
    const rows = [-1, 1].map(e => {
      let line = Array.from({ length: steps + 1 }, (_, i) => corner(i / steps, e))
        .filter(i => i >= 0)
        .map(i => [...P.subarray(i * 3, i * 3 + 3), ...N.subarray(i * 3, i * 3 + 3)]);
      const n = line.length;
      for (let pass = 0; pass < 4; pass++)
        line = line.map((q, i) => {
          const [a, b] = round ? [line[(i + n - 1) % n], line[(i + 1) % n]] : [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]];
          return q.map((k, c) => (a[c] + 2 * k + b[c]) / 4);
        });
      if (round) line.push(line[0]);
      return line;
    });
    const n = Math.min(rows[0].length, rows[1].length);
    for (let i = 0; i < n; i++)
      for (const row of rows) {
        const [x, y, z, a, b, c] = row[i],
          l = Math.hypot(a, b, c) || 1;
        out.position.push(x + (a / l) * 0.013, y + (b / l) * 0.013, z + (c / l) * 0.013);
        out.normal.push(a / l, b / l, c / l);
      }
    const o = out.position.length / 3 - n * 2;
    for (let i = 0; i < n - 1; i++) {
      const k = o + i * 2;
      out.index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  };
  lay(40, true, (u, e) => {
    const x = Math.sin(u * 2 * Math.PI),
      z = Math.cos(u * 2 * Math.PI);
    return u === 1
      ? -1
      : furthest(
          q => Math.abs(q[1] - 1.03 - e * 0.022) < 0.014,
          q => q[0] * x + (q[2] - 0.02) * z - 0.8 * Math.abs(q[0] * z - (q[2] - 0.02) * x),
        );
  });
  for (const s of [-1, 1])
    lay(36, false, (u, e) => {
      const h = (-0.27 + 1.54 * u) * Math.PI, // up the chest, over the shoulder, down the back
        y = Math.sin(h),
        z = Math.cos(h);
      return furthest(
        q => q[1] > 1.035 && Math.abs(q[0] - s * 0.105 - e * s * 0.019) < 0.012,
        q => (q[1] - 1.25) * y + (q[2] - 0.02) * z - 0.8 * Math.abs((q[1] - 1.25) * z - (q[2] - 0.02) * y),
      );
    });
  return out;
}
// The airmen of the cockpits end at the skirt of the coat. An officer in the same pose lends them breeches and boots
function airman(theirs, pose, sits) {
  const kit = theirs ? 'german' : 'british',
    top = new Figure(`${kit}_flyer`, { lod: 1 }),
    low = new Figure(`${kit}_officer`, { lod: 1 });
  strike(top, pose);
  strike(low, pose);
  const parts = [frozen(top), frozen(low)],
    rest = [top, low].map(f => f.coat.geometry.attributes.position.array),
    keys = ['position', 'normal', 'color', 'look'],
    index = [[...parts[0].index.array], []],
    count = parts[0].attributes.position.count,
    web = webbing(top, parts[0]),
    straps = web.position.length / 3;
  // of the officer only what is below the coat
  const I = parts[1].index.array,
    arm = limbs(low),
    under = i => rest[1][i * 3 + 1] < HEM && !arm(i);
  for (let t = 0; t < I.length; t += 3)
    if (under(I[t]) && under(I[t + 1]) && under(I[t + 2])) index[1].push(I[t] + count, I[t + 1] + count, I[t + 2] + count);
  // and drawn in a little where the skirt hangs over it
  const leg = parts[1].attributes;
  for (let i = 0; i < leg.position.count; i++) {
    const k = 0.03 * smooth(rest[1][i * 3 + 1], 0.64, 0.7);
    for (let c = 0; c < 3; c++) leg.position.array[i * 3 + c] -= leg.normal.array[i * 3 + c] * k;
  }
  const g = new THREE.BufferGeometry();
  for (const k of keys) {
    const [a, b] = parts.map(p => p.attributes[k]),
      n = a.array.length + b.array.length,
      all = new a.array.constructor(n + straps * a.itemSize);
    all.set(a.array);
    all.set(b.array, a.array.length);
    if (k === 'color') {
      for (let i = a.array.length; i < n; i++) all[i] *= 0.6; // worn, and in the shadow of the coat
      const full = a.normalized ? (all instanceof Uint8Array ? 255 : 65535) : 1;
      for (let i = n; i < all.length; i++) all[i] = [0.15, 0.115, 0.066][i % 3] * full;
    } else if (k === 'look') for (let i = n; i < all.length; i++) all[i] = b.array[i % 4];
    else all.set(web[k], n);
    g.setAttribute(k, new THREE.BufferAttribute(all, a.itemSize, a.normalized));
  }
  const from = count + parts[1].attributes.position.count;
  index.push(web.index.map(i => i + from));
  g.setIndex(index.flat());
  if (sits) {
    const a = g.attributes.position.array;
    let lowest = 9;
    for (const i of index.flat()) lowest = Math.min(lowest, a[i * 3 + 1]);
    g.translate(0, -lowest, 0);
  }
  top.skeleton.dispose();
  low.skeleton.dispose();
  return g;
}

export class Canopies {
  // say, sound: what the game uses; prompt: the box at the foot of the screen
  constructor({ scene, cam, say, sound, box }) {
    Object.assign(this, { scene, cam, say, sound, box });
    this.men = {};
    this.pool = [];
    this.live = [];
    this.held = 0;
    this.eyes = false;
    this.turn = [0, 0];
    this.mends = () => false; // can this fire still be put out? For the game to say
    const mat = new THREE.MeshStandardMaterial({ map: silk(), roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
    // thin cloth: the side in shadow glows with the sun behind it
    mat.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        #if NUM_DIR_LIGHTS > 0
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .93, .8) * directionalLights[0].color * saturate(dot(-normal, directionalLights[0].direction)) * .14;
        #endif`,
      );
    };
    mat.customProgramCacheKey = () => 'silk';
    this.stuff = {
      silk: mat,
      cord: new THREE.MeshStandardMaterial({ color: 0xb9ae94, roughness: 0.9 }),
      man: theirs => (this.men[theirs] ||= POSES.map((o, i) => airman(theirs, o, i === 2))),
    };
    // one stands ready with nothing to show, so that the graphics card has its programs before anyone jumps
    const first = this.take(0);
    first.cloth.geometry.setDrawRange(0, 0);
    first.lines.geometry.setDrawRange(0, 0);
  }
  take(i) {
    if (!this.pool[i]) {
      this.pool[i] = new Chute(this.stuff);
      this.scene.add(this.pool[i].group);
    }
    return this.pool[i];
  }
  begin() {
    this.live = [];
    this.mine = this.own = null;
    this.tape = this.taped = null;
    this.held = 0;
    this.eyes = this.told = this.dark = false;
    this.turn = [0, 0];
    this.at = null;
    this.box.hidden = true;
    document.body.classList.remove('jumped');
    this.pool.forEach(c => c.hide());
    this.pool[0].cloth.geometry.setDrawRange(0, Infinity);
    this.pool[0].lines.geometry.setDrawRange(0, Infinity);
  }
  // Works out the shapes of the men while the page still covers the picture
  ready() {
    return load(['british_flyer', 'german_flyer', 'british_officer', 'german_officer'], ['aldous'], [1]).then(() =>
      [true, false].map(this.stuff.man),
    );
  }
  // What just happened in the fight
  event(e, me, quiet) {
    if (e.kind !== 'jump') return;
    this.live.push(e);
    if (e.a === me) this.mine = me;
    if (quiet || e.a === me) return;
    const near = this.cam.position.distanceTo(V(e.a.pos[1], -e.a.pos[2], -e.a.pos[0])) < 1500;
    if (near) this.say(e.jumps[0].works ? 'He has jumped! There, a parachute.' : 'He has jumped. It is not opening.', 4);
  }
  // Every frame while you fly. down: the key is held now
  hold(dt, down, b, me, touch) {
    if (me.man) return;
    const may = able(me),
      mend = this.mends(me),
      lost = doomed(me) && !mend,
      either = mend || choice(me),
      has = me.chute?.on;
    this.held = down && may ? this.held + dt : 0;
    if (this.held && !has && !this.told) {
      this.told = true;
      this.say('You have no parachute. Nobody has given you one.', 4);
    }
    const need = lost ? HOLD.doomed : HOLD.sound,
      show = has && may && (lost || either || this.held > 0.15),
      key = touch ? 'hold here' : 'hold Backspace';
    this.box.hidden = !show;
    if (show) {
      const [word, bar] = this.box.children,
        t = this.held
          ? 'Keep holding to jump'
          : lost
            ? `${key[0].toUpperCase()}${key.slice(1)} to jump!`
            : `${mend ? 'Put the fire out' : 'Fly her down'}, or ${key} to jump`;
      if (word.textContent !== t) word.textContent = t;
      bar.firstElementChild.style.width = `${Math.min(1, this.held / need) * 100}%`;
      this.box.classList.toggle('lost', lost);
    }
    if (has && this.held >= need) this.go(b, me);
  }
  go(b, me) {
    const real = !!me.chute?.real;
    bail(b, me, { real, works: !real || Math.random() >= FAILED, luck: Math.random() });
    this.held = 0;
    this.box.hidden = true;
    document.body.classList.add('jumped');
    this.sound.play('creak', 0.5, { rate: 1.4 });
  }
  // One step of the clock for you under the canopy. Returns true while your part goes on
  step(b, me) {
    const man = me.man;
    if (!man) return false;
    const t = since(b, man),
      j = man.jump;
    if (!man.heard && t > 1.3 && j.works) {
      man.heard = true;
      this.sound.play('strike', 0.9, { rate: 0.32 });
      if (j.land > 5) this.say('It is open.', 2.5);
    }
    if (!man.met && t >= j.land) {
      man.met = true;
      this.sound.bump();
      this.say(
        !man.alive
          ? ''
          : { landed: 'Down, and in one piece.', prisoner: 'Down. Men with rifles are coming.', wounded: 'Down, hard. You cannot stand.' }[
              man.fate
            ] || '',
        4,
      );
    }
    return !settled(b, man);
  }
  // Straight on to the last moments, behind a dark picture
  skip(b, me) {
    const man = me.man;
    if (!man || this.dark || since(b, man) < 3 || since(b, man) > man.jump.land - 9) return;
    this.dark = true;
    const c = document.getElementById('curtain');
    c.firstElementChild.textContent = '';
    c.classList.add('on');
    setTimeout(() => {
      if (me.man === man) man.ahead += Math.max(0, man.jump.land - 7 - since(b, man));
      this.at = null;
      setTimeout(() => {
        c.classList.remove('on');
        this.dark = false;
      }, 250);
    }, 450);
  }
  // tape: in a replay, what was kept of the fight
  update(b, tape, wind) {
    let list = this.live;
    if (tape) {
      if (this.tape !== tape) {
        this.tape = tape;
        this.taped = tape.events.filter(e => e.kind === 'jump').map(e => ({ ...e, at: e.t, number: e.a }));
      }
      list = this.taped;
    }
    let n = 0;
    for (const e of list) {
      const man = !tape && e.a.man,
        t = tape ? b.t - e.at : man ? since(b, man) : 0;
      if (t < 0) continue;
      e.jumps.forEach((j, i) => {
        if (i && t < j.wait) return;
        const s = j.when(t);
        if (s.since > 240 || n > 11) return;
        const c = this.take(n++),
          theirs = tape ? tape.planes[e.number].side === 'C' : e.a.side === 'C',
          near = this.cam.position.distanceTo(V(s.pos[1], -s.pos[2], -s.pos[0]));
        if (near > 4000) return c.hide();
        try {
          c.man(theirs);
        } catch {} // the airmen have not come yet: a canopy alone
        if (!tape && e.a === this.mine && !i) this.own = c;
        c.blind = !tape && this.eyes && this.own === c && !s.down;
        c.draw(s, j, i * 2.4 + 1.3 + (j.at[0] % 6), near, wind, true);
      });
    }
    for (; n < this.pool.length; n++) this.pool[n].hide();
  }
  look() {
    this.eyes = !this.eyes;
    this.turn = [0, 0];
    this.at = null;
    this.say(this.eyes ? 'Your own eyes' : 'From outside', 1.2);
  }
  // The picture while you hang there. plane: your aircraft; keys: [right, up] held now; glance: the look keys. Returns the angle of view
  camera(dt, b, me, keys, glance) {
    const man = me.man,
      t = since(b, man),
      s = man.jump.when(t),
      p = V(s.pos[1], -s.pos[2], -s.pos[0]),
      plane = V(me.pos[1], -me.pos[2], -me.pos[0]),
      cam = this.cam;
    p.y = Math.max(p.y, ground(s.pos[0], s.pos[1]));
    this.turn[0] += keys[0] * dt * 1.3;
    this.turn[1] = Math.max(-1.2, Math.min(1.2, this.turn[1] + keys[1] * dt * 1.1));
    if (me.crashed) this.after = (this.after ?? 0) + dt;
    else this.after = 0;
    const last = s.down || man.jump.land - t < 9,
      watch = this.after < 5 && !last && plane.distanceTo(p) < 2500,
      way = plane.clone().sub(p),
      flat = Math.hypot(way.x, way.z);
    // where he looks: at his aircraft until it is over, then out over the land, down at the end
    const az = watch && flat > 2 ? Math.atan2(way.x, way.z) : (this.az ?? 0) + (watch ? 0 : dt * 0.05),
      el = watch ? Math.max(-0.95, Math.min(0.5, Math.atan2(way.y, Math.max(flat, 4)))) : last ? -0.12 : -0.22;
    this.az ??= az;
    this.el ??= el;
    const ease = 1 - Math.exp(-dt * (watch ? 2.2 : 1));
    this.az += Math.atan2(Math.sin(az - this.az), Math.cos(az - this.az)) * ease;
    this.el += (el - this.el) * ease;
    cam.up.set(0, 1, 0);
    if (this.eyes && !s.down) {
      const a = this.az - this.turn[0] + glance,
        e = Math.max(-1.45, Math.min(1.45, this.el + this.turn[1])),
        sway = 0.05 * smooth(s.open, 0.3, 1);
      cam.position
        .copy(this.own?.axis || up)
        .multiplyScalar(HARNESS + 0.24)
        .add(p); // his own figure is not drawn: see update()
      cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(e), cam.position.y + Math.sin(e), cam.position.z + Math.cos(a) * Math.cos(e));
      cam.rotateZ(Math.sin(t * 1.12) * sway);
      return 68;
    }
    const a = this.az - this.turn[0] + 0.32 + glance,
      e = Math.max(-0.5, Math.min(1.1, -this.el * 0.62 + 0.04 - this.turn[1])),
      far = 9.5 + 6.5 * smooth(t, 0.6, 3) - (last ? 2 * smooth(t, man.jump.land - 6, man.jump.land + 2) : 0),
      aim = p.clone().add(V(0, 1.6 + 2.6 * s.open * (s.down ? 1 - smooth(s.since, 0, 3) : 1), 0)),
      want = aim.clone().add(V(-Math.sin(a) * Math.cos(e) * far, Math.sin(e) * far, -Math.cos(a) * Math.cos(e) * far));
    want.y = Math.max(want.y, ground(-want.z, want.x) + 1.2);
    // the picture is carried along with him, and only its turning is eased
    const rel = want.sub(p);
    if (!this.at) this.at = rel.clone();
    else this.at.lerp(rel, 1 - Math.exp(-dt * 4));
    cam.position.copy(p).add(this.at);
    cam.position.y = Math.max(cam.position.y, ground(-cam.position.z, cam.position.x) + 0.8);
    if (watch) aim.add(way.normalize().multiplyScalar(2.2));
    cam.lookAt(aim);
    return 52;
  }
  where(b, me) {
    const q = me.man.jump.when(since(b, me.man)).pos;
    return V(q[1], -q[2], -q[0]);
  }
  // The readouts while you hang there: { sink, height, order }
  read(b, me, touch) {
    const t = since(b, me.man),
      j = me.man.jump,
      s = j.when(t);
    return {
      pos: s.pos,
      speed: s.down ? 0 : Math.hypot(...s.v),
      height: Math.max(0, -s.pos[2] - ground(s.pos[0], s.pos[1])),
      order:
        t > 3 && t < j.land - 9 && !this.dark
          ? touch
            ? 'Tap Fire to go on to the landing'
            : 'Space: on to the landing. C: your own eyes'
          : '',
    };
  }
}
