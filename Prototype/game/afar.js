// An aircraft seen from far off, drawn as two things instead of forty or more: its wires, and everything else.
// A fight of twelve against twelve used to hand the graphics card about a thousand separate pieces for every picture, most of them parts of machines
// too far away to tell one strut from the next. All pictures on one machine are drawn small into one, and the plain colours go with the corners of each part,
// so that a single surface does for the lot. What each part is made of (skin() in kit.js) goes with its corners: how shiny, how worn, how much sun comes through, where the ribs are.
import * as THREE from 'three';

// On an RTX 4090 at 5120 x 1440 a fight of twelve against twelve has 1 % late pictures with it and 10 to 15 % without. False draws every aircraft in full, to compare
export const SIMPLE = true;
const DOT = 0.15, // metres of aircraft in one dot of the screen: with fewer dots than this the simple one takes over. A 9 m machine is then 60 dots across
  V = new THREE.Vector3(),
  N = new THREE.Matrix3();
const SKIP = /^(wires|crank|belt)/;

// The common picture, and where each picture lies in it. Things without one get a white spot
function atlas(items) {
  const pics = new Map();
  for (const { m } of items) if (m.map && !pics.has(m.map.uuid)) pics.set(m.map.uuid, { map: m.map, at: null });
  // every picture shrinks by the same amount, so that none is blurred more than another, and they are set in rows, the tallest first
  const c = document.createElement('canvas'),
    WIDE = 1024,
    PAD = 12, // each picture runs on past its own edge, because from far off the graphics card mixes dots that lie side by side
    SPOT = 64,
    order = [...pics.values()].sort((a, b) => b.map.image.height - a.map.image.height),
    rows = f => {
      let x = 0,
        y = 0,
        h = 0;
      for (const q of order) {
        const a = Math.max(4, Math.floor(q.map.image.width * f)),
          b = Math.max(4, Math.floor(q.map.image.height * f));
        if (a + 2 * PAD > WIDE) return false;
        if (x + a + 2 * PAD > WIDE) [x, y, h] = [0, y + h, 0];
        q.at = [x + PAD, y + PAD, a, b];
        x += a + 2 * PAD;
        h = Math.max(h, b + 2 * PAD);
      }
      return y + h + SPOT <= WIDE;
    };
  c.width = c.height = WIDE;
  let f = 1;
  while (!rows(f)) f *= 0.96;
  const g = c.getContext('2d');
  for (const q of order) {
    const [x, y, a, b] = q.at,
      { image } = q.map,
      { width: w, height: h } = image,
      edge = [
        [0, 1, x - PAD, PAD],
        [0, w, x, a],
        [w - 1, 1, x + a, PAD],
      ];
    for (const [sx, sw, dx, dw] of edge)
      for (const [sy, sh, dy, dh] of [
        [0, 1, y - PAD, PAD],
        [0, h, y, b],
        [h - 1, 1, y + b, PAD],
      ])
        g.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  g.fillStyle = '#fff';
  g.fillRect(0, WIDE - SPOT, SPOT, SPOT);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, cell: ({ m }) => (m.map ? pics.get(m.map.uuid).at : [SPOT / 2, WIDE - SPOT / 2, 0, 0]) };
}

