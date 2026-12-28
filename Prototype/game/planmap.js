// The planning table: a commander's map with a sheet beside it. Pick the target, pull the crosses to draw the way, set the hour and the height, and read what to expect.
// The rules are in planning.js; this file only draws them and listens to the mouse and the keys.
import { front } from './country.js';
import { POSTS } from './batteries.js';
import { drawMap, frame } from './map.js';
import { HOURS, LEVELS, ROUTES, compile, expect, fixed, gain, may, situation, target, usual, way, weigh } from './planning.js';
import { hq, muster, partOf } from './command.js';
import { SUN } from './tactics.js';

const HTML = `<section class="card wide" id="planner" hidden><canvas id="pmap" width="1640" height="1400" tabindex="0" role="application" aria-label="Planning map. Arrow keys move a turning point, Enter goes to the next one"></canvas><div class="sheet typed"><p class="unit"><b>Your plan</b><span id="pwhen"></span></p><fieldset id="ptarget"><legend id="pask"></legend></fieldset><p class="note" id="pgain"></p><fieldset id="proute"><legend>The way there</legend></fieldset><fieldset id="phour"><legend>Hour</legend></fieldset><fieldset id="pheight"><legend>Height</legend></fieldset><ul id="pexpect" role="status"></ul><div class="row"><button class="go" id="pmen">Choose the men</button><button id="pgo">Take off now</button><button id="preset">Start again</button><button id="pback">Back</button></div></div></section>`;
const INK = '#2a2620', BLUE = '#27508f', RED = '#b4291f', PAPER = { A: '#e9dfc2', C: '#dcdcc6' };

