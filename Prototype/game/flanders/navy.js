// Draws the ships that ships.js steams about: hulls, funnels, guns, wakes, smoke, shells falling and what happens to one that is hit.
// Lengths and beams are those of ships.js. Everything above the deck is drawn from the general look of each class, not from plans, and every colour is an ESTIMATE (docs/coast.md)
import * as THREE from 'three';
import { Shop, learn } from '../maker.js';
import { canvas } from '../models.js';
import { drowned, hash } from '../country.js';
import { splash } from './splash.js';
import { KEEL } from '../floats.js';
import { SHIPS } from './ships.js';

const P3 = p => new THREE.Vector3(p[1], -p[2], -p[0]),
  R = a => (Math.random() - 0.5) * 2 * a;
const GREY = '#8b9294',
  PALE = '#a3a8a4',
  DECK = '#6d6a60',
  BLACK = '#23241f',
  BOOT = '#3b2320',
  WOOD = '#8d7a5c',
  BUFF = '#a88a5a';

// Steel plates under many coats of grey: seams, salt, a little rust below every opening
learn('plate', [
  8,
  g => {
    const S = 512;
    g.fillStyle = '#d8d8d4';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      const x = hash(i, 31) * S,
        y = hash(i, 32) * S,
        r = 30 + hash(i, 33) * 90,
        f = g.createRadialGradient(x, y, 0, x, y, r),
        c = hash(i, 34) < 0.5 ? '90,96,98' : '246,246,240';
      f.addColorStop(0, `rgba(${c},.1)`);
      f.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = f;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.fillStyle = 'rgba(40,44,46,.28)';
    for (let y = 0; y < S; y += 128) g.fillRect(0, y, S, 2);
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * 128; x < S; x += 256) g.fillRect(x, r * 128, 2, 128);
    for (let i = 0; i < 46; i++) {
      const x = hash(i, 41) * S,
        y = hash(i, 42) * S,
        h = 20 + hash(i, 43) * 80,
        f = g.createLinearGradient(0, y, 0, y + h);
      f.addColorStop(0, `rgba(116,66,36,${0.1 + hash(i, 44) * 0.22})`);
      f.addColorStop(1, 'rgba(116,66,36,0)');
      g.fillStyle = f;
      g.fillRect(x, y, 2 + hash(i, 45) * 4, h);
    }
  },
  null,
  0.72,
  0,
]);

