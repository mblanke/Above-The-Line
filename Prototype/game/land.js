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
} from './country.js';
import { canvas } from './models.js';
import { plan, reach, ruined } from './towns.js';
import { landmarks } from './landmarks.js';
import { yards } from './yards.js';
import { walls, roof as roofShape, shell, wire, wallMap, roofMap } from './buildings.js';
const NEAR = 15000,
  seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647,
  mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o });
const COLS = [
  '#6f7549',
  '#7d7c50',
  '#8b8260',
  '#666f45',
  '#7c6d50',
  '#6b5a43',
  '#5e6a42',
  '#958b68',
  '#75694b',
  '#6a7147',
  '#77624a',
  '#84835a',
  '#8d7f5f',
  '#5a6340',
];

// Every patch of field comes from its place on the ground, so the sharp and coarse pictures agree
function paint(g, px, cn, ce, size, fine) {
  const k = px / size,
    X = e => (e - ce + size / 2) * k,
    Y = n => (cn + size / 2 - n) * k,
    n0 = cn - size / 2,
    e0 = ce - size / 2,
    F = 470;
  g.fillStyle = '#74764c';
  g.fillRect(0, 0, px, px);
  // open-field country: blocks with shared corners, each cut into long narrow strips, no hedges
  const corner = (i, j) => [(j + (hash(i, j) - 0.5) * 0.62) * F, (i + (hash(j, i + 40) - 0.5) * 0.62) * F],
    mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let j = Math.floor(n0 / F) - 1; j <= (n0 + size) / F + 1; j++)
    for (let i = Math.floor(e0 / F) - 1; i <= (e0 + size) / F + 1; i++) {
      const A = corner(i, j),
        B = corner(i + 1, j),
        C = corner(i + 1, j + 1),
        D = corner(i, j + 1),
        turn = noise(i / 3.3 + 20, j / 3.3) > 0.5,
        m = 3 + Math.floor(hash(i + 7, j) * hash(j, i + 3) * 13),
        [a, b, c, d] = turn ? [A, B, C, D] : [B, C, D, A];
      let t = 0;
      for (let q = 0; q < m; q++) {
        const u = q === m - 1 ? 1 : t + ((1 - t) / (m - q)) * (0.55 + hash(i * 17 + q, j) * 0.9),
          P = [mixp(a, b, t), mixp(a, b, u), mixp(d, c, u), mixp(d, c, t)];
        g.fillStyle = COLS[Math.floor(hash(i * 13 + q, j * 7 + 5) * COLS.length)];
        g.beginPath();
        P.forEach(([n, e], z) => (z ? g.lineTo(X(e), Y(n)) : g.moveTo(X(e), Y(n))));
        g.closePath();
        g.fill();
        g.strokeStyle = g.fillStyle;
        g.lineWidth = 1;
        g.stroke();
        if (fine) {
          const w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]),
            z = Math.floor(w / 7);
          g.strokeStyle = hash(i + q, j) < 0.5 ? 'rgba(40,34,20,.13)' : 'rgba(210,200,160,.09)';
          g.lineWidth = 2 * k;
          g.beginPath();
          for (let v = 1; v < z; v++) {
            const [x, y] = [mixp(P[0], P[1], v / z), mixp(P[3], P[2], v / z)];
            g.moveTo(X(x[1]), Y(x[0]));
            g.lineTo(X(y[1]), Y(y[0]));
          }
          g.stroke();
          g.strokeStyle = 'rgba(150,146,104,.55)';
          g.lineWidth = 2.4 * k;
          g.beginPath();
          g.moveTo(X(P[1][1]), Y(P[1][0]));
          g.lineTo(X(P[2][1]), Y(P[2][0]));
          g.stroke();
        }
        t = u;
      }
    }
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
  }
  for (const t of TOWNS) {
    const near = TOWNS.filter(q => q !== t)
      .map(q => [Math.hypot(q.at[0] - t.at[0], q.at[1] - t.at[1]), q])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    for (const [, q] of near) line(bend([t.at, q.at]), 5, '#a89e80', 0.8);
  }
  for (const p of ROADS) {
    line(p, 13, '#687048', 0.6);
    line(p, 8, '#c4bca2');
  }
  for (const p of RAILS) {
    line(p, 12, '#6a6157');
    if (fine) line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
  }
  const r = seeded(977);
  for (const w of WOODS) {
    const [n, e] = w.at;
    if (Math.abs(n - cn) > size / 2 + w.l || Math.abs(e - ce) > size / 2 + w.l) continue;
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
    g.fillStyle = '#7f8658';
    g.fillRect(X(f[1] - 420), Y(f[0] + 300), 840 * k, 600 * k);
  }
  // the shelled ground, wide on Vimy and narrow where the line is only weeks old
  const N = [];
  for (let n = Math.max(n0 - 200, -SIZE / 2); n <= Math.min(n0 + size + 200, SIZE / 2); n += fine ? 25 : 60) N.push(n);
  for (const [w, a] of [
    [1900, 0.16],
    [1500, 0.22],
    [1100, 0.32],
    [750, 0.45],
    [430, 0.6],
  ])
    for (let i = 1; i < N.length; i++) {
      const m = torn(N[i]),
        W = w * (0.25 + 0.75 * m) * (0.8 + 0.4 * noise(N[i] / 600, w));
      g.fillStyle = '#6f6554';
      g.globalAlpha = a * (0.4 + 0.6 * m);
      const h = Math.ceil((N[1] - N[0]) * k) + (fine ? 0 : 1);
      g.fillRect(X(front(N[i]) - W / 2), Y(N[i]), W * k, h);
    }
  g.globalAlpha = 1;
  if (fine)
    for (let i = Math.floor(n0 / PIT) - 1; i < (n0 + size) / PIT + 1; i++) {
      const c = front(i * PIT),
        W = 2300;
      for (let j = Math.floor(Math.max(e0, c - W) / PIT); j < Math.min(e0 + size, c + W) / PIT; j++) {
        const q = pit(i, j);
        if (!q) continue;
        const R = q.r * k + 0.3,
          x = X(q.e),
          y = Y(q.n);
        g.fillStyle = 'rgba(190,182,162,.4)';
        g.beginPath();
        g.arc(x, y, R * 1.45, 0, 7);
        g.fill();
        g.fillStyle = q.wet && q.r > 2.4 ? 'rgba(92,104,100,.9)' : 'rgba(70,58,42,.62)';
        g.beginPath();
        g.arc(x, y, R * 0.8, 0, 7);
        g.fill();
      }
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
  }
  if (fine) for (let c = Math.floor((n0 - 700) / 230); c < (n0 + size + 700) / 230; c++) dig(sap(c), 0.8);
  for (const t of rear)
    for (const q of t.lines) {
      line(q, t.wide ? 40 : 14, '#6f6248', 0.3);
      dig(q, fine ? 1 : 0.6);
    }
  for (const r of RIVERS) line(r.water, Math.max(r.w, fine ? 9 : 16), '#75858a');
  for (const p of ROADS) line(p, 6, '#c4bca2');
  if (fine)
    for (const p of RAILS) {
      line(p, 9, '#6a6157');
      line(p, 3, '#38322c', 1, [4 * k, 5 * k]);
    } // water over the diggings, bridges over the water
}

