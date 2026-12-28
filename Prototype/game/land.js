// Draws the country in country.js: painted ground, towns, woods, pit heaps and airfields. A coarse picture covers
// everything; a sharp one covers the part of the front you are fighting over, and moves when you ask it to.
import * as THREE from 'three';
import {
  hash,
  noise,
  SIZE,
  height,
  front,
  torn,
  town,
  TOWNS,
  FIELDS,
  RIVERS,
  within,
  ROADS,
  RAILS,
  WOODS,
  HEAPS,
  WORKS,
  PIT,
  SUBURBS,
  ERASE,
  pit,
  sap,
  works,
  rear,
  FL,
  dryland,
} from './country.js';
import { paintWater } from './flanders/water.js';
import { canvas } from './models.js';
import { whole } from './pieces.js';
import { plan, reach, ruined } from './towns.js';
import { buildSoil, paintFields, turf } from './soil.js';
import { forest, nursery } from './trees.js';
import { Verge, hedges, willows } from './verge.js';
import { landmarks } from './landmarks.js';
import { facing, weathered } from './wet.js';
import { yards } from './yards.js';
import { walls, roof as roofShape, wire, wallMap, roofMap } from './buildings.js';
import { house, ruin, churchRuin, ruinMaterial, ruinShadow, KINDS, Close } from './ruins.js';
const NEAR = 15000,
  seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
  // each wood, road and town has dice of its own, so a tree stands where it stood whichever ground it is laid out with
  dice = (a, b) => seeded(1 + Math.floor(hash(a, b) * 2e9)),
  mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });

// Is this place clear of the railways, with their banks? Kept as squares of 8 m that a line passes through
let tracks = null;
function offRails([n, e]) {
  const key = (a, b) => a * 1e5 + b;
  if (!tracks) {
    tracks = new Set();
    for (const p of RAILS)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          L = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]));
        for (let s = 0; s <= L; s += 5)
          tracks.add(key(Math.round((a[0] + ((b[0] - a[0]) * s) / L) / 8), Math.round((a[1] + ((b[1] - a[1]) * s) / L) / 8)));
      }
  }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (tracks.has(key(Math.round(n / 8) + i, Math.round(e / 8) + j))) return false;
  return true;
}
// and out of the water: a bend or a jitter can put a willow in the stream
const dry = ([n, e]) => !RIVERS.some(r => within(n, e, r.bank, Math.max(r.w, 9) / 2 + 2) < Math.max(r.w, 9) / 2 + 2),
  free = q => offRails(q) && dry(q) && dryland(q[0], q[1], 12);
