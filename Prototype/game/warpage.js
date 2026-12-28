// The page of the long war: the map with the three pieces of the front, what has happened since the last flight, what you may ask for, and what is on the field. The rules are in longwar.js.
import { front } from './country.js';
import { drawMap } from './map.js';
import { REWARDS, SECTORS, SHIPS, air, chance, date, fly, holds, reward, threat } from './longwar.js';

const HTML = `<section class="card wide" id="warcard" hidden><canvas id="wmap" width="1640" height="1400" role="img" aria-label="Map of the three pieces of the front"></canvas><div class="sheet typed"><p class="unit"><b id="wunit"></b><span id="wdate"></span></p><div id="wnews" role="status"></div><fieldset id="woffer"><legend>They are pleased with you. What do you want?</legend></fieldset><p class="note" id="woffersay"></p><dl id="wrows" class="left"></dl><fieldset id="wride"><legend>What you fly</legend></fieldset><ul id="wdone"></ul><div class="row"><button class="go" id="wgo">Today's orders</button><button class="home">Menu</button></div></div></section>`;
const CSS = `#warcard{width:min(1440px,calc(100% - 24px));background:none;box-shadow:none;padding:0;grid-template-columns:minmax(0,1.42fr) minmax(330px,1fr);gap:18px;align-items:center;overflow:visible}#warcard canvas{width:100%;height:auto;max-height:calc((100vh - 28px)/var(--ui,1));object-fit:contain;filter:drop-shadow(0 12px 26px #0009)}#warcard .sheet{background:var(--grain,none) var(--paper);padding:22px 26px;box-shadow:0 2px 3px #0005,0 14px 40px #0007;max-height:calc((100vh - 24px)/var(--ui,1));overflow-y:auto}#wnews{display:grid;gap:10px}#warcard fieldset legend{width:100%}#warcard fieldset label{flex:1 1 28%}#warcard fieldset span{padding:8px 7px 5px;font-size:16px}#wdone{font-size:16px;gap:3px!important}#wdone li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:3px 0 1px}#wdone .lost b{color:var(--crayon)}#wdone b{font-weight:400;white-space:nowrap}@media(max-height:760px){#warcard .sheet{padding:12px 22px;gap:9px;font-size:16px;line-height:1.32}}@media(max-width:900px){#warcard{grid-template-columns:1fr;overflow-y:auto}#warcard .sheet{max-height:none;overflow:visible}}`;
const INK = '#2a2620', BLUE = '#27508f', RED = '#b4291f', PAPER = { A: '#e9dfc2', C: '#dcdcc6' };