// g: what the game lends us: $, el, show, camp(), war(), save(), brief(), radios, desk(plan), go(plan)
export function planner(g) {
  const { $, el } = g, C = g.camp, S = g.war; $('brief').insertAdjacentHTML('beforebegin', HTML);
  const map = $('pmap'), base = document.createElement('canvas'); base.width = map.width; base.height = map.height; let P = null, sit = null, on = null, held = -1, last = 1, key = '';
  const dir = () => C().side === 'A' ? 1 : -1, d = () => target(C(), S(), P, sit), given = () => !P.own;
  // the turning points as they are drawn: a straight way still has crosses to take hold of
  const pins = () => { const t = d(); if (P.way) return P.way; const s = way(t, 'straight', dir())[0], q = t.points[0]; return [s, [s[0] + (q[0] - s[0]) * .33, s[1] + (q[1] - s[1]) * .4], [s[0] + (q[0] - s[0]) * .67, s[1] + (q[1] - s[1]) * .75]]; };
  function open() {
    muster(S(), C()); sit = situation(C(), S()); P = S().scheme?.key === sit.seed && S().scheme.own === !!(S().sortie?.planned) ? S().scheme : { ...usual(C(), S(), sit), key: sit.seed }; S().scheme = P; key = ''; draw(); g.show('planner'); $('pmen').focus();
  }
  function choose(k, v) { P[k] = v; if (k === 'target' || k === 'route') P.way = P.route === 'straight' ? null : P.route === 'own' ? k === 'target' ? null : pins().map(q => [...q]) : way(d(), P.route, dir()); if (k === 'target' && P.route === 'own') P.route = 'straight'; draw(k); }
  function draw(focus) {
    const t = d(), w = weigh(C(), S(), P, sit); if (!given()) S().sortie = compile(C(), S(), P, sit); g.save();
    $('pwhen').textContent = t.date; $('pask').textContent = given() ? `The order: ${t.title}` : `Where to? ${hq(C())} asks for: ${sit.targets[sit.wish].title.toLowerCase()}, ${sit.targets[sit.wish].where}`; const box = given() ? [] : sit.targets.map((q, i) => [i, `${i + 1}. ${q.title}`]);
    g.radios('ptarget', 'ptarget', box, P.target, v => choose('target', v)); g.radios('proute', 'proute', Object.entries(ROUTES).map(([k, [n]]) => [k, n]), P.route, v => choose('route', v)); g.radios('phour', 'phour', Object.entries(HOURS).map(([k, [n]]) => [k, n]), P.hour, v => choose('hour', v)); g.radios('pheight', 'pheight', Object.entries(LEVELS).map(([k, [n]]) => [k, n]), P.height, v => choose('height', v));
    $('phour').hidden = given(); $('pgain').textContent = given() ? 'The target, the hour and the enemy are history. The way there and the height are yours.' : `${t.where[0].toUpperCase() + t.where.slice(1)}. ${gain(t)}`;
    $('pexpect').replaceChildren(...expect(C(), S(), P, sit, w).map(q => el('li', q.t, q.good === true ? 'good' : q.good === false ? 'bad' : ''))); paint(w); if (focus && focus !== 'map') $(`p${focus}`).querySelector('input:checked')?.focus({ preventScroll: true });
  }
  function paint(w) {
    const t = w.d, side = C().side, view = given() ? wider(frame({ ...t }, side === 'A')) : sit.view, k = JSON.stringify(view) + side; if (k !== key) { on = drawMap(base, { ...t, view, wind: t.wind }, side, '', true); key = k; } const c = map.getContext('2d'), { X, Y, u, M, W, H } = on, at = q => [X(front(q[0]) + q[1]), Y(q[0])]; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0); c.save(); c.beginPath(); c.rect(M, M, W - 2 * M, H - 2 * M); c.clip(); c.lineCap = c.lineJoin = 'round'; const hand = z => `${z * u}px "Special Elite", "Courier New", monospace`;
    const word = (s, x, y, colour, z = 24, mid = true) => { c.font = hand(z); c.textAlign = mid ? 'center' : 'left'; c.strokeStyle = PAPER[side] || PAPER.A; c.lineWidth = 7 * u; c.globalAlpha = .85; c.strokeText(s, x, y); c.globalAlpha = 1; c.fillStyle = colour; c.fillText(s, x, y); };
    // batteries: a small gun mark each
    c.strokeStyle = INK; c.lineWidth = 2 * u; for (const q of POSTS) if (q.side !== side) { const x = X(q.e), y = Y(q.n); if (x < M || x > W - M || y < M || y > H - M) continue; c.globalAlpha = .8; c.beginPath(); c.moveTo(x - 7 * u, y + 6 * u); c.lineTo(x + 7 * u, y + 6 * u); c.moveTo(x, y + 6 * u); c.lineTo(x, y - 8 * u); c.moveTo(x - 5 * u, y - 3 * u); c.lineTo(x, y - 9 * u); c.lineTo(x + 5 * u, y - 3 * u); c.stroke(); } c.globalAlpha = 1;
    // their patrols, as reported: hatched in red, darker when they are up at this hour
    if (!given()) for (const b of sit.beats) { if (!b.told) continue; const [x, y] = at(b.seen), up = b.hours.includes(P.hour), r = 74 * u, s = 104 * u; c.save(); c.globalAlpha = up ? .75 : .22; c.strokeStyle = RED; c.lineWidth = 3 * u; c.beginPath(); c.ellipse(x, y, r, s, 0, 0, 7); c.stroke(); c.clip(); c.lineWidth = 1.6 * u; c.beginPath(); for (let i = -14; i < 15; i++) { c.moveTo(x + i * 15 * u - s, y + s); c.lineTo(x + i * 15 * u + s, y - s); } c.stroke(); c.restore(); word(up ? 'patrol' : `patrol, ${b.hours.map(h => HOURS[h][0].toLowerCase()).join(' and ')}`, Math.max(M + 190 * u, Math.min(W - M - 190 * u, x)), y + s + 24 * u > H - M - 90 * u ? y - s - 10 * u : y + s + 24 * u, RED, up ? 23 : 19); }
    // targets
    const ring = (q, r, l) => { const [x, y] = at(q); c.strokeStyle = RED; c.lineWidth = l * u; c.beginPath(); for (let i = 0; i <= 34; i++) { const a = i / 34 * 6.9 - 1, R = (r + i * .1) * u; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R * 1.05, y + Math.sin(a) * R * .95); } c.stroke(); };
    if (given()) for (const q of t.balloons || t.points) ring(q, 28, 5); else sit.targets.forEach((q, i) => { const me = i === P.target; for (const p of me ? q.points : q.points.slice(0, 1)) ring(p, me ? 30 : 20, me ? 6 : 3); const [x, y] = at(q.points[0]); word(`${i + 1}`, x, y + 9 * u, RED, me ? 30 : 24); });
    // the way there
    const L = [...pins(), t.points[0]].map(at); c.strokeStyle = BLUE; c.lineWidth = 6 * u; c.globalAlpha = .85; c.setLineDash([22 * u, 15 * u]); c.beginPath(); L.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; { const [a, b] = L.slice(-2), k = Math.atan2(b[1] - a[1], b[0] - a[0]), x = b[0] - Math.cos(k) * 38 * u, y = b[1] - Math.sin(k) * 38 * u; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x, y); c.lineTo(x - Math.cos(k + s * .5) * 24 * u, y - Math.sin(k + s * .5) * 24 * u); } c.stroke(); }
    L.slice(0, 3).forEach(([x, y], i) => { const r = (i ? 11 : 13) * u; c.fillStyle = PAPER[side] || PAPER.A; c.strokeStyle = BLUE; c.lineWidth = 5 * u; c.beginPath(); c.arc(x, y, r + 6 * u, 0, 7); c.fill(); if (document.activeElement === map && i === last) { c.lineWidth = 3 * u; c.stroke(); c.lineWidth = 5 * u; } c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x - r, y + r); c.lineTo(x + r, y - r); c.stroke(); });
    // where the sun stands
    const s = SUN[w.hour || 'morning']; if (s) { const a = Math.atan2(-s[0], s[1]), x = W / 2 + Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * (W / 2 - M - 60 * u), y = H / 2 + Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * (H / 2 - M - 130 * u); c.strokeStyle = c.fillStyle = '#c0851c'; c.lineWidth = 4 * u; c.beginPath(); c.arc(x, y, 17 * u, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { const k = i * Math.PI / 5; c.moveTo(x + Math.cos(k) * 24 * u, y + Math.sin(k) * 24 * u); c.lineTo(x + Math.cos(k) * 35 * u, y + Math.sin(k) * 35 * u); } c.stroke(); word('sun', x, y + 58 * u, '#8d5f0e', 20); }
    c.restore();
  }
  // a given order gets a little more room round it, so that there is somewhere to go round to
  const wider = f => ({ n0: f.n0, e0: f.e0, S: Math.max(f.S * 1.1, 9500) });
  const spot = e => { const r = map.getBoundingClientRect(), k = Math.min(r.width / map.width, r.height / map.height); return [(e.clientX - r.left - (r.width - map.width * k) / 2) / k, (e.clientY - r.top - (r.height - map.height * k) / 2) / k]; };
  const place = (i, n, e) => { const t = d(), far = on.W / 2 - on.M; if (P.route !== 'own') { P.way = pins().map(q => [...q]); P.route = 'own'; } const n0 = on.N(on.M + 40 * on.u), n1 = on.N(on.H - on.M - 40 * on.u), e0 = on.E(on.M + 30 * on.u), e1 = on.E(on.W - on.M - 30 * on.u); n = Math.max(n1, Math.min(n0, n)); e = Math.max(e0, Math.min(e1, e)); P.way[i] = [n, i ? e - front(n) : way(t, 'straight', dir())[0][1]]; last = i; };
  let still = 0; const later = () => { if (!still) still = requestAnimationFrame(() => { still = 0; draw('map'); }); };
  map.addEventListener('pointerdown', e => { const [x, y] = spot(e), near = (list, r) => { let b = -1, low = r * on.u; list.forEach((q, i) => { const D = Math.hypot(on.X(front(q[0]) + q[1]) - x, on.Y(q[0]) - y); if (D < low) { low = D; b = i; } }); return b; }; held = near(pins(), 44); if (held < 0 && !given()) { const i = near(sit.targets.map(q => q.points[0]), 46); if (i >= 0) return choose('target', i); } if (held >= 0) { last = held; map.setPointerCapture(e.pointerId); map.style.cursor = 'grabbing'; e.preventDefault(); map.focus({ preventScroll: true }); } });
  map.addEventListener('pointermove', e => { const [x, y] = spot(e); if (held < 0) { map.style.cursor = pins().some(q => Math.hypot(on.X(front(q[0]) + q[1]) - x, on.Y(q[0]) - y) < 44 * on.u) ? 'grab' : ''; return; } place(held, on.N(y), on.E(x)); later(); });
  for (const n of ['pointerup', 'pointercancel']) map.addEventListener(n, () => { if (held >= 0) { held = -1; map.style.cursor = ''; draw('map'); } });
  map.addEventListener('keydown', e => { const m = { ArrowUp: [200, 0], ArrowDown: [-200, 0], ArrowLeft: [0, -200], ArrowRight: [0, 200] }[e.key]; if (m) { const q = pins()[last]; place(last, q[0] + m[0], front(q[0]) + q[1] + m[1]); later(); } else if (e.key === 'Enter') { last = (last + 1) % 3; later(); } else return; e.preventDefault(); e.stopPropagation(); });
  map.addEventListener('focus', () => on && P && draw('map')); map.addEventListener('blur', () => on && P && draw('map'));
  const orders = () => ({ height: P.height, way: P.way ? P.way.map(q => q.map(Math.round)) : null });
  $('pmen').onclick = () => g.desk(orders()); $('pgo').onclick = () => g.go(orders()); $('pback').onclick = () => g.brief(); $('preset').onclick = () => { Object.assign(P, usual(C(), S(), sit), { own: P.own, key: sit.seed }); draw(); };
  return { open, may: day => may(S()) && !!day && !fixed(day), start: () => { muster(S(), C()); const q = situation(C(), S()), p = { ...usual(C(), S(), q), own: true, key: q.seed }; S().scheme = p; S().sortie = compile(C(), S(), p, q); }, get plan() { return P; }, choose, pin: i => { const r = map.getBoundingClientRect(), k = Math.min(r.width / map.width, r.height / map.height), q = pins()[i]; return [r.left + (r.width - map.width * k) / 2 + on.X(front(q[0]) + q[1]) * k, r.top + (r.height - map.height * k) / 2 + on.Y(q[0]) * k]; }, place: (i, n, e) => { place(i, n, e); draw('map'); } };
}
