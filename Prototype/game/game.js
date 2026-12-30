import * as THREE from 'three';
import { Pilot, TYPES, air, clamp, dist, euler, rng, sightline, toBody } from './sim.js';
import { Battle, Balloon, front, ground, west, own, SIZE } from './battle.js';
import { Mission, SIXTY, fresh, settle, onward } from './campaign.js';
import { JASTA, LIVERIES, MARKS } from './jasta.js';
import { LAFAYETTE, LIVERIES as FRENCH } from './lafayette.js';
import { DOUAI, LIVERIES as EARLY } from './douai.js';
import { HAWKER } from './hawker.js';
import { CIRCUS, COATS } from './circus.js';
import { N23, LIVERIES as VERDUNOIS } from './n23.js';
import { build } from './kit.js';
import { dress, canvas } from './models.js';
import { breath, ease as unhurried, pace as tempo, serve, turn } from './pieces.js';
import { Sky } from './sky.js';
import { Weather, conditions } from './weather.js';
import { Wet } from './wet.js';
import { buildLand } from './land.js';
import { openGround } from './stream.js';
import { Eye, KeyStick, mark as aimed } from './keys.js';
import { Duel, ring, state as worn } from './duel.js';
import { Lookout } from './lookout.js';
import { brittle, drumming, felt } from './handling.js';
import { begin, wrong } from './repair.js';
import { Sticks } from './stick.js';
import { Gaze } from './gaze.js';
import { entry as remember, told as lastly, without } from './strike.js';
import { setHouses } from './towns.js';
import { FIELDS, FL, drowned, hash, seaward } from './country.js';
import { FLANDERS, SOMME, VERDUN, ABROAD, FLIGHT, FRONT, GO, GROUND, HOUSES, travel } from './region.js';
import { frontFor } from './when.js';
import { EAGLES } from './artois.js';
import { FLIGHTS, fly as flanders } from './flanders/flights.js';
import { splash, spray } from './flanders/splash.js';
import { moor } from './floats.js';
import { flandersMenu } from './flanders/menu.js';
import { SOMME as ON_SOMME, fly as somme } from './somme/flights.js';
import { Navy } from './flanders/navy.js';
import { sound } from './sound.js';
import { music } from './music.js';
import { voice } from './voice.js';
import { Effects } from './fx.js';
import { Wounds } from './wounds.js';
import { Tape, Replay } from './recorder.js';
import { Bouts, CAMERAS, Paths, RATES, Rig, cutAt, direct, pace } from './replay.js';
import { Columns } from './columns.js';
import { Warfront } from './warfront.js';
import { Ceremony, ready, wardrobe, COAT } from './awards.js';
import { Cinema } from './cinema.js';
import { partOf } from './command.js';
import { mix } from './paint.js';
import { load as loadMen, light as menLight, FLYERS, faces, closeup } from './people.js';
import { career } from './office.js';
import { LONG_A, LONG_C } from './longwar.js';
import { warPage } from './warpage.js';
import { called as addressed, grade, step, title } from './ranks.js';
import { board as choices } from './patrols.js';
import { flight, dressed, men as roster } from './rivals.js';
import { squadronBook, seen as about } from './mess.js';
import { Airfields } from './airfield.js';
import { FAMOUS, Famous, PAINTS } from './famous.js';
import { RAIDS, Raid } from './raids.js';
import { Giants } from './giants.js';
import { drawMap } from './map.js';
import { edition } from './news.js';
import { drawPaper, halftone } from './paper.js';
import { setupMenu } from './menu.js';
import { aim, apply, ease, levelName, levelOf, levelPage, tidy } from './level.js';
import { Fight, MACHINES } from './fight.js';
import { setupDesk } from './fightdesk.js';
import { setupFriend } from './friend.js';
import { Arcade } from './arcade.js';
import { Fairground } from './fairground.js';
import { School } from './school.js';
import { Classroom } from './schoolroom.js';
import { ORDERS as TO_FLIGHT, curve, twist } from './buttons.js';
import { jobsPage } from './stickpage.js';
import { Signals, ORDERS, ORDER_KEYS } from './signals.js';
import { Lights } from './lights.js';
import { Lockers, PaintShop } from './paintshop.js';
import { JOBS, Sortie } from './twoseat.js';
import { SeatView } from './seatview.js';
import { NOBODY, ask, clean, full, listed, named, rename, surname, twin } from './named.js';
import { OnFoot, BOX } from './onfoot.js';
import { heart } from './heart.js';
import { Smooth } from './smooth.js';
import { PLATES, caption, enter, highest, moments } from './logbook.js';
import { album } from './album.js';
import { logbook } from './logbook-page.js';
import { Afar } from './afar.js';
import { Darkroom, snap, stand as standing } from './darkroom.js';
import { settled as down } from './jump.js';
import { Canopies } from './canopy.js';
import * as end from './leave.js';

const $ = id => document.getElementById(id),
  DT = 1 / 120,
  touch = matchMedia('(pointer:coarse)').matches;
const read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) || d;
    } catch {
      return d;
    }
  },
  write = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private window */
    }
  };
const store = { set: v => write('atl', v) },
  opt = Object.assign(
    {
      mine: 'nieuport',
      size: '1',
      skill: '.6',
      control: touch ? 'touch' : 'keys',
      assist: 'yes',
      feel: 'normal',
      detail: touch ? '4' : '2',
      axes: null,
      side: 'jasta',
      mark: 'white',
      sound: '1',
      music: 'all',
      films: 'yes',
      voices: 'yes',
    },
    read('atl', {}),
  );
tidy(opt); // the difficulty: foes, harm, help and life (level.js)
if (!opt.keysFirst) {
  if (opt.control === 'mouse') opt.control = 'keys';
  opt.keysFirst = 1;
  store.set(opt);
}
// The campaigns, each with its own saved career
const CAMPAIGNS = {
    sixty: SIXTY,
    jasta: JASTA,
    circus: CIRCUS,
    lafayette: LAFAYETTE,
    fa62: DOUAI,
    sq24: HAWKER,
    n23: N23,
    longA: LONG_A,
    longC: LONG_C,
  },
  SLOT = {
    sixty: 'atl_campaign',
    jasta: 'atl_jasta',
    circus: 'atl_circus',
    lafayette: 'atl_lafayette',
    fa62: 'atl_fa62',
    sq24: 'atl_sq24',
    n23: 'atl_n23',
    longA: 'atl_longA',
    longC: 'atl_longC',
  },
  german = type => MACHINES[type]?.side === 'C',
  camp = () => {
    const C = CAMPAIGNS[opt.side] || SIXTY;
    return C.endless ? C.follow(war) : C; // the long war makes its days up as it goes
  };
// The field on the German side: Jasta 11 moved to Roucourt in the middle of April 1917
const east = () => (camp().id === 'jasta' && !FL ? EAGLES : 'brayelle');
let war = null;
war = read(SLOT[camp().id], null);
const save = () => write(SLOT[camp().id], war);

// ---------- the world ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
renderer.debug.checkShaderErrors = !!navigator.webdriver; // asking after errors makes the page wait for every program in turn; the tests still ask
{
  // three writes the material's name into each program. Without it two aircraft share theirs, and the browser finds more of what it has kept from the last visit
  const gl = renderer.getContext(),
    put = gl.shaderSource;
  gl.shaderSource = (shader, words) => put.call(gl, shader, words.replace(/#define SHADER_NAME .*/, ''));
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
{
  const real = scene.updateMatrixWorld;
  scene.updateMatrixWorld = function (force) {
    Afar.drawing = true;
    real.call(this, force);
    Afar.drawing = false;
  };
}
const cam = new THREE.PerspectiveCamera(62, 1, 0.12, 60000),
  sunDir = new THREE.Vector3(0.72, 0.46, 0.52).normalize(),
  camPos = new THREE.Vector3(),
  camUp = new THREE.Vector3(0, 1, 0);
const fill = new THREE.HemisphereLight(0xbfd6e6, 0x857a4c, 1.35);
scene.add(fill);
const sun = new THREE.DirectionalLight(0xffe2b4, 3.3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 120 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const camRight = new THREE.Vector3();
const P3 = p => new THREE.Vector3(p[1], -p[2], -p[0]),
  M4 = new THREE.Matrix4();
const toW = (a, v) => {
  const [w, x, y, z] = a.q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const TB = new Float32Array(300 * 6),
  tracers = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.9, fog: false }),
  );
tracers.frustumCulled = false;
tracers.geometry.setAttribute('position', new THREE.BufferAttribute(TB, 3));
scene.add(tracers);
const sky = new Sky(renderer, scene, cam, sunDir, sun, fill);
const wet = new Wet(sky, scene, touch);
let shake = 0;
const fx = new Effects(scene, sunDir, sky, ground, () => air.wind);
const puff = (...q) => fx.puff(...q);
const lights = new Lights(scene, fx);
let signals = null; // signals: your orders to the men you lead, signals.js
const flash = new THREE.PointLight(0xffc36a, 0, 9);
scene.add(flash);
// The light of a shot, half a metre beyond the muzzle so that it falls on the aircraft and does not burn out what is next to it. In daylight there is little of it
function lit(a) {
  const q = a.look3d.guns.find(q => q.lit > 0);
  if (q) q.muzzle(flash.position);
  else flash.position.copy(P3(a.pos)).add(P3(toW(a, [1.6, 0, -0.9])));
  flash.position.add(P3(toW(a, [0.5, 0, -0.12])));
  flash.distance = 5;
  return 0.7;
}
let land,
  lines,
  traffic,
  canopies,
  fields,
  specs,
  stream = null,
  wounds = null,
  second = null, // your own second seat: his gun, the sight, the bombs and the plates
  fair = null, // the gates and toy balloons of the challenges
  giants = null, // airships, searchlights and what else shines at night
  navy = null; // ships off the coast of Flanders
const protos = {},
  pool = {},
  gas = [];
// An aircraft in one man's colours: the spec with its paint changed
function painted(spec, v) {
  if (v.marking) {
    const s = structuredClone(spec);
    Object.assign(s.livery, { marking: v.marking, badge: v.badge && ((...q) => v.badge(spec.slug, ...q)) });
    return s;
  }
  const s = structuredClone(spec),
    col = q => ({ ...q, color: q.color ? v.all : q.color });
  Object.assign(s.livery, { fuselage: v.all, tail: v.tail, rudder: v.rudder });
  if (v.wings) {
    Object.assign(s.livery, { upper: v.wings, lower: v.wings, belly: v.wings });
    delete s.livery.camo;
    delete s.livery.fuselage_camo;
  }
  s.bodies = s.bodies.map(b =>
    b.main
      ? {
          ...b,
          finish: v.all === '#b98444' ? 'ply' : b.finish,
          paint: [...[].concat(b.paint || []), ...(v.paint || []).map(([from, to, color]) => ({ from, to, color }))],
        }
      : col(b),
  );
  s.props = s.props.map(q => (q.spinner ? { ...q, spinner: { ...q.spinner, color: v.spinner || v.all } } : q));
  return s;
}
Object.assign(LIVERIES, PAINTS, FRENCH, EARLY, VERDUNOIS);
const proto = (k, v = '') =>
  (protos[k + v] ||= locker.has(v) ? locker.build(specs[k], v) : build(v ? painted(specs[k], LIVERIES[v]) : specs[k]).root);
// Your own colours, from the paint shop. Old coats are thrown away once nothing wears them
const locker = new Lockers(opt, () => store.set(opt), renderer, touch),
  wear = a => {
    a.issue = a.livery;
    a.livery = locker.livery(a.type) || a.livery;
  };
for (const [name, s] of Object.entries(COATS)) locker.known.set(name, s);
function scrape() {
  for (const k of Object.keys(protos)) {
    const id = /shop[a-z0-9]+$/.exec(k)?.[0];
    if (!id || !locker.has(id) || (pool[k] || []).some(m => m.used) || k === me?.type + me?.livery) continue;
    for (const m of pool[k] || []) scene.remove(m.group);
    if (protos[k].userData.afar) protos[k].userData.afar.drop();
    protos[k].userData.scrape?.();
    delete pool[k];
    delete protos[k];
  }
}
function body(a) {
  const list = (pool[a.type + a.livery] ||= []);
  let m = list.find(x => !x.used);
  if (!m) {
    m = dress(proto(a.type, a.livery), specs[a.type]);
    if (m.afar) sky.renderer.initTexture(m.afar.map); // else the graphics card gets it in the middle of the fight
    list.push(m);
    scene.add(m.group);
  }
  m.used = true;
  m.type = a.type;
  m.group.visible = true;
  a.look3d = m;
  wounds?.prepare(m);
  return m;
}
const seat = a => {
  if (!a.look3d.ready) {
    a.look3d.cockpit(sightline(a.t || a.type, a.look3d.eye.y), a.type);
    a.look3d.ready = true;
    wounds?.prepare(a.look3d);
  }
  a.look3d.pit.hours = run?.b?.weather?.now.clock ?? 8.5;
};
function clear() {
  for (const l of Object.values(pool))
    for (const m of l) {
      m.used = false;
      m.group.visible = false;
    }
  wounds?.clear();
  giants?.clear();
  navy?.clear();
  fair?.clear();
  second?.clear();
  for (const g of gas.splice(0)) scene.remove(g);
  fx.clear();
  lights.clear();
}

// ---------- what is being flown ----------
let run = null,
  me = null,
  mode = 'menu',
  view = 0,
  paused = false,
  foe = null,
  seen = {},
  best = {},
  stick = [0, 0],
  lookFoe = false,
  over = 0,
  sayT = 0,
  flyby = null,
  tape = null,
  mute = false,
  seatView = 0; // seatView: the view to go back to after a replay
const keys = {},
  pad = { fire: false, x: 0, y: 0 };
class Quick {
  // a fight with no story
  constructor(mine, n, skill) {
    const british = !german(mine),
      met = {
        nieuport: ['albatros_d3'],
        nieuport11: ['fokker_e3'],
        camel: ['albatros', 'dr1', 'd7'],
        albatros_d3: ['nieuport'],
        albatros: ['se5a', 'camel'],
        dr1: ['camel', 'se5a'],
        se5a: ['albatros', 'd7'],
        d7: ['camel', 'se5a'],
        dh2: ['albatros_d2', 'fokker_e3'],
        fokker_e1: ['morane_l', 'be2c'],
        fokker_e3: ['fb5', 'dh2'],
        fokker_e4: ['fe2b', 'dh2'],
        bristol_scout: ['fokker_e3', 'albatros_c1'],
        halberstadt: ['dh2'],
        albatros_d2: ['dh2'],
      }[mine] || [british ? 'albatros_d3' : 'nieuport'],
      theirs = met[(Math.random() * met.length) | 0],
      b = (this.b = new Battle());
    air.wind = [0, 0];
    b.flak = () => {};
    end.forget(b);
    this.loose = true; // may be left (leave.js)
    const S = british ? 'A' : 'C',
      X = british ? 'C' : 'A';
    this.me = b.add({ type: mine, side: S, player: true, pilot: 'You', at: [-1500, -900, 1300], heading: 0.55, kmh: 160 });
    const L = Math.PI + 0.1;
    let lead = null;
    for (let i = 1; i < n; i++)
      b.add({
        type: mine,
        side: S,
        pilot: '',
        skill: 0.5,
        at: [-1500 - 40 * i, -900 + 45 * i, 1300],
        heading: 0.55,
        lead: this.me,
        slot: [-45 * i, 40 * (i % 2 ? 1 : -1), -8],
        sees: 4000,
      });
    for (let i = 0; i < n; i++) {
      const a = b.add({
        type: theirs,
        side: X,
        pilot: '',
        skill: skill - i * 0.08,
        at: [100 + 50 * i, 250 - 60 * i, 1400],
        heading: L,
        lead,
        slot: [-45 * i, 45, -8],
        sees: 4000,
      });
      lead ||= a;
    }
    b.choose = function (q) {
      const f = this.foes(q.ac);
      return f.sort(
        (x, y) =>
          dist(x.pos, q.ac.pos) +
          this.brains.filter(z => z !== q && z.foe === x).length * 500 -
          dist(y.pos, q.ac.pos) -
          this.brains.filter(z => z !== q && z.foe === y).length * 500,
      )[0];
    };
  }
  get foesLeft() {
    return this.b.planes.filter(p => p.side !== this.me.side && !p.out && !p.left);
  }
  step(dt) {
    this.b.step(dt);
    if ((this.look = (this.look || 0) - dt) < 0) {
      this.look = 0.5;
      end.letGo(this);
    }
    if (this.me.crashed || !this.foesLeft.length) {
      this.wait = (this.wait || 0) + dt;
      if (this.wait > (this.me.crashed ? 3 : 5)) this.done = true;
    }
  }
  report() {
    return end.report(this);
  }
}
// Free flight starts parked on your own airfield, facing along it, and goes on for as long as you like: land and take off again
class Free extends Quick {
  constructor(mine, aloft = false) {
    super(mine, 0, 0.5);
    const a = this.me;
    this.b.planes = [a];
    if (aloft) {
      a.pos = [FIELDS.filescamp[0] - 500, FIELDS.filescamp[1], -700];
      return;
    }
    this.home = a.side === 'A' ? FIELDS.filescamp : FIELDS[east()];
    const [n, e] = this.home;
    this.way = a.side === 'A' ? Math.PI / 2 : -Math.PI / 2;
    const at = [n + 152, e - 235 * Math.sin(this.way)];
    a.pos = [...at, -ground(...at) - 2];
    a.v = [0, 0, 0];
    a.q = euler(0, 0.2, this.way);
    a.attitude();
    a.speed = 0;
    a.rolling = true;
    a.throttle = 0;
    a.rpm = 0;
    a.boot = { t: 0 };
  }
  report() {
    return null; // nothing to win or lose
  }
  get target() {
    return this.home && [this.home[0], this.home[1], -ground(...this.home) - 12];
  }
  get order() {
    return this.home && this.me.flown && !this.me.rolling ? 'Your airfield' : '';
  }
  // The engine is swung by hand and the chocks hold the wheels until you open the throttle. boot: how far that has come, in seconds; the men in airfield.js keep time with it
  starting(dt) {
    const a = this.me,
      b = a.boot,
      at = [...a.pos],
      q = [...a.q];
    b.t += dt;
    const open = a.throttle > 0.15;
    if (!b.swung && b.t > (open ? 0.5 : 2.6)) {
      b.swung = b.t;
      this.b.events.push({ kind: 'contact!' });
    }
    if (b.swung && !b.lit && b.t > b.swung + 0.34) {
      b.lit = b.t;
      a.rpm = 300;
    }
    if (b.lit && !b.let && open && b.t > b.lit + 0.5) b.let = b.t;
    if (b.let && b.t > b.let + 0.8) {
      a.boot = null;
      return;
    }
    this.b.step(dt);
    a.pos = at;
    a.q = q;
    a.v = [0, 0, 0];
    a.speed = 0;
    a.attitude();
    if (!b.lit) a.rpm = b.swung ? 90 : 0;
    else a.rpm = Math.max(a.rpm, 380);
  }
  step(dt) {
    if (this.me.boot && this.me.rolling && !this.me.crashed) return this.starting(dt);
    this.b.step(dt);
    const a = this.me;
    if (a.crashed) {
      this.wait = (this.wait || 0) + dt;
      if (this.wait > 3) this.done = true;
      return;
    }
    if (a.rolling && a.flown && a.speed < 1.5) {
      a.flown = false;
      this.b.events.push({ kind: 'down safe', home: Math.hypot(a.pos[0] - this.home[0], a.pos[1] - this.home[1]) < 700 });
    }
  }
}
class Show {
  // over the ground that is laid out already, wherever that is, so that coming back to the menu costs nothing
  constructor([n0, e0] = land.at()) {
    const b = (this.b = new Battle()),
      e = clamp(front(n0) - 500, e0 - 4500, e0 + 4500);
    air.wind = [0, 0];
    b.flak = () => {};
    this.me = b.add({ type: 'albatros_d3', side: 'C', livery: 'baron', skill: 0.8, at: [n0, e, 800], heading: 0.4, sees: 9e3 });
    b.add({ type: 'nieuport', side: 'A', skill: 0.7, at: [n0 + 230, e + 170, 820], heading: 0.7, sees: 9e3 });
  }
  get foesLeft() {
    return [];
  }
  step(dt) {
    this.b.step(dt);
    if (this.b.planes.some(p => p.out)) {
      this.wait = (this.wait || 0) + dt;
      if (this.wait > 7) this.done = true;
    }
  }
}

// Setting up a flight takes a second or two of work that stops the picture. It is done behind a black page that says where you are going, and the page goes when everything is ready to be drawn.
// Only a real click or key gets the page. A flight started by a script (the tests do that) begins at once
// Lays out fields, houses and trees round a place. It takes up to a second, and nothing when you are still near the last one
const layOut = run => land.focus(...heart(run));
let behind = 0; // 0: nothing hidden; 1: at work; 2 and up: pictures drawn behind the page
const curtain = (line = '') => {
  const c = $('curtain');
  if (line) set(c.firstElementChild, line);
  c.classList.toggle('on', !!line);
};
// The menu can be read before the world behind it is made, and even before this file has come. A small script in index.html keeps a button pressed that early; here it is pressed again, now that there is a world to fly in
let held = null;
function opened() {
  held = window.early?.done() || null;
  if (!held) {
    held = 'front'; // what was chosen before the page loaded again for the other front
    atFront.land(id => pages.open(id));
    held = null;
    return;
  }
  curtain();
  held.click();
  held = null;
}
// The faces of the men are large pictures. Each is handed to the graphics card ahead of time and on its own; otherwise the first men who come near stop the game for a fifth of a second
const given = new Map();
async function present() {
  for (const t of faces()) {
    if (!given.has(t)) given.set(t, handOver(t));
    await given.get(t);
  }
}
// While the menu moves, a picture goes over in strips: all of it at once is felt
async function handOver(t) {
  const R = sky.renderer,
    gl = R.getContext(),
    { width: w, height: h } = t.image,
    ROWS = 256;
  if (!tempo.gentle()) {
    R.initTexture(t);
    return new Promise(r => setTimeout(r, 20));
  }
  t.source.dataReady = false;
  await turn();
  R.initTexture(t);
  // three's own copyTextureToTexture asks the card for its settings each time, and that waits until the card has caught up
  for (let y = 0; y < h; y += ROWS) {
    const strip = await createImageBitmap(t.image, 0, y, w, Math.min(ROWS, h - y), { colorSpaceConversion: 'none' });
    await turn();
    R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip);
    if (y + ROWS >= h) gl.generateMipmap(gl.TEXTURE_2D);
    R.state.unbindTexture();
    strip.close();
  }
  t.source.dataReady = true;
}
// The men of a parade. Called early, while something else is on the screen, it takes nearly all of the wait away
const muster = (C = camp(), rung = war && step(war, C)) => ready(C.side === 'C', !!C.french, rung?.nco, C.id).then(present),
  early = () => still.poor || rehearsal().catch(e => console.warn('No rehearsal', e));
// A parade is made of men, medals and aircraft that nothing else in the game uses. They are built once while you read, and the graphics card gets their programs then, not when the medal is due.
// In the menu the picture behind it moves, so there each picture gets one small piece of the work. The aircraft can't be cut up: they are left until a page covers everything
const rehearsed = {},
  lined = {};
let rehearsing = 0;
// In the air nothing of it is done at all (frame): it goes on when you have landed
const open = () => !behind && /^(menu|fly|foot)$/.test(document.body.dataset.mode);
tempo.gentle = () => rehearsing > 0 && open();
async function rehearsal(C = camp()) {
  const theirs = C.side === 'C',
    french = !!C.french;
  await (rehearsed[C.id] ||= (async () => {
    rehearsing++;
    try {
      await muster(C);
      const men = await unhurried(
        wardrobe(
          theirs,
          french,
          C.medals.map(m => m.id),
          dress.light,
          C.id,
        ),
        10,
      );
      await unhurried(sky.ask(men.group), 10);
      men.close();
    } catch (e) {
      delete rehearsed[C.id];
      throw e;
    } finally {
      rehearsing--;
    }
  })());
  if (open() || lined[C.id]) return;
  lined[C.id] = true;
  for (const livery of C.id === 'jasta'
    ? ['baron', 'lothar', 'wolff']
    : french
      ? C.id === 'n23'
        ? ['n23_lenoir', 'n23_casale', 'n23']
        : [C.livery?.Lufbery || '', 'thaw', 'lafayette']
      : ['']) {
    await breath();
    if (open()) return void (lined[C.id] = false);
    proto(rideNow(C), livery);
  }
}
let later = []; // the aircraft of those who come later in the mission
// where: gives the flight's place, if it is known before the flight is made. Its ground is then laid out in pieces first, so that nothing stands still for a second
async function prepare(line, begin, where) {
  if (behind) return;
  if (!window.event?.isTrusted && !held) return begin();
  behind = 1;
  curtain(line);
  run.b.t = 0;
  primeMarks();
  try {
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 140))); // until the dark page is really on the screen (it takes 0.12 s): a night raid holds up the graphics card for 2 s, and the old page would stand frozen
    await dark.work(); // photographs of the last flight that are still waiting
    if (where) await unhurried(land.laying(...where()), 12);
    begin();
    await foot?.ready;
    if (!foot) placeAll();
    await fields.manned(me.pos[0], me.pos[1]);
    await present();
    await canopies.ready().catch(e => console.warn('The airmen did not load', e));
    land.room(sky.renderer);
    await Promise.all([sky.warmLater(), stream.settle(-cam.position.z, cam.position.x, cam.position.y, 2500)]);
    await sky.pictures(() => false); // one at a time, before the hidden picture asks for them all at once
    sky.warm(wounds?.warm, [...run.b.planes.map(a => a.look3d.group), ...later, ...gas, stream.group]);
    primeMarks($('marks'));
    behind = 2;
  } catch (e) {
    console.error(e);
    behind = 0;
    curtain();
  }
}
// In the pilot's own seat, where his cockpit is drawn whole and he is not. False at the rear gun and while looking down through the sight
const seated = () => view === 0 && !second?.away;
const placeAll = () => {
  for (const a of run.b.planes) place(a, 0, a === me && seated());
  camera(0.05);
};
function start(kind, make) {
  footLeave();
  if (kind !== 'mission' || !camp().french) for (const f of Object.values(fields?.made || {})) f.crew.asWas(); // French clothes are for French flights
  if (kind === 'menu' && !behind) curtain();
  if (kind !== 'film') developing = null;
  if (kind !== 'film' && kind !== 'menu') sharpen();
  if (kind !== 'film' && (mode === 'film' || view > 2)) view = seatView;
  paths.hide();
  sky.steady = false;
  clear();
  if (run?.shared && !run.done) run.abandon();
  run = make();
  if (kind !== 'menu' && kind !== 'film' && !run.story) wear(run.me);
  air.rough = kind === 'menu' ? 0 : 0.7;
  if (kind !== 'menu' && kind !== 'film' && !run.lesson && !run.arcade) apply(run, opt, kind === 'famous');
  run.fair?.(); // two people in one fight fly by the same rules, whatever each has chosen
  me = run.me;
  mode = kind;
  foe = null;
  duel.clear();
  seen = {};
  best = { g: 0, v: 0 };
  stick = [0, 0];
  keyStick.clear();
  lookout.clear();
  sticks.begin();
  stickLook = 0;
  gaze.clear();
  hand = opt.control === 'mouse' ? 'mouse' : 'keys';
  keysOn = kind === 'menu' || kind === 'film' || opt.control === 'touch' || opt.control === 'stick' ? 0 : 14;
  over = 0;
  flyby = null;
  paused = false;
  if (kind !== 'menu' && run !== developing) layOut(run); // for photographs the ground is laid out in pieces, see dark.g.lay
  {
    const w = kind === 'film' ? conditions(run.def || {}) : (run.b.weather ||= new Weather(run.def || {})).now;
    sky.weather(w);
    wet.begin(w, cam);
    air.rough *= w.rough;
    if (run.def?.weather && run.def.wind === undefined && kind !== 'film') air.wind = [0, w.wind];
  }
  lines.begin(run);
  traffic.begin(run);
  fields.near(me.pos[0], me.pos[1]);
  fields.begin();
  if (kind !== 'film' && !run.raid && !run.arcade && !run.shared) Warfront.kites(run.b, Balloon);
  giants.begin(run);
  navy?.begin(run);
  fair.begin(run);
  second.begin(run, me, kind === 'film');
  canopies.begin();
  for (const a of run.b.planes) body(a);
  if (kind !== 'menu') {
    seat(me);
    me.assist = opt.assist === 'yes';
    if (kind !== 'film') stand(me);
    if (run.lesson) {
      me.assist = run.step1.assist !== false;
      keysOn = 0;
    }
  }
  if (run.home && run.way) lineUp();
  if (kind !== 'film')
    tape =
      kind === 'menu'
        ? null
        : Object.assign(new Tape(run), { hour: traffic.late, who: kind === 'mission' && named(war) ? full(war, camp()) : '' });
  signals = kind === 'mission' || (kind === 'quick' && !run.shared) ? new Signals(run) : null;
  voice.side(kind === 'mission' ? camp() : null, me.side === 'C', kind === 'menu' || kind === 'film' || !!run.lesson);
  $('flight').hidden = !signals?.leading;
  later = [];
  if (run.late) {
    const more = run.def.foes.map(([type, , , , who]) => body({ type, livery: who?.livery || '' }));
    for (const m of more) {
      m.used = false;
      m.group.visible = false;
    }
    later = more.map(m => m.group);
  } // those who come later in the mission, built now so the flight does not stop for them
  for (const q of [...run.b.balloons, ...(run.b.kites || [])]) {
    const g = new THREE.Group(),
      c = proto(q.model || (q.side === 'A' ? 'caquot' : 'balloon')).clone();
    c.position.z = q.L ? -q.L / 2 : -13;
    g.add(c);
    g.rotation.y = -Math.PI / 2;
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -14, 0), new THREE.Vector3(0, -q.pos[2] * -1 - 0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x35332e }),
    );
    g.add(line);
    g.line = line;
    g.small = []; // basket, rigging and crew: too small to see from two kilometres off, and there are balloons all along the front
    c.traverse(o => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius < 2.5) g.small.push(o);
    });
    g.q = q;
    scene.add(g);
    gas.push(g);
  }
  if (developing) return; // behind a page that is being read: nothing on the screen or in the ears changes
  if (kind !== 'film') shots = [];
  document.body.dataset.mode = kind === 'menu' || kind === 'film' ? kind : 'fly';
  for (const c of document.querySelectorAll('.card')) c.hidden = true;
  camPos.copy(P3(me.pos)).add(new THREE.Vector3(6, 3, 12));
  pad.fire = false;
  if (kind !== 'menu') {
    sound.start();
    sound.ready(run.b.planes);
    if (run.late) sound.ready(run.def.foes.map(([type]) => ({ type, t: TYPES[type] })));
    $('view').focus();
  }
  music.calm();
  music.scene(kind === 'menu' ? 'theme' : null, false, 3);
  if (!behind) sky.warm(wounds?.warm);
  acc = 0;
}
// Where the wheels and the tail skid touch, measured from the model itself
const legs = {};
function stand(a) {
  if (a.t.floats) return a.rolling && moor(a, ground(a.pos[0], a.pos[1]));
  a.gear = legs[a.type] ||= (() => {
    const g = a.look3d.group,
      v = new THREE.Vector3(),
      at = g.position.clone(),
      q = g.quaternion.clone();
    g.position.set(0, 0, 0);
    g.quaternion.identity();
    g.updateMatrixWorld(true);
    let front = [9, 0],
      back = [9, 0];
    g.traverse(o => {
      const p = o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position;
      if (!p || a.look3d.props.includes(o) || o.geometry.type === 'CircleGeometry' || o.geometry.type === 'PlaneGeometry') return;
      for (let i = 0; i < p.count; i += 2) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (v.z < 0.9 && v.z > -1.6 && v.y < front[0]) front = [v.y, v.z];
        if (v.z > 2.4 && v.y < back[0]) back = [v.y, v.z];
      }
    });
    g.position.copy(at);
    g.quaternion.copy(q);
    const rest = clamp(Math.atan2(back[0] - front[0], back[1] - front[1]), 0.12, 0.3);
    return { rest, sit: -front[0], tail: -front[0] * Math.cos(rest) - front[1] * Math.sin(rest) };
  })();
  if (a.rolling) {
    a.q = euler(0, a.gear.rest, a.psi);
    a.attitude();
    a.pos[2] = -ground(a.pos[0], a.pos[1]) - a.gear.tail;
  }
}
// The rest of the flight, parked in front of the sheds
function lineUp() {
  const [n, e] = run.home;
  const line = [0, 1, 2, 3].map(i =>
    park(me.type, me.issue ?? me.livery, [n + 182, e - 140 + i * 30], Math.PI + (hash(i, 4) - 0.5) * 0.12),
  );
  for (const [a, b] of [
    [209, -124],
    [208, -80],
  ])
    park(me.type, me.issue ?? me.livery, [n + a, e + b], Math.PI + 0.1); // and two in the sheds
  place(me, 0, false);
  fields.attend(run.home, line, me.boot ? me : null);
}
// One empty aircraft standing on the ground, its nose towards psi
function park(type, livery, at, psi) {
  const p = {
    type,
    livery,
    pos: [...at, 0],
    q: [1, 0, 0, 0],
    rpm: 0,
    throttle: 0,
    surf: { a: 0, e: 0.5, r: 0 },
    hp: { engine: 1, pilot: 1 },
    stick: [0, 0, 0],
    t: TYPES[type],
    rounds: 0,
    drums: 0,
    broken: 0,
    speed: 0,
    nz: 1,
    alt: 0,
    psi,
    phi: 0,
    th: 0,
    v: [0, 0, 0],
  };
  body(p);
  stand(p);
  p.q = euler(0, p.gear.rest, psi);
  p.pos[2] = -ground(...at) - p.gear.tail;
  place(p, 0, false);
  for (const c of p.look3d.crew || []) c.visible = false;
  p.look3d.parked = true;
  return p;
}
const menu = () => {
  $('film').hidden = true;
  still.left = 2;
  still.slow = 0;
  start('menu', () => new Show());
  if (sound.ctx) sound.tick(me, true);
  drawMenu();
  if (!touch) $('camp').focus({ preventScroll: true });
};
// Is a man of yours near enough to tell you anything?
const company = () =>
  !run.shared && !me.out && run.b.planes.some(p => p !== me && p.side === me.side && !p.out && dist(p.pos, me.pos) < 2500);
