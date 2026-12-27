// The paint shop: your aircraft on the grass outside the sheds, and a sheet of paper with everything you may have done to it.
// What a scheme is and how it gets onto the aircraft: paint.js. Badges and lettering: badges.js. Real schemes to start from: schemes.js.
import * as THREE from 'three';
import { build } from './kit.js';
import { POTS, PATTERNS, PARTS, USUAL, EMPTY, isPlain, coat, fonts, noseEnd } from './paint.js';
import { BADGES, FACES, drawBadge } from './badges.js';
import { startsFor } from './schemes.js';

const el = (t, cls, text) => { const e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, colour = k => POTS[k]?.[1] || k, named = k => POTS[k]?.[0].toLowerCase() || 'mixed', pick = a => a[Math.random() * a.length | 0], copy = v => structuredClone(v);
// The kept schemes, one for each type, and the names under which the game asks for them
export class Lockers {
  constructor(opt, save, renderer, touch) { Object.assign(this, { opt, save, renderer, fine: touch ? 2 : 1, known: new Map(), ready: fonts() }); opt.paint ||= {}; }
  of(type) { return this.opt.paint[type]; }
  // The livery you fly in, or null when the aircraft stays as issued
  livery(type) { const p = this.of(type); return p?.on && !isPlain(p.s) ? this.name(p.s) : null; }
  name(s) { const j = JSON.stringify(s); let h = 5381; for (let i = 0; i < j.length; i++) h = (h * 33 ^ j.charCodeAt(i)) >>> 0; const id = 'shop' + h.toString(36); this.known.set(id, copy(s)); return id; }
  has(id) { return this.known.has(id); }
  build(spec, id) { return coat(build, this.renderer, spec, this.known.get(id), this.fine); }
}

const ICON = { plain: '<rect width="28" height="20" fill="A"/>', band: '<rect width="28" height="20" fill="A"/><rect x="9" width="8" height="20" fill="B"/>', bars: '<rect width="28" height="20" fill="A"/><path d="M5 0v20M13 0v20M21 0v20" stroke="B" stroke-width="4"/>', rings: '<rect width="28" height="20" fill="A"/><path d="M7 0h7v20H7zM21 0h7v20h-7z" fill="B"/>', stripes: '<rect width="28" height="20" fill="A"/><path d="M0 4h28v4H0zM0 12h28v4H0z" fill="B"/>', checks: '<rect width="28" height="20" fill="A"/><path d="M0 0h7v7H0zM14 0h7v7h-7zM7 7h7v7H7zM21 7h7v7h-7zM0 14h7v7H0zM14 14h7v7h-7z" fill="B"/>', diamonds: '<rect width="28" height="20" fill="A"/><path d="M7 0l7 10-7 10L0 10zM21 0l7 10-7 10-7-10z" fill="B"/>', spiral: '<rect width="28" height="20" fill="A"/><path d="M-4 24L12-4M8 24L24-4M20 24L36-4" stroke="B" stroke-width="5"/>', zigzag: '<rect width="28" height="20" fill="A"/><path d="M-2-2l7 12-7 12M9-2l7 12-7 12M20-2l7 12-7 12" stroke="B" stroke-width="4" fill="none"/>', half: '<rect width="28" height="20" fill="A"/><rect x="14" width="14" height="20" fill="B"/>', rays: '<rect width="28" height="20" fill="A"/><path d="M14 20L-2 12V4zM14 20L4-2h7zM14 20L17-2h7zM14 20L30 4v8z" fill="B"/>', tips: '<rect width="28" height="20" fill="A"/><path d="M0 0h6v20H0zM22 0h6v20h-6z" fill="B"/>' };
const icon = (k, a, b) => { const s = el('i', 'pat'); s.innerHTML = `<svg viewBox="0 0 28 20" aria-hidden="true">${ICON[k].replace(/"A"/g, `"${a}"`).replace(/"B"/g, `"${b}"`)}</svg>`; return s; };
// Where the camera goes to look at each part: around, up, distance, and how far aft of the middle
const LOOKS = { nose: [2.55, .16, 5.6, -1.4], body: [1.75, .14, 7.6, 1], tail: [.75, .42, 6.2, 3.2], rudder: [1.35, .16, 5, 3.9], top: [2.6, .82, 12.6, 0], under: [2.35, .03, 8.6, 0], wheels: [2.2, .08, 5.2, -.8], struts: [2.4, .2, 7.5, 0], badge: [1.62, .12, 6.4, 1.2], text: [1.62, .14, 6.8, 1.7], start: [2.35, .2, 11.8, .3] };

// w: { scene, cam, sky, sun, sunDir, stream(), refit(), focus(), ground, view, spec(type), names: [[type, name]], shape(type, livery) -> parked aircraft, away(p), locker, leave(), fly(type) }
export class PaintShop {
  constructor(w, box, type) {
    Object.assign(this, { w, box, type, tab: 'nose', undo: [], cam: LOOKS.start.slice(), to: LOOKS.start.slice(), settled: 0 }); this.off = new AbortController(); this.load(type); this.draw(); this.hands(); this.repaint();
  }
  get s() { return this.kept.s; }
  load(type) { const all = this.w.locker.opt.paint; this.type = type; this.kept = all[type] ||= { on: true, s: EMPTY(), from: '' }; this.kept.s = { ...EMPTY(), ...this.kept.s }; this.undo = []; }
  // f changes the scheme; key: several changes in a row with one key (a slider) are one step to undo
  change(f, key = '', redraw = true) { if (!key || key !== this.lastKey) { this.undo.push(JSON.stringify([this.s, this.kept.from])); if (this.undo.length > 60) this.undo.shift(); } this.lastKey = key; f(this.s); this.kept.on = true; this.w.locker.save(); this.dirty = true; if (redraw) this.draw(); }
  back() { const u = this.undo.pop(); if (!u) return; [this.kept.s, this.kept.from] = JSON.parse(u); this.lastKey = ''; this.w.locker.save(); this.dirty = true; this.draw(); }
  repaint() { const { w } = this, old = this.plane, id = w.locker.name(this.s); this.dirty = false; if (old?.livery === id && old.type === this.type) return; this.plane = w.shape(this.type, id); if (old) w.away(old); this.noseX = noseEnd(w.spec(this.type)); }

  // ---------- the camera ----------
  hands() {
    const V = this.w.view, o = { signal: this.off.signal }, at = new Map(); let moved = 0, pinch = 0; V.style.cursor = 'grab';
    V.addEventListener('pointerdown', e => { at.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; V.setPointerCapture(e.pointerId); V.style.cursor = 'grabbing'; }, o);
    V.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; at.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (at.size === 2) { const [a, b] = [...at.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom(pinch / d); pinch = d; return; } this.to[0] -= dx * .007; this.to[1] = Math.max(.01, Math.min(1.45, this.to[1] + dy * .005)); this.cam[0] = this.to[0]; this.cam[1] = this.to[1]; }, o);
    const up = e => { if (!at.delete(e.pointerId)) return; pinch = 0; V.style.cursor = 'grab'; if (e.type === 'pointerup' && moved < 6) this.touch(e); }; V.addEventListener('pointerup', up, o); V.addEventListener('pointercancel', up, o);
    V.addEventListener('wheel', e => this.zoom(Math.exp(e.deltaY * .001)), { ...o, passive: true });
  }
  zoom(k) { this.to[2] = Math.max(2.2, Math.min(16, this.to[2] * k)); }
  look(k) { const L = LOOKS[k]; if (!L) return; const turn = Math.round((this.cam[0] - L[0]) / 6.2832) * 6.2832; this.to = [L[0] + turn, ...L.slice(1)]; }
  // Click a part of the aircraft to paint it
  touch(e) {
    const r = this.w.view.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.w.cam); const g = this.plane.look3d; g.group.updateMatrixWorld(true); const hit = ray.intersectObject(g.group, true).find(h => h.object.visible && h.object.userData.part); if (!hit) return;
    let k = hit.object.userData.part; if (k === 'body') { const p = g.group.worldToLocal(hit.point.clone()); if (p.z + g.cg < (this.plane.nose ?? this.noseX)) k = 'nose'; } if (k === 'top' || k === 'under') k = this.w.cam.position.y > hit.point.y ? 'top' : 'under'; this.tab = k; this.draw(); if (innerWidth <= 900) return; this.box.querySelector(`[data-tab=${k}]`)?.focus({ preventScroll: true });
  }
  step(dt) {
    const { w } = this; if (this.dirty) this.repaint(); const k = 1 - Math.exp(-dt * 5); this.cam = this.cam.map((v, i) => v + (this.to[i] - v) * k); const [az, up, R, aft] = this.cam, g = this.plane.look3d.group, c = g.position, wide = innerWidth > 900, q = new THREE.Vector3(0, .1, aft).applyQuaternion(g.quaternion).add(c), head = new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion), yaw = Math.atan2(-head.x, -head.z), a = az + yaw, far = R * (wide ? 1 : 1.5);
    w.cam.fov = 38; w.cam.position.set(q.x + Math.sin(a) * Math.cos(up) * far, q.y + Math.sin(up) * far, q.z + Math.cos(a) * Math.cos(up) * far); w.cam.position.y = Math.max(w.cam.position.y, w.ground(-w.cam.position.z, w.cam.position.x) + .35); const half = Math.tan(19 * Math.PI / 180) * far, side = new THREE.Vector3().subVectors(q, w.cam.position).cross(new THREE.Vector3(0, 1, 0)).normalize();
    const sheet = this.box.getBoundingClientRect(); if (wide) q.addScaledVector(side, half * w.cam.aspect * (innerWidth - sheet.left) / innerWidth); else q.y -= half * Math.max(0, innerHeight - sheet.top) / innerHeight; w.cam.up.set(0, 1, 0); w.cam.lookAt(q); w.cam.updateProjectionMatrix(); w.sun.target.position.copy(c); w.sun.position.copy(c).addScaledVector(w.sunDir, 60);
  }
  close() { this.off.abort(); this.w.view.style.cursor = ''; if (this.plane) this.w.away(this.plane); }

  // ---------- the sheet ----------
  pots(label, now, set, { none, only } = {}) {
    const f = el('div', 'potrow'), l = el('span', 'lab', label), box = el('div', 'pots'); f.append(l, box); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label); const add = (k, name, c) => { const b = el('button', 'pot' + (k == null ? ' none' : '')); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', now === k); b.dataset.pot = k ?? 'none'; if (c) b.style.setProperty('--c', c); b.onclick = () => set(k); box.append(b); return b; };
    if (none) add(null, none); for (const [k, [name, c]] of Object.entries(POTS)) if (!only || only.includes(k)) add(k, name, c); const mix = el('label', 'pot mix'), i = el('input'), own = now && !POTS[now]; i.type = 'color'; i.value = colour(now) || '#a81a14'; i.setAttribute('aria-label', 'Mix your own colour'); mix.title = 'Mix your own'; if (own) { mix.style.setProperty('--c', now); mix.dataset.on = 1; } i.oninput = () => { mix.style.setProperty('--c', i.value); mix.dataset.on = 1; set(i.value, 'mix' + label); }; i.onchange = () => this.draw(); mix.append(i); box.append(mix); l.append(el('b', '', now == null ? none?.toLowerCase() || '' : named(now))); return f;
  }
  slider(label, value, min, max, step, set, key) { const f = el('label', 'slide'), i = el('input'); f.append(el('span', '', label), i); Object.assign(i, { type: 'range', min, max, step }); i.value = value; i.oninput = () => set(+i.value, key || label); return f; }
  chips(label, list, now, set) { const f = el('div', 'chips'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', label); for (const [k, name, art] of list) { const b = el('button'); b.type = 'button'; b.dataset.chip = k; b.setAttribute('aria-pressed', k === now); if (art) b.append(art); if (name) b.append(el('span', '', name)); b.onclick = () => set(k); f.append(b); } return f; }
  // The part of the sheet that belongs to the tab
  job() {
    const { s, tab: k } = this, out = [];
    if (k === 'badge') {
      const b = s.badge, put = (o, key, re) => this.change(s => s.badge = { c: 'red', c2: 'white', ...s.badge, ...o }, key, re), g = el('div', 'badges'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Badge'); const none = el('button', 'nobadge', 'None'); none.type = 'button'; none.setAttribute('aria-pressed', !b); none.onclick = () => this.change(s => s.badge = null); g.append(none);
      for (const [id, [name]] of Object.entries(BADGES)) { const e = el('button'); e.type = 'button'; e.title = name; e.setAttribute('aria-label', name); e.dataset.badge = id; e.setAttribute('aria-pressed', b?.k === id); e.append(drawBadge(id, colour(b?.c || 'red'), colour(b?.c2 || 'white'), 96).c); e.onclick = () => put({ k: id }); g.append(e); } out.push(g); if (!b) return out;
      out.push(this.pots('Colour', b.c, (c, key) => put({ c }, key, !key)), this.pots('Edge and lines', b.c2, (c, key) => put({ c2: c }, key, !key)), this.where(b, put, 'badge')); return out;
    }
    if (k === 'text') {
      const t = s.text || { t: '', f: 'block', c: 'white', c2: null }, put = (o, key, re) => this.change(s => s.text = { ...t, ...s.text, ...o }, key, re), l = el('label', 'words'), i = el('input'); i.type = 'text'; i.maxLength = 12; i.value = t.t; i.placeholder = 'A letter, a number, a name'; i.oninput = () => put({ t: i.value }, 'words', false); l.append(el('span', '', 'Paint on'), i); out.push(l);
      out.push(this.chips('Lettering', Object.entries(FACES).map(([id, [name, family, weight]]) => { const e = el('em', '', (t.t || 'Abc').slice(0, 5)); e.style.fontFamily = family; e.style.fontWeight = weight; return [id, name, e]; }), t.f, f => put({ f })), this.pots('Colour', t.c, (c, key) => put({ c }, key, !key)), this.pots('Edge', t.c2, (c, key) => put({ c2: c }, key, !key), { none: 'No edge' }), this.where(t, put, 'text')); return out;
    }
    const p = s[k], [, kinds] = PARTS[k], put = (o, key, re) => this.change(s => s[k] = { c: 'white', ...s[k], ...o }, key, re); out.push(this.pots('Colour', p ? p.c : null, (c, key) => c == null ? this.change(s => s[k] = null) : put({ c }, key, !key), { none: 'As issued' })); if (!p) { if (k === 'nose') out.push(this.nose()); return out; }
    if (kinds.length > 1) out.push(this.chips('Pattern', kinds.map(id => [id, PATTERNS[id][0], icon(id, colour(p.c), colour(id === 'plain' ? p.c : p.c2 || 'white'))]), p.p || 'plain', id => put({ p: id, c2: p.c2 || (p.c === 'white' ? 'black' : 'white'), ...(id === 'bars' ? { n: 7, w: .3, c3: p.c3 || 'black' } : p.p === 'bars' ? { n: null, w: null, c3: null } : {}) })));
    if (p.p && p.p !== 'plain') { out.push(this.pots('Second colour', p.c2 || 'white', (c, key) => put({ c2: c }, key, !key))); if (p.p === 'band') out.push(this.pots('Edge of the band', p.c3 || null, (c, key) => put({ c3: c }, key, !key), { none: 'No edge' })); if (p.p === 'bars') out.push(this.pots('Third colour', p.c3 || 'black', (c, key) => put({ c3: c }, key, !key)));
      const rows = el('div', 'slides'); if (!['band', 'half', 'tips'].includes(p.p)) rows.append(this.slider('How many', p.n || USUAL[k], p.p === 'bars' ? 3 : 3, k === 'top' || k === 'under' ? 30 : 20, 1, (n, key) => put({ n }, key, false))); if (p.p === 'band' || p.p === 'bars') rows.append(this.slider('Forward or aft', p.at ?? .3, .03, .97, .01, (at, key) => put({ at }, key, false)), this.slider('Width', p.w || .12, .04, .6, .01, (w, key) => put({ w }, key, false))); if (rows.children.length) out.push(rows); }
    if (k === 'nose') out.push(this.nose()); return out;
  }
  nose() { const r = el('div', 'slides'); r.append(this.slider('How far back', this.s.long || 0, 0, 1, .02, (v, key) => this.change(s => s.long = v, key, false))); return r; }
  where(o, put, kind) { const f = el('div', 'where'), P = this.plane?.look3d.group.children[0]?.userData.places?.[kind] ?? .4, r = el('div', 'slides'); f.append(this.chips('Where', [['body', 'Fuselage'], ['wing', 'Upper wing'], ['both', 'Both']], o.on || 'body', on => { put({ on }); this.look(on === 'body' ? kind : 'top'); })); r.append(this.slider('Size', o.s || .85, .3, 1.5, .01, (v, key) => put({ s: v }, key, false))); if (o.on !== 'wing') r.append(this.slider('Forward or aft', o.at ?? P, 0, 1, .01, (at, key) => put({ at }, key, false))); f.append(r); return f; }
  draw() {
    const { box, s, w, type } = this, hold = document.activeElement, id = hold && box.contains(hold) ? ['tab', 'pot', 'chip', 'badge', 'act'].map(k => hold.dataset[k] && [`[data-${k}="${CSS.escape(hold.dataset[k])}"]`, hold.parentElement?.getAttribute('aria-label')]).find(Boolean) : null, keep = box.scrollTop;
    const top = el('div', 'shoptop'), h = el('h2', '', 'Paint shop'), done = el('button', '', 'Done'); done.type = 'button'; done.dataset.act = 'done'; done.onclick = () => w.leave(); top.append(h, done);
    const pickType = el('label', 'choose'), sel = el('select'); sel.id = 'shoptype'; for (const [k, name] of w.names) { const o = el('option', '', name); o.value = k; sel.append(o); } sel.value = type; sel.onchange = () => { this.load(sel.value); this.look('start'); this.dirty = true; this.draw(); }; pickType.append(el('span', '', 'Aircraft'), sel);
    const start = el('label', 'choose'), from = el('select'), list = startsFor(type); from.id = 'shopstart'; const opt = (g, v, t) => { const o = el('option', '', t); o.value = v; g.append(o); return o; }; opt(from, 'issue', 'As issued'); for (const [real, t] of [[1, 'Real ones'], [0, 'Made up for the game']]) { const g = el('optgroup'); g.label = t; list.forEach((q, i) => q.real === real && opt(g, i, q.name)); if (g.children.length) from.append(g); } const cur = list.findIndex(q => q.name === this.kept.from), mine = cur >= 0 && JSON.stringify({ ...EMPTY(), ...list[cur].s }) === JSON.stringify(s); if (!mine && !isPlain(s)) opt(from, 'own', cur >= 0 ? `Your own, from ${list[cur].name}` : 'Your own'); from.value = mine ? cur : isPlain(s) ? 'issue' : 'own'; from.onchange = () => { const q = list[+from.value]; this.change(() => { this.kept.s = { ...EMPTY(), ...copy(q?.s || {}) }; this.kept.from = q?.name || ''; }); this.look('start'); }; start.append(el('span', '', 'Start from'), from);
    const say = el('p', 'note'), q = list[mine ? cur : -1]; if (q?.real) { say.append((q.note ? q.note + ' ' : '') + 'Source: '); const [t, url] = q.source; if (url) { const a = el('a', '', t); a.href = url; a.target = '_blank'; a.rel = 'noopener'; say.append(a, '.'); } else say.append(t.replace(/\.?$/, '.')); } else { say.textContent = 'Click a part of the aircraft, or pick it below. The national marks always stay on.'; say.hidden = !isPlain(s); }
    const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'What to paint'); for (const [k, name] of [...Object.entries(PARTS).map(([k, [n]]) => [k, n]), ['badge', 'Badge'], ['text', 'Letters']]) { const b = el('button', '', name); b.type = 'button'; b.dataset.tab = k; b.setAttribute('aria-pressed', k === this.tab); const c = el('i'), v = s[k]; if (k === 'text' ? v?.t : v) { c.style.background = v.p && v.p !== 'plain' || k === 'badge' ? `linear-gradient(90deg,${colour(v.c)} 50%,${colour(v.c2 || 'white')} 50%)` : colour(v.c); } else c.className = 'no'; b.prepend(c); b.onclick = () => { this.tab = k; this.look(k); this.draw(); }; tabs.append(b); }
    const work = el('div', 'work'); work.append(...this.job()); const end = el('div', 'shopend');
    const foot = el('div', 'row'), act = (id, t, f, cls = '') => { const b = el('button', cls, t); b.type = 'button'; b.dataset.act = id; b.onclick = f; foot.append(b); return b; }; act('fly', 'Fly it', () => w.fly(type), 'go'); act('undo', 'Undo', () => this.back()).disabled = !this.undo.length; act('luck', 'Surprise me', () => this.luck());
    const wear = el('label', 'tick'), tick = el('input'); tick.type = 'checkbox'; tick.checked = this.kept.on; tick.onchange = () => { this.kept.on = tick.checked; w.locker.save(); }; wear.append(tick, el('span', '', 'Wear these colours in every flight, the campaign too'));
    end.append(wear, foot); box.replaceChildren(top, pickType, start, say, tabs, work, end); box.scrollTop = keep; if (id) ([...box.querySelectorAll(id[0])].find(e => e.parentElement?.getAttribute('aria-label') === id[1]) || box.querySelector(id[0]))?.focus({ preventScroll: true }); else if (hold?.id && box.querySelector('#' + hold.id)) box.querySelector('#' + hold.id).focus({ preventScroll: true });
  }
  luck() {
    const [a, b, c] = pick([['red', 'white', 'black'], ['black', 'yellow', 'white'], ['blue', 'white', 'red'], ['green', 'cream', 'red'], ['yellow', 'navy', 'white'], ['sky', 'navy', 'white'], ['violet', 'white', 'black'], ['black', 'white', 'red'], ['wine', 'cream', 'black'], ['orange', 'black', 'white'], ['navy', 'red', 'white'], ['brown', 'sky', 'cream'], ['pink', 'black', 'white']]), P = pick([['plain'], ['band'], ['checks'], ['stripes'], ['spiral'], ['diamonds'], ['rings'], ['zigzag'], ['half'], ['bars']])[0], dark = k => /black|navy|wine|green|brown|violet|blue/.test(k);
    this.change(() => { const s = this.kept.s = EMPTY(); this.kept.from = ''; s.body = { c: a, p: P, c2: b, ...(P === 'bars' ? { c3: c, n: 5, w: .3, at: .5 } : {}) }; s.nose = pick([{ c: b }, { c }, { c: b, p: 'stripes', c2: a }]); s.tail = { c: pick([a, b]) }; s.rudder = pick([null, { c }, { c: a }]); s.wheels = { c: pick([a, b, c]) }; if (Math.random() < .35) s.top = { c: a, p: pick(['plain', 'rays', 'tips', 'stripes', 'zigzag']), c2: b }; if (Math.random() < .7) s.badge = { k: pick(Object.keys(BADGES)), c: P === 'plain' ? b : c, c2: dark(P === 'plain' ? b : c) ? 'white' : 'black' }; }); this.look('start');
  }
}