// A hull: bow towards -z. fore, aft: height of the deck above the water at bow and stern. step: a forecastle that ends so far along (0 stern, 1 bow), and how much higher it stands
function hull(s, L, B, { fore, aft, step = 0, up = 0, blunt = 0.35, col = GREY, deck = DECK, draught = 2 }) {
  const wide = u => {
      const bow = Math.min(1, ((1 - u) / blunt) ** 0.72),
        stern = Math.min(1, 0.55 + (u / 0.16) * 0.45);
      return (B / 2) * bow * stern;
    },
    z = u => L / 2 - u * L,
    high = u => aft + (fore - aft) * u ** 2.2,
    side = (u0, u1, y0, y1, sgn, c) =>
      s.sheet(
        'plate',
        Math.max(4, Math.round((u1 - u0) * 26)),
        3,
        (u, v) => {
          const q = u0 + (u1 - u0) * u,
            y = y0(q) + (y1(q) - y0(q)) * v,
            f = y < 0 ? 1 + (y / draught) * 0.35 : 1 + 0.06 * (y / 3) * (q > 0.8 ? 1.6 : 0.4);
          return [sgn * wide(q) * f, y, z(q) - (q > 0.97 ? (y / 6) * 1.2 : 0)];
        },
        c,
        { size: [(u1 - u0) * L, 4], flip: sgn < 0 },
      ),
    roof = (u0, u1, y, c = deck) => {
      const n = Math.max(3, Math.round((u1 - u0) * 26));
      for (let i = 0; i < n; i++) {
        const a = u0 + ((u1 - u0) * i) / n,
          b = u0 + ((u1 - u0) * (i + 1)) / n;
        s.quad('plank', [-wide(a), y(a), z(a)], [wide(a), y(a), z(a)], [wide(b), y(b), z(b)], [-wide(b), y(b), z(b)], c, { turn: true });
      }
    };
  for (const g of [1, -1]) {
    side(0, 1, () => -draught, () => 0.35, g, [BOOT, 0.9]);
    side(0, 1, () => 0.35, high, g, col);
    if (step) side(step, 1, high, u => high(u) + up, g, col);
  }
  roof(0, step || 1, high);
  if (step) {
    roof(step, 1, u => high(u) + up);
    const w = wide(step),
      y = high(step);
    s.quad('plate', [-w, y, z(step)], [w, y, z(step)], [w, y + up, z(step)], [-w, y + up, z(step)], col);
  }
  s.quad('plate', [-wide(0), -draught, z(0)], [wide(0), -draught, z(0)], [wide(0), high(0), z(0)], [-wide(0), high(0), z(0)], col);
  return { wide, z, high: u => high(u) + (step && u > step ? up : 0) };
}
const funnel = (s, x, y, z, r, h, col = GREY, long = 1.25) => {
  for (let i = -1; i <= 1; i += 2) s.tube('plate', [x, y, z + (i * r * (long - 1)) / 1], [x, y + h, z + (i * r * (long - 1)) / 1 + h * 0.06], r, col, { n: 14 });
  s.tube('plate', [x, y + h - 0.7, z + h * 0.055], [x, y + h + 0.05, z + h * 0.06], r * long, BLACK, { n: 14 });
};
const gun = (s, x, y, z, turn, long, shield = true) => {
  const c = Math.cos(turn),
    q = Math.sin(turn),
    at = (a, b, h) => [x + b * c + a * q, y + h, z - a * c + b * q];
  s.tube('plate', [x, y, z], [x, y + 1, z], 0.45, GREY, { n: 8, r2: 0.3 });
  s.tube('plate', at(-0.6, 0, 1.25), at(long, 0, 1.55), 0.13, [GREY, 0.8], { n: 7, r2: 0.08 });
  if (shield) s.quad('plate', at(0.7, 1, 0.5), at(0.7, -1, 0.5), at(0.5, -0.9, 2), at(0.5, 0.9, 2), PALE, { both: 0.6 });
};
const mast = (s, y, z, h, yard = 0) => {
  s.tube('plate', [0, y, z], [0, y + h, z + h * 0.04], 0.16, [BUFF, 0.7], { n: 6, r2: 0.06 });
  if (yard) s.beam('plate', [-yard, y + h * 0.72, z + h * 0.03], [yard, y + h * 0.72, z + h * 0.03], 0.09, [BUFF, 0.7]);
};
const boat = (s, x, y, z, l = 5) => {
  s.sheet('plank', 8, 5, (u, v) => { const w = 0.85 * Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.94), a = (v - 0.5) * Math.PI; return [x + Math.sin(a) * w, y + 0.9 - Math.cos(a) * 0.8, z + (u - 0.5) * l]; }, PALE, { size: [l, 2], back: 0.7, flip: true });
};