function say(t, s = 3) {
  $('say').textContent = t;
  $('say').classList.add('on');
  sayT = s;
}

// The way back when nothing can happen any more, left out (Mission.clear in campaign.js)
function straightHome() {
  if (mode === 'mission' && run.clear) run.finish();
  else if (run.loose) end.leave(run);
}
$('order').onclick = straightHome;

// ---------- controls ----------
// hand: what is flying at this moment. Pressing a flying key takes the stick from the mouse until you click
const FLYKEY = /^(Arrow|Key[WASDQE]$)/;
let hand = 'keys',
  keysOn = 0;
const keyStick = new KeyStick(),
  lookout = new Lookout(); // sees the ground coming when you do not
// Looking around with the keys: left, right, behind
const gaze = new Gaze();
const glance = () =>
  gaze.az + (stickLook && opt.control === 'stick' ? stickLook : keys.KeyB ? Math.PI * 0.86 : (keys.KeyZ ? 1.3 : 0) - (keys.KeyX ? 1.3 : 0));
addEventListener('keydown', e => {
  if (document.body.dataset.mode !== 'fly' || e.target.matches('select,input')) return;
  // the pause screen is a page to read: no key there may move the throttle or the camera, and Space presses its buttons
  if (paused) {
    if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) pause();
    return;
  }
  keys[e.code] = true;
  if (FLYKEY.test(e.code)) hand = 'keys';
  if (/Arrow|Space|Tab|Quote|Slash|Backspace/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  // under a parachute there is nothing left to fly
  if (me.man) {
    if (e.code === 'KeyC' || e.code === 'KeyV') canopies.look();
    if (e.code === 'KeyP' || e.code === 'Escape') pause();
    return;
  }
  if (e.code === 'KeyC') nextView();
  if (e.code === 'KeyT') lookFoe = true;
  if (ORDER_KEYS[e.code]) command(ORDER_KEYS[e.code]);
  if (e.code === 'Enter') straightHome();
  if (e.code === 'KeyJ') clearJam();
  if (e.code === 'Period') expose();
  if (e.code === 'Backspace' && run.arcade) return arcade.again();
  if (e.code === 'KeyM') swapSeat();
  if (e.code === 'KeyN') second.work();
  if (e.code === 'KeyY') lookDown();
  if (/^Digit\d$/.test(e.code)) me.throttle = (+e.code[5] || 10) / 10;
  if (e.code === 'KeyH') {
    keysOn = $('keys').hidden ? 1e9 : 0;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') pause();
  if (e.code === 'KeyG') {
    me.assist = !me.assist;
    me.settle();
    opt.assist = me.assist ? 'yes' : 'no';
    say(me.assist ? 'Assisted: your feet handle the rudder' : 'Full control: you fly every surface');
  }
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  rig.keys[e.code] = false;
  if (e.code === 'KeyT') lookFoe = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  rig.keys = {};
  pad.fire = pad.jump = lookFoe = false;
  // Another window, or the other screen: the keys go there now, and nobody would be flying
  pause(true);
});
const command = id => {
  const t = signals?.give(id, foe);
  if (t) say(t, 2.6);
  if (t?.startsWith(ORDERS[id].tell)) voice.call('give ' + id);
};
const swapSeat = () => {
    if (second.swap()) view = 0;
    headQ.identity();
  },
  lookDown = () => {
    second.peer();
    if (second.down) view = 0;
    headQ.identity();
  };
const nextView = () => {
  if (me.man) return canopies.look();
  second.down = false;
  view = (view + 1) % 3;
  say(['Cockpit', 'Chase', 'Fly-by'][view], 1.2);
};
const pause = on => {
  if (document.body.dataset.mode !== 'fly' || (behind && !on)) return;
  paused = on ?? !paused;
  $('pause').hidden = !paused;
  run.hold?.(paused); // a friend in the same fight waits too
  sound.tick(me, paused);
  (paused ? $('resume') : $('view')).focus({ preventScroll: true });
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause(true);
    if (mode === 'film') run.playing = false;
  }
});
let clearing = 0;
function clearJam() {
  if (me.jam && !clearing) {
    clearing = 1.6;
    sound.cock();
    say('Working the cocking handle', 1.6);
  } else if (!clearing && !me.crashed) {
    // the same key puts right the worst thing within the pilot's reach
    const r = begin(me);
    if (r) say(r.busy, me.mending.left);
  }
}
const V = $('view');
let mx = 0,
  my = 0;
V.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const r = V.getBoundingClientRect(),
    s = Math.min(r.width, r.height) * 0.38;
  mx = clamp((e.clientX - r.left - r.width / 2) / s);
  my = clamp((e.clientY - r.top - r.height / 2) / s);
});
V.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' && document.body.dataset.mode === 'fly') {
    hand = 'mouse';
    e.button === 0 ? (pad.fire = true) : (lookFoe = true);
  }
});
addEventListener('pointerup', e => {
  if (e.pointerType !== 'touch') {
    pad.fire = false;
    if (e.button === 2) lookFoe = false;
  }
});
V.addEventListener('contextmenu', e => e.preventDefault());
V.addEventListener(
  'wheel',
  e => {
    if (mode !== 'film') me.throttle = clamp(me.throttle - Math.sign(e.deltaY) * 0.06, 0, 1);
  },
  { passive: true },
);
{
  const z = $('stickpad');
  let id = null,
    ox,
    oy;
  z.addEventListener('pointerdown', e => {
    id = e.pointerId;
    z.setPointerCapture(id);
    ox = e.clientX;
    oy = e.clientY;
  });
  z.addEventListener('pointermove', e => {
    if (e.pointerId === id) {
      pad.x = clamp((e.clientX - ox) / 70);
      pad.y = clamp((e.clientY - oy) / 70);
      $('nub').style.transform = `translate(${pad.x * 38}px,${pad.y * 38}px)`;
    }
  });
  const up = () => {
    id = null;
    pad.x = pad.y = 0;
    $('nub').style.transform = '';
  };
  z.addEventListener('pointerup', up);
  z.addEventListener('pointercancel', up);
  const hold = (el, f) => {
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId);
      f(true);
    });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => f(false));
  };
  hold($('tfire'), v => (pad.fire = v));
  hold($('bail'), v => (pad.jump = v));
  hold($('tlook'), v => (lookFoe = v));
  $('tview').onclick = nextView;
  $('tthr').oninput = e => (me.throttle = +e.target.value);
  $('tjam').onclick = clearJam;
  $('tseat').onclick = swapSeat;
  $('tdown').onclick = lookDown;
  $('twork').onclick = () => second.work();
  $('tphoto').onclick = () => expose();
  $('tpause').onclick = () => pause();
}
// Flight stick or gamepad: which control does what is in stick.js
const sticks = new Sticks(opt.binds, opt.axes);
let stickLook = 0;
const BY_BUTTON = {
  view: () => nextView(),
  jam: () => clearJam(),
  drop: () => second.work(),
  gunner: () => swapSeat(),
  sight: () => lookDown(),
  photo: () => expose(),
  pause: () => pause(),
  leave: () => straightHome(),
};
const pressed = id => (TO_FLIGHT.includes(id) ? command(id) : BY_BUTTON[id]?.());
const tellStick = t => {
  if (t) $('learnsay').textContent = t;
};
$('learn').onclick = () => tellStick(sticks.teach());
$('skip').onclick = () => {
  tellStick(sticks.skip());
  keepStick();
};
$('unlearn').onclick = () => {
  tellStick(sticks.undo());
  keepStick();
};
$('levers').onclick = () => {
  tellStick(sticks.flip());
  keepStick();
};
const keepStick = () => {
  if (!sticks.learn && (opt.binds || null) !== sticks.saved) {
    opt.binds = sticks.saved;
    store.set(opt);
    setTimeout(() => pages.board());
  }
};
function learning(dt) {
  if (paused && opt.control === 'stick' && document.body.dataset.mode === 'fly' && sticks.tapped('pause')) pause();
  if (!$('stickset').hidden) {
    jobs.step();
    const text = sticks.now();
    if ($('leverat').textContent !== text) $('leverat').textContent = text;
    $('unlearn').hidden = !sticks.saved;
    $('skip').hidden = !sticks.learn;
  }
  if (sticks.learn) {
    tellStick(sticks.lesson(dt));
    keepStick();
  }
}
const jobs = jobsPage($('stickjobs'), sticks, () => {
  keepStick();
});
keepStick(); // settings thrown away by stick.js are gone for good
for (const k of ['gamepadconnected', 'gamepaddisconnected'])
  addEventListener(k, () => {
    if (!sticks.learn) tellStick(sticks.describe());
    pages.board();
    if (sticks.known() && !opt.stickMet) {
      opt.stickMet = 1;
      $('control').querySelector('[value=stick]').click();
      store.set(opt);
    }
  }); // an X56 is used as soon as it is first seen

function steer(dt) {
  let x = 0,
    y = 0,
    yaw = 0,
    fire = pad.fire || keys.Space;
  const k = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0);
  if (me.man) {
    if (opt.control !== 'stick') gaze.step(dt, 0, 0);
    hanging = [
      clamp(k('ArrowRight', 'ArrowLeft') + k('KeyD', 'KeyA') + pad.x),
      clamp(k('ArrowUp', 'ArrowDown') + k('KeyW', 'KeyS') - pad.y),
    ];
    const q = opt.control === 'stick' ? sticks.read(dt) : null;
    if (q) {
      hanging = [clamp(hanging[0] + curve(q.roll)), clamp(hanging[1] - curve(q.pitch))];
      gaze.step(dt, ...q.gaze.slice(0, 2), true, q.gaze[2]);
      if (q.view) canopies.look();
      if (q.did.includes('pause')) pause();
    }
    if (fire || q?.fire) canopies.skip(run.b, me);
    return;
  }
  let leap = keys.Backspace || pad.jump;
  const kx = clamp(k('ArrowRight', 'ArrowLeft') + k('KeyD', 'KeyA')),
    ky = clamp(k('ArrowDown', 'ArrowUp') + k('KeyS', 'KeyW'));
  yaw = k('KeyE', 'KeyQ');
  const thr = k('KeyR', 'KeyF') || k('Equal', 'Minus');
  if (thr) me.throttle = clamp(me.throttle + thr * dt * 0.7, 0, 1);
  const shape = v => curve(v);
  if (opt.control === 'mouse' && hand === 'mouse') {
    x = shape(mx);
    y = shape(my);
  } else if (opt.control === 'touch') {
    x = shape(pad.x);
    y = shape(pad.y);
  } else if (opt.control === 'stick') {
    const q = sticks.read(dt, me.throttle);
    x = curve(q.roll, opt.feel);
    y = curve(q.pitch, opt.feel);
    yaw = clamp(yaw + twist(q.yaw, q.roll, opt.feel));
    if (q.thr !== null) me.throttle = q.thr;
    if (q.nudge) me.throttle = clamp(me.throttle + q.nudge * dt * 0.7, 0, 1);
    fire ||= q.fire;
    lookFoe = !!(keys.KeyT || q.look);
    stickLook = q.glance;
    gaze.step(dt, ...q.gaze.slice(0, 2), view !== 1, q.gaze[2]);
    leap ||= q.jump;
    for (const id of q.did) pressed(id);
  }
  if (!run.lesson && !run.arcade && !run.shared) canopies.hold(dt, leap, run.b, me, touch ? 'hold here' : jobs.jump(opt.control));
  if (me.crew?.on && !me.crashed) {
    // at the rear gun: arrows, mouse or stick swing it, the letters tell the pilot where to go
    const gx = k('ArrowRight', 'ArrowLeft'),
      gy = k('ArrowUp', 'ArrowDown'),
      mouse = opt.control === 'mouse';
    second.man(
      dt,
      gx || gy ? [gx, gy] : opt.control === 'keys' ? [0, 0] : mouse ? [shape(mx), -shape(my)] : opt.control === 'touch' ? [x, -y] : [x, y],
      [k('KeyD', 'KeyA'), k('KeyS', 'KeyW')],
      fire,
      foe,
      me.assist,
    );
    keyStick.clear();
    stick = [0, 0];
    return;
  }
  const target = aimed(me, foe, run.b.balloons.concat(run.b.kites || [], run.still || [])),
    byKeys = opt.control === 'keys' || (hand === 'keys' && opt.control === 'mouse'),
    [hx, hy, hz] = keyStick.step(kx, ky, me, target, dt, byKeys && me.assist && !me.dead ? (run.lesson ? 1 : aim(opt)) : 0);
  if (byKeys || kx) x = hx;
  if (byKeys || ky) y = hy;
  if (!yaw) yaw = hz;
  // a stick, a mouse or a thumb gets the same help as the keys
  if (!byKeys && !kx && !ky && me.assist && !me.dead) {
    const [sx, sy, sz] = keyStick.steady(x, y, me, target, dt, run.lesson ? 1 : aim(opt));
    x = sx;
    y = sy;
    if (!yaw) yaw = sz;
  }
  [x, y] = lookout.hands(me, x, y, dt);
  const rate = Math.min(1, dt * (opt.control === 'stick' && !kx && !ky ? 30 : 14)); // a real stick has its own weight: hardly any more is added
  stick[0] += (x - stick[0]) * rate;
  stick[1] += (y - stick[1]) * rate;
  me.stick.roll = stick[0];
  me.stick.pitch = stick[1];
  me.stick.yaw += (yaw - me.stick.yaw) * Math.min(1, dt * 6);
  me.trigger = !!fire;
  if (run.eyes) run.eyes = { glance: glance(), look: lookFoe };
}

// One round fired: the gun works, a wisp of smoke, and the empty case thrown clear
const gv = new THREE.Vector3(),
  gw = new THREE.Vector3(),
  gq = new THREE.Quaternion();
function discharge(a, swung, top) {
  const g = a.look3d?.shot(a, swung, top);
  if (!g) return;
  const d = cam.position.distanceTo(a.look3d.group.position);
  if (d > 160) return;
  const v = P3(a.v),
    own = a === me && view === 0;
  g.muzzle(gv);
  fx.add(gv, 0xc9c4b8, {
    size: 0.035,
    grow: own ? 0.9 : 1.6,
    life: 0.3 + Math.random() * 0.25,
    alpha: own ? 0.16 : 0.3,
    vel: v.clone().multiplyScalar(0.82).toArray(),
    drag: 3,
  });
  if (d > 45) return;
  g.port(gv);
  g.throwDir(gw, gq);
  fx.chip(
    gv,
    gw
      .multiplyScalar(0.8 + Math.random() * 0.5)
      .add(v)
      .add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)),
    [0.012, 0.012, 0.057],
    0xc39a48,
    2.2,
  );
}

const eye = new Eye(), // which enemy is marked for you
  duel = new Duel(); // your hits, and whoever is behind you