// April trees: bare branches and a haze of twigs, drawn once in four kinds and stood up as two crossed pictures
const treeMap = () =>
  canvas(1024, 512, g => {
    const r = seeded(41),
      kinds = 4,
      W = 256,
      H = 512;
    for (let k = 0; k < kinds; k++) {
      const tall = k === 3,
        limb = (x, y, a, L, w, d) => {
          const X = x + Math.sin(a) * L,
            Y = y - Math.cos(a) * L;
          g.strokeStyle = d < 2 ? '#4a4034' : `rgba(${(88 + r() * 26) | 0},${(78 + r() * 22) | 0},${(58 + r() * 16) | 0},1)`;
          g.lineWidth = w;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo((x + X) / 2 + (r() - 0.5) * L * 0.2, (y + Y) / 2, X, Y);
          g.stroke();
          if (d > 6 || w < 0.7) return;
          const n = d < 1 ? 3 : 2 + (r() < 0.5);
          for (let i = 0; i < n; i++)
            limb(
              x + (X - x) * (i ? 0.55 + r() * 0.45 : 1),
              y + (Y - y) * (i ? 0.55 + r() * 0.45 : 1),
              a + (i ? (r() < 0.5 ? -1 : 1) : r() - 0.5) * (tall ? 0.14 + r() * 0.26 : 0.3 + r() * 0.5),
              L * (0.68 + r() * 0.16),
              w * 0.66,
              d + 1,
            );
        };
      g.save();
      g.beginPath();
      g.rect(k * W, 0, W, H);
      g.clip();
      const cx = k * W + W / 2;
      for (let i = 0; i < 1500; i++) {
        const a = r() * 6.3,
          q = Math.sqrt(r()),
          rx = tall ? 46 : 104,
          ry = tall ? 205 : 150,
          x = cx + Math.cos(a) * q * rx,
          y = (tall ? 235 : 185) + Math.sin(a) * q * ry,
          l = 5 + r() * 9;
        g.strokeStyle =
          r() < 0.3 ? 'rgba(112,116,62,.8)' : `rgba(${(98 + r() * 30) | 0},${(88 + r() * 24) | 0},${(64 + r() * 18) | 0},.75)`;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (x - cx) * 0.05 + (r() - 0.5) * l, y - l);
        g.stroke();
      }
      limb(cx, H, (r() - 0.5) * 0.05, tall ? 125 : 112, tall ? 10 : 15, 0);
      if (tall) for (let y = 380; y > 60; y -= 26) for (const q of [-1, 1]) limb(cx, y, q * (0.25 + r() * 0.2), 40, 3.4, 3);
      g.restore();
    }
  });
