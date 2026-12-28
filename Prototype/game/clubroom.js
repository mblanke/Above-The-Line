// The mess, as a room you can walk into: a hut with real window openings, a brick fireplace, armchairs, a long table, a bar, a piano and a gramophone.
// The room is invented. What hangs on its walls is not: the names on the board, the losses and the map come from the campaign you are flying.
// No lamp is added to the scene (every surface in the game would have to be drawn by a new program). The light of the windows, the lamps and the fire is worked out once for each corner of the room instead,
// and only the sun, through the windows, and the flicker of the fire are worked out in every picture.
import * as THREE from 'three';
import { canvas } from './models.js';
import { hash } from './country.js';
import { Shop, material, learn } from './maker.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  { PI, sin, cos, abs, min, max, sign, sqrt, hypot, floor, round } = Math;
const FOOT = -0.9,
  FLOOR = 0.2,
  E = 2.75, // height of the walls
  R = 4.3, // and of the ridge
  T = 0.14; // how thick the walls are
const S = 512;
const blot = (g, n, col, a, lo, hi, key) => {
  for (let i = 0; i < n; i++) {
    const x = hash(i, key) * S,
      y = hash(i, key + 1) * S,
      r = lo + hash(i, key + 2) * (hi - lo);
    for (const p of [-S, 0, S])
      for (const q of [-S, 0, S]) {
        const f = g.createRadialGradient(x + p, y + q, 0, x + p, y + q, r);
        f.addColorStop(0, `rgba(${col},${a})`);
        f.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = f;
        g.fillRect(x + p - r, y + q - r, r * 2, r * 2);
      }
  }
};
learn('leather', [
  0.8,
  g => {
    g.fillStyle = '#d8d0c8';
    g.fillRect(0, 0, S, S);
    blot(g, 40, '255,240,220', 0.16, 20, 110, 3);
    blot(g, 46, '40,20,10', 0.2, 10, 80, 13);
    g.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = hash(i, 31) * S,
        y = hash(i, 32) * S,
        a = hash(i, 33) * 6.3;
      g.strokeStyle = `rgba(30,14,8,${0.05 + hash(i, 34) * 0.12})`;
      g.lineWidth = 0.6 + hash(i, 35);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + cos(a) * 14, y + sin(a) * 14, x + cos(a + 0.7) * 26, y + sin(a + 0.7) * 26);
      g.stroke();
    }
  },
  g => {
    g.fillStyle = '#888';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.25)';
      const r = 1 + hash(i, 5) * 3;
      g.fillRect(hash(i, 6) * S, hash(i, 7) * S, r, r);
    }
  },
  0.5,
  1.5,
]);
learn('china', [
  1,
  g => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, S, S);
  },
  null,
  0.22,
  0,
]);
learn('linen', [
  1.6,
  g => {
    g.fillStyle = '#efece4';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 2) {
      g.fillStyle = `rgba(90,84,70,${0.02 + hash(i, 1) * 0.05})`;
      g.fillRect(i, 0, 1, S);
      g.fillRect(0, i, S, 1);
    }
    blot(g, 14, '120,96,60', 0.08, 14, 60, 41);
    for (const x of [128, 384]) {
      g.fillStyle = 'rgba(80,76,66,.14)';
      g.fillRect(x, 0, 3, S);
      g.fillRect(0, x, S, 3);
    }
  },
  null,
  0.9,
  0,
]);

// ---------- light worked out beforehand ----------
export const LIGHT = {
  day: { value: new THREE.Color(1, 1, 1) },
  lamp: { value: new THREE.Color(1, 0.62, 0.3) },
  fire: { value: new THREE.Color(1, 0.52, 0.22) },
  shine: { value: 0.3 },
};
const lit = {};
export function indoors(k, env, base = material(k, env)) {
  return (lit[k] ||= (() => {
    const m = base.clone(),
      was = base.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      was?.call(base, s, r);
      Object.assign(s.uniforms, { gDay: LIGHT.day, gLamp: LIGHT.lamp, gFire: LIGHT.fire, gShine: LIGHT.shine });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow; uniform vec3 gDay, gLamp, gFire; uniform float gShine;')
        .replace(
          '#include <aomap_fragment>',
          '{ vec3 around = vGlow.x * gDay + vGlow.y * gLamp + vGlow.z * gFire; reflectedLight.indirectDiffuse = diffuseColor.rgb * around; reflectedLight.indirectSpecular *= gShine; }',
        );
    };
    m.customProgramCacheKey = () => 'indoors' + (base.bumpMap ? 1 : 0);
    m.name = k;
    return m;
  })());
}
// Does the straight line from p to q pass through a box [x0, y0, z0, x1, y1, z1]?
const through = (p, d, b) => {
  let a = 0.02,
    z = 0.98;
  for (let i = 0; i < 3; i++) {
    if (abs(d[i]) < 1e-7) {
      if (p[i] <= b[i] || p[i] >= b[i + 3]) return false;
      continue;
    }
    let u = (b[i] - p[i]) / d[i],
      v = (b[i + 3] - p[i]) / d[i];
    if (u > v) [u, v] = [v, u];
    if (u > a) a = u;
    if (v < z) z = v;
    if (a >= z) return false;
  }
  return z - a > 0.004;
};
const RAYS = Array.from({ length: 14 }, (_, i) => {
  const r = sqrt((i + 0.5) / 14),
    a = i * 2.39996;
  return [r * cos(a), r * sin(a), sqrt(1 - r * r)];
});
// panes: [centre, inward way, area]; lamps, fires: [place, strength]; things: boxes that stand in the way of light
function shine(geometry, { panes, lamps, fires, things, base }) {
  const P = geometry.attributes.position.array,
    N = geometry.attributes.normal.array,
    n = P.length / 3,
    G = new Float32Array(n * 3),
    seen = new Map();
  for (let i = 0; i < n; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
      m = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]],
      key = p.map(v => round(v * 40)).join() + m.map(v => round(v * 3)).join();
    let g = seen.get(key);
    if (!g) {
      const at = p.map((v, j) => v + m[j] * 0.012),
        blocked = d => things.some(b => through(at, d, b));
      // the light that comes from everywhere, less where furniture stands over it
      const up = abs(m[1]) < 0.9 ? V(0, 1, 0) : V(1, 0, 0),
        w = V(...m),
        u = up.cross(w).normalize(),
        v = w.clone().cross(u);
      let open = 0;
      for (const [a, b, c] of RAYS)
        if (!blocked([0, 1, 2].map(j => (u.getComponent(j) * a + v.getComponent(j) * b + m[j] * c) * 0.9))) open++;
      open /= RAYS.length;
      let day = base * open * open * (0.8 + 0.2 * m[1] * (m[1] > 0 ? 1 : -0.4)),
        lamp = 0.05 * open,
        fire = 0;
      for (const [c, way, area] of panes) {
        const d = c.map((q, j) => q - at[j]),
          r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
          r = sqrt(r2),
          a = (m[0] * d[0] + m[1] * d[1] + m[2] * d[2]) / r,
          b = -(way[0] * d[0] + way[2] * d[2]) / r;
        if (a <= -0.15 || b <= 0) continue;
        day += ((1.9 * area * max(0, a * 0.8 + 0.2) * b) / (PI * r2 + area)) * (blocked(d) ? 0.15 : 1);
      }
      for (const [list, f] of [
        [lamps, 1],
        [fires, 2],
      ])
        for (const [c, k] of list) {
          const d = c.map((q, j) => q - at[j]),
            r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2,
            a = (m[0] * d[0] + m[1] * d[1] + m[2] * d[2]) / sqrt(r2),
            l = ((k * max(0, a * 0.8 + 0.2)) / (r2 + 0.35)) * (blocked(d) ? 0.15 : 1);
          f === 1 ? (lamp += l) : (fire += l);
        }
      seen.set(key, (g = [day, lamp, fire]));
    }
    G.set(g, i * 3);
  }
  geometry.setAttribute('glow', new THREE.BufferAttribute(G, 3));
}

// ---------- pictures on the walls, in one sheet ----------
const A = 2048,
  hand = (g, size, bold = '') => (g.font = `${bold} ${size}px "Special Elite", "Courier New", monospace`);