let hanging = [0, 0]; // under a parachute the keys turn your eyes
const STILL = [0, 0, 0]; // a balloon does not fly anywhere
// ---------- one step ----------
function tick(dt) {
  const film = mode === 'film' || mode === 'cinema',
    quiet = mode === 'menu' || mute;
  if (mode !== 'menu' && !film && !(run.shared && me !== run.me)) steer(dt);
  const aloft = !film && !quiet && me.man && !down(run.b, me.man); // under a parachute: the flight is not over until he is down
  if (aloft) canopies.step(run.b, me);
  else if (me.man && !me.crashed && !film) me.crashed = true; // wherever she went, he will never know
  if (run.done || aloft) run.b.step(dt);
  else run.step(dt);
  // a seaplane may lie on the water as long as you like, if she can still get off it
  const stuck = me.hp.engine < 0.3 || me.dry;
  if (me.rolling && !run.home && !film && me.speed < 1.5 && !me.crashed && (stuck || !me.t.floats)) {
    me.landed = me.crashed = true;
    me.cause ||= me.t.floats
      ? me.dry
        ? 'Out of petrol, came down on the water'
        : 'Engine gone, came down on the water'
      : me.hp.engine < 0.5
        ? 'Engine gone, landed in a field'
        : 'Landed in a field';
  }
  if (mode !== 'menu') run.b.events.push(...traffic.shoot(run.b.guns.list, film));
  const news = run.b.take();
  if (!film && tape) {
    tape.note(news);
    tape.step();
  }
  if (!film && !quiet && !run.lesson && duel.step(run.b, me, dt)) {
    say('Behind you! Turn!', 2);
    if (run.shared || !voice.warn(me, run.b.planes))
      sound.alarm(clamp(P3(duel.tail.pos).sub(cam.position).normalize().dot(camRight), -0.7, 0.7));
  }
  for (const e of news) {
    if (e.kind === 'struck') {
      if (e.by === me && !film) traffic.tell(e, say);
      continue;
    }
    lines.event(e);
    giants.event(e);
    if (!film) canopies.event(e, me, quiet);
    fair.event(e, quiet ? null : heard);
    const a = e.a,
      far = p => cam.position.distanceTo(p),
      side = p => {
        const v = p.clone().sub(cam.position).normalize();
        return v.dot(camRight);
      };
    navy?.event(e, quiet, far, side);
    second.event(e, quiet, far, side);
    if (e.kind === 'shot') {
      discharge(e.by, e.swung, e.top);
      if (!quiet) {
        const p = P3(e.by.pos);
        sound.shot(far(p), e.by === me && view < 2, side(p), e.by, e.swung);
      }
    } else if (e.kind === 'hit') {
      const p = P3(e.p);
      if (e.body)
        fx.add(p, 0x5a5148, {
          size: 0.2,
          grow: 1.4,
          life: 0.5,
          alpha: 0.7,
          vel: P3(a.v || STILL)
            .multiplyScalar(0.7)
            .toArray(),
        });
      fx.splinters(p, P3(a.v || STILL), e.body ? 1 : 2, 0.25);
      if (!a.balloon) wounds.hit(a, e);
      if (e.by === me && a !== me && me.forgive) {
        // your own hits: dust and splinters large enough to see from where you are, and a sound you cannot miss
        const d = far(p);
        if (d > 60)
          fx.add(p, 0xd8cbb0, {
            size: 0.12 + d * 0.0028,
            grow: 1.8,
            life: 0.35,
            alpha: 0.8,
            vel: P3(a.v || STILL)
              .multiplyScalar(0.85)
              .toArray(),
          });
        if (!film && duel.struck(a) && !quiet) sound.home(e.body);
      }
      if (a === me && !quiet) {
        sound.hit(e.zone, Math.max(-0.7, Math.min(0.7, a.local(e.p)[1] * 0.4)));
        music.hurt();
        shake = 0.5;
      }
    } else if (e.kind === 'snap') {
      place(a, 0, false);
      wounds.snap(a, e, P3(a.v));
      if (!quiet) {
        if (a === me) sound.snap();
        else sound.crash(far(P3(a.pos)) * 1.6, side(P3(a.pos)));
      }
    } else if (e.kind === 'crash') {
      const p = P3(a.pos),
        v = P3(e.was || a.was || STILL);
      a.fell = 0;
      const wet = drowned(a.pos[0], a.pos[1]);
      a.burns = !wet && (!!a.fire || v.length() > 38);
      place(a, 0, false);
      wounds.scars.coarse = far(p) > 220 ? 2.5 : 1;
      wounds.crash(a, v, a.burns, e.at, wet);
      wounds.scars.coarse = 1;
      if (wet) splash(fx, p, ground(a.pos[0], a.pos[1]), Math.min(1, 0.3 + v.length() / 50));
      else fx.crash(p, v, a.burns);
      if (!quiet) {
        sound.crash(a === me && !a.man ? 4 : far(p), side(p));
        if (a.burns) sound.shell(a === me && !a.man ? 9 : far(p), side(p));
        if (far(p) < 60) shake = 1;
      }
    } else if (e.kind === 'torn') wounds.torn(a, e);
    else if (e.kind === 'brush') {
      if (!quiet) {
        sound.hit();
        shake = 1;
        say(
          e.mate ? 'You touched wings with one of your own. Give him room!' : 'You touched him! The wings are badly torn. Keep clear.',
          4,
        );
      }
    } else if (e.kind === 'landed' && e.over) {
      place(a, 0, false);
      wounds.over(a);
    } else if (e.kind === 'landed' && drowned(a.pos[0], a.pos[1])) {
      if (!a.t.floats) a.afloat = 0.01; // wheels sink, floats do not
      splash(fx, P3(a.pos), ground(a.pos[0], a.pos[1]), 0.35);
    } else if (e.kind === 'archie') {
      const p = P3(e.at),
        d = far(p);
      fx.shell(p, e.side === 'A');
      if (!quiet) {
        sound.shell(d, side(p));
        if (e.near < 45 && d < 60) shake = 1;
      }
    } else if (e.kind === 'splash') {
      fx.add(P3(e.at), 0x7a6a52, { size: 0.5, grow: 2.6, life: 0.9, alpha: 0.6, vel: [0, 5, 0], drag: 2 });
    } else if (e.kind === 'light') {
      const by = e.by,
        up = P3(toW(by, [0.85, 0.22, -0.75])).normalize();
      const side = P3(toW(by, [0, 1, 0]));
      for (const k of e.two ? [-0.13, 0.13] : [0])
        lights.fire(P3(by.pos).addScaledVector(up, 1.3), P3(by.v), up.clone().addScaledVector(side, k), e.color);
      if (!quiet && by === me) sound.play('backfire', 0.4, { rate: 1.5 });
    } else if (e.kind === 'balloon') {
      if (e.q.burning > 0) {
        if (!film) say(e.q.free ? 'She is alight!' : 'The balloon is alight!', 4);
        const p = P3(e.q.pos);
        fx.blast(p, 2.4);
        if (!quiet) sound.shell(far(p) * 0.7, side(p));
      }
    } else if (quiet) continue;
    else if (e.kind === 'down' && e.by === me && !film) music.won();
    else if (film) {
      if (e.kind === 'down') say(`${a === run.you ? 'You are' : `${a.pilot || 'The ' + TYPES[a.type].name} is`} going down.`, 3);
    } else if (e.kind === 'word') {
      say(e.text, e.s ?? 5);
      if (e.call) voice.call(e.call, e.n);
    } else if (e.kind === 'contact!') {
      say('Contact!', 1.2);
      voice.call('contact');
    } else if (e.kind === 'contact') {
      if (company() && run.def?.prey) voice.call('prey');
      run.story ||
        mode === 'quick' ||
        say(run.def?.prey ? `${run.def.prey[0].toUpperCase() + run.def.prey.slice(1)} ahead.` : 'Enemy scouts. Watch above you.', 3.5);
    } else if (e.kind === 'petrol') say('Your petrol is getting low. Go home.', 5);
    else if (e.kind === 'scouts') {
      say(run.story ? 'More S.E.5as, coming down on you!' : 'Scouts coming down on you!', 4);
      if (company()) voice.call('scouts');
    } else if (e.kind === 'seen') say(run.def.job === 'strafe' ? 'That will hold them.' : 'Seen and noted.', 2.5);
    else if (e.kind === 'up') {
      say(seen.up || mode !== 'free' ? 'Airborne' : 'You are flying. Land here whenever you like.', 3);
      seen.up = 1;
    } else if (e.kind === 'mended') say(e.what === 'done' ? e.text : 'The repair is broken off.', 2.5);
    else if (e.kind === 'bounce') {
      sound.bump();
      shake = 0.4;
      if (e.wet) splash(fx, P3(a.pos), ground(a.pos[0], a.pos[1]), 0.3);
      say('A bounce. Hold her off.', 1.5);
    } else if (e.kind === 'down safe')
      say(e.home ? 'Home, and in one piece. Throttle up to go again.' : 'Down safely. Throttle up to go again.', 6);
    else if (e.kind === 'home') {
      say(run.b.met || /balloon|strafe/.test(run.def.job) ? 'That will do. Home.' : 'Time to go home.', 4);
      if (company()) voice.call('home');
    } else if (e.kind === 'down' && a !== me) {
      const own = a.side === me.side,
        who = a.pilot || TYPES[a.type].name;
      if (company()) voice.call(e.by === me ? 'got' : own && !a.landed ? 'lost' : '');
      if (e.by === me) say(`${a.pilot ? a.pilot + ', ' : ''}${TYPES[a.type].name} down. ${a.cause}.`, 5);
      else if (own && a.pilot && a.landed) say(`${who} is down in a field.`, 4);
      else if (own && a.pilot) say(`${who} is going down.`, 4);
    }
  }
  if (clearing > 0 && (clearing -= dt) <= 0) {
    clearing = 0;
    me.jam = 0;
    me.heat = 0.3;
    say('Guns clear', 1.5);
  }
}
// What a challenge sounds like: a toy balloon bursting, and a gate passed well or badly
const heard = (kind, p) =>
  kind === 'pop'
    ? sound.play('backfire', 0.9 / (1 + cam.position.distanceTo(p) / 300), { rate: 1.7 })
    : kind === 'gate'
      ? sound.play('cock', 0.7, { rate: 1.5 })
      : sound.play('strike', 0.6, { rate: 0.6 });
let smokeT = 0,
  earT = 0;
// Thin blue-grey exhaust from the pipes of aircraft near enough to see it
function exhaust(a, dt) {
  const m = a.look3d;
  if (!m?.pipes.length || a.rpm < 200 || cam.position.distanceTo(m.group.position) > 130) return;
  for (const q of m.pipes)
    if (Math.random() < dt * 26)
      fx.add(m.group.localToWorld(gv.copy(q)), 0x8d9299, {
        size: 0.06,
        grow: 1.1,
        life: 0.45 + Math.random() * 0.35,
        alpha: 0.06 + 0.08 * a.throttle,
        vel: P3(a.v).multiplyScalar(0.72).toArray(),
        drag: 2.4,
      });
}
// The shadow each aircraft throws on the ground, once it is low enough to have one
const shades = [],
  shadeMat = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    color: 0x0a0d12,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    map: canvas(128, 128, c => {
      c.filter = 'blur(1.5px)';
      c.fillStyle = '#fff';
      c.fillRect(6, 34, 116, 24);
      c.fillRect(57, 14, 14, 104);
      c.fillRect(42, 104, 44, 14);
    }),
  });
function shadeAll() {
  const list = run.b.planes.filter(p => !p.crashed);
  while (shades.length < list.length) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMat.clone());
    m.renderOrder = 1;
    scene.add(m);
    shades.push(m);
  }
  shades.forEach((m, i) => {
    const p = list[i],
      up = p ? p.alt - ground(p.pos[0], p.pos[1]) : 1e4;
    if (up > 700) {
      m.visible = false;
      return;
    }
    let L = up / sunDir.y;
    const c = P3(p.pos),
      at = c.clone();
    for (let k = 0; k < 3; k++) {
      at.copy(c).addScaledVector(sunDir, -L);
      L += (at.y - ground(-at.z, at.x)) / sunDir.y;
    }
    m.visible = L > 0 && L < 1600;
    if (!m.visible) return;
    const h = ground(-at.z, at.x),
      d = 6,
      nx = (ground(-at.z, at.x + d) - h) / d,
      nz = (ground(-at.z - d, at.x) - h) / d;
    m.position.set(at.x, h + 0.25, at.z);
    m.quaternion
      .setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-nx, 1, -nz).normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -p.psi));
    m.scale.set(p.t.b * (0.35 + 0.65 * Math.abs(Math.cos(p.phi))), 1, p.t.b * 0.8);
    m.material.opacity = 0.62 * Math.max(0, 1 - up / 700) * (1 - sky.wx.r);
    // the sun's lamp draws your own aircraft's true shadow up to 60 m away: on smooth water two of them would show
    if (p === me && p.t.floats) m.material.opacity *= clamp((L - 35) / 20, 0, 1);
  });
}
// lean: for time that is worked out before a film's picture opens; the traffic on the roads can wait until it is seen
function effects(dt, lean = false) {
  shadeAll();
  lights.step(dt, cam);
  fx.update(dt, cam);
  giants.update(dt, sky.h || 540, lag);
  navy?.update(dt);
  fair.update(run);
  second.update(dt);
  canopies.update(run.b, mode === 'film' ? tape : null, air.wind);
  lines.update(dt, cam, air.wind, stream.stats.made);
  if (!lean) traffic.update(dt, cam, stream.stats.made, mode === 'menu' ? null : me);
  for (const a of run.b.planes) {
    const p = P3(a.pos);
    if (!a.crashed) {
      a.was = a.v;
      if (dt && a.rolling && a.t.floats) spray(fx, a, dt, P3, toW);
      if (dt && !a.dry) exhaust(a, dt);
      wounds.smoke(a, dt);
    } else if (!a.landed && a.burns) {
      a.fell += dt;
      fx.pyre(a.look3d.group.position, dt, a.fell);
    }
  }
  wounds.step(dt, air.wind);
  for (const g of gas) {
    const q = g.q;
    g.position.copy(P3(q.pos));
    g.visible = q.burning < (q.free ? 22 : 9);
    const far = cam.position.distanceTo(g.position);
    g.line.visible = !q.free && far < 1600;
    for (const o of g.small) o.visible = far < 2000;
    if (q.free) g.rotation.y = -q.psi;
    g.line.scale.y = 1;
    if (!q.burning) g.children[0].scale.setScalar(1);
    g.line.geometry.setFromPoints([new THREE.Vector3(0, -14, 0), new THREE.Vector3(0, ground(...q.home) + q.pos[2], 0)]);
    if (q.burning) {
      g.children[0].scale.setScalar(Math.max(0.25, 1 - q.burning * (q.free ? 0.035 : 0.1)));
      const f = Math.max(0, 1 - q.burning / 9);
      for (let i = 0; i < 4; i++)
        if (Math.random() < dt * 50) {
          const p = g.position
            .clone()
            .add(new THREE.Vector3((Math.random() - 0.5) * 20 * f, (Math.random() - 0.3) * 9 * f, (Math.random() - 0.5) * 7 * f));
          i
            ? fx.add(p, 0x16120f, {
                size: 2.2,
                grow: 4,
                life: 1.2 + Math.random(),
                heat: 1.45,
                cool: 2,
                vel: [0, 5, 0],
                drag: 0.5,
                lift: 4,
                alpha: 1,
              })
            : fx.add(p, 0x171310, { size: 3, grow: 3, life: 14 + Math.random() * 8, vel: [0, 6, 0], drag: 0.4, lift: 1, alpha: 0.9 });
        }
    }
  }
  if (run.goals && (smokeT -= dt) < 0) {
    smokeT = 0.22;
    for (const g of run.goals)
      fx.add(new THREE.Vector3(g.at[1] + Math.random() * 90, ground(g.at[0], g.at[1]) + 8, -g.at[0] + Math.random() * 90), 0x3a342f, {
        size: 9,
        grow: 3.4,
        life: 26,
        vel: [2, 9, 1],
        drag: 0.05,
        alpha: 0.6,
        heat: Math.random() < 0.3 ? 1.1 : 0,
        cool: 14,
      });
  }
  fields.step(dt, stream.stats.made);
  let n = 0;
  for (const b of run.b.guns.list)
    if (b.tracer && n < 300) {
      const v = P3(b.v),
        p = P3(b.p).addScaledVector(v, -lag);
      v.normalize();
      TB.set([p.x, p.y, p.z, p.x - v.x * 9, p.y - v.y * 9, p.z - v.z * 9], n * 6);
      n++;
    }
  tracers.geometry.setDrawRange(0, n * 2);
  tracers.geometry.attributes.position.needsUpdate = true;
}
function place(a, dt, full) {
  const g = (a.look3d || body(a)).group,
    b = v => P3(toW(a, v));
  g.visible = true;
  M4.makeBasis(b([0, 1, 0]), b([0, 0, -1]), b([-1, 0, 0]));
  g.quaternion.setFromRotationMatrix(M4);
  g.position.copy(P3(a.pos));
  if (a.afloat) {
    // down on the water in one piece: the engine is the heaviest part, so the nose goes under first
    a.afloat += dt;
    const k = 1 - Math.exp(-a.afloat / 9),
      sway = Math.sin(a.afloat * 0.8) * 0.02;
    g.rotateX(-0.2 * k + sway);
    g.rotateZ(0.09 * k + Math.sin(a.afloat * 0.55) * 0.025);
    g.position.y -= 0.7 + 0.9 * k;
  }
  const far = cam.position.distanceTo(g.position);
  a.look3d.update(a, dt, full, far, (far * 2 * Math.tan((cam.fov * Math.PI) / 360)) / renderer.domElement.height);
  wounds.update(a, dt);
  a.flash = Math.max(0, (a.flash || 0) - dt);
}

const headQ = new THREE.Quaternion();
let camAt = null; // where the followed aircraft was in the last picture, so that the chase camera is carried along with it
function camera(dt) {
  const g = me.look3d.group,
    up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion),
    fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion);
  let fov = 62;
  if (view !== 1 || me.crashed) camAt = null;
  if (mode === 'menu') {
    const p = P3(me.pos),
      t = performance.now() / 1000,
      f = P3(me.v).normalize(),
      side = new THREE.Vector3(-f.z, 0, f.x).normalize(),
      wide = innerWidth > 760;
    cam.position
      .copy(p)
      .addScaledVector(f, 10 + Math.sin(t * 0.13) * 5)
      .addScaledVector(side, wide ? -8.5 : -10)
      .add(new THREE.Vector3(0, 1.5 + Math.sin(t * 0.2) * 2, 0));
    cam.up.set(0, 1, 0);
    wide ? p.addScaledVector(side, -0.2).addScaledVector(f, 2.8) : (p.y -= 2.6);
    cam.lookAt(p);
    cam.fov = 48;
    cam.updateProjectionMatrix();
    return;
  }
  if (me.man && mode !== 'film') {
    if (!paused) fov = canopies.camera(dt, run.b, me, hanging, glance());
    shake = 0;
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return;
  }
  const aim = foe && !foe.crashed ? foe.pos : run.target,
    foeP = aim && P3(aim),
    track = lookFoe && foeP && !me.crashed;
  if (mode === 'film' && view === 5) fov = rig.free(cam, dt, g.position);
  else if (mode === 'film' && view === 4 && foe) fov = rig.enemy(cam, dt, me, foe, reel.cut?.wide);
  else if (mode === 'film' && (view === 3 || view === 4)) {
    const e = Math.cos(orbit.el) * orbit.r;
    cam.position.copy(g.position).add(new THREE.Vector3(Math.sin(orbit.az) * e, Math.sin(orbit.el) * orbit.r, Math.cos(orbit.az) * e));
    cam.position.y = Math.max(cam.position.y, ground(-cam.position.z, cam.position.x) + 2);
    cam.up.set(0, 1, 0);
    cam.lookAt(track ? foeP : g.position);
    fov = 46;
  } else if (me.crashed || view === 2) {
    if (!flyby || flyby.distanceTo(g.position) > 230 || (me.crashed && flyby.distanceTo(g.position) > 60)) {
      flyby = g.position
        .clone()
        .addScaledVector(P3(me.v), me.crashed ? 0 : 1.7)
        .add(new THREE.Vector3(12, me.crashed ? 14 : 3, me.crashed ? 26 : 8));
      flyby.y = Math.max(flyby.y, ground(-flyby.z, flyby.x) + 3);
    }
    cam.position.copy(flyby);
    cam.up.set(0, 1, 0);
    cam.lookAt(g.position);
    fov = 40;
  } else if (view === 1) {
    if (glance()) fwd.applyAxisAngle(up, glance());
    if (gaze.el) fwd.applyAxisAngle(gv.crossVectors(fwd, up).normalize(), gaze.el);
    const want = g.position.clone().addScaledVector(fwd, -18).addScaledVector(up, 3.4);
    if (track)
      want
        .copy(g.position)
        .addScaledVector(foeP.clone().sub(g.position).normalize(), -18)
        .add(new THREE.Vector3(0, 3.5, 0));
    if (camAt) camPos.add(gv.copy(g.position).sub(camAt));
    (camAt ||= new THREE.Vector3()).copy(g.position);
    camPos.lerp(want, 1 - Math.exp(-dt * 9));
    if (camPos.distanceTo(g.position) > 30) {
      camPos.copy(want);
      camUp.copy(up);
    }
    camUp.lerp(up, 1 - Math.exp(-dt * 5)).normalize();
    cam.position.copy(camPos);
    if (gaze.away) cam.position.y = Math.max(cam.position.y, ground(-cam.position.z, cam.position.x) + 1.5);
    cam.up.copy(track ? new THREE.Vector3(0, 1, 0) : camUp);
    cam.lookAt(track ? foeP : g.position.clone().addScaledVector(fwd, 30));
  } else if ((fov = second.aim(g, cam.aspect))) {
    if (second.manned && !second.down) shake *= 0.6;
  } else {
    const eye = me.look3d.eye.clone();
    eye.y -= clamp((me.nz - 1) * 0.02, -0.03, 0.05); // the head sinks under load, and bobs in rough air
    cam.position.copy(eye.applyQuaternion(g.quaternion).add(g.position));
    const q = new THREE.Quaternion();
    if (track) {
      M4.lookAt(cam.position, foeP, up);
      q.setFromRotationMatrix(M4).premultiply(g.quaternion.clone().invert());
    } else q.setFromEuler(new THREE.Euler(keys.KeyV ? -0.72 : (TYPES[me.type].gun?.elev ? 0.47 : -0.045) + gaze.el, glance(), 0, 'YXZ'));
    headQ.slerp(q, 1 - Math.exp(-dt * 9));
    cam.quaternion.copy(g.quaternion).multiply(headQ);
    fov = innerWidth < innerHeight ? 80 : 70;
  }
  shake = Math.max(0, shake - dt * 2);
  const s =
    shake * 0.012 + Math.max(0, me.stress - 0.75) * 0.03 + (me.flash ? 0.0025 : 0) + (me.rolling ? Math.min(0.004, me.speed * 0.00016) : 0);
  cam.rotateX((Math.random() - 0.5) * s);
  cam.rotateZ((Math.random() - 0.5) * s);
  if (me.buffet && !me.rolling && !me.crashed) {
    const [x, z] = drumming(felt(me), me.age);
    cam.rotateX(x);
    cam.rotateZ(z);
  }
  if (Math.abs(cam.fov - fov) > 0.1) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld(); // the markers are placed before the picture is drawn: without this they trail one picture behind it
}

// ---------- readouts and markers ----------
const proj = new THREE.Vector3(),
  marks = Array.from({ length: 22 }, () => {
    const d = document.createElement('div'),
      b = document.createElement('b'),
      t = document.createElement('span');
    d.className = 'mark';
    d.append(b, t);
    d.hidden = true;
    $('marks').append(d);
    return d;
  }),
  set = (e, v) => {
    if (e.textContent !== v) e.textContent = v;
  };
