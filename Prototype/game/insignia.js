// Badges of rank, as each side wore them: worsted chevrons on a British sleeve, stars and braid on a cuff, crowns and stars on a shoulder strap.
// Cloth badges are drawn on a canvas and laid on the sleeve triangle by triangle, on the same bones as the sleeve, so they bend with the arm.
// What each badge is based on, and what is only general knowledge, is in docs/insignia.md
import * as THREE from 'three';
import { front, top, light, ROOM } from './people.js';
import { MAKE, TOOLS } from './medals.js';
import * as sleeve from './sleeve.js';

const { crown, crownPts, canvas, put, slabOf } = TOOLS;
const V = (...q) => new THREE.Vector3(...q),
  TAU = Math.PI * 2,
  cache = {};
const GILT = () => (cache.gilt ||= new THREE.MeshPhysicalMaterial({ color: '#c0944e', metalness: 1, roughness: 0.3, emissive: '#2a1b08' }));
const PX = 8; // dots to a millimetre

// ---------- cloth laid on a sleeve ----------
// The outside of a sleeve, looked at from all round the bone inside it
class Sleeve {
  constructor(fig, side, low) {
    const { J } = fig.plan.B,
      s = side > 0 ? '.L' : '.R',
      j = n => J[fig.id(n + s)],
      g = fig.coat.geometry;
    this.from = j(low ? 'lowerarm01' : 'upperarm01').clone();
    this.axis = j(low ? 'wrist' : 'lowerarm01')
      .clone()
      .sub(this.from);
    this.long = this.axis.length();
    this.axis.normalize();
    // straight out to the side is where a badge is centred; a turned arm shows it a little to the front
    this.out = V(side, 0, 0.12)
      .addScaledVector(this.axis, -V(side, 0, 0.12).dot(this.axis))
      .normalize();
    this.fore = V().crossVectors(this.axis, this.out);
    if (this.fore.z < 0) this.fore.negate();
    const P = g.attributes.position.array,
      I = g.index.array,
      q = V(),
      near = i => {
        q.fromArray(P, i * 3).sub(this.from);
        const t = q.dot(this.axis);
        return t > -0.05 && t < this.long + 0.08 && q.addScaledVector(this.axis, -t).length() < 0.1;
      };
    this.g = g;
    this.T = [];
    // the coat hangs close behind the forearm: only cloth that moves with this arm counts
    const K = g.attributes.skinIndex.array,
      arm = new Set(fig.plan.B.names.flatMap((n, i) => (/^(upperarm|lowerarm|wrist)/.test(n) && n.endsWith(s) ? [i] : [])));
    for (let i = 0; i < I.length; i += 3)
      if (arm.has(K[I[i] * 4]) && near(I[i]) && near(I[i + 1]) && near(I[i + 2]))
        this.T.push([I[i], I[i + 1], I[i + 2]].map(n => ({ n, p: V().fromArray(P, n * 3) })));
  }
  // The outermost cloth at `along` metres down the arm, `turn` radians from the outside of the arm towards the front
  at(along, turn) {
    const r = this.out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(this.fore, Math.sin(turn)),
      c = this.from.clone().addScaledVector(this.axis, along),
      ray = new THREE.Ray(c.clone().addScaledVector(r, 0.11), r.clone().negate()),
      hit = V();
    let best = 0,
      found = null;
    for (const t of this.T) {
      if (!ray.intersectTriangle(t[0].p, t[1].p, t[2].p, false, hit)) continue;
      const d = hit.clone().sub(c).dot(r);
      if (d > best) {
        best = d;
        found = [t, hit.clone()];
      }
    }
    if (!found) return null;
    const [t, h] = found,
      bar = THREE.Triangle.getBarycoord(h, t[0].p, t[1].p, t[2].p, V()),
      I = this.g.attributes.skinIndex.array,
      W = this.g.attributes.skinWeight.array,
      sum = new Map();
    [bar.x, bar.y, bar.z].forEach((b, k) => {
      for (let m = 0; m < 4; m++) {
        const i = t[k].n * 4 + m;
        sum.set(I[i], (sum.get(I[i]) || 0) + (b * W[i]) / 255);
      }
    });
    return { far: best, r, c, bones: [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4) };
  }
}
// w, h: size in metres; along: where its middle is, metres down the arm; round: goes all the way round
function laid(fig, side, { w, h, along, low = false, turn = 0, round = false, lift = 0.0011 }) {
  const S = new Sleeve(fig, side, low),
    r0 = S.at(along, turn)?.far || 0.055,
    nu = round ? 64 : 26,
    nv = round ? 22 : 34,
    G = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      // seen from outside, the front of a left arm is on the left
      const a = round ? (0.5 - i / nu) * TAU * side : ((0.5 - i / nu) * w * side) / r0;
      G.push(S.at(along + (j / nv - 0.5) * h, turn + a));
    }
  const n = nu + 1,
    ok = G.map((q, k) => q || G[k - 1] || G[k + 1] || G[k - n] || G[k + n]);
  if (ok.some(q => !q)) return null;
  // folds finer than the badge itself are bridged, never cut into
  let far = ok.map(q => q.far);
  for (let k = 0; k < 3; k++)
    far = far.map((d, i) =>
      Math.max(ok[i].far, (d * 2 + (far[i - 1] ?? d) + (far[i + 1] ?? d) + (far[i - n] ?? d) + (far[i + n] ?? d)) / 6),
    );
  const P = [],
    uv = [],
    si = [],
    sw = [],
    I = [];
  ok.forEach((q, k) => {
    P.push(
      ...q.c
        .clone()
        .addScaledVector(q.r, far[k] + lift)
        .toArray(),
    );
    uv.push((k % n) / nu, 1 - Math.floor(k / n) / nv);
    const all = q.bones.reduce((s, b) => s + b[1], 0);
    for (let m = 0; m < 4; m++) {
      si.push(q.bones[m]?.[0] ?? 0);
      sw.push((q.bones[m]?.[1] ?? 0) / all);
    }
  });
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * n + i;
      I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // near the elbow the badge lies on the bent sleeve, like the cloth under it
  g.setAttribute('elbow', new THREE.BufferAttribute(sleeve.mark(fig.plan.B, P, si, sw, null, 1, lift + 0.0008), 4));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const sewn = (B, key, w, h, draw) => {
  const m = (cache['m' + key] ||= (() => {
    const map = canvas(Math.round(w * PX), Math.round(h * PX), g => {
      g.scale(PX, PX);
      draw(g);
    });
    map.anisotropy = 8;
    return sleeve.sewn(new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.92, alphaTest: 0.45, side: THREE.DoubleSide }), B);
  })());
  if (m.envMap !== light.env) Object.assign(m, { envMap: light.env, envMapIntensity: 0.6, needsUpdate: true });
  return m;
};
function sew(fig, side, key, w, h, draw, where) {
  const k = [fig.kit, fig.coat.geometry.uuid, side, key].join(),
    g = (cache[k] ||= laid(fig, side, { w: w / 1000, h: h / 1000, ...where }));
  if (!g) return null;
  const o = new THREE.SkinnedMesh(g, sewn(fig.plan.B, key, w, h, draw));
  o.bindMode = THREE.DetachedBindMode;
  o.bind(fig.skeleton, new THREE.Matrix4());
  o.receiveShadow = true;
  o.frustumCulled = false;
  o.boundingSphere = ROOM;
  fig.group.add(o);
  // where its middle is and which way it faces, for a camera
  const P = g.attributes.position,
    N = g.attributes.normal,
    mid = where.round ? 11 * 65 + 32 : 17 * 27 + 13;
  o.mid = V().fromBufferAttribute(P, mid);
  o.face = V().fromBufferAttribute(N, mid);
  if (o.face.x * side < 0) o.face.negate();
  o.bone = fig.id((where.low ? 'lowerarm01' : 'upperarm01') + (side > 0 ? '.L' : '.R'));
  return o;
}

