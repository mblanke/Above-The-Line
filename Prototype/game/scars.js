// The marks a crash leaves in the ground: a crater where one goes straight in, a furrow where one slides, scorched grass where one burns.
// The ground itself is not changed. Each mark is a patch laid over it: what is thrown up really stands up, what is dug out is only shaded as if deep.
// Sizes and shapes are ESTIMATES. Arras stands on chalk under loam, so what comes up is brown earth with white crumbs in it.
import * as THREE from 'three';
import { rng } from './sim.js';
import { clod } from './scraps.js';

const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function noise(r) { const T = Float32Array.from({ length: 4096 }, r), h = (i, j) => T[(i & 63) + (j & 63) * 64]; const val = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, q = y - j, u = f * f * (3 - 2 * f), v = q * q * (3 - 2 * q); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }; return (x, y, n = 4) => { let s = 0, k = .5, t = 0; for (; n--; x *= 2.13, y *= 2.13, k *= .5) { s += val(x + n * 7, y) * k; t += k; } return s / t; }; }
const LOAM = [.098, .073, .048], DAMP = [.042, .031, .021], CHALK = [.5, .47, .4], SOOT = [.008, .007, .006];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

export class Scars {
  constructor(scene, ground) {
    this.scene = scene; this.ground = ground; this.all = []; this.wait = 0; this.coarse = 1;       // coarse: 2.5 for a crash far away, where fine work would only hold the picture up
    this.earth = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    this.earth.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 plot; varying vec2 vPlot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlot = plot;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec2 vPlot; float sh(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); } float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + vec2(1, 1)), f.x), f.y); } float lumps(vec2 p) { return sn(p * 5.) * .5 + sn(p * 13.) * .3 + sn(p * 31.) * .2; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { float a = diffuseColor.a, q = lumps(vPlot), fine = clamp(1.3 - length(vViewPosition) * .012, 0., 1.); diffuseColor.a = a > .985 ? 1. : smoothstep(.0, .34, a - (1. - a) * (q - .28) * 1.6); if (diffuseColor.a < .01) discard; diffuseColor.rgb *= mix(1., .45 + q * 1.15, fine); float crumb = smoothstep(.8, .9, sn(vPlot * 17. + 9.)) * smoothstep(.35, .6, sn(vPlot * 1.3)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 3.2 + .05, crumb * .5 * fine); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = .03, q = lumps(vPlot); vec3 up = normalize((viewMatrix * vec4(lumps(vPlot + vec2(e, 0.)) - q, 0., lumps(vPlot + vec2(0., e)) - q, 0.)).xyz + 1e-5) * length(vec2(lumps(vPlot + vec2(e, 0.)) - q, lumps(vPlot + vec2(0., e)) - q)) / e; normal = normalize(normal - up * .07 * clamp(1.4 - length(vViewPosition) * .015, 0., 1.)); }`);
    }; this.earth.customProgramCacheKey = () => 'scar';
  }
  // look(u, v): what lies u metres along and v metres across: height above the ground, depth it is shaded as, colour, and how much of it there is
  lay(x, z, dir, U, V, nu, nv, look, r, lumps) {
    const K = this.coarse; nu = Math.round(nu / K); nv = Math.round(nv / K); lumps = Math.round(lumps / K / K);
    const P = [], C = [], T = [], H = [], ix = [], cx = -dir.z, cz = dir.x, m = nv + 1, base = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = U[0] + (U[1] - U[0]) * i / nu, v = V[0] + (V[1] - V[0]) * j / nv, X = dir.x * u + cx * v, Z = dir.z * u + cz * v, q = look(u, v), edge = Math.min(1, Math.min(i, nu - i, j, nv - j) * .5); P.push(X, Math.max(.015, q.h), Z); H.push(q.h); C.push(...q.c, q.a * edge); T.push(X, Z); if (i && j) { const a = (i - 1) * m + j - 1, b = a + 1, c = i * m + j - 1, d = c + 1; ix.push(a, b, c, b, d, c); } }
    const du = (U[1] - U[0]) / nu, dv = (V[1] - V[0]) / nv, N = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const h = (a, b) => H[Math.max(0, Math.min(nu, a)) * m + Math.max(0, Math.min(nv, b))], a = (h(i - 1, j) - h(i + 1, j)) / (2 * du), b = (h(i, j - 1) - h(i, j + 1)) / (2 * dv), n = new THREE.Vector3(dir.x * a + cx * b, 1, dir.z * a + cz * b).normalize(); N.push(n.x, n.y, n.z); }
    const grid = ix.length; this.bits ||= [1, 2, 3].map(k => clod(rng(k * 31))); for (let k = 0; k < lumps; k++) { const u = U[0] + (U[1] - U[0]) * r(), v = V[0] + (V[1] - V[0]) * r(), q = look(u, v); if (q.a < .3 + r() * .5 || q.h < -.12) continue; const g = this.bits[k % 3], p = g.attributes.position, n = g.attributes.normal, o = P.length / 3, s = .05 + r() ** 3 * .3, t = r() * 6.3, ct = Math.cos(t) * s, st = Math.sin(t) * s, X = dir.x * u + cx * v, Z = dir.z * u + cz * v, y = Math.max(0, q.h) + s * .12, white = r() < .13, c = mix(q.c, white ? CHALK : LOAM, white ? .7 : .4); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); P.push(X + a * ct - b * st, y + p.getY(i) * s, Z + a * st + b * ct); N.push((n.getX(i) * ct - n.getZ(i) * st) / s, n.getY(i), (n.getX(i) * st + n.getZ(i) * ct) / s); C.push(...c, 1); T.push(X + a * s, Z + b * s); ix.push(o + i); } }
    for (let i = 0; i < P.length; i += 3) base.push(P[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('plot', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(ix); const q = new THREE.Mesh(g, this.earth); q.position.set(x, 0, z); q.receiveShadow = true; q.renderOrder = 1; const s = { m: q, base, row: nv * 6, rows: nu, grid, all: ix.length, U }; this.drape(s); this.scene.add(q); this.all.push(s); if (this.all.length > 14) this.drop(this.all.shift()); return s;
  }
  // Follow the ground, again whenever finer ground has come in under it
  drape(s) { const p = s.m.geometry.attributes.position, { x, z } = s.m.position; s.key = this.key(s); for (let i = 0; i < p.count; i++) p.setY(i, this.ground(-(z + p.getZ(i)), x + p.getX(i)) + s.base[i]); p.needsUpdate = true; s.m.geometry.computeBoundingSphere(); }
  key(s) { const { x, z } = s.m.position; let k = 0; for (const [a, b] of [[0, 0], [3, 1], [-2, 3], [1, -4]]) k += this.ground(-(z + b), x + a) * (1 + a * .1); return k; }
  // A hole dug by an engine going in. dir: which way it was going
  // cells: how finely it is worked out. 84 takes up to 40 ms, which nobody notices at a wreck, but a stick of bombs needs less
  crater(x, z, dir, k, burnt, seed, cells = 84) {
    const r = rng(seed), f = noise(r), W = 7.5 * k, R = 1.35 * k; return this.lay(x, z, dir, [-W * .85, W * 1.15], [-W, W], cells, cells, (u, v) => {
      const a = Math.atan2(v, u), w = f(u * .8 + 20, v * .8 + 20), q = Math.hypot(u * (u > 0 ? .72 : .95), v) * (.78 + w * .5), ray = f(Math.cos(a) * 3.1 + 9, Math.sin(a) * 3.1 + 9, 3), t = q / R, rough = f(u * 2.3 + 40, v * 2.3 + 40, 3) - .5;
      const pit = t < 1.1 ? -.75 * k * (1 - (t / 1.1) ** 2) : 0, rim = .4 * k * Math.exp(-(((t - 1.28) / .36) ** 2)) * (.45 + ray * 1.1) + .09 * smooth(3.6, 1.3, t) * (ray > .45 ? 1 : .4), h = pit + rim + rough * .22 * smooth(3.4, 1, t) - .02;
      let c = mix(LOAM, DAMP, smooth(1.5, .4, t)); c = mix(c, CHALK, Math.max(0, f(u * .9 + 3, v * .9 + 3, 3) - .53) * .9 * smooth(4, 1.5, t)); let e = Math.max(smooth(2.5, 1.5, t), smooth(4.8, 1.4, t) * smooth(.36, .62, ray) * .95); if (burnt) { const s = smooth(5.4, 1.6, q * (.7 + ray * .7) / k); c = mix(c, SOOT, .82 * smooth(4.6, 1, q * (.8 + w * .5) / k)); e = Math.max(e, s * .9); } return { h, c, a: Math.min(1, e) };
    }, r, cells * 5);
  }
  // A slide: wheel ruts first, then the belly digs in, and earth piles up at the far end
  furrow(x, z, dir, far, burnt, seed) {
    const r = rng(seed), f = noise(r), L = far + 5.5, dig = Math.min(3, far * .22); return this.lay(x, z, dir, [-2, L], [-4.2, 4.2], Math.min(260, Math.round((L + 2) / .16)), 56, (u, v) => {
      const bend = (f(u * .22, 5, 2) - .5) * 1.1 * smooth(0, 6, u), d = v - bend, w = f(u * .9 + 20, v * .9 + 20), rough = f(u * 2.6 + 40, v * 2.6 + 40, 3) - .5, on = smooth(-1.6, .4, u) * smooth(far + 1.2, far - .4, u), belly = smooth(dig * .5, dig + 1.5, u) * on, wide = .52 + .3 * f(u * .5, 30, 2) + .35 * smooth(far - 4, far, u);
      const rut = Math.max(...[-.82, .82].map(o => Math.exp(-(((d - o) / .13) ** 2)))) * on * smooth(far * .75, far * .3, u) * (.5 + w), gouge = Math.exp(-((Math.abs(d) / wide) ** 4)) * belly * (.55 + w * .8), berm = Math.exp(-(((Math.abs(d) - wide * 1.35) / .3) ** 2)) * belly * (.25 + f(u * 1.1, v + 60, 3) * 1.2), heap = Math.exp(-(((u - far - 2) / 1.1) ** 2) - ((d / 1.5) ** 2)) * (.6 + w * .8), h = -.42 * gouge - .15 * rut + .27 * berm + .5 * heap * (dig > 1 ? 1 : .5) + rough * .16 * Math.min(1, gouge + berm + heap) - .015;
      let c = mix(LOAM, DAMP, Math.min(1, gouge * 1.1)); c = mix(c, CHALK, Math.max(0, f(u * .8 + 3, v * .8 + 3, 3) - .56) * .9); let e = Math.max(rut * .95, gouge * 1.4, berm * 1.5, heap * 1.5, smooth(3.4, .6, Math.abs(d)) * belly * smooth(.5, .72, f(u * 1.3 + 70, v * 1.3 + 70, 3)) * .9); if (burnt) { const q = Math.hypot(u - far, v) * (.75 + w * .6); c = mix(c, SOOT, .85 * smooth(4.2, 1, q)); e = Math.max(e, smooth(4.8, 1.4, q) * .9); } return { h, c, a: Math.min(1, e) };
    }, r, Math.round(120 + far * 22));
  }
  // How much of a furrow has been cut so far, in metres. The lumps come when it is done
  upTo(s, u) { const k = Math.max(0, Math.min(s.rows, Math.ceil((u - s.U[0]) / (s.U[1] - s.U[0]) * s.rows))); s.m.geometry.setDrawRange(0, k >= s.rows ? s.all : k * s.row); }
  step(dt) { if ((this.wait += dt) < .7) return; this.wait = 0; for (const s of this.all) if (Math.abs(this.key(s) - s.key) > .01) this.drape(s); }
  drop(s) { this.scene.remove(s.m); s.m.geometry.dispose(); }
  clear() { this.all.splice(0).forEach(s => this.drop(s)); }
}