const sides = {};
// The graphics card takes 0.1 s to learn to draw each kind of mark, and used to do so in the middle of a fight. All kinds are drawn beforehand, too faint to see
// They are drawn over the page and, once a flight is ready, also among the real ones: Chrome makes some things anew for every layer.
// The hit cross is two plain bars and not a colour gradient, because its first showing stopped a fight for a quarter of a second (RTX 4090)
function primeMarks(into = document.body) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:50%;top:50%;z-index:99;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  ['lead', 'lead struck', 'struck', 'foe', 'foe off', 'foe tail', 'foe tail off', 'foe dim', 'pal', 'goal', 'goal off'].forEach(
    (cls, i) => {
      const d = document.createElement('div'),
        b = document.createElement('b'),
        t = document.createElement('span');
      d.className = `mark ${cls}`;
      d.style.transform = `translate(${(i % 4) * 70 - 105}px,${(i >> 2) * 70}px)`;
      if (/off/.test(cls)) b.style.transform = 'rotate(.6rad)';
      t.textContent = '320 m';
      b.style.opacity = t.style.opacity = 0.02;
      d.append(b, t);
      box.append(d);
    },
  );
  into.append(box);
  setTimeout(() => box.remove(), 1500);
}
function mark(d, pos, cls, text, edge) {
  proj.copy(P3(pos)).project(cam);
  const [W, H] = wide,
    ahead = proj.z < 1;
  let x = ahead ? proj.x : -proj.x,
    y = ahead ? proj.y : -proj.y;
  const off = !ahead || Math.abs(x) > 0.94 || Math.abs(y) > 0.9;
  if (off && !edge) {
    d.hidden = true;
    return;
  }
  if (off) {
    const k = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.8, 0.001);
    x /= k;
    y /= k;
  }
  const way = Math.atan2(x * W, y * H);
  // from the seat an arrow at the lower edge would lie on the dials: it goes to the side he is on, and changes sides only when he clearly has
  if (off && y < -0.3 && seated()) {
    const side = (sides[cls] = Math.abs(x) > 0.1 || !sides[cls] ? (x < 0 ? -1 : 1) : sides[cls]);
    x = side * 0.92;
    y = -0.3;
  }
  d.hidden = false;
  d.className = `mark ${cls}${off ? ' off' : ''}`;
  d.style.transform = `translate(${((x + 1) / 2) * W}px,${Math.max(((1 - y) / 2) * H, off ? 116 * ui : 0)}px)`;
  d.firstChild.style.transform = off ? `rotate(${way}rad)` : '';
  d.lastChild.style.transform = off ? `translateX(${Math.round(-x * 55)}px)` : ''; // at the edge of the picture the words move inwards, or half of them would be cut off
  set(d.lastChild, text);
}
function hud(dt) {
  if (mode === 'film') {
    $('keys').hidden = true;
    arcade.draw(null);
    return filmHud(dt);
  }
  keysOn -= dt;
  $('keys').hidden = keysOn <= 0 || mode === 'menu';
  second.inside = view === 0;
  second.draw();
  sayT -= dt;
  if (sayT <= 0) $('say').classList.remove('on');
  $('black').style.opacity = clamp(me.black * 1.15, 0, 0.96);
  if (mode === 'menu') return;
  if (me.man) {
    const q = canopies.read(run.b, me, touch);
    set($('spd'), Math.round(q.speed * 3.6) + ' km/h');
    set($('alt'), Math.round(q.height) + ' m');
    $('order').hidden = !q.order;
    set($('order'), q.order);
    marks.forEach((m, i) => {
      if (i || me.crashed) m.hidden = true;
    });
    if (!me.crashed) mark(marks[0], me.pos, 'pal', 'Your aircraft', false);
    return;
  }
  best.g = Math.max(best.g, me.nz);
  best.v = Math.max(best.v, me.speed * 3.6);
  set($('spd'), Math.round(me.speed * 3.6) + ' km/h');
  set($('alt'), Math.round(me.alt - ground(me.pos[0], me.pos[1])) + ' m');
  set($('gee'), me.nz.toFixed(1) + ' g');
  set($('thr'), Math.round(me.throttle * 100) + '%');
  set(
    $('amm'),
    (me.crew?.on
      ? me.crew.reload
        ? 'Changing drum'
        : `${me.crew.rounds} + ${me.crew.drums * me.crew.T.rounds}`
      : !me.t.rounds
        ? 'Observer'
        : me.jam && !me.puppet
          ? 'Jammed'
          : me.reload
            ? 'Changing drum'
            : me.rounds + (me.drums ? ` + ${me.drums * me.t.rounds}` : '')) +
      (me.top ? ` / ${me.top.reload ? 'drum' : me.top.rounds}` : ''),
  );
  $('amm').classList.toggle(
    'bad',
    !!me.t.rounds &&
      !me.crew?.on &&
      ((!!me.jam && !me.puppet) || me.rounds + me.drums * 90 + (me.top ? me.top.rounds + me.top.drums * 90 : 0) < 50),
  );
  $('strain').style.width = clamp(me.stress, 0, 1) * 100 + '%';
  $('strain').classList.toggle('bad', me.stress > 0.75);
  if (touch) $('tthr').value = me.throttle;
  // the enemy you are looking at: the one nearest the middle of the view, unless you are holding Look
  const foes = run.b.planes.filter(p => p.side !== me.side && !p.crashed && dist(p.pos, me.pos) < 3200 && (!run.raid || run.sees(p)));
  if (!foe || foe.out || !foes.includes(foe) || !lookFoe) {
    eye.foe = foe;
    foe = eye.pick(
      me,
      foes.filter(p => !p.out),
      p => {
        proj.copy(P3(p.pos)).project(cam);
        return proj.z < 1 ? Math.min(3, Math.hypot(proj.x, proj.y)) : 3;
      },
      dt,
    );
  }
  let i = 0;
  for (const p of foes) {
    const R = dist(p.pos, me.pos);
    if (p.out || i > 9) continue;
    const how = me.forgive ? worn(p) : '';
    if (p === duel.tail && duel.held > 0.5) mark(marks[i++], p.pos, 'foe tail', Math.round(R) + ' m', true);
    else if (p === foe)
      R > 110 ? mark(marks[i++], p.pos, 'foe', [p.known && p.pilot, Math.round(R) + ' m', how].filter(Boolean).join(', '), true) : 0;
    else if (R < 1600) mark(marks[i++], p.pos, 'foe dim', p.known ? p.pilot : '', false);
  }
  for (const p of run.b.planes)
    if (p.side === me.side && p !== me && !p.out && i < 16) {
      const R = dist(p.pos, me.pos);
      if (p === run.friend) mark(marks[i++], p.pos, 'pal', p.pilot + (R > 900 ? `, ${(R / 1000).toFixed(1)} km` : ''), true);
      else if (R < 900) mark(marks[i++], p.pos, 'pal', p.pilot || '', false);
    }
  room.draw(run.lesson ? run : null);
  arcade.draw(run);
  for (const q of (!second.down && run.marks) || []) if (i < marks.length - 1) mark(marks[i++], q.pos, 'aim', q.text, false);
  const lead = run.lesson || second.down ? null : ring(me, foe);
  if (lead) mark(marks[i++], lead.pos, `lead${duel.flash && duel.hit === foe ? ' struck' : ''}`, '', false);
  if (duel.flash && duel.hit && !duel.hit.crashed && i < marks.length) mark(marks[i++], duel.hit.pos, 'struck', '', false);
  const T = run.target;
  if (T && run.order && !run.close && !(foe && T === foe.pos))
    mark(marks[i++], T, 'goal', (Math.hypot(T[0] - me.pos[0], T[1] - me.pos[1]) / 1000).toFixed(1) + ' km', true);
  for (; i < marks.length; i++) marks[i].hidden = true;
  if (signals?.leading) {
    const rows = signals.roll(),
      box = $('flight');
    while (box.children.length < rows.length) {
      const d = document.createElement('div');
      d.append(document.createElement('b'), document.createElement('span'));
      box.append(d);
    }
    [...box.children].forEach((d, k) => {
      const q = rows[k];
      d.hidden = !q;
      if (q) {
        set(d.firstChild, q.name);
        set(d.lastChild, q.state);
        d.classList.toggle('gone', q.gone);
      }
    });
  }
  const enough = run.loose ? end.why(run) : '',
    press = touch ? 'Tap here' : 'Press Enter';
  $('order').hidden = !run.order && !enough;
  if (enough) set($('order'), `${enough}. ${press} to go home`);
  else if (run.order)
    set($('order'), run.clear ? `Nobody is near. ${press} to be home at once, or fly ${me.side === 'A' ? 'west' : 'east'}` : run.order);
  $('order').classList.toggle('press', !!(run.clear || enough));
  const once = (k, c, t, s) => {
    if ((run.lesson && /spin|stall|jam|creak/.test(k)) || (run.shared && me !== run.me)) return;
    if (c && !seen[k]) {
      seen[k] = 1;
      say(t, s);
    }
  };
  if (mode === 'free' && me.rolling && !me.flown)
    once('pull', me.speed > 24, touch ? 'Now pull back gently' : 'Now hold the down arrow, gently', 3);
  if (mode === 'free' && !me.rolling && run.home) {
    const d = Math.hypot(me.pos[0] - run.home[0], me.pos[1] - run.home[1]),
      h = me.alt - ground(me.pos[0], me.pos[1]);
    if (h > 250 || d > 3500) seen.land = 0;
    once('land', seen.land === 0 && d < 1600 && h < 160, 'To land: throttle back, about 110 km/h, and level off just above the grass', 6);
  }
  once(
    'lead',
    signals?.leading && !signals.used && run.b.t > 6.5 && !touch,
    'They follow you. U attack at will, I attack him, O cover me, K close up, L go home.',
    6,
  );
  once('jam', me.jam, touch ? 'Gun jam. Tap Clear.' : 'Gun jam. Press J to clear it.', 4);
  if (!me.jam) seen.jam = 0;
  once('drum', me.reload || me.top?.reload, me.top ? 'Changing the Lewis drum' : 'Changing the drum. Keep turning.', 3);
  if (!me.reload && !me.top?.reload) seen.drum = 0;
  once('low', lookout.warn && run.def?.job !== 'strafe', 'The ground! Wings level, and pull.', 2.5);
  once('saved', lookout.busy, 'The ground! She is pulling out. Watch your height.', 3);
  if (!lookout.warn && !lookout.busy && lookout.up > 180) seen.low = seen.saved = 0;
  once('creak', me.stress > 0.8 && brittle(me) && !me.broken, 'She is creaking. Ease off!', 2.5);
  if (me.stress < 0.5) seen.creak = 0;
  if (!me.rolling && !me.broken && !me.dead) {
    const left = touch ? 'left pedal' : 'left pedal (Q)',
      right = touch ? 'right pedal' : 'right pedal (E)',
      push = touch ? 'push forward' : 'push the nose down (up arrow)';
    once(
      'spin',
      me.spin,
      me.assist
        ? 'Spinning! Let go of the controls and she will come out.'
        : `Spinning ${me.spin > 0 ? 'right' : 'left'}! Hold ${me.spin > 0 ? left : right} and ${push}.`,
      4,
    );
    once('stall', !me.spin && me.gone > 0.6, 'Stalled. Ease the stick forward.', 2.5);
  }
  if (!me.spin && me.alpha < 0.2) {
    if (/^(Spinning|Stalled)/.test($('say').textContent)) sayT = 0;
    seen.spin = seen.stall = 0;
  }
  const fault = me.mending || (run.shared && me !== run.me) ? null : wrong(me);
  if (fault && (seen.fault !== fault.id || run.b.t - seen.told > 20)) {
    seen.fault = fault.id;
    seen.told = run.b.t;
    say(fault.ask.replace('Press J', touch ? 'Tap Clear' : opt.control === 'stick' ? 'Press the jam button' : 'Press J'), 4);
  }
  if (!fault && !me.mending) {
    seen.fault = '';
    once('fire', me.fire, 'You are on fire', 4);
    once('leak', me.hp.fuel < 0.7 && !me.fire, 'Petrol is pouring from the tank', 4);
    once('dry', me.dry, 'The tank is empty', 4);
  }
  once('rags', me.forgive && me.hp.spar < 0.35 && !me.broken, 'Your wings are in rags. She rolls slowly now: break off if you can.', 5);
  once(
    'snap',
    me.broken,
    me.forgive ? 'A wing is gone! Throttle back, keep her level and let her sink. You can still put her down.' : 'A wing is gone',
    7,
  );
  once('hit', me.hp.pilot < 1 && !me.dead, 'You are hit', 3);
  const home = me.side === 'A' ? 'west' : 'east';
  once(
    'eng',
    me.hp.engine < 0.3,
    me.forgive ? `The engine is badly hit, but she still flies. Home is ${home}.` : `Engine failing. Glide ${home} and land in a field.`,
    5,
  );
  const far = Math.max(Math.abs(me.pos[0]), Math.abs(me.pos[1]));
  // Roucourt lies close to the edge of the map: nobody is told to turn back over their own field
  const athome = run.home && Math.hypot(me.pos[0] - run.home[0], me.pos[1] - run.home[1]) < 4000;
  once('edge', !run.def?.sea && far > SIZE * (run.def?.run || athome ? 0.49 : 0.46), 'You are leaving the front. Turn back.', 4);
  if (far < SIZE * 0.42) seen.edge = 0;
}
const SAY = {
  Shared: () => run.opening,
  Fight: () => run.opening,
  Waves: () => run.opening,
  Burning: () => run.opening,
  Race: () => run.opening,
  Gunnery: () => run.opening,
  Quick: () => `Enemy ahead, slightly above. Hold ${touch ? 'Look' : 'T'} to keep your eyes on it.`,
  Famous: () =>
    ({
      hawker: 'He is right there. Keep your height.',
      voss: 'Two S.E.5as below you. More are coming.',
      last: 'The Camel ahead of you, low. Do not follow him too far.',
    })[run.id],
  Flown: () =>
    ({
      baron: 'Six of them, below you. Stay out of the way of the front guns.',
      black: 'Below you, over the ridge. Dive!',
      gothas: 'Below you, on their way home. Get in close.',
      guynemer: 'A two-seater, alone. Look behind you.',
      ball: 'Three Rolands ahead, above you. Get underneath.',
      bridges: 'They are coming from the west, below you. The bombers first.',
      voss17: 'Two S.E.5as below you. More are coming.',
      monitors: 'Your two spotters are just ahead. Stay above them.',
      babys: 'The Short is just ahead. Stay with her.',
      graham: touch ? 'Open the throttle, wings level.' : 'You are on the water. Hold R to open the throttle.',
      c27: 'There she is, ahead and below you. Come from the side.',
    })[run.id],
  Raid: () => (run.her ? 'Your gun points up over your head. Get under her.' : 'No lights but theirs. Watch the beams.'),
  Sortie: () =>
    run.story.sheds
      ? 'Straight ahead. Keep her level, and N lets a bomb go.'
      : {
          photo: 'Follow the marks. Y looks down through the camera, N takes the picture.',
          bomb: 'Y looks down through the sight, N lets a bomb go.',
          fight: 'Use your own gun. He covers the tail. M takes his place.',
        }[run.story.work],
  Free: () =>
    touch
      ? 'Throttle to full, keep straight, then pull back gently.'
      : 'Throttle to full (R, or 0). Keep her straight with left and right.',
};

// ---------- screens ----------
// Says which graphics card draws the picture. A browser with acceleration switched off uses the processor instead, and no machine is fast enough for that
let card = null; // asked once: the answer can take a quarter of a second
function drawnBy() {
  if (card) return card;
  const g = renderer.getContext(),
    i = g.getExtension('WEBGL_debug_renderer_info'),
    s = i ? String(g.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '';
  return (card = [s, /swiftshader|basic render|llvmpipe|software|warp/i.test(s)]);
}
function tellCard() {
  const [s, soft] = drawnBy(),
    name =
      s
        .match(/ANGLE \([^,]*, ([^,(]*)/)?.[1]
        .replace(/ Direct3D.*| OpenGL.*/, '')
        .trim() || s;
  $('slowcard').hidden = !soft;
  set($('card'), !s ? '' : soft ? 'Drawn by the processor, not a graphics card.' : `Drawn by ${name}.`);
}
// Menus by keyboard: up and down step through everything, left and right choose, Enter takes it, Escape goes back
// For half a second after a flight Space and Enter press nothing: the finger may still be on the trigger. Between menus they always work
let shownAt = -1e3;
new MutationObserver(l => l.some(m => m.oldValue === 'fly') && (shownAt = performance.now())).observe(document.body, {
  attributes: true,
  attributeFilter: ['data-mode'],
  attributeOldValue: true,
});
addEventListener('keydown', e => {
  const m = document.body.dataset.mode;
  if ((m === 'fly' && !paused) || m === 'film' || m === 'foot') return;
  const at = document.activeElement;
  if (at.matches('select') && /^Arrow/.test(e.code)) return;
  if (/Space|Enter/.test(e.code) && at.matches('button') && (e.repeat || performance.now() - shownAt < 500)) return e.preventDefault(); // still holding the trigger from the fight
  if (m === 'shop') {
    if (e.code === 'Escape') shopOver();
    return;
  }
  if (m === 'cinema') {
    if (/^(Escape|Space|Enter)$/.test(e.code)) {
      e.preventDefault();
      cinema.skip();
    }
    return;
  }
  if (e.code === 'Escape' && m === 'award') return leaveAward();
  if (e.code === 'Escape' && m === 'card') {
    document.querySelector('.card:not([hidden]) :is(.home, #oback)')?.click();
    return;
  }
  const down = e.code === 'ArrowDown',
    up = e.code === 'ArrowUp',
    side = (e.code === 'ArrowRight') - (e.code === 'ArrowLeft');
  if (!down && !up && !(side && at.matches('button'))) return;
  const box = m === 'menu' ? $('menu') : m === 'award' ? $('award') : document.querySelector('.card:not([hidden])');
  if (!box) return;
  e.preventDefault();
  const all = [...box.querySelectorAll('button,summary,a[href],input[type=text],input:checked')].filter(
      o => o.offsetParent || o.closest('label')?.offsetParent,
    ),
    i = all.indexOf(at),
    n = all[i < 0 ? 0 : clamp(i + (down || side > 0 ? 1 : -1), 0, all.length - 1)];
  n?.focus({ preventScroll: true });
  (n?.closest('label') || n)?.scrollIntoView({ block: 'nearest' });
});
const el = (t, x, c) => {
    const e = document.createElement(t);
    if (x != null) e.textContent = x;
    if (c) e.className = c;
    return e;
  },
  pairs = (box, rows) => box.replaceChildren(...rows.flatMap(([a, b]) => [el('dt', a), el('dd', b)])),
  show = id => {
    curtain();
    for (const c of document.querySelectorAll('.card')) c.hidden = c.id !== id;
    document.body.dataset.mode = 'card';
    if (sound.ctx) sound.tick(me, true);
  };
function drawMenu() {
  const C = camp(),
    M = C.missions,
    on = war && war.day < M.length;
  set($('camp'), on ? `Continue: ${M[war.day].date}` : war ? 'See how it ended' : C.join);
  $('newc').hidden = !war;
  $('mark').hidden = C.side !== 'C';
  $('startas').hidden = !!war;
  $('startat').hidden = !!war || !!C.endless;
  $('who').value = war ? (named(war) ? war.name : '') : draft;
  $('who').placeholder = 'No name yet';
  set($('wholabel'), `Your pilot's name with ${C.name}`);
  set(
    $('campsay'),
    on
      ? `${named(war) ? war.name + ', ' : ''}${title(war, C)}. ${war.victories} confirmed. ${C.endless ? `Flight ${war.day + 1}` : `Mission ${war.day + 1} of ${M.length}`}. ${office.ahead()}`
      : C.about,
  );
  const q = struck();
  $('strikebox').hidden = !q;
  if (q) set($('strikesay'), lastly(q, M[q.war.day]?.date || 'the last one'));
  calm($('strikelast'));
  office.stop();
  office.drawStart();
  pages?.words();
  set(
    $('say-paint'),
    `${document.querySelector('#mine input:checked')?.nextElementSibling.textContent || ''}, ${locker.livery(opt.mine) ? 'your colours' : 'as issued'}`,
  );
}
const TAG = {
  documented: 'Documented: this happened',
  reconstructed: 'Reconstructed: real people and losses, our flying',
  generated: 'Generated: typical of the month, not a recorded flight',
  made: 'Made up: an ordinary day invented by the game. It counts for your rank and medals',
};
const wanted = def =>
  def.prey
    ? def.prey[0].toUpperCase() + def.prey.slice(1)
    : {
        look: 'Village',
        balloon: 'Balloon',
        escort: def.wardName || camp().wards,
        intercept: 'Two-seaters',
        patrol: 'Patrol',
        strafe: 'Target',
      }[def.job];
const map = def => {
  const paint = () => drawMap($('map'), def, camp().side, wanted(def));
  paint();
  if (document.fonts?.status !== 'loaded')
    document.fonts?.ready.then(() => {
      if (!$('brief').hidden) paint();
    });
};
const office = career({
  $,
  el,
  show,
  camp,
  war: () => war,
  save,
  fly: p => takeOff(p),
  debrief: r => debrief(r),
  brief: () => brief(),
  ease: () => ease(opt),
  name: t => (TYPES[t] || TYPES.albatros).name,
});
// A picture of one man's machine for the squadron book: the same model as in the air, in a light of its own
const portraits = {};
let studio = null,
  drawing = Promise.resolve();
function portrait(k) {
  const type = k.type || camp().parts[0].enemy[0],
    livery = k.livery || (k.scheme ? locker.name(k.scheme) : ''),
    W = 560,
    H = 300,
    key = type + livery;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  // the page comes first. The machines are drawn after it, one at a time, when the card has their programs
  drawing = drawing
    .then(() => new Promise(r => setTimeout(r)))
    .then(async () => c.getContext('2d').drawImage(await (portraits[key] ||= paint()), 0, 0))
    .catch(e => console.warn('No picture:', e.message));
  return c;
  async function paint() {
    const root = proto(type, livery).clone(true),
      box = new THREE.Box3(),
      at = new THREE.Vector3(),
      size = new THREE.Vector3();
    if (!studio) {
      studio = new THREE.Scene();
      studio.add(new THREE.HemisphereLight(0xe8eef2, 0x8a7d62, 1.5));
      const key = new THREE.DirectionalLight(0xfff0d8, 3.2);
      key.position.set(-6, 9, -5);
      studio.add(key);
    }
    studio.add(root);
    box.setFromObject(root);
    box.getCenter(at);
    box.getSize(size);
    const eye = new THREE.PerspectiveCamera(11.5, W / H, 0.5, 100),
      out = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.FloatType }),
      was = renderer.getRenderTarget(),
      clear = renderer.getClearColor(new THREE.Color()),
      alpha = renderer.getClearAlpha(),
      px = new Float32Array(W * H * 4),
      sheet = document.createElement('canvas');
    eye.position.set(at.x - 17, at.y + 4.5, at.z - 13);
    eye.lookAt(at.x, at.y, at.z);
    // as large as the frame allows, whatever its size
    eye.updateMatrixWorld();
    const edge = [0, 1, 2, 3, 4, 5, 6, 7].map(i =>
      new THREE.Vector3(i & 1 ? box.min.x : box.max.x, i & 2 ? box.min.y : box.max.y, i & 4 ? box.min.z : box.max.z).project(eye),
    );
    eye.zoom = 1.3 / Math.max(...edge.flatMap(v => [Math.abs(v.x), Math.abs(v.y)]));
    eye.updateProjectionMatrix();
    renderer.setRenderTarget(out);
    const ready = sky.build(studio, eye);
    renderer.setRenderTarget(was);
    await ready;
    renderer.setRenderTarget(out);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(studio, eye);
    renderer.readRenderTargetPixels(out, 0, 0, W, H, px);
    renderer.setRenderTarget(was);
    renderer.setClearColor(clear, alpha);
    studio.remove(root);
    out.dispose();
    sheet.width = W;
    sheet.height = H;
    const g = sheet.getContext('2d'),
      im = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = ((H - 1 - y) * W + x) * 4,
          o = (y * W + x) * 4,
          a = clamp(px[i + 3]);
        for (let j = 0; j < 3; j++) im.data[o + j] = 255 * clamp(Math.max(0, px[i + j] / (a || 1))) ** (1 / 2.2);
        im.data[o + 3] = 255 * a;
      }
    g.putImageData(im, 0, 0);
    return sheet;
  }
}
const book = squadronBook({
  $,
  el,
  show,
  camp,
  war: () => war,
  back: () => (foot ? footBack() : brief()),
  portrait: k => {
    try {
      return portrait(k);
    } catch (e) {
      console.warn('No picture:', e.message);
      return null;
    }
  },
});
$('tobook').onclick = () => book.open();
// ---------- the logbook and its photographs (logbook.js, darkroom.js, album.js) ----------
const log = logbook({
  $,
  el,
  show,
  camp,
  war: () => war,
  name: t => (TYPES[t] || { name: t }).name,
  back: () => menu(),
  waiting: () => dark.waiting,
});
$('logbook').onclick = () => {
  log.open();
  music.card('brief', camp().id);
};
$('klog').onclick = () => log.open(null, () => (foot ? footBack() : book.open()));
// In the air a photograph is only a note: when, and where the camera was, measured from your own aircraft
let shots = [],
  exposing = false,
  developing = null;