// ---------- British worsted ----------
const DRAB = '#c9bd97',
  EDGE = '#4a4229';
// Fills the path in worsted: a dark cut edge, and the thread across it
function worsted(g, path, { color = DRAB, step = 0.8, lean = 0.5, edge = 0.7 } = {}) {
  g.save();
  g.beginPath();
  path(g);
  g.lineWidth = edge * 2;
  g.strokeStyle = EDGE;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = color;
  g.fill();
  g.clip();
  g.lineWidth = step * 0.42;
  for (let i = -160; i < 160; i += step) {
    g.strokeStyle = Math.round(i / step) % 2 ? 'rgba(70,58,28,.42)' : 'rgba(255,246,214,.35)';
    g.beginPath();
    g.moveTo(i, -160);
    g.lineTo(i + 320 * lean, 160);
    g.stroke();
  }
  g.restore();
}
const poly = P => g => {
  P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};
const chevron = (g, y, w = 38, drop = 25, thick = 9.5) => {
  for (const o of [-1, 1])
    worsted(
      g,
      poly([
        [0, y + drop],
        [o * w, y],
        [o * w, y + thick],
        [0, y + drop + thick],
      ]),
      { lean: o * 0.2, step: 1.1, edge: 0.6 },
    );
};
// Small badges are sewn on a piece of the same khaki. It also keeps them readable from across the field
function patch(g, x, y, a, b) {
  g.save();
  g.translate(x, y);
  worsted(g, c => c.ellipse(0, 0, a, b, 0, 0, TAU), { color: '#70643f', step: 0.9, lean: 0.8, edge: 0.4 });
  g.restore();
}
function clothCrown(g, x, y, k) {
  g.save();
  g.translate(x, y);
  g.scale(k, -k);
  worsted(g, poly(crownPts), { step: 0.5, edge: 0.3 });
  g.fillStyle = '#6a3128';
  for (const o of [-1, 1]) {
    g.beginPath();
    g.moveTo(o * 0.7, 2.4);
    g.lineTo(o * 2.9, 2.2);
    g.quadraticCurveTo(o * 3.7, 3.8, o * 2.9, 4.9);
    g.quadraticCurveTo(o * 1.6, 5.4, o * 0.7, 5);
    g.fill();
  }
  g.fillStyle = EDGE;
  for (let i = -3; i <= 3; i++) g.fillRect(i - 0.18, 0.35, 0.36, 0.5);
  g.restore();
}
function clothStar(g, x, y, R) {
  g.save();
  g.translate(x, y);
  const P = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      r = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.72 : R * 0.56;
    P.push([Math.sin(a) * r, -Math.cos(a) * r]);
  }
  worsted(g, poly(P), { step: 0.55, edge: 0.4 });
  g.fillStyle = '#4d5a35';
  g.beginPath();
  g.arc(0, 0, R * 0.36, 0, TAU);
  g.fill();
  g.fillStyle = '#8c3a2c';
  g.beginPath();
  g.arc(0, 0, R * 0.23, 0, TAU);
  g.fill();
  g.fillStyle = DRAB;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(Math.sin(i * 2.1) * R * 0.11, -Math.cos(i * 2.1) * R * 0.11, R * 0.065, 0, TAU);
    g.fill();
  }
  g.restore();
}
function clothScrew(g, x, y, R) {
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * TAU) / 4);
    worsted(
      g,
      c => {
        c.moveTo(-0.9, -1);
        c.bezierCurveTo(-3.6, -R * 0.45, -2.9, -R * 0.95, -0.3, -R);
        c.bezierCurveTo(2.4, -R * 0.95, 2, -R * 0.4, 0.9, -1);
        c.closePath();
      },
      { step: 0.6, lean: 0.1, edge: 0.4 },
    );
    g.restore();
  }
  worsted(g, c => c.arc(0, 0, 2.4, 0, TAU), { step: 0.6, edge: 0.4 });
  g.restore();
}
// Three stripes, point down, on both upper arms. The four-bladed propeller stands above them, and for a flight sergeant the crown above that
const STRIPES = { corporal: { n: 2 }, sergeant: { n: 3, screw: true }, flight: { n: 3, screw: true, crown: true } };
function sleeves(fig, what) {
  const { n, screw, crown: high } = STRIPES[what],
    W = 84,
    H = 132;
  return [1, -1].map(side =>
    sew(
      fig,
      side,
      'chevron' + what,
      W,
      H,
      g => {
        g.translate(W / 2, 0);
        for (let i = 0; i < n; i++) chevron(g, 58 + i * 12.6);
        if (screw) {
          patch(g, 0, 50, 17, 17);
          clothScrew(g, 0, 50, 15.5);
        }
        if (high) {
          patch(g, 0, 17.5, 16, 14);
          clothCrown(g, 0, 28.5, 2.9);
        }
      },
      { along: 0.158 },
    ),
  );
}

