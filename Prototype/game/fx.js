// Smoke, fire, sparks and thrown earth. One draw call for all the smoke and fire. What flies off is in scraps.js, the marks in the ground in scars.js.
import { AIR } from './sky.js';
import { VEIL, SOFT, veil } from './veil.js';
import * as THREE from 'three';
import { hash } from './country.js';
import { canvas } from './models.js';
import { Scraps } from './scraps.js';
const MAX = 4200,
  R = (a = 1) => (Math.random() - 0.5) * 2 * a;
export class Effects {
  constructor(scene, sun, sky, ground, wind) {
    this.ground = ground;
    this.wind = wind;
    this.list = [];
    this.time = { value: 0 };
    this.glow = 0;
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('a', this.A);
    g.setAttribute('b', this.B);
    g.setAttribute('c', this.C);
    this.D = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('d', this.D);
    g.instanceCount = 0;
    // Four boiling puffs (red: how thick, green: height, for the light) and in blue a pattern that repeats, which tears the flames
    const N = 256,
      T = Float32Array.from({ length: 4096 }, (_, i) => hash(i & 63, i >> 6)),
      val = (x, y, n) => {
        const i = Math.floor(x),
          j = Math.floor(y),
          f = x - i,
          q = y - j,
          u = f * f * (3 - 2 * f),
          v = q * q * (3 - 2 * q),
          a = i % n,
          b = (i + 1) % n,
          c = (j % n) * 64,
          d = ((j + 1) % n) * 64;
        return (T[a + c] * (1 - u) + T[b + c] * u) * (1 - v) + (T[a + d] * (1 - u) + T[b + d] * u) * v;
      };
    const map = canvas(N * 2, N * 2, c => {
      const im = c.createImageData(N * 2, N * 2),
        clamp = k => (k < 0 ? 0 : k > 1 ? 1 : k);
      for (let y = 0, o = 0; y < N * 2; y++)
        for (let x = 0; x < N * 2; x++, o += 4) {
          const q = (x >= N) + (y >= N) * 2,
            U = (x % N) / N,
            W = (y % N) / N,
            X = U * 2 - 1,
            Y = W * 2 - 1,
            s = q * 13;
          let n = 0,
            k = 0.5;
          const wx = val(U * 5 + s, W * 5 + s, 64) * 0.5,
            wy = val(U * 5 + s + 7, W * 5 + s + 3, 64) * 0.5;
          for (let i = 0, z = 4.5; i < 4; i++, z *= 2.1, k *= 0.42)
            n += Math.abs(val((U + wx * 0.1) * z + s + i * 9, (W + wy * 0.1) * z + s + i * 5, 64) * 2 - 1) * k;
          n = 1 - n * 1.75; // folded noise: round heads with dark creases between
          const r = Math.hypot(X, Y),
            d = clamp((1 - r) * 1.7 + (n - 0.5) * 1.25 * (1 - r * 0.55) - 0.22) * clamp((0.96 - r) * 6);
          let f = 0;
          k = 0.5;
          for (let i = 0, z = 4; i < 5; i++, z *= 2, k *= 0.55) f += val((x / N) * 0.5 * z * 2, (y / N) * 0.5 * z * 2, z * 2) * k;
          im.data[o] = 255 * d;
          im.data[o + 1] = 255 * clamp(Math.sqrt(Math.max(0, 1 - r * r)) * 0.5 + n * 0.55);
          im.data[o + 2] = 255 * clamp((f / 1.05 - 0.5) * 1.9 + 0.5);
          im.data[o + 3] = 255;
        }
      c.putImageData(im, 0, 0);
    });
    map.colorSpace = THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    // a: place, size. b: turn, strength, heat, which puff. c: colour, light from a fire beside it. d: which way it is drawn out, and what it is (0 smoke, 1 flame, 2 spark)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: { map: { value: map }, sun: { value: sun }, wx: { value: sky.wxv }, thick: sky.shared.thick, time: this.time },
      vertexShader: `attribute vec4 a, b, c, d; varying vec2 u, v; varying vec4 k; varying vec4 heat; varying vec3 ray; uniform vec3 sun; varying vec3 lit, up, soft;
        void main() { float s = sin(b.x), q = cos(b.x); vec4 w = viewMatrix * vec4(a.xyz, 1.); vec2 p = position.xy, along = d.w > .5 ? (viewMatrix * vec4(d.xyz, 0.)).xy : vec2(0.); float L = length(along); u = p;
          if (d.w > .5) { vec2 y = L > 1e-4 ? along / L : vec2(0., 1.); s = y.x; q = y.y; w.xy += vec2(q, -s) * p.x * a.w + y * (p.y * (a.w + L * .5) + L * .5); s = -s; } else w.xy += vec2(p.x * q - p.y * s, p.x * s + p.y * q) * a.w;
          ray = transpose(mat3(viewMatrix)) * w.xyz; gl_Position = projectionMatrix * w; float t = floor(b.w * 4.); v = (p * .5 + .5 + vec2(mod(t, 2.), floor(t / 2.))) * .5; k = vec4(c.rgb, b.y); heat = vec4(b.z, c.a, d.w, b.w * 61.7); soft = vec3(d.xy, a.w);
          vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, g = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; lit = vec3(l.x * q + l.y * s, -l.x * s + l.y * q, l.z); up = vec3(g.x * q + g.y * s, -g.x * s + g.y * q, g.z); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 wx; uniform float thick, time; varying vec2 u, v; varying vec4 k; varying vec4 heat; varying vec3 lit, up, ray, soft; ${AIR} ${SOFT}
        // colour of glowing soot: dull red, orange, yellow. Never white, or the shape of the flame is lost
        vec3 burning(float t) { return mix(mix(vec3(.16, .018, .003), vec3(1.15, .21, .02), smoothstep(.05, .4, t)), mix(vec3(2.1, .72, .09), vec3(2.9, 1.75, .52), smoothstep(.75, 1.15, t)), smoothstep(.35, .8, t)); }
        void main() {
          if (heat.z > 2.5) { float y = u.y * .5 + .5, n = texture2D(map, vec2(u.x * .3 + heat.w, y * .55 - time * 1.9 + heat.w * 1.7)).b, d = max(0., 1. - u.x * u.x * mix(5., 1.2, y)) * smoothstep(0., .4, y) * smoothstep(1., .4, y) * (.35 + .65 * smoothstep(.3, .7, n)) * k.a; if (d < .004) discard; vec3 c = mix(hazeAt(ray, wx), k.rgb * (vec3(1.5, 1.34, 1.1) * .55 + vec3(.3, .36, .44)), clear(ray, cameraPosition.y, thick)); gl_FragColor = vec4(c * d, d); return; }      // petrol: a thin sheet of drops, spreading as it goes
          if (heat.z > 1.5) { float d = max(0., 1. - dot(u, u)); gl_FragColor = vec4(burning(.55 + heat.x * .5) * d * d * 2.4 * k.a, d * k.a * .4); return; }
          if (heat.z > .5) { float y = u.y * .5 + .5, wide = mix(1., .3, y) * smoothstep(0., .16, y), n = texture2D(map, vec2(u.x * .16 + heat.w, y * .3 - time * .62 + heat.w * 1.7)).b * .62 + texture2D(map, vec2(u.x * .4 - heat.w, y * .7 - time * 1.25)).b * .38; float x = (u.x * 1.5 + (n - .5) * 1.1 * y) / max(.05, wide), body = (1. - x * x) * smoothstep(1., .45, y) , t = body * .95 + (n - .5) * 2.1 - .16 - (1. - k.a) * .75, d = smoothstep(.02, .3, t) * smoothstep(1., .45, length(vec2(u.x, min(0., y * 3. - 1.)))) * smoothstep(1., .7, abs(u.x)) * smoothstep(1., .8, y); if (d < .004) discard; gl_FragColor = vec4(burning(t * heat.x * mix(1.05, .62, y)) * d * .9, d * .72); return; }
          vec3 t = texture2D(map, v).rgb; float edge = 1. - clamp(k.a, 0., 1.), d = smoothstep(edge * .8, edge * .8 + .75, t.r) * min(1., k.a * 1.5); d = softly(d, u, k.a); if (soft.y > .5) d *= smoothstep(0., min(1.6, soft.z * .7), cameraPosition.y + ray.y - soft.x); if (d < .004) discard;      // thins out where it meets the ground, or it would end there in a straight line
${VEIL}
          float e = .009; vec3 n = normalize(vec3((texture2D(map, v - vec2(e, 0.)).g - texture2D(map, v + vec2(e, 0.)).g) * 2.3 + u.x * .55, (texture2D(map, v - vec2(0., e)).g - texture2D(map, v + vec2(0., e)).g) * 2.3 + u.y * .55, .7));
          float deep = texture2D(map, v + lit.xy * .035).r * .6 + texture2D(map, v + lit.xy * .075).r * .4, sunny = max(0., dot(n, lit) * .75 + .25) * mix(1., .28, deep * smoothstep(-.2, .8, dot(-u, lit.xy) + .3)), sky = .34 + .3 * dot(n, up); vec3 col = k.rgb * (vec3(1.5, 1.34, 1.1) * sunny + vec3(.75, .9, 1.1) * sky) * mix(.55, 1., t.g) * dimOf(wx);
          col += vec3(.55, .13, .02) * heat.y * heat.y * (.15 + .85 * t.g) * (.35 + .65 * max(0., -dot(n, up)));
          float f = clear(ray, cameraPosition.y, thick); col = mix(hazeAt(ray, wx), col, f);
          float h = heat.x * (1.25 - t.g * .95 + t.b * .55) * (.3 + t.r * .9); vec3 fire = burning(h * .95) * smoothstep(.16, .45, h); gl_FragColor = vec4((col * (1. - smoothstep(.2, .6, h)) + fire) * d, d);
        }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    scene.add(this.mesh);
    veil(this.mesh, scene);
    this.scraps = new Scraps(scene, ground);
    this.col = new THREE.Color();
  }
  // o: size, grow (metres a second), life, vel, heat 0..1.3, drag, lift, alpha; glow: light on smoke from a fire beside it; kind: 1 a tongue of flame, 2 a spark, 3 petrol, all drawn out along pull, in metres
  add(p, color, o) {
    if (this.list.length >= MAX) this.list.splice(0, 60);
    const c = this.col.set(color);
    this.list.push({
      x: p.x,
      y: p.y,
      z: p.z,
      vx: o.vel?.[0] || 0,
      vy: o.vel?.[1] || 0,
      vz: o.vel?.[2] || 0,
      r: c.r,
      g: c.g,
      b: c.b,
      s: o.size,
      grow: o.grow ?? 1,
      t: 0,
      life: o.life,
      heat: o.heat || 0,
      cool: o.cool || 3,
      drag: o.drag ?? 0.8,
      lift: o.lift || 0,
      a: o.alpha ?? 0.7,
      rot: Math.random() * 6.3,
      spin: R(0.5),
      pick: Math.random(),
      glow: o.glow || 0,
      kind: o.kind || 0,
      pull: o.pull || null,
    });
  }
  // the old call, still used for small things
  puff(pos, color, size, life, grow = 2, vel = [0, 0.6, 0], strong = 0.7) {
    this.add(pos, color, { size: size * 0.6, life, grow: (size * grow * 0.6) / life, vel, alpha: strong, drag: 0.2 });
  }
  // An empty cartridge case
  chip(p, v, size, color, life = 9) {
    this.scraps.add('round', p, v, size, color, life);
  }
  // A bullet strikes: a pinch of linen, a splinter or two, dust
  splinters(p, vel, n) {
    const v = () => new THREE.Vector3(vel.x * 0.6 + R(9), vel.y * 0.6 + R(7) + 2, vel.z * 0.6 + R(9));
    for (let i = 0; i < n; i++) {
      this.scraps.add('rag', p, v(), 0.05 + Math.random() * 0.13, 0xb9b4a2, 4);
      if (Math.random() < 0.4) this.scraps.add('spar', p, v(), [0.012, 0.012, 0.08 + Math.random() * 0.16], 0xffffff, 4);
    }
  }
  sparks(p, v, n, spread = 3, up = 0) {
    for (let i = 0; i < n; i++) {
      const q = [v.x + R(spread), v.y + up + R(spread), v.z + R(spread)],
        l = 0.035;
      this.add(p, 0, {
        size: 0.012 + Math.random() * 0.02,
        grow: 0,
        life: 0.4 + Math.random() * 1.3,
        heat: 0.5 + Math.random() * 0.7,
        cool: 9,
        vel: q,
        drag: 0.7,
        lift: up ? 1 : -2,
        alpha: 1,
        kind: 2,
        pull: [R(l) + (q[0] - v.x) * l, (q[1] - v.y) * l, (q[2] - v.z) * l],
      });
    }
  }
  // One tongue of flame. away: the way the air carries it
  tongue(p, away, v, size, long, life = 0.3, heat = 1) {
    const k = long / (Math.hypot(away.x, away.y, away.z) || 1);
    this.add(p, 0, {
      size,
      grow: size * 1.1,
      life,
      heat,
      cool: 9,
      vel: [v.x, v.y, v.z],
      drag: 0.5,
      alpha: 1,
      kind: 1,
      pull: [away.x * k + R(size), away.y * k + R(size), away.z * k + R(size)],
    });
  }
  // A trail with no gaps, however fast the aircraft goes. `last` is kept on the aircraft
  trail(a, p, v, dt, kind, strong = 1) {
    const gap = kind === 'fire' ? 0.8 : kind === 'petrol' ? 0.3 : 2.2,
      K = 0.45 + 0.55 * strong;
    a.trail ??= p.clone();
    const d = p.distanceTo(a.trail);
    if (d > 90) a.trail.copy(p);
    const n = Math.min(14, Math.floor(d / gap));
    for (let i = 1; i <= n; i++) {
      const q = a.trail.clone().lerp(p, i / Math.max(1, d / gap));
      const w = [v.x * 0.25 + R(0.8), v.y * 0.25 + R(0.8), v.z * 0.25 + R(0.8)];
      if (kind === 'fire') {
        const back = { x: -v.x, y: -v.y + 6, z: -v.z };
        for (let j = 0; j < 4; j++)
          this.tongue(
            q,
            back,
            { x: v.x * 0.72 + R(1.5), y: v.y * 0.72 + R(1.5) + 1, z: v.z * 0.72 + R(1.5) },
            (0.17 + Math.random() * 0.28) * K,
            (1.4 + Math.random() * 2.8) * K,
            (0.12 + Math.random() ** 2 * 0.5) * K,
            0.7 + Math.random() * 0.35,
          );
        if (Math.random() < 0.3 * K) this.sparks(q, { x: v.x * 0.5, y: v.y * 0.5, z: v.z * 0.5 }, 1, 4);
        this.add(q, Math.random() < 0.7 ? 0x292726 : 0x403d3b, {
          size: (0.22 + Math.random() * 0.3) * K,
          grow: (1.5 + Math.random() * 1.1) * (0.55 + 0.45 * K),
          life: (7 + Math.random() * 4) * K,
          glow: 0.9,
          vel: [v.x * 0.3 + R(1.1), v.y * 0.3 + R(1.1), v.z * 0.3 + R(1.1)],
          drag: 1.3,
          lift: 0.8,
          alpha: 0.74 + 0.22 * strong,
        });
      } else if (kind === 'petrol')
        this.add(q, 0xdfe4e6, {
          size: 0.045,
          grow: 0.2 + Math.random() * 0.45,
          life: 0.55 + Math.random() * 0.5 * K,
          vel: [v.x * 0.55 + R(0.25), v.y * 0.55 + R(0.25), v.z * 0.55 + R(0.25)],
          drag: 2,
          lift: -1.5,
          alpha: 0.06 + 0.13 * K,
          kind: 3,
          pull: [v.x, v.y + 1.5, v.z].map(k => (-k / Math.max(1, v.length())) * (1.6 + Math.random() * 1.6)),
        });
      else
        this.add(q, { steam: 0xd4d5d2, blue: 0x8a919a }[kind] || 0x3a3530, {
          size: 0.4 * K,
          grow: (1.1 + Math.random() * 0.6) * K,
          life: (3 + Math.random() * 2.5) * K,
          vel: w,
          drag: 1.2,
          lift: 0.3,
          alpha: 0.16 + 0.42 * strong,
        });
    }
    if (n) a.trail.lerp(p, Math.min(1, (n * gap) / Math.max(d, 0.01)));
  }
  crash(p, v, burning) {
    const flat = new THREE.Vector3(v.x, 0, v.z).multiplyScalar(0.35),
      y = this.ground(-p.z, p.x),
      q = new THREE.Vector3(p.x, y + 0.3, p.z),
      hard = Math.min(1, v.length() / 45);
    for (let i = 0; i < 60 * hard; i++) {
      const a = Math.random() * 6.3,
        s = 2 + Math.random() * 8,
        up = 5 + Math.random() * 13 * hard;
      this.add(q, i % 4 ? 0x5e5040 : 0x8d806a, {
        size: 0.3 + Math.random() * 0.5,
        grow: 1.6 + Math.random() * 1.8,
        life: 1.3 + Math.random() * 1.9,
        vel: [Math.cos(a) * s + flat.x, up, Math.sin(a) * s + flat.z],
        drag: 1.3,
        lift: -7,
        alpha: 0.95,
      });
    }
    for (let i = 0; i < 26; i++)
      this.add(q, 0x8b7e69, {
        size: 1.2,
        grow: 2.6,
        life: 5 + Math.random() * 6,
        vel: [R(6) + flat.x, 0.5 + Math.random() * 1.6, R(6) + flat.z],
        drag: 1.1,
        lift: 0.15,
        alpha: 0.42,
      });
    for (let i = 0; i < 90 * hard; i++) {
      const a = Math.random() * 6.3,
        s = 1.5 + Math.random() * 8;
      this.scraps.add(
        'clod',
        q,
        new THREE.Vector3(Math.cos(a) * s + flat.x * 0.8, 4 + Math.random() * 12 * hard, Math.sin(a) * s + flat.z * 0.8),
        0.03 + Math.random() ** 4 * 0.22,
        Math.random() < 0.12 ? 0xb5ac98 : 0x4c3c2c,
        50 + Math.random() * 30,
      );
    }
    if (burning) this.blast(q, 1);
  }
  blast(p, k) {
    this.glow = Math.max(this.glow, 1);
    this.hot(p, 2.5);
    this.sparks(p, { x: 0, y: 6, z: 0 }, 60 * k, 16, 6);
    for (let i = 0; i < 40 * k; i++) {
      const s = 4 + Math.random() * 7,
        late = Math.random();
      this.add(p, 0x221d19, {
        size: (0.7 + Math.random() * 0.7) * k,
        grow: (2.6 + Math.random() * 2) * k,
        life: 2.6 + Math.random() * 3.6,
        heat: 0.9 + Math.random() * 0.35,
        cool: 0.7 + late * 0.7,
        glow: 0.7,
        vel: [R(s), 2 + Math.random() * s * 1.5, R(s)],
        drag: 1.7,
        lift: 3.6,
        alpha: 1,
      });
    }
    for (let i = 0; i < 26 * k; i++)
      this.tongue(
        new THREE.Vector3(p.x + R(1.8 * k), p.y, p.z + R(1.8 * k)),
        { x: R(0.5), y: 1, z: R(0.5) },
        { x: R(3), y: 5, z: R(3) },
        (0.5 + Math.random() * 0.7) * k,
        (2 + Math.random() * 3) * k,
        0.4 + Math.random() * 0.7,
        1.05,
      );
    for (let i = 0; i < 18 * k; i++)
      this.add(p, 0x211c18, {
        size: 1.6 * k,
        grow: 2.4,
        life: 9 + Math.random() * 9,
        heat: 0.7,
        cool: 0.5,
        glow: 0.5,
        vel: [R(3), 6 + Math.random() * 5, R(3)],
        drag: 0.7,
        lift: 2.2,
        alpha: 0.95,
      });
  }
  // A wreck that goes on burning: many small fires along it, and one column of smoke
  pyre(p, dt, age) {
    const f = Math.max(0, 1 - age / 90),
      w = this.wind(),
      lean = { x: w[1] * 0.22, y: 1, z: -w[0] * 0.22 },
      at = (s, h) => new THREE.Vector3(p.x + R(s), p.y + h, p.z + R(s));
    if (f) {
      this.hot(p, 1.1 * f);
      for (let n = dt * 62 * f; n > 0; n--)
        if (Math.random() < n) {
          const b = Math.random() < 0.4;
          this.tongue(
            at(b ? 0.8 : 2, b ? 0.1 : -0.4),
            lean,
            { x: w[1] * 0.3, y: 1.3 + Math.random() * 1.4, z: -w[0] * 0.3 },
            b ? 0.45 + Math.random() * 0.4 : 0.18 + Math.random() * 0.25,
            b ? 1.5 + Math.random() * 2.2 : 0.6 + Math.random(),
            0.35 + Math.random() * 0.5,
            0.85 + Math.random() * 0.3,
          );
        }
      if (Math.random() < dt * 14 * f) this.sparks(at(1, 0.6), { x: w[1] * 0.5, y: 3, z: -w[0] * 0.5 }, 1, 1.6, 2);
    }
    if (Math.random() < dt * 15 * (f + 0.12))
      this.add(at(1.1, 1.3), Math.random() < 0.7 ? 0x24201c : 0x393330, {
        size: 0.8,
        grow: 1.05 + Math.random() * 0.5,
        life: 17 + Math.random() * 9,
        heat: f > 0.4 && Math.random() < 0.5 ? 0.7 : 0,
        cool: 0.16,
        glow: 0.85 * f,
        vel: [R(0.8), 4.4 + Math.random() * 1.6, R(0.8)],
        drag: 0.14,
        lift: 0.12,
        alpha: 0.97,
      });
  }
  // The light of the nearest fire, for the one lamp the game keeps. k: how strong
  hot(p, k) {
    const d = this.eye ? p.distanceTo(this.eye) : 0;
    if (d < 400 && (!this.fire || k > this.fire.k * 0.5)) this.fire = { p: new THREE.Vector3(p.x, p.y + 0.8, p.z), k };
  }
  light(lamp) {
    const f = this.fire;
    if (!f || f.k < 0.05) {
      lamp.distance = 9;
      return 0;
    }
    lamp.position.copy(f.p);
    lamp.distance = 22;
    return f.k * 26 * (0.8 + 0.2 * Math.sin(this.time.value * 31) * Math.sin(this.time.value * 17.3));
  }
  shell(p, dark) {
    // Black, but not a hole in the sky: soot in the sun still shows its folds. The heart is thick, the rim thin and drawn out by the throw
    const c = dark ? [0x3a3632, 0x2e2b28, 0x47433f] : [0xc9c4b8, 0xb9b4a7, 0xa8a398];
    for (let i = 0; i < 3; i++)
      this.add(p, 0x1a1512, { size: 1.6, grow: 14, life: 0.22, heat: 1.6, cool: 1, vel: [R(9), R(9), R(9)], alpha: 1 });
    for (let i = 0; i < 18; i++) {
      const s = 6 + Math.random() * 20,
        rim = (s - 6) / 20;
      this.add(p, c[i % 3], {
        size: 2.1 - rim * 0.8 + Math.random() * 0.8,
        grow: 1.3 + Math.random() * 1.2,
        life: 8 + Math.random() * 7 - rim * 3,
        vel: [R(s), R(s) - 1, R(s)],
        drag: 3.2,
        alpha: 0.85 - rim * 0.35,
      });
    }
  }
  clear() {
    this.list.length = 0;
    this.scraps.clear();
    this.fire = null;
    this.geo.instanceCount = 0;
  }
  update(dt, cam) {
    this.eye = cam.position;
    this.time.value = (this.time.value + dt) % 1000;
    if (this.fire) this.fire.k *= Math.exp(-dt * 5);
    this.glow = Math.max(0, this.glow - dt * 2.2);
    const w = this.wind(),
      L = this.list;
    let n = 0;
    for (const p of L) {
      p.t += dt;
      if (p.t >= p.life) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx = w[1] + (p.vx - w[1]) * k;
      p.vz = -w[0] + (p.vz + w[0]) * k;
      p.vy = p.vy * k + p.lift * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.s += p.grow * dt * (1 - (0.5 * p.t) / p.life);
      p.rot += p.spin * dt;
      L[n++] = p;
    }
    L.length = n;
    const c = cam.position;
    for (const p of L) p.d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2;
    L.sort((a, b) => b.d - a.d);
    const A = this.A.array,
      B = this.B.array,
      C = this.C.array,
      D = this.D.array;
    for (let i = 0; i < n; i++) {
      const p = L[i],
        f = p.t / p.life,
        o = i * 4,
        near = Math.min(1, Math.sqrt(p.d) / (p.s * 1.6 + 1));
      A[o] = p.x;
      A[o + 1] = p.y;
      A[o + 2] = p.z;
      A[o + 3] = p.s;
      B[o] = p.rot;
      B[o + 1] = p.a * Math.min(1, p.t * 9 + 0.25) * (1 - f) ** 0.75 * near * near;
      B[o + 2] = p.heat * Math.max(0, 1 - (f * 3) / p.cool);
      B[o + 3] = p.pick;
      C[o] = p.r;
      C[o + 1] = p.g;
      C[o + 2] = p.b;
      C[o + 3] = p.glow * Math.max(0, 1 - p.t * 2);
      const l = p.pull;
      D[o + 3] = p.kind;
      if (l) {
        D[o] = l[0];
        D[o + 1] = l[1];
        D[o + 2] = l[2];
      } else {
        if (!(p.look > p.t)) {
          p.look = p.t + 0.4 + p.pick * 0.3;
          p.low = this.ground(-p.z, p.x);
        }
        D[o] = p.low;
        D[o + 1] = p.y - p.low < 60 ? 1 : 0;
        D[o + 2] = 0;
      }
      if (p.kind) B[o + 1] = p.kind === 1 ? Math.min(1, (1 - f) * 1.5) * Math.min(1, 0.55 + p.t * 9) * near : (1 - f) * near;
    }
    this.geo.instanceCount = n;
    for (const a of [this.A, this.B, this.C, this.D]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
    this.scraps.update(dt, w);
  }
}