const noteQ = new THREE.Quaternion();
function expose() {
  if (mode === 'menu' || run.lesson || !tape || exposing) return;
  if (mode !== 'film' && (tape.full || shots.length >= PLATES)) return say('No plates left for this flight', 2);
  exposing = true;
  sound.play('cock', 0.35, { rate: 1.9 });
  const s = $('shot');
  s.classList.remove('on');
  requestAnimationFrame(() => s.classList.add('on'));
}
// Called once in each picture, after the camera has been placed
function noted() {
  exposing = false;
  const g = me.look3d.group;
  noteQ.copy(g.quaternion).invert();
  shots.push({
    kind: 'mine',
    t: Math.max(0, tape.now - lag),
    who: tape.planes.indexOf(me),
    view: seated() ? 0 : 1,
    fov: cam.fov,
    at: cam.position.clone().sub(g.position).applyQuaternion(noteQ),
    q: noteQ.clone().multiply(cam.quaternion),
  });
  say(`Photograph ${shots.length} of ${PLATES}, for the logbook`, 1.6);
}
// From a film the picture is there already, and nobody is flying
function printed() {
  exposing = false;
  const flight = back === 'debrief' ? war?.logbook?.at(-1)?.id || '' : '',
    t = run.b.t,
    words = caption({ kind: 'mine', t, view: 1 }, tape);
  snap(renderer.domElement, null, (...at) => sky.take(...at))
    .then(p => album.put({ ...p, book: flight ? camp().id : '', flight, t, words, own: true, kind: 'mine' }))
    .then(p => {
      say('In the logbook', 1.6);
      if (flight) log.strip($('dpics'), p, () => log.open(flight, toReport));
    })
    .catch(e => console.warn('No photograph:', e));
}
const toReport = () => {
  show('debrief');
  $('next').focus({ preventScroll: true });
};
// flight: the entry in the logbook, or '' for a flight outside a campaign: then only the pictures you took yourself are kept
function keepShots(flight, claims) {
  const l = [...(flight && !still.poor ? moments(tape) : []), ...shots].sort((a, b) => a.t - b.t);
  shots = [];
  dark.add(tape, l, { flight, book: flight ? camp().id : '', claims });
}
const dark = new Darkroom({
  alive: film => behind === 1 || (document.body.dataset.mode === 'card' && !behind && mode !== 'award' && (!film || developing === film)),
  // the ground under the moment, in pieces
  async lay(from, shot, film) {
    const f = from.frames[Math.min(from.frames.length - 1, Math.round(shot.t * 30))],
      j = from.planes.indexOf(from.me) * 27;
    await unhurried(land.laying(f.d[j], f.d[j + 1]), 8);
    return dark.g.alive(film);
  },
  begin(from) {
    const film = new Replay(from),
      kept = [view, seatView, air.rough];
    developing = film;
    film.playing = false;
    film.kept = kept;
    const wind = [...air.wind];
    film.wind = [...from.wind];
    start('film', () => film);
    air.wind = wind;
    for (const id of ['order', 'flight']) $(id).hidden = true;
    return film;
  },
  *back(film, t) {
    still1(film, () => wind(t));
    const work = wounds.rebuilding(film, a => place(a, 0, false), film.wind);
    try {
      while (!still1(film, () => work.next().done)) yield;
    } finally {
      work.return();
    }
    still1(film, rewound);
  },
  run: (film, dt) =>
    still1(film, () => {
      tick(dt);
      for (const a of run.b.planes) place(a, dt, false);
      effects(dt);
    }),
  aim(film, shot) {
    const me3 = film.who(shot.who) || film.me;
    me = shot.kind === 'mine' ? me3 : film.me;
    view = shot.view === 0 ? 0 : 1;
    if (view === 0) seat(me);
    for (const p of film.b.planes) place(p, 0.001, p === me && view === 0);
    second.hide(second.manned && view === 0);
    if (shot.kind === 'mine') {
      const g = me.look3d.group;
      cam.position.copy(shot.at).applyQuaternion(g.quaternion).add(g.position);
      cam.quaternion.copy(g.quaternion).multiply(shot.q);
      cam.fov = shot.fov;
    } else {
      const own = film.me.look3d.group.position,
        a = P3(me3.pos),
        near = shot.kind === 'near' || shot.kind === 'fall',
        c = standing(shot.kind, {
          a,
          b: near && me3 !== film.me ? own : null,
          others: (shot.mates || []).map(j => P3(film.who(j).pos)),
          sun: sunDir,
          psi: me3.psi || 0,
          wind: P3([...film.wind, 0]),
        });
      c.from.y = Math.max(c.from.y, ground(-c.from.z, c.from.x) + (shot.kind === 'wreck' ? 4 : 1.7));
      cam.position.copy(c.from);
      cam.up.set(0, 1, 0);
      cam.lookAt(c.to);
      cam.fov = c.fov;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  },
  async ground() {
    const at = [-cam.position.z, cam.position.x, cam.position.y];
    await stream.settle(...at, 4000);
    for (let i = 0; i < 300 && !land.refit(stream.stats.made, 7); i++) await breath();
    for (let i = 0; i < 40 && !land.near(at[0], at[1], stream.stats.made, at[2] - ground(at[0], at[1]), 1.5); i++) await breath(); // the plants by the roadside
    await sky.warmLater(); // no program is built while the page is being read
    await sky.pictures(() => !dark.g.alive()); // and no paint is sent to the graphics card all at once
    await sky.sips(() => !dark.g.alive()); // nor any shapes
  },
  dry: () => sky.done(),
  take: (...at) => sky.take(...at),
  draw(first) {
    const w = renderer.domElement;
    if (view === 1 && me === run.me && cam.position.distanceTo(me.look3d.group.position) < 4) me.look3d.group.visible = false;
    const at = P3(me.pos);
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(sunDir, 60);
    wet.step(first ? 1 / 60 : 0, cam, run.wind, w.height, view === 0, me.speed, null, run.b.t);
    sky.drift.set(-6 * run.b.t, 0);
    if (first) sky.fresh = 1;
    sky.render();
    return w;
  },
  end(film) {
    if (developing !== film) return;
    developing = null;
    [view, seatView, air.rough] = film.kept;
  },
  async done(job, shot, picture) {
    const words = caption(shot, job.tape, t => TYPES[t].name, job.claims),
      p = await album.put({ ...picture, book: job.book, flight: job.flight, t: shot.t, words, own: shot.kind === 'mine', kind: shot.kind });
    if (job.flight && job.flight === war?.logbook?.at(-1)?.id) log.strip($('dpics'), p, () => log.open(job.flight, toReport));
    log.came();
  },
});
// The film's own wind and silence, for as long as f runs: a second flight may be under way in the background (office.js)
const still1 = (film, f) => {
  const wind = air.wind;
  air.wind = film.wind;
  mute = true;
  try {
    return f();
  } finally {
    mute = false;
    film.wind = air.wind;
    air.wind = wind;
  }
};
setInterval(() => dark.waiting && !dark.busy && window.atl && dark.g.alive() && !behind && dark.work(), 400);
const warmap = warPage({ $, el, show, pairs, camp, war: () => war, save, brief: () => brief() });
$('towar').onclick = () => warmap.open();
// ---------- your pilot's name ----------
// Asked when a campaign begins, when another pilot takes over, and once in a career that never had a name. draft: typed on the menu before the campaign began
let draft = '';
function enlist() {
  const C = camp(),
    heir = !!war?.heir,
    d = C.missions[Math.min(war?.day || 0, C.missions.length - 1)],
    box = $('enname');
  const now = () => (war && !heir ? war : { ...office.newcomer(), ...(heir ? { rank: 0, grade: 0 } : {}) });
  set($('enwhen'), `${C.name}. ${d.date}`);
  set($('enhead'), heir ? 'Another pilot takes over' : 'Who are you?');
  set(
    $('ensay'),
    heir
      ? `${named(war) ? surname(war.name) : 'The last one'} is not coming back. Somebody new has the bed, and the war goes on from here.`
      : war
        ? 'Your career has no name on it yet. Nothing else about it changes.'
        : 'This is the name they will use for you, from the first order to the last page.',
  );
  box.value = heir ? '' : opt.who || '';
  const words = () => {
    const n = clean(box.value),
      same = twin(n, C);
    set(
      $('enas'),
      n
        ? `${full({ ...now(), name: n }, C)}.${same ? ` There is a real ${same} in this campaign too, and he flies as himself.` : ''}`
        : 'Leave it empty and they call you by your rank.',
    );
    set($('enlistgo'), n ? 'Report for duty' : 'Go without a name');
  };
  box.oninput = words;
  words();
  show('enlist');
  music.card('brief', C.id);
  box.focus({ preventScroll: true });
  box.select();
}
$('enform').onsubmit = e => {
  e.preventDefault();
  if ($('enlist').hidden) return;
  const n = clean($('enname').value),
    first = !war;
  if (first) war = office.begin(n || NOBODY);
  rename(war, n);
  if (n) {
    opt.who = n;
    store.set(opt);
  }
  draft = '';
  save();
  brief(first);
};
$('who').addEventListener('change', () => {
  const n = clean($('who').value);
  if (war) {
    if (!war.heir) rename(war, n);
    save();
  } else draft = n;
  if (n) {
    opt.who = n;
    store.set(opt);
  }
  drawMenu();
});
// The line is not where it was when the page was loaded: load the page again with the line of this day, and come back to these orders
function moved(d) {
  // a patrol between two missions is flown where the next of them is
  const to = frontFor(camp(), camp().missions[war.day] || d);
  if (to === FRONT) return false;
  save();
  curtain(
    `${to.startsWith('somme') ? 'The Somme' : to.startsWith('verdun') ? 'Verdun' : 'The front'}, ${d.date.replace(/^(Before|After) /, '')}`,
  );
  travel(to, 'camp');
  return true;
}
function brief(started = false) {
  const films = !told && filming(),
    first = !war || started === true;
  if (!war && draft) {
    war = rename(office.begin(draft), draft);
    draft = '';
    save();
  }
  if (ask(war) && (!war || war.day < camp().missions.length)) return enlist();
  if (films && sceneDue(first)) return;
  if (war.day >= camp().missions.length && !war.sortie) return ending();
  if (war.day < camp().missions.length && office.chapter(brief)) {
    music.card('brief', camp().id);
    return;
  }
  if (moved(flight(camp(), war))) return;
  if (warmap.due()) {
    warmap.open();
    music.card('brief', camp().id);
    return;
  }
  office.choose(brief);
  $('towar').hidden = !camp().endless;
  const d = flight(camp(), war),
    boss = war.rank >= 2 && !d.duel,
    gone = d.flight.filter(m => war.lost[m]),
    men = d.flight.filter(m => !war.lost[m]),
    lead = boss ? 'You' : men.includes(d.lead) ? d.lead : men[0];
  set($('bdate'), `${d.date}. ${d.where[0].toUpperCase() + d.where.slice(1)}`);
  set($('btitle'), d.title);
  set($('btext'), d.brief);
  set($('btag'), d.stake || TAG[d.tag] + (d.moved ? '. ' + d.moved + ' We fly it here.' : ''));
  set($('fly'), boss ? (office.table.may(d) ? 'Plan the flight' : 'Give your orders') : 'Take off');
  set($('blevel'), `Difficulty: ${levelOf(opt) ? levelName(opt) : 'your own'}`);
  $('bunit').replaceChildren(
    el('b', camp().name),
    el(
      'span',
      d.planned
        ? 'Your own plan'
        : camp().endless
          ? `Flight ${war.day + 1}`
          : d.made
            ? `Patrol ${(war.sorties || 0) + 1}`
            : `Mission ${war.day + 1} of ${camp().missions.length}`,
    ),
  );
  show('brief');
  map(d);
  const seen = !choices(camp(), war).some(b => b.duel) && about(war, camp()),
    sheet = $('bmen').parentNode;
  const rows = [
    ['Leading', !lead || lead === 'You' ? listed(war, true) : lead],
    [
      'With',
      boss
        ? 'Whoever you choose'
        : [...men.filter(m => m !== lead), ...(lead === 'You' || !lead ? [] : [listed(war)])].join(', ') || 'Nobody. You are alone.',
    ],
    ...(gone.length && !boss ? [['Already lost', gone.join(', ')]] : []),
  ];
  pairs($('bmen'), seen ? [...rows, ['Seen about', seen]] : rows);
  if (seen && sheet.scrollHeight > sheet.clientHeight + 2) pairs($('bmen'), rows); // a small screen: the book has it
  music.card('brief', camp().id);
  $('fly').focus();
  // while you read, the ground of this flight is laid out
  setTimeout(() => {
    if ($('brief').hidden || behind || still.poor) return;
    if (dark.busy) return void dark.work().then(() => setTimeout(() => $('brief').hidden || behind || ground0(), 50));
    ground0();
  }, 120);
  const ground0 = () => {
    const wind = air.wind,
      at = heart(new Mission(d, Math.random, war.lost, false, 1, camp()));
    air.wind = wind;
    // in pieces, so that a button pressed meanwhile answers at once; then the medal that may wait at the end of it
    unhurried(land.laying(...at), 12).then(() => setTimeout(early, 400));
  };
}
const leave = () =>
  office.table.may(flight(camp(), war)) ? office.table.open() : war.rank >= 2 && !war.sortie?.duel ? office.office() : takeOff(null);
$('fly').onclick = () => {
  walking = false;
  leave();
};
// The same, but on your own two feet first. A leader gives his orders before he walks out
$('walk').onclick = () => {
  walking = true;
  leave();
};
const myPaint = C => (C.side === 'C' ? (C.paint || 'me_') + opt.mark : C.mark || '');
const takeOff = plan => {
  office.stop();
  if (walking) {
    walking = false;
    return walkOut({ campaign: true, plan });
  }
  const d = dressed(camp(), war, flight(camp(), war), s => locker.name(s));
  if (d.foeScheme) d.foeLivery = locker.name(d.foeScheme);
  if (d.duel) office.plan = plan = null; // nobody comes with you
  prepare(
    d.date && !d.made ? `${d.title}, ${d.date}` : d.title,
    () => {
      start('mission', () => new Mission(d, Math.random, war.lost, war.rank >= 2, ease(opt), camp(), myPaint(camp()), plan));
      say(
        d.duel
          ? `${d.title}. You are alone, and so is he.`
          : `${d.title}. Follow ${run.lead && run.lead !== me ? run.lead.pilot : 'the marker'}.`,
        6,
      );
    },
    () => heart(new Mission(d, Math.random, war.lost, false, 1, camp())),
  );
};
// down in the sea: the report waits until the water has closed over her
const sinking = () =>
  mode !== 'menu' && mode !== 'film' && me.crashed && !(me.landed && me.t.floats) && drowned(me.pos[0], me.pos[1]) && (me.soak || 0) < 7;
function finish() {
  if (run.lesson) {
    music.card('end', '', run.result.passed);
    return room.report(run);
  }
  if (mode === 'mission') return debrief(run.done);
  if (run.shared) {
    me = run.me;
    friend.over(run);
  }
  set($('again'), run.shared ? friend.next : 'Fly again');
  keepShots('', []);
  const tale = run.story,
    told = run.result;
  $('endfact').hidden = !tale;
  $('endsrc').hidden = !tale;
  const won = me && !me.crashed,
    n = run.b.planes.filter(p => p.side !== me.side && p.creditTo === me).length;
  set(
    $('endt'),
    mode === 'free'
      ? 'Back to earth'
      : won
        ? 'The sky is yours'
        : me.battered
          ? 'Shot down, but alive'
          : me.landed
            ? 'Down in one piece'
            : 'Struck off strength',
  );
  set($('endc'), won ? 'Every one of them is down.' : me.cause + '.');
  if (tale) {
    set($('endt'), told.head);
    set($('endc'), told.text || me.cause + '.');
    set($('endfact'), tale.fact);
    $('endsrc').textContent = tale.src[0];
    $('endsrc').href = tale.src[1];
  }
  const glass = second.mosaic();
  $('endplates').replaceChildren(...(glass ? [glass] : []));
  const built = run.report?.();
  $('change').hidden = (!run.plan && !built?.label) || (run.shared && !run.hosting);
  set($('change'), built?.label || 'Change the fight');
  if (built?.head) {
    set($('endt'), built.head);
    set($('endc'), built.text);
  }
  if (me.man) {
    set(
      $('endt'),
      {
        landed: 'Down by parachute',
        wounded: 'Down by parachute, and hurt',
        prisoner: 'Down by parachute, and caught',
        killed: 'Killed in action',
      }[me.man.fate],
    );
    set($('endc'), me.man.cause + '.');
  }
  pairs($('endr'), [
    ...(run.rows || []),
    ...(run.arcade && run.arcade !== 'waves' ? [] : [[me.crew ? 'Shot down by the two of you' : 'Shot down by you', String(n)]]),
    ...(built?.rows || []),
    ...(run.arcade && run.arcade !== 'waves' ? [] : [['Time', clock(run.b.t)]]),
    ...(run.arcade === 'race' ? [] : [['Hits', String(me.hitsMade)]]),
    ['Hardest pull', best.g.toFixed(1) + ' g'],
    ['Top speed', Math.round(best.v) + ' km/h'],
  ]);
  if (run.arcade) arcade.finish(run);
  show('end');
  music.card('end', '', won || mode === 'free' || me.landed || !!me.man?.alive);
  $('again').focus({ preventScroll: true });
}
const clock = t => `${Math.floor(Math.round(t) / 60)} min ${Math.round(t) % 60} s`;
// Taking the last flight off your file, on the page after it and later under Your pilot. The first press only asks
const struck = () => without(SLOT[camp().id], war, read('atl_before', null)),
  calm = b => {
    delete b.dataset.sure;
    set(b, 'Take it off my file');
  };
for (const id of ['strike', 'strikelast'])
  $(id).onclick = () => {
    const b = $(id),
      q = struck();
    if (!q) return;
    if (!b.dataset.sure) {
      b.dataset.sure = 1;
      return set(b, q.won ? `Sure? ${q.won} confirmed goes too` : 'Sure? Take it off');
    }
    office.stop();
    war = q.war;
    save();
    calm(b);
    if (id === 'strike') menu();
    else drawMenu();
  };
function debrief(r) {
  // Unless you asked for one life only, nobody is killed or locked up for good: you lose the day, not the career
  const down = r.fate === 'killed' || r.fate === 'prisoner',
    kept = JSON.stringify(war);
  if (down && opt.life !== 'one' && !r.absent) r = { ...r, taken: r.fate === 'prisoner', fate: 'wounded' };
  r.sortie = war.sortie || null;
  $('refly').hidden = r.absent || opt.life === 'one' || (r.ok && !down);
  $('refly').onclick = () => {
    office.stop();
    war = JSON.parse(kept);
    save();
    brief();
  };
  Object.assign(press, {
    who: named(war) ? full(war, camp()) : '',
    total: war.victories + (r.absent ? 0 : r.claims.filter(c => c.ok).length),
    made: !!r.sortie,
    on: !r.sortie && !!edition(camp().missions, war.day, camp().paper || camp().side),
    day: war.day,
    result: r,
    shot: null,
  });
  if (press.on && !r.absent)
    try {
      press.shot = photograph(r.claims);
    } catch (e) {
      console.warn('No photograph:', e.message);
    }
  const d = flight(camp(), war),
    was = office.mark(),
    career0 = { past: war.past.length, flights: war.flights },
    news = settle(war, r, camp()),
    wards = d.wardName || camp().wards;
  const told = office.after(r, was);
  const dead = news[0] === 'another';
  // the logbook: written now, the photographs follow while the report is read
  const entry = enter(war, camp(), d, r, career0, news, r.absent || !tape ? {} : { top: highest(tape), type: tape.me.type });
  if (entry && !r.absent) keepShots(entry.id, r.claims);
  $('dpics').replaceChildren();
  save();
  write('atl_before', remember(SLOT[camp().id], kept, war, r));
  calm($('strike'));
  set(
    $('dt'),
    {
      home: r.ok ? 'Home, job done' : 'Home, job not done',
      landed: 'Down on our side',
      prisoner: 'Prisoner of war',
      killed: 'Killed in action',
      wounded: r.taken ? 'Shot down, and caught for a while' : 'Shot down, but alive',
    }[r.fate],
  );
  if (r.jumped && r.fate === 'landed') set($('dt'), 'Down by parachute');
  if (r.absent) set($('dt'), r.ok ? 'They are back, job done' : 'They are back, job not done');
  set(
    $('dc'),
    r.fate === 'home'
      ? r.wards
        ? /^The /.test(wards)
          ? `${wards} ${r.wards[0] ? 'got' : 'did not get'} back.`
          : `${r.wards[0]} of ${r.wards[1]} ${r.wards[1] === 1 ? wards.replace(/s$/, '') : wards} got back.`
        : ''
      : r.cause + '.',
  );
  $('dc').hidden = !$('dc').textContent;
  const c = r.claims.map(q => `${q.who ? q.who + "'s " : ''}${q.what}: ${q.ok ? 'confirmed' : 'not confirmed, no witness'}`);
  pairs($('dr'), [
    [r.absent ? `${r.leader}'s claims` : 'Your claims', c.join('. ') || 'None'],
    ['Lost from your flight', r.lost.join(', ') || 'Nobody'],
    ['Rounds and hits', `${r.fired} fired, ${r.hits} hit`],
    ['Time over the lines', clock(r.time)],
  ]);
  $('dn').replaceChildren(
    ...(dead
      ? [
          el(
            'li',
            was.rank >= 3
              ? 'Somebody else is given the squadron, and another pilot takes your place in the morning.'
              : 'Another pilot takes your place in the morning.',
          ),
        ]
      : news.map(n => el('li', n))),
    ...told.slice(0, 3).map(n => el('li', n[0].toUpperCase() + n.slice(1))),
  );
  if (!dead) $('dn').append(office.ladder(el('li', null, 'climb'), war.grade > was.grade ? war.grade : null));
  $('dn').hidden = !$('dn').children.length;
  $('dheld').replaceChildren(...(r.held || []).map(t => el('li', t)));
  $('dheld').hidden = $('dheldh').hidden = !r.held?.length;
  set($('dfact'), d.fact);
  $('dsrc').replaceChildren(
    ...[...d.src.map(k => camp().sources[k]), ...(d.links || [])].map(k => {
      const a = el('a', k[0]);
      a.href = k[1];
      a.target = '_blank';
      a.rel = 'noopener';
      return a;
    }),
  );
  $('rewatch').hidden = !tape || r.absent;
  const line = el('li');
  office.second(t => {
    line.textContent = t;
    line.hidden = !t;
    if (t) {
      $('dn').append(line);
      $('dn').hidden = false;
    }
  });
  set(
    $('next'),
    press.on
      ? 'Read the paper'
      : war.day >= camp().missions.length
        ? 'The end'
        : press.made
          ? 'Go on'
          : 'Next: ' + camp().missions[war.day].date,
  );
  const then = () => {
    show('debrief');
    music.card('debrief', '', r.fate === 'home' || r.fate === 'landed');
    $('next').focus();
  };
  news.won?.length ? honour(news.won, then) : then();
}
// ---------- medals and promotions ----------
// list: what has been earned, shown one after the other; then: what to do after the last. trial: the same scenes from the menu, without earning them
let party = null,
  shown = null;
const rideNow = C => {
  const t = war?.rode || C.missions[clamp((war?.day || 1) - 1, 0, C.missions.length - 1)].ride;
  return t && TYPES[t] ? t : t ? 'albatros' : C.type;
};
function honour(list, then, { trial = false, i = 0 } = {}) {
  if (shown) shown.close();
  shown = null;
  const a = list[i];
  if (!a) {
    party = null;
    curtain();
    $('award').hidden = true;
    return then();
  }
  const C = camp(),
    theirs = C.side === 'C',
    field = theirs ? FIELDS[east()] : FIELDS.filescamp,
    at = [field[0] + 150, field[1] - 105],
    ids = C.medals.map(q => q.id),
    s = trial ? { medals: C.medals.slice(0, C.medals.indexOf(a) < 0 ? 0 : C.medals.indexOf(a)).map(m => m.name), rank: 0 } : war;
  // the rung of the ladder he stands on in this scene: a medal seen from the menu is worn by a flight leader
  const L = C.ladder,
    up = L.findIndex(q => q.id === a.id),
    on = up > 0 ? up : trial ? L.findIndex(q => q.level === 2) : grade(war, C);
  const before = trial
    ? C.medals.slice(0, Math.max(0, C.medals.indexOf(a))).map(m => m.id)
    : ids.filter(k => {
        const m = C.medals.find(q => q.id === k);
        return m && k !== a.id && s.medals.includes(m.name) && !list.slice(i).includes(m);
      });
  party = { list, then, trial, i };
  paused = false;
  mode = 'award';
  document.body.dataset.mode = 'award';
  for (const c of document.querySelectorAll('.card')) c.hidden = true;
  $('film').hidden = true;
  $('award').hidden = false;
  for (const k of ['atext', 'ashade']) $(k).classList.remove('on');
  $('afade').classList.add('on');
  if (!shown && i === 0) curtain(fieldName(theirs, C));
  if (sound.ctx) sound.tick(me, true);
  music.scene(null, false, 0.8);
  music.scene('honour');
  const day = C.missions[Math.max(0, (war?.day || 1) - 1)];
  set($('awhen'), `${fieldName(theirs, C)}${trial || press.made ? '' : ', evening of ' + day.date}`);
  set($('aname'), a.name);
  set(
    $('awhy'),
    trial
      ? `Given for ${a.goal}.`
      : `${named(war) ? full(war, C) + ', ' : ''}${war.victories} confirmed ${war.victories === 1 ? 'victory' : 'victories'}, ${war.flights} ${war.flights === 1 ? 'mission' : 'missions'}.`,
  );
  set($('aabout'), a.about);
  set(
    $('anext'),
    trial
      ? 'A look ahead: you have not been given this. ' +
          (/^(role|command|galon)/.test(a.id) ? 'The parade is staged.' : 'The parade is staged; the badge follows the real one.')
      : onward(s, a, C),
  );
  $('anext').hidden = !$('anext').textContent;
  $('aprev').hidden = !trial || i === 0;
  $('amenu').hidden = !trial;
  set($('ago'), trial ? (i < list.length - 1 ? 'Next' : 'Done') : 'Continue');
  // the ground is laid out while the files come and the faces are unpacked
  const men = muster(C, L[on]),
    off = () => !party || party.list !== list || party.i !== i;
  men.catch(() => {});
  new Promise(r => setTimeout(r, 60))
    .then(() => {
      if (off()) return;
      clear();
      // the finest ground, round the place where the men will stand: made by other cores, so it comes first
      stream.settle(at[0], at[1], ground(...at) + 2, 6000);
      fields.near(...at);
      fields.begin();
      return unhurried(land.laying(...at));
    })
    .then(() => men)
    .then(() => {
      if (off()) return;
      sky.steady = true;
      sky.weather({ hour: 'evening', cover: 0.34, haze: 1.5 });
      const S = new Ceremony(
        { scene, cam, sky, sun, sunDir, flash, ground, env: dress.light, park },
        {
          at,
          award: a,
          theirs,
          french: !!C.french,
          id: C.id,
          before,
          rung: L[on],
          mine: { type: rideNow(C), livery: locker.livery(rideNow(C)) || myPaint(C) },
          lead: C.coats ? '' : theirs ? 'baron' : C.livery?.Lufbery || C.livery?.Lenoir || '',
          coats: C.coats,
        },
      );
      S.settled = 0;
      S.step(0);
      // the coarse ground of the first moments lies up to 20 cm too high: the men would stand in it without feet
      const fine = stream.settle(-cam.position.z, cam.position.x, cam.position.y, 6000);
      return Promise.all([sky.warmLater(), fields.manned(...at).then(() => sky.warmLater()), fine]).then(() => {
        if (off() || shown) return S.close();
        shown = S;
        last = performance.now();
        $('ago').focus({ preventScroll: true });
      });
    })
    .catch(e => {
      curtain();
      console.error(e);
      if (party?.list === list && party.i === i) onAward();
    });
}
const onAward = () => {
  if (!party) return;
  if (shown && !shown.named && !party.trial) {
    shown.skipTo(shown.role ? 11 : 10.7);
    return;
  }
  honour(party.list, party.then, { trial: party.trial, i: party.i + 1 });
};
$('ago').onclick = onAward;
$('aprev').onclick = () => honour(party.list, party.then, { trial: true, i: party.i - 1 });
const leaveAward = () => {
  const t = party?.then;
  if (shown) shown.close();
  shown = party = null;
  curtain();
  $('award').hidden = true;
  t?.();
};
$('amenu').onclick = leaveAward;
$('honours').onpointerenter = $('honours').onfocus = early;
$('honours').onclick = () => {
  const C = camp();
  honour([...C.steps, ...C.medals], menu, { trial: true });
};
// ---------- the paint shop ----------
let shop = null,
  shopBack = null; // where the shop was entered from, if not from the menu
const shopOver = () => {
  const to = shopBack || menu;
  shopBack = null;
  leaveShop(to);
};
const leaveShop = then => {
  shop?.close();
  shop = null;
  sky.drift.set(0, 0);
  scrape();
  then();
};
function openShop(type = opt.mine) {
  shopBack = null;
  footLeave();
  const field = german(type) ? FIELDS[east()] : FIELDS.filescamp,
    at = [field[0] + 172, field[1] - 70];
  paused = false;
  mode = 'shop';
  for (const c of document.querySelectorAll('.card')) c.hidden = true;
  $('film').hidden = true;
  if (sound.ctx) sound.tick(me, true);
  clear();
  run = { b: new Battle(), me };
  land.focus(at[0], at[1]);
  sky.weather({ hour: 'morning', cover: 0.34, haze: 1.1 });
  // The sky over Filescamp, wherever the shop is, and it stands still: no cloud comes between the sun and the paint
  sky.drift.set(FIELDS.filescamp[1] - field[1], field[0] - FIELDS.filescamp[0]);
  document.body.dataset.mode = 'shop';
  const names = [...document.querySelectorAll('#mine input')].map(i => [i.value, i.nextElementSibling.textContent]);
  shop = new PaintShop(
    {
      cam,
      sun,
      sunDir,
      ground,
      view: $('view'),
      locker,
      names,
      spec: k => specs[k],
      /* turned so that the morning sun falls on the side you see first, with the sheds behind */ shape: (k, livery) => {
        const p = park(k, livery, at, 1.85);
        for (const o of p.look3d.crew || []) o.visible = false;
        return p;
      },
      away: p => {
        p.look3d.used = false;
        p.look3d.group.visible = false;
        scrape();
      },
      leave: () => shopOver(),
      fly: k => {
        opt.mine = k;
        store.set(opt);
        for (const i of document.querySelectorAll('#mine input')) i.checked = i.value === k;
        shopBack = null;
        leaveShop(() => go('free', () => new Free(opt.mine)));
      },
    },
    $('shop'),
    type,
  );
  shop.step(1);
  sky.warm();
  sky.fresh = 1;
  last = performance.now();
  $('shoptype').focus({ preventScroll: true });
}
function shopFrame(dt) {
  shop.step(dt);
  stream.update(-cam.position.z, cam.position.x, cam.position.y);
  land.refit(stream.stats.made, 4);
  fx.glow = 0;
  effects(dt);
  sky.render();
}
// ---------- on foot (onfoot.js) ----------
let foot = null,
  walking = false; // you asked to walk out before this flight
function footLeave() {
  if (!foot) return;
  foot.close_();
  foot = null;
  voice.hush();
  sky.close = false;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -11;
  sun.shadow.camera.right = sun.shadow.camera.top = 11;
  sun.shadow.camera.updateProjectionMatrix();
}
function footBack() {
  for (const c of document.querySelectorAll('.card')) c.hidden = true;
  document.body.dataset.mode = 'foot';
  foot.back();
  last = performance.now();
}
// Parked in front of the sheds, a short walk from the mess
class Parked extends Free {
  constructor(mine, side, def, livery) {
    super(mine);
    const a = this.me,
      west_ = side === 'C';
    this.home = west_ ? FIELDS[east()] : FIELDS.filescamp;
    this.way = west_ ? -Math.PI / 2 : Math.PI / 2;
    const at = [this.home[0] + 160, this.home[1] + (west_ ? -34 : -106)];
    a.pos = [...at, -ground(...at) - 2];
    a.q = euler(0, 0.2, this.way);
    a.attitude();
    this.def = def;
    if (livery) a.livery = livery;
  }
  // after: what follows once you are in and she runs
  step(dt) {
    super.step(dt);
    const b = this.me.boot;
    if (!this.after || !b?.lit || b.t < b.lit + 2.6) return;
    const then = this.after;
    this.after = null;
    then();
  }
}
// What the airfield is called, on whichever front you are; a campaign may have a name of its own for it
const fieldName = (theirs, C) =>
  FL
    ? FL.NAMES[theirs ? 'brayelle' : 'filescamp']
    : C?.field || (theirs ? (east() === 'roucourt' ? 'Roucourt' : 'La Brayelle') : 'Filescamp Farm');
// campaign: this walk ends in the campaign's next flight; plan: the orders given for it; from: 'mess' or 'plane'
function walkOut(o = {}) {
  const C = camp(),
    d = o.campaign ? dressed(C, war, flight(C, war), s => locker.name(s)) : null,
    type = d ? rideNow(C) : opt.mine,
    theirs = d ? C.side === 'C' : german(type),
    french = d ? !!C.french : false,
    name = fieldName(theirs, d && C);
  prepare(name, () => {
    const sort = d && { hour: d.hour, weather: d.weather, wind: d.wind };
    start('free', () => new Parked(type, theirs ? 'C' : 'A', sort || {}, d ? myPaint(C) : ''));
    voice.side(d ? C : null, theirs);
    stepOut({ ...o, d, C, theirs, french, name });
  });
}
function stepOut(o) {
  const { d, C, theirs, french, name } = o,
    field = fields.at(run.home),
    war_ = d && war,
    board_ = war_ ? roster(war_, C) : null,
    hour = run.b.weather.now.clock ?? 8;
  const names = board_
    ? [
        { name: listed(war_, true), kills: war_.victories, me: true },
        ...board_.here.map(m => ({ name: m.name, kills: m.kills })),
        ...board_.lost.map(m => ({ name: m.name, kills: m.kills, gone: true })),
      ]
    : [{ name: 'Nobody posted', kills: 0 }];
  const chart = document.createElement('canvas');
  chart.width = 1100;
  chart.height = 900;
  const def = d || C.missions[clamp(war?.day || 0, 0, C.missions.length - 1)];
  try {
    drawMap(chart, def, theirs ? 'C' : 'A', wanted(def));
  } catch (e) {
    console.warn('No map in the mess:', e.message);
  }
  const night = hour < 5.5 || hour > 20.5,
    now = run.b.weather.now,
    birds = !night && !now.rain && !now.snow && !now.lying && (!d || /March|April|May|June|July/.test(d.date)); // larks sing from the end of winter to July
  mode = 'foot';
  document.body.dataset.mode = 'foot';
  tape = null;
  sky.close = true;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -BOX;
  sun.shadow.camera.right = sun.shadow.camera.top = BOX;
  sun.shadow.camera.updateProjectionMatrix();
  $('flight').hidden = true;
  foot = new OnFoot(
    {
      scene,
      cam,
      sky,
      sun,
      sunDir,
      ground,
      fields,
      sound,
      music,
      voice,
      flash,
      env: dress.light,
      stage: $('view'),
      touch,
      most: still.poor || opt.detail === '4' ? 0 : touch ? 2 : opt.detail === '1' ? 3 : 5,
    },
    {
      field,
      me,
      name,
      theirs,
      french,
      coat: d ? COAT[C.id] : '',
      night,
      birds,
      from: o.from || 'mess',
      parked: Object.values(pool)
        .flat()
        .filter(m => m.used && m.parked)
        .map(m => ({ look3d: m })),
      room: {
        map: chart,
        men: names,
        name: d ? C.name : theirs || FL ? name : '60 Squadron',
        won: war_ ? war_.victories + (war_.unit || 0) : null,
        hour,
        night,
        col: theirs ? '#7d776a' : '#9a8d74',
      },
      tune: d ? C.id : 'home',
      facts: () => ({
        type: TYPES[me.type].name,
        spins: !!me.t.spins,
        theirs,
        french,
        call: war_ && addressed(war_, C),
        surname: war_ && named(war_) ? surname(war_.name) : '',
        wind: air.wind,
        hour,
        title: d?.title,
        flights: war_?.flights,
        victories: war_?.victories || 0,
        last: war_?.log.at(-1),
        lost: board_?.lost.length || 0,
        foe: war_ ? about(war_, C).split(' and ')[0] : '',
      }),
      read: { book: d && (() => book.open()), paper: d && edition(C.missions, war.day - 1, C.paper || C.side) && (() => footPaper(C)) },
      shop: () => {
        const was = { ...o };
        openShop(me.type);
        shopBack = () => walkOut({ campaign: was.campaign, plan: was.plan, from: 'plane' });
      },
      leaveWord: d ? 'Back to the orders' : 'Menu',
      leave: () => {
        footLeave();
        menu();
        if (d) brief();
      },
      aboard: () => climbedIn(o),
    },
  );
  const F = foot;
  F.ready = F.build().then(() => {
    if (foot !== F) return;
    footFrame(0);
  });
}
// The newspaper that lies on the table: the last one that has come
function footPaper(C) {
  press.day = war.day - 1;
  press.result = war.log.at(-1);
  news();
  if (!$('paper').hidden) set($('turn'), 'Put it down');
}
// In the seat: the men swing the propeller. For a campaign flight the page goes dark once she runs, and the flight begins where it always does
function climbedIn(o) {
  footLeave();
  mode = 'free';
  view = 0;
  headQ.identity();
  headQ.setFromEuler(new THREE.Euler(-0.045, 0, 0, 'YXZ'));
  document.body.dataset.mode = 'fly';
  me.boot = { t: 0 };
  me.throttle = 0;
  acc = 0;
  keysOn = o.campaign ? 0 : 14;
  last = performance.now();
  $('view').focus();
  if (o.campaign) {
    say('Contact!', 2);
    run.after = () => {
      held = true; // nobody pressed a key just now, but the dark page is wanted all the same
      takeOff(o.plan ?? null);
      held = null;
    };
  } else {
    again = () => walkOut(o);
    say(SAY.Free(), 6);
  }
}
// Still in the dark: everything once, and your aircraft once as you see her from the ground and once from the seat
function footWhole(seat) {
  const put = foot.everything();
  foot.aboard = seat;
  footFrame(0);
  if (foot) foot.aboard = false;
  put();
}
function footFrame(dt) {
  const was = foot;
  if ((!was.mess && !was.solids) || was.x === undefined) return; // still being built, and nobody stands anywhere yet
  place(me, dt, !!foot.aboard);
  // close by, the hole you look into is the real cockpit; further off, the kit's plain dark one does
  if (cam.position.distanceTo(me.look3d.group.localToWorld(me.look3d.eye.clone())) < 5) me.look3d.pit?.show(true);
  for (const c of me.look3d.crew || []) c.visible = false; // the seat is empty: it is yours
  effects(dt);
  foot.step(dt);
  if (foot !== was) return; // he has climbed in, or gone
  camRight.set(1, 0, 0).applyQuaternion(cam.quaternion);
  stream.update(-cam.position.z, cam.position.x, cam.position.y);
  land.refit(stream.stats.made);
  land.near(-cam.position.z, cam.position.x, stream.stats.made, cam.position.y - ground(-cam.position.z, cam.position.x), 0.7);
  sky.drift.x -= dt * 6;
  if (Math.max(foot.dark, foot.shed) < 0.5) wet.step(dt, cam, air.wind, renderer.domElement.height, false, 0, null, run.b.t);
  else wet.mesh.visible = false;
  if ((earT -= dt) < 0) {
    earT = 0.08;
    const others = fields
      .engines()
      .filter(p => p !== me)
      .map(p => {
        const v = P3(p.pos).sub(cam.position),
          d = v.length() || 1;
        return { ac: p, d: d * (1 + foot.dark), side: v.dot(camRight) / d, pull: 0 };
      })
      .filter(q => q.d < 1500)
      .sort((a, b) => a.d - b.d);
    sound.tick(me, false, others.slice(0, 4), false, {
      own: { d: 900, side: 0, pull: 0 },
      lines: Math.abs(me.pos[1] - front(me.pos[0])),
      heavy: lines.loud,
      low: 2,
      sea: -seaward(me.pos[0], me.pos[1]),
      foot: { dark: foot.dark, birds: foot.o.birds && foot.shed < 0.5, wind: Math.hypot(...air.wind) },
      bullets: [],
      right: [0, 1, 0],
    });
  }
  sky.render();
}
$('paint').onclick = () => locker.ready.then(() => openShop());
function awardFrame(dt) {
  if (!shown) return;
  const S = shown,
    near = stream.update(-cam.position.z, cam.position.x, cam.position.y);
  land.refit(stream.stats.made, 4);
  if (S.settled < 8) {
    S.settled++;
    dt = 0;
    S.rehearse(S.settled); // each view once while the screen is still black, so that no cut stumbles later
  } else if (S.settled === 8) {
    S.settled++;
    $('afade').classList.remove('on');
    curtain();
  }
  S.step(dt);
  fx.glow = 0;
  effects(dt);
  sky.bright = 1.04;
  sky.drift.x -= dt * 6;
  for (const k of ['atext', 'ashade']) $(k).classList.toggle('on', S.named);
  sky.render();
}
// ---------- films: the opening, and the scenes between the chapters (cinema.js) ----------
let marked = false;
const cinema = new Cinema({
  scene,
  cam,
  sky,
  sun,
  sunDir,
  ground,
  fx,
  toW,
  toB: (a, v) => toBody(a.q, v),
  euler,
  music,
  get run() {
    return run;
  },
  get lines() {
    return lines;
  },
  env: () => dress.light,
  body: a => {
    body(a);
    stand(a);
    return a;
  },
  legs: a => a.gear,
  place,
  effects,
  star: a => a && (me = a),
  hush: on => (mute = on),
  tick: (dt, quiet) => {
    const was = mute;
    mute ||= quiet;
    tick(dt);
    mute = was;
  },
  wipe: () => {
    fx.clear();
    wounds.clear();
    for (const a of run.b.planes)
      Object.assign(a, {
        fire: 0,
        dead: false,
        broken: 0,
        crashed: false,
        burns: false,
        trail: null,
        leakTrail: null,
        aim: null,
        flash: 0,
        cinePhi: null,
      }).hp.engine = 1;
  },
  fresh: () => (sky.fresh = 1),
  enter: () => {
    curtain();
    paused = false;
    mode = 'cinema';
    document.body.dataset.mode = 'cinema';
    for (const c of document.querySelectorAll('.card')) c.hidden = true;
    $('film').hidden = true;
    if (sound.ctx) sound.tick(me, true);
    $('view').focus();
  },
  // The land, the weather and the front of one set
  async open({ at, high = 60, look = at, drift = [0, 0], weather, wind = [1, 3], date = '9 April 1917', war: secs = 0 }) {
    marked = false;
    await new Promise(r => setTimeout(r, 40));
    clear();
    run = { b: new Battle(), step() {}, me };
    run.b.planes.length = 0;
    sky.steady = true;
    wet.begin(sky.weather(weather), cam);
    sky.drift.set(...drift);
    air.wind = wind;
    air.rough = 0;
    lines.begin({ def: { date } });
    traffic.begin({ def: { date }, b: run.b });
    fields.near(...at);
    fields.begin();
    await unhurried(land.laying(...look));
    await stream.settle(at[0], at[1], ground(...at) + high, 8000);
    land.refit(stream.stats.made, 1e4);
    cam.position.set(at[1], ground(...at) + high, -at[0]);
    if (secs)
      lines.warm(secs, cam, air.wind, dt => {
        traffic.late += dt;
        traffic.update(dt, cam, stream.stats.made);
      });
  },
  load: ({ kits, faces: who, lods = [1], extra }) =>
    loadMen(kits, who, lods, extra)
      .then(() => lods.includes(0) && closeup(...kits))
      .then(present),
  async ready({ at }, S) {
    if (sound.ctx) sound.ready(S.planes);
    await Promise.all([
      sky.warmLater(),
      fields.manned(...at).then(() => sky.warmLater()),
      stream.settle(-cam.position.z, cam.position.x, cam.position.y, 6000),
    ]);
    sky.warm(wounds.warm);
  },
  through: () => {
    if (!marked) sky.mark();
    marked = true;
    return sky.through();
  },
  lift: () => (last = performance.now()),
  draw: cinemaFrame,
  leave: () => {
    clear();
    run.b.planes.length = 0;
    sky.lens = null;
    sky.steady = false;
    flash.intensity = 0;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.03;
    sun.shadow.bias = -0.0006;
    cam.up.set(0, 1, 0);
    cam.near = 0.12;
    cam.updateProjectionMatrix();
    if (sound.ctx) sound.tick(me, true);
    last = performance.now();
  },
});
// A film by its name: opening, or a story scene as campaign/part
const filmed = async name => (name === 'opening' ? (await import('./opening.js')).OPENING : (await import('./scenes.js')).scene(name));
// Films begin by themselves only for a hand on the button, and not where the graphics are too slow for them
const filming = () =>
  opt.films === 'yes' && !behind && !!(window.event?.isTrusted || held) && (window.atl?.films ?? (!still.poor && !navigator.webdriver));
let told = false; // a scene has just been seen or skipped: what comes now is a page
// make: gives the film; then: what comes after it, with true if it was seen to its end
function project(make, then) {
  if (cinema.on) return;
  const over = seen => {
    start('menu', () => new Show());
    then(seen);
  };
  make()
    .then(film => cinema.play(film, over))
    .catch(e => {
      console.error(e);
      over(false);
    });
}
// The scene that is due before the next page of the campaign, if there is one: how you arrive, a new part of the war, or the end of it
function sceneDue(first) {
  const C = camp(),
    done = war.day >= C.missions.length,
    k = done ? 0 : partOf(C, war.day),
    part = !done && C.parts[k].text && (war.read || 0) < k,
    what = part ? k : done && !war.sortie && !war.closed ? 'end' : first && !war.day ? 'arrival' : null;
  if (what === null) return false;
  const m = C.missions[Math.min(war.day, C.missions.length - 1)],
    fate = war.log.at(-1)?.fate,
    type = m.ride || C.type,
    o = {
      ride: type,
      livery: locker.livery(type) || new Mission(m, Math.random, war.lost, false, 1, C).me.livery,
      date: m.date,
      alive: fate !== 'killed' && fate !== 'prisoner',
      boss: war.rank >= 2,
      who: named(war) ? full(war, C) : '',
      rung: step(war, C),
      tune: music.own.includes(C.id) ? C.id : 'theme',
    },
    scene = () => project(async () => (await import('./scenes.js')).story(C, what, o), on),
    on = seen => {
      if (part && seen) war.read = k;
      if (done) war.closed = true;
      save();
      told = true;
      brief();
      told = false;
    };
  let fresh = first;
  try {
    fresh &&= !localStorage.getItem('atl-opening');
    if (fresh) localStorage.setItem('atl-opening', '1');
  } catch {
    fresh = false;
  }
  // whoever skips the opening wants to fly
  if (fresh)
    project(
      () => filmed('opening'),
      seen => (seen ? scene() : on(false)),
    );
  else scene();
  return true;
}
$('opening').onclick = () =>
  project(
    () => filmed('opening'),
    () => menu(),
  );
function cinemaFrame(dt) {
  const n = -cam.position.z,
    e = cam.position.x,
    h = cam.position.y;
  stream.update(n, e, h);
  land.refit(stream.stats.made, 4);
  land.near(n, e, stream.stats.made, h - ground(n, e), dt ? 0.7 : 40);
  const f = run.b.planes.find(p => p.flash > 0 && p.cineOn);
  flash.intensity = f ? lit(f) : fx.light(flash);
  camRight.set(1, 0, 0).applyQuaternion(cam.quaternion);
  sky.bright = 1.02 + Math.max(0, fx.glow) * 0.06;
  sky.drift.x -= dt * 6;
  wet.step(dt, cam, air.wind, renderer.domElement.height, false, 0, null, 0);
  if (sound.ctx && (earT -= dt) < 0) {
    earT = 0.08;
    // the ear is at the camera, and the nearest engine is the one it follows
    const all = [...run.b.planes.filter(p => p.cineOn && p.rpm > 60 && !p.crashed), ...fields.engines()]
      .map(p => {
        const v = P3(p.pos).sub(cam.position),
          d = v.length() || 1;
        v.divideScalar(d);
        return { ac: p, d, side: v.dot(camRight), pull: -P3(p.v).dot(v) };
      })
      .filter(o => o.d < 1500)
      .sort((a, b) => a.d - b.d);
    const near = all.shift();
    if (near) me = near.ac;
    sound.tick(me, !near, all.slice(0, 4), false, {
      own: near && { d: near.d, side: near.side, pull: near.pull },
      lines: Math.abs(e - front(n)),
      heavy: lines.loud,
      low: h - ground(n, e),
      sea: -seaward(n, e),
      bullets: run.b.guns.list,
      right: [-camRight.z, camRight.x, -camRight.y],
    });
  }
  sky.render();
}
function ending() {
  const all = [
      ...war.past,
      ...(war.log.at(-1)?.fate === 'killed' || war.log.at(-1)?.fate === 'prisoner'
        ? []
        : [
            {
              title: title(war, camp()),
              name: war.name,
              victories: war.victories,
              flights: war.flights,
              fate: 'survived',
              medals: war.medals,
            },
          ]),
    ],
    wins = all.reduce((s, p) => s + p.victories, 0),
    real = camp().real;
  set($('eunit'), camp().unit);
  set($('et'), all.at(-1)?.fate === 'survived' ? camp().end : 'The war went on without you');
  set(
    $('ec'),
    `${all.length === 1 ? (named(war) ? `You flew it all as ${full(war, camp())}.` : 'You flew it all as one pilot.') : `You flew it as ${all.length} pilots, one after the other.`} ${war.unit ? `The men you commanded brought down ${war.unit} more. ` : ''}${wins} confirmed ${wins === 1 ? 'victory' : 'victories'}, ${war.log.filter(l => l.ok).length} of ${camp().missions.length} jobs done.`,
  );
  $('ep').replaceChildren(
    ...all.map((p, i) =>
      el(
        'li',
        `${i + 1}. ${named(p) ? p.name + ', ' : ''}${p.title || camp().ranks[p.rank]}, ${p.flights} ${p.flights === 1 ? 'mission' : 'missions'}, ${p.victories} confirmed. ${p.fate === 'survived' ? 'Survived' : p.fate === 'prisoner' ? `Taken prisoner, ${p.on}` : `Killed, ${p.on}`}.${p.medals.length ? ' ' + p.medals.join(', ') + '.' : ''}`,
      ),
    ),
  );
  $('er').replaceChildren(
    ...camp().roster.map(m => {
      const t = el('span', m, `${war.lost[m] ? 'gone' : ''}${real.includes(m) ? ' real' : ''}`);
      return t;
    }),
  );
  show('ending');
  $('eon').onclick = () => {
    office.extra();
    save();
    brief();
  };
  $('eon').hidden = all.at(-1)?.fate !== 'survived';
  music.card('ending');
  $('ehome').focus();
}
let pages = null;
$('camp').onclick = brief;
$('next').onclick = () => (press.on ? news() : brief());
$('turn').onclick = () => (foot ? footBack() : brief());
$('newc').onclick = () => {
  if ($('newc').dataset.sure) {
    war = null;
    save();
    try {
      localStorage.removeItem(SLOT[camp().id]);
    } catch {
      /* fine */
    }
    delete $('newc').dataset.sure;
    set($('newc'), 'Start again');
    drawMenu();
  } else {
    $('newc').dataset.sure = 1;
    set($('newc'), 'Sure? This erases your career');
  }
};
for (const id of ['side', 'mark', 'mine', 'size', 'skill', 'control', 'detail', 'assist', 'feel', 'sound', 'music', 'voices', 'films']) {
  const box = $(id),
    sync = () => {
      for (const i of box.querySelectorAll('input')) i.checked = i.value === opt[id];
      if (id === 'control') $('stickset').hidden = opt.control !== 'stick';
    };
  sync();
  box.addEventListener('change', e => {
    opt[id] = e.target.value;
    store.set(opt);
    sync();
    if (id === 'detail') reground();
    if (id === 'sound') sound.setVolume(+opt.sound);
    if (id === 'music') music.setLevel(opt.music);
    if (id === 'voices') {
      voice.on = opt.voices === 'yes';
      voice.hush();
    }
    if (id === 'side') {
      war = read(SLOT[camp().id], null);
      delete $('newc').dataset.sure;
      set($('newc'), 'Start again');
      drawMenu();
    }
  });
}
sound.setVolume(+opt.sound);
music.level = opt.music;
voice.on = opt.voices === 'yes';
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => music.wake(), { once: true });
let again = null;
const WHERE = {
  free: () => {
    const theirs = german(opt.mine);
    return fieldName(theirs);
  },
  school: () => 'Flying school',
  famous: () => (ON_SOMME[tale] || FAMOUS[tale] || RAIDS[tale] || JOBS[tale] || FLIGHTS[tale]).title,
};
const go = (kind, make) => {
  again = () =>
    prepare(WHERE[kind]?.() || 'Over the lines', () => {
      start(kind, make);
      if (!run.lesson) say(SAY[run.constructor.name]?.() || SAY[kind === 'free' ? 'Free' : 'Quick'](), 6);
    });
  again();
};
const FLOWN = $('tmoved').textContent,
  MOVED =
    'It did not happen here. We fly it behind the British lines near Arras, because that is the ground we have. The men, the machines and the order of events are real; the searchlights, the guns and the exact courses are ours.',
  HERE = 'Flown over the ground where it happened. The story after the flight says what is known and what is ours.',
  MADE_UP = 'This raid is made up from how such nights usually went. Nobody in it is a real person.',
  WORK = {
    generated: 'This flight is made up from how such work was done. Nobody in it is a real person.',
    reconstructed: 'This flight happened, and here. The courses, the heights and who flies beside you are ours.',
  };