// One surface out of many. at: where each lies in the aircraft's own frame
function join(list, cell) {
  let n = 0,
    k = 0;
  for (const { o } of list) {
    n += o.geometry.attributes.position.count;
    k += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
  }
  const P = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    O = new Float32Array(n * 2),
    A = new Float32Array(n * 4),
    B = new Float32Array(n * 3),
    D = new Int8Array(n * 4),
    C = new Uint16Array(n * 4).fill(65535),
    I = new Uint32Array(k);
  let v = 0,
    j = 0;
  for (const q of list) {
    const { position: p, normal, uv, color } = q.o.geometry.attributes,
      ix = q.o.geometry.index,
      [x, y, w, h] = cell(q),
      { wear, rib } = made(q.m),
      E = q.at.elements;
    N.getNormalMatrix(q.at);
    const from = v,
      flip = q.at.determinant() < 0;
    for (let i = 0; i < p.count; i++, v++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i);
      P[v * 3] = E[0] * a + E[4] * b + E[8] * c + E[12];
      P[v * 3 + 1] = E[1] * a + E[5] * b + E[9] * c + E[13];
      P[v * 3 + 2] = E[2] * a + E[6] * b + E[10] * c + E[14];
      V.fromBufferAttribute(normal, i).applyMatrix3(N).normalize();
      D[v * 4] = V.x * 127;
      D[v * 4 + 1] = V.y * 127;
      D[v * 4 + 2] = V.z * 127;
      const tu = uv ? uv.getX(i) : 0,
        tv = uv ? uv.getY(i) : 0;
      U[v * 2] = (x + wrap(tu) * w) / 1024;
      U[v * 2 + 1] = 1 - (y + (w ? 1 - wrap(tv) : 0) * h) / 1024;
      const t = q.m.vertexColors && color,
        own = q.m.color;
      C[v * 4] = Math.min(1, own.r * (t ? t.getX(i) : 1)) * 65535;
      C[v * 4 + 1] = Math.min(1, own.g * (t ? t.getY(i) : 1)) * 65535;
      C[v * 4 + 2] = Math.min(1, own.b * (t ? t.getZ(i) : 1)) * 65535;
      O.set([tu, tv], v * 2);
      A.set([wear.x, wear.y, wear.z, q.m.roughness], v * 4);
      B.set([rib.x, rib.y, q.m.metalness], v * 3);
    }
    const m = ix ? ix.count : p.count;
    for (let i = 0; i < m; i += 3) {
      const a = ix ? ix.getX(i) : i,
        b = ix ? ix.getX(i + 1) : i + 1,
        c = ix ? ix.getX(i + 2) : i + 2;
      I[j++] = from + a;
      I[j++] = from + (flip ? c : b);
      I[j++] = from + (flip ? b : c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setAttribute('own', new THREE.BufferAttribute(O, 2)); // where it lay in its own picture: the wings' edges and spars go by that
  g.setAttribute('worn', new THREE.BufferAttribute(A, 4));
  g.setAttribute('ribs', new THREE.BufferAttribute(B, 3));
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1));
  g.computeBoundingSphere();
  return g;
}
const wrap = t => (t < -0.001 || t > 1.001 ? t - Math.floor(t) : Math.min(1, Math.max(0, t)));

// What skin() in kit.js knows about a material. Things that have no skin (guns, engine) get one that shows no wear
const BARE = { wear: new THREE.Vector3(0, 0, 0), rib: new THREE.Vector2(0, 0) };
function made(m) {
  if (!m.userData.made) {
    const s = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    if (m.customProgramCacheKey() === 'skin') m.onBeforeCompile(s);
    m.userData.made = s.uniforms.wear ? { wear: s.uniforms.wear.value, rib: s.uniforms.rib.value } : BARE;
  }
  return m.userData.made;
}
// The skin's own program, but what was one number for a whole material now comes with each corner
function surface(base, map) {
  const m = base.clone();
  m.name = 'afar';
  m.map = map;
  m.color.set(0xffffff);
  m.vertexColors = true;
  m.onBeforeCompile = s => {
    base.onBeforeCompile(s);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 own; attribute vec4 worn; attribute vec3 ribs; varying vec4 vWorn; varying vec3 vRibs;',
      )
      .replace('vOn = uv;', 'vOn = own; vWorn = worn; vRibs = ribs;');
    s.fragmentShader = s.fragmentShader
      .replace(
        'uniform vec2 rib; uniform vec3 wear;',
        'varying vec4 vWorn; varying vec3 vRibs;\n#define rib vRibs.xy\n#define wear vWorn.xyz\n',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vWorn.w;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRibs.z;');
  };
  m.customProgramCacheKey = () => 'skin afar';
  return m;
}

