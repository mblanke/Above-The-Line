// The roof of a forest, for fronts that are more wood than field (Verdun). A wood of single trees looks like an orchard from the air, and enough trees to close it would be a million.
// So the crowns are one bumpy sheet over the whole wood, let down to the ground at its edges, and the single trees stand through it.
// Where the forests are: WOODS in country.js. How high a crown stands and what colour it has are made up by rule. land.js calls this
import * as THREE from 'three';
import { SIZE, WOODS, FL, hash, height, noise } from './country.js';
import { LAND } from './wet.js';

const STEP = 24; // metres from one point of the sheet to the next
export const ROOFED = !!FL?.ROOF;
const picture = (S, draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
// Crowns from above, as heights: round heads of 5 to 11 m, each lying over the last, with dark gaps between. 64 m of wood on one tile
function crowns(S) {
  const h = new Float32Array(S * S),
    k = S / 64;
  let seed = 9;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 230; i++) {
    const x = r() * S,
      y = r() * S,
      R = (2.4 + r() * 3.2) * k,
      top = 0.45 + r() * 0.55,
      a = r() * 6.3;
    for (let v = -Math.ceil(R); v <= R; v++)
      for (let u = -Math.ceil(R); u <= R; u++) {
        const d = Math.hypot(u, v) / (R * (0.86 + 0.14 * Math.sin(Math.atan2(v, u) * 5 + a)));
        if (d >= 1) continue;
        const o = ((((y + v) | 0) + S) % S) * S + ((((x + u) | 0) + S) % S);
        h[o] = Math.max(h[o], top * Math.sqrt(1 - d * d) + (r() - 0.5) * 0.16);
      }
  }
  return h;
}
let stuff = null;
function material() {
  if (stuff) return stuff;
  const S = 512,
    h = crowns(S),
    at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)],
    colour = picture(S, g => {
      const d = g.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const v = 88 + 150 * h[i] + 26 * (hash(i % S, i >> 9) - 0.5);
        d.data.set([v, v, v, 255], i * 4);
      }
      g.putImageData(d, 0, 0);
    }),
    bumps = picture(S, g => {
      const d = g.createImageData(S, S);
      for (let y = 0, i = 0; y < S; y++)
        for (let x = 0; x < S; x++, i++) {
          const a = (at(x - 1, y) - at(x + 1, y)) * 2.2,
            b = (at(x, y + 1) - at(x, y - 1)) * 2.2,
            L = Math.hypot(a, b, 1);
          d.data.set([128 + (127 * a) / L, 128 - (127 * b) / L, 128 + 127 / L, 255], i * 4);
        }
      g.putImageData(d, 0, 0);
    });
  colour.colorSpace = THREE.SRGBColorSpace;
  stuff = new THREE.MeshStandardMaterial({ map: colour, normalMap: bumps, vertexColors: true, roughness: 1, metalness: 0 });
  // A bare wood under snow stays far darker than the fields round it: the snow lies on the crowns and falls through between them. How much is judged by eye.
  // (weathered() in wet.js would cover it like a roof, and the wood would vanish)
  stuff.onBeforeCompile = s => {
    Object.assign(s.uniforms, LAND);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float snowy, soaked;\nvoid main() {').replace(
      '#include <lights_physical_fragment>',
      `{ float crown = smoothstep(.12, .75, sampledDiffuseColor.r), grey = dot(diffuseColor.rgb, vec3(.3, .5, .2));
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .3 * soaked), grey * vec3(1.02, .93, .86), snowy * .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .78, .84), snowy * (.03 + .28 * crown)); }
      #include <lights_physical_fragment>`
    );
  };
  stuff.customProgramCacheKey = () => 'forest roof';
  stuff.name = 'forest roof';
  stuff.dispose = () => {}; // one for every wood there will be
  return stuff;
}
// A scrap of forest, never shown: only to have its graphics program built before the front of Verdun is loaded
export function scrap() {
  const g = new THREE.PlaneGeometry(1, 1);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
  const o = new THREE.Mesh(g, material());
  o.receiveShadow = true;
  return o;
}
// n, e: the middle of the ground that is being laid out; H: how far it reaches; open(n, e): may trees stand here? low: a small computer
export function* roof(n, e, H, open, low) {
  const S = low ? STEP * 2.5 : STEP,
    M = Math.floor((2 * H) / S),
    i0 = Math.round((n - H) / S),
    j0 = Math.round((e - H) / S),
    full = new Uint8Array(M * M);
  for (const w of WOODS) {
    if (w.smashed || Math.abs(w.at[0] - n) > H + w.l || Math.abs(w.at[1] - e) > H + w.l) continue;
    yield;
    const s = Math.sin(w.t),
      c = Math.cos(w.t),
      a0 = Math.max(0, Math.floor((w.at[0] - w.l) / S) - i0),
      a1 = Math.min(M - 1, Math.ceil((w.at[0] + w.l) / S) - i0),
      b0 = Math.max(0, Math.floor((w.at[1] - w.l) / S) - j0),
      b1 = Math.min(M - 1, Math.ceil((w.at[1] + w.l) / S) - j0);
    for (let i = a0; i <= a1; i++) {
      for (let j = b0; j <= b1; j++) {
        if (full[i * M + j]) continue;
        const N = (i + i0 + 0.5) * S,
          E = (j + j0 + 0.5) * S,
          y = N - w.at[0],
          x = E - w.at[1],
          far = ((x * c + y * s) / w.l) ** 2 + ((y * c - x * s) / w.w) ** 2;
        // the edge wanders, as the edges of old woods do
        if (far > 0.72 + 0.62 * noise(N / 170 + 40, E / 170) || Math.abs(N) > SIZE / 2 - 60 || Math.abs(E) > SIZE / 2 - 60) continue;
        if (open(N, E)) full[i * M + j] = 1;
      }
      if (i % 16 === 0) yield;
    }
  }
  const id = new Int32Array((M + 1) * (M + 1)).fill(-1),
    pos = [],
    uv = [],
    col = [],
    index = [],
    lit = new THREE.Color(),
    LEAF = FL.ROOF.map(q => new THREE.Color(q)),
    has = (i, j) => (i >= 0 && j >= 0 && i < M && j < M ? full[i * M + j] : 0);
  const corner = (i, j) => {
    const k = i * (M + 1) + j;
    if (id[k] >= 0) return id[k];
    const deep = has(i, j) + has(i - 1, j) + has(i, j - 1) + has(i - 1, j - 1),
      gi = i + i0,
      gj = j + j0,
      N = gi * S,
      E = gj * S,
      rim = deep < 4;
    // inside, the crowns stand 9 to 16 m high. At the rim the sheet comes down among the bushes
    const up = rim ? 0.6 + 2.2 * hash(gi, gj + 7) : 9 + 4.5 * noise(N / 210, E / 210 + 9) + 3.5 * (hash(gi, gj) - 0.3);
    lit
      .copy(LEAF[0])
      .lerp(LEAF[1], noise(N / 330 + 3, E / 330))
      .lerp(LEAF[2], 0.55 * hash(gi + 5, gj));
    if (rim) lit.multiplyScalar(0.62);
    pos.push(E + (rim ? 0 : (hash(gi, gj + 3) - 0.5) * S * 0.4), height(N, E) + up, -N + (rim ? 0 : (hash(gi + 3, gj) - 0.5) * S * 0.4));
    uv.push(E / 64, N / 64);
    col.push(lit.r, lit.g, lit.b);
    return (id[k] = pos.length / 3 - 1);
  };
  for (let i = 0; i < M; i++) {
    for (let j = 0; j < M; j++) {
      if (!full[i * M + j]) continue;
      const a = corner(i, j),
        b = corner(i, j + 1),
        c = corner(i + 1, j + 1),
        d = corner(i + 1, j);
      if ((i + j) & 1) index.push(a, b, c, a, c, d);
      else index.push(a, b, d, b, c, d);
    }
    if (i % 12 === 0) yield;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  yield;
  g.computeVertexNormals();
  yield;
  if (pos.length) g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material());
  m.receiveShadow = true;
  m.name = 'forest roof';
  return m;
}