let tale = null;
// The card of a flight with a story. fly: what its button does
function tell(id, f, fly = flyTale) {
  tale = id;
  set($('tdate'), `${f.date}, ${f.where}`);
  set($('ttitle'), f.title);
  set($('ttext'), f.brief);
  set($('tmine'), f.mine);
  set(
    $('tmoved'),
    FLIGHTS[id] || ON_SOMME[id] ? HERE : JOBS[id] ? WORK[f.tag] : RAIDS[id] ? (f.tag === 'generated' ? MADE_UP : MOVED) : FLOWN,
  );
  show('tale');
  if (JOBS[id]?.hour === 'night') raidsAhead();
  music.card('tale');
  $('tfly').onclick = fly;
  $('tfly').focus();
}
for (const [id, f] of Object.entries({ ...FAMOUS, ...RAIDS, ...JOBS })) {
  const b = el('button', f.title);
  b.textContent = '';
  b.append(el('b', f.title), el('span', `${f.date}, ${f.where}. You fly the ${f.mine.replace(/^Red/, 'red')}.`));
  b.onclick = () => (ON_SOMME[id] ? atFront.somme(id) : tell(id, f));
  $(JOBS[id] ? 'jobs' : RAIDS[id] ? 'raids' : 'tales').append(b);
}
const flyTale = () =>
  go('famous', () =>
    SOMME && ON_SOMME[tale]
      ? somme(tale)
      : FLIGHTS[tale]
        ? flanders(tale)
        : JOBS[tale]
          ? new Sortie(tale)
          : RAIDS[tale]
            ? new Raid(tale)
            : new Famous(tale),
  );
const abroad = {};
// Makes ready what takes longest to make of another front. The ground of the Somme and of Verdun has the program of Arras.
// While the graphics card is at it a click has to wait, up to 5 s on the 4090, so it begins only when nobody has touched anything for a while. For whoever goes before that, the new page makes it beside its other work
let touched = 0;
for (const e of ['pointerdown', 'pointermove', 'wheel', 'keydown'])
  addEventListener(e, () => (touched = performance.now()), { capture: true, passive: true });
const QUIET = 5000,
  quiet = () => document.body.classList.contains('ready') && mode === 'menu' && performance.now() - touched > QUIET;
// wanted: whether it still makes sense when the quiet has come
const ahead = (to, wanted = () => true) =>
  (abroad[to] ||= (async () => {
    if (still.poor) return;
    while (!quiet()) {
      if (!document.body.classList.contains('ready')) touched = performance.now(); // the quiet counts from when the game is ready
      await new Promise(r => setTimeout(r, 500));
    }
    if (!wanted()) return void delete abroad[to];
    fetch(to + '/houses.json').then(r => r.blob());
    await sky.ahead(to === 'verdun' ? land.woods() : await land.abroad());
  })().catch(e => console.warn('Not ready ahead of time', e)));
