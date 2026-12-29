// An aircraft seen from far off, drawn as three things instead of forty or more: its cloth, everything else, and its wires.
// A fight of twelve against twelve used to hand the graphics card about a thousand separate pieces for every picture, most of them parts of machines
// too far away to tell one strut from the next. All pictures on one machine are drawn small into one, and its plain colours become spots in that same picture,
// so that a single surface, with the graphics program the wings already have, does for the lot.
import * as THREE from 'three';

// Off: on an RTX 4090 at 5120 x 1440 a fight of twelve against twelve ran no smoother with it (1 % late pictures against 0.25 %),
// and close to, the underside of the tail turned dark and the edges of the wings showed pale dots. It may still help a weaker card
export const SIMPLE = false;
const DOT = 0.15, // metres of aircraft in one dot of the screen: with fewer dots than this the simple one takes over. A 9 m machine is then 60 dots across
  V = new THREE.Vector3(),
  N = new THREE.Matrix3();
const SKY = new THREE.Color(0.32, 0.4, 0.52);
const SKIP = /^(wires|crank|belt)/;

// The cells of the common picture: one for every picture and one for every plain colour
function atlas(items) {
  const keys = new Map();
  for (const { m, tone } of items) {
    const k = m.map ? m.map.uuid : tone;
    if (!keys.has(k)) keys.set(k, { map: m.map, tone, at: null });
  }
  const pics = [...keys.values()].filter(q => q.map),
    plain = [...keys.values()].filter(q => !q.map);
  // the wings' program takes the lowest and highest rows of a picture for a wing's thin edges and leaves them out: nothing lies there
  const across = Math.ceil(Math.sqrt(pics.length + 1)),
    top = 16,
    tall = 936,
    c = document.createElement('canvas');
  c.width = c.height = 1024;
  const size = Math.min(512, Math.floor(tall / across)),
    g = c.getContext('2d'),
    pad = 8;
  pics.forEach((q, i) => {
    const x = (i % across) * size,
      y = top + Math.floor(i / across) * size;
    // once over the whole cell, so that nothing foreign lies next to its edges, then where it belongs
    g.drawImage(q.map.image, x, y, size, size);
    g.drawImage(q.map.image, x + pad, y + pad, size - 2 * pad, size - 2 * pad);
    q.at = [x + pad, y + pad, size - 2 * pad];
  });
  const x0 = (pics.length % across) * size,
    y0 = top + Math.floor(pics.length / across) * size,
    n = Math.ceil(Math.sqrt(plain.length)),
    s = Math.floor(size / n);
  plain.forEach((q, i) => {
    const x = x0 + (i % n) * s,
      y = y0 + Math.floor(i / n) * s;
    g.fillStyle = q.tone;
    g.fillRect(x, y, s, s);
    q.at = [x + s / 2, y + s / 2, 0];
  });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, cell: ({ m, tone }) => keys.get(m.map ? m.map.uuid : tone).at };
}

const mean = g => {
  const c = g.attributes.color,
    s = [0, 0, 0];
  for (let i = 0; i < c.count; i++) {
    s[0] += c.getX(i);
    s[1] += c.getY(i);
    s[2] += c.getZ(i);
  }
  return new THREE.Color(...s.map(v => v / c.count));
};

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
    D = new Int8Array(n * 4),
    I = new Uint32Array(k);
  let v = 0,
    j = 0;
  for (const q of list) {
    const { position: p, normal, uv } = q.o.geometry.attributes,
      ix = q.o.geometry.index,
      [x, y, s] = cell(q),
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
      const tu = s && uv ? wrap(uv.getX(i)) : 0,
        tv = s && uv ? wrap(uv.getY(i)) : 0;
      U[v * 2] = (x + tu * s) / 1024;
      U[v * 2 + 1] = 1 - (y + (1 - tv) * s) / 1024;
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
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(I) : I, 1));
  g.computeBoundingSphere();
  return g;
}
const wrap = t => (t < -0.001 || t > 1.001 ? t - Math.floor(t) : Math.min(1, Math.max(0, t)));

// The wings' own program, with this picture on it
function surface(base, map, wear, ribs) {
  const m = base.clone();
  m.name = 'afar';
  m.map = map;
  m.color.set(0xffffff);
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r);
    if (!ribs) s.uniforms.rib = { value: new THREE.Vector2(0, 0) };
    s.uniforms.wear = { value: new THREE.Vector3(...wear) };
  };
  m.customProgramCacheKey = base.customProgramCacheKey;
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
      const c = m.vertexColors ? mean(o.geometry) : m.color.clone();
      if (m.metalness > 0.5) c.multiply(SKY); // bright metal shows the sky in it, and is darker than its own colour
      const tone = c.getStyle();
      all.push({ o, m, tone, at: home.clone().multiply(o.matrixWorld) });
    }
    for (const c of o.children) walk(c, blade);
  };
  walk(body);
  if (!sound || !base || !all.length) return null;
  const { map, cell } = atlas(all),
    cloth = all.filter(q => /^linen_wing/.test(q.m.name)),
    rest = all.filter(q => !/^linen_wing/.test(q.m.name)),
    made = [];
  if (cloth.length) made.push([join(cloth, cell), surface(base, map, [1, 0.5, 0], true)]);
  if (rest.length) made.push([join(rest, cell), surface(base, map, [0.85, 0, 0], false)]);
  if (wires) made.push([wires.geometry, wires.material]);
  return {
    made,
    map,
    drop() {
      map.dispose();
      for (const [g, m] of made) if (m.name === 'afar') (g.dispose(), m.dispose());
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
