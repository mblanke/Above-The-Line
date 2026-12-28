// Every sound effect in the game, worked out from how the thing makes its noise. No recordings, no graphics and no browser here, so Node can test it.
// Each function returns samples between -1 and 1. Loops join end to start without a click.
const TAU = Math.PI * 2;
export const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// The engines. n cylinders; pipe: length of the exhaust run in metres (0: bare ports); open: how sharp each exhaust is; clatter: valve gear; blades on the propeller.
// Cylinders and layout are published (Models/ENGINES.md). Firing orders for the Mercedes, Benz, Beardmore, V8s and V12s are the usual ones for the layout.
// Pipe lengths, sharpness and clatter are ESTIMATES.
export const ENGINES = {
  rhone:   { n: 9, spins: true, pipe: 0, open: 1, clatter: .5, blades: 2, body: 210 },
  clerget: { n: 9, spins: true, pipe: 0, open: .85, clatter: .6, blades: 2, body: 180 },
  gnome:   { n: 9, spins: true, pipe: 0, open: 1.25, clatter: .35, blades: 2, body: 240 },
  mercedes:{ n: 6, pipe: 1.3, open: .45, clatter: .75, blades: 2, body: 105 },
  benz:    { n: 6, pipe: 1.0, open: .55, clatter: .7, blades: 2, body: 98 },
  beardmore:{ n: 6, pipe: .9, open: .6, clatter: .6, blades: 2, body: 100 },
  hispano: { n: 8, pipe: 1.7, open: .5, clatter: .3, blades: 2, body: 125, banks: [0, 1, 0, 0, 1, 0, 1, 1] },
  raf8:    { n: 8, pipe: 2.1, open: .7, clatter: .9, blades: 4, body: 120, banks: [0, 1, 0, 0, 1, 0, 1, 1] },
  raf12:   { n: 12, pipe: 1.9, open: .65, clatter: .9, blades: 4, body: 130, banks: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1] },
  renault: { n: 12, pipe: 2.0, open: .7, clatter: .7, blades: 2, body: 115, banks: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1] },
  falcon:  { n: 12, pipe: 1.0, open: .5, clatter: .4, blades: 2, body: 140, banks: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1] },
};
const POWERED = { sopwith_baby: 'clerget', albatros_w4: 'mercedes', brandenburg_w12: 'mercedes', short_184: 'falcon', nieuport: 'rhone', nieuport11: 'rhone', nieuport_fr: 'rhone', morane: 'rhone', fokker_e3: 'gnome', fokker_e1: 'gnome', fokker_e4: 'gnome', bristol_scout: 'rhone', morane_l: 'rhone', fb5: 'gnome', halberstadt: 'mercedes', albatros_c1: 'benz', roland: 'mercedes', dr1: 'rhone', camel: 'clerget', strutter: 'clerget', triplane: 'clerget', dh2: 'gnome', dfw: 'benz', fe2b: 'beardmore', spad: 'hispano', se5a: 'hispano', be2c: 'raf8', be2c_bomb: 'raf8', re8: 'raf12', bristol: 'falcon', dh5: 'rhone', nieuport28: 'gnome', spad13: 'hispano', fk8: 'beardmore', dh9: 'beardmore', breguet: 'renault', farman: 'raf8', caudron_r4: 'renault', aviatik: 'mercedes', fokker_d2: 'gnome', fokker_d3: 'gnome', morane_n: 'rhone', morane_bb: 'rhone' };
// An aircraft added later still gets an engine of the right sort
export const engineOf = (type, spins) => POWERED[type] || (spins ? 'clerget' : 'mercedes');
export const BANDS = [380, 600, 900, 1250, 1650];                              // each loop is made at one of these speeds, so the pipes keep their own note while the engine changes speed
export const firing = (kind, rpm) => ENGINES[kind].n / 2 * rpm / 60;            // exhausts a second: a four-stroke cylinder fires every second turn