const BUILD = {
  monitor(s, L, B) {
    const h = hull(s, L, B, { fore: 5.2, aft: 3.4, blunt: 0.3, draught: 2.4 });
    // the bulges along the water-line
    for (const g of [1, -1]) s.sheet('plate', 26, 3, (u, v) => { const q = 0.08 + u * 0.78, w = h.wide(q); return [g * (w + 0.2 + Math.sin(v * Math.PI) * 1.4 * Math.sin(u * Math.PI) ** 0.4), -1 + v * 2.1, h.z(q)]; }, [GREY, 0.6], { size: [90, 3], flip: g < 0 });
    const y = h.high(0.6);
    s.tube('plate', [0, 3, -14], [0, 9.6, -14], 7.2, GREY, { n: 28 });
    // bridge, tripod with the spotting top, one big funnel
    s.box('plate', 11, 3, 9, 0, y, -1, GREY);
    s.box('plate', 9, 2.7, 7, 0, y + 3, -1.6, PALE);
    s.box('plate', 13, 0.3, 4.4, 0, y + 5.7, -3, GREY);
    s.box('plate', 5, 2.4, 3.6, 0, y + 6, -2.6, PALE);
    for (const [a, b] of [[0, -2], [-3.4, 5], [3.4, 5]]) s.tube('plate', [a, y, b], [0, y + 27, 0.4], 0.5, GREY, { n: 9, r2: 0.35 });
    s.box('plate', 4.6, 2.6, 4.2, 0, y + 26, 0.4, GREY);
    s.box('plate', 3.4, 1.6, 3, 0, y + 28.6, 0.4, PALE);
    s.tube('plate', [0, y + 30, 0.4], [0, y + 42, 0.8], 0.16, [BUFF, 0.7], { n: 6, r2: 0.05 });
    funnel(s, 0, y, 13, 2.5, 14.5);
    s.box('plate', 10, 2.6, 20, 0, h.high(0.3), 24, GREY);
    s.box('plate', 6, 2.2, 8, 0, h.high(0.3) + 2.6, 23, PALE);
    for (const g of [1, -1]) {
      gun(s, g * 5.5, y + 3, 5, g * 1.57, 5);
      gun(s, g * 7.5, h.high(0.3), 27, g * 1.57, 5);
      boat(s, g * 7.6, h.high(0.4) + 0.4, 14, 8);
      boat(s, g * 7.6, h.high(0.4) + 0.4, 37, 6);
    }
    mast(s, h.high(0.2) + 2.6, 34, 17, 3);
    return { funnels: [[0, y + 15, 13.8]], turret: [0, 9.6, -14] };
  },
  destroyer(s, L, B) {
    const h = hull(s, L, B, { fore: 3.4, aft: 2.1, step: 0.66, up: 2.1, blunt: 0.42, col: [GREY, 0.85] }),
      d = h.high(0.5),
      f = h.high(0.75);
    s.box('plate', 5, 2.4, 6, 0, f, -17, GREY);
    s.box('plate', 6.2, 1.3, 3.6, 0, f + 2.4, -17.6, PALE);
    gun(s, 0, f, -27, 0, 4.2);
    gun(s, 0, d, 7, 1.57, 4.2);
    gun(s, 0, h.high(0.1), 34, 3.14, 4.2);
    for (const [z, r] of [[-9, 1.05], [-1, 1.35], [12, 1.05]]) funnel(s, 0, d, z, r, 7);
    for (const z of [17, 24]) { s.tube('plate', [0, d, z], [0, d + 0.9, z], 1, GREY, { n: 10 }); for (const g of [0.36, -0.36]) s.tube('plate', [g, d + 1.2, z - 3], [g, d + 1.2, z + 3], 0.32, [GREY, 0.8], { n: 9 }); }
    s.box('plate', 3.4, 2, 5, 0, h.high(0.2), 28.4, GREY);
    mast(s, f, -13.5, 15, 2.4);
    for (const g of [1, -1]) boat(s, g * 2.9, d + 0.5, 1, 6);
    return { funnels: [[0, d + 7, -8.6], [0, d + 7, -0.6], [0, d + 7, 12.4]] };
  },
  boat(s, L, B) {
    const h = hull(s, L, B, { fore: 2.9, aft: 1.8, step: 0.72, up: 1.9, blunt: 0.44, col: [PALE, 0.95] }),
      d = h.high(0.5),
      f = h.high(0.78);
    s.box('plate', 4.2, 2.3, 4.6, 0, f, -17.2, PALE);
    s.box('plate', 5.4, 1.2, 3, 0, f + 2.3, -17.6, PALE);
    gun(s, 0, f, -24, 0, 3.4);
    gun(s, 0, d, 5.5, 1.57, 3.4);
    gun(s, 0, h.high(0.08), 29.5, 3.14, 3.4);
    funnel(s, 0, d, -7, 1.15, 6, PALE, 1.5);
    funnel(s, 0, d, 1, 1.15, 6, PALE, 1.5);
    for (const z of [-12.2, 11, 19]) { s.tube('plate', [0, d, z], [0, d + 0.8, z], 0.8, GREY, { n: 10 }); s.tube('plate', [0, d + 1.1, z - 2.9], [0, d + 1.1, z + 2.9], 0.34, [GREY, 0.7], { n: 9 }); }
    s.box('plate', 3, 1.8, 4, 0, h.high(0.2), 24, PALE);
    mast(s, f, -14, 13, 1.8);
    mast(s, h.high(0.15), 26.5, 9, 0);
    for (const g of [1, -1]) boat(s, g * 2.6, d + 0.4, -3, 5);
    return { funnels: [[0, d + 6, -6.6], [0, d + 6, 1.4]] };
  },
  launch(s, L, B) {
    const h = hull(s, L, B, { fore: 2.1, aft: 1.1, blunt: 0.5, draught: 1, deck: WOOD }),
      d = h.high(0.5);
    s.box('plate', 2.2, 1.9, 3, 0, d, -3, GREY);
    s.box('plate', 2, 0.9, 6.5, 0, d, 3.4, PALE);
    gun(s, 0, h.high(0.8), -8, 0, 2, false);
    mast(s, d, -1, 6, 0.9);
    s.tube('plate', [0.9, h.high(0.05), 10.6], [0.9, h.high(0.05) + 1.4, 10.6], 0.35, BLACK, { n: 9 });
    return { funnels: [], stern: [0, 1.6, L / 2] };
  },
  drifter(s, L, B) {
    const h = hull(s, L, B, { fore: 3, aft: 1.9, blunt: 0.4, col: BLACK, deck: WOOD }),
      d = h.high(0.4);
    s.box('plank', 2.4, 2.3, 2.4, 0, d, 3, [WOOD, 0.8]);
    funnel(s, 0, d, 5.6, 0.42, 3.4, BUFF, 1.05);
    s.box('plank', 2.6, 0.7, 4, 0, h.high(0.65), -5, [WOOD, 0.7]);
    mast(s, h.high(0.75), -7, 9);
    mast(s, h.high(0.15), 9, 8);
    // the little brown sail that keeps her head to the wind
    s.quad('cloth', [0, d + 1.2, 9], [0, d + 1.2, 13.4], [0, d + 5.4, 11.6], [0, d + 7, 9.2], '#8a5a3c');
    gun(s, 0, h.high(0.85), -9.6, 0, 1.7, false);
    return { funnels: [[0, d + 3.4, 5.8]] };
  },
};
// The two 15-inch guns of a monitor in their house
function turret() {
  const s = new Shop();
  s.box('plate', 9.2, 4, 10.5, 0, 0, 0.6, GREY, { shade: [0.8, 1.05] });
  s.quad('plate', [-4.6, 0, -4.7], [-3.4, 0, -7], [-3.4, 3.6, -6.2], [-4.6, 4, -4.7], GREY);
  s.quad('plate', [3.4, 0, -7], [4.6, 0, -4.7], [4.6, 4, -4.7], [3.4, 3.6, -6.2], GREY);
  s.quad('plate', [3.4, 0, -7], [-3.4, 0, -7], [-3.4, 3.6, -6.2], [3.4, 3.6, -6.2], PALE, { both: 1 });
  s.quad('plate', [-4.6, 4, -4.7], [-3.4, 3.6, -6.2], [3.4, 3.6, -6.2], [4.6, 4, -4.7], GREY, { both: 1 });
  for (const g of [1.35, -1.35]) {
    s.tube('plate', [g, 2, -5.8], [g, 4.6, -11], 0.72, [GREY, 0.85], { n: 12, r2: 0.55 });
    s.tube('plate', [g, 4.6, -11], [g, 9.2, -20], 0.55, [GREY, 0.85], { n: 12, r2: 0.36 });
  }
  return s;
}