// Each: [x, y, w, h] on the sheet
const PLATE = {
  map: [0, 0, 1100, 900],
  roster: [1100, 0, 700, 900],
  paper: [0, 900, 560, 760],
  keys: [560, 900, 1200, 130],
  clock: [560, 1040, 256, 256],
  darts: [820, 1040, 400, 400],
  cloth: [1230, 1040, 560, 560],
  picture1: [560, 1450, 330, 250],
  picture2: [895, 1450, 330, 250],
  score: [0, 1670, 300, 370],
  book: [310, 1710, 420, 320],
  label: [740, 1710, 128, 128],
  record: [880, 1710, 330, 330],
  rug: [1230, 1610, 640, 430],
};
function sheetOf({ map, men, name, won, theirs, paper }) {
  const c = document.createElement('canvas');
  c.width = c.height = A;
  const g = c.getContext('2d'),
    box = (k, f) => {
      const [x, y, w, h] = PLATE[k];
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.translate(x, y);
      f(w, h);
      g.restore();
    },
    grime = (w, h, k, n = 40, a = 0.08) => {
      for (let i = 0; i < n; i++) {
        const x = hash(i, k) * w,
          y = hash(i, k + 1) * h,
          r = 10 + hash(i, k + 2) * w * 0.2,
          f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(70,46,20,${a})`);
        f.addColorStop(1, 'rgba(70,46,20,0)');
        g.fillStyle = f;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };
  g.fillStyle = '#888';
  g.fillRect(0, 0, A, A);
  box('map', (w, h) => {
    g.fillStyle = '#d9cba6';
    g.fillRect(0, 0, w, h);
    if (map) g.drawImage(map, 14, 14, w - 28, h - 28);
    grime(w, h, 61);
    g.strokeStyle = 'rgba(60,44,24,.35)';
    g.lineWidth = 3;
    for (const x of [w / 3, (w * 2) / 3]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
  });
  // the board with the names: chalk, and a line through those who are gone
  box('roster', (w, h) => {
    g.fillStyle = '#20261f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(210,215,200,${0.015 + hash(i, 71) * 0.03})`;
      g.lineWidth = 20 + hash(i, 72) * 50;
      g.beginPath();
      const y = hash(i, 73) * h;
      g.moveTo(hash(i, 74) * w, y);
      g.quadraticCurveTo(w / 2, y + 60, hash(i, 75) * w, y - 20);
      g.stroke();
    }
    g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(238,236,222,.92)';
    g.textAlign = 'center';
    hand(g, name.length > 18 ? 40 : 56);
    g.fillText(name, w / 2, 84);
    g.fillRect(50, 108, w - 100, 3);
    g.textAlign = 'left';
    const l = men.slice(0, 13),
      step = min(74, (h - 200) / max(1, l.length));
    l.forEach((m, i) => {
      const y = 176 + i * step;
      hand(g, min(42, step * 0.66));
      g.fillStyle = m.gone ? 'rgba(200,200,190,.42)' : m.me ? 'rgba(250,236,170,.95)' : 'rgba(236,234,220,.9)';
      g.fillText(m.name, 56 + hash(i, 81) * 6, y);
      if (m.kills) {
        g.textAlign = 'right';
        g.fillText(m.kills > 10 ? String(m.kills) : 'IIIII IIIII'.slice(0, m.kills + (m.kills > 5 ? 1 : 0)), w - 60, y);
        g.textAlign = 'left';
      }
      if (m.gone) {
        g.strokeStyle = 'rgba(236,234,220,.8)';
        g.lineWidth = 4;
        const q = g.measureText(m.name).width;
        g.beginPath();
        g.moveTo(48, y - 10 + hash(i, 82) * 5);
        g.lineTo(66 + q, y - 15 + hash(i, 83) * 6);
        g.stroke();
      }
    });
    if (won != null) {
      hand(g, 32);
      g.fillStyle = 'rgba(236,234,220,.7)';
      g.fillText(`Confirmed, all told: ${won}`, 56, h - 34);
    }
  });
  box('paper', (w, h) => {
    if (paper) g.drawImage(paper, 0, 0, w, h);
    else {
      g.fillStyle = '#ddd6c2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#26221c';
      g.textAlign = 'center';
      g.font = 'bold 54px "League Gothic", Impact, serif';
      g.fillText('NEWS OF THE WAR', w / 2, 66);
      g.fillRect(24, 84, w - 48, 3);
      for (let q = 0; q < 4; q++)
        for (let i = 0; i < 72; i++) {
          if (q > 1 && i > 6 && i < 34) continue;
          g.fillStyle = `rgba(38,34,28,${i % 18 === 0 ? 0.85 : 0.5})`;
          g.fillRect(26 + q * 130, 100 + i * 8.9, (i % 9 === 8 ? 60 : 112) + hash(i, q) * 6, i % 18 === 0 ? 6 : 2.6);
        }
      g.fillStyle = '#8b8474';
      g.fillRect(286, 158, 248, 244);
    }
    grime(w, h, 91, 20, 0.07);
  });
  box('keys', (w, h) => {
    g.fillStyle = '#e9e2cf';
    g.fillRect(0, 0, w, h);
    const n = 52,
      q = w / n;
    for (let i = 0; i <= n; i++) {
      g.fillStyle = 'rgba(40,32,24,.8)';
      g.fillRect(i * q - 1, 0, 2, h);
    }
    for (let i = 0; i < n; i++) if (![2, 6].includes(i % 7)) ((g.fillStyle = '#17120f'), g.fillRect((i + 0.68) * q, 0, q * 0.62, h * 0.62));
  });
  box('clock', w => {
    g.translate(w / 2, w / 2);
    g.fillStyle = '#ece5d2';
    g.fillRect(-w, -w, w * 2, w * 2);
    g.fillStyle = '#1c1814';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 30px Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) =>
      g.fillText(t, sin((i * PI) / 6) * 96, -cos((i * PI) / 6) * 96),
    );
  });
  box('darts', w => {
    g.translate(w / 2, w / 2);
    g.fillStyle = '#2a1c12';
    g.fillRect(-w, -w, w * 2, w * 2);
    for (let i = 0; i < 20; i++)
      for (const [r0, r1, a, b] of [
        [0, 150, '#c9b27e', '#221b15'],
        [88, 98, '#8f2a1e', '#2f5138'],
        [142, 152, '#8f2a1e', '#2f5138'],
      ]) {
        g.fillStyle = i % 2 ? a : b;
        g.beginPath();
        g.arc(0, 0, r1, ((i - 0.5) * PI) / 10, ((i + 0.5) * PI) / 10);
        g.arc(0, 0, r0, ((i + 0.5) * PI) / 10, ((i - 0.5) * PI) / 10, true);
        g.fill();
      }
    for (const [r, k] of [
      [18, '#2f5138'],
      [8, '#8f2a1e'],
    ]) {
      g.fillStyle = k;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
    }
    g.fillStyle = '#d8d0bc';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 22px Barlow, sans-serif';
    [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].forEach((n, i) =>
      g.fillText(n, sin((i * PI) / 10) * 173, -cos((i * PI) / 10) * 173),
    );
    grime(w, w, 101, 16, 0.2);
  });
  // a piece of linen cut from a wing: the mark of the other side
  box('cloth', (w, h) => {
    g.fillStyle = theirs ? '#b9ab86' : '#c9bd98';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    if (theirs)
      for (const [r, k] of [
        [210, '#243a66'],
        [140, '#e4dcc6'],
        [70, '#9a2a22'],
      ]) {
        g.fillStyle = k;
        g.beginPath();
        g.arc(0, 0, r, 0, 7);
        g.fill();
      }
    else
      for (const [k, o] of [
        ['#e8e2d0', 16],
        ['#17140f', 0],
      ]) {
        g.fillStyle = k;
        for (let i = 0; i < 4; i++) {
          g.save();
          g.rotate((i * PI) / 2);
          g.beginPath();
          g.moveTo(-24 - o, 10);
          g.quadraticCurveTo(-34 - o, -110, -92 - o, -196 - o);
          g.lineTo(92 + o, -196 - o);
          g.quadraticCurveTo(34 + o, -110, 24 + o, 10);
          g.fill();
          g.restore();
        }
      }
    g.translate(-w / 2, -h / 2);
    for (let i = 0; i < w; i += 3) {
      g.fillStyle = `rgba(40,30,16,${0.03 + hash(i, 111) * 0.05})`;
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
    grime(w, h, 113, 30, 0.12);
    g.fillStyle = '#14100c';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(60 + hash(i, 117) * (w - 120), 60 + hash(i, 118) * (h - 120), 5 + hash(i, 119) * 3, 0, 7);
      g.fill();
    }
  });
  // two small pictures: a road with poplars, and a sea
  for (const [k, sea] of [
    ['picture1', 0],
    ['picture2', 1],
  ])
    box(k, (w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, sea ? '#8fa3ab' : '#b9b08c');
      f.addColorStop(0.55, '#e3d8b4');
      f.addColorStop(0.56, sea ? '#5d7a7c' : '#8a8a55');
      f.addColorStop(1, sea ? '#36504f' : '#5c5a34');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      if (sea)
        for (let i = 0; i < 70; i++) {
          g.fillStyle = 'rgba(230,232,214,.3)';
          g.fillRect(hash(i, 121) * w, h * 0.57 + hash(i, 122) ** 2 * h * 0.42, 8 + hash(i, 123) * 26, 1.6);
        }
      else {
        g.fillStyle = '#c4b283';
        g.beginPath();
        g.moveTo(w * 0.5, h * 0.56);
        g.lineTo(w * 0.24, h);
        g.lineTo(w * 0.72, h);
        g.fill();
        for (let i = 0; i < 7; i++)
          for (const o of [-1, 1]) {
            const t = (i + 1) / 7,
              x = w / 2 + o * (6 + t * t * w * 0.4),
              s = t * t * h * 0.75 + 8;
            g.fillStyle = i % 2 ? '#3f4a28' : '#4b552e';
            g.beginPath();
            g.ellipse(x, h * 0.57 + t * t * h * 0.3 - s * 0.5, s * 0.1, s * 0.5, 0, 0, 7);
            g.fill();
          }
      }
    });
  box('score', (w, h) => {
    g.fillStyle = '#e8e0c8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = '#2a241c';
    for (let r = 0; r < 6; r++) {
      const y = 50 + r * 52;
      for (let i = 0; i < 5; i++) g.fillRect(20, y + i * 6, w - 40, 1.2);
      for (let i = 0; i < 16; i++) {
        const x = 34 + i * 15 + hash(i, r) * 4,
          q = y + hash(i, r + 7) * 24;
        g.beginPath();
        g.ellipse(x, q, 4, 3, -0.4, 0, 7);
        g.fill();
        g.fillRect(x + 3, q - 18, 1.2, 18);
      }
    }
  });
  box('book', (w, h) => {
    g.fillStyle = '#e9e1cb';
    g.fillRect(0, 0, w, h);
    const f = g.createLinearGradient(w * 0.42, 0, w * 0.58, 0);
    f.addColorStop(0, 'rgba(80,60,30,0)');
    f.addColorStop(0.5, 'rgba(60,44,20,.6)');
    f.addColorStop(1, 'rgba(80,60,30,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(30,36,70,.75)';
    g.lineWidth = 1.6;
    for (const o of [18, w / 2 + 18])
      for (let r = 0; r < 14; r++) {
        if (hash(r, o) < 0.12) continue;
        g.beginPath();
        for (let x = 0; x < (w / 2 - 40) * (0.6 + hash(r, o + 1) * 0.4); x += 3)
          g.lineTo(o + x, 30 + r * 20 + sin(x * 0.9 + r) * 3 * hash(x, r));
        g.stroke();
      }
  });
  box('label', (w, h) => {
    g.fillStyle = '#d8c89a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a2a1c';
    g.fillRect(8, 12, w - 16, 26);
    g.fillStyle = '#3a3428';
    for (const y of [56, 70, 84, 104]) g.fillRect(20, y, w - 40, 5);
  });
  box('record', w => {
    g.translate(w / 2, w / 2);
    g.fillStyle = '#16130f';
    g.fillRect(-w, -w, w * 2, w * 2);
    for (let r = 58; r < 160; r += 2.4) {
      g.strokeStyle = `rgba(120,112,100,${0.12 + hash(r | 0, 5) * 0.16})`;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    }
    g.fillStyle = '#8a2f22';
    g.beginPath();
    g.arc(0, 0, 50, 0, 7);
    g.fill();
    g.fillStyle = '#e8d9a8';
    g.fillRect(-28, -26, 56, 5);
    g.fillRect(-20, 16, 40, 4);
    g.fillStyle = '#ddd';
    g.beginPath();
    g.arc(0, 0, 4, 0, 7);
    g.fill();
  });
  box('rug', (w, h) => {
    g.fillStyle = '#5a1f1b';
    g.fillRect(0, 0, w, h);
    for (const [m, k] of [
      [16, '#c0a368'],
      [26, '#26324a'],
      [58, '#c0a368'],
      [66, '#6b2620'],
    ]) {
      g.fillStyle = k;
      g.fillRect(m, m, w - m * 2, h - m * 2);
    }
    const star = (x, y, r, k) => {
      g.fillStyle = k;
      g.beginPath();
      for (let i = 0; i < 16; i++) g.lineTo(x + cos((i * PI) / 8) * r * (i % 2 ? 0.55 : 1), y + sin((i * PI) / 8) * r * (i % 2 ? 0.55 : 1));
      g.fill();
    };
    for (let i = 0; i < 15; i++) {
      star(42 + (i * (w - 84)) / 14, 42, 11, '#a8874f');
      star(42 + (i * (w - 84)) / 14, h - 42, 11, '#a8874f');
    }
    for (let i = 1; i < 9; i++) for (const x of [42, w - 42]) star(x, 42 + (i * (h - 84)) / 9, 11, '#a8874f');
    for (const [x, r] of [
      [0.3, 62],
      [0.5, 84],
      [0.7, 62],
    ]) {
      star(w * x, h / 2, r, '#26324a');
      star(w * x, h / 2, r * 0.74, '#b8965a');
      star(w * x, h / 2, r * 0.46, '#6b2620');
      star(w * x, h / 2, r * 0.2, '#d8c48c');
    }
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = `rgba(20,10,6,${0.05 + hash(y, 131) * 0.12})`;
      g.fillRect(0, y, w, 1);
    }
    grime(w, h, 133, 40, 0.12);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// A plate laid on four corners, anticlockwise from the bottom left
function print(s, k, a, b, c, d, bright = 1, cut = [0, 0, 1, 1]) {
  const [x, y, w, h] = PLATE[k],
    U = u => (x + 1.5 + (cut[0] + (cut[2] - cut[0]) * u) * (w - 3)) / A,
    W = v => 1 - (y + 1.5 + (cut[1] + (cut[3] - cut[1]) * (1 - v)) * (h - 3)) / A,
    n = V(...b)
      .sub(V(...a))
      .cross(V(...d).sub(V(...a)))
      .normalize()
      .toArray();
  for (const [p, u, v] of [
    [a, 0, 0],
    [b, 1, 0],
    [c, 1, 1],
    [a, 0, 0],
    [c, 1, 1],
    [d, 0, 1],
  ])
    s.put('print', p, [U(u), W(v)], ['#ffffff', bright], n);
}
learn('print', [1, () => {}, null, 0.8, 0]);

// ---------- joinery ----------
const turned = (s, x, y, z, ry, f, rx = 0) => {
  const was = s.m.clone();
  s.m.multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V(1, 1, 1)));
  f();
  s.m.copy(was);
};
const pw = (v, e) => sign(v) * abs(v) ** e;
// A stuffed shape: a box whose edges are as round as e says (1 an egg, .1 nearly square)
const pad = (s, k, w, h, d, x, y, z, col, { e = 0.35, nu = 20, nv = 10 } = {}) =>
  s.sheet(
    k,
    nu,
    nv,
    (u, v) => {
      const a = -u * 2 * PI,
        b = (min(0.999, max(0.001, v)) - 0.5) * PI,
        c = pw(cos(b), e);
      return [x + (w / 2) * c * pw(cos(a), e), y + h / 2 + (h / 2) * pw(sin(b), e), z + (d / 2) * c * pw(sin(a), e)];
    },
    (u, v) => [col, 0.72 + 0.28 * v],
    { size: [2 * (w + d) * 0.8, h * 1.3] },
  );
