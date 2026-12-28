// The page where you put a fight together. What the choices mean is in fight.js; this only draws them and hands the finished fight over.
import { CELL, FLIGHTS, HEIGHTS, HOURS, MACHINES, MOST, PLACES, SKILLS, STARTS, WAVES, WEATHERS, describe, surprise, tidy, title, total, under, warnings } from './fight.js';
import { TYPES } from './sim.js';

const KEPT = 6, ORDER = Object.keys(MACHINES), GROUPS = [['British and French fighters', t => MACHINES[t].side === 'A' && !TYPES[t].gunner], ['German fighters', t => MACHINES[t].side === 'C' && !TYPES[t].gunner], ['Two-seaters', t => !!TYPES[t].gunner]];
const TERMS = [['height', 'Height', HEIGHTS], ['start', 'How it begins', STARTS], ['place', 'Over', PLACES], ['hour', 'Hour', HOURS], ['weather', 'Weather', WEATHERS], ['waves', 'They come', WAVES]];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const shape = type => { const e = el('i', 'sil'), i = ORDER.indexOf(type), rows = Math.ceil(ORDER.length / CELL.n), set = (k, v) => e.style.setProperty('--' + k, v + '%'); set('at', i % CELL.n / (CELL.n - 1) * 100); set('row', rows > 1 ? (i / CELL.n | 0) / (rows - 1) * 100 : 0); set('wide', CELL.n * 100); set('tall', rows * 100); e.setAttribute('aria-hidden', 'true'); return e; };

