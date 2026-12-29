// Draws the country in country.js: painted ground, towns, woods, pit heaps and airfields. A coarse picture covers
// everything; a sharp one covers the part of the front you are fighting over, and moves when you ask it to.
import * as THREE from 'three';
import {
  hash,
  noise,
  SIZE,
  height,
  belt,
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
  beside,
  gap,
  norths,
  stretch,
  waste,
  dryland,
  seaward,
} from './country.js';
import { HASH } from './region.js';
import { canvas } from './models.js';
import { whole } from './pieces.js';
import { plan, reach, ruined } from './towns.js';
import { abroad, buildSoil } from './soil.js';
import { NEAR, dice, paint, pair as painted, seeded } from './painting.js';
import { forest, grown, nursery } from './trees.js';
import { ROOFED, roof } from './forest.js';
import { Verge, hedges, willows } from './verge.js';
import { landmarks } from './landmarks.js';
import { facing, weathered } from './wet.js';
import { yards } from './yards.js';
import { walls, roof as roofShape, wire, wallMap, roofMap } from './buildings.js';
import { house, ruin, churchRuin, ruinMaterial, ruinShadow, KINDS, Close } from './ruins.js';
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });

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
const planted = (n, e) => dryland(n, e, 12) && !(FL && seaward(n, e) > -150); // nothing grows on the beach
const dry = ([n, e]) => !RIVERS.some(r => within(n, e, r.bank, Math.max(r.w, 9) / 2 + 2) < Math.max(r.w, 9) / 2 + 2),
  free = q => offRails(q) && dry(q) && planted(q[0], q[1]);
