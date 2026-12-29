// Weather and the hour of the day: what the sky is doing, and what that does to aircraft and to the men looking for each other. No graphics: Node can run it.
// A mission says { hour, weather, date, time, moon, moonAt, cloud, sky, haze, grey, wind }; conditions() turns that into numbers that sky.js, wet.js and the fight share.
// ESTIMATES: how far a man sees an aircraft at night or in rain, how fast ice builds and what it costs, and how often a wet magneto misses. No measurement of these machines has been used.
import { clamp } from './sim.js';
import { TURN } from './region.js';

const R = Math.PI / 180, ARRAS = { lat: 50.29 * R, lon: 2.78 };
// cover: 0 to 1, over 1 for an unbroken layer. base: height of the cloud's foot in metres. deep: how thick the layer is. mist: 0 to 15, fog lying on the ground, up to 20 + 12.5 x mist metres above the sea.
// gloom: how dark the day is, 1 for a bright one. rain, snow: how hard it falls. lying: snow on the ground. temp: at the ground, degrees. rough: how much the air is thrown about, 1 is an ordinary day
export const WEATHERS = {
  clear:    { name: 'Clear', cover: .25, haze: 1, grey: 0, rough: 1, temp: 9, wind: 5 },
  cloud:    { name: 'Broken cloud', cover: .55, haze: 1, grey: 0, rough: 1.15, temp: 8, wind: 7 },
  overcast: { name: 'Overcast', cover: 1.15, haze: 2, grey: .8, base: 950, deep: 520, gloom: .82, rough: 1.1, temp: 6, wind: 8 },
  rain:     { name: 'Rain', cover: 1.3, haze: 7, grey: .95, base: 720, deep: 900, rain: .65, wet: 1, gloom: .72, rough: 1.5, temp: 6, wind: 10 },
  storm:    { name: 'Thunderstorm', cover: 1.05, haze: 6, grey: .9, base: 800, deep: 2300, rain: 1, wet: 1, gloom: .5, rough: 2.8, temp: 11, wind: 14, bolts: 1 },
  snow:     { name: 'Snow', cover: 1.3, haze: 11, grey: .85, base: 620, deep: 800, snow: .8, lying: .85, gloom: .78, rough: 1.4, temp: -1, wind: 11 },
  mist:     { name: 'Morning mist', cover: .2, haze: 2.6, grey: .05, mist: 8, rough: .3, temp: 4, wind: 1 },
  fog:      { name: 'Fog', cover: .15, haze: 3, grey: .1, mist: 12, rough: .15, temp: 3, wind: 0 },
};
// Bearing in turns from north, and height in radians, of the sun over Arras in April at the hours a mission may name. Below the horizon it still lights the sky
export const HOURS = {
  dawn: { name: 'First light', sun: [.2, -.065] }, early: { name: 'Early morning', sun: [.262, .24] }, morning: { name: 'Morning', sun: [.32, .5] }, noon: { name: 'Noon', sun: [.5, .87] },
  evening: { name: 'Evening', sun: [.765, .2] }, dusk: { name: 'Dusk', sun: [.795, -.06] }, night: { name: 'Night', sun: [0, -.5] },
};
const CLOCK = { dawn: 4.6, early: 7, morning: 9, noon: 12, evening: 17.5, dusk: 19.2, night: 22.5 };

