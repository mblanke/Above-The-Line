// The coloured lights fired from a signal pistol: a burning star that climbs, hangs and falls, with a thin white trail. Rules for who sees them are in signals.js.
import * as THREE from 'three';
import { canvas } from './models.js';

const COLOR = { red: [1, .02, .01], green: [.02, .8, .08], white: [1, .95, .82] }, BURN = 6.5;
export class Lights {
  constructor(scene, fx) {
    this.scene = scene; this.fx = fx; this.list = [];
    this.glow = new THREE.CanvasTexture(canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.1, '#fff'); g.addColorStop(.22, 'rgba(255,255,255,.5)'); g.addColorStop(.42, 'rgba(255,255,255,.14)'); g.addColorStop(.7, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }).image);
  }
  // p, v: where the pistol is and how fast the aircraft carries it; up: which way it points
  fire(p, v, up, color) {
    const star = (k, solid) => { const m = new THREE.SpriteMaterial({ map: this.glow, transparent: true, depthWrite: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false }); m.color.setRGB(...k); const s = new THREE.Sprite(m); s.renderOrder = 7; this.scene.add(s); return s; }, c = COLOR[color];
    this.list.push({ p: p.clone(), v: v.clone().multiplyScalar(.9).addScaledVector(up, 46), t: 0, last: p.clone(), c, halo: star(c.map(k => k * 1.9), true), core: star(c.map(k => .25 + k * 2.6)) });
  }
  step(dt, cam) {
    if (!this.list.length) return; this.list = this.list.filter(q => {
      q.t += dt; if (q.t > BURN) { this.drop(q); return false; } q.v.y -= 9.8 * dt * (q.v.y < 0 ? .5 : 1); q.v.multiplyScalar(Math.exp(-.3 * dt)); q.p.addScaledVector(q.v, dt);
      const left = Math.min(1, (BURN - q.t) / .8), beat = .88 + Math.random() * .24, far = q.p.distanceTo(cam.position), size = 3.2 + far * .024;       // a bright point never gets smaller than the eye can hold
      for (const [s, k] of [[q.halo, 1.15], [q.core, .42]]) { s.position.copy(q.p); s.scale.setScalar(size * k * beat * left); }
      if (dt) { const n = Math.min(16, Math.floor(q.p.distanceTo(q.last) / .5)); for (let i = 1; i <= n; i++) this.fx.add(q.last.clone().lerp(q.p, i / n), 0xd9d8d2, { size: .3, grow: .5, life: 2.5 + Math.random() * 2, alpha: .2, drag: 1.5 }); if (n) q.last.copy(q.p); }
      return true;
    });
  }
  drop(q) { for (const s of [q.halo, q.core]) { this.scene.remove(s); s.material.dispose(); } }
  clear() { this.list.splice(0).forEach(q => this.drop(q)); }
}