// White water: a bow wave that opens, and the boiled strip behind the screws. One picture, stretched for each ship
const foam = () =>
  canvas(128, 512, g => {
    g.clearRect(0, 0, 128, 512);
    const dab = (x, y, r, a) => {
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, `rgba(255,255,255,${a})`);
      f.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = f;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (let i = 0; i < 2600; i++) {
      const v = Math.random(),
        y = 6 + v * 500,
        open = 7 + 50 * v ** 0.8,
        s = Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < 0.5) dab(64 + s * (open - Math.random() ** 2 * 16 * (0.3 + v)), y, 1.5 + Math.random() * 4, 0.42 * (1 - v) ** 1.3);
      else if (v > 0.2) dab(64 + R(9 + 14 * v), y, 2 + Math.random() * 6, 0.34 * (1 - v) ** 0.8);
    }
  });

export class Navy {
  constructor({ scene, cam, fx, sound, dress }) {
    Object.assign(this, { scene, cam, fx, sound, dress, made: {}, on: [] });
  }
  // One of a kind is built once; every ship of that kind shares it
  kind(k) {
    return (this.made[k] ||= (() => {
      const s = new Shop(),
        { L, B } = SHIPS[k],
        info = BUILD[k](s, L, B);
      return { info, parts: s.meshes(this.dress.light), turret: info.turret && turret().meshes(this.dress.light) };
    })());
  }
  get water() {
    return (this._water ||= new THREE.MeshStandardMaterial({ map: foam(), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, opacity: 0.85, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  }
  begin(run) {
    this.clear();
    this.fleet = run.b.fleet;
    for (const s of this.fleet?.ships || []) {
      const k = this.kind(s.kind),
        g = new THREE.Group(),
        body = new THREE.Group();
      body.add(...k.parts.map(m => m.clone()));
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.water),
        L = s.t.L;
      wake.scale.set(s.t.B * 1.2 + L * 0.42, 1, L * 2.6);
      wake.position.set(0, 0.35, L * 0.82);
      wake.renderOrder = 1;
      wake.receiveShadow = true;
      let house = null;
      if (k.turret) {
        house = new THREE.Group();
        house.add(...k.turret.map(m => m.clone()));
        house.position.set(...k.info.turret);
        body.add(house);
      }
      g.add(body, wake);
      this.scene.add(g);
      this.on.push({ s, g, body, wake, house, info: k.info, turn: 0, want: 0, seed: Math.random() * 9 });
    }
    // the white furrow behind each float of your own seaplane
    this.me = run.me?.t.floats ? run.me : null;
    if (this.me)
      this.furrows = [-1, 1].map(k => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.water.clone());
        m.renderOrder = 1;
        m.visible = false;
        m.k = k;
        this.scene.add(m);
        return m;
      });
    this.update(0);
  }
  clear() {
    for (const m of this.furrows?.splice(0) || []) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
    this.me = null;
    for (const o of this.on.splice(0)) { this.scene.remove(o.g); o.wake.geometry.dispose(); }
    this.fleet = null;
  }
  // Tells the player what the ships have done. far, side: how far off a place is, and on which hand, for the ear
  event(e, quiet, far, side) {
    if (!this.fleet) return;
    const fx = this.fx;
    if (e.kind === 'broadside') {
      const o = this.on.find(o => o.house && Math.hypot(o.s.at[0] - e.at[0], o.s.at[1] - e.at[1]) < 90),
        p = P3(e.at);
      if (o) {
        o.want = Math.atan2(e.to[1] - e.at[1], e.to[0] - e.at[0]) - o.s.psi;
        o.turn = o.want;
        o.house.rotation.y = -o.turn;
        o.g.updateMatrixWorld(true);
        o.house.localToWorld(p.set(0, 9.6, -20.5));
      }
      const d = new THREE.Vector3(e.to[1] - e.at[1], 0, -(e.to[0] - e.at[0])).normalize();
      for (let i = 0; i < 26; i++) {
        const k = Math.random();
        fx.add({ x: p.x + R(2), y: p.y + R(1.5), z: p.z + R(2) }, i % 3 ? 0x8a6d4a : 0x5d5146, { size: 1.6 + k * 2, grow: 5 - k * 2, life: 3.5 + Math.random() * 4, heat: i < 9 ? 1.3 : 0.3, cool: 5, vel: [d.x * (10 + 34 * k) + R(5), 10 * k + R(4) + 4, d.z * (10 + 34 * k) + R(5)], drag: 1.8, lift: 0.5, alpha: 0.85 });
      }
      if (!quiet) this.sound.shell(far(p) * 0.45, side(p));
    } else if (e.kind === 'heavy') {
      const p = P3(e.at),
        wet = drowned(e.at[0], e.at[1]);
      if (wet) splash(fx, p, p.y, 1 + e.big);
      else {
        fx.blast(p.clone().add(new THREE.Vector3(0, 2, 0)), 2.6 * e.big);
        for (let i = 0; i < 22; i++) fx.add({ x: p.x + R(6), y: p.y + 2, z: p.z + R(6) }, i % 2 ? 0x4c4238 : 0x7b6a58, { size: 3, grow: 3.2, life: 9 + Math.random() * 9, vel: [R(5), 8 + Math.random() * 20, R(5)], drag: 0.9, lift: 0.3, alpha: 0.8 });
      }
      if (!quiet) this.sound.shell(far(p) * 0.5, side(p));
    } else if (e.kind === 'deck gun') {
      const p = P3(e.at);
      fx.add(p, 0x6c665c, { size: 0.8, grow: 2.4, life: 1.4, heat: 1.2, cool: 7, vel: [0, 3, 0], drag: 1, alpha: 0.7 });
      if (!quiet) this.sound.shell(far(p) * 1.2, side(p));
    } else if (e.kind === 'ship hit') {
      const p = P3(e.at);
      fx.blast(p, 1.7);
      splash(fx, p, 0, 0.8);
      if (!quiet) this.sound.shell(far(p) * 0.5, side(p));
    }
  }
  // Two strips of white water that begin under the floats, longer and wider the faster she runs
  furrow() {
    const a = this.me,
      v = a.rolling && !a.crashed ? a.speed : 0,
      big = a.t.S > 50 ? 1.5 : 1,
      long = Math.min(34, v * 1.7) * big,
      wide = (0.9 + Math.min(1.6, v * 0.09)) * big;
    for (const m of this.furrows) {
      m.visible = v > 1.2;
      if (!m.visible) continue;
      const c = Math.cos(a.psi),
        s = Math.sin(a.psi),
        x = 1.4 * big - long / 2,
        y = m.k * KEEL[a.type].apart;
      m.position.set(a.pos[1] + s * x + c * y, 0.1, -(a.pos[0] + c * x - s * y));
      m.rotation.y = -a.psi;
      m.scale.set(wide, 1, long);
      m.material.opacity = Math.min(0.5, v * 0.05);
    }
  }
  update(dt) {
    if (this.me) this.furrow();
    const f = this.fleet;
    if (!f) return;
    const t = f.b.t,
      eye = this.cam.position,
      fx = this.fx;
    for (const o of this.on) {
      const s = o.s,
        g = o.g,
        L = s.t.L,
        swell = 26 / Math.max(26, L);
      g.position.set(s.at[1], 0, -s.at[0]);
      g.rotation.y = -s.psi;
      o.body.position.y = -s.sunk + Math.sin(t * 0.7 + o.seed) * 0.35 * swell;
      o.body.rotation.set(Math.sin(t * 0.62 + o.seed * 2) * 0.035 * swell + s.sunk * 0.012, 0, s.list + Math.sin(t * 0.5 + o.seed * 3) * 0.05 * swell);
      g.visible = s.sunk < 16;
      const go = Math.min(1, s.speed / 11);
      o.wake.visible = go > 0.05;
      o.wake.scale.z = L * (0.9 + 1.7 * go);
      o.wake.position.z = -L * 0.48 + o.wake.scale.z / 2;
      const d = Math.hypot(eye.x - g.position.x, eye.z - g.position.z);
      if (!dt || !g.visible || d > 16000) continue;
      const fine = d < 5000 ? 1 : 0.45,
        at = q => o.body.localToWorld(new THREE.Vector3(...q));
      g.updateMatrixWorld(true);
      if (!s.out)
        for (const q of o.info.funnels) if (Math.random() < dt * 5 * fine * (0.35 + 0.65 * go)) fx.add(at(q), 0x2b2925, { size: 0.7 + L * 0.008, grow: 1.3 + L * 0.012, life: 7 + Math.random() * 5, vel: [R(0.6), 3 + Math.random() * 2, R(0.6)], drag: 0.5, lift: 0.25, alpha: 0.3 + 0.3 * go });
      if (s.smoke && !s.out && Math.random() < dt * 3 * fine) fx.add(at(o.info.stern || [0, 2, L / 2]), Math.random() < 0.5 ? 0xb9b8b2 : 0x9d9c96, { size: 4.5, grow: 2.1, life: 40 + Math.random() * 20, vel: [R(0.8), 1.2, R(0.8)], drag: 0.4, lift: 0.02, alpha: 0.72 });
      for (const h of s.hit) {
        const age = t - h.t,
          k = Math.min(1, age / 3) * Math.max(0, 1 - age / 260) * (s.sunk > 6 ? 0.3 : 1),
          p = at([R(1.5), 3, -h.x * L]);
        if (age < 0 || k < 0.03) continue;
        for (let n = dt * 16 * k; n > 0; n--) if (Math.random() < n) fx.tongue(p, { x: R(0.4), y: 1, z: R(0.4) }, { x: 0, y: 3, z: 0 }, 1.1 * k + 0.4, 5 * k + 1, 0.6, 1);
        if (Math.random() < dt * 6 * k) fx.add(p, 0x1f1b18, { size: 2, grow: 3, life: 11 + Math.random() * 6, heat: 0.6, cool: 0.8, vel: [R(1), 6, R(1)], drag: 0.3, lift: 0.4, alpha: 0.85 });
      }
    }
  }
}
