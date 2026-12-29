// Fits kit aircraft for flight, and builds the countryside and sky. Model axes: +x right, +y up, -z forward (nose).
import { airscrew } from './airscrew.js';
import * as THREE from 'three';
import { hash } from './country.js';
import { buildCockpit } from './cockpits.js';
import { flyer } from './people.js';
import { Afar, SIMPLE, plain } from './afar.js';
export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const mat = (color, rough = 0.75, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

// How high the pilot's eye is: 37 cm above the rim (ESTIMATED). Where the top wing would then stand in front of the sights, as on the Albatros D.V,
// they sit lower and aim under it, along the guns. The guns fire under that wing, so a sight above it would look through the wing
export function eyeLevel(spec, pilot) {
  const up = pilot.z + 0.37,
    z = Math.max(-9, ...(spec.wings || []).filter(q => !q.tailplane && q.x < pilot.x).map(q => q.z));
  return z > up - 0.2 ? Math.min(up, z - 0.1) : up;
}

// Puts properly made airmen where the kit has its plain ones. Gives [near, far] meshes for each man; the kit's stay until the men are loaded
function seatMen(body, spec) {
  const theirs = /^cross/.test(spec.livery?.marking || ''),
    out = [],
    sit = (node, gunner, x, y, z, aft) => {
      const men = flyer(theirs, gunner);
      if (!men) return;
      for (const m of men) {
        m.position.set(x, y, z);
        if (aft) m.rotation.y = Math.PI;
        node.add(m);
      }
      out.push(men);
    };
  if (!flyer(theirs)) return out;
  const plain = body.children.filter(c => /^(crew|gunner_)/.test(c.name));
  for (const c of plain) c.clear();
  const crew = plain.find(c => c.name === 'crew'),
    guns = plain.filter(c => c.name !== 'crew');
  for (const q of spec.cockpits || []) {
    if (q.crew === false) continue;
    const y = q.y || 0,
      gun = guns.find(c => Math.hypot(c.position.x - y, c.position.y - q.z, c.position.z - q.x) < 0.01);
    if (gun) sit(gun, true, 0, 0.27, 0.03, q.faces === 'aft');
    else if (crew) sit(crew, false, y, q.z + 0.27, q.x + 0.03, q.faces === 'aft');
  }
  return out;
}

// Dresses a kit model for flying: centre of gravity at the origin, moving parts found, cockpit fitted.
export function dress(proto, spec) {
  // three.js copies userData by way of text, and the pictures in it (afar, paint) with it: that took a tenth of a second for each aircraft
  const { userData } = proto;
  proto.userData = {};
  const g = new THREE.Group(),
    body = proto.clone(),
    w = spec.wings,
    cg = w ? w.filter(q => !q.tailplane).reduce((s, q) => s + q.x + q.chord * 0.33, 0) / w.filter(q => !q.tailplane).length : 13,
    part = n => body.children.filter(c => c.name.startsWith(n)),
    pilot = (spec.cockpits || []).filter(q => q.faces !== 'aft').at(-1); // the observer behind faces aft; in front, as in the B.E.2c and F.E.2b, comes first
  proto.userData = userData;
  body.userData = { guns: structuredClone(userData.guns) };
  body.position.z = -cg;
  g.add(body);
  if (dress.light)
    body.traverse(o => {
      if (o.isMesh && !o.material.envMap) {
        const m = o.material;
        m.envMap = dress.light;
        m.envMapIntensity = m.metalness > 0.5 ? 1.2 : 0.42;
        if (/^(doped|linen)/.test(m.name)) m.roughness = 0.46;
        if (/^metal/.test(m.name)) {
          m.roughness = 0.3;
          m.metalness = 0.85;
        }
        if (/^(wood|ply)/.test(m.name)) m.roughness = 0.3;
        // painted tube and oiled steel: bare metal would mirror the sky and come out navy blue
        if (/^(steel|blued)/.test(m.name)) {
          m.metalness = 0.3;
          m.envMapIntensity = 0.6;
        }
      }
    });
  const props = part('propeller'),
    engs = part('engine_'),
    valves = part('motor_'),
    crew = part('crew'),
    men = seatMen(body, spec);
  const discs = (spec.props || []).map(q => {
    const d = airscrew(q);
    d.position.set(q.y || 0, q.z || 0, q.x - cg);
    g.add(d);
    return d;
  });
  const flaps = [...part('aileron'), ...part('elevator'), ...part('rudder')]
    .filter(q => q.userData.axis)
    .map(q => ({ q, axis: new THREE.Vector3(...q.userData.axis), now: 0, kind: q.name[0] }));
  const guns = arm(body);
  const small = (proto.userData.afar ??= (SIMPLE && plain(body, men)) || false), // false: tried, and it cannot be made
    afar = small && new Afar(small, g, body, props, guns);
  let pit;
  // Where a man on the grass stands to climb in, metres behind the pilot's eye: close behind him, or clear of a wing that is in the way there.
  // In a pusher the seat is in front of the wings, and so is he
  const beside = () => {
    const x = pilot.x + 0.06;
    let at = 0.35;
    for (const q of (w || []).filter(q => !q.tailplane && q.z < pilot.z)) {
      const back = q.x + q.chord + 0.32 - x,
        front = q.x - 0.34 - x;
      if (at < back && at > front) at = back < 0.95 ? back : front;
    }
    return at;
  };
  const out = {
    step: pilot ? beside() : 0.35,
    // how far the eye may rise above the seated eye, that many metres behind it, before the head meets a wing
    room: back =>
      Math.min(
        9,
        ...(w || [])
          .filter(
            q => !q.tailplane && q.z > eyeLevel(spec, pilot) && Math.abs(pilot.x + 0.06 + back - q.x - q.chord / 2) < q.chord / 2 + 0.2,
          )
          .map(q => Math.max(0.03, q.z - eyeLevel(spec, pilot) - 0.24)),
      ),
    guns,
    pipes: (proto.userData.exhaust || []).map(q => new THREE.Vector3(q[0], q[1], q[2] - cg)),
    shot: (a, swung, top) => {
      const fixed = guns.filter(q => !q.info.free),
        g =
          swung || !fixed.length
            ? guns.find(q => q.info.free)
            : a.t.top
              ? fixed.find(q => !!q.info.slide === !!top)
              : fixed.length > 1
                ? fixed[a.rounds % 2 ? 0 : 1]
                : fixed[0];
      if (g) {
        g.kick = 1;
        g.lit = 0.034;
        g.spun += 1;
      }
      return g;
    },
    group: g,
    props,
    crew,
    cg,
    eye: pilot ? new THREE.Vector3(0, eyeLevel(spec, pilot), pilot.x + 0.06 - cg) : null,
  };
  out.cockpit = (slope, type, hours) => {
    // built only for the aircraft you sit in
    const e = out.eye,
      black = mat(0x111111, 0.4, 0.7);
    pit = out.pit = buildCockpit(type, spec, pilot, { group: g, body, eye: e, cg, light: dress.light });
    pit.hours = hours;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.003, 8, 32), black),
      r2 = ring.clone(),
      bead = new THREE.Mesh(new THREE.SphereGeometry(0.007), black);
    r2.scale.setScalar(0.35);
    const near = slope > 0.5 ? 0.55 : 1; // the sights of a gun that points upwards ride on the gun itself, over your head
    ring.position.set(0, e.y + slope * 1.15 * near, e.z - 1.15 * near);
    r2.position.copy(ring.position);
    bead.position.set(0, e.y + slope * 1.8 * near, e.z - 1.8 * near);
    if (near < 1) for (const q of [ring, r2]) q.rotation.x = Math.atan(slope);
    const post = (z, y) => {
      const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.3), black);
      q.position.set(0, y - 0.15, z);
      return q;
    };
    g.add(ring, r2, bead);
    if (near === 1) g.add(post(e.z - 1.15, ring.position.y - 0.055), post(e.z - 1.8, bead.position.y));
  };
  // dot: how many metres of it lie in one dot of the screen
  out.afar = afar;
  out.update = (ac, dt, full, far = 0, dot = 0) => {
    for (const q of guns) q.update(ac, dt, full, far);
    const turn = Math.min((ac.rpm / 60) * 6.283 * dt, 2.1),
      fast = ac.rpm > 350;
    for (const q of props) {
      q.rotation.z -= turn;
      q.visible = !fast || !full;
      for (const c of q.children) if (/^wood/.test(c.material.name)) c.visible = !fast; // at speed only the hub and spinner stay sharp
    }
    if (ac.t.spins) for (const q of engs) q.rotation.z -= turn;
    if (valves.length && (full || far < 70)) {
      out.cam = (out.cam || 0) + (ac.rpm / 120) * 6.283 * dt;
      for (const q of valves) q.rotation.z = Math.sin(out.cam + (q.name.endsWith('b') ? 1.57 : 0)) ** 5 * 0.03;
    }
    for (const d of discs) {
      // it comes up while the blades can still be seen, so that neither jumps in
      d.visible = fast || (!full && ac.rpm > 270);
      if (d.visible) d.turn(dt, ac.rpm, full);
    }
    for (const q of crew) q.visible = !full && !ac.man; // man: they have jumped
    for (const [near, away] of men) {
      near.visible = far < 45 && !ac.man;
      away.visible = far >= 45 && !ac.man;
    }
    pit?.show(full);
    for (const f of flaps) {
      const to = f.kind === 'a' ? -ac.surf.a * 0.36 : f.kind === 'e' ? ac.surf.e * 0.42 : -ac.surf.r * 0.42;
      f.now += (to - f.now) * Math.min(1, dt * 14);
      f.q.quaternion.setFromAxisAngle(f.axis, f.now);
    }
    if (full) pit?.update(ac, dt);
    const w = out.wound;
    if (afar) afar.step(full ? 0 : dot, ac.broken || ac.crashed || ac.man || (w && (w.crash || w.hidden.length || w.burn > 0)));
  };
  return out;
}

