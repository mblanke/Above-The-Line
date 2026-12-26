// Fits kit aircraft for flight, and builds the countryside and sky. Model axes: +x right, +y up, -z forward (nose).
import * as THREE from 'three';
import { hash } from './country.js';
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const mat = (color, rough = .75, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

function dial(g, x, y, r, frac, label, n) { g.fillStyle = '#b08a45'; g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.fill(); g.fillStyle = '#141210'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#efe5cb'; g.font = `600 ${r * .26}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= n.length - 1; i++) { const a = -2.3 + 4.6 * i / (n.length - 1); g.lineWidth = r * .05; g.beginPath(); g.moveTo(x + Math.sin(a) * r * .8, y - Math.cos(a) * r * .8); g.lineTo(x + Math.sin(a) * r * .94, y - Math.cos(a) * r * .94); g.stroke(); g.fillText(n[i], x + Math.sin(a) * r * .6, y - Math.cos(a) * r * .6); } g.font = `500 ${r * .19}px sans-serif`; g.fillText(label, x, y + r * .36); const a = -2.3 + 4.6 * Math.min(1.05, Math.max(0, frac)); g.lineWidth = r * .08; g.beginPath(); g.moveTo(x - Math.sin(a) * r * .15, y + Math.cos(a) * r * .15); g.lineTo(x + Math.sin(a) * r * .72, y - Math.cos(a) * r * .72); g.stroke(); }


// Dresses a kit model for flying: centre of gravity at the origin, moving parts found, cockpit fitted.
export function dress(proto, spec) {
  const g = new THREE.Group(), body = proto.clone(), w = spec.wings, cg = w ? w.filter(q => !q.tailplane).reduce((s, q) => s + q.x + q.chord * .33, 0) / w.filter(q => !q.tailplane).length : 13, part = n => body.children.filter(c => c.name.startsWith(n)), pilot = (spec.cockpits || []).at(spec.crew > 1 && spec.slug !== 'dfw_c5' ? -1 : 0);
  body.position.z = -cg; g.add(body); const props = part('propeller'), engs = part('engine_'), crew = part('crew'), low = { '1': part('wing_lower_R'), '-1': part('wing_lower_L') };
  const discs = (spec.props || []).map(q => { const d = new THREE.Mesh(new THREE.CircleGeometry(q.d / 2, 40), DISC()); d.position.set(q.y || 0, q.z || 0, q.x - cg); g.add(d); return d; });
  const flaps = [...part('aileron'), ...part('elevator'), ...part('rudder')].filter(q => q.userData.axis).map(q => ({ q, axis: new THREE.Vector3(...q.userData.axis), now: 0, kind: q.name[0], low: q.name.startsWith('aileron_lower') ? (q.name.endsWith('R') ? '1' : '-1') : null }));
  let dash, ctx, tex; const out = { group: g, props, crew, cg, eye: pilot ? new THREE.Vector3(0, pilot.z + .37, pilot.x + .06 - cg) : null };
  out.cockpit = slope => {                                                     // built only for the aircraft you sit in
    const c = document.createElement('canvas'); c.width = 768; c.height = 320; ctx = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const e = out.eye, black = mat(0x111111, .4, .7);
    dash = new THREE.Mesh(new THREE.PlaneGeometry(.42, .175), new THREE.MeshStandardMaterial({ map: tex, roughness: .5, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .35 })); dash.position.set(0, e.y - .245, e.z - .42); dash.rotation.x = -.35; g.add(dash);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.055, .003, 8, 32), black), r2 = ring.clone(), bead = new THREE.Mesh(new THREE.SphereGeometry(.007), black); r2.scale.setScalar(.35); ring.position.set(0, e.y + slope * 1.15, e.z - 1.15); r2.position.copy(ring.position); bead.position.set(0, e.y + slope * 1.8, e.z - 1.8); const post = (z, y) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .3), black); q.position.set(0, y - .15, z); return q; }; g.add(ring, r2, bead, post(e.z - 1.15, ring.position.y - .055), post(e.z - 1.8, bead.position.y));
  };
  out.update = (ac, dt, full) => {
    const turn = Math.min(ac.rpm / 60 * 6.283 * dt, 2.1), fast = ac.rpm > 350; for (const q of props) { q.rotation.z -= turn; q.visible = !fast || !full; } if (ac.t.spins) for (const q of engs) q.rotation.z -= turn; for (const d of discs) d.visible = fast; for (const q of crew) q.visible = !full;
    for (const s of ['1', '-1']) for (const q of low[s]) q.visible = !(ac.broken && String(ac.broken) === s); if (dash) dash.visible = full;
    for (const f of flaps) { const to = f.kind === 'a' ? -ac.surf.a * .36 : f.kind === 'e' ? ac.surf.e * .42 : -ac.surf.r * .42; f.now += (to - f.now) * Math.min(1, dt * 14); f.q.quaternion.setFromAxisAngle(f.axis, f.now); if (f.low) f.q.visible = !(ac.broken && String(ac.broken) === f.low); }
    if (full && ctx) { const c = ctx; c.fillStyle = '#6e4524'; c.fillRect(0, 0, 768, 320); c.fillStyle = 'rgba(30,14,4,.18)'; for (let i = 0; i < 20; i++) c.fillRect(0, i * 17, 768, 5); dial(c, 130, 150, 108, (ac.speed * 3.6 - 40) / 240, 'km/h', ['40', '80', '120', '160', '200', '240', '280']); dial(c, 384, 150, 108, ac.alt / 3000, 'metres', ['0', '500', '1000', '1500', '2000', '2500', '3000']); dial(c, 638, 150, 108, ac.rpm / 1600, 'rpm', ['0', '4', '8', '12', '16']); tex.needsUpdate = true; }
  };
  return out;
}
const DISC = (() => { let m; return () => m ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: canvas(256, 256, c => { const r = c.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, 'rgba(70,46,24,.5)'); r.addColorStop(.6, 'rgba(70,46,24,.13)'); r.addColorStop(.95, 'rgba(200,170,90,.16)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 256, 256); }) }); })();

export const HAZE = 0xc6c7bf;                                                    // the far edge of the land and the foot of the sky are one colour
export function buildSky(scene, sun) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(45000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: sun } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: '#define HAZE ' + new THREE.Color(HAZE).toArray().map(v => v.toFixed(4)).join() + '\nvarying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=max(n.y,0.);float a=max(dot(n,normalize(s)),0.);vec3 c=mix(vec3(HAZE),vec3(.5,.66,.78),smoothstep(.004,.2,h));c=mix(c,vec3(.13,.33,.56),smoothstep(.1,.85,h));c+=vec3(1.,.62,.28)*pow(a,7.)*.26*smoothstep(0.,.08,h)+vec3(1.,.9,.7)*pow(a,900.)*3.;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -2; scene.add(sky);
  const deck = new THREE.Group(); scene.add(deck); sky.userData.deck = deck;
  const puff = canvas(256, 256, g => { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.3, R = Math.random() * 62, x = 128 + Math.cos(a) * R * 1.2, y = 136 + Math.sin(a) * R * .7, q = 20 + Math.random() * 36, c = g.createRadialGradient(x, y, 0, x, y, q), w = y > 145 ? '206,196,196' : '255,247,232'; c.addColorStop(0, `rgba(${w},.3)`); c.addColorStop(1, `rgba(${w},0)`); g.fillStyle = c; g.fillRect(0, 0, 256, 256); } });
  const M = [0, 1, 2].map(i => new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: .8, rotation: i * .25 - .2 }));
  for (let i = 0; i < 60; i++) { const x = (hash(i, 1) - .5) * 17000, z = (hash(i, 2) - .5) * 17000, y = 1650 + hash(i, 3) * 500, S = 260 + hash(i, 4) * 420; for (let j = 0; j < 6; j++) { const s = new THREE.Sprite(M[j % 3]); s.position.set(x + (hash(i, j + 9) - .5) * S * 2.1, y + (hash(j, i) - .3) * S * .3, z + (hash(i + 3, j) - .5) * S * 1.2); s.scale.set(S * 1.5, S, 1); deck.add(s); } }
  return sky;
}
export const smokePuff = () => canvas(128, 128, g => { const c = g.createRadialGradient(64, 64, 4, 64, 64, 62); c.addColorStop(0, 'rgba(255,255,255,.75)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); });