const level = (d, rms) => { let s = 0; for (const v of d) s += v * v; const k = rms / (Math.sqrt(s / d.length) || 1); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k * 1.15) / 1.15; return d; };
// Two-pole filters. A loop goes round twice, so the end already rings into the start
function filter(d, rate, type, f, q, loop = false) {
  const w = TAU * Math.min(f, rate * .45) / rate, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al; let b0, b1, b2; if (type === 'low') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === 'high') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; } else { b0 = al; b1 = 0; b2 = -al; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const o = new Float32Array(d.length); for (let r = loop ? 0 : 1; r < 2; r++) for (let i = 0; i < d.length; i++) { const x = d[i], y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o;
}
const mix = (d, e, k) => { for (let i = 0; i < d.length; i++) d[i] += e[i] * k; return d; };

export function engine(rate, kind, rpm, seconds = 2.4) {
  const E = ENGINES[kind], r = dice(17 + E.n * 31 + kind.length * 7 + rpm), cycle = 120 / rpm, cycles = Math.max(4, Math.round(seconds / cycle)), N = Math.round(cycles * cycle * rate), gas = [new Float32Array(N), new Float32Array(N)], tick = new Float32Array(N), slow = Math.max(0, 1 - rpm / 900);
  const own = Array.from({ length: E.n }, () => .84 + r() * .32), late = Array.from({ length: E.n }, () => (r() - .5) * .035);
  for (let c = 0; c < cycles; c++) for (let i = 0; i < E.n; i++) {
    const at = (c + (i + late[i] + (r() - .5) * (.02 + .05 * slow)) / E.n) / cycles * N, miss = r() < .1 * slow ? .2 : 1, d = gas[E.banks?.[i] || 0];
    // A spinning cylinder throws its exhaust toward you, then away, once a turn
    const turn = E.spins ? .72 + .28 * Math.cos(TAU * (2 * i / E.n)) : 1, a = own[i] * miss * turn * (.86 + r() * .28), rise = rate * .0007 / E.open, fall = rate * (.0032 + .0022 * (1 - E.open * .6)), len = Math.round(fall * 9); let lp = 0;
    for (let k = 0; k < len; k++) { const e = (1 - Math.exp(-k / rise)) * Math.exp(-k / fall), back = .42 * Math.exp(-(((k - fall * 3.2) / (fall * 1.4)) ** 2)); lp += ((r() * 2 - 1) - lp) * (.25 + .3 * Math.min(1, E.open)); d[(Math.round(at) + k) % N] += a * (e - back + lp * e * (.55 + .6 * E.open)); }
    for (const [off, v] of [[.31, 1], [.74, .7]]) { const t = Math.round((c + ((i + off + (r() - .5) * .04) / E.n)) / cycles * N), L = rate * .004; for (let k = 0; k < L; k++) tick[(t + k + N) % N] += (r() * 2 - 1) * Math.exp(-k / (rate * .0007)) * v * (.7 + r() * .6); }
  }
  // The exhaust run: open at one end, so the pulse comes back upside down and softer. Hot gas carries sound at about 500 m/s
  const out = new Float32Array(N); gas.forEach((d, b) => { if (!E.pipe) return mix(out, d, 1); const D = Math.max(2, Math.round(2 * E.pipe * (b ? 1.07 : 1) / 500 * rate)), y = new Float32Array(N); let lp = 0; for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { lp += (y[(i - D + N) % N] - lp) * .45; y[i] = d[i] - lp * .62; } mix(out, y, E.banks ? .75 : 1); });
  const o = mix(new Float32Array(N), out, 1); mix(o, filter(out, rate, 'band', E.body, 1.6, true), 1); mix(o, filter(out, rate, 'band', E.body * 2.7, 1.3, true), 1.7); mix(o, filter(out, rate, 'band', E.body * 6.5, 1, true), 2); mix(o, filter(tick, rate, 'band', E.spins ? 2600 : 3300, 1.1, true), .55 * E.clatter);
  // The propeller: a thud of air each time a blade passes, with a rush behind it
  const beats = cycles * 2 * E.blades, rush = new Float32Array(N); for (let i = 0; i < N; i++) { const p = (i / N * beats) % 1, e = Math.exp(-(((p - .5) / .16) ** 2)); rush[i] = (r() * 2 - 1) * (.25 + e); o[i] += .16 * Math.sin(TAU * p) * Math.min(1, rpm / 1100); } mix(o, filter(rush, rate, 'band', 520, .7, true), .75 * Math.min(1, rpm / 1200));
  // Little below 70 Hz: few loudspeakers can play it, and it would only make the rest quieter
  return level(filter(filter(o, rate, 'high', 72, .8, true), rate, 'high', 45, .7, true), .22);
}

// ---------- things that go on and on ----------
// Noise that swells and dies in gusts, joined end to start
function gusts(rate, secs, per, r, shape) { const N = Math.round(rate * secs), d = new Float32Array(N), n = Math.round(secs * per), a = Array.from({ length: n }, () => shape(r())); for (let i = 0; i < N; i++) { const x = i / N * n, k = Math.floor(x), f = (1 - Math.cos((x - k) * Math.PI)) / 2; d[i] = (r() * 2 - 1) * (a[k] * (1 - f) + a[(k + 1) % n] * f); } return d; }
export const wind = (rate, seed = 3) => { const d = gusts(rate, 5, 3, dice(seed), v => .65 + .5 * v); return level(mix(filter(d, rate, 'low', 700, .6, true), d, .5), .2); };
export const buffet = rate => level(filter(gusts(rate, 3, 22, dice(5), v => v * v * 1.6), rate, 'low', 130, .9, true), .28);            // the wing shaking as it stalls
export const flap = rate => level(mix(filter(gusts(rate, 2.5, 34, dice(9), v => v > .5 ? 1.5 : .05), rate, 'band', 520, .8, true), filter(gusts(rate, 2.5, 34, dice(10), v => v > .62 ? 1.4 : 0), rate, 'band', 1900, 1, true), .7), .2);   // loose linen
export const roll = rate => level(mix(filter(gusts(rate, 3, 13, dice(12), v => v ** 3 * 2 + .2), rate, 'low', 170, .8, true), filter(gusts(rate, 3, 27, dice(13), v => v ** 4), rate, 'band', 900, 1.2, true), .5), .22);              // wheels on grass
export function flames(rate) { const r = dice(15), d = filter(gusts(rate, 4, 8, r, v => .5 + v), rate, 'low', 360, .6, true), N = d.length, c = new Float32Array(N); for (let i = 0; i < 90; i++) { const at = r() * N | 0, v = r() ** 2 * 2, L = rate * (.002 + r() * .006); for (let k = 0; k < L * 4; k++) c[(at + k) % N] += (r() * 2 - 1) * v * Math.exp(-k / L); } return level(mix(d, filter(c, rate, 'band', 2100, .8, true), .8), .22); }
// The guns of the front from far off: hundreds a minute, only the lowest part of each reaching you
export function barrage(rate) { const r = dice(21), N = rate * 12, d = new Float32Array(N); for (let i = 0; i < 95; i++) { const at = r() * N | 0, f = 38 + r() * 42, v = .15 + r() ** 3, L = rate * (.12 + r() * .3); let lp = 0; for (let k = 0; k < L * 5; k++) { lp += ((r() * 2 - 1) - lp) * .03; d[(at + k) % N] += v * Math.min(1, k / 240) * Math.exp(-k / L) * (Math.sin(TAU * f * k / rate * (1 - .12 * k / (L * 5))) * .6 + lp * 3); } } return level(filter(d, rate, 'low', 190, .7, true), .16); }

// Waves breaking on a flat beach: each one swells, falls over with a rush, and runs out hissing. Four of them, none alike
export function surf(rate) {
  const r = dice(31), secs = 27, N = rate * secs, d = new Float32Array(N); let at = 0, lp = 0;
  for (const [long, v] of [[6.2, .8], [7.4, 1], [5.8, .65], [7.6, .9]]) { const L = Math.round(long * rate * 1.35), s = Math.round(at * rate); for (let k = 0; k < L; k++) { const t = k / rate, up = Math.min(1, t / 1.9) ** 2.5, e = up * (t < 1.9 ? 1 : Math.exp(-(t - 1.9) / 1.7)), w = r() * 2 - 1; lp += (w - lp) * (.05 + .3 * e); d[(s + k) % N] += v * (lp * 2.2 * e + w * .22 * (t > 1.7 ? Math.min(1, (t - 1.7) / .5) * Math.exp(-(t - 1.7) / 2.2) : 0)); } at += long; }
  return level(mix(d, filter(gusts(rate, secs, 1, dice(33), v => .4 + v), rate, 'low', 420, .6, true), .35), .16);
}
// A skylark, high over the grass: it sings without a pause, short phrases repeated a few times and then dropped for another. The phrases are INVENTED, the pitch (2 to 6 kHz) is the bird's
export function lark(rate) {
  const r = dice(37), N = rate * 11, d = new Float32Array(N); let at = .02;
  while (at < 10.6) { const f = 2600 + r() * 2600, to = f + (r() - .5) * 2200, long = .028 + r() * .055, gap = .012 + r() * .03, times = 2 + (r() * 6 | 0), shake = r() < .4 ? 260 : 0, v = .5 + r() * .5; for (let n = 0; n < times && at < 10.8; n++, at += long + gap) { let ph = 0; put(d, rate, at, long, t => { const k = t / long; ph += TAU * (f + (to - f) * k + shake * Math.sin(TAU * 62 * t)) / rate; return v * Math.sin(Math.PI * k) ** 2 * (Math.sin(ph) + .12 * Math.sin(2 * ph)); }); } at += r() * .07; }
  return level(d, .12);
}
// Men talking in a room, too many at once to make out a word: a buzz for the voice, shaped by the mouth, a syllable at a time
export function murmur(rate) {
  const r = dice(41), N = rate * 13, d = new Float32Array(N);
  for (let m = 0; m < 6; m++) {
    const f0 = 92 + m * 9 + r() * 8, v = .5 + r() * .5, buzz = new Float32Array(N); let at = r() * 2;
    while (at < 12.4) { const words = 5 + (r() * 12 | 0); let lift = 1.12; for (let k = 0; k < words && at < 12.6; k++) { const long = .09 + r() * .13, f = f0 * lift * (.95 + r() * .12), s = .4 + r() * .6; lift -= .02; let ph = 0; put(buzz, rate, at, long, t => { ph = (ph + f / rate) % 1; return s * Math.sin(Math.PI * t / long) * ((1 - ph) ** 3 - .25 + (r() - .5) * .12); }); at += long * (.95 + r() * .3); } at += .5 + r() * 2.6; }
    for (const [a, b, k] of [[430 + r() * 160, 5, 1], [1050 + r() * 500, 6, .5], [2400, 5, .16]]) mix(d, filter(buzz, rate, 'band', a, b), v * k);
  }
  return level(filter(d, rate, 'low', 1900, .6), .13);
}

// ---------- single sounds ----------
// The guns. thud: weight of the report; crack: its edge; works: the noise of the action, ms after the shot. Which is louder than which is an ESTIMATE
export const GUNS = {
  spandau:    { thud: 118, crack: 2500, tail: .045, works: [28, 52], ring: 1750, metal: .5 },
  vickers:    { thud: 128, crack: 2900, tail: .04, works: [26, 58], ring: 2150, metal: .45 },
  lewis:      { thud: 150, crack: 2100, tail: .055, works: [34, 70], ring: 1250, metal: .7 },
  parabellum: { thud: 122, crack: 2700, tail: .038, works: [22, 44], ring: 1950, metal: .35 },
};
const FIXED = { nieuport: 'lewis', nieuport11: 'lewis', dh2: 'lewis', bristol_scout: 'lewis' };
export const gunOf = (ac, swung) => swung ? (ac.side === 'C' ? 'parabellum' : 'lewis') : FIXED[ac.type] || (ac.type === 'se5a' && ac.rounds % 2 ? 'lewis' : ac.side === 'C' || /^(albatros|dr1|dfw|fokker|pfalz)/.test(ac.type) ? 'spandau' : 'vickers');
const put = (d, rate, at, secs, f) => { const s = Math.round(at * rate), L = Math.min(d.length - s, Math.round(secs * rate)); for (let k = 0; k < L; k++) d[s + k] += f(k / rate, k); return d; };
const peak = (d, p = .95) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= p / (m || 1); const F = Math.min(400, d.length); for (let i = 0; i < F; i++) d[d.length - 1 - i] *= i / F; return d; };
// Dull metal: a few partials that are not in tune with one another
const clank = (d, rate, at, f, v, die, r) => { const ph = [1, 1.51, 2.27, 3.16].map(m => [m * (.98 + r() * .04), r() * TAU, 1 / m]); return put(d, rate, at, die * 6, t => v * Math.exp(-t / die) * (ph.reduce((s, [m, p, a]) => s + a * Math.sin(TAU * f * m * t + p), 0) * .45 + (r() * 2 - 1) * Math.exp(-t / .0015))); };
export function shot(rate, gun, n = 0) {
  const G = GUNS[gun], r = dice(101 + n * 13 + gun.length * 5), d = new Float32Array(Math.round(rate * .24)), wob = .95 + r() * .1, noise = put(new Float32Array(d.length), rate, 0, .2, t => (r() * 2 - 1) * Math.exp(-t / G.tail * 2.2) * Math.min(1, t / .0002));
  mix(d, filter(noise, rate, 'low', 1400 * wob, .7), 1.35); mix(d, filter(noise, rate, 'band', G.crack * wob, .8), 1.7); put(d, rate, 0, .16, t => .8 * Math.exp(-t / .028) * Math.sin(TAU * (G.thud * t + 1.1 * (1 - Math.exp(-t / .006))))); put(d, rate, 0, .003, t => (r() * 2 - 1) * (1 - t / .003) * 1.2);
  for (const ms of G.works) clank(d, rate, ms / 1000 + r() * .003, G.ring * (.96 + r() * .08), G.metal * .32, .008, r); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.5); return peak(d);
}
// A bullet going by is faster than sound: a dry snap, then a short tearing hiss
export function crack(rate, n = 0) { const r = dice(211 + n * 17), d = new Float32Array(Math.round(rate * .16)); put(d, rate, 0, .0011, t => Math.cos(Math.PI * t / .0011) * 1.4); const h = put(new Float32Array(d.length), rate, .001, .15, t => (r() * 2 - 1) * Math.exp(-t / .024)); return peak(mix(d, filter(h, rate, 'band', 3600 - n * 300, 1.1), .8)); }
// Archie. A pilot of 1917 wrote it "wouff! wouff!", with "the hs-s-s-s-s of passing fragments" when close (Alan Bott, Cavalry of the Clouds, gutenberg.org/files/31211)
export function shell(rate, n = 0) { const r = dice(307 + n * 19), d = new Float32Array(rate * 1.5), f = 74 - n * 7, w = put(new Float32Array(d.length), rate, 0, 1.4, t => (r() * 2 - 1) * (1 - Math.exp(-t / .004)) * (Math.exp(-t / .09) + .22 * Math.exp(-t / .4))); mix(d, filter(w, rate, 'low', 430, .9), 2.2); mix(d, filter(w, rate, 'band', 900, .6), .5); put(d, rate, 0, 1, t => 1.3 * (1 - Math.exp(-t / .003)) * Math.exp(-t / .13) * Math.sin(TAU * f * t * (1 - .35 * t))); put(d, rate, 0, .004, t => (r() * 2 - 1) * (1 - t / .004)); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.3); return peak(d); }
export function fragments(rate) { const r = dice(401), d = new Float32Array(rate * .8 | 0); for (let i = 0; i < 6; i++) { const at = r() * .3, w = .08 + r() * .2, h = put(new Float32Array(d.length), rate, at, w * 2, t => (r() * 2 - 1) * Math.exp(-(((t - w) / (w * .4)) ** 2))); mix(d, filter(h, rate, 'band', 2600 + r() * 3200, 5), 1); } return peak(d); }
// A round through the aircraft: linen, wood or metal
export function strike(rate, n = 0) { const r = dice(503 + n * 23), d = new Float32Array(rate * .3 | 0), h = put(new Float32Array(d.length), rate, 0, .1, t => (r() * 2 - 1) * Math.exp(-t / .012)); mix(d, filter(h, rate, 'band', [1500, 900, 2400][n % 3], 1), 1.6); put(d, rate, 0, .12, t => .9 * Math.exp(-t / .02) * Math.sin(TAU * [240, 170, 310][n % 3] * t)); if (n % 3 === 2) clank(d, rate, .001, 1900 + r() * 700, .7, .035, r); return peak(d); }
export function smash(rate, size = 1) { const r = dice(601 + size * 7), d = new Float32Array(Math.round(rate * (1 + size))), h = put(new Float32Array(d.length), rate, 0, 1 + size, t => (r() * 2 - 1) * Math.exp(-t / (.16 * size))); if (size > 1) put(d, rate, 0, 1, t => 1.4 * Math.exp(-t / .14) * Math.sin(TAU * 62 * t * (1 - .3 * t))); mix(d, filter(h, rate, 'low', 700, .8), 1.2); for (let i = 0; i < 26 * size; i++) { const at = r() ** 1.6 * (.4 + size * .5), v = .3 + r() * .8, c = put(new Float32Array(Math.round(rate * .09)), rate, 0, .08, t => (r() * 2 - 1) * Math.exp(-t / (.004 + r() * .0005))), g = filter(c, rate, 'band', 700 + r() * 2600, 3), s = Math.round(at * rate); for (let k = 0; k < g.length && s + k < d.length; k++) d[s + k] += g[k] * v * 2.2; if (r() < .22) clank(d, rate, at, 500 + r() * 900, .3 * v, .05, r); } return peak(d); }
// A boot on turf, and on the boards of a hut: a heel, then the sole; the boards give a knock of their own
export function step(rate, n = 0) { const r = dice(1009 + n * 31), d = new Float32Array(rate * .34 | 0); for (const [at, v, q] of [[.004, .8, .035], [.075 + n * .006, .5, .05]]) mix(d, filter(put(new Float32Array(d.length), rate, at, .2, t => (r() * 2 - 1) * Math.exp(-t / q) * v), rate, 'low', 340 + n * 40, .7), 1); mix(d, filter(put(new Float32Array(d.length), rate, .03, .28, t => (r() * 2 - 1) * (r() < .16 ? 1 : .12) * Math.exp(-t / .07)), rate, 'band', 2300, .7), .35); return level(d, .5); }
export function boards(rate, n = 0) { const r = dice(1103 + n * 37), d = new Float32Array(rate * .4 | 0), f = 96 + n * 13; for (const [at, v] of [[.004, 1], [.085 + n * .005, .55]]) { put(d, rate, at, .16, t => (Math.sin(6.283 * f * t) * .8 + Math.sin(6.283 * f * 2.63 * t) * .35) * Math.exp(-t / .032) * v); mix(d, filter(put(new Float32Array(d.length), rate, at, .1, t => (r() * 2 - 1) * Math.exp(-t / .012) * v), rate, 'low', 1500, .7), .7); } return level(d, .5); }
// Two glasses, or a glass set down on wood
export function glass(rate, n = 0) { const r = dice(1201 + n * 41), d = new Float32Array(rate * .5 | 0), f = 2300 + n * 420; for (const [m, a, die] of [[1, 1, .09], [2.32, .5, .05], [4.25, .25, .025]]) { const ph = r() * TAU; put(d, rate, .002, .45, t => a * Math.exp(-t / die) * Math.sin(TAU * f * m * t + ph)); } put(d, rate, .001, .05, t => .7 * Math.exp(-t / .009) * Math.sin(TAU * (190 + n * 30) * t)); return peak(d, .7); }
export function backfire(rate) { const r = dice(701), d = new Float32Array(rate * .3 | 0), h = put(new Float32Array(d.length), rate, 0, .28, t => (r() * 2 - 1) * Math.exp(-t / .03)); mix(d, filter(h, rate, 'low', 1300, .8), 1.6); put(d, rate, 0, .2, t => Math.exp(-t / .035) * Math.sin(TAU * 105 * t)); return peak(d); }
export function creak(rate, n = 0) { const r = dice(801 + n * 29), d = new Float32Array(rate * .55 | 0); let at = .01; while (at < .42) { put(d, rate, at, .02, t => (r() * 2 - 1) * Math.exp(-t / .0012) * (.4 + r() * .1)); at += .007 + .012 * (at / .42) + r() * .004; } return peak(mix(filter(d, rate, 'band', 420 + n * 130, 5), filter(d, rate, 'band', 1150 + n * 210, 7), .7)); }
// Working the cocking handle, or lifting off one drum and seating the next
export function handle(rate, times) { const r = dice(907), d = new Float32Array(Math.round(rate * (times.at(-1)[0] + .3))); for (const [at, f, v] of times) clank(d, rate, at, f, v, .014, r); return peak(d); }
export const COCK = [[.02, 900, .6], [.17, 1300, 1], [.62, 880, .6], [.78, 1350, 1]], DRUM = [[.05, 700, .5], [.4, 520, .9], [1.9, 480, .5], [2.35, 620, 1], [2.6, 950, .6], [3.5, 880, .7], [3.68, 1300, 1]];