// The cuff of service dress until 1920: braid round it, and a three-pointed slash with the badges on
const CUFF = { second: [1, ['*']], first: [1, ['*', '*']], captain: [2, ['*', '*', '*']], major: [3, ['k']], colonel: [3, ['k', '*']] };
function cuffs(fig, what) {
  const [rings, badges] = CUFF[what],
    W = 300,
    H = 124,
    lace = (g, path, wide) => {
      g.lineJoin = 'miter';
      g.beginPath();
      path(g);
      g.lineWidth = wide + 1.2;
      g.strokeStyle = EDGE;
      g.stroke();
      g.lineWidth = wide;
      g.strokeStyle = '#a89c72';
      g.stroke();
      // the lace is woven in small chevrons
      g.setLineDash([0.7, 0.9]);
      g.lineWidth = wide * 0.8;
      g.strokeStyle = 'rgba(66,56,28,.5)';
      g.stroke();
      g.setLineDash([]);
    };
  return [1, -1].map(side =>
    sew(
      fig,
      side,
      'cuff' + what,
      W,
      H,
      g => {
        const x = W / 2,
          y0 = 9,
          y1 = 111,
          w = 21;
        for (let i = 0; i < rings; i++)
          for (const o of [-1, 1])
            lace(
              g,
              c => {
                c.moveTo(x + o * w, 28 + i * 13);
                c.lineTo(x + o * W, 28 + i * 13);
              },
              8.5,
            );
        g.fillStyle = '#7f7350';
        g.fillRect(x - w, y0, w * 2, y1 - y0);
        lace(
          g,
          c => {
            c.moveTo(x - w, y1);
            c.lineTo(x - w, y0);
            c.lineTo(x + w, y0);
            c.lineTo(x + w, y1);
            c.closePath();
          },
          5,
        );
        const n = badges.length,
          gap = n > 2 ? 29 : 34;
        badges.forEach((b, i) => {
          const y = 61 + (i - (n - 1) / 2) * gap;
          b === 'k' ? clothCrown(g, x, y + 11, 2.9) : clothStar(g, x, y, 12.5);
        });
      },
      { along: 0.205, low: true, round: true },
    ),
  );
}