// The guns of one aircraft, taken from the kit's nodes and made to work: belt, drum, cocking handle, swing, drum change and flash
const FLASH = (() => {
  let m;
  return () =>
    (m ||= ['long', 'star'].map(
      k =>
        new THREE.MeshBasicMaterial({
          color: new THREE.Color().setScalar(3.2),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          fog: false,
          map: canvas(128, 128, c => {
            c.fillStyle = '#000';
            c.fillRect(0, 0, 128, 128);
            c.globalCompositeOperation = 'lighter';
            if (k === 'long')
              for (let i = 0; i < 9; i++) {
                const y = 64 + (hash(i, 4) - 0.5) * 46,
                  L = 60 + hash(i, 5) * 66,
                  g = c.createLinearGradient(0, 0, L, 0);
                g.addColorStop(0, 'rgba(255,240,200,.75)');
                g.addColorStop(0.3, 'rgba(255,176,80,.5)');
                g.addColorStop(1, 'rgba(160,50,10,0)');
                c.fillStyle = g;
                c.beginPath();
                c.moveTo(0, 58);
                c.quadraticCurveTo(L * 0.4, y - 16, L, y);
                c.quadraticCurveTo(L * 0.4, y + 16, 0, 70);
                c.fill();
              }
            else {
              const g = c.createRadialGradient(64, 64, 2, 64, 64, 60);
              g.addColorStop(0, 'rgba(255,248,220,1)');
              g.addColorStop(0.25, 'rgba(255,190,95,.6)');
              g.addColorStop(1, 'rgba(120,40,8,0)');
              c.fillStyle = g;
              c.beginPath();
              for (let i = 0; i < 26; i++) {
                const a = (i / 26) * 6.283,
                  r = i % 2 ? 20 : 34 + hash(i, 8) * 28;
                c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
              }
              c.fill();
            }
          }),
        }),
    ));
})();
const Q = (x, y, z, w) => new THREE.Quaternion(x, y, z, w),
  tilt = new THREE.Quaternion(),
  AX = new THREE.Vector3(1, 0, 0),
  AY = new THREE.Vector3(0, 1, 0),
  ease = (t, a, b) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