// Anything turned on a lathe: [radius, height] from the bottom up
const lathe = (s, k, x, y, z, line, col, { n = 14, scale = 1 } = {}) =>
  s.sheet(
    k,
    n,
    line.length - 1,
    (u, v) => {
      const q = min(line.length - 1.0001, v * (line.length - 1)),
        i = floor(q),
        f = q - i,
        r = (line[i][0] + (line[i + 1][0] - line[i][0]) * f) * scale,
        a = -u * 2 * PI;
      return [x + r * cos(a), y + (line[i][1] + (line[i + 1][1] - line[i][1]) * f) * scale, z + r * sin(a)];
    },
    col,
    { size: [0.4, 0.3] },
  );
const OAK = '#7a5a3a',
  DARK = '#54392a',
  BRASS = '#c79a4a',
  BLACK = '#1c1a18';
const BOTTLE = [
  [0, 0],
  [0.037, 0.002],
  [0.038, 0.17],
  [0.034, 0.2],
  [0.015, 0.235],
  [0.0135, 0.29],
  [0.0165, 0.292],
  [0.0165, 0.305],
  [0, 0.306],
];
const GLASS = [
  [0, 0],
  [0.03, 0.002],
  [0.036, 0.095],
  [0.032, 0.095],
  [0.027, 0.012],
  [0, 0.01],
];
const MUG = [
  [0, 0],
  [0.04, 0.001],
  [0.042, 0.085],
  [0.038, 0.085],
  [0.036, 0.01],
  [0, 0.01],
];
const PLATEWARE = [
  [0, 0.004],
  [0.07, 0.004],
  [0.125, 0.02],
  [0.127, 0.024],
  [0.07, 0.011],
  [0, 0.01],
];
const bottle = (s, x, y, z, col = '#24341f', size = 1) => {
  lathe(s, 'china', x, y, z, BOTTLE, [col, 1], { n: 12, scale: size });
  const r = 0.0388 * size;
  s.sheet('china', 6, 1, (u, v) => [x + r * cos(1 - u * 2), y + (0.07 + v * 0.08) * size, z + r * sin(1 - u * 2)], ['#cdbf96', 1], {
    size: [0.1, 0.1],
  });
};
const chair = (s, x, z, ry, col = '#6b4a2c') =>
  turned(s, x, FLOOR, z, ry, () => {
    lathe(
      s,
      'plank',
      0,
      0.43,
      0,
      [
        [0, 0],
        [0.2, 0],
        [0.212, 0.012],
        [0.205, 0.03],
        [0, 0.034],
      ],
      [col, 1.1],
      { n: 18 },
    );
    for (const [a, b] of [
      [-0.14, 0.14],
      [0.14, 0.14],
    ])
      s.tube('plank', [a * 1.25, 0, b * 1.25], [a, 0.44, b], 0.013, [col, 0.85], { r2: 0.017, n: 8 });
    // the back legs run on into one bent hoop
    const hoop = r =>
      [...Array(13)].map((_, i) => {
        const t = i / 12,
          a = PI * t;
        return [-cos(a) * r, 0.44 + sin(a) ** 0.62 * (0.47 - (0.19 - r) * 1.3), -0.15 - 0.09 * sin(a)];
      });
    for (const o of [-1, 1]) s.tube('plank', [o * 0.19, 0, -0.24], [o * 0.18, 0.45, -0.15], 0.014, [col, 0.85], { r2: 0.016, n: 8 });
    for (const r of [0.18, 0.115]) {
      const h = hoop(r);
      for (let i = 0; i < 12; i++) s.tube('plank', h[i], h[i + 1], r > 0.15 ? 0.015 : 0.011, [col, 1], { n: 7, caps: false });
    }
    const ring = [...Array(13)].map((_, i) => [cos((i / 12) * 2 * PI) * 0.155, 0.2, sin((i / 12) * 2 * PI) * 0.155]);
    for (let i = 0; i < 12; i++) s.tube('plank', ring[i], ring[i + 1], 0.009, [col, 0.8], { n: 6, caps: false });
  });
const armchair = (s, x, z, ry, col) =>
  turned(s, x, FLOOR, z, ry, () => {
    for (const a of [-0.3, 0.3])
      for (const b of [-0.3, 0.32])
        lathe(
          s,
          'plank',
          a,
          0,
          b,
          [
            [0.016, 0],
            [0.02, 0.02],
            [0.03, 0.09],
            [0.024, 0.11],
          ],
          [DARK, 1],
          { n: 8 },
        );
    pad(s, 'leather', 0.76, 0.24, 0.78, 0, 0.09, 0, [col, 0.8][0], { e: 0.16 });
    pad(s, 'leather', 0.54, 0.17, 0.62, 0, 0.3, 0.09, col, { e: 0.3, nu: 28, nv: 12 });
    for (const o of [-1, 1]) {
      pad(s, 'leather', 0.17, 0.46, 0.76, o * 0.345, 0.12, 0.01, col, { e: 0.3, nu: 24, nv: 12 });
      pad(s, 'leather', 0.2, 0.15, 0.8, o * 0.35, 0.49, 0.02, col, { e: 0.55, nu: 24, nv: 12 });
      pad(s, 'leather', 0.14, 0.42, 0.26, o * 0.31, 0.55, -0.24, col, { e: 0.45, nu: 20, nv: 12 });
    }
    turned(
      s,
      0,
      0.3,
      -0.27,
      0,
      () => {
        pad(s, 'leather', 0.74, 0.72, 0.2, 0, 0, 0, col, { e: 0.3, nu: 28, nv: 14 });
        pad(s, 'leather', 0.52, 0.52, 0.12, 0, 0.12, 0.1, col, { e: 0.36, nu: 28, nv: 14 });
        for (const a of [-0.13, 0, 0.13])
          for (const b of [0.3, 0.46]) pad(s, 'leather', 0.022, 0.022, 0.012, a, b, 0.163, DARK, { e: 1, nu: 8, nv: 6 });
      },
      -0.17,
    );
  });
const frame = (s, x, y, z, w, h, face, k, col = DARK) =>
  turned(s, x, y, z, face, () => {
    const q = 0.035;
    print(s, k, [-w / 2, 0, 0.012], [w / 2, 0, 0.012], [w / 2, h, 0.012], [-w / 2, h, 0.012]);
    for (const [a, b, c, d] of [
      [w + q * 2, q, 0, -q],
      [w + q * 2, q, 0, h],
    ])
      s.box('plank', a, b, 0.03, c, d, 0.01, [col, 1.2], { turn: true });
    for (const o of [-1, 1]) s.box('plank', q, h, 0.03, o * (w / 2 + q / 2), 0, 0.01, [col, 1.2]);
  });