// Fields come from soil.js, worked out from their place on the ground, so the sharp and coarse pictures agree. over: leave them out, and paint only what lies on top
function* paint(g, px, cn, ce, size, fine, over = false) {
  const k = px / size,
    X = e => (e - ce + size / 2) * k,
    Y = n => (cn + size / 2 - n) * k,
    n0 = cn - size / 2,
    e0 = ce - size / 2;
  if (over) g.clearRect(0, 0, px, px);
  else yield* paintFields(g, X, Y, n0, e0, size);
  const line = (p, w, c, a = 1, dash) => {
    g.strokeStyle = c;
    g.globalAlpha = a;
    g.lineWidth = Math.max(0.9, w * k);
    g.setLineDash(dash || []);
    g.beginPath();
    p.forEach(([n, e], i) => (i ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))));
    g.stroke();
    g.globalAlpha = 1;
    g.setLineDash([]);
  };
  const bend = p => {
    const out = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.max(2, Math.round(L / 180)),
        x = -(b[1] - a[1]) / L,
        y = (b[0] - a[0]) / L;
      for (let s = 1; s <= m; s++) {
        const t = s / m,
          o = Math.sin(t * Math.PI) * 90 * (noise((a[0] + (b[0] - a[0]) * t) / 330, (a[1] + (b[1] - a[1]) * t) / 330) - 0.5) * 2;
        out.push([a[0] + (b[0] - a[0]) * t + x * o, a[1] + (b[1] - a[1]) * t + y * o]);
      }
    }
    return out;
  };
  g.lineJoin = g.lineCap = 'round';
  for (const r of RIVERS) {
    const p = (r.water = r.real || r.name.includes('canal') ? r.bank : r.water || bend(r.p));
    line(p, r.w * 14, '#5f6d42', 0.4);
    line(p, r.w * 6, '#56663f', 0.5);
    line(p, Math.max(r.w, fine ? 9 : 16), '#75858a');
    yield;
  }
  for (const t of TOWNS) {
    const near = TOWNS.filter(q => q !== t)
      .map(q => [Math.hypot(q.at[0] - t.at[0], q.at[1] - t.at[1]), q])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    for (const [, q] of near) line(bend([t.at, q.at]), 5, '#a89e80', 0.8);
    yield;
  }
  for (const p of ROADS) {
    line(p, 13, '#687048', 0.6);
    line(p, 8, '#c4bca2');
    yield;
  }
  for (const p of RAILS) {
    line(p, 12, '#6a6157');
    if (fine) line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
  }
  for (const w of WOODS) {
    const [n, e] = w.at,
      r = dice(n, e);
    if (Math.abs(n - cn) > size / 2 + w.l || Math.abs(e - ce) > size / 2 + w.l) continue;
    yield;
    g.save();
    g.translate(X(e), Y(n));
    g.rotate(-w.t);
    g.fillStyle = w.smashed ? '#5f553b' : '#39492b';
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.3,
        q = Math.sqrt(r());
      g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(Math.cos(a) * q * w.l * 0.85 * k, Math.sin(a) * q * w.w * 0.85 * k, w.l * 0.24 * k, w.w * 0.26 * k, 0, 0, 7);
      g.fill();
    }
    g.restore();
  }
  for (const t of TOWNS) {
    const [n, e] = t.at,
      R = reach(t) * 1.3;
    if (Math.abs(n - cn) > size / 2 + R || Math.abs(e - ce) > size / 2 + R) continue;
    yield;
    const P = plan(t);
    if (P.core) {
      g.fillStyle = '#7b7163';
      g.globalAlpha = 0.92;
      g.beginPath();
      g.arc(X(e), Y(n), P.core * 1.06 * k, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.3;
    g.fillStyle = P.hurt > 0.3 ? '#8f8776' : t.size > 2 ? '#7d7264' : '#5f6640';
    if (P.real) {
      g.globalAlpha = 0.2;
      for (const h of P.homes) {
        g.beginPath();
        g.arc(X(h.e), Y(h.n), (t.size > 2 ? 34 : 27) * k, 0, 7);
        g.fill();
      }
      g.globalAlpha = 0.3;
    }
    for (const h of P.homes) {
      g.beginPath();
      g.arc(X(h.e), Y(h.n), (t.size > 2 ? 13 : 21) * k, 0, 7);
      g.fill();
    }
    if (fine) {
      g.fillStyle = '#9b9182';
      g.globalAlpha = 0.38;
      for (const h of P.homes)
        if (h.harm > 1)
          for (const [w, o] of [
            [0.95, 0],
            [0.6, 5],
          ]) {
            g.beginPath();
            g.arc(X(h.e + (hash(h.id, 41) - 0.5) * o), Y(h.n + (hash(h.id, 42) - 0.5) * o), h.long * w * k, 0, 7);
            g.fill();
          }
    }
    g.globalAlpha = 1;
    for (const q of P.streets) line(q.p, q.w, P.hurt > 0.3 ? '#9d9482' : '#a89d85', 0.9);
    if (fine)
      for (const h of P.homes)
        if (h.barn) {
          g.fillStyle = 'rgba(120,104,78,.7)';
          g.beginPath();
          g.arc(X(h.e), Y(h.n), 9 * k, 0, 7);
          g.fill();
        }
  }
  if (fine)
    for (const o of [-150, 60, -60, 150]) {
      const p = [];
      for (let q = Math.floor(n0 / 25); q <= (n0 + size) / 25; q++) p.push([q * 25, front(q * 25) + o + (noise(q / 9, o) - 0.5) * 26]);
      line(p, 9, '#4d3a28', 0.4);
    }
  for (const f of Object.values(FIELDS)) {
    g.fillStyle = '#6f7d48';
    g.globalAlpha = 0.3;
    for (let i = 0; i < 6; i++) {
      const w = 860 - i * 14,
        h = 620 - i * 14;
      g.beginPath();
      g.roundRect(X(f[1] - w / 2), Y(f[0] + h / 2), w * k, h * k, 60 * k);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  const Q0 = Math.floor((n0 - 60) / 25),
    Q1 = Math.ceil((n0 + size + 60) / 25),
    dig = (p, a = 1) => {
      if (fine) line(p, 10, '#cdc6b2', 0.55 * a);
      line(p, 3.4, '#2c2418', 0.95 * a);
    };
  for (const o of WORKS) {
    if (!fine && Math.abs(o) !== 95 && Math.abs(o) !== 640) continue;
    dig(works(o, Q0 * 25, Q1 * 25));
    yield;
  }
  if (fine) for (let c = Math.floor((n0 - 700) / 230); c < (n0 + size + 700) / 230; c++, yield) dig(sap(c), 0.8);
  for (const t of rear)
    for (const q of t.lines) {
      line(q, t.wide ? 40 : 14, '#6f6248', 0.3);
      dig(q, fine ? 1 : 0.6);
      yield;
    }
  for (const r of RIVERS) line(r.water, Math.max(r.w, fine ? 9 : 16), '#75858a');
  for (const p of ROADS) line(p, 6, '#c4bca2');
  if (FL) yield* paintWater(g, X, Y, k, n0, e0, size);
  turf(g, X, Y);
  if (fine)
    for (const p of RAILS) {
      line(p, 9, '#6a6157');
      line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
    } // water over the diggings, bridges over the water
}

// Work in pieces (pieces.js), like the laying out below
export function* buildLand(scene, low, stream) {
  const big = low ? 2048 : 4096,
    far = canvas(big, big, () => {}),
    sharp = document.createElement('canvas');
  yield* paint(far.image.getContext('2d'), big, 0, 0, SIZE, false);
  sharp.width = sharp.height = big;
  const near = new THREE.CanvasTexture(sharp);
  near.colorSpace = THREE.SRGBColorSpace;
  near.anisotropy = 12;
  far.anisotropy = 12;
  // over: roads, water, streets and diggings by themselves, to lie on fields worked out at each pixel
  const top = document.createElement('canvas');
  top.width = top.height = big;
  const over = new THREE.CanvasTexture(top);
  over.colorSpace = THREE.NoColorSpace;
  over.premultiplyAlpha = true;
  over.anisotropy = 12;
  yield;
  const soil = buildSoil(),
    U = { ...soil.uniforms, near: { value: near }, over: { value: over }, box: { value: new THREE.Vector3(0, 0, NEAR) } };
  // Towns and later suburbs, where the photo's own streets would show beside the game's houses: there the painted ground takes over
  yield;
  const built = canvas(2048, 2048, c => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 2048, 2048);
    const q = 2048 / SIZE;
    c.strokeStyle = '#fff';
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = 110 * q;
    c.beginPath();
    ERASE.forEach(([n, e]) => c.lineTo((e + SIZE / 2) * q, (SIZE / 2 - n) * q));
    c.stroke();
    for (const [n, e, r] of [...TOWNS.filter(t => !plan(t).real).map(t => [...t.at, reach(t) * 1.35]), ...SUBURBS]) {
      const x = (e + SIZE / 2) * q,
        y = (SIZE / 2 - n) * q,
        R = Math.max(2, r * q),
        f = c.createRadialGradient(x, y, 0, x, y, R * 1.35);
      f.addColorStop(0, 'rgba(255,255,255,1)');
      f.addColorStop(0.7, 'rgba(255,255,255,.9)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = f;
      c.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8);
    }
  });
  yield;
  built.colorSpace = THREE.NoColorSpace;
  U.built = { value: built };
  const pic = stream.photo,
    none = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  none.needsUpdate = true;
  Object.assign(U, { photoAll: { value: none }, photoBox: { value: new THREE.Vector4(...(pic || [0, 0, 0, 0])) }, photoOn: { value: 0 } });
  if (pic)
    new THREE.TextureLoader().load(stream.base + 'photo/all.jpg', t => {
      t.anisotropy = 12;
      U.photoAll.value = t;
      U.photoOn.value = 1;
    });
  far.wrapS = far.wrapT = THREE.MirroredRepeatWrapping;
  // One material for each fineness of ground: where the points are too coarse to hold a shell hole, the light draws it instead
  const make = (cell, own = {}) =>
    soil.dress(new THREE.MeshStandardMaterial({ map: far, roughness: 1 }), U, {
      photoTile: { value: none },
      tileBox: { value: new THREE.Vector3() },
      cell: { value: cell },
      ...own,
    });
  stream.materials = [0, 1, 2, 3].map(k => make(2 ** k * 0.5 * stream.st));
  stream.material = make(0);
  scene.add(stream.group);
  stream.pictured = (tex, west, south, size) =>
    make((size / 256) * stream.st, { photoTile: { value: tex }, tileBox: { value: new THREE.Vector3(west, south, size) } });
  let jobs = [],
    at = [0, 0, false],
    fine = -1;
  let streets = null, // the houses and churches round the place that is laid out
    added = 0,
    next = null; // while new ground is being laid: what will stand on it, for refit
  const O = new THREE.Object3D(),
    // Many of one thing. Yields 'shown' when much has come into the scene since the last time, so that work done in flight waits for the next picture and the graphics card gets it in portions
    inst = function* (home, geom, material, list, put, tint) {
      if (added > 3000) {
        added = 0;
        yield 'shown';
      }
      added += list.length;
      if (material.isMeshStandardMaterial) weathered(material);
      if (material.isMeshStandardMaterial && home.userData.streets) facing(material);
      const I = new THREE.InstancedMesh(geom, material, Math.max(1, list.length)),
        c = new THREE.Color();
      I.count = list.length;
      // A kind with nothing standing still has its program built, and a coloured one cannot be built without colours
      if (tint) I.setColorAt(0, c);
      for (let i = 0; i < list.length; i++) {
        O.rotation.set(0, 0, 0);
        put(O, list[i]);
        O.updateMatrix();
        I.setMatrixAt(i, O.matrix);
        if (tint) I.setColorAt(i, tint(c, list[i], i));
        if (i % 128 === 127) yield;
      }
      home.add(I);
      (next || jobs).push({ I, list, put, stay: home === scene });
      return I;
    };
  yield;
  const wall = new THREE.BoxGeometry(1, 1, 1);
  // pit heaps and winding towers; the airfields are in airfield.js
  yield* inst(scene, new THREE.ConeGeometry(1, 1, 18), mat(0x38342f), stream.measured ? [] : HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e, height(n, e) + h / 2 - 1, -n);
    o.scale.set(h * 1.75, h, h * 1.75);
  });
  yield* inst(scene, wall, mat(0x4b423a), HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e + h * 2.4, height(n, e) + 11, -n);
    o.scale.set(5, 24, 5);
  });
  yield* inst(scene, wall, mat(0x8d5b45), HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e + h * 2.4 + 18, height(n, e) + 5, -n + 6);
    o.scale.set(26, 11, 16);
  });
  // Towns: every house, barn and church within 9 km; beyond that one block for every few houses, which is all you can see
  const kit = { wall: walls(), roof: roofShape(!low), barnRoof: roofShape(false), wire: wire() },
    wm = mat(0xffffff, { map: wallMap() }),
    rm = mat(0xffffff, { map: roofMap(), roughness: 0.8 }),
    sm = ruinMaterial(),
    im = mat(0x3a3129, { side: THREE.DoubleSide, roughness: 0.7 });
  // A roof's height follows the depth of its house, not the height of its walls, or every tall narrow house would end in a point
  const PITCH =
      'float lift(float y) { return y > 1. ? 1. + (y - 1.) * min(1., .6 * length(instanceMatrix[2].xyz) / length(instanceMatrix[1].xyz)) : y; }\n',
    pitched = m => {
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader
          .replace('void main() {', PITCH + 'void main() {')
          .replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>\n if (abs(objectNormal.y) > .02 && abs(objectNormal.y) < .98) objectNormal = normalize(vec3(objectNormal.x, objectNormal.y / (lift(2.) - 1.), objectNormal.z));',
          )
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y = lift(position.y);');
      };
      m.customProgramCacheKey = () => 'pitched';
      return m;
    };
  pitched(wm);
  pitched(rm);
  const dark = pitched(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const BRICK = [0xa58c7c, 0xbfb39c, 0xd2c9b6, 0x967a6b, 0xb3a18a, 0xa39384, 0xc7c0b2, 0x8f7468, 0xb8a898],
    from = c => (k, t, i) => k.set(c[Math.floor(hash((t.id ?? i) * 1.7, 4.4) * c.length)]);
  let yard = null,
    close = null;
  // Ruins: three storey heights, two of each kind; every one drawn plainly from afar and brick by brick close by (ruins.js)
  const smashed = [];
  for (const [k, kind] of KINDS.entries())
    for (const floors of kind === 'heap' ? [1] : [1, 2, 3])
      for (const v of kind === 'heap' ? [1, 2, 3] : [1, 2]) {
        yield;
        smashed.push({
          harm: k + 1,
          floors: kind === 'heap' ? 0 : floors,
          v,
          plain: ruin(kind, floors, v * 7 + k * 3 + floors, false),
          fine: low ? null : ruin(kind, floors, v * 7 + k * 3 + floors),
        });
      }
  const shade = ruinShadow(),
    homes = { house: house(), barn: house(true) },
    chapel = ['nave', 'tower'].map(p => ({ plain: churchRuin(p, 5, false), fine: low ? null : churchRuin(p, 5) }));
  const standRuin = (o, h) => {
    o.position.set(h.e, height(h.n, h.e), -h.n);
    o.rotation.set(0, h.turn + (hash(h.id, 31) < 0.5 ? Math.PI : 0), 0);
    h.close ? o.scale.setScalar(1e-5) : o.scale.set(h.long, h.tall, h.deep);
  };
  const wetAt = (n, e, d) =>
    RIVERS.some(v => {
      for (let i = 1; i < v.p.length; i++) {
        const [a, b] = [v.p[i - 1], v.p[i]];
        if (
          Math.min(a[0], b[0]) - n > 60 ||
          n - Math.max(a[0], b[0]) > 60 ||
          Math.min(a[1], b[1]) - e > 60 ||
          e - Math.max(a[1], b[1]) > 60
        )
          continue;
        const x = b[0] - a[0],
          y = b[1] - a[1],
          u = Math.max(0, Math.min(1, ((n - a[0]) * x + (e - a[1]) * y) / (x * x + y * y || 1)));
        if (Math.hypot(n - a[0] - x * u, e - a[1] - y * u) < v.w / 2 + d) return true;
      }
      return false;
    });
  const stand = (o, h, y = 1) => {
    o.position.set(h.e, height(h.n, h.e), -h.n);
    o.rotation.set(0, h.turn, 0);
    o.scale.set(h.long, h.tall * y, h.deep);
  };
  function* settle(n, e, streets) {
    const whole = [],
      barns = [],
      broken = smashed.map(() => []),
      far = [],
      nave = [],
      tower = [],
      stump = [];
    const reachFar = low ? 4500 : 9000;
    for (const t of TOWNS) {
      yield;
      const P = plan(t),
        d = Math.hypot(t.at[0] - n, t.at[1] - e),
        c = { ...P.church, n: P.church.at[0], e: P.church.at[1] },
        b = c.big;
      if (!c.hidden) (P.hurt > 0.3 ? stump : tower).push(c);
      if (P.hurt <= 0.3 && !c.hidden) nave.push({ ...c, long: 26 * b, deep: 11 * b, tall: 8 * b, id: t.at[0] });
      if (d > reachFar) {
        P.homes.forEach((h, i) => {
          if (i % 3 === 0 && h.harm < 3) far.push({ ...h, long: h.long * 1.7 });
        });
        continue;
      }
      for (const h of P.homes)
        if (h.harm) {
          const f = h.tall < 4.6 ? 1 : h.tall < 7.6 ? 2 : 3,
            i = smashed.findIndex(q => q.harm === h.harm && (!q.floors || q.floors === f));
          broken[i + Math.floor(hash(h.id, 8) * (h.harm === 4 ? 3 : 2))].push({ ...h, close: false });
        } else (h.barn ? barns : whole).push(h);
    }
    for (const [g, list] of [
      [homes.house, whole],
      [homes.barn, barns],
      [homes.barn, far],
    ]) {
      const I = yield* inst(streets, g, sm, list, stand, from(BRICK));
      I.customDepthMaterial = shade;
    }
    const old = [];
    for (const [i, list] of broken.entries())
      old.push({ list, fine: smashed[i].fine, I: yield* inst(streets, smashed[i].plain, sm, list, standRuin, from(BRICK)) });
    for (const I of streets.children) if (I.material === wm || I.material === rm) I.customDepthMaterial = dark;
    yield;
    const yard = yield* yards(
      TOWNS.filter(t => Math.hypot(t.at[0] - n, t.at[1] - e) < (low ? 3500 : 7000)),
      plan,
      !low,
      // no garden in the river, and none across a railway: it would hide the rails
      (n, e, d) =>
        wetAt(n, e, d) ||
        [
          [0, 0],
          [d, 0],
          [-d, 0],
          [0, d],
          [0, -d],
        ].some(([a, b]) => !offRails([n + a, e + b])),
    );
    for (const o of yard.children) next.push({ yard: o });
    // churches: nave, tower and slate spire; near the lines only a stump is left
    yield* inst(streets, kit.wall, wm, nave, stand, from([0xb8aa90, 0xa8957a]));
    yield* inst(streets, kit.barnRoof, rm, nave, stand, from([0x5a5653]));
    const on = (o, c, w, h, y) => {
      const b = c.big,
        q = 16 * b;
      o.position.set(c.e + Math.cos(c.turn) * q, height(c.n, c.e) + y * b, -c.n - Math.sin(c.turn) * q);
      o.rotation.set(0, c.turn, 0);
      o.scale.set(w * b, h * b, w * b);
    };
    yield* inst(streets, wall, mat(0xffffff), tower, (o, c) => on(o, c, 7.5, 24, 10), from([0xb8aa90, 0xa8957a]));
    yield* inst(streets, spire, mat(0x55524f), tower, (o, c) => on(o, c, 8, 17, 30.4));
    const naves = stump.map(c => ({ ...c, id: c.n, long: 26 * c.big, tall: 8 * c.big, deep: 11 * c.big })),
      towers = stump.map(c => {
        const q = 16 * c.big;
        return {
          ...c,
          id: c.n,
          n: c.n + Math.sin(c.turn) * q,
          e: c.e + Math.cos(c.turn) * q,
          long: 7.5 * c.big,
          tall: 22 * c.big,
          deep: 7.5 * c.big,
        };
      });
    for (const [i, list] of [naves, towers].entries())
      old.push({ list, fine: chapel[i].fine, I: yield* inst(streets, chapel[i].plain, sm, list, standRuin, from([0xcdc4b2, 0xbdb3a1])) });
    for (const { I } of old) I.customDepthMaterial = shade;
    return [yard, low ? null : new Close(streets, old, sm, shade, standRuin)];
  }
  yield;
  const sights = landmarks();
  scene.add(sights);
  const spire = new THREE.CylinderGeometry(0.001, 0.72, 1, 4);
  spire.rotateY(Math.PI / 4);
  let grove = null,
    now = null,
    covered = null;
  // Where something is painted over the fields round you (a road, water, a trench), nothing grows
  const MASK = 2048,
    mask = document.createElement('canvas');
  mask.width = mask.height = low ? 1 : MASK;
  const taken = (n, e, cover = covered, at = now) => {
      if (TOWNS.some(t => Math.abs(t.at[0] - n) < 900 * t.size && Math.hypot(t.at[0] - n, t.at[1] - e) < reach(t) * 0.62)) return true;
      if (!cover) return false;
      const k = MASK / NEAR,
        x = Math.floor((e - at[1] + NEAR / 2) * k),
        y = Math.floor((at[0] + NEAR / 2 - n) * k);
      return x < 0 || y < 0 || x >= MASK || y >= MASK || cover[y * MASK + x] > 200;
    },
    verge = low ? null : new Verge(scene, height, taken);
  const EDGE = SIZE / 2 - NEAR / 2,
    CELL = (NEAR / MASK) * 2, // the place is rounded to this, so that ground painted twice comes out the same
    centre = (n, e) => [n, Math.max(-EDGE, Math.min(EDGE, e))].map(v => Math.round(v / CELL) * CELL),
    known = (n, e) => now && Math.hypot(n - now[0], e - now[1]) < 2500,
    gone = [],
    empty = group => {
      scene.remove(group);
      group.traverse(o => {
        if (!o.isMesh) return;
        if (group === o.parent && group.userData.grove) {
          if (!o.geometry.userData.keep) o.geometry.dispose();
          o.material.dispose();
        }
        if (group.userData.yard) o.geometry.dispose();
        o.dispose?.();
      });
    };
  // laying: the ground round a place, in pieces. The old ground stays as it is until all of the new is ready, and everything outside the towns' far blocks comes out alike in both, so the change does not show.
  // load: hands a picture to the graphics card; given when this is done in flight, where the new pictures need a pair of their own
  let half = null, // what is being built, to be cleared away if the work is dropped
    spare = null;
  function* laying(n0, e0, load) {
    const [n, e] = centre(n0, e0);
    if (known(n, e)) return;
    if (!load) drop();
    // little memory: the old goes first
    if (low) for (const g of [streets, grove, yard]) if (g) empty(g);
    next = [];
    const homes = new THREE.Group(),
      trees = new THREE.Group();
    homes.userData.streets = trees.userData.grove = true;
    half = [homes, trees];
    yield* paint(top.getContext('2d'), big, n, e, NEAR, true, true);
    {
      const g = sharp.getContext('2d'),
        k = big / NEAR;
      yield* paintFields(
        g,
        x => (x - e + NEAR / 2) * k,
        y => (n + NEAR / 2 - y) * k,
        n - NEAR / 2,
        e - NEAR / 2,
        NEAR,
      );
      g.drawImage(top, 0, 0);
      yield;
    }
    let cover = null;
    if (!low) {
      const g = mask.getContext('2d', { willReadFrequently: true }),
        rows = 64;
      g.clearRect(0, 0, MASK, MASK);
      g.drawImage(top, 0, 0, MASK, MASK);
      yield;
      cover = new Uint8Array(MASK * MASK);
      for (let y = 0; y < MASK; y += rows) {
        const d = g.getImageData(0, y, MASK, rows).data;
        for (let i = 0, o = y * MASK; i < MASK * rows; i++) cover[o + i] = d[i * 4 + 3];
        yield;
      }
    }
    // the pictures the ground is drawn with: the same pair again, or in flight the other one
    let pair = [near, over];
    if (load) {
      pair = spare ||= pair.map(t => t.clone());
      for (const t of pair) {
        t.needsUpdate = true;
        load(t);
        yield 'shown';
      }
    }
    scene.add(homes);
    const [garden, ruins] = yield* settle(n, e, homes);
    scene.add(trees);
    const live = [],
      dead = [],
      H = NEAR * 0.56,
      inn = (a, b) => Math.abs(a - n) < H && Math.abs(b - e) < H,
      local = TOWNS.filter(t => inn(...t.at));
    let r = seeded(77);
    const put = (a, b, h, s, v = r(), kind = 0) => {
      const die = r() < 0.45;
      if (
        !inn(a, b) ||
        !dryland(a, b, 12) ||
        local.some(t => Math.hypot(t.at[0] - a, t.at[1] - b) < (plan(t).core * 1.1 || reach(t) * 0.62))
      )
        return;
      const d = Math.abs(b - front(a));
      (s || d < 1100 * torn(a) + 150 ? (die ? dead : []) : live).push([a, b, h, v, kind]);
    };
    for (const w of WOODS) {
      const [a, b] = w.at;
      if (Math.abs(a - n) > H + w.l || Math.abs(b - e) > H + w.l) continue;
      r = dice(a, b);
      const c = Math.min(low ? 500 : 5200, (w.l * w.w) / 55);
      for (let i = 0; i < c; i++) {
        const t = r() * 6.3,
          q = Math.sqrt(r()),
          x = Math.cos(t) * q * w.l,
          y = Math.sin(t) * q * w.w;
        put(a + x * Math.sin(w.t) + y * Math.cos(w.t), b + x * Math.cos(w.t) - y * Math.sin(w.t), 9 + r() * 8, w.smashed);
        if (i % 128 === 0) yield;
      }
    }
    for (const p of ROADS) {
      r = dice(...p[0]);
      yield;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < L; s += low ? 60 : 26)
          for (const o of [-8, 8]) {
            const f = s / L;
            put(a[0] + (b[0] - a[0]) * f + ((b[1] - a[1]) / L) * o, a[1] + (b[1] - a[1]) * f - ((b[0] - a[0]) / L) * o, 13 + r() * 5);
          }
        if (i % 8 === 0) yield;
      }
    }
    for (const t of local) {
      r = dice(...t.at);
      yield;
      for (let i = 0; i < (low ? 12 : 34); i++) {
        const a = r() * 6.3,
          q = reach(t) * (0.5 + r() * 0.5);
        put(t.at[0] + Math.cos(a) * q, t.at[1] + Math.sin(a) * q, 6 + r() * 6);
      }
    }
    for (const q of garden.trees) if (inn(q[0], q[1])) live.push(q);
    yield;
    r = seeded(77);
    for (const [i, [a, b, h, v, kind]] of (banks ||= willows(low, seeded(131))).entries()) {
      put(a, b, h, false, v, kind);
      if (i % 128 === 0) yield;
    }
    for (const t of local) {
      if (Math.hypot(t.at[0] - n, t.at[1] - e) >= 5000) continue;
      yield;
      for (const [i, q] of hedges([t], reach, low, dice(t.at[1], t.at[0])).entries()) {
        if (inn(q[0], q[1]) && !taken(q[0], q[1], cover, [n, e])) live.push(q);
        if (i % 128 === 0) yield;
      }
    }
    yield;
    if (!low) {
      const bays = [];
      for (const o of [-60, 60, -150, 150])
        for (let q = Math.floor((n - 5200) / 9); q < (n + 5200) / 9; q++) {
          const f = k => front(k) + o + (noise(k / 225, o) - 0.5) * 26,
            a = q * 9,
            x = f(a),
            y = f(a + 9);
          if (Math.abs(x - e) > H || hash(q, o) < 0.22 * torn(a) || !dryland(a, x, 5)) continue;
          bays.push([a + 4.5, (x + y) / 2, Math.atan2(9, y - x), 9.4]);
        }
      yield* inst(trees, kit.wire.clone(), im.clone(), bays, (o, [a, b, t, L]) => {
        o.position.set(b, height(a, b), -a);
        o.rotation.y = t;
        o.scale.set(L, 1.25, 7);
      });
    }
    yield* nursery(low);
    const stands = [[], []];
    for (const [k, list] of [live, dead].entries())
      for (let i = 0; i < list.length; i++) {
        if (free(list[i])) stands[k].push(list[i]);
        if (i % 64 === 0) yield;
      }
    yield* forest(trees, inst, height, ...stands, low);
    const dug = yield* soil.digging(n);
    // All is ready: the new takes the place of the old between two pictures
    for (const g of [streets, grove, yard]) if (g && !low) load ? gone.push(g) && scene.remove(g) : empty(g);
    [streets, grove, yard, close, now, covered] = [homes, trees, garden, ruins, [n, e], cover];
    yard.userData.yard = true;
    scene.add(yard);
    jobs = [...jobs.filter(j => j.stay), ...next];
    at = [0, 0, false];
    fine = -1;
    half = next = null;
    if (load) {
      spare = [U.near.value, U.over.value];
      [U.near.value, U.over.value] = pair;
    } else U.near.value.needsUpdate = U.over.value.needsUpdate = true;
    U.box.value.set(e, n, NEAR);
    soil.focus(dug);
    verge?.forget();
    yield 'shown';
  }
  let banks = null;
  // Stops work that was begun in flight and is no longer wanted
  function drop() {
    if (half) for (const g of half) empty(g);
    half = next = work = null;
  }
  // While you fly, the ground is laid out again further on, a little for each picture, long before you come to the edge of it.
  // ahead: the way you are going, as metres north and east for each second. ms: how long it may take now
  let work = null,
    rest = 0;
  function follow(n, e, ahead, load, ms = 1.5) {
    if (low || !now) return;
    if (gone.length && ++rest > 20) {
      empty(gone.pop());
      rest = 0;
    }
    if (!work) {
      if (gone.length || Math.max(Math.abs(n - now[0]), Math.abs(e - now[1])) < 3500) return;
      const v = Math.hypot(...ahead) || 1,
        to = centre(n + (ahead[0] / v) * 2500, e + (ahead[1] / v) * 2500);
      if (known(...to)) return;
      work = laying(...to, load);
    }
    const t = performance.now();
    do {
      const { done, value } = work.next();
      if (done) return (work = null);
      if (value) return;
    } while (performance.now() - t < ms);
  }
  // Finer ground arrives after the houses are up and as you come down, so walk through everything that stands on it, a little each frame, and set it on the ground as it is now.
  // made: how many tiles have come in so far; nothing is done while that stays the same. True once all of it is done
  function refit(made, ms = 0.7) {
    if (at[0] === 0 && at[1] === 0) {
      if (made === fine) return true;
      fine = made;
    }
    const t0 = performance.now();
    for (; at[0] < jobs.length; at = [at[0] + 1, 0, false]) {
      const { I, list, put, yard: Y } = jobs[at[0]],
        a = Y ? Y.geometry.attributes.position : I.instanceMatrix,
        y = a.array,
        n = Y ? a.count : list.length;
      for (let i = at[1]; i < n; i++) {
        if (i % 64 === 0 && performance.now() - t0 > ms) {
          at[1] = i;
          if (at[2]) {
            a.addUpdateRange(at[2][0], at[2][1] - at[2][0] + 1);
            a.needsUpdate = true;
            at[2] = false;
          }
          return;
        }
        let o, h;
        if (Y) {
          o = i * 3 + 1;
          h = height(-y[o + 1], y[o - 1]) + Y.userData.lift;
        } else {
          put(O, list[i]);
          o = i * 16 + 13;
          h = O.position.y;
        }
        if (Math.abs(h - y[o]) > 0.04) {
          y[o] = h;
          if (!at[2]) at[2] = [o, o];
          at[2][1] = o;
        }
      }
      if (at[2]) {
        a.addUpdateRange(at[2][0], at[2][1] - at[2][0] + 1);
        a.needsUpdate = true;
      }
    }
    at = [0, 0, false];
    return true;
  }
  let last = [],
    key = '';
  return {
    laying,
    focus: (n, e) => whole(laying(n, e)),
    follow,
    at: () => now || [0, 0],
    refit,
    town,
    near: (n, e, made, up = 0, ms) => {
      close?.update(n, e, made);
      verge?.update(n, e, up, made, ms);
    },
    tall: () => {
      const k = [grove?.id, streets?.id].join();
      if (k !== key) {
        key = k;
        last = [grove, streets, sights];
      }
      return last;
    },
  };
}