const atFront = flandersMenu({
  el,
  tell: (id, fly) => tell(id, ON_SOMME[id] || FLIGHTS[id], fly),
  go: id => {
    tale = id;
    flyTale();
  },
  free: () => go('free', () => new Free(opt.mine)),
  leave: to => curtain(to),
  ahead,
});
if (!VERDUN) {
  const going = () => camp().id === 'n23',
    bound = () => going() && ahead('verdun', going);
  $('side').addEventListener('change', bound);
  bound();
}
$('duel').onclick = () => go('quick', () => new Quick(opt.mine, +opt.size, +opt.skill));
$('stroll').onclick = () => walkOut({});
$('free').onclick = () => go('free', () => new Free(opt.mine));
$('again').onclick = () => again();
$('resume').onclick = () => pause(false);
for (const b of document.querySelectorAll('.home')) b.onclick = menu;
levelPage({
  $,
  opt,
  changed: () => {
    store.set(opt);
    pages.words();
  },
});
// From the orders straight to the page, and back by the campaign button
$('blevel').onclick = () => {
  menu();
  pages.open('level');
};
$('ctlback').onclick = () => {
  show('brief');
  $('fly').focus();
};
// The big bombers' programs hold up a click for 4 s on the 4090, so they too are made only when nobody has touched anything for a while and a raid is still on show
let raiding = false;
const raidsAhead = async () => {
  if (still.poor || raiding) return;
  raiding = true;
  const near = () => !document.querySelector('[data-page=raids]').hidden || !$('tale').hidden;
  await new Promise(r => setTimeout(r, 100));
  while (near() && !quiet()) await new Promise(r => setTimeout(r, 500));
  raiding = false;
  if (near() && window.atl) giants.ready(() => sky.warmLater());
};
for (const b of document.querySelectorAll('[data-sheet=raids]')) b.addEventListener('click', raidsAhead);
document.querySelector('[data-open=controls]').onclick = () => {
  show('ctlcard');
  $('ctlback').focus();
};
const room = new Classroom({
  opt,
  touch,
  menu: () => menu(),
  watch: c => watch(c),
  show: id => show(id),
  fly: id => go('school', () => new School(id, camp().side === 'C' ? 'jasta' : camp().endless ? 'sixty' : opt.side, opt.control)),
});
pages = setupMenu({
  opt,
  touch,
  save: () => store.set(opt),
  say: set,
  name: () => (war ? (named(war) ? war.name : 'No name yet') : draft || 'New pilot'),
});
window.early?.menu();
const desk = setupDesk({
  box: $('build'),
  tally: $('say-build'),
  opt,
  save: () => store.set(opt),
  fly: plan => go('quick', () => new Fight(plan)),
  specs: () => specs,
});
$('change').onclick = () => {
  if (run.shared) return friendPage();
  const dared = run.arcade;
  menu();
  pages.open(dared ? 'challenges' : 'build');
  const at = document.querySelector(dared ? `[data-challenge=${dared}]` : '#build [data-k=fly]');
  at.focus({ preventScroll: true });
  if (dared) at.scrollIntoView({ block: 'nearest' });
};
// Two people in one fight, over the internet or at home. The line is there only in the Windows app; the tests bring their own
const friendPage = () => {
  menu();
  pages.open('friend');
};
const friend = setupFriend({
  box: $('friend'),
  tell: t => set($('say-friend'), t),
  opt,
  save: () => store.set(opt),
  app: window.atlApp?.friend || window.atlFriend,
  name: () => (war && named(war) ? war.name : draft),
  free: () => !behind && (document.body.dataset.mode === 'menu' || !$('end').hidden),
  fly: make => {
    held = navigator.webdriver ? null : 'friend'; // the friend's button counts as pressed here too: this flight gets the same dark page while it is made ready
    go('quick', make);
    held = null;
    again = () => friend.again();
  },
  page: friendPage,
});
friend.draw();
// The challenges. Starting one over needs no dark page: everything is there already
let dare = null;
const arcade = new Arcade({
  fly: (make, line) => {
    dare = () => {
      start('quick', make);
      say(SAY[run.constructor.name](), 5);
    };
    again = () => prepare(line, dare);
    again();
  },
  again: () => dare(),
});
// ---------- the newspaper ----------
// A moment of the flight that just ended, seen from beside it: the one you shot down if there was one, or you
function photograph(claims = []) {
  if (!tape || tape.length < 6) return null;
  const falls = tape.events.filter(e => e.kind === 'down' && tape.planes[e.by] === tape.me && e.a >= 0 && tape.planes[e.a] !== tape.me),
    sure = e => claims.some(c => c.ok && c.what === TYPES[tape.planes[e.a].type].name),
    hit = falls.find(sure) || falls[0],
    keep = [view, seatView],
    t = hit ? Math.max(3, hit.t + 0.8) : tape.length * 0.45;
  start('film', () => new Replay(tape));
  run.playing = false;
  $('order').hidden = true;
  const a = (hit && run.who(hit.a)) || run.me;
  seek(t);
  if (hit)
    for (let i = 0; i < 24; i++) {
      mute = true;
      tick(1 / 30);
      for (const p of run.b.planes) place(p, 1 / 30, false);
      effects(1 / 30);
      mute = false;
    }
  for (const p of run.b.planes) place(p, 0.001, false);
  const p = a.look3d.group.position,
    k = -a.psi + (hit ? 2.5 : 2.2),
    low = ground(a.pos[0], a.pos[1]);
  cam.fov = 40;
  cam.position.set(p.x + Math.sin(k) * 13, Math.max(low + 2, p.y + 2.6), p.z + Math.cos(k) * 13);
  cam.up.set(0, 1, 0);
  cam.lookAt(p);
  cam.updateProjectionMatrix();
  sun.target.position.copy(p);
  sun.position.copy(p).addScaledVector(sunDir, 60);
  stream.update(-cam.position.z, cam.position.x, cam.position.y);
  sky.render();
  const caption = hit
      ? `${TYPES[a.type].name}, ${sure(hit) ? 'brought down on your flight' : 'claimed on your flight, but not confirmed'}.`
      : `Your ${TYPES[a.type].name} on this flight.`,
    photo = halftone(renderer.domElement);
  [view, seatView] = keep;
  return { photo, caption };
}
const press = { on: false };
function news() {
  press.on = false;
  const C = camp(),
    last = press.day >= C.missions.length - 1;
  if (
    !drawPaper(document.querySelector('.press'), {
      missions: C.missions,
      day: press.day,
      side: C.paper || C.side,
      result: press.result,
      war,
      photo: press.shot?.photo,
      caption: press.shot?.caption,
      who: press.who,
      total: press.total,
      unit: C.unit?.replace(/^The /, ''),
    })
  )
    return brief();
  set($('turn'), last ? 'The end' : `Orders for ${C.missions[war.day].date.replace(/^[A-Z]/, c => c.toLowerCase())}`);
  show('paper');
  $('paper').scrollTop = 0;
  $('turn').focus({ preventScroll: true });
}
// Draws nine hard scenes as fast as the card can, waiting for each frame to finish, so the screen's own refresh rate does not hide the answer
async function rate(frames = 90, only = null) {
  const was = { reach: stream.reach, detail: opt.detail, ratio: renderer.getPixelRatio() },
    gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info'),
    card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
    px = new Uint8Array(4),
    rows = [],
    wait = ms => new Promise(r => setTimeout(r, ms)),
    lines = [];
  const SCENES = VERDUN
    ? [
        ['Over the fort of Douaumont', [-2400, 2100, 330], 0.96, () => new Free('nieuport', true)],
        ['Low over the forests', [12000, -14600, 250], 5.8, () => new Free('nieuport', true)],
        ['Four against four', [-1200, 1500, 700], 1.2, () => new Quick('nieuport', 4, 0.6)],
      ]
    : SOMME
      ? [
          ['Low over Albert', [900, -900, 200], 1.2, () => new Free('nieuport', true)],
          ['Low over the front', [5600, 3300, 190], 1.9, () => new Free('nieuport', true)],
          ['Four against four', [3300, 5200, 700], 1.2, () => new Quick('nieuport', 4, 0.6)],
        ]
      : FLANDERS
        ? [
            ['Along the coast', [17300, -8300, 330], 0.7, () => new Free('nieuport', true)],
            ['Low over Ypres', [-15180, 4300, 190], 4.1, () => new Free('nieuport', true)],
            ['Low over the Salient', [-13500, 5200, 190], 1.2, () => new Free('nieuport', true)],
            ['Four against four', [-13500, 5200, 700], 1.2, () => new Quick('nieuport', 4, 0.6)],
          ]
        : [
            ['Over Arras', [-3400, -900, 330], 4.6, () => new Free('nieuport', true)],
            ['Low over Vimy', [6500, -2700, 190], 0.9, () => new Free('nieuport', true)],
            ['Four against four', [6200, -2500, 700], 0.6, () => new Quick('nieuport', 4, 0.6)],
          ];
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  size();
  start('free', SCENES[0][3]);
  show('bench');
  $('benchcopy').hidden = true;
  set($('benchsay'), 'Measuring. This takes about a minute.');
  $('benchr').replaceChildren();
  for (const [d, name] of [
    ['4', 'Light'],
    ['2', 'Normal'],
    ['1', 'Full'],
  ]) {
    if (only && only !== d) continue;
    opt.detail = d;
    await reground();
    stream.reach = 1.5;
    for (const [what, at, hd, make] of SCENES) {
      start('free', make);
      mode = 'bench';
      document.body.dataset.mode = 'card';
      show('bench');
      set($('benchsay'), `Measuring ${name}: ${what}`);
      land.focus(at[0], at[1]);
      const shift = [at[0] - me.pos[0], at[1] - me.pos[1]];
      for (const p of run.b.planes) {
        p.pos[0] += shift[0];
        p.pos[1] += shift[1];
        if (p === me) p.pos[2] = -at[2];
        else p.pos[2] = Math.min(p.pos[2], -at[2]);
      }
      await stream.settle(at[0], at[1], at[2], 20000);
      land.refit(stream.stats.made, 1e4);
      await wait(60);
      const T = [];
      for (let i = 0; i < frames; i++) {
        const dt = 1 / 60;
        for (let k = 0; k < 2; k++) run.step(DT);
        run.b.take();
        const t = performance.now();
        for (const p of run.b.planes) place(p, dt, false);
        effects(dt);
        const a = hd + i * 0.006;
        cam.position.set(at[1], at[2] + 0, -at[0]);
        cam.up.set(0, 1, 0);
        cam.lookAt(at[1] + Math.sin(a) * 900, at[2] - 190, -at[0] - Math.cos(a) * 900);
        cam.fov = 62;
        cam.updateProjectionMatrix();
        stream.update(at[0], at[1], at[2]);
        sky.render();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (i > 9) T.push(performance.now() - t);
        if (i % 15 === 14) await wait(0);
      }
      T.sort((a, b) => a - b);
      const mean = T.reduce((s, v) => s + v, 0) / T.length,
        bad = T[Math.floor(T.length * 0.95)],
        text = `${(1000 / mean).toFixed(mean > 100 ? 1 : 0)} fps, low ${(1000 / bad).toFixed(bad > 100 ? 1 : 0)}`;
      rows.push([`${name}: ${what}`, text]);
      lines.push(
        `${name} | ${what} | ${mean.toFixed(2)} ms average | ${bad.toFixed(2)} ms at the 95th percentile | ${(sky.triangles / 1e6).toFixed(1)} M triangles`,
      );
      pairs($('benchr'), rows);
    }
  }
  const head = `Above the Lines, ${new Date().toISOString().slice(0, 10)} | ${card} | ${renderer.domElement.width} x ${renderer.domElement.height} | ${stream.measured ? 'measured' : 'modelled'} ground${FRONT && ', ' + FRONT}`;
  Object.assign(opt, { detail: was.detail });
  await reground();
  stream.reach = was.reach;
  renderer.setPixelRatio(was.ratio);
  size();
  set($('benchsay'), `${card}`);
  const report = [head, ...lines].join('\n');
  $('benchcopy').hidden = false;
  $('benchcopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(report);
      $('benchcopy').textContent = 'Copied';
    } catch {
      set($('benchsay'), report);
    }
  };
  return report;
}
$('rate').onclick = () => rate().catch(e => set($('benchsay'), 'The test stopped: ' + e.message));
let ui = 1; // how much larger the words are on a big screen
let wide = [1, 1]; // the picture's size on the page, kept here because asking the page for it between markers makes it lay itself out again each time
function size() {
  const v = $('view'),
    w = v.clientWidth,
    h = v.clientHeight;
  wide = [w, h];
  ui = clamp(Math.min(h / 950, w / 1500), 1, 2.4);
  document.documentElement.style.setProperty('--ui', ui.toFixed(2));
  renderer.setSize(w, h, false);
  still.left = 2;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}

// ---------- watching the fight again ----------
const orbit = { az: 0, el: 0.22, r: 17 },
  rig = new Rig(ground),
  paths = new Paths(scene);