// ---------- on a shoulder strap ----------
// Metal badges in a row from the point of the shoulder inwards: '*' a star, 'k' a crown. Returns them for both shoulders, the left first
const ROW = { second: ['*'], first: ['*', '*'], captain: ['*', '*', '*'], major: ['k'], colonel: ['*', 'k'] };
function straps(fig, what) {
  const list = ROW[what],
    n = list.length;
  return [1, -1].map(o =>
    list.map((b, i) => {
      const x = n > 2 ? 0.17 - i * 0.0225 : 0.166 - i * 0.027 - (b === 'k' ? 0.002 : 0),
        t = top(fig.kit, o * x, 0.015, 0.0006),
        G = b === 'k' ? new THREE.Group() : MAKE.star();
      if (b === 'k') crown(G, GILT(), 0.2, 0, -9.6, 2.4);
      G.scale.setScalar(0.001 * 0.94);
      const y = t.n,
        u = V(-o, 0, 0)
          .addScaledVector(y, o * y.x)
          .normalize();
      G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(u, y), u, y));
      G.position.copy(t.at);
      fig.wear(t.at).add(G);
      return G;
    }),
  );
}

// Puts a rank on a figure. what: sergeant, flight, corporal, second, first, captain, major or colonel. on: 'cuff' for an officer who still wears it there
export function british(fig, what, on = 'strap') {
  if (STRIPES[what]) return { sleeve: sleeves(fig, what) };
  if (!ROW[what]) return {};
  return on === 'cuff' ? { cuff: cuffs(fig, what) } : { strap: straps(fig, what) };
}