// ---------- the real sky over Arras ----------
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
// Days since noon on 1 January 2000, from '7 April 1917' or '1917-04-07' and hours in Greenwich time. Null if the date cannot be read
export function moment(date = '', hours = 12) {
  let y, m, d, q = /(\d{4})-(\d\d)-(\d\d)/.exec(date); if (q) [, y, m, d] = q.map(Number); else if ((q = /(\d{1,2}) (\w+) (\d{4})/.exec(date))) { d = +q[1]; m = MONTHS.indexOf(q[2].toLowerCase()) + 1; y = +q[3]; }
  return y && m ? Date.UTC(y, m - 1, d) / 864e5 - 10957.5 + hours / 24 : null;
}
// Sun and moon by the short series in Meeus, Astronomical Algorithms: good to about a third of a degree, less than the moon's own width
export function heavens(T) {
  const s = x => Math.sin(x * R), c = x => Math.cos(x * R), g = 357.529 + .98560028 * T, sunL = 280.459 + .98564736 * T + 1.915 * s(g) + .02 * s(2 * g), tilt = 23.439 - 3.6e-7 * T;
  const L = 218.316 + 13.176396 * T, M = 134.963 + 13.064993 * T, F = 93.272 + 13.22935 * T, D = 297.85 + 12.190749 * T;
  const lon = L + 6.289 * s(M) + 1.274 * s(2 * D - M) + .658 * s(2 * D) + .214 * s(2 * M) - .186 * s(g) - .114 * s(2 * F), lat = 5.128 * s(F) + .281 * s(M + F) + .278 * s(M - F) + .173 * s(2 * D - F);
  const star = (280.46062 + 360.98564737 * T + ARRAS.lon) * R;                                 // the sky's own clock: which stars stand in the south
  const place = (l, b, near = 0) => { const x = c(l) * c(b), y = c(tilt) * s(l) * c(b) - s(tilt) * s(b), z = s(tilt) * s(l) * c(b) + c(tilt) * s(b), H = star - Math.atan2(y, x), h = Math.asin(Math.sin(ARRAS.lat) * z + Math.cos(ARRAS.lat) * Math.sqrt(1 - z * z) * Math.cos(H)); const az = Math.atan2(-Math.sin(H) * Math.sqrt(1 - z * z), z * Math.cos(ARRAS.lat) - Math.sqrt(1 - z * z) * Math.cos(H) * Math.sin(ARRAS.lat)); return [((az / R / 360) % 1 + 1) % 1, h - near * Math.cos(h)]; };
  return { sun: place(sunL, 0), moon: place(lon, lat, .0166), lit: (1 - c(lat) * c(lon - sunL)) / 2, waxing: s(lon - sunL) > 0, star };
}

export function conditions(d = {}) {
  if (d.settled) return d; const kind = WEATHERS[d.weather] ? d.weather : { clear: 'clear', cloud: 'cloud', grey: 'cloud' }[d.sky] || 'plain', P = WEATHERS[kind] || { cover: .45, haze: 1, grey: 0, rough: 1, temp: 8 };
  const hour = HOURS[d.hour] ? d.hour : 'morning', clock = d.time ? +d.time.split(':')[0] + +d.time.split(':')[1] / 60 : CLOCK[hour], when = moment(d.date, clock), real = heavens(when ?? moment('1917-04-07', clock));
  let sun = d.time && when !== null ? real.sun : HOURS[hour].sun, moon = d.moon ?? (when !== null ? real.lit : .92), moonAt = d.moonAt ? [((d.moonAt[0] / 360) % 1 + 1) % 1, d.moonAt[1] * R] : d.moon === undefined && when !== null ? real.moon : [.43, .62];
  // night is 0 while the sun is up, about a third at sunset's end and 1 when the last of its light has gone, 12 degrees down
  const down = clamp(-sun[1] / (12 * R), 0, 1), night = sun[1] >= 0 ? 0 : down, up = clamp((moonAt[1] + .01) / .16, 0, 1), light = night >= .95 ? moon ** 1.6 * up : 0;
  const W = {
    settled: true, kind, name: P.name || '', hour, clock, sun, night, moon, moonAt, waxing: d.moonAt || d.moon !== undefined ? true : real.waxing, moonlight: light, star: real.star,
    cover: d.cover ?? d.cloud ?? (P.name ? P.cover : { grey: .8 }[d.sky] ?? .42), haze: d.haze ?? P.haze, grey: d.grey ?? P.grey, base: d.base ?? P.base ?? 0, deep: d.deep ?? P.deep ?? 0, mist: P.mist || 0, lid: 40 + 8 * (P.mist || 0),
    rain: P.rain || 0, snow: P.snow || 0, lying: d.lying ?? P.lying ?? 0, wet: P.wet || 0, bolts: P.bolts || 0, temp: (P.temp ?? 8) - (night > .5 ? 4 : 0), rough: P.rough, gloom: P.gloom || 1, wind: d.wind ?? P.wind ?? 0,
  };
  if (TURN) { const map = ([a, h]) => [(a + TURN / (2 * Math.PI)) % 1, h]; W.sun = map(sun); W.moonAt = map(moonAt); }          // where up on the map is not north
  if (d.sky === 'grey') W.cover = d.cloud ?? .8; W.foot = W.base || 1650 + W.grey * 60; W.top = W.foot + (W.deep || 750 + Math.min(W.cover, 1) * 700 - W.grey * 60);
  // How far a man picks out an aircraft that shows no light. By day the haze decides; at night the moon does, and even a full one gives only a few hundred metres
  W.day = Math.min(2.4e4, 23000 / W.haze); const dark = 110 + 420 * light; W.sees = night < .05 ? W.day : Math.min(W.day, dark + (6000 - dark) * (1 - Math.min(1, night / .7)) ** 2);
  return W;
}