// The replay's own state. auto: the director holds the camera. only: just the scenes, skipping what lies between. tags: names and paths are drawn
const reel = { on: false, auto: true, only: false, tags: false, plan: null, bouts: null, cut: null };
let back = 'end';
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`,
  called = a => (a === run.you ? tape?.who || 'You' : a.pilot || TYPES[a.type].name);
function watch(card) {
  if (!tape || tape.length < 1) return;
  back = card;
  developing = null;
  start('film', () => new Replay(tape));
  run.you = me;
  run.playing = true;
  if (view < 3) seatView = view;
  reel.plan = direct(tape);
  reel.bouts = new Bouts(tape);
  reel.only = false;
  reel.on = true;
  camera9(9);
  orbit.az = Math.PI - me.psi + 0.7;
  orbit.el = 0.22;
  orbit.r = 17;
  $('film').hidden = false;
  sayT = 0;
  $('say').classList.remove('on');
  $('black').style.opacity = 0;
  $('order').hidden = true;
  for (const m of marks) m.hidden = true;
  $('seek').max = tape.length;
  $('filmlen').textContent = mmss(tape.length);
  $('filmonly').hidden = !reel.plan.scenes.length;
  $('falls').replaceChildren(
    ...tape.moments.map(m => {
      const b = el('button', null, m.mine ? 'mine' : m.me ? 'you' : '');
      b.style.left = (m.t / tape.length) * 100 + '%';
      b.title = `${m.name} down, ${mmss(m.t)}`;
      b.setAttribute('aria-label', b.title);
      b.onclick = () => seek(m.t - 5);
      return b;
    }),
  );
  $('filmnext').hidden = !tape.moments.length;
  $('filmsay').textContent = tape.full ? 'Only the first 25 minutes were kept.' : '';
  const own = tape.moments.find(m => m.mine) || tape.moments.find(m => m.me);
  if (own && own.t > 12) seek(own.t - 9); // open on the moment that matters
}
// Jumps to a moment, then plays the seconds before it without sound, so that smoke already hangs where it should
function seek(t, whole = true) {
  t = clamp(t, 0, run.length);
  wind(whole ? t - 3 : t);
  wounds.rebuild(run, a => place(a, 0, false), air.wind);
  if (whole) {
    mute = true;
    const n = Math.round(Math.min(3, t) * 30);
    for (let i = 0; i < n; i++) {
      tick(1 / 30);
      for (const a of run.b.planes) place(a, 1 / 30, false);
      effects(1 / 30);
    }
    mute = false;
  }
  rewound();
}
// The two ends of a jump. The damage in between can be done again all at once, or in pieces (dark.g.back)
function wind(t) {
  fx.clear();
  flyby = null;
  acc = 0;
  run.seek(clamp(t, 0, run.length));
}
function rewound() {
  settled();
  camPos.setScalar(1e7); // far off, so the chase camera is put straight where it belongs
  reel.cut = null;
  rig.cut();
  if (reel.auto) onCut();
}
// After a jump there is no step before this one to draw between
const settled = () => {
  for (const a of run.b.planes) a.p0 = null;
};
// Hands the camera to one of the seven. 9 is the director, who then sets `view` for each cut
function camera9(v) {
  reel.auto = v === 9;
  reel.cut = null;
  flyby = null;
  rig.cut();
  if (reel.auto) onCut();
  else {
    if (v === 5) rig.take(cam);
    if (v === 3 && view !== 3) orbit.r = 17;
    view = v;
    if (v === 0) seat(me);
  }
  for (const b of $('cams').children) b.setAttribute('aria-pressed', +b.dataset.view === v);
}
// The director: at each new cut, who to follow and from where
function onCut() {
  if (!reel.on) return; // the newspaper's photograph uses the same film, with no director
  const c = cutAt(reel.plan.cuts, run.b.t);
  if (c === reel.cut) return;
  reel.cut = c;
  view = c.view;
  if (view === 3) {
    orbit.r = c.r || 19;
    orbit.el = 0.2;
    orbit.az = Math.PI - (run.who(c.who)?.psi || 0) + (c.t % 2 < 1 ? 0.8 : -0.8);
  }
  follow(run.who(c.who));
  rig.cut();
}
const follow = a => {
  if (!a) return;
  me = a;
  if (view === 0) seat(me); // building a cockpit takes a moment, so only for those whose eyes we look through
  flyby = null;
  rig.cut();
  camPos.setScalar(1e7); // far off, so the chase camera is put straight where it belongs
  headQ.identity();
};
const nextMan = () => {
    const l = run.b.planes.filter(p => !p.crashed || p === run.you);
    if (reel.auto) camera9(3);
    follow(l[(l.indexOf(me) + 1) % l.length]);
  },
  nextFall = () => {
    const m = tape.moments.find(m => m.t > run.b.t + 0.5 + 5) || tape.moments[0];
    if (m) {
      seek(m.t - 5);
      run.playing = true;
      if (!reel.auto) follow([m.by, m.a].map(i => run.who(i)).find(a => a?.look3d));
    }
  };
const play = () => {
    if (run.ended) seek(0);
    run.playing = !run.playing;
  },
  speed = d => {
    const i = RATES.indexOf(run.rate);
    run.rate = d ? RATES[clamp(i + d, 0, RATES.length - 1)] : RATES[(i + 1) % RATES.length];
  },
  filmView = () => {
    const now = reel.auto ? 9 : view;
    camera9(CAMERAS[(CAMERAS.findIndex(c => c.view === now) + 1) % CAMERAS.length].view);
  },
  // Only the scenes: straight to the first one still to come
  only = () => {
    reel.only = !reel.only;
    if (!reel.only) return;
    camera9(9);
    if (run.ended || !skipQuiet(true)) seek(reel.plan.scenes[0].t);
    run.playing = true;
  },
  tags = () => {
    reel.tags = !reel.tags;
    if (!reel.tags) paths.hide();
  },
  // One picture forwards or back. Forwards plays it, so the smoke stays; back has to start again a little earlier
  nudge = d => {
    run.playing = false;
    if (d < 0) return seek(run.b.t - 1 / 30);
    mute = true;
    for (let i = 0; i < 4; i++) tick(DT);
    for (const a of run.b.planes) place(a, 1 / 30, a === me && view === 0);
    effects(1 / 30);
    settled();
    mute = false;
  },
  close = () => {
    reel.on = false;
    document.body.classList.remove('watching');
    paths.hide();
    $('film').hidden = true;
    run.playing = false;
    show(back);
    $(back === 'debrief' ? 'next' : 'again').focus();
  };
// Between two scenes, jumps to the next one. Returns false when there is none
function skipQuiet(first) {
  const t = run.b.t,
    S = reel.plan.scenes;
  if (S.some(s => t >= s.t - 0.2 && t < s.end)) return true;
  const next = S.find(s => s.t > t);
  if (next) seek(next.t);
  else if (!first) {
    run.playing = false;
    reel.only = false;
  }
  return !!next;
}
// The bar gets out of the way of a playing film, and comes back at any touch
let barT = 0;
const wakeBar = () => (barT = 3);
for (const k of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(k, wakeBar, { passive: true });
function filmHud(dt) {
  barT = run.playing && !$('film').matches(':hover, :has(:focus-visible)') ? barT - dt : 3;
  document.body.classList.toggle('watching', barT <= 0);
  if (reel.only && run.playing) skipQuiet();
  if (reel.auto) {
    onCut();
    if (view === 3 && run.playing) orbit.az += dt * 0.1;
  }
  sayT -= dt;
  if (sayT <= 0) $('say').classList.remove('on');
  if (run.ended) run.playing = false;
  if (document.activeElement !== $('seek') || run.playing) $('seek').value = run.b.t;
  set($('filmtime'), mmss(run.b.t));
  set($('filmplay'), run.playing ? 'Pause' : 'Play');
  set($('filmrate'), { 0.25: '¼', 0.5: '½' }[run.rate] || run.rate + '×');
  set($('filmwho'), called(me));
  $('filmonly').setAttribute('aria-pressed', reel.only);
  $('filmtags').setAttribute('aria-pressed', reel.tags);
  foe = opponent();
  if (reel.tags) {
    paths.draw(run, me);
    let n = 0;
    for (const a of run.b.planes)
      if (!a.crashed && n < marks.length && !(a === me && view < 2) && cam.position.distanceTo(a.look3d.group.position) < 2500)
        mark(marks[n++], a.pos, a.side === 'C' ? 'red' : 'pal', called(a), false);
    for (; n < marks.length; n++) marks[n].hidden = true;
  } else for (const m of marks) m.hidden = true;
}
// Whoever the followed pilot is fighting: from the director's cut, from the shots on the tape, or else the nearest
function opponent() {
  const cut = reel.auto && reel.cut?.foe != null && run.who(reel.cut.foe),
    shots = cut || run.who(reel.bouts.at(run.all.indexOf(me), run.b.t));
  if (shots && shots !== me && !shots.crashed) return shots;
  let R = 1500,
    near = null;
  for (const p of run.b.planes)
    if (p.side !== me.side && !p.crashed) {
      const d = dist(p.pos, me.pos) * (p === foe ? 0.7 : 1); // the one already in the picture stays, unless another is clearly nearer
      if (d < R) {
        R = d;
        near = p;
      }
    }
  return near;
}
$('seek').oninput = () => {
  run.playing = false;
  seek(+$('seek').value, false);
};
$('seek').onchange = () => {
  seek(+$('seek').value);
  $('seek').blur();
};
$('filmplay').onclick = play;
$('filmrate').onclick = () => speed(0);
$('cams').append(
  ...CAMERAS.filter(c => !(touch && c.view === 5)).map((c, i) => {
    const b = el('button', null, '');
    b.append(el('kbd', String(i + 1)), c.name);
    b.dataset.view = c.view;
    b.title = c.hint;
    b.onclick = () => camera9(c.view);
    return b;
  }),
);
$('filmonly').onclick = only;
$('filmtags').onclick = tags;
$('filmwho').onclick = nextMan;
$('filmnext').onclick = nextFall;
$('filmshot').onclick = expose;
$('filmclose').onclick = close;
$('rewatch').onclick = () => watch('debrief');
$('rewatch2').onclick = () => watch('end');
addEventListener('keydown', e => {
  if (document.body.dataset.mode !== 'film' || (e.target.matches('button') && /Space|Enter/.test(e.code))) return;
  rig.keys[e.code] = true;
  if (/^Digit[1-7]$/.test(e.code)) return camera9(CAMERAS[e.code[5] - 1].view);
  const f = {
    Space: play,
    KeyP: play,
    KeyC: filmView,
    KeyV: only,
    KeyL: tags,
    Comma: () => nudge(-1),
    Period: () => nudge(1),
    KeyN: nextMan,
    KeyF: nextFall,
    KeyH: () => ($('film').hidden = !$('film').hidden),
    KeyT: () => (lookFoe = true),
    Enter: expose,
    Escape: close,
    ArrowLeft: () => seek(run.b.t - 5),
    ArrowRight: () => seek(run.b.t + 5),
    ArrowUp: () => speed(1),
    ArrowDown: () => speed(-1),
  }[e.code];
  if (f) {
    e.preventDefault();
    f();
  }
});
{
  let id = null,
    x = 0,
    y = 0;
  V.addEventListener('pointerdown', e => {
    if (mode === 'film') {
      id = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      V.setPointerCapture(id);
    }
  });
  V.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (view === 5) rig.turn(e.clientX - x, e.clientY - y);
    else {
      orbit.az -= (e.clientX - x) * 0.006;
      orbit.el = clamp(orbit.el + (e.clientY - y) * 0.005, -1.3, 1.4);
    }
    x = e.clientX;
    y = e.clientY;
    if (view !== 5 && (reel.auto || view !== 3)) {
      const r = orbit.r;
      camera9(3);
      orbit.r = r;
    }
  });
  for (const k of ['pointerup', 'pointercancel']) V.addEventListener(k, () => (id = null));
  V.addEventListener(
    'wheel',
    e => {
      if (mode === 'film' && view === 5) rig.speed = clamp(rig.speed * Math.exp(-e.deltaY * 0.001), 3, 300);
      else if (mode === 'film') orbit.r = clamp(orbit.r * Math.exp(e.deltaY * 0.001), 5, 250);
    },
    { passive: true },
  );
}

let last = performance.now(),
  acc = 0,
  slow = 0,
  dips = 0,
  retries = 2;
// A slow stretch lowers the picture's detail to keep it smooth. If the last half minute ran well, the next flight starts sharp again, twice at most: a computer that is simply too slow keeps what suits it
// The menu must answer at once on any computer. Where the picture behind it cannot keep up, it is drawn once and then stands still.
// The tests draw with the processor too, but want the whole game: they get this only with ?still
const still = { on: false, left: 0, slow: 0 };
function restful(dt) {
  if (mode !== 'menu') return false;
  still.slow = dt > 0.034 ? still.slow + dt : Math.max(0, still.slow - dt);
  if (still.slow > 1.5 && !still.on && !navigator.webdriver) still.on = true;
  return still.on && still.left-- <= 0;
}
function sharpen() {
  slow = 0;
  if (still.poor || !dips || !retries || performance.now() - dips < 3e4) return;
  dips = 0;
  retries--;
  sky.scale = 1;
  stream.reach = 1.5;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  size();
}
async function reground() {
  sky.grade(opt.detail);
  const old = stream,
    s = await openGround(GROUND, +opt.detail);
  s.material = old.material;
  s.pictured = old.pictured;
  s.give = old.give;
  scene.remove(old.group);
  scene.add(s.group);
  old.crew.forEach(w => w.terminate());
  stream = s;
  still.left = 2;
}
// The flight is worked out 120 times a second, whatever the screen does. Each picture shows the moment between the last two steps, or motion looks jerky on a fast screen.
// Returns what to put back once the picture is drawn
let lag = 0;
function between(k) {
  lag = (1 - k) * DT;
  const real = [];
  for (const a of run.b.planes) {
    const { pos: p, q, p0, q0 } = a;
    if (!p0 || Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) > 20) continue;
    real.push([a, p, q]);
    const s = q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2] + q[3] * q0[3] < 0 ? -1 : 1,
      m = q.map((x, i) => q0[i] * s * (1 - k) + x * k),
      l = Math.hypot(...m) || 1;
    a.pos = p.map((x, i) => p0[i] + (x - p0[i]) * k);
    a.q = m.map(x => x / l);
  }
  return real;
}
const smooth = new Smooth();
let aloft = false,
  spent = 0;
// Counts the pictures while you fly, and hands the app one line afterwards. The app also puts off its updates while you are up
function count(ms) {
  const up = document.body.dataset.mode === 'fly' && mode !== 'foot';
  if (up && !paused && !behind && !document.hidden) smooth.note(ms, spent);
  if (up === aloft) return;
  aloft = up;
  window.atlApp?.flying?.(up);
  if (up) return smooth.clear();
  const line = smooth.line({
    detail: String(opt.detail),
    mode,
    width: renderer.domElement.width,
    height: renderer.domElement.height,
    scale: +sky.scale.toFixed(2),
    reach: +stream.reach.toFixed(2),
    measured: stream.measured,
  });
  if (line) window.atlApp?.smooth?.(line);
}
function frame(now) {
  if (tempo.left) return; // the page is leaving for another front
  requestAnimationFrame(frame);
  count(now - last);
  const from = performance.now();
  picture(now);
  spent = performance.now() - from;
}
function picture(now) {
  if (document.body.dataset.mode !== 'fly' || behind) serve();
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (behind === 1) return;
  if (behind) {
    dt = 0;
    // after five pictures nothing more is drawn until the graphics card has finished them; else the flight begins with a stop
    if (++behind === 7) sky.mark();
    if (behind > 6) {
      if (!sky.through()) return;
      behind = 0;
      curtain();
    }
  }
  learning(dt);
  if (mode === 'award' && document.body.dataset.mode === 'award') return paused || awardFrame(dt);
  if (mode === 'shop') return shop && shopFrame(dt);
  if (mode === 'cinema' && document.body.dataset.mode === 'cinema') return paused || cinema.frame(dt);
  if (mode === 'foot')
    return foot && document.body.dataset.mode === 'foot' && (behind === 3 || behind === 4 ? footWhole(behind === 3) : footFrame(dt));
  if (paused || document.body.dataset.mode === 'card' || restful(dt)) return;
  const film = mode === 'film',
    now3 = film ? (run.playing ? dt * run.rate * (reel.auto ? pace(reel.cut, run.b.t) : 1) : 0) : dt;
  acc += now3;
  while (acc >= DT) {
    for (const a of run.b.planes) {
      a.p0 = [...a.pos];
      a.q0 = [...a.q];
    }
    tick(DT);
    acc -= DT;
    if (run.done && !sinking()) break;
  }
  // down before your friend: you watch the rest of his flight
  if (run.shared && mode === 'quick' && me !== run.watched) {
    if (run.watched !== run.me) view = 1;
    follow(run.watched);
  }
  const real = between(acc / DT);
  second.hide(second.manned && view === 0 && !me.man);
  for (const a of run.b.planes) place(a, now3, a === me && mode !== 'menu' && seated() && !me.crashed && !me.man);
  effects(now3);
  camera(dt);
  if (exposing && !film) noted();
  hud(dt);
  const c = me.man && mode !== 'film' ? canopies.where(run.b, me) : me.look3d.group.position;
  sun.target.position.copy(c);
  sun.position.copy(c).addScaledVector(sunDir, 60);
  stream.update(-cam.position.z, cam.position.x, cam.position.y);
  if (mode !== 'menu') land.follow(-cam.position.z, cam.position.x, me.v, sky.renderer);
  land.refit(stream.stats.made);
  land.near(-cam.position.z, cam.position.x, stream.stats.made, cam.position.y - ground(-cam.position.z, cam.position.x), 0.7);
  const f = run.b.planes.find(p => p.flash && p === me) || run.b.planes.find(p => p.flash);
  flash.intensity = f ? lit(f) : fx.light(flash);
  camRight.set(1, 0, 0).applyQuaternion(cam.quaternion);
  sky.bright = 1.02 + Math.max(0, fx.glow) * 0.06;
  if (run.b.weather) sky.drift.set(...run.b.weather.drift);
  else sky.drift.x = -6 * run.b.t;
  wet.step(
    now3,
    cam,
    air.wind,
    renderer.domElement.height,
    view === 0 && !second.down && mode !== 'menu' && !me.crashed && !me.man,
    me.speed,
    run.b.weather?.bolt,
    run.b.t,
  );
  if (mode !== 'menu' && mode !== 'film' && !me.crashed && !me.man) {
    if (me.ice > 0.2 && !seen.ice) say('Ice on the wings. She is heavy. Go lower, into warmer air.', 5);
    if (me.cough > 0 && !seen.cough) say('Rain in the magneto. Nurse her, she will pick up.', 4);
    if (me.ice > 0.2) seen.ice = true;
    if (me.cough > 0) seen.cough = true;
  }
  wet.hear(sound, mode === 'menu', run.b.t);
  if (mode !== 'menu' && (earT -= dt) < 0) {
    earT = 0.08;
    const watching = view === 2 || view > 3 || me.crashed || !!me.man,
      self = P3(me.pos).sub(cam.position),
      off = self.length() || 1;
    self.divideScalar(off);
    const all = [...run.b.planes, ...fields.engines()]
      .filter(p => p !== me && !p.crashed)
      .map(p => {
        const q = P3(p.pos),
          v = q.clone().sub(cam.position),
          d = v.length() || 1;
        v.divideScalar(d);
        return {
          ac: p,
          d,
          side: v.dot(camRight),
          pull: -P3(p.v)
            .sub(P3(watching ? STILL : me.v))
            .dot(v),
        };
      })
      .concat(giants.heard(cam.position, me))
      .filter(o => o.d < 1500)
      .sort((a, b) => a.d - b.d);
    sound.tick(me, film && !run.playing, all.slice(0, 4), view === 0, {
      own: watching ? { d: off, side: self.dot(camRight), pull: -P3(me.v).dot(self) } : null,
      lines: Math.abs(me.pos[1] - front(me.pos[0])),
      heavy: lines.loud,
      low: me.alt - ground(me.pos[0], me.pos[1]),
      sea: -seaward(me.pos[0], me.pos[1]),
      bullets: run.b.guns.list,
      right: toW(me, [0, 1, 0]),
    });
    if (!film) {
      const near = Math.min(...run.b.planes.filter(p => p.side !== me.side && !p.out && !p.tame).map(p => dist(p.pos, me.pos)), 1e5);
      music.fight(near, 0.08, { hot: me.trigger && near < 400, gone: me.out || me.crashed });
    }
  }
  if (second.wanted.length) second.develop();
  sky.render();
  if (exposing && film) printed();
  for (const [a, p, q] of real) {
    a.pos = p;
    a.q = q;
  }
  if (run.done && sinking()) me.soak = (me.soak || 0) + now3;
  else if (run.done) mode === 'menu' ? menu() : finish();
  slow = dt > 0.0215 ? slow + dt : Math.max(0, slow - dt);
  if (slow > 2) dips = performance.now();
  if (slow > 2 && sky.scale > 0.5) {
    sky.scale *= 0.7;
    slow = 0;
  } else if (slow > 3 && stream.reach > 0.9) {
    stream.reach = Math.max(0.85, stream.reach * 0.8);
    slow = 0;
  } else if (slow > 4 && renderer.getPixelRatio() > 0.8) {
    renderer.setPixelRatio(renderer.getPixelRatio() * 0.75);
    size();
    slow = 0;
  }
}
{
  const get = f =>
      fetch(f)
        .then(r => (r.ok ? r.json() : null))
        .catch(() => null),
    [a, b] = await Promise.all([
      get('planes.json'),
      get(HOUSES),
      loadMen(FLYERS, [], [1, 2]).catch(e => console.warn('The airmen did not load', e)),
    ]);
  specs = a;
  setHouses(b);
  wounds = new Wounds(scene, fx, ground, specs, proto);
  second = new SeatView({ scene, cam, sky, fx, renderer, say, sound, scars: wounds.scars });
  fair = new Fairground(scene, fx);
  giants = new Giants({ scene, cam, sky, fx, make: s => build(s).root, specs, light: dress.light });
  if (FLANDERS) navy = new Navy({ scene, cam, fx, sound, dress });
}
drawMenu(); // your side and your career, before anything else: the page itself knows neither
await breath();
dress.light = sky.mirror();
menLight.env = dress.light;
{
  const ask = new URLSearchParams(location.search).has('still');
  still.on = ask || (drawnBy()[1] && !navigator.webdriver);
  still.poor = still.on;
  if (still.on) renderer.setPixelRatio(0.6); // the processor draws: fewer points, plainest sky and ground
}
sky.grade(still.poor ? '4' : opt.detail);
size();
const primed = still.poor ? null : sky.prime().catch(e => console.warn('Not ready ahead of time', e)); // the graphics programs are built beside the work below
sky.movers = () => [
  ...(run?.b?.planes || []).filter(p => p.look3d && (p.t.floats || p.speed > 1)).map(p => p.look3d.group),
  ...(navy?.on || []).map(s => s.g),
];
sky.casters = () => (fields ? fields.casters(land.tall()) : []);
stream = await openGround(GROUND, +(new URLSearchParams(location.search).get('ground') || (still.poor ? 4 : opt.detail)));
stream.give = t => renderer.initTexture(t); // an air photo, when it has come
land = await unhurried(buildLand(scene, touch, stream));
await breath();
lines = new Warfront(scene, fx, sunDir, sky, touch);
await breath();
traffic = new Columns(scene, lines.smoke, sunDir, touch);
canopies = new Canopies({ scene, cam, say, sound, box: $('bail') });
canopies.mends = a => wrong(a)?.id === 'fire';
lines.heard = (d, x, y, z) => {
  if (d < 2600 && mode !== 'menu' && !mute && !paused && lines.hush < 0) {
    lines.hush = 0.14;
    sound.shell(d * 1.3 + 60, gv.set(x, y, z).sub(cam.position).normalize().dot(camRight));
  }
};
fields = new Airfields({
  scene,
  cam,
  fx,
  ground,
  wind: () => air.wind,
  env: dress.light,
  sun: () => sunDir,
  lamp: sun.target.position,
  spec: t => specs[t],
  place: (p, dt) => place(p, dt, false),
  low: opt.detail === '4' || touch,
});
if (!still.poor) sky.warmLater().catch(() => {});
// A flight picked before the page was loaded again for this front: the menu and its world are left out, and everything is laid out for that flight
const bound =
  ABROAD &&
  GO &&
  (FLIGHT === 'free'
    ? new Free(opt.mine)
    : VERDUN
      ? null
      : SOMME
        ? ON_SOMME[FLIGHT] && somme(FLIGHT)
        : FLIGHTS[FLIGHT] && flanders(FLIGHT));
// Its aircraft are built before the land, so that the graphics card makes their programs beside that work and not after it
if (bound && !still.poor) {
  const types = new Map(bound.b.planes.map(p => [p.type + (p.livery || ''), p]));
  for (const { type, livery } of types.values()) {
    const a = { type, livery: livery || '' },
      m = body(a);
    seat(a);
    m.used = m.group.visible = false;
    await breath();
  }
  sky.warmLater().catch(() => {});
}
await stream.settle(...(bound ? heart(bound) : [0, 0]), 900);
while (!land.refit(stream.stats.made, 25)) await breath();
new ResizeObserver(size).observe($('view'));
const parked = bound || new Free(opt.mine),
  { home } = parked,
  waits = [];
await unhurried(land.laying(...heart(parked)));
await breath();
if (bound) {
  run = bound;
  me = run.me;
} else {
  behind = still.poor ? 0 : 1; // the programs are waited for below, with the menu already there to read
  menu();
  behind = 0;
}
await breath();
tellCard();
desk.draw();
// The aircraft you are likely to take next is built now, cockpit and all, and the graphics card gets its programs while the menu shows. Otherwise the first fight starts with a stop.
// Built before the menu appears, because it holds the picture up for a tenth of a second
if (!still.poor && !bound) {
  for (const type of new Set([opt.mine, rideNow(camp())])) {
    const a = { type, livery: '' },
      m = body(a);
    seat(a);
    m.used = m.group.visible = false;
    await breath();
  }
  // and the field you would start from, with its men
  fields.near(...home);
  await breath();
  waits.push(fields.manned(...home).then(() => sky.warmLater()));
  mix(sky.renderer);
}
opened();
if (!still.poor) {
  // not for longer than 20 seconds, and not once a flight has been chosen: that waits for its own
  let look;
  const chosen = new Promise(r => (look = setInterval(() => behind && r(), 50)));
  await Promise.race([Promise.all([primed, ...waits, sky.warmLater()]), chosen, new Promise(r => setTimeout(r, 20000))]).catch(() => {});
  clearInterval(look);
  // the pictures go to the graphics card after its programs are done; while it builds those, each picture has to wait for them
  if (!behind) await present();
  if (!behind) await sky.pictures(() => behind);
  if (mode === 'menu' && !behind) sky.warm(wounds?.warm);
}
document.body.classList.add('ready');
primeMarks();
setTimeout(() => sound.prepare(), 300);
setTimeout(() => mode === 'menu' && !behind && early(), 4000);
requestAnimationFrame(frame);
// Test aid: sets off one effect beside the enemy aircraft, lets it develop, and returns the picture
function showEffect(what) {
  paused = true;
  fx.clear();
  const a = run.b.planes.find(p => p !== me),
    h = ground(1200, 1500),
    low = what === 'crash' || what === 'pyre';
  a.crashed = low;
  a.landed = false;
  a.dead = false;
  a.pos = [1200, 1500, -(low ? h + 1 : h + 420)];
  a.v = low ? [0, 0, 0] : [44, 0, 6];
  a.fire = what === 'fire' ? 1 : 0;
  a.trail = null;
  a.burns = true;
  a.fell = 0;
  const c = P3(a.pos),
    step = 1 / 40;
  me.look3d.group.visible = false;
  if (what === 'crash') {
    a.was = [30, 0, 30];
    fx.crash(c, P3(a.was), true);
  }
  if (what === 'shell') for (let i = 0; i < 3; i++) fx.shell(c.clone().add(new THREE.Vector3(-16 + i * 17, i * 5 - 4, i * 9)), i !== 1);
  const n = { fire: 100, shell: 22, crash: 26, pyre: 700 }[what];
  for (let i = 0; i < n; i++) {
    if (what === 'fire') a.pos = a.pos.map((k, j) => k + a.v[j] * step);
    place(a, step, false);
    cam.position.copy(P3(a.pos)).add(low ? new THREE.Vector3(17, 6, 24) : new THREE.Vector3(15, 4, 21));
    effects(step);
  }
  cam.up.set(0, 1, 0);
  const at = P3(a.pos);
  cam.lookAt(low ? at.add(new THREE.Vector3(0, what === 'pyre' ? 9 : 4, 0)) : what === 'fire' ? at.add(new THREE.Vector3(0, 0, 9)) : at);
  sun.target.position.copy(P3(a.pos));
  sun.position.copy(P3(a.pos)).addScaledVector(sunDir, 60);
  for (let i = 0; i < 400 && stream.update(-cam.position.z, cam.position.x, cam.position.y, 60); i++);
  sky.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.9);
}
// Test aid: the pilot's view of one aircraft's cockpit. now: anything to set on the aircraft first; down: how far to look down; round: how far to look to the left, both in radians; first: anything else to do to it before the picture
function showSeat(type, now = {}, down = 0.045, round = 0, first = () => {}) {
  start('free', () => new Free(type, true));
  paused = true;
  const a = me;
  Object.assign(a, { pos: [1200, 1500, -900], v: [44, 0, 0], q: [1, 0, 0, 0], rpm: 1200 }, now);
  a.attitude();
  a.speed = now.speed ?? Math.hypot(...a.v);
  place(a, 0, true);
  first(a);
  view = 0;
  for (let i = 0; i < 240; i++) place(a, 1 / 30, true);
  effects(1 / 60);
  headQ.setFromEuler(new THREE.Euler(-down, round, 0, 'YXZ'));
  const g = a.look3d.group;
  g.updateMatrixWorld(true);
  cam.position.copy(a.look3d.eye.clone().applyQuaternion(g.quaternion).add(g.position));
  cam.quaternion.copy(g.quaternion).multiply(headQ);
  cam.fov = 70;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  sun.target.position.copy(g.position);
  sun.position.copy(g.position).addScaledVector(sunDir, 60);
  for (let i = 0; i < 400 && stream.update(-cam.position.z, cam.position.x, cam.position.y, 60); i++);
  sky.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
// Test aid: hurts an aircraft in a chosen way, lets some seconds pass, and photographs it (test/damage.cjs)
function harm({
  type,
  livery = '',
  hits = [],
  engine = 1,
  fire = 0,
  snap = '',
  crash = null,
  over = false,
  flak = false,
  secs = 1,
  from,
  weather = {},
  look: aim = null,
  fov = 42,
}) {
  start('free', () => new Free(type, true));
  sky.weather(weather);
  paused = true;
  if (livery) {
    me.look3d.group.visible = false;
    me.livery = livery;
    body(me);
  }
  const a = me,
    h = ground(1200, 1500),
    R = rng(11),
    step = 1 / 40,
    low = crash || over;
  a.pos = [1200, 1500, -(low ? h + 1 : h + 420)];
  a.v = low ? [0, 0, 0] : [44, 0, 3];
  a.q = euler(0, crash ? -Math.atan2(crash[2], crash[1]) * 0.9 : 0, 0);
  a.attitude();
  a.rpm = low ? 0 : 1150;
  a.throttle = 0.9;
  a.hp.engine = engine;
  a.fire = fire;
  place(a, 0, false);
  const at = [
      [-0.2, 1, 3.6, -0.9],
      [1.2, 0, 0.3, 0],
      [0.3, 0, 0.3, 0],
      [-0.6, 0, 0.2, 0],
      [-3.4, 0, 0.25, 0],
    ],
    news = [];
  hits.forEach((n, z) => {
    for (let i = 0; i < n; i++) {
      const [x, side, y, up] = at[z],
        q = [x + (R() - 0.5) * 1.1, side ? (R() < 0.7 ? 1 : -1) * (0.8 + R() * y) : (R() - 0.5) * y, up + (R() - 0.5) * 0.4];
      news.push({
        kind: 'hit',
        a,
        body: !side,
        zone: ['wing', 'engine', 'tank', 'crew', 'tail'][z],
        path: [
          [q[0] - 2.4, q[1] - 0.6, q[2] - 1.5],
          [q[0] + 2.4, q[1] + 0.6, q[2] + 1.5],
        ],
      });
    }
  });
  if (flak) news.push({ kind: 'torn', a, from: [1, 5, 4] });
  for (const e of news) wounds.apply(a, e, a.v);
  if (snap) {
    a.broken = 1;
    wounds.apply(a, { kind: 'snap', how: snap }, a.v);
  }
  if (crash) {
    a.crashed = true;
    a.was = crash;
    a.burns = !!fire || Math.hypot(...crash) > 38;
    a.fell = 0;
    fx.crash(P3(a.pos), P3([crash[1], crash[0], crash[2]]), a.burns);
    wounds.apply(a, { kind: 'crash', was: [crash[1], crash[0], crash[2]] }, a.v);
  }
  if (over) {
    a.crashed = a.landed = true;
    wounds.apply(a, { kind: 'landed', over }, a.v);
  }
  for (let i = 0; i < secs / step; i++) {
    if (!low) {
      a.pos = a.pos.map((k, j) => k + a.v[j] * step);
      if (a.fire) a.fire += step;
    }
    place(a, step, false);
    effects(step);
  }
  const g = a.look3d.group.position;
  cam.position.copy(g).add(new THREE.Vector3(...from));
  cam.up.set(0, 1, 0);
  cam.fov = fov;
  cam.lookAt(
    aim
      ? g.clone().add(new THREE.Vector3(...aim))
      : low
        ? g.clone().setY(g.y + 0.4)
        : g.clone().add(new THREE.Vector3(0, 0.2, secs > 2 && !hits[0] ? 3 : 0.8)),
  );
  cam.updateProjectionMatrix();
  effects(0.0001);
  sun.target.position.copy(g);
  sun.position.copy(g).addScaledVector(sunDir, 60);
  flash.color.set(0xff9a4a);
  flash.intensity = fx.light(flash);
  for (let i = 0; i < 400 && stream.update(-cam.position.z, cam.position.x, cam.position.y, 60); i++);
  sky.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
// Test aid: photographs an aircraft's guns at work. what: fire, or a moment of the drum change (0 to 1), or a place for the observer to aim, [forward, right, down]
function showGun(type, what, from) {
  start('free', () => new Free(type, true));
  paused = true;
  const a = me,
    seat = !from;
  a.pos = [1200, 1500, -900];
  a.v = [44, 0, 0];
  a.q = [1, 0, 0, 0];
  a.rpm = 1200;
  const at = P3(a.pos);
  view = seat ? 0 : 1;
  if (Array.isArray(what)) {
    const L = Math.hypot(...what);
    a.aim = what.map(k => k / L);
  }
  if (typeof what === 'number') (a.top || a).reload = 5 * (1 - what);
  fx.clear();
  const look = () => {
    if (seat) camera(1);
    else {
      cam.position.copy(at).add(new THREE.Vector3(...from));
      cam.up.set(0, 1, 0);
      cam.fov = 34;
      cam.lookAt(at.clone().add(new THREE.Vector3(0, 0.75, 0)));
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  };
  a.v = [0, 0, 0];
  headQ.identity();
  for (let i = 0; i < 40; i++) {
    look();
    place(a, 1 / 60, seat);
    a.look3d.group.updateMatrixWorld(true);
    if ((what === 'fire' || Array.isArray(what)) && i % 3 === 0) {
      a.rounds--;
      discharge(a, Array.isArray(what));
      if (a.top) discharge(a, false, true);
    }
    effects(1 / 60);
  }
  if (what === 'fire') {
    a.rounds--;
    discharge(a);
    if (a.top) discharge(a, false, true);
    place(a, 0.001, seat);
    a.flash = 0.03;
  }
  sun.target.position.copy(at);
  sun.position.copy(at).addScaledVector(sunDir, 60);
  if (what === 'fire') flash.intensity = lit(a);
  for (let i = 0; i < 400 && stream.update(-cam.position.z, cam.position.x, cam.position.y, 60); i++);
  sky.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
// Test aid: one still picture from a chosen place. at: [north, east, height above sea], bearing and pitch in degrees, weather as in sky.js, near: put an aircraft this many metres ahead
async function look({
  at,
  date,
  war: secs = 40,
  bearing = 90,
  pitch = -8,
  weather = {},
  near = 0,
  type = 'albatros_d3',
  livery = '',
  turn = 90,
  bank = 0,
  drops = 0,
}) {
  start('free', () => new Free(type, true));
  paused = true;
  if (livery) {
    me.look3d.group.visible = false;
    me.livery = livery;
    body(me);
  }
  wet.begin(sky.weather(weather), cam);
  land.focus(at[0], at[1]);
  const b = (bearing * Math.PI) / 180,
    q = (pitch * Math.PI) / 180,
    d = [Math.cos(b) * Math.cos(q), Math.sin(b) * Math.cos(q), -Math.sin(q)];
  me.pos = near ? [at[0] + d[0] * near, at[1] + d[1] * near, -at[2] + d[2] * near] : [at[0] - 60, at[1], -at[2] - 30];
  const h = ((bearing + turn) * Math.PI) / 360,
    k = (bank * Math.PI) / 360;
  me.q = [Math.cos(h) * Math.cos(k), Math.cos(h) * Math.sin(k), Math.sin(h) * Math.sin(k), Math.sin(h) * Math.cos(k)];
  me.v = [0, 0, 0];
  await stream.settle(at[0], at[1], at[2], 90000);
  land.refit(stream.stats.made, 1e4);
  land.near(at[0], at[1], stream.stats.made, at[2] - ground(at[0], at[1]), 1e4);
  cam.position.set(at[1], at[2], -at[0]); // before the aircraft, which leaves its guns out when the camera is far away
  place(me, 0.001, false);
  me.look3d.group.visible = near > 0;
  effects(0.001);
  cam.fov = 62;
  cam.position.set(at[1], at[2], -at[0]);
  cam.up.set(0, 1, 0);
  cam.lookAt(at[1] + d[1] * 100, at[2] - d[2] * 100, -at[0] - d[0] * 100);
  cam.updateProjectionMatrix();
  if (date) lines.begin({ def: { date } });
  air.wind = [0, 5];
  lines.warm(secs, cam, air.wind, dt => {
    traffic.late += dt;
    traffic.update(dt, cam, stream.stats.made);
  });
  sun.target.position.copy(P3(me.pos));
  sun.position.copy(P3(me.pos)).addScaledVector(sunDir, 60);
  for (let i = 0; i < 400 && stream.update(at[0], at[1], at[2], 60); i++);
  for (let i = 0; i < 4; i++) {
    traffic.laid = null;
    traffic.update(0, cam, stream.stats.made);
  }
  sky.fresh = 1;
  {
    const v = near ? 42 / 60 : 0.02;
    wet.eye.copy(cam.position).sub(new THREE.Vector3(d[1], -d[2], -d[0]).multiplyScalar(v));
    wet.step(1 / 60, cam, [0, sky.W.wind], renderer.domElement.height, false, 42, null, 0);
    wet.drops = wet.glass.uniforms.much.value = drops;
  }
  for (let i = 0; i < 12; i++) sky.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
}
window.atl = {
  voice,
  openShop,
  shopFrame,
  walkOut: o => walkOut(o),
  footFrame,
  get foot() {
    return foot;
  },
  get shop() {
    return shop;
  },
  locker,
  look,
  desk,
  built: plan => go('quick', () => new Fight(plan)),
  arcade,
  friend,
  get traffic() {
    return traffic;
  },
  get lines() {
    return lines;
  },
  get fields() {
    return fields;
  },
  honour,
  camp,
  sound,
  music,
  get shown() {
    return shown;
  },
  awardFrame,
  rehearsal,
  cinema,
  film: filmed,
  project,
  sceneDue,
  set hold(v) {
    paused = v;
  },
  harm,
  get wounds() {
    return wounds;
  },
  play: (secs, dt = 1 / 30) => {
    for (let t = 0; t < secs && !run.ended && !run.done; t += dt) {
      tick(dt);
      for (const a of run.b.planes) place(a, dt, false);
      effects(dt);
    }
  },
  sky,
  cam,
  seat: showSeat,
  get land() {
    return land;
  },
  get stream() {
    return stream;
  },
  gun: showGun,
  get run() {
    return run;
  },
  get me() {
    return me;
  },
  get foe() {
    return foe;
  },
  get canopies() {
    return canopies;
  },
  get signals() {
    return signals;
  },
  get lights() {
    return lights;
  },
  set view(v) {
    view = v;
  },
  get war() {
    return war;
  },
  office,
  log,
  dark,
  album,
  expose,
  noted,
  get shots() {
    return shots;
  },
  set war(v) {
    war = v;
    save();
  },
  brief,
  debrief,
  ending,
  opt,
  Pilot,
  raid: id => {
    tale = id;
    go('famous', () => new Raid(id));
    paused = true;
  },
  sortie: id => {
    tale = id;
    go('famous', () => new Sortie(id));
    paused = true;
  },
  get second() {
    return second;
  },
  hud: () => hud(0),
  finish: () => finish(),
  seatNow: () => {
    view = 0;
    second.hide(second.manned);
    place(me, 0.001, seated());
    for (let i = 0; i < 40; i++) camera(0.1);
  },
  get giants() {
    return giants;
  },
  west,
  skip: (secs, hand = () => {}) => {
    const m = mode;
    for (let i = 0; i < secs / DT && !run.done; i++) {
      hand(me, DT);
      mode = 'menu';
      tick(DT);
      mode = m;
    }
  },
  show: showEffect,
  rate,
  watch,
  seek,
  follow,
  orbit,
  reel,
  rig,
  camera9,
  get tape() {
    return tape;
  },
  fly: (d, w = {}) => start('mission', () => new Mission(d, Math.random, w, false, 1, camp())),
}; // for tests and for Claude Code
if (!document.querySelector('[data-page=raids]').hidden) raidsAhead();