// What every aircraft of one type and coat shares. body: the first of them, dressed. Null where it cannot be made: then it is always drawn in full
export function plain(body, men = []) {
  const all = [],
    near = new Set(men.map(m => m[0]));
  body.updateMatrixWorld(true);
  const home = body.matrixWorld.clone().invert();
  let wires = null,
    base = null,
    sound = true;
  const walk = (o, blade) => {
    blade ||= /^propeller/.test(o.name || '');
    if (o.name && SKIP.test(o.name)) {
      if (/^wires/.test(o.name)) wires = o.children.find(q => q.isMesh) || null;
      return;
    }
    if (o.isMesh && !near.has(o)) {
      const m = o.material;
      if (!m.isMeshStandardMaterial || m.transparent || (blade && /^wood/.test(m.name))) return; // the hub and spinner look the same at any speed, the blades do not
      if (
        m.map &&
        !(m.map.image instanceof HTMLCanvasElement || m.map.image instanceof ImageBitmap || m.map.image instanceof HTMLImageElement)
      )
        sound = false;
      if (!base && /^linen_wing/.test(m.name) && m.map) base = m;
      all.push({ o, m, at: home.clone().multiply(o.matrixWorld) });
    }
    for (const c of o.children) walk(c, blade);
  };
  walk(body);
  if (!sound || !base || !all.length) return null;
  const { map, cell } = atlas(all),
    parts = [[join(all, cell), surface(base, map)]];
  if (wires) parts.push([wires.geometry, wires.material]);
  return {
    made: parts,
    map,
    toJSON() {}, // it is kept in the model's userData, which three writes out as text and reads back for every copy of the model: a third of a second for each aircraft
    drop() {
      map.dispose();
      for (const [g, m] of parts) if (m.name === 'afar') (g.dispose(), m.dispose());
    },
  };
}

// The simple one beside the full one, and which of them is shown
export class Afar {
  constructor(shared, group, body, props, guns) {
    Object.assign(this, { group, body, props, map: shared.map, on: false });
    const far = (this.far = new THREE.Group());
    far.name = 'afar';
    far.position.copy(body.position);
    for (const [g, m] of shared.made) far.add(new THREE.Mesh(g, m));
    // a propeller that stands still or turns slowly, and the flash at each muzzle
    this.blades = props.map(q => {
      const c = q.clone();
      for (const k of [...c.children]) if (!/^wood/.test(k.material?.name)) c.remove(k);
      far.add(c);
      return c;
    });
    this.fires = guns.map(q => {
      const f = q.flash.clone();
      f.visible = false;
      far.add(f);
      return f;
    });
    this.guns = guns;
    far.visible = false;
    group.add(far);
    // three works out the place of every part of everything in the scene for every picture, seen or not. The parts that are not drawn are left alone
    for (const [o, off] of [
      [body, () => this.on],
      [far, () => !this.on],
      [group, () => !group.visible],
    ]) {
      const real = o.updateMatrixWorld;
      o.updateMatrixWorld = function (force) {
        if (!(Afar.drawing && off())) real.call(this, force);
      };
    }
  }
  // dot: metres of it in one dot of the screen. whole: it is broken, burnt or on the ground, and looks it
  step(dot, whole) {
    const on = !whole && dot > (this.on ? DOT * 0.9 : DOT);
    if (on !== this.on) {
      this.on = on;
      this.body.visible = !on;
      this.far.visible = on;
    }
    if (!on) return;
    this.blades.forEach((c, i) => {
      const p = this.props[i];
      c.rotation.z = p.rotation.z;
      c.visible = p.children.some(k => k.visible && /^wood/.test(k.material?.name));
    });
    this.fires.forEach((f, i) => {
      const q = this.guns[i];
      f.visible = q.lit > 0;
      if (!f.visible) return;
      q.muzzle(f.position);
      this.far.worldToLocal(f.position);
      f.rotation.z = q.flash.rotation.z;
      f.scale.copy(q.flash.scale);
    });
  }
}
Afar.drawing = false;