// Asks the painter in the background for the sharp pictures of a place. got: his answer, once it is there. Null where there is no painter
let brush = null;
const asked = new Map();
function painter(n, e, px, small) {
  if (brush === null)
    try {
      brush = new Worker(new URL('./land-worker.js' + HASH, import.meta.url), { type: 'module' });
      brush.onmessage = ({ data }) => {
        const job = asked.get(data.id);
        asked.delete(data.id);
        if (job) job.got = data;
      };
      brush.onerror = () => {
        brush = false;
        for (const job of asked.values()) job.got = {};
      };
    } catch {
      brush = false;
    }
  if (!brush) return null;
  const id = Math.random(),
    job = { got: null };
  asked.set(id, job);
  brush.postMessage({ id, n, e, px, small });
  return job;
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
      for (const h of P.litter || [])
        broken[smashed.findIndex(q => q.harm === h.harm) + Math.floor(hash(h.id, 8) * (h.harm === 4 ? 3 : 2))].push({ ...h, close: false });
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
    spent = [],
    empty = group => {
      scene.remove(group);
      // a wood's materials are let go one wood later: the graphics card forgets a program with the last material that uses it, and the new wood needs the same ones
      if (group.userData.grove) for (const m of spent.splice(0)) m.dispose();
      group.traverse(o => {
        if (!o.isMesh) return;
        if (group === o.parent && group.userData.grove) {
          if (!o.geometry.userData.keep) o.geometry.dispose();
          spent.push(o.material);
        }
        if (group.userData.yard) o.geometry.dispose();
        o.dispose?.();
      });
    };
  // laying: the ground round a place, in pieces. The old ground stays as it is until all of the new is ready, and everything outside the towns' far blocks comes out alike in both, so the change does not show.
  // load: the renderer, given when this is done in flight. The pictures are then painted by land-worker.js and handed to the card in strips, into a pair of their own
  const STRIP = 64,
    // a picture on the card with nothing in it yet, like t
    blank = t => {
      const b = new THREE.Texture({ width: big, height: big });
      b.source.dataReady = false;
      b.colorSpace = t.colorSpace;
      b.anisotropy = t.anisotropy;
      b.flipY = false;
      b.needsUpdate = true;
      return b;
    },
    // near and over are filled from their canvases, or in strips like the others: rows then come lowest first and with their cover already multiplied in
    strips = (pair, on) => {
      if (pair[0] !== near) return;
      near.flipY = over.flipY = !on;
      over.premultiplyAlpha = !on;
    },
    lay = (load, t, rows, y) => {
      const strip = new THREE.DataTexture(rows, big, STRIP);
      t.generateMipmaps = y + STRIP >= big;
      load.copyTextureToTexture(strip, t, null, new THREE.Vector2(0, y));
    };
  let refused = false,
    half = null, // what is being built, to be cleared away if the work is dropped
    spare = null;
  function* laying(n0, e0, load) {
    const [n, e] = centre(n0, e0);
    if (known(n, e)) return;
    if (!load) drop();
    // little memory: the old goes first
    if (low) for (const g of [streets, grove, yard]) if (g) empty(g);
    // trees outside the ground that was laid out until now grow up over a few seconds, or whole rows would jump up in the distance
    if (load) grown.value.set(now[1], now[0], NEAR * 0.56, 0);
    else grown.value.w = 1;
    next = [];
    const homes = new THREE.Group(),
      trees = new THREE.Group();
    homes.userData.streets = trees.userData.grove = true;
    half = [homes, trees];
    let pair = [near, over],
      cover = null,
      dug = null;
    const job = load && painter(n, e, big, MASK);
    if (job) while (!job.got) yield 'shown';
    if (job?.got.near) {
      ({ cover, dug } = job.got);
      pair = spare ||= pair.map(blank);
      strips(pair, true);
      for (const [t, rows] of [
        [pair[0], job.got.near],
        [pair[1], job.got.over],
      ]) {
        load.initTexture(t);
        yield 'shown';
        for (let y = 0; y < big; y += STRIP) {
          lay(load, t, rows.subarray(y * big * 4, (y + STRIP) * big * 4), y);
          if ((y / STRIP) % 2) yield 'shown';
        }
      }
      job.got = {};
    } else {
      if (load) {
        drop();
        refused = true;
        return;
      } // no painter here: the land stays where it is, because painting it in the game would stop it
      yield* painted(top.getContext('2d'), sharp.getContext('2d'), n, e);
      yield;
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
      dug = yield* soil.digging(n, e);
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
      if (!inn(a, b) || !planted(a, b) || local.some(t => Math.hypot(t.at[0] - a, t.at[1] - b) < (plan(t).core * 1.1 || reach(t) * 0.62)))
        return;
      const d = belt(a, b);
      (s || d < 1100 * torn(a) + 150 || waste(a, b) > 0.3 ? (die ? dead : []) : live).push([a, b, h, v, kind]);
    };
    for (const w of WOODS) {
      const [a, b] = w.at;
      if (Math.abs(a - n) > H + w.l || Math.abs(b - e) > H + w.l) continue;
      r = dice(a, b);
      const c = Math.min(low ? 500 : ROOFED && !w.smashed ? 1500 : 5200, (w.l * w.w) / 55); // under a roof of crowns fewer are needed
      for (let i = 0; i < c; i++) {
        const t = r() * 6.3,
          q = Math.sqrt(r()),
          x = Math.cos(t) * q * w.l,
          y = Math.sin(t) * q * w.w;
        put(a + x * Math.sin(w.t) + y * Math.cos(w.t), b + x * Math.cos(w.t) - y * Math.sin(w.t), 9 + r() * 8, w.smashed);
        if (i % 128 === 0) yield;
      }
    }
    // Roads are planted in stretches of a few hundred metres, each its own way: an avenue, a row on one side, young trees, a few stragglers, nothing.
    // Trees along main roads are documented; which stretch had what is invented
    for (const p of ROADS) {
      r = dice(...p[0]);
      yield;
      let left = 0,
        kind,
        high,
        apart,
        thin,
        sides;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = r() * 10; s < L; s += apart, left -= apart) {
          if (left <= 0) {
            const c = r();
            left = 220 + r() * 640;
            high = 11.5 + r() * 3;
            [kind, apart, thin, sides] =
              c < 0.4
                ? [1, 13, 0.1, 3]
                : c < 0.55
                  ? [3, 10, 0.08, r() < 0.5 ? 1 : 2]
                  : c < 0.7
                    ? [1, 15, 0.16, 3]
                    : c < 0.85
                      ? [0, 24, 0.55, 3]
                      : [0, 40, 1, 3];
            if (c >= 0.55 && c < 0.7) high = 5 + r() * 2.5;
            if (low) apart *= 2.4;
          }
          for (const side of [1, 2]) {
            const o = (side === 1 ? -8 : 8) + (r() - 0.5) * 1.6,
              f = (s + (r() - 0.5) * apart * 0.3) / L,
              h = high * (0.72 + r() * 0.5),
              gone = r() < thin || !(sides & side),
              v = r();
            if (gone) r();
            else
              put(
                a[0] + (b[0] - a[0]) * f + ((b[1] - a[1]) / L) * o,
                a[1] + (b[1] - a[1]) * f - ((b[0] - a[0]) / L) * o,
                h,
                false,
                v,
                kind,
              );
          }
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
      for (const [i, q] of (yield* hedges([t], reach, low, dice(t.at[1], t.at[0]))).entries()) {
        if (inn(q[0], q[1]) && !taken(q[0], q[1], cover, [n, e])) live.push(q);
        if (i % 128 === 0) yield;
      }
    }
    yield;
    if (!low) {
      const bays = [];
      for (const o of [-60, 60, -150, 150])
        for (let q = Math.floor(stretch(n - 5200) / 9); q < stretch(n + 5200) / 9; q++) {
          const f = k => beside(norths(k), o + (noise(k / 225, o) - 0.5) * 26),
            [a, x] = f(q * 9),
            [b, y] = f(q * 9 + 9);
          if (Math.abs(x - e) > H || hash(q, o) < 0.22 * torn(a) || !dryland(a, x, 5)) continue;
          bays.push([(a + b) / 2, (x + y) / 2, Math.atan2(b - a, y - x), 9.4]);
        }
      yield* inst(trees, kit.wire.clone(), im.clone(), bays, (o, [a, b, t, L]) => {
        o.position.set(b, height(a, b), -a);
        o.rotation.y = t;
        o.scale.set(L, 1.25, 7);
      });
    }
    if (ROOFED) {
      // The crowns part over a road, a railway and water. (taken() is no help: the painting of the wood itself counts as something in the way)
      const lanes = new Set(),
        lane = (a, b) => Math.round(a / 12) * 8192 + Math.round(b / 12);
      for (const p of [...ROADS, ...RAILS]) {
        for (let i = 1; i < p.length; i++) {
          const [a, b] = [p[i - 1], p[i]],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let s = 0; s < L; s += 6) {
            const x = a[0] + ((b[0] - a[0]) * s) / L,
              y = a[1] + ((b[1] - a[1]) * s) / L;
            if (inn(x, y)) lanes.add(lane(x, y));
          }
        }
        yield;
      }
      trees.add(
        yield* roof(
          n,
          e,
          H,
          (a, b) => {
            for (const u of [-12, 0, 12]) for (const v of [-12, 0, 12]) if (lanes.has(lane(a + u, b + v))) return false;
            return (
              planted(a, b) &&
              dry([a, b]) &&
              belt(a, b) > 700 * torn(a) + 150 &&
              waste(a, b) < 0.3 &&
              !local.some(t => Math.hypot(t.at[0] - a, t.at[1] - b) < reach(t) * 0.75)
            );
          },
          low,
        ),
      );
    }
    yield* nursery(low);
    const stands = [[], []];
    for (const [k, list] of [live, dead].entries())
      for (let i = 0; i < list.length; i++) {
        if (free(list[i])) stands[k].push(list[i]);
        if (i % 64 === 0) yield;
      }
    yield* forest(trees, inst, height, ...stands, low, grown);
    // All is ready: the new takes the place of the old between two pictures
    for (const g of [streets, grove, yard]) if (g && !low) load ? gone.push(g) && scene.remove(g) : empty(g);
    [streets, grove, yard, close, now, covered] = [homes, trees, garden, ruins, [n, e], cover];
    yard.userData.yard = true;
    scene.add(yard);
    jobs = [...jobs.filter(j => j.stay), ...next];
    at = [0, 0, false];
    fine = -1;
    half = next = null;
    const was = [U.near.value, U.over.value];
    [U.near.value, U.over.value] = pair;
    if (!load) {
      strips(pair, false);
      for (const t of pair) t.needsUpdate = true;
    }
    // the pictures no longer shown are kept for the next time: room on the card for new ones cannot be had without a stop
    if (was[0] !== pair[0]) spare = was;
    U.box.value.set(e, n, NEAR);
    soil.focus(dug);
    verge?.forget();
    yield 'shown';
  }
  let banks = null,
    begun = null;
  // Laying on the ground may be done in pieces. When somebody asks for other ground halfway, what was begun is finished first
  const begin = (n, e) => {
    if (begun) whole(begun);
    return (begun = laying(n, e));
  };
  // Stops work that was begun in flight and is no longer wanted
  function drop() {
    if (half) for (const g of half) empty(g);
    grown.value.w = 1;
    half = next = work = null;
  }
  // While you fly, the ground is laid out again further on, a little for each picture, long before you come to the edge of it.
  // ahead: the way you are going, as metres north and east for each second. ms: how long it may take now
  let work = null,
    rest = 0;
  function follow(n, e, ahead, load, ms = 1.5) {
    if (low || refused || !now) return;
    if (gone.length && ++rest > 20) {
      empty(gone.pop());
      rest = 0;
    }
    if (!work) {
      const g = grown.value;
      if (g.w < 1) g.w = Math.min(1, g.w + 1 / 300);
      if (g.w < 1 || gone.length || Math.max(Math.abs(n - now[0]), Math.abs(e - now[1])) < 3500) return;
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
    // A scrap of the ground of Flanders, never shown: only to have its graphics program built before that front is loaded
    abroad: async line => {
      const g = new THREE.PlaneGeometry(1, 1);
      g.setAttribute('mark', new THREE.BufferAttribute(new Float32Array(4), 1));
      const o = new THREE.Mesh(g, soil.dress(new THREE.MeshStandardMaterial({ map: far, roughness: 1 }), U, {}, await abroad(line)));
      o.receiveShadow = true;
      return o;
    },
    laying: begin,
    // Takes the room for the pictures that will be needed in flight, before the flight begins. load: the renderer
    room: load => {
      if (low || spare) return;
      spare = [near, over].map(blank);
      for (const t of spare) {
        load.initTexture(t);
        lay(load, t, new Uint8Array(big * STRIP * 4), 0); // the first strip is what makes the card clear all of it
      }
    },
    focus: (n, e) => whole(begin(n, e)),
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