// g: what the game lends us: $, el, show, pairs, camp(), war(), save(), brief(), name(type)
export function warPage(g) {
  const { $, el } = g, C = g.camp, S = g.war; $('brief').insertAdjacentHTML('beforebegin', HTML); const css = el('style', CSS); document.head.append(css); let want = null, base = null, side = '';
  const radio = (box, list, value, pick) => $(box).replaceChildren($(box).querySelector('legend'), ...list.map(([v, text]) => { const L = el('label'), i = el('input'); i.type = 'radio'; i.name = box; i.value = v; i.checked = v === value; i.onchange = () => pick(v); L.append(i, el('span', text)); return L; }));
  function open() { want = null; draw(); g.show('warcard'); if (document.fonts?.status !== 'loaded') document.fonts?.ready.then(paint); $('wgo').focus({ preventScroll: true }); $('warcard').querySelector('.sheet').scrollTop = 0; }
  function draw() {
    const f = S().front, c = C(); $('wunit').textContent = c.name; $('wdate').textContent = date(f.turn); $('wnews').replaceChildren(...(f.news.length ? f.news : [f.plan ? f.plan.text : 'Nothing is known to be planned on either side. It will not last.']).slice(0, 4).map(t => el('p', t)));
    $('woffer').hidden = $('woffersay').hidden = !f.offer; if (f.offer) { radio('woffer', Object.entries(REWARDS).map(([k, [t]]) => [k, t]), want, v => { want = v; $('woffersay').textContent = REWARDS[v][1](c, S()); ready(); }); $('woffersay').textContent = want ? REWARDS[want][1](c, S()) : 'Pick one.'; }
    g.pairs($('wrows'), [['Coming', threat(c, f)], ['So far', chance(f)], ['In the air', air(f)], ['On the field', `${f.stock} machines, ${S().extra.length} pilots`], ...(f.won + f.lost ? [['The war', `${f.won} won, ${f.lost} lost`]] : [])]);
    $('wride').hidden = f.had.length < 2; radio('wride', SHIPS[c.side].filter(q => f.had.includes(q[0])).slice(-3).map(q => [q[0], q[2]]), f.ride, v => { fly(c, S(), v); g.save(); });
    $('wdone').replaceChildren(...f.done.slice(-3).reverse().map(q => { const l = el('li', null, q.won ? '' : 'lost'); l.append(el('span', q.head), el('b', q.won ? 'won' : 'lost')); return l; })); $('wdone').hidden = !f.done.length; ready(); paint();
  }
  const ready = () => $('wgo').disabled = S().front.offer && !want;
  $('wgo').onclick = () => { const f = S().front; if (f.offer && want) reward(C(), S(), want); f.news = []; g.save(); g.brief(); };
  function paint() {
    const f = S()?.front, c = $('wmap').getContext('2d'); if (!f) return; const my = C().side, dir = my === 'A' ? 1 : -1, view = { n0: 0, e0: front(0), S: 17400 };
    if (!base || side !== my) { base = document.createElement('canvas'); base.width = $('wmap').width; base.height = $('wmap').height; base.at = drawMap(base, { view, points: [], date: '1917', wind: 0 }, my, '', true); side = my; }
    const { X, Y, u, W } = base.at, hand = z => `${z * u}px "Special Elite", "Courier New", monospace`, at = (n, e) => [X(front(n) + e), Y(n)]; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(base, 0, 0); c.lineCap = c.lineJoin = 'round';
    const word = (s, x, y, colour, z) => { c.font = hand(z); c.textAlign = 'center'; c.strokeStyle = PAPER[my]; c.lineWidth = 8 * u; c.globalAlpha = .9; c.strokeText(s, x, y); c.globalAlpha = 1; c.fillStyle = colour; c.fillText(s, x, y); };
    SECTORS.forEach((q, i) => {
      const [a, b] = q.at, mid = (a + b) / 2, h = f.hold[i], good = h >= 0, p = f.plan?.at === i ? f.plan : null;
      // the line itself: the better it is held, the thicker it is drawn
      for (let k = 0; k < 2; k++) { c.beginPath(); for (let n = a + 260; n <= b - 260; n += 120) { const [x, y] = at(n, -dir * 420); c[n === a + 260 ? 'moveTo' : 'lineTo'](x, y); } c.strokeStyle = k ? BLUE : PAPER[my]; c.lineWidth = ((5 + (h + 5) * 2.2) + (k ? 0 : 7)) * u; c.globalAlpha = k ? .62 : .55; if (k && h < -.8) c.setLineDash([26 * u, 22 * u]); c.stroke(); c.setLineDash([]); } c.globalAlpha = 1;
      if (p && p.kind !== 'hunters') arrow(c, at(mid, (p.kind === 'attack' ? 3300 : -3300) * dir), at(mid, (p.kind === 'attack' ? 420 : 300) * dir), p.kind === 'attack' ? RED : BLUE, u);
      if (p?.kind === 'hunters') { const [x, y] = at(mid, 2500 * dir); c.strokeStyle = RED; c.lineWidth = 6 * u; for (const [dx, dy] of [[0, 0], [58, -34], [58, 34], [116, -68], [116, 68]]) { const px = x + dx * dir * u, py = y + dy * u; c.beginPath(); c.moveTo(px, py - 23 * u); c.lineTo(px, py + 23 * u); c.moveTo(px - 13 * dir * u, py); c.lineTo(px + 25 * dir * u, py); c.moveTo(px + 25 * dir * u, py - 8 * u); c.lineTo(px + 25 * dir * u, py + 8 * u); c.stroke(); } }
      const [x, y] = at(mid, -4700 * dir), lx = Math.max(200 * u, Math.min(W - 200 * u, x)); word(q.name, lx, y - 6 * u, INK, 27); word(holds(h), lx, y + 28 * u, good ? BLUE : h < -.8 ? RED : INK, 25);
      if (p) { const [tx, ty] = at(mid, 3000 * dir), when = date(p.end).replace(/ \d{4}$/, ''); word(p.kind === 'attack' ? `attack, about ${when}` : p.kind === 'push' ? `our attack, about ${when}` : `here until ${when}`, Math.max(210 * u, Math.min(W - 210 * u, tx)), ty + 118 * u, p.kind === 'push' ? BLUE : RED, 25); }
    });
  }
  return { open, due: () => !!(C().endless && S()?.front && (S().front.news.length || S().front.offer)) };
}
// A broad arrow in crayon, hatched
function arrow(c, [x0, y0], [x1, y1], colour, u) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), w = 34 * u, head = 74 * u; c.save(); c.translate(x0, y0); c.rotate(a); c.beginPath(); c.moveTo(0, -w); c.lineTo(L - head, -w); c.lineTo(L - head, -w * 2); c.lineTo(L, 0); c.lineTo(L - head, w * 2); c.lineTo(L - head, w); c.lineTo(0, w);
  c.strokeStyle = colour; c.lineWidth = 6 * u; c.globalAlpha = .9; c.stroke(); c.clip(); c.lineWidth = 3 * u; c.globalAlpha = .5; c.beginPath(); for (let x = -80 * u; x < L + 80 * u; x += 17 * u) { c.moveTo(x, 80 * u); c.lineTo(x + 70 * u, -80 * u); } c.stroke(); c.restore();
}