// ---------- the list of everything there is to make ----------
// name: [samples a second, one function for each version of it]. LOW is enough for sounds with no edge to them, and four times quicker to make
export const RATE = 48000, LOW = 12000;
const some = (n, f) => Array.from({ length: n }, (_, i) => () => f(i));
export const LIST = {
  wind: [RATE, [() => wind(RATE, 3), () => wind(RATE, 8)]], buffet: [LOW, [() => buffet(LOW)]], flap: [RATE, [() => flap(RATE)]], roll: [LOW, [() => roll(LOW)]], flames: [RATE, [() => flames(RATE)]], barrage: [LOW, [() => barrage(LOW)]], surf: [LOW, [() => surf(LOW)]], murmur: [LOW, [() => murmur(LOW)]], lark: [24000, [() => lark(24000)]], glass: [RATE, some(3, n => glass(RATE, n))],
  ...Object.fromEntries(Object.keys(GUNS).map(g => [g, [RATE, some(4, n => shot(RATE, g, n))]])), crack: [RATE, some(4, n => crack(RATE, n))], shell: [RATE, some(3, n => shell(RATE, n))], fragments: [RATE, [() => fragments(RATE)]], strike: [RATE, some(6, n => strike(RATE, n))], smash: [RATE, [() => smash(RATE, 1)]], wreck: [RATE, [() => smash(RATE, 2)]], backfire: [RATE, [() => backfire(RATE)]], creak: [RATE, some(4, n => creak(RATE, n))], step: [RATE, some(4, n => step(RATE, n))], boards: [RATE, some(4, n => boards(RATE, n))],
  cock: [RATE, [() => handle(RATE, COCK)]], drum: [RATE, [() => handle(RATE, DRUM)]], jam: [RATE, [() => handle(RATE, [[.01, 1100, 1], [.05, 640, .6]])]],
  ...Object.fromEntries(Object.keys(ENGINES).map(k => ['engine ' + k, [RATE, BANDS.map(rpm => () => engine(RATE, k, rpm))]])),
};
