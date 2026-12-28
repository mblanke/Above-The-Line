// The squadron book: the men you fly with, the enemies who know you, and what happened, day by day. The rules are in rivals.js.
import { title } from './ranks.js';
import { listed } from './named.js';
import { about, card, known, men, real } from './rivals.js';

const HTML = `<section class="card wide" id="book" hidden><div class="typed"><p class="unit"><b id="kname"></b><span id="kwhen"></span></p><table id="kmen"><thead><tr><th scope="col">Pilot</th><th scope="col">Flights</th><th scope="col">Brought down</th><th scope="col"></th></tr></thead><tbody></tbody></table><div id="kgone"></div></div><div id="kright"><h3>Those who know you</h3><div id="kfoes"></div><h3>The diary</h3><div id="kdiary"></div><div class="row"><button class="go" id="kback">Back to the orders</button><button id="klog">Your logbook</button></div></div></section>`;
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const OUT = { dead: 'Dead', prisoner: 'Prisoner', hospital: 'Out of the war' };
// Between you and him, in a line
const COUNT = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
export function score(q) {
  const l = [q.beat && `he has shot you down ${times(q.beat)}`, q.downed && `you have shot him down ${times(q.downed)}`, q.falls > q.downed && `your friends have shot him down ${times(q.falls - q.downed)}`, q.got.length && `he has ${COUNT[q.got.length - 1] || 'a dozen'} of your friends`].filter(Boolean);
  if (!l.length) return `Met ${times(q.met)}, and nothing settled`; const t = l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')}, and ${l.at(-1)}`; return t[0].toUpperCase() + t.slice(1);
}

// g: $, el, show, camp(), war(), portrait(type, card) -> canvas or null, back()
export function squadronBook(g) {
  const { $, el } = g; $('debrief').insertAdjacentHTML('beforebegin', HTML);
  function open() {
    const s = g.war(), W = g.camp(), l = men(s, W); $('kname').textContent = W.name; $('kwhen').textContent = `${s.flights} ${s.flights === 1 ? 'flight' : 'flights'}, ${s.victories} confirmed`;
    const row = (name, ...rest) => { const r = el('tr'); const h = el('th', name); h.scope = 'row'; r.append(h, ...rest.map(t => el('td', t))); return r; };
    const me = row(listed(s, true), String(s.flights), String(s.victories), title(s, W)); me.className = 'me';
    $('kmen').tBodies[0].replaceChildren(me, ...l.here.map(m => row(m.name[0].toUpperCase() + m.name.slice(1), String(m.flown), String(m.kills), m.saved ? `${m.state}. Saved you ${times(m.saved)}` : m.state)));
    $('kgone').replaceChildren(...(l.lost.length ? [el('h3', 'Empty chairs'), el('p', l.lost.map(m => `${m.name}${m.when ? `, ${m.when.replace(/, (morning|noon|evening)$/, '')}` : ''}`).join('. ') + '.')] : []));
    const all = Object.values(s.rivals || {}).sort((a, b) => !!a.out - !!b.out || b.beat + b.downed + b.met * .1 - a.beat - a.downed - a.met * .1);
    $('kfoes').replaceChildren(...(all.length ? all.map(q => foe(s, W, card(s, W, q), q)) : [el('p', 'Nobody yet. Shoot at somebody and let him get away, or be shot down, and he will be here.')]));
    $('kdiary').replaceChildren(...((s.book || []).length ? [...s.book].reverse().slice(0, 14).map((b, i, a) => { const p = el('p', b.text); if (!i || a[i - 1].on !== b.on) p.prepend(el('b', b.on)); return p; }) : [el('p', 'Nothing written yet.')]));
    g.show('book'); $('book').scrollTop = 0; $('kback').focus({ preventScroll: true });
  }
  function foe(s, W, k, q) {
    const b = el('article', null, q.out ? 'over' : ''), t = el('div'), a = real(W, q.id), pic = g.portrait(k); if (pic) { pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', k.look); b.append(pic); }
    const state = q.out ? `${OUT[q.out.how]}, ${q.out.when.replace(/^(Before|After) /, c => c.toLowerCase())}` : about(s, W, q) ? '' : q.back > s.flights ? 'Hurt. He will be back' : a?.left || 'Not here now';
    t.append(el('h4', k.name), ...[state && el('p', state, 'state'), el('p', score(q) + '.'), k.style && el('p', k.style, 'how')].filter(Boolean));
    if (a) { const d = el('details'), l = el('a', a.src[0]); l.href = a.src[1]; l.target = '_blank'; l.rel = 'noopener'; d.append(el('summary', 'The real man'), el('p', a.fact + ' '), l); t.append(d); } b.append(t); return b;
  }
  $('kback').onclick = () => g.back(); return { open };
}
// One line for the orders: who has been seen about
export const seen = (s, war) => known(s, war).sort((a, b) => b.beat + b.met - a.beat - a.met).slice(0, 2).map(q => q.id).join(' and ');