// ---------- German ----------
// Braid, collar buttons and the French stripes are thin meshes of their own (Tools/people/german.py and french.py), given to a Figure as `extra`
const WORN = { unteroffizier: 'unteroffizier', vizefeldwebel: 'vizefeldwebel', stellvertreter: 'stellvertreter' };
export const TRESSE = Object.values(WORN).map(k => 'galon_' + k);
export const extra = badge => (WORN[badge] ? ['galon_' + WORN[badge]] : []);
// The gilt four-pointed star of an officer's strap, 11 mm across
function pip() {
  const G = new THREE.Group(),
    g = new THREE.BufferGeometry(),
    P = [];
  for (let i = 0; i < 8; i++) {
    const c = k =>
      k % 2
        ? [Math.sin((k * Math.PI) / 4) * 2.5, Math.cos((k * Math.PI) / 4) * 2.5, 0.5]
        : [Math.sin((k * Math.PI) / 4) * 6.4, Math.cos((k * Math.PI) / 4) * 6.4, 0];
    P.push(0, 0, 3, ...c(i + 1), ...c(i));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  put(G, g, GILT(), 0.2);
  return G;
}
// The winged propeller of the flying troops
function screw() {
  const G = new THREE.Group(),
    blade = [
      [-0.7, 0],
      [-1.7, 4],
      [-1.5, 8.6],
      [0, 10],
      [1.2, 8.4],
      [1.1, 4],
      [0.7, 0],
    ];
  for (const a of [0, Math.PI]) put(G, slabOf(blade, 1.1, 0.3), GILT(), 0.5, 0, 0, a);
  for (const o of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const L = 11 - i * 2.2,
        y = 2.2 - i * 1.5;
      put(
        G,
        slabOf(
          [
            [o * 1, y - 0.6],
            [o * L, y + 1.6 - i * 0.3],
            [o * (L - 0.6), y + 2.8 - i * 0.3],
            [o * 1, y + 0.6],
          ],
          0.9,
          0.2,
        ),
        GILT(),
        0.35 + i * 0.08,
      );
    }
  return G;
}
const PIPS = { leutnant: [], ober: [0.163], hauptmann: [0.163, 0.114] };
export function german(fig, what) {
  if (WORN[what]) return { view: what === 'stellvertreter' ? 'strap' : 'collar' };
  if (!PIPS[what]) return {};
  for (const o of [1, -1])
    for (const [x, G] of [[0.139, screw()], ...PIPS[what].map(x => [x, pip()])]) {
      const t = top(fig.kit, o * x, 0.017, 0, 0.012),
        y = t.n,
        u = V(-o, 0, 0)
          .addScaledVector(y, o * y.x)
          .normalize();
      // it lies on the highest cords below it
      let high = 0;
      for (const a of [-0.005, 0, 0.005])
        for (const b of [-0.005, -0.0025, 0, 0.0025, 0.005])
          high = Math.max(
            high,
            top(fig.kit, o * x + a, 0.017 + b)
              .at.sub(t.at)
              .dot(y),
          );
      t.at.addScaledVector(y, high - 0.0002);
      G.scale.setScalar(0.001);
      G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(u, y), u, y));
      G.position.copy(t.at);
      fig.wear(t.at).add(G);
    }
  return { view: 'strap' };
}
// Puts a badge on a man of either side
export const wear = (fig, badge, on) => (fig.theirs ? german(fig, badge) : british(fig, badge, on));

// ---------- for a camera ----------
// What to look at to see a badge that was put on: the place, the way it faces, and how many metres high the picture should be. All in the man's own measures, as he stands now
export function sight(fig, b) {
  const o = (b.sleeve || b.cuff)?.[0];
  if (o) {
    const n = fig.plan.B.names[o.bone],
      at = fig.now(o.mid.clone(), n);
    return { at, face: fig.now(o.mid.clone().add(o.face), n).sub(at).normalize(), high: b.sleeve ? 0.2 : 0.21 };
  }
  const row = b.strap?.[0];
  if (row?.length) {
    const at = row.reduce((s, G) => s.add(G.position), V()).divideScalar(row.length);
    return { at: fig.now(at, 'spine01'), face: V(0.36, 0.62, 0.7).normalize(), high: 0.125 };
  }
  if (b.view === 'strap')
    return { at: fig.now(top(fig.kit, 0.135, 0.015).at, 'spine01'), face: V(0.36, 0.72, 0.6).normalize(), high: 0.125 };
  if (b.view === 'collar')
    return { at: fig.now(front(fig.kit, 0.022, 1.455).at, 'spine01'), face: V(0.3, 0.12, 0.94).normalize(), high: 0.16 };
  if (b.view === 'stripes') {
    // on the forearm, just above the hand, from outside
    const { J } = fig.plan.B,
      w = J[fig.id('wrist.L')],
      up = J[fig.id('lowerarm01.L')].clone().sub(w).normalize(),
      out = V(1, 0, 0.45)
        .addScaledVector(up, -V(1, 0, 0.45).dot(up))
        .normalize(),
      at = w.clone().addScaledVector(up, 0.056).addScaledVector(out, 0.045),
      a = fig.now(at.clone(), 'lowerarm01.L');
    return { at: a, face: fig.now(at.add(out), 'lowerarm01.L').sub(a).normalize(), high: 0.125 };
  }
  return null;
}