// opt.fight is the fight on the table, opt.fights the ones kept. fly: takes a finished fight. specs: the aircraft sheets, for the years each was in service
export function setupDesk({ box, tally, opt, save, fly, specs }) {
  let plan = tidy(opt.fight), picking = null; const kept = () => (Array.isArray(opt.fights) ? opt.fights : []).map(tidy);
  const press = (text, k, act, cls = '', label) => { const b = el('button', cls, text); b.type = 'button'; b.dataset.k = k; b.onclick = act; if (label) b.setAttribute('aria-label', label); return b; };
  // Draws the page again and puts the focus back on the same control, or on the one named
  const change = (act, to) => { const at = to || document.activeElement?.dataset?.k; act?.(); plan = tidy(plan); opt.fight = plan; save(); draw(); if (at) (box.querySelector(`[data-k="${CSS.escape(at)}"]`) || box.querySelector('[data-k=fly]')).focus({ preventScroll: !to }); };
  const choose = (list, name, now, k, act) => list.map(([v, word]) => { const l = el('label'), i = el('input'); Object.assign(i, { type: 'radio', name, value: v, checked: v === now }); i.dataset.k = `${k}-${v}`; i.onchange = () => change(() => act(v)); l.append(i, el('span', '', word)); return l; });
  const years = type => { const s = specs()?.[type]; if (!s?.service_from) return ''; const a = s.service_from.slice(0, 4), b = (s.service_to || '').slice(0, 4); return b && b !== a ? `${a} to ${b}` : a; };
  // The name is the button; the drawing beside it takes a click too
  const machine = (type, who, k) => { const b = press(null, k, () => { picking = k; draw(); (box.querySelector('.chart [aria-pressed=true]') || box.querySelector('.chart button')).focus({ preventScroll: true }); box.querySelector('.chart').scrollIntoView({ block: 'nearest' }); }, 'machine', `${who}: ${TYPES[type].name}. Change`); b.append(el('b', '', TYPES[type].name)); if (picking === k) b.classList.add('on'); const s = shape(type); s.onclick = () => b.click(); return [s, b]; };

  function side(k, head) {
    const mine = k === 'ours', out = el('div', 'side'), n = total(plan, k), h = el('h3', '', head); h.append(el('small', '', n === 1 ? (mine ? 'you alone' : 'one aircraft') : `${n} aircraft`)); out.append(h);
    if (mine) { const r = el('div', 'flight you'); r.append(...machine(plan.mine, 'Your machine', 'mine'), el('p', '', 'You')); out.append(r); }
    plan[k].forEach((f, i) => {
      const r = el('div', 'flight'), step = el('div', 'step'), last = !mine && plan[k].length === 1, one = f.n === 1, name = TYPES[f.type].name, less = press(one ? '×' : '−', `${k}-${i}-less`, () => change(() => { if (one) plan[k].splice(i, 1); else f.n--; }), '', one ? `Remove the ${name}` : `One ${name} fewer`), more = press('+', `${k}-${i}-more`, () => change(() => f.n++), '', `One more ${name}`); less.disabled = one && last; more.disabled = n >= MOST;
      step.append(less, el('b', '', f.n), more); const s = el('fieldset', 'skill'); s.setAttribute('aria-label', `Pilots of the ${name}`); s.append(...choose(SKILLS, `sk-${k}-${i}`, f.skill, `${k}-${i}-skill`, v => f.skill = v)); r.append(...machine(f.type, mine ? 'With you' : 'Against you', `${k}-${i}`), step, s); out.append(r);
    });
    if (plan[k].length < FLIGHTS && n < MOST) out.append(press(plan[k].length ? 'Add another flight' : 'Add wingmen', `${k}-add`, () => change(() => plan[k].push(mine && !plan[k].length ? { type: plan.mine, n: 1, skill: '.6' } : { ...plan[k].at(-1), n: 1 }), `${k}-${plan[k].length}`), 'add')); return out;
  }
  function chart() {
    const [k, i] = picking.split('-'), now = k === 'mine' ? plan.mine : plan[k][i].type, out = el('div', 'chart'), head = el('div', 'charthead'), back = to => change(() => { if (to) k === 'mine' ? plan.mine = to : plan[k][i].type = to; picking = null; }, k === 'mine' ? 'mine' : `${k}-${i}`);
    head.append(el('h3', '', k === 'mine' ? 'Choose your machine' : k === 'ours' ? 'Choose who flies with you' : 'Choose who you meet'), press('Back', 'back', () => back())); out.append(head);
    for (const [name, is] of GROUPS) { const g = el('div', 'group'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); out.append(el('p', 'groupname', name)); for (const t of ORDER.filter(is)) { const b = press(null, 'pick-' + t, () => back(t)); b.setAttribute('aria-pressed', t === now); b.append(shape(t), el('b', '', TYPES[t].name), el('small', '', years(t))); g.append(b); } out.append(g); }
    out.append(el('p', 'note', 'All drawn to one scale. The years are when each was in service. Nothing stops you mixing them.')); return out;
  }
  function terms() { const out = el('div', 'terms'); for (const [k, name, list] of TERMS) { const f = el('fieldset'); f.append(el('legend', '', name), ...choose(list, 'fight-' + k, plan[k], k, v => { plan[k] = v; if (k === 'weather') plan = under(plan); })); out.append(f); } return out; }
  function draw() {
    const sides = el('div', 'sides'); sides.append(side('ours', 'Your side'), side('theirs', 'Their side')); const foot = el('div', 'orders'), row = el('div', 'row'), list = kept(), have = list.some(p => title(p) === title(plan) && describe(p) === describe(plan)), say = el('p', '', describe(plan)); say.setAttribute('role', 'status');
    foot.append(say, ...warnings(plan).map(w => el('p', 'warn', w))); const keep = press(have ? 'Kept' : 'Keep it', 'keep', () => change(() => { opt.fights = [tidy(plan), ...list].slice(0, KEPT); }), '', have ? 'This fight is kept' : 'Keep this fight'); keep.disabled = have;
    row.append(press('Fight', 'fly', () => { picking = null; draw(); fly(tidy(plan)); }, 'go'), press('Surprise me', 'surprise', () => change(() => { picking = null; plan = surprise(); })), keep); foot.append(row);
    const parts = [el('h2', '', 'Build a fight'), sides, picking ? chart() : terms()];
    if (list.length && !picking) { const s = el('div', 'kept'); s.append(el('h3', '', 'Fights you kept')); list.forEach((p, i) => { const r = el('div'); r.append(press(title(p), `kept-${i}`, () => change(() => { plan = p; })), press('Remove', `drop-${i}`, () => change(() => { opt.fights = list.filter((_, j) => j !== i); }), 'drop', `Remove ${title(p)}`)); s.append(r); }); parts.push(s); }
    if (!picking) parts.push(foot); box.replaceChildren(...parts); tally.textContent = `${total(plan, 'ours')} against ${total(plan, 'theirs')}`;
  }
  box.addEventListener('keydown', e => { if (e.code !== 'Escape' || !picking) return; e.stopPropagation(); e.preventDefault(); box.querySelector('[data-k=back]').click(); });      // Escape puts the chart away first, then the page
  // drawn once the menu stands: the words about the clouds ask for the lie of the land, which takes a moment to lay out
  return { draw, get plan() { return plan; }, set plan(p) { plan = tidy(p); draw(); } };
}