function arm(body) {
  return (body.userData.guns || []).map(info => {
    const at = new THREE.Vector3(...info.at),
      level = Q(...info.level),
      aft = Math.abs(info.level[1]) > 0.7,
      el0 = (() => {
        const f = new THREE.Vector3(0, 0, -1).applyQuaternion(Q(...info.turn));
        return Math.asin(f.y);
      })(),
      hub = new THREE.Group(),
      rig = new THREE.Group(),
      node = n => body.getObjectByName(`${n}_${info.k}`),
      piv = v => new THREE.Vector3(...(v || [0, 0, 0]));
    const c = info.ring ? new THREE.Vector3(...info.ring.at).applyQuaternion(level).add(at) : at.clone();
    hub.position.copy(c);
    rig.position.copy(at).sub(c);
    const seat = rig.position.clone();
    hub.add(rig);
    body.add(hub);
    const man = info.man && body.getObjectByName(`gunner_${info.k}`);
    let faces = 0;
    const n = {};
    for (const k of info.nodes) {
      const o = (n[k] = node(k));
      if (k === 'mount') continue;
      if (k === 'ring') {
        o.position.copy(seat);
        hub.add(o);
      } else {
        o.position.copy(piv(info[k] instanceof Array ? info[k] : null));
        o.quaternion.identity();
        rig.add(o);
      }
    }
    const flash = new THREE.Group(),
      [long, star] = FLASH();
    for (const r of [0, Math.PI / 2]) {
      const g = new THREE.PlaneGeometry(0.52, 0.26);
      g.translate(0.26, 0, 0);
      g.rotateY(Math.PI / 2);
      g.rotateZ(r);
      flash.add(new THREE.Mesh(g, long));
    }
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), star);
    s.position.z = -0.03;
    flash.add(s);
    flash.position.set(...info.muzzle);
    flash.visible = false;
    rig.add(flash);
    const me = {
      info,
      rig,
      flash,
      kick: 0,
      lit: 0,
      spun: 0,
      turned: 0,
      az: 0,
      el: el0,
      muzzle: v => rig.localToWorld(v.set(...info.muzzle)),
      port: v => rig.localToWorld(v.set(...info.eject.at)),
      throwDir: (v, q) => v.set(...info.eject.v).applyQuaternion(rig.getWorldQuaternion(q)),
    };
    me.update = (ac, dt, full, far) => {
      hub.visible = full || far < 420;
      if (n.mount) n.mount.visible = hub.visible;
      if (!hub.visible) return;
      const near = full || far < 110;
      for (const k of ['crank', 'belt']) if (n[k]) n[k].visible = near && !(k === 'belt' && ac.rounds <= 0 && ac.t.rounds > 0);
      me.kick *= Math.exp(-dt * 26);
      if (me.kick < 0.004) me.kick = 0;
      me.lit -= dt;
      flash.visible = me.lit > 0;
      if (flash.visible) {
        flash.rotation.z = Math.random() * 6.28;
        const k = (full ? 0.55 : 0.8) + Math.random() * 0.5;
        flash.scale.set(k, k, k * (0.7 + Math.random() * 0.7));
      }
      if (n.gun) n.gun.position.z = me.kick * 0.005;
      if (n.crank) n.crank.rotation.x = info.swing * me.kick;
      if (n.belt) {
        const p = info.belt,
          m = -info.pitch * me.kick;
        n.belt.position.set(p[0] + info.pull[0] * m, p[1] + info.pull[1] * m, p[2]);
      }
      if (n.drum) {
        me.turned += (me.spun * info.step - me.turned) * Math.min(1, dt * 40);
        info.axis === 'x' ? (n.drum.rotation.x = me.turned) : (n.drum.rotation.y = me.turned);
      }
      if (info.free) {
        // the observer swings it on to whatever they are watching
        const a = ac.aim;
        let az = 0,
          el = el0;
        if (a && !ac.dead) {
          const x = a[1],
            y = -a[2],
            z = -a[0];
          az = aft ? Math.atan2(x, z) : Math.atan2(-x, -z);
          el = Math.asin(Math.max(-1, Math.min(1, y)));
        }
        if (ac.dead) el = 1;
        let d = az - me.az;
        d -= Math.round(d / 6.28319) * 6.28319;
        const mine = ac.crew?.on, // you hold this one yourself (gunseat.js): it is where your hands are
          f = mine ? 1 : 1 - Math.exp(-dt * 7);
        me.az += d * f;
        me.el += (Math.max(-0.86, Math.min(1.3, el)) - me.el) * f;
        if (man) {
          const back = info.man.back,
            to = a && !ac.dead ? me.az + (aft && !back ? Math.PI : 0) : 0;
          let t = to - faces;
          t -= Math.round(t / 6.28319) * 6.28319;
          faces += t * (1 - Math.exp(-dt * 5));
          man.rotation.y = faces;
          man.rotation.x = ac.dead ? 0.5 : 0;
          man.visible = !(mine && ac.crew.eye);
        }
        hub.quaternion.setFromAxisAngle(AY, me.az);
        rig.quaternion.copy(level).multiply(tilt.setFromAxisAngle(AX, me.el));
      } else {
        let down = 0,
          t = 1;
        const changing = ac.reload || ac.top?.reload;
        if (info.slide && changing) {
          t = 1 - changing / 5;
          down = ease(t, 0, 0.17) * (1 - ease(t, 0.78, 0.97));
        }
        rig.quaternion.copy(level).multiply(tilt.setFromAxisAngle(AX, el0 + down * 1.13));
        rig.position.copy(seat);
        if (info.slide) {
          const R = info.slide,
            L = R.length - 1,
            f = down * L,
            i = Math.min(L - 1, Math.floor(f)),
            k = f - i,
            z = R[i][0] + (R[i + 1][0] - R[i][0]) * k,
            y = R[i][1] + (R[i + 1][1] - R[i][1]) * k,
            z0 = R[0][0],
            y0 = R[0][1],
            a = down * 1.13,
            C = Math.cos(a),
            S = Math.sin(a);
          rig.position.z += z - (z0 * C + y0 * S);
          rig.position.y += y - (y0 * C - z0 * S); // the breech rides the rail
          const off = down ? Math.max(ease(t, 0.2, 0.36) * (t < 0.44), 1 - ease(t, 0.5, 0.68)) * (t < 0.7) : 0,
            side = t < 0.44 ? -1 : 1;
          n.drum.position.set(info.drum[0] + side * off * off * 0.5, info.drum[1] + off * 0.13, info.drum[2] + off * 0.16);
          n.drum.visible = !(t > 0.4 && t < 0.48) || !down;
        }
      }
    };
    return me;
  });
}

// Light and reflections for the aircraft, taken from this sky and a brown earth below it
export function skyLight(renderer, sun) {
  const s = new THREE.Scene(),
    sky = new THREE.Mesh(
      new THREE.SphereGeometry(50, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { s: { value: sun } },
        vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 d;uniform vec3 s;void main(){vec3 n=normalize(d);float h=n.y,a=max(dot(n,s),0.);vec3 c=mix(vec3(.62,.64,.62),vec3(.16,.34,.62),smoothstep(0.,.8,h));c=mix(vec3(.16,.15,.09),c,smoothstep(-.06,.03,h));c+=vec3(1.,.85,.6)*(pow(a,6.)*.5+pow(a,160.)*7.);gl_FragColor=vec4(c,1.);}',
      }),
    );
  s.add(sky);
  const g = new THREE.PMREMGenerator(renderer),
    t = g.fromScene(s, 0, 0.1, 100).texture;
  g.dispose();
  return t;
}