// ---------- the clouds, as the pilots see them ----------
// The same noise as sky.js makes on the graphics card, worked out here once, so that the cloud you hide in is the cloud that hides you
let maps = null; const N = 96;
function sheets() {
  if (maps) return maps; const f = x => x - Math.floor(x), h3 = (x, y, z, n) => { x = f((((x % n) + n) % n) * .1031); y = f((((y % n) + n) % n) * .103); z = f((((z % n) + n) % n) * .0973); const d = x * (y + 33.33) + y * (x + 33.33) + z * (z + 33.33); x += d; y += d; z += d; return [f((x + y) * z), f((x + x) * y), f((y + x) * x)]; };
  const table = {}, at = (i, j, k, n) => table[n][((i % n) + n) % n + n * (((j % n) + n) % n + n * (((k % n) + n) % n))];
  const grad = (X, Y, Z, n) => { X *= n; Y *= n; Z *= n; const i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), a = X - i, b = Y - j, c = Z - k, s = t => t * t * t * (t * (t * 6 - 15) + 10), u = s(a), v = s(b), w = s(c); let r = 0; for (let q = 0; q < 8; q++) { const x = q & 1, y = q >> 1 & 1, z = q >> 2, g = at(i + x, j + y, k + z, n); r += (x ? u : 1 - u) * (y ? v : 1 - v) * (z ? w : 1 - w) * ((g[0] * 2 - 1) * (a - x) + (g[1] * 2 - 1) * (b - y) + (g[2] * 2 - 1) * (c - z)); } return r; };
  for (const n of [4, 8, 16, 32]) { const T = table[n] = []; for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) T.push(h3(i + 7, j + 7, k + 7, n)); }
  const layer = z => { const m = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let g = 0, k = 1; for (let o = 0; o < 4; o++) { g += grad((x + .5) / N, (y + .5) / N, z, 4 * 2 ** o) * k; k *= .5; } m[y * N + x] = clamp(g * .75 + .5, 0, 1); } return m; };
  const cut = z => { const q = z * N - .5, i = Math.floor(q), k = q - i, a = layer((i + .5) / N), b = layer((i + 1.5) / N); return a.map((v, o) => v + (b[o] - v) * k); }; return maps = [cut(.31), cut(.77)];
}
const read = (m, x, y) => { x = x * N - .5; y = y * N - .5; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, w = k => ((k % N) + N) % N, q = (p, r) => m[w(r) * N + w(p)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };

// How thick the cloud is overhead at a place, 0 to 1. Must match amount() in sky.js
export function overhead(n, e, cover, drift) { const [a, b] = sheets(), x = e + drift[0], z = -n + drift[1], q = read(a, x / 21000, z / 21000) * .55 + read(b, x / 7300, z / 7300) * .45 - (.68 - .36 * cover), k = clamp(q / .16, 0, 1), s = clamp((cover - 1.05) / .1, 0, 1); return Math.max(k * k * (3 - 2 * k), s * s * (3 - 2 * s) * .75); }

export class Weather {
  constructor(def = {}) { this.now = conditions(def); this.drift = [0, 0]; this.t = 0; this.seen = new Map(); this.bolt = null; this.next = 6; }
  amount(n, e) { return overhead(n, e, this.now.cover, this.drift); }
  // How deep in cloud a point is, 0 in the clear
  cloud(p) { const W = this.now, h = (-p[2] - W.foot) / (W.top - W.foot); if (h <= 0 || h >= 1) return 0; const c = this.amount(p[0], p[1]), top = c * .8; return h < top ? c * clamp(h / .06, 0, 1) * clamp((top - h) / .15, 0, 1) : 0; }
  // The air between two points: 1 is clear, 0 is a wall of cloud or fog
  through(a, b) {
    const W = this.now, za = -a[2], zb = -b[2], L = Math.hypot(b[0] - a[0], b[1] - a[1], zb - za); let od = 0;
    if (Math.max(za, zb) > W.foot && Math.min(za, zb) < W.top) for (let i = 0; i < 8; i++) { const k = (i + .5) / 8; od += this.cloud(a.map((v, j) => v + (b[j] - v) * k)) * L / 8 / 40; }
    if (W.mist && Math.min(za, zb) < W.lid + 60) od += L * fogged(W, za, zb); return Math.exp(-od);
  }
  // Can the man in a see p? Remembered for a moment, so nobody forgets an enemy who passed behind a wisp
  sight(a, p) {
    let m = this.seen.get(a); if (!m) this.seen.set(a, m = new Map()); let s = m.get(p); if (!s) m.set(p, s = { at: -9, last: -9, yes: false }); if (this.t - s.at < .4) return s.yes; s.at = this.t;
    const W = this.now, R = Math.hypot(a.pos[0] - p.pos[0], a.pos[1] - p.pos[1], a.pos[2] - p.pos[2]), glow = p.lit || (p.fire || p.burns ? 1 : p.trigger ? .5 : 0), far = W.sees + (W.day - W.sees) * clamp(glow, 0, 1);
    if (R < far && this.through(a.pos, p.pos) > .06) { s.last = this.t; s.where = R < 1500 ? [...p.pos] : null; } return s.yes = this.t - s.last < 2.5;
  }
  // Where a pilot who has lost his man goes to look: the last place where someone close by went out of sight, for half a minute
  lost(a) { const m = this.seen.get(a); if (!m) return null; let best = null; for (const s of m.values()) if (!s.yes && s.where && this.t - s.last < 30 && (!best || s.last > best.last)) best = s; return best?.where || null; }
  // A gunner on the ground needs to see what he is shooting at
  spotted(p) { const W = this.now; if (W.night > .5 && !(p.lit > .2)) return -p.pos[2] < W.sees * 2; return this.through([p.pos[0], p.pos[1] + 900, -90], p.pos) > .1; }
  step(dt, planes, rand = Math.random) {
    const W = this.now; this.t += dt; this.drift[0] -= dt * 6;
    if (W.bolts && (this.next -= dt) < 0) { this.next = 4 + rand() * 13; const m = planes[0]?.pos || [0, 0, 0], q = rand() * 6.283, r = 1800 + rand() * 7000; this.bolt = { at: [m[0] + Math.cos(q) * r, m[1] + Math.sin(q) * r, -(W.foot + 300)], t: this.t, far: r, seed: rand() }; }
    if (!W.rain && !W.snow && W.foot + 1e3 * (W.temp / 6.5) > W.top + 3e3 && !W.bolts) { for (const a of planes) a.shaken = 1; return; }
    for (const a of planes) this.touch(a, dt, rand);
  }
  // What the weather does to one aircraft
  touch(a, dt, rand) {
    if (a.crashed) return; const W = this.now, h = -a.pos[2], T = W.temp - .0065 * h, c = this.cloud(a.pos), under = h < W.foot + 200, snow = under ? W.snow : 0, rain = under ? W.rain : 0;
    a.shaken = 1 + 1.4 * c; a.inCloud = c; a.soaked = rain;
    // ice: water drops colder than freezing turn to ice on wires and wings; wet snow sticks near nought. It melts again lower down
    const grow = (T < 0 && T > -14 ? c * .009 : 0) + (snow && T > -5 && T < 1.5 ? snow * .0035 : 0); a.ice = clamp((a.ice || 0) + (grow - (T > 1 ? .02 * Math.min(T, 5) : grow ? 0 : .0015)) * dt, 0, 1);
    // a wet magneto misses for a second or so, then picks up
    if (a.cough > 0) a.cough -= dt; else if (rain > .3 && rand() < rain * dt / 45) a.cough = .4 + rand() * .9;
    a.choke = (1 - .28 * a.ice) * (a.cough > 0 ? .3 : 1);
  }
}
// Fog as a layer with a soft lid: the same sum as clear() in sky.js, for metres of path between two heights
export function fogged(W, a, b) { const s = 12, F = y => { const x = -(y - W.lid) / s; return s * (x > 30 ? x : Math.log1p(Math.exp(x))); }, thick = 3.5e-4 * 2 ** (W.mist * .42); return thick * (Math.abs(b - a) < 2 ? 1 / (1 + Math.exp(clamp((a - W.lid) / s, -30, 30))) : (F(Math.min(a, b)) - F(Math.max(a, b))) / Math.abs(b - a)); }