// ---------- the room ----------
export class Clubroom {
  // w: { env, ground, flash }, o: { mess: {n, e, turn, L, D}, theirs, col, map (canvas), men, name, won, paper (canvas or null), hour }
  constructor(w, o) {
    this.w = w;
    this.o = o;
    const { L, D } = o.mess,
      X = L / 2,
      Z = D / 2,
      n = round(L / 2.4),
      d = floor(n / 2),
      col = o.col || '#9a8d74';
    Object.assign(this, { X, Z, door: -X + ((d + 0.5) * L) / n });
    const g = (this.group = new THREE.Group());
    this.foot = w.ground(o.mess.n, o.mess.e);
    g.position.set(o.mess.e, this.foot, -o.mess.n);
    g.rotation.y = o.mess.turn;
    g.updateMatrixWorld(true);
    this.back = g.matrixWorld.clone().invert();
    const win = i => -X + ((i + 0.5) * L) / n,
      gap = i => -X + (i * L) / n,
      near = x => gap(max(1, min(n - 1, round(((x + X) * n) / L)))); // the piece of wall between two windows nearest to x
    const out = new Shop(),
      s = new Shop(),
      panes = [],
      things = []; // boxes in the way of light
    const holes_ = {};
    // ---- walls with real openings, planks outside and in
    for (const f of [1, -1]) {
      const holes = (holes_[f] = Array.from({ length: n }, (_, i) =>
          f > 0 && i === d ? [win(i) - 0.5, win(i) + 0.5, FLOOR, 2.25] : [win(i) - 0.525, win(i) + 0.525, 1.15, 2.15],
        )),
        zo = f * Z,
        zi = f * (Z - T),
        face = (S_, k, z, way, lo, hi, c, cell) => {
          const piece = (a, b, y0, y1) => {
            if (b - a < 0.01 || y1 - y0 < 0.01) return;
            const nu = max(1, round((b - a) / cell)),
              nv = max(1, round((y1 - y0) / cell));
            for (let i = 0; i < nu; i++)
              for (let j = 0; j < nv; j++) {
                const x0 = a + ((b - a) * i) / nu,
                  x1 = a + ((b - a) * (i + 1)) / nu,
                  v0 = y0 + ((y1 - y0) * j) / nv,
                  v1 = y0 + ((y1 - y0) * (j + 1)) / nv,
                  q =
                    way > 0
                      ? [
                          [x0, v0, z],
                          [x1, v0, z],
                          [x1, v1, z],
                          [x0, v1, z],
                        ]
                      : [
                          [x1, v0, z],
                          [x0, v0, z],
                          [x0, v1, z],
                          [x1, v1, z],
                        ];
                S_.quad(k, ...q, c(v0, v1), { off: [way > 0 ? x0 : -x1, v0] });
              }
          };
          let x = -X;
          for (const [a, b, y0, y1] of holes) {
            piece(x, a, lo, hi);
            piece(a, b, lo, y0);
            piece(a, b, y1, hi);
            x = b;
          }
          piece(x, X, lo, hi);
        };
      face(out, 'plank', zo, f, FOOT, E, (a, b) => [col, 0.8 + 0.1 * (a + b)], 9);
      // boarded to the height of a chair, limewash above
      face(s, 'plank', zi, -f, FLOOR, 1.02, () => ['#7d7552', 1], 0.42);
      face(s, 'plank', zi, -f, 1.02, E, () => ['#ded4b8', 1], 0.42);
      s.box('plank', L - 0.2, 0.05, 0.05, 0, 1.0, f * (Z - T - 0.02), [DARK, 1.3], { turn: true });
      holes.forEach(([a, b, y0, y1], i) => {
        const isDoor = f > 0 && i === d,
          z = f * (Z - T / 2),
          c = isDoor ? '#5e604a' : '#d8d2c0',
          m = (a + b) / 2;
        // the frame lines the hole through the thickness of the wall
        for (const S_ of [s]) {
          S_.box('plank', 0.05, y1 - y0 + 0.1, T + 0.08, a - 0.02, y0 - 0.05, z, [c, 1]);
          S_.box('plank', 0.05, y1 - y0 + 0.1, T + 0.08, b + 0.02, y0 - 0.05, z, [c, 1]);
          S_.box('plank', b - a + 0.14, 0.06, T + 0.1, m, y1, z, [c, 1], { turn: true });
          if (!isDoor) S_.box('plank', b - a + 0.2, 0.05, T + 0.2, m, y0 - 0.05, z - f * 0.03, [c, 1], { turn: true });
        }
        if (isDoor) {
          s.box('plank', 1.0, 0.04, T + 0.1, m, FLOOR - 0.03, z, [DARK, 1.4], { turn: true });
          panes.push([[m, 1.2, f * (Z - T)], [0, 0, -f], 1.9]);
          return;
        }
        for (const q of [-0.175, 0.175]) s.box('plank', 0.028, y1 - y0, 0.03, m + q, y0, z, [c, 1]);
        s.box('plank', b - a, 0.028, 0.03, m, (y0 + y1) / 2, z, [c, 1], { turn: true });
        panes.push([[m, 1.65, f * (Z - T)], [0, 0, -f], 1.0]);
        // curtains, drawn aside
        for (const q of [-1, 1]) {
          const x0 = m + q * 0.74,
            cloth = o.theirs ? '#6c7460' : '#8a6a52';
          s.sheet(
            'cloth',
            22,
            7,
            (u, v) => [
              x0 - q * u * 0.3 * (0.75 + 0.25 * v),
              0.98 + v * 1.36,
              f * (Z - T - 0.07) + sin(u * 26 + i) * 0.022 * (1.15 - v * 0.6),
            ],
            (u, v) => [cloth, 0.8 + 0.2 * v + 0.12 * cos(u * 26 + i + 0.8)],
            { size: [0.5, 1.3], flip: q * f < 0 },
          );
        }
        s.tube('metal', [m - 0.84, 2.35, f * (Z - T - 0.07)], [m + 0.84, 2.35, f * (Z - T - 0.07)], 0.011, [BRASS, 0.8], { n: 6 });
      });
    }
    // ---- the ends
    for (const f of [1, -1]) {
      const p = (x, y, z) => [f * x, y, z],
        q = f > 0 ? 1 : -1;
      out.quad('plank', p(X, FOOT, q * Z), p(X, FOOT, -q * Z), p(X, E, -q * Z), p(X, E, q * Z), [col, 1], { shade: [0.75, 1] });
      out.quad('plank', p(X, E, q * Z), p(X, E, -q * Z), p(X, R - 0.05, 0), p(X, R - 0.05, 0), [col, 0.95]);
      const xi = X - T,
        nz = 14;
      for (let i = 0; i < nz; i++) {
        const z0 = -(Z - T) + ((D - 2 * T) * i) / nz,
          z1 = -(Z - T) + ((D - 2 * T) * (i + 1)) / nz,
          top = z => R - 0.12 - ((R - E) * abs(z)) / (Z - T);
        for (const [y0, y1, c] of [
          [() => FLOOR, () => 1.02, '#7d7552'],
          [() => 1.02, () => 1.9, '#ded4b8'],
          [() => 1.9, () => E, '#ded4b8'],
          [() => E, top, '#ded4b8'],
        ]) {
          const a = f > 0 ? z0 : z1,
            b = f > 0 ? z1 : z0;
          s.quad('plank', [f * xi, y0(a), a], [f * xi, y0(b), b], [f * xi, y1(b), b], [f * xi, y1(a), a], [c, 1], { off: [z0, y0(z0)] });
        }
      }
    }
    // ---- floor and roof
    const nx = round(L / 0.3),
      nz = round(D / 0.3);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x0 = -X + (L * i) / nx,
          x1 = -X + (L * (i + 1)) / nx,
          z0 = -Z + (D * j) / nz,
          z1 = -Z + (D * (j + 1)) / nz;
        s.quad('plank', [x0, FLOOR, z1], [x1, FLOOR, z1], [x1, FLOOR, z0], [x0, FLOOR, z0], ['#a98660', 1], { turn: true, off: [x0, z0] });
      }
    for (const f of [-1, 1]) {
      out.sheet(
        'felt',
        4,
        6,
        (u, v) => [(v - 0.5) * (L + 0.7), E - 0.22 + (R - E + 0.22) * u, f * (Z + 0.45) * (1 - u)],
        (u, v) => ['#8a8881', 0.85 + hash(floor(v * 6), 5 + f) * 0.2],
        { size: [3.4, L], turn: true, flip: f > 0 },
      );
      s.sheet(
        'plank',
        8,
        round(L / 0.5),
        (u, v) => [(v - 0.5) * (L - 0.1), E + 0.02 + (R - E - 0.14) * u, f * (Z - 0.02) * (1 - u)],
        ['#d2bc94', 1],
        { size: [3.6, L], flip: f < 0 },
      );
    }
    // roof trusses with tie beams, and what hangs from them
    for (let i = 0; i <= n; i++) {
      const x = -X + 0.1 + ((L - 0.2) * i) / n;
      s.beam('plank', [x, E + 0.02, -Z + T], [x, E + 0.02, Z - T], 0.1, [OAK, 0.95], 0.14);
      for (const f of [-1, 1]) {
        s.beam('plank', [x, E, f * (Z - T)], [x, R - 0.18, 0], 0.08, [OAK, 0.95], 0.12);
        s.beam('plank', [x, E + 0.05, f * Z * 0.42], [x, E + 0.02 + (R - E) * 0.55, f * Z * 0.42], 0.06, [OAK, 0.9]);
      }
    }
    // ---- the fireplace, at the east end
    const fx = X - T; // the face of the wall
    this.hearth = V(fx - 0.32, FLOOR + 0.3, 0);
    const brick = ['#c9a48e', 1];
    for (const o_ of [-1, 1]) s.box('brick', 0.52, 1.24, 0.55, fx - 0.26, FLOOR, o_ * 0.725, brick, { shade: [0.85, 1] });
    s.box('brick', 0.52, 0.36, 0.9, fx - 0.26, FLOOR + 0.88, 0, brick, { shade: [0.8, 1] });
    for (let i = 0; i < 4; i++)
      s.box('brick', 0.44, 0.5, 1.5 - i * 0.1, fx - 0.22, FLOOR + 1.24 + i * 0.5, 0, ['#d2b09a', 1], { shade: [1, 1], top: true });
    s.box('stone', 1.0, 0.07, 2.1, fx - 0.5, FLOOR - 0.03, 0, ['#9a9186', 1]);
    s.box('plank', 0.68, 0.07, 2.16, fx - 0.33, FLOOR + 1.24, 0, [DARK, 1.5], { turn: false });
    s.box('brick', 0.04, 0.9, 0.92, fx - 0.03, FLOOR, 0, ['#2a1f1a', 1], { shade: [1, 0.5] });
    things.push(
      [fx - 0.52, FLOOR, -1, fx, 3.6, -0.46],
      [fx - 0.52, FLOOR, 0.46, fx, 3.6, 1],
      [fx - 0.52, FLOOR + 0.88, -0.46, fx, 3.6, 0.46],
    );
    // grate, logs, fire irons
    for (let i = 0; i < 6; i++)
      s.tube('metal', [fx - 0.5, FLOOR + 0.13, -0.28 + i * 0.112], [fx - 0.14, FLOOR + 0.13, -0.28 + i * 0.112], 0.011, [BLACK, 1.4], {
        n: 6,
      });
    for (const o_ of [-1, 1]) {
      s.tube('metal', [fx - 0.5, FLOOR, o_ * 0.3], [fx - 0.5, FLOOR + 0.36, o_ * 0.3], 0.016, [BLACK, 1.5], { n: 8 });
      lathe(
        s,
        'metal',
        fx - 0.5,
        FLOOR + 0.36,
        o_ * 0.3,
        [
          [0.012, 0],
          [0.028, 0.02],
          [0.03, 0.035],
          [0.02, 0.055],
          [0, 0.06],
        ],
        [BRASS, 1],
        { n: 10 },
      );
    }
    for (const [a, b, r] of [
      [[fx - 0.38, FLOOR + 0.2, -0.27], [fx - 0.3, FLOOR + 0.2, 0.28], 0.06],
      [[fx - 0.22, FLOOR + 0.2, -0.25], [fx - 0.24, FLOOR + 0.21, 0.24], 0.055],
      [[fx - 0.36, FLOOR + 0.3, -0.2], [fx - 0.22, FLOOR + 0.31, 0.22], 0.05],
    ])
      s.tube('hay', a, b, r, ['#1d1511', 1], { r2: r * 0.85, n: 9 });
    for (let i = 0; i < 3; i++)
      s.tube('metal', [fx - 0.6, FLOOR + 0.04, 0.86 + i * 0.05], [fx - 0.54, FLOOR + 0.72, 0.84 + i * 0.05], 0.007, [BLACK, 1.8], { n: 6 });
    // a stack of logs in a basket
    for (let i = 0; i < 9; i++)
      s.tube(
        'hay',
        [fx - 0.72, FLOOR + 0.07 + floor(i / 3) * 0.115, -1.5 + (i % 3) * 0.12 + floor(i / 3) * 0.05],
        [fx - 0.3, FLOOR + 0.07 + floor(i / 3) * 0.115, -1.49 + (i % 3) * 0.12 + floor(i / 3) * 0.05],
        0.056,
        ['#8a6c4a', 0.8 + hash(i, 3) * 0.4],
        { n: 9 },
      );
    // on the mantelpiece: a clock and two shell cases
    const my = FLOOR + 1.31;
    s.box('plank', 0.13, 0.24, 0.24, fx - 0.3, my, 0, [DARK, 1.5]);
    s.tube('plank', [fx - 0.365, my + 0.24, 0], [fx - 0.235, my + 0.24, 0], 0.12, [DARK, 1.5], { n: 20 });
    turned(s, fx - 0.367, my + 0.13, 0, -PI / 2, () => {
      const r = 0.082,
        [u0, v0, w0, h0] = PLATE.clock;
      for (let i = 0; i < 24; i++) {
        const at = q => [cos((q * PI) / 12), sin((q * PI) / 12)],
          p = ([a, b], k) =>
            s.put(
              'print',
              [a * r * k, b * r * k, 0.002],
              [(u0 + w0 * (0.5 + a * 0.47 * k)) / A, 1 - (v0 + h0 * (0.5 - b * 0.47 * k)) / A],
              ['#fff', 1],
              [0, 0, 1],
            );
        p([0, 0], 0);
        p(at(i), 1);
        p(at(i + 1), 1);
      }
      const h = o.hour ?? 8;
      for (const [a, l, t] of [
        [(h / 12) * 2 * PI, 0.042, 0.007],
        [(h % 1) * 2 * PI, 0.064, 0.005],
      ])
        s.beam('metal', [0, 0, 0.006], [sin(a) * l, cos(a) * l, 0.006], t, [BLACK, 1], 0.002);
      for (let i = 0; i < 24; i++) {
        const a = (i * PI) / 12,
          b = ((i + 1) * PI) / 12;
        s.tube('metal', [cos(a) * 0.088, sin(a) * 0.088, 0.004], [cos(b) * 0.088, sin(b) * 0.088, 0.004], 0.006, [BRASS, 1], {
          n: 6,
          caps: false,
        });
      }
    });
    for (const o_ of [-1, 1])
      lathe(
        s,
        'metal',
        fx - 0.3,
        my,
        o_ * 0.62,
        [
          [0, 0],
          [0.047, 0],
          [0.047, 0.008],
          [0.041, 0.012],
          [0.041, 0.27],
          [0.039, 0.27],
          [0.038, 0.02],
        ],
        [BRASS, 1.1],
        { n: 18 },
      );
    lathe(
      s,
      'metal',
      fx - 0.3,
      my,
      0.9,
      [
        [0, 0],
        [0.05, 0],
        [0.05, 0.01],
        [0.012, 0.02],
        [0.01, 0.13],
        [0.02, 0.14],
        [0.011, 0.15],
        [0.011, 0.26],
        [0, 0.262],
      ],
      [BRASS, 1],
      { n: 12 },
    );
    // the propeller above it, two blades of layered wood
    turned(s, fx - 0.47, my + 0.82, 0, -PI / 2, () => {
      for (const f of [-1, 1])
        for (const face of [1, -1])
          s.sheet(
            'plank',
            26,
            6,
            (u, v) => {
              const r = u * 1.18,
                chord = (0.075 + 0.075 * sin(min(1, u * 1.35) * PI * 0.62)) * (u > 0.86 ? sqrt(max(0, 1 - ((u - 0.86) / 0.142) ** 2)) : 1),
                a = 0.85 - 0.62 * u,
                c = (v - 0.45) * chord * 2,
                t = 0.045 * (1 - u * 0.75) * sin(v * PI) ** 0.7 * face;
              return [f * r * 0.985 + c * 0.17, f * (r * 0.17) - c * cos(a) * 1, c * sin(a) * 0.9 * f + t];
            },
            (u, v) => [u > 0.8 ? '#b98a3e' : ['#8a5a30', '#a26e3c'][floor(v * 5.99) % 2], 1.1],
            { size: [1.2, 0.2], turn: true, flip: face * f < 0 },
          );
      s.tube('plank', [0, 0, -0.055], [0, 0, 0.06], 0.1, ['#8a5a30', 1.1], { n: 20 });
      s.tube('metal', [0, 0, 0.055], [0, 0, 0.068], 0.075, ['#8d9092', 1.1], { n: 20 });
      for (let i = 0; i < 8; i++)
        s.tube(
          'metal',
          [cos((i * PI) / 4) * 0.054, sin((i * PI) / 4) * 0.054, 0.06],
          [cos((i * PI) / 4) * 0.054, sin((i * PI) / 4) * 0.054, 0.08],
          0.009,
          ['#5a5c5e', 1],
          { n: 6 },
        );
    });
    // ---- by the fire: a rug, armchairs, a small table
    const rx = fx - 2.25;
    print(
      s,
      'rug',
      [rx - 1.05, FLOOR + 0.012, 0.95],
      [rx + 1.05, FLOOR + 0.012, 0.95],
      [rx + 1.05, FLOOR + 0.012, -0.95],
      [rx - 1.05, FLOOR + 0.012, -0.95],
    );
    this.seats = [
      [rx + 0.35, -1.42, 0.62],
      [rx + 0.35, 1.42, PI - 0.62],
      [rx - 1.15, 0.72, PI / 2 + 0.12],
      [rx - 1.15, -0.78, PI / 2 - 0.12],
    ];
    this.seats.forEach(([x, z, a], i) => {
      armchair(s, x, z, a, ['#6e3a22', '#5c3220', '#6a4426', '#4c3423'][i]);
      things.push([x - 0.38, FLOOR + 0.08, z - 0.38, x + 0.38, FLOOR + 0.5, z + 0.38]);
    });
    const tx = rx - 1.12;
    lathe(
      s,
      'plank',
      tx,
      FLOOR,
      -0.03,
      [
        [0.16, 0],
        [0.15, 0.03],
        [0.03, 0.06],
        [0.022, 0.42],
        [0.05, 0.5],
        [0.24, 0.51],
        [0.24, 0.53],
        [0, 0.531],
      ],
      [OAK, 0.9],
      { n: 20 },
    );
    bottle(s, tx + 0.06, FLOOR + 0.53, -0.1, '#3a2a14');
    lathe(s, 'china', tx - 0.08, FLOOR + 0.53, 0.04, GLASS, ['#b9c4bf', 1]);
    lathe(s, 'china', tx + 0.09, FLOOR + 0.53, 0.09, GLASS, ['#b9c4bf', 1]);
    // ---- the long table, laid
    const t0 = -X + 3.05,
      t1 = this.door - 1.45,
      tm = (t0 + t1) / 2,
      tl = t1 - t0,
      tz = -0.72,
      ty = FLOOR + 0.75;
    this.table = [t0, t1, tz, ty];
    s.box('plank', tl, 0.045, 0.96, tm, ty - 0.05, tz, [OAK, 1], { turn: true });
    for (const x of [t0 + 0.25, t1 - 0.25]) {
      for (const f of [-1, 1]) s.beam('plank', [x, FLOOR, tz + f * 0.4], [x, ty - 0.05, tz - f * 0.18], 0.07, [OAK, 0.8]);
      s.beam('plank', [x, ty - 0.08, tz - 0.42], [x, ty - 0.08, tz + 0.42], 0.07, [OAK, 0.8]);
    }
    s.beam('plank', [t0 + 0.25, FLOOR + 0.32, tz], [t1 - 0.25, FLOOR + 0.32, tz], 0.06, [OAK, 0.8]);
    const drop = (x, f) => 0.2 + 0.035 * sin(x * 5.1 + f) + 0.02 * sin(x * 11 + f * 2);
    const nt = max(6, round(tl / 0.22));
    s.sheet('linen', nt, 5, (u, v) => [t0 - 0.03 + u * (tl + 0.06), ty + 0.004, tz + 0.5 - v * 1.0], ['#e9e4d6', 1], { size: [tl, 1] });
    for (const f of [-1, 1])
      s.sheet(
        'linen',
        nt * 3,
        3,
        (u, v) => {
          const x = t0 - 0.03 + u * (tl + 0.06);
          return [x, ty + 0.004 - v * drop(x, f), tz + f * (0.5 + v * 0.03 * (1 + sin(x * 9 + f)))];
        },
        (u, v) => ['#e9e4d6', 0.92 + 0.08 * cos((t0 + u * tl) * 9 + f + 0.9)],
        { size: [tl, 0.2], flip: f > 0, back: 0.7 },
      );
    for (const f of [-1, 1])
      s.sheet(
        'linen',
        12,
        3,
        (u, v) => [(f > 0 ? t1 + 0.03 : t0 - 0.03) + f * v * 0.035, ty + 0.004 - v * (0.21 + 0.02 * sin(u * 9)), tz + 0.5 - u],
        ['#e9e4d6', 0.95],
        { size: [1, 0.2], flip: f < 0, back: 0.7 },
      );
    things.push([t0, ty - 0.06, tz - 0.48, t1, ty, tz + 0.48]);
    const places = max(2, floor(tl / 0.72));
    this.chairs = [];
    for (let i = 0; i < places; i++) {
      const x = t0 + ((i + 0.5) * tl) / places;
      for (const f of [-1, 1]) {
        const away = hash(i, f + 5) < 0.3 ? 0.22 : 0.02,
          zc = tz + f * (0.68 + away),
          a = (f > 0 ? PI : 0) + (hash(i, f + 9) - 0.5) * 0.35;
        chair(s, x, zc, a);
        this.chairs.push([x, zc, a]);
        things.push([x - 0.19, FLOOR + 0.4, zc - 0.19, x + 0.19, FLOOR + 0.46, zc + 0.19]);
        const pz = tz + f * 0.29;
        if (hash(i, f + 13) < 0.78) {
          lathe(s, 'china', x, ty + 0.006, pz, PLATEWARE, ['#e8e6dc', 1], { n: 22 });
          s.box('metal', 0.014, 0.004, 0.19, x + f * 0.165, ty + 0.007, pz, ['#b9bab4', 1.2]);
          s.box('metal', 0.014, 0.004, 0.19, x - f * 0.165, ty + 0.007, pz, ['#b9bab4', 1.2]);
        }
        const mug = hash(i, f + 17) < 0.5;
        lathe(s, 'china', x + 0.2, ty + 0.005, tz + f * 0.13, mug ? MUG : GLASS, [mug ? '#d9dcd6' : '#a9b6b0', 1]);
        if (mug) {
          const c = [x + 0.24, ty + 0.05, tz + f * 0.13];
          for (let q = 0; q < 6; q++) {
            const a0 = -PI / 2 + (q * PI) / 6,
              a1 = a0 + PI / 6;
            s.tube(
              'china',
              [c[0] + cos(a0) * 0.026, c[1] + sin(a0) * 0.028, c[2]],
              [c[0] + cos(a1) * 0.026, c[1] + sin(a1) * 0.028, c[2]],
              0.004,
              ['#d9dcd6', 1],
              { n: 5, caps: false },
            );
          }
        }
      }
    }
    for (const [u, c] of [
      [0.3, '#24341f'],
      [0.36, '#3a2a14'],
      [0.71, '#24341f'],
    ])
      bottle(s, t0 + tl * u, ty + 0.005, tz + (hash(u * 90, 3) - 0.5) * 0.12, c);
    lathe(
      s,
      'china',
      tm,
      ty + 0.005,
      tz,
      [
        [0, 0],
        [0.05, 0],
        [0.09, 0.05],
        [0.1, 0.12],
        [0.07, 0.19],
        [0.055, 0.22],
        [0.06, 0.235],
        [0.05, 0.23],
        [0, 0.2],
      ],
      ['#d9d5c4', 1],
      { n: 18 },
    );
    s.tube('metal', [t0 + tl * 0.62, ty, tz], [t0 + tl * 0.62, ty + 0.17, tz], 0.018, ['#d9d2b8', 1.4], { n: 10 });
    lathe(
      s,
      'metal',
      t0 + tl * 0.62,
      ty + 0.002,
      tz,
      [
        [0, 0],
        [0.06, 0],
        [0.062, 0.012],
        [0.02, 0.016],
        [0.021, 0.05],
        [0.026, 0.06],
      ],
      [BRASS, 1],
      { n: 14 },
    );
    // ---- the bar, at the west end
    const bx = -X + T + 1.35,
      b0 = -Z + T + 0.75,
      b1 = min(Z - 1.6, b0 + 2.6),
      bm = (b0 + b1) / 2;
    this.bar = [bx, bm];
    s.box('plank', 0.05, 1.0, b1 - b0, bx, FLOOR, bm, ['#6a4a30', 1], { shade: [0.8, 1] });
    for (let i = 0; i <= 4; i++)
      s.box('plank', 0.03, 0.96, 0.09, bx + 0.035, FLOOR + 0.02, b0 + 0.05 + ((b1 - b0 - 0.1) * i) / 4, ['#7d5a3a', 1]);
    for (const y of [0.03, 0.86]) s.box('plank', 0.03, 0.1, b1 - b0, bx + 0.035, FLOOR + y, bm, ['#7d5a3a', 1]);
    s.box('plank', 0.55, 0.045, b1 - b0 + 0.1, bx - 0.1, FLOOR + 1.0, bm, [DARK, 1.9]);
    s.tube('metal', [bx + 0.14, FLOOR + 0.17, b0], [bx + 0.14, FLOOR + 0.17, b1], 0.018, [BRASS, 1], { n: 10 });
    for (const z of [b0 + 0.2, bm, b1 - 0.2])
      s.tube('metal', [bx + 0.03, FLOOR + 0.17, z], [bx + 0.14, FLOOR + 0.17, z], 0.011, [BRASS, 0.9], { n: 8 });
    things.push([bx - 0.36, FLOOR, b0, bx + 0.17, FLOOR + 1.04, b1]);
    const wx = -X + T;
    for (const y of [1.0, 1.42, 1.84, 2.26]) s.box('plank', 0.26, 0.03, b1 - b0, wx + 0.13, FLOOR + y - 0.1, bm, [OAK, 0.9]);
    for (const z of [b0, b1]) s.box('plank', 0.26, 1.5, 0.035, wx + 0.13, FLOOR + 0.9, z, [OAK, 0.85]);
    s.box('plank', 0.45, 0.86, b1 - b0, wx + 0.225, FLOOR, bm, ['#6a4a30', 0.9]);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 26; i++) {
        const z = b0 + 0.08 + (i * (b1 - b0 - 0.16)) / 25,
          y = FLOOR + 0.93 + r * 0.42,
          q = hash(i + r * 31, 7);
        if (q < 0.14) continue;
        if (r === 1 && i > 12) lathe(s, 'china', wx + 0.12 + (i % 2) * 0.05, y, z, GLASS, ['#b4c0ba', 1]);
        else
          bottle(
            s,
            wx + 0.1 + hash(i, r) * 0.05,
            y,
            z,
            ['#24341f', '#3a2412', '#1e2a22', '#6a4a22', '#4a5a40', '#2c1a12'][floor(q * 5.99)],
            0.86 + hash(i, r + 3) * 0.2,
          );
      }
    for (const z of [b0 + 0.35, b0 + 0.5, bm + 0.3]) lathe(s, 'china', bx - 0.1, FLOOR + 1.045, z, GLASS, ['#b4c0ba', 1]);
    bottle(s, bx - 0.16, FLOOR + 1.045, bm + 0.45, '#3a2412');
    // ---- the piano, against the north wall
    const px = near(2.5 + max(0, this.door)),
      pz = -Z + T;
    this.piano = [px, pz + 0.98];
    const walnut = ['#6b412a', 1.1];
    s.box('plank', 1.46, 1.24, 0.4, px, FLOOR, pz + 0.22, walnut, { turn: true, shade: [0.9, 1.05] });
    s.box('plank', 1.52, 0.035, 0.46, px, FLOOR + 1.24, pz + 0.23, walnut, { turn: true });
    s.box('plank', 1.46, 0.1, 0.3, px, FLOOR + 0.62, pz + 0.56, walnut, { turn: true });
    for (const o_ of [-1, 1]) {
      s.box('plank', 0.06, 0.2, 0.32, px + o_ * 0.7, FLOOR + 0.62, pz + 0.57, walnut);
      lathe(
        s,
        'plank',
        px + o_ * 0.68,
        FLOOR,
        pz + 0.66,
        [
          [0.03, 0],
          [0.035, 0.03],
          [0.022, 0.08],
          [0.04, 0.3],
          [0.045, 0.5],
          [0.025, 0.58],
          [0.04, 0.62],
        ],
        walnut,
        { n: 10 },
      );
      s.tube('metal', [px + o_ * 0.5, FLOOR + 0.98, pz + 0.42], [px + o_ * 0.5, FLOOR + 0.98, pz + 0.54], 0.008, [BRASS, 1], { n: 6 });
      lathe(
        s,
        'metal',
        px + o_ * 0.5,
        FLOOR + 0.98,
        pz + 0.54,
        [
          [0.034, 0],
          [0.036, 0.008],
          [0.012, 0.01],
          [0.012, 0.03],
        ],
        [BRASS, 1],
        { n: 10 },
      );
      s.tube('metal', [px + o_ * 0.5, FLOOR + 1.0, pz + 0.54], [px + o_ * 0.5, FLOOR + 1.1, pz + 0.54], 0.011, ['#e3dcc0', 1.4], { n: 8 });
    }
    print(
      s,
      'keys',
      [px - 0.66, FLOOR + 0.727, pz + 0.7],
      [px + 0.66, FLOOR + 0.727, pz + 0.7],
      [px + 0.66, FLOOR + 0.727, pz + 0.55],
      [px - 0.66, FLOOR + 0.727, pz + 0.55],
    );
    s.box('plank', 1.34, 0.1, 0.03, px, FLOOR + 0.73, pz + 0.44, ['#3a2014', 1], { turn: true });
    print(
      s,
      'score',
      [px - 0.14, FLOOR + 0.87, pz + 0.47],
      [px + 0.14, FLOOR + 0.87, pz + 0.47],
      [px + 0.14, FLOOR + 1.18, pz + 0.43],
      [px - 0.14, FLOOR + 1.18, pz + 0.43],
    );
    lathe(
      s,
      'plank',
      px,
      FLOOR,
      pz + 0.98,
      [
        [0.15, 0],
        [0.14, 0.03],
        [0.03, 0.06],
        [0.026, 0.36],
        [0.06, 0.4],
        [0.17, 0.41],
        [0.175, 0.44],
        [0.16, 0.465],
        [0, 0.47],
      ],
      walnut,
      { n: 18 },
    );
    things.push(
      [px - 0.74, FLOOR, pz, px + 0.74, FLOOR + 1.26, pz + 0.44],
      [px - 0.72, FLOOR + 0.6, pz + 0.44, px + 0.72, FLOOR + 0.72, pz + 0.72],
      [px - 0.17, FLOOR + 0.4, pz + 0.82, px + 0.17, FLOOR + 0.46, pz + 1.14],
    );
    // ---- the gramophone, on a small table by the south wall
    const gx = near(this.door + 1.9),
      gz = Z - T - 0.36;
    this.gramophone = V(gx, FLOOR + 1.02, gz);
    s.box('plank', 0.7, 0.035, 0.5, gx, FLOOR + 0.68, gz, [OAK, 1], { turn: true });
    for (const a of [-0.3, 0.3])
      for (const b of [-0.2, 0.2]) s.beam('plank', [gx + a, FLOOR, gz + b], [gx + a, FLOOR + 0.68, gz + b], 0.045, [OAK, 0.85]);
    s.box('plank', 0.36, 0.16, 0.36, gx, FLOOR + 0.715, gz, ['#5a3318', 1.2], { turn: true });
    s.box('plank', 0.39, 0.025, 0.39, gx, FLOOR + 0.715, gz, ['#4a2a14', 1.2], { turn: true });
    s.tube('metal', [gx + 0.18, FLOOR + 0.79, gz], [gx + 0.26, FLOOR + 0.79, gz], 0.006, ['#9a9c98', 1], { n: 6 });
    s.tube('metal', [gx + 0.26, FLOOR + 0.79, gz], [gx + 0.26, FLOOR + 0.72, gz - 0.02], 0.006, ['#9a9c98', 1], { n: 6 });
    // arm and horn: it opens like a flower, its edge in eight petals
    const neck = [
      [0.13, 0.9, 0.13],
      [0.13, 1.03, 0.14],
      [0.09, 1.1, 0.12],
      [0.02, 1.12, 0.07],
    ].map(([a, b, c]) => [gx + a, FLOOR + b, gz + c]);
    for (let i = 0; i < 3; i++) s.tube('metal', neck[i], neck[i + 1], 0.012 + i * 0.003, ['#a8aaa4', 1.1], { n: 10 });
    const axis = V(-0.42, 0.42, -0.62).normalize(),
      u1 = V(0, 1, 0).cross(axis).normalize(),
      u2 = axis.clone().cross(u1);
    for (const face of [1, -1])
      s.sheet(
        'metal',
        40,
        12,
        (u, v) => {
          const a = u * 2 * PI,
            r = 0.018 + 0.25 * v ** 2.6 * (1 + 0.07 * abs(cos(a * 4)) * v) - (face < 0 ? 0.002 : 0),
            q = V(...neck[3])
              .addScaledVector(axis, v * 0.52)
              .addScaledVector(u1, cos(a) * r)
              .addScaledVector(u2, sin(a) * r);
          return q.toArray();
        },
        (u, v) => [face > 0 ? '#5d6e4a' : '#c49a50', 0.9 + 0.25 * abs(cos(u * 8 * PI))],
        { size: [1.2, 0.5], flip: face < 0 },
      );
    things.push([gx - 0.35, FLOOR + 0.66, gz - 0.25, gx + 0.35, FLOOR + 0.72, gz + 0.25]);
    // ---- on the walls
    const north = -(Z - T) + 0.012,
      south = Z - T - 0.012;
    const mapAt = near(this.door - 1.3 + 2.4),
      rosterAt = near(this.door - 1.3);
    this.map = V(mapAt === px ? near(mapAt - 2) : mapAt, 1.75, north);
    this.roster = V(rosterAt === this.map.x ? near(rosterAt - 2.4) : rosterAt, 1.75, north);
    if (this.roster.x === this.map.x) this.roster.x = gap(max(1, round(((this.map.x + X) * n) / L) - 1));
    frame(s, this.map.x, 1.28, north, 1.12, 0.92, 0, 'map');
    frame(s, this.roster.x, 1.2, north, 0.82, 1.054, 0, 'roster', '#6a4a30');
    frame(s, px, 1.72, north, 0.42, 0.32, 0, 'picture1', BRASS);
    turned(s, near(tm), 1.3, north, 0, () => {
      print(s, 'cloth', [-0.42, 0, 0.01], [0.42, 0, 0.012], [0.44, 0.86, 0.012], [-0.4, 0.84, 0.01]);
      for (const [a, b] of [
        [-0.39, 0.82],
        [0, 0.835],
        [0.42, 0.84],
      ])
        s.tube('metal', [a, b, 0], [a, b, 0.025], 0.008, ['#777', 1], { n: 6 });
    });
    this.trophy = V(near(tm), 1.72, north);
    const board = near(this.door - 2);
    frame(s, near(gx) === gx ? gx : gx, 1.62, south, 0.36, 0.27, PI, 'picture2', BRASS);
    if (!o.theirs)
      turned(s, board, 1.72, south, PI, () => {
        const r = 0.225,
          [u0, v0, w0, h0] = PLATE.darts;
        for (let i = 0; i < 28; i++) {
          const at = q => [cos((q * PI) / 14), sin((q * PI) / 14)],
            p = ([a, b], k) =>
              s.put(
                'print',
                [a * r * k, b * r * k, 0.04],
                [(u0 + w0 * (0.5 + a * 0.49 * k)) / A, 1 - (v0 + h0 * (0.5 - b * 0.49 * k)) / A],
                ['#fff', 1],
                [0, 0, 1],
              );
          p([0, 0], 0);
          p(at(i), 1);
          p(at(i + 1), 1);
        }
        s.tube('plank', [0, 0, 0], [0, 0, 0.038], r, [DARK, 1], { n: 28 });
        for (const [a, b] of [
          [0.05, 0.02],
          [-0.09, 0.08],
          [0.02, -0.13],
        ]) {
          s.tube('metal', [a, b, 0.04], [a + 0.004, b - 0.006, 0.12], 0.0045, [BRASS, 1], { n: 6 });
          s.box('cloth', 0.03, 0.03, 0.003, a + 0.005, b - 0.022, 0.13, ['#a33', 1]);
          s.box('cloth', 0.003, 0.03, 0.03, a + 0.005, b - 0.022, 0.13, ['#a33', 1]);
        }
      });
    // coats and caps on hooks beside the door
    const hx = this.door + 0.92;
    s.box('plank', 0.7, 0.09, 0.025, hx + 0.05, 1.86, south, [DARK, 1.4], { turn: true });
    // ---- on the table: a newspaper, and the squadron book open at the bar end
    const paperAt = [t1 - 0.32, tz + 0.27];
    this.paper = V(paperAt[0], ty, paperAt[1]);
    turned(s, paperAt[0] + 0.05, ty + 0.011, paperAt[1] + 0.03, 0.25, () => {
      print(s, 'paper', [-0.19, 0, 0.13], [0.19, 0.004, 0.13], [0.19, 0.004, -0.13], [-0.19, 0, -0.13], 1, [0, 0, 1, 0.5]);
      s.box('linen', 0.38, 0.007, 0.26, 0, -0.008, 0, ['#cfc7b0', 1]);
    });
    // the one the man in the first chair holds up in front of him, open: he sees the inside, everybody else the front and the back page
    const [rx0, rz0, ra] = this.seats[0];
    turned(
      s,
      rx0 + sin(ra) * 0.47,
      FLOOR + 0.75,
      rz0 + cos(ra) * 0.47,
      ra,
      () => {
        const w = 0.235,
          h = 0.165,
          z = 0.055;
        print(s, 'paper', [-w, -h, 0], [0, -h, z], [0, h, z], [-w, h, 0], 0.85, [0, 0.18, 1, 1]);
        print(s, 'paper', [0, -h, z], [w, -h, 0], [w, h, 0], [0, h, z], 0.9);
        print(s, 'paper', [w, -h, -0.002], [0, -h, z - 0.002], [0, h, z - 0.002], [w, h, -0.002], 0.8, [0, 0.18, 1, 1]);
        print(s, 'paper', [0, -h, z - 0.002], [-w, -h, -0.002], [-w, h, -0.002], [0, h, z - 0.002], 0.8, [0, 0.18, 1, 1]);
      },
      0.3,
    );
    const kz = b1 - 0.35;
    this.book = V(bx - 0.08, FLOOR + 1.06, kz);
    turned(s, bx - 0.08, FLOOR + 1.047, kz, PI / 2 - 0.12, () => {
      s.box('leather', 0.5, 0.012, 0.36, 0, 0, 0, ['#5a2a1c', 1]);
      for (const f of [-1, 1])
        s.sheet(
          'china',
          8,
          1,
          (u, v) => [f * (0.005 + u * 0.225), 0.012 + 0.018 * sin(min(1, u * 1.5 + 0.12) * PI * 0.6) * (1 - u * 0.5), (0.5 - v) * 0.33],
          ['#ddd4ba', 1],
          { size: [0.2, 0.3], flip: f < 0 },
        );
      print(s, 'book', [-0.225, 0.031, 0.16], [0.225, 0.031, 0.16], [0.225, 0.031, -0.16], [-0.225, 0.031, -0.16]);
    });
    // ---- lamps
    const lamps = [];
    this.bulbs = [];
    for (const [x, z] of [
      [tm, tz],
      [rx - 0.1, 0],
      [bx + 0.4, bm + 0.4],
    ]) {
      const y = FLOOR + 1.98;
      s.tube('metal', [x, y + 0.2, z], [x, E + 0.02, z], 0.007, [BLACK, 1.5], { n: 5 });
      lathe(
        s,
        'metal',
        x,
        y,
        z,
        [
          [0.2, 0],
          [0.13, 0.07],
          [0.045, 0.12],
          [0.03, 0.2],
          [0, 0.21],
        ],
        ['#3f5a44', 1.1],
        { n: 24 },
      );
      lathe(
        s,
        'china',
        x,
        y + 0.004,
        z,
        [
          [0.03, 0.12],
          [0.12, 0.065],
          [0.195, 0],
        ].map(q => q),
        ['#f3ead0', 1.3],
        { n: 24 },
      );
      lamps.push([[x, y - 0.06, z], o.night ? 1.5 : 0.5]);
      this.bulbs.push([x, y + 0.03, z]);
    }
    const fires = [[[this.hearth.x - 0.2, this.hearth.y + 0.12, 0], 0.62]];
    this.lit = { panes, lamps, fires, things, base: 0.3 };
    // ---- put together
    this.s = s;
    this.map_ = sheetOf(o);
    const print_ = new THREE.MeshStandardMaterial({ map: this.map_, vertexColors: true, roughness: 0.8 });
    delete lit.print;
    this.inner = new THREE.Group();
    s.close();
    for (const k of Object.keys(s.parts)) {
      const geo = s.geometry(k);
      shine(geo, this.lit);
      const m = new THREE.Mesh(geo, indoors(k, w.env, k === 'print' ? print_ : undefined));
      m.name = k;
      m.castShadow = m.receiveShadow = true;
      this.inner.add(m);
    }
    this.outer = new THREE.Group();
    // the leaf of the door stands open against the wall, the step before it, and the chimney
    out.box('plank', 1.0, 2.05, 0.05, this.door - 1.03, FLOOR, Z + 0.06, ['#5e604a', 1]);
    out.box('metal', 0.05, 0.14, 0.1, this.door - 1.42, FLOOR + 0.92, Z + 0.06, ['#23211e', 2]);
    for (const y of [0.25, 1.6]) out.box('plank', 0.9, 0.14, 0.03, this.door - 1.03, FLOOR + y, Z + 0.1, ['#5e604a', 0.85], { turn: true });
    out.box('plank', 1.5, FLOOR - FOOT, 0.8, this.door, FOOT, Z + 0.4, ['#b8aa90', 0.8]);
    out.box('brick', 1.5, E + 1.3 - FOOT, 0.7, X + 0.3, FOOT, 0, ['#b5745a', 0.9], { ry: PI / 2 });
    out.box('brick', 0.75, R + 1.1 - E, 0.7, X + 0.3, E + 1.1, 0, ['#b5745a', 0.95]);
    out.box('brick', 0.9, 0.14, 0.85, X + 0.3, R + 2.2, 0, ['#b5745a', 0.8]);
    for (const m of out.meshes(w.env)) this.outer.add(m);
    this.outer.add(this.shade(holes_));
    g.add(this.outer, this.inner);
    this.glowing();
    this.turntable();
    this.t = 0;
  }
  // Solid walls and a solid roof that are never drawn, only their shadow is: thin boards let the sun through at every seam
  shade(holes) {
    const { X, Z } = this,
      parts = [],
      box = (x0, x1, y0, y1, z0, z1) =>
        x1 - x0 > 0.01 &&
        parts.push(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    for (const f of [1, -1]) {
      const z0 = f > 0 ? Z - T : -Z,
        z1 = z0 + T;
      let x = -X;
      for (const [a, b, y0, y1] of holes[f]) {
        box(x, a, FOOT, E + 0.1, z0, z1);
        box(a, b, FOOT, y0, z0, z1);
        box(a, b, y1, E + 0.1, z0, z1);
        x = b;
      }
      box(x, X, FOOT, E + 0.1, z0, z1);
      box(f > 0 ? X - T : -X, f > 0 ? X : -X + T, FOOT, R - 0.1, -Z, Z);
      const roof = new THREE.BoxGeometry(this.X * 2 + 0.7, 0.12, hypot(Z + 0.45, R - E + 0.22) + 0.1);
      roof.rotateX(f * Math.atan2(R - E + 0.22, Z + 0.45)).translate(0, (E - 0.22 + R) / 2 - 0.06, (f * (Z + 0.45)) / 2);
      parts.push(roof);
    }
    const P = parts.flatMap(q => [...q.toNonIndexed().attributes.position.array]),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }),
    );
    m.name = 'print'; // no wall for the feet: the boards are that already
    m.castShadow = true;
    return m;
  }
  // What shines by itself: the fire, the lamps and the candles. Unlit, so the light of the room does not touch it
  glowing() {
    const bulb = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1, 0.72, 0.38).multiplyScalar(this.o.night ? 2.6 : 1.7),
      fog: false,
    });
    for (const [x, y, z] of this.bulbs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), bulb);
      m.position.set(x, y, z);
      m.scale.y = 1.35;
      this.group.add(m);
    }
    const ember = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t; varying vec3 p; float h(vec3 q) { q = fract(q * .3183 + .1); q *= 17.; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); } float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1)), f.x), f.y), f.z); }
        void main() { float a = n(p * 34. + vec3(0., 0., t * .35)) * .6 + n(p * 90.) * .4, k = smoothstep(.36, .72, a); gl_FragColor = vec4(mix(vec3(.02, .008, .004), vec3(1.9, .42, .05), k) + vec3(.7, .45, .1) * smoothstep(.7, .85, a), 1.); }`,
    });
    this.ember = ember;
    const bed = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.036, 1), ember, 60),
      M = new THREE.Matrix4();
    for (let i = 0; i < 60; i++)
      bed.setMatrixAt(
        i,
        M.makeScale(0.7 + hash(i, 1) * 0.7, 0.6 + hash(i, 2) * 0.4, 0.7 + hash(i, 3) * 0.7).setPosition(
          this.hearth.x + (hash(i, 4) - 0.5) * 0.3,
          FLOOR + 0.15 + hash(i, 5) * 0.03,
          (hash(i, 6) - 0.5) * 0.52,
        ),
      );
    this.group.add(bed);
    // flames: a few sheets, each always turned to the eye
    const shape = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0),
      flame = (this.flame = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 } },
        vertexShader:
          'attribute vec4 at; attribute vec2 size; varying vec2 u; varying float s; void main() { u = uv; s = at.w; vec4 c = modelViewMatrix * vec4(at.xyz, 1.); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vec3 r = normalize(cross(up, normalize(-c.xyz))); c.xyz += r * position.x * size.x + up * position.y * size.y; gl_Position = projectionMatrix * c; }',
        fragmentShader: `uniform float t; varying vec2 u; varying float s; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() { float y = u.y, w = n(vec2(u.x * 3. + s * 7., y * 2.4 - t * 2.1 + s * 3.)) - .5, v = n(vec2(u.x * 7. + s, y * 5. - t * 3.6)) - .5; float x = (u.x - .5) * 2. + (w * 1.1 + v * .4) * y; float wide = .62 * pow(1. - y, .7) * smoothstep(0., .14, y + .06); float a = smoothstep(wide, wide * .25, abs(x)) * smoothstep(1., .35, y + v * .5) * (.75 + v); if (a < .004) discard;
          vec3 c = mix(vec3(1.15, .24, .02), vec3(1.5, .82, .26), smoothstep(.25, .95, a) * (1. - y * .7)); gl_FragColor = vec4(c * a * 1.15, 1.); }`,
      })),
      G = new THREE.InstancedBufferGeometry();
    G.index = shape.index;
    G.setAttribute('position', shape.attributes.position);
    G.setAttribute('uv', shape.attributes.uv);
    const L = Array.from({ length: 9 }, (_, i) => [
        this.hearth.x + (hash(i, 11) - 0.5) * 0.2,
        FLOOR + 0.17 + hash(i, 12) * 0.08,
        ((i - 4) / 9) * 0.56,
        hash(i, 13) * 9,
      ]),
      B = Array.from({ length: 9 }, (_, i) => [0.17 + hash(i, 14) * 0.1, 0.26 + hash(i, 15) * 0.26 * (1 - abs(i - 4) / 6)]);
    for (const [x, y, z] of this.bulbs.slice(0, 0)) L.push([x, y, z, 1]);
    G.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 4));
    G.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(B.flat()), 2));
    G.instanceCount = L.length;
    const fire = new THREE.Mesh(G, flame);
    fire.frustumCulled = false;
    this.group.add(fire);
  }
  turntable() {
    const r = 0.145,
      g = new THREE.CircleGeometry(r, 40),
      [u, v, w, h] = PLATE.record,
      a = g.attributes.uv;
    for (let i = 0; i < a.count; i++)
      a.setXY(i, (u + w * (0.5 + (a.getX(i) - 0.5) * 0.96)) / A, 1 - (v + h * (0.5 - (a.getY(i) - 0.5) * 0.96)) / A);
    g.rotateX(-PI / 2);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(a.count * 3).fill(1), 3));
    g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(a.count * 3).fill(0.28), 3));
    this.record = new THREE.Mesh(g, lit.print);
    this.record.position.set(this.gramophone.x - 0.01, FLOOR + 0.892, this.gramophone.z - 0.01);
    this.group.add(this.record);
  }
  // From the world into the room, and back
  local(x, z) {
    const p = V(x, 0, z).applyMatrix4(this.back);
    return [p.x, p.z];
  }
  world(x, y, z) {
    return V(x, y, z).applyMatrix4(this.group.matrixWorld);
  }
  inside(x, z, edge = 0) {
    const [a, b] = this.local(x, z);
    return abs(a) < this.X - edge && abs(b) < this.Z - edge;
  }
  // How high you stand at a place, or null outside. There is a step before the door
  floor(x, z) {
    const [a, b] = this.local(x, z);
    if (abs(a) < this.X + 0.02 && abs(b) < this.Z + 0.02) return this.foot + FLOOR;
    if (abs(a - this.door) < 0.75 && b > 0 && b < this.Z + 0.8) return this.foot + FLOOR;
    return null;
  }
  // How far in you are, 0 outside to 1, for the eye that gets used to the dark
  deep(x, z) {
    const [a, b] = this.local(x, z);
    if (abs(a) > this.X + 0.3 || abs(b) > this.Z + 1.2) return 0;
    return max(0, min(1, (this.Z + 0.5 - b) / 1.1));
  }
  step(dt, eye, playing) {
    this.t += dt;
    const t = this.t,
      near = eye.distanceTo(this.world(0, 1.5, 0)) < 22,
      k = 0.82 + 0.1 * sin(t * 9.1) + 0.08 * sin(t * 14.7 + 1) + 0.09 * sin(t * 23.3 + 2) * sin(t * 3.1);
    this.ember.uniforms.t.value = this.flame.uniforms.t.value = t;
    LIGHT.fire.value.setRGB(1, 0.52, 0.22).multiplyScalar(k);
    if (playing) this.record.rotation.y -= dt * 8.17; // 78 turns a minute
    this.inner.visible = near || eye.distanceTo(this.world(0, 1.5, 0)) < 60;
    return k;
  }
  close() {
    this.group.removeFromParent();
    this.group.traverse(o => o.isMesh && o.geometry.dispose());
    lit.print?.dispose();
    delete lit.print;
    this.map_.dispose();
  }
}