function treeShape(k) {
  const g = new THREE.BufferGeometry(),
    P = [],
    U = [],
    N = [],
    w = k === 3 ? 0.19 : 0.42,
    u0 = k / 4 + 0.004,
    u1 = (k + 1) / 4 - 0.004;
  for (const [x, z] of [
    [1, 0],
    [0, 1],
  ]) {
    P.push(-w * x, -0.5, -w * z, w * x, -0.5, w * z, w * x, 0.5, w * z, -w * x, -0.5, -w * z, w * x, 0.5, w * z, -w * x, 0.5, -w * z);
    U.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    for (const y of [0.2, 0.2, 1, 0.2, 1, 1]) N.push(0, y, 0);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

export function buildLand(scene, low, stream) {
  const big = low ? 2048 : 4096,
    far = canvas(big, big, c => paint(c, big, 0, 0, SIZE, false)),
    sharp = document.createElement('canvas');
  sharp.width = sharp.height = big;
  const near = new THREE.CanvasTexture(sharp);
  near.colorSpace = THREE.SRGBColorSpace;
  near.anisotropy = 12;
  far.anisotropy = 12;
  const grain = canvas(256, 256, c => {
    const r = seeded(5);
    c.fillStyle = '#9a9a9a';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = (110 + r() * 80) | 0;
      c.fillStyle = `rgba(${v},${v},${v},.5)`;
      c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.colorSpace = THREE.NoColorSpace;
  const U = { grain: { value: grain }, near: { value: near }, box: { value: new THREE.Vector3(0, 0, NEAR) } },
    m = new THREE.MeshStandardMaterial({ map: far, roughness: 1 });
  // Where the shelled ground lies: the line's position and width, by distance north
  const LN = 1024,
    lineData = new Float32Array(LN * 4);
  for (let i = 0; i < LN; i++) {
    const q = (i / (LN - 1) - 0.5) * SIZE;
    lineData[i * 4] = front(q);
    lineData[i * 4 + 1] = torn(q);
  }
  const lineMap = new THREE.DataTexture(lineData, LN, 1, THREE.RGBAFormat, THREE.FloatType);
  lineMap.needsUpdate = true;
  // Towns and later suburbs, where the photo's own streets would show beside the game's houses: there the painted ground takes over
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
  built.colorSpace = THREE.NoColorSpace;
  U.built = { value: built };
  const pic = stream.photo,
    none = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  none.needsUpdate = true;
  Object.assign(U, {
    lineMap: { value: lineMap },
    photoAll: { value: none },
    photoBox: { value: new THREE.Vector4(...(pic || [0, 0, 0, 0])) },
    photoOn: { value: 0 },
  });
  if (pic)
    new THREE.TextureLoader().load(stream.base + 'photo/all.jpg', t => {
      t.anisotropy = 12;
      U.photoAll.value = t;
      U.photoOn.value = 1;
    });
  far.wrapS = far.wrapT = THREE.MirroredRepeatWrapping;
  const fit = own => s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader =
      'attribute float mark; varying float vMark; varying float vUp; varying float vLow;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n if (dot(objectNormal, objectNormal) < 1e-6) objectNormal = vec3(0., 1., 0.);',
        )
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\n vec4 onMap = modelMatrix * vec4(position, 1.); vUp = normal.y / max(length(normal), 1e-4); vLow = position.y; vMark = mark; vMapUv = vec2(onMap.x, -onMap.z) / ${SIZE.toFixed(1)} + .5;`,
        );
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        'varying float vMark; varying float vUp; varying float vLow; uniform sampler2D built, lineMap, photoAll, photoTile; uniform vec4 photoBox, tileBox; uniform float photoOn; uniform sampler2D grain, near; uniform vec3 box;\nfloat hs(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }\n// Height in metres of the loose surface: clods, tufts and ruts. Each layer is turned, so no grid shows, and goes once it is finer than a pixel\nfloat rough(vec2 p, float px) { float h = 0., w = 2.9, a = .17; for (int i = 0; i < 5; i++) { h += (ns(p / w) - .5) * a * smoothstep(w * .5, w * .15, px); p = mat2(.8, .6, -.6, .8) * p + 17.3; w *= .47; a *= .52; } return h; }\nfloat wet = 0.;\nvoid main() {',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
    if (wet > 0.) { vec2 wp = (vMapUv - .5) * ${SIZE.toFixed(1)}; float a = ns(wp / 2.3) + ns(wp.yx / 5.1) * .6, b = ns(wp.yx / 2.1 + 9.) + ns(wp / 4.7) * .6; normal = normalize(mix(normal, (viewMatrix * vec4((a - .8) * .035, 1., (b - .8) * .035, 0.)).xyz, wet)); }          // ripples
    { float away = smoothstep(420., 40., length(vViewPosition)) * (1. - wet * .93); if (away > 0.) { vec2 gp = (vMapUv - .5) * ${SIZE.toFixed(1)}; float px = sqrt(length(dFdx(gp)) * length(dFdy(gp))), h0 = rough(gp, px), hx = rough(gp + vec2(.07, 0.), px), hy = rough(gp + vec2(0., .07), px); normal = normalize(normal - (viewMatrix * vec4(hx - h0, 0., -(hy - h0), 0.)).xyz / .07 * away); } }`,
      )
      .replace(
        '#include <map_fragment>',
        `
    vec2 at = (vMapUv - .5) * ${SIZE.toFixed(1)}, q = (at - box.xy) / box.z + .5; vec4 wide = texture2D(map, vMapUv), fine = texture2D(near, q); vec2 lim = min(q, 1. - q);
    diffuseColor *= mix(wide, fine, smoothstep(0., .04, min(lim.x, lim.y))); wet = smoothstep(.015, .045, diffuseColor.b - diffuseColor.r);         // only the painted rivers are bluer than red

    if (photoOn > .5 && at.x > photoBox.x && at.x < photoBox.y && at.y > photoBox.z && at.y < photoBox.w) {        // the old air photo, tinted for April
      vec2 pa = vec2((at.x - photoBox.x) / (photoBox.y - photoBox.x), (at.y - photoBox.z) / (photoBox.w - photoBox.z)), pt = (at - tileBox.xy) / tileBox.z; float v = tileBox.z > 0. ? texture2D(photoTile, pt).r : texture2D(photoAll, pa).r;
      float crop = ns(at / 260.) * .6 + ns(at / 90.) * .4; vec3 lo = vec3(.05, .058, .028), mid = mix(vec3(.17, .125, .075), vec3(.095, .125, .045), smoothstep(.35, .6, crop)), hi = mix(vec3(.42, .37, .25), vec3(.3, .33, .17), smoothstep(.4, .65, crop)); vec3 tint = v < .46 ? mix(lo, mid, smoothstep(.12, .46, v)) : mix(mid, hi, smoothstep(.46, .85, v));
      vec4 fl = texture2D(lineMap, vec2(at.y / ${SIZE.toFixed(1)} + .5, .5)); float mud = 1. - smoothstep(.35, 1.05, abs(at.x - fl.r) / (1150. * (.25 + .75 * fl.g))); vec2 edge = min(pa, 1. - pa); diffuseColor.rgb = mix(diffuseColor.rgb, tint, (1. - mud * .9) * (1. - texture2D(built, vMapUv).r * .85) * smoothstep(0., .02, min(edge.x, edge.y)) * .94 * (1. - wet));
    }
    { float pool = smoothstep(.86, .97, -vMark), mud = smoothstep(.12, .5, -vMark), up = smoothstep(.06, .62, vMark), lime = smoothstep(.42, .78, ns(at / 27.) * .45 + ns(at / 240. + 7.) * .55) * smoothstep(9800., 7600., at.y);          // what the digging left: chalk or brown earth thrown up, mud trodden down, water
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.19, .135, .085), vec3(.47, .43, .35), lime), up * .62); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.075, .055, .036), vec3(.2, .185, .15), lime * .6), mud * .8 * (1. - pool)); wet = max(wet, pool); }
    float gr = (texture2D(grain, at / 9.).r + texture2D(grain, mat2(.8, .6, -.6, .8) * at / 5.3 + .37).r) * .15 + texture2D(grain, at / 47.).r * .3 + texture2D(grain, at / 390.).r * .4; diffuseColor.rgb *= .1 + gr * 1.5;
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * vec3(1.03, 1., .92), diffuseColor.rgb, .62) * 1.12;
    { float px = sqrt(length(dFdx(at)) * length(dFdy(at))), d = 0.; vec2 q2 = at; float w = 3.4; for (int i = 0; i < 4; i++) { d += (ns(q2 / w) - .5) * smoothstep(w * .55, w * .18, px); q2 = mat2(.8, .6, -.6, .8) * q2 + 31.7; w *= .5; } diffuseColor.rgb *= 1. + d * .42 * (1. - wet); }          // leaves, clods and stones, each size gone once it is finer than a pixel
    float cut = smoothstep(.93, .72, vUp); if (cut > .01) { float chalk = ns(at / 5.) * .5 + ns(at / 31.) * .5; float coal = smoothstep(9200., 10600., at.y); diffuseColor.rgb = mix(diffuseColor.rgb, mix(mix(vec3(.17, .125, .08), vec3(.5, .47, .4), smoothstep(.3, .75, chalk)), vec3(.07, .063, .058) * (.7 + chalk * .7), coal) * (.5 + gr), cut * .85); }        // turned earth and chalk on steep cuts
    float close = smoothstep(700., 60., length(vViewPosition)); if (close > .01) { float px = sqrt(length(dFdx(at)) * length(dFdy(at))), clod = rough(at, px) * 5.; diffuseColor.rgb *= 1. + clamp(clod, -.45, .45) * close * (1. - wet); float tuft = smoothstep(.52, .72, ns(mat2(.6, .8, -.8, .6) * at / 1.9) * .6 + ns(at / 7.3) * .4) * close * smoothstep(1.2, .3, px) * smoothstep(.8, .95, vUp); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .15, .055) * (.7 + gr), tuft * .28 * (1. - wet)); }
    float damp = ns(at / 210.) * .6 + ns(at / 53.) * .4; diffuseColor.rgb *= .84 + damp * .32; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, .98, .86), ns(at / 900.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .1, .1), wet);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .16, wet);');
  };
  m.onBeforeCompile = fit({ photoTile: { value: none }, tileBox: { value: new THREE.Vector3() } });
  stream.material = m;
  scene.add(stream.group);
  stream.pictured = (tex, west, south, size) => {
    const q = new THREE.MeshStandardMaterial({ map: far, roughness: 1 });
    q.onBeforeCompile = fit({ photoTile: { value: tex }, tileBox: { value: new THREE.Vector3(west, south, size) } });
    q.customProgramCacheKey = () => 'ground';
    return q;
  };
  m.customProgramCacheKey = () => 'ground';
  let jobs = [],
    at = [0, 0, false],
    fine = -1;
  const O = new THREE.Object3D(),
    inst = (home, geom, material, list, put, tint) => {
      const I = new THREE.InstancedMesh(geom, material, list.length),
        c = new THREE.Color();
      list.forEach((t, i) => {
        O.rotation.set(0, 0, 0);
        put(O, t);
        O.updateMatrix();
        I.setMatrixAt(i, O.matrix);
        if (tint) I.setColorAt(i, tint(c, t, i));
      });
      home.add(I);
      jobs.push({ I, list, put, stay: home === scene });
      return I;
    };
  const wall = new THREE.BoxGeometry(1, 1, 1);
  // pit heaps, winding towers, airfields
  inst(scene, new THREE.ConeGeometry(1, 1, 18), mat(0x38342f), stream.measured ? [] : HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e, height(n, e) + h / 2 - 1, -n);
    o.scale.set(h * 1.75, h, h * 1.75);
  });
  inst(scene, wall, mat(0x4b423a), HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e + h * 2.4, height(n, e) + 11, -n);
    o.scale.set(5, 24, 5);
  });
  inst(scene, wall, mat(0x8d5b45), HEAPS, (o, { at: [n, e], h }) => {
    o.position.set(e + h * 2.4 + 18, height(n, e) + 5, -n + 6);
    o.scale.set(26, 11, 16);
  });
  // Airfields: canvas hangars open towards the grass, huts behind them, and a windsock. Their layout is invented; the fields are in their real places
  const spots = Object.entries(FIELDS),
    row = (n, f) => spots.flatMap(([k, [a, b]]) => Array.from({ length: n }, (_, i) => [...f(a, b, i), k])),
    cloth = (c, t) => c.set(t[2] === 'filescamp' ? 0xb9a67c : 0x9c9a80).multiplyScalar(0.9 + hash(t[1], 3) * 0.2),
    stands =
      (y, sx, sy, sz) =>
      (o, [n, e]) => {
        o.position.set(e, height(n, e) + y, -n);
        o.scale.set(sx, sy, sz);
      };
  {
    const half = [
        [-9.5, -1],
        [-9.5, 3.2],
        [-8, 4.6],
        [-4.4, 6.3],
        [0, 7],
      ],
      arch = [
        ...half,
        ...half
          .slice(0, 4)
          .reverse()
          .map(([x, y]) => [-x, y]),
      ],
      P = [],
      quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 1; i < arch.length; i++)
      for (let q = 0; q < 5; q++) {
        const [a, b] = [arch[i - 1], arch[i]],
          z0 = 13 - q * 5.2,
          z1 = z0 - 5.2;
        quad([...a, z0], [...b, z0], [...b, z1], [...a, z1]);
      }
    for (let i = 1; i < arch.length - 1; i++) P.push(...arch[0], -13, ...arch[i], -13, ...arch[i + 1], -13);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    inst(
      scene,
      g,
      mat(0xffffff, { side: THREE.DoubleSide }),
      row(5, (n, e, i) => [n + 212, e - 160 + i * 42]),
      stands(0, 1, 1, 1),
      cloth,
    );
  }
  inst(
    scene,
    wall,
    mat(0x5f4c38),
    row(4, (n, e, i) => [n + 252, e - 120 + i * 30]),
    stands(1.3, 16, 2.8, 5),
  );
  {
    const a = [-8.4, 2.6, 2.9],
      b = [8.4, 2.6, 2.9],
      c = [8.4, 4.6, 0],
      d = [-8.4, 4.6, 0],
      e = [-8.4, 2.6, -2.9],
      f = [8.4, 2.6, -2.9],
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, f, e, d, f, d, c, e, a, d, b, f, c].flat(), 3));
    g.computeVertexNormals();
    inst(
      scene,
      g,
      mat(0x3f4140),
      row(4, (n, e, i) => [n + 252, e - 120 + i * 30]),
      stands(0, 1, 1, 1),
    );
  }
  inst(
    scene,
    new THREE.CylinderGeometry(0.06, 0.09, 9, 6),
    mat(0xd9d2c0),
    row(1, (n, e) => [n + 178, e + 70]),
    stands(4.5, 1, 1, 1),
  );
  {
    const c = new THREE.CylinderGeometry(0.28, 0.5, 3.4, 10, 1, true);
    c.rotateZ(Math.PI / 2 + 0.35);
    c.translate(1.7, 0, 0);
    inst(
      scene,
      c,
      mat(0xc9552f, { side: THREE.DoubleSide }),
      row(1, (n, e) => [n + 178, e + 70]),
      stands(8.2, 1, 1, 1),
    );
  }
  // Towns: every house, barn and church within 9 km; beyond that one block for every few houses, which is all you can see
  const kit = { wall: walls(), roof: roofShape(!low), barnRoof: roofShape(false), shells: [1, 2, 3].map(shell), wire: wire() },
    wm = mat(0xffffff, { map: wallMap() }),
    rm = mat(0xffffff, { map: roofMap(), roughness: 0.8 }),
    sm = mat(0xffffff, { map: wm.map, side: THREE.DoubleSide }),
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
  const BRICK = [0xb98a72, 0xc9b79a, 0xd6cbb4, 0xa9775f, 0xc2a07f, 0xb39279],
    TILE = [0x86503e, 0x5f5a57, 0x8f5a46, 0x784636, 0x545150, 0x6a5a50],
    THATCH = [0x7d7055, 0x7c4c3b, 0x6d6149],
    RUIN = [0xa7947e, 0x9b8068, 0xb3a893],
    from = c => (k, t, i) => k.set(c[Math.floor(hash((t.id ?? i) * 1.7, 4.4) * c.length)]);
  let streets = null,
    yard = null;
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
  function settle(n, e) {
    if (streets) {
      scene.remove(streets);
      streets.traverse(o => o.isInstancedMesh && o.dispose());
    }
    streets = new THREE.Group();
    scene.add(streets);
    const whole = [],
      barns = [],
      broken = [[], [], []],
      far = [],
      nave = [],
      tower = [],
      stump = [];
    const reachFar = low ? 4500 : 9000;
    for (const t of TOWNS) {
      const P = plan(t),
        d = Math.hypot(t.at[0] - n, t.at[1] - e),
        c = { ...P.church, n: P.church.at[0], e: P.church.at[1] },
        b = c.big;
      if (!c.hidden) (P.hurt > 0.3 ? stump : tower).push(c);
      if (P.hurt <= 0.3 && !c.hidden) nave.push({ ...c, long: 26 * b, deep: 11 * b, tall: 8 * b, id: t.at[0] });
      if (d > reachFar) {
        P.homes.forEach((h, i) => {
          if (i % 3 === 0) far.push({ ...h, long: h.long * 1.7, hurt: h.hurt });
        });
        continue;
      }
      for (const h of P.homes) h.hurt ? broken[Math.floor(hash(h.id, 8) * 3)].push(h) : (h.barn ? barns : whole).push(h);
    }
    inst(streets, kit.wall, wm, whole, stand, from(BRICK));
    inst(streets, kit.roof, rm, whole, stand, from(TILE));
    inst(streets, kit.wall, wm, barns, stand, from(BRICK));
    inst(streets, kit.barnRoof, rm, barns, stand, from(THATCH));
    inst(streets, kit.wall, wm, far, stand, from(BRICK));
    inst(streets, kit.barnRoof, rm, far, stand, from(TILE));
    broken.forEach((l, i) => inst(streets, kit.shells[i], sm, l, stand, from(RUIN)));
    for (const I of streets.children) if (I.material === wm || I.material === rm) I.customDepthMaterial = dark;
    if (yard) {
      scene.remove(yard);
      yard.children.forEach(o => o.geometry.dispose());
    }
    yard = yards(
      TOWNS.filter(t => Math.hypot(t.at[0] - n, t.at[1] - e) < (low ? 3500 : 7000)),
      plan,
      !low,
      wetAt,
    );
    scene.add(yard);
    for (const o of yard.children) jobs.push({ yard: o });
    // churches: nave, tower and slate spire; near the lines only a stump is left
    inst(streets, kit.wall, wm, nave, stand, from([0xb8aa90, 0xa8957a]));
    inst(streets, kit.barnRoof, rm, nave, stand, from([0x5a5653]));
    const on = (o, c, w, h, y) => {
      const b = c.big,
        q = 16 * b;
      o.position.set(c.e + Math.cos(c.turn) * q, height(c.n, c.e) + y * b, -c.n - Math.sin(c.turn) * q);
      o.rotation.set(0, c.turn, 0);
      o.scale.set(w * b, h * b, w * b);
    };
    inst(streets, wall, mat(0xffffff), tower, (o, c) => on(o, c, 7.5, 24, 10), from([0xb8aa90, 0xa8957a]));
    inst(streets, spire, mat(0x55524f), tower, (o, c) => on(o, c, 8, 17, 30.4));
    inst(
      streets,
      kit.shells[1],
      sm,
      stump,
      (o, c) => {
        on(o, c, 10, 13, 0);
      },
      from(RUIN),
    );
  }
  const sights = landmarks();
  scene.add(sights);
  const spire = new THREE.CylinderGeometry(0.001, 0.72, 1, 4);
  spire.rotateY(Math.PI / 4);
  // trees, for the sharp part only
  const bark = new THREE.MeshStandardMaterial({
    map: treeMap(),
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 1,
    alphaToCoverage: true,
  });
  const upright = m => {
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      );
    };
    return m;
  };
  let grove = null,
    now = null;
  function focus(n, e) {
    e = Math.max(-SIZE / 2 + NEAR / 2, Math.min(SIZE / 2 - NEAR / 2, e));
    if (now && Math.hypot(n - now[0], e - now[1]) < 2500) return;
    now = [n, e];
    jobs = jobs.filter(j => j.stay);
    at = [0, 0, false];
    fine = -1;
    paint(sharp.getContext('2d'), big, n, e, NEAR, true);
    near.needsUpdate = true;
    U.box.value.set(e, n, NEAR);
    if (grove) {
      scene.remove(grove);
      grove.traverse(o => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
          o.dispose?.();
        }
      });
    }
    grove = new THREE.Group();
    scene.add(grove);
    const live = [],
      dead = [],
      r = seeded(77),
      H = NEAR * 0.56,
      inn = (a, b) => Math.abs(a - n) < H && Math.abs(b - e) < H,
      local = TOWNS.filter(t => inn(...t.at)),
      put = (a, b, h, s) => {
        if (!inn(a, b) || local.some(t => Math.hypot(t.at[0] - a, t.at[1] - b) < (plan(t).core * 1.1 || reach(t) * 0.62))) return;
        const d = Math.abs(b - front(a));
        (s || d < 1100 * torn(a) + 150 ? (r() < 0.45 ? dead : []) : live).push([a, b, h, r()]);
      };
    settle(n, e);
    for (const w of WOODS) {
      const [a, b] = w.at;
      if (!inn(a, b)) continue;
      const c = Math.min(low ? 500 : 5200, (w.l * w.w) / 55);
      for (let i = 0; i < c; i++) {
        const t = r() * 6.3,
          q = Math.sqrt(r()),
          x = Math.cos(t) * q * w.l,
          y = Math.sin(t) * q * w.w;
        put(a + x * Math.sin(w.t) + y * Math.cos(w.t), b + x * Math.cos(w.t) - y * Math.sin(w.t), 9 + r() * 8, w.smashed);
      }
    }
    for (const p of ROADS)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < L; s += low ? 60 : 26)
          for (const o of [-8, 8]) {
            const f = s / L;
            put(a[0] + (b[0] - a[0]) * f + ((b[1] - a[1]) / L) * o, a[1] + (b[1] - a[1]) * f - ((b[0] - a[0]) / L) * o, 13 + r() * 5);
          }
      }
    for (const t of TOWNS)
      if (inn(...t.at))
        for (let i = 0; i < (low ? 12 : 34); i++) {
          const a = r() * 6.3,
            q = reach(t) * (0.5 + r() * 0.5);
          put(t.at[0] + Math.cos(a) * q, t.at[1] + Math.sin(a) * q, 6 + r() * 6);
        }
    for (const q of yard.trees) if (inn(q[0], q[1])) live.push(q);
    if (!low) {
      const bays = [];
      for (const o of [-60, 60, -150, 150])
        for (let q = Math.floor((n - 5200) / 9); q < (n + 5200) / 9; q++) {
          const f = k => front(k) + o + (noise(k / 225, o) - 0.5) * 26,
            a = q * 9,
            x = f(a),
            y = f(a + 9);
          if (Math.abs(x - e) > H || hash(q, o) < 0.22 * torn(a)) continue;
          bays.push([a + 4.5, (x + y) / 2, Math.atan2(9, y - x), 9.4]);
        }
      inst(grove, kit.wire.clone(), im.clone(), bays, (o, [a, b, t, L]) => {
        o.position.set(b, height(a, b), -a);
        o.rotation.y = t;
        o.scale.set(L, 1.25, 7);
      });
    }
    for (let k = 0; k < 4; k++)
      inst(
        grove,
        treeShape(k),
        upright(bark.clone()),
        live.filter(t => (t[2] > 13 ? (t[3] < 0.8 ? 3 : 1) : Math.floor(t[3] * 3)) === k),
        (o, [a, b, h, t]) => {
          const H = h * (k === 3 ? 1.25 : 1.15);
          o.position.set(b, height(a, b) + H * 0.49, -a);
          o.rotation.y = t * 6;
          o.scale.set(H, H, H);
        },
        (c, t) => c.setHSL(0.11 + t[3] * 0.07, 0.04 + t[3] * 0.1, 0.74 + ((t[3] * 7) % 1) * 0.2, THREE.SRGBColorSpace),
      );
    inst(grove, new THREE.CylinderGeometry(0.12, 0.3, 1, 5), mat(0x40372b), dead, (o, [a, b, h, t]) => {
      o.position.set(b, height(a, b) + h * 0.28, -a);
      o.rotation.set((t - 0.5) * 0.5, 0, (((t * 9) % 1) - 0.5) * 0.4);
      o.scale.set(1.6, h * 0.6, 1.6);
    });
  }
  // Finer ground arrives after the houses are up and as you come down, so walk through everything that stands on it, a little each frame, and set it on the ground as it is now.
  // made: how many tiles have come in so far; nothing is done while that stays the same
  function refit(made, ms = 0.7) {
    if (at[0] === 0 && at[1] === 0) {
      if (made === fine) return;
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
  }
  let last = [],
    key = '';
  return {
    focus,
    refit,
    town,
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
