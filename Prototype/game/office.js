// The career's screens: a page between the parts of the war, and the desk where you give orders. The rules are in command.js.
import { Mission, fresh } from './campaign.js';
import { ahead, grade, missing } from './ranks.js';
import { board } from './patrols.js';
import { planner } from './planmap.js';
import { salt } from './named.js';
import { settleUp, verdict } from './planning.js';
import { SECTORS, chance, pick, threat } from './longwar.js';
import { aftermath, christen, flight, note } from './rivals.js';
import { COMMAND, HEIGHTS, LEAD, ORDERS, SECOND, errand, flown, muster, partOf, place, plan, pool, refill, report, DEPUTY, standing, tally, wanted } from './command.js';

const HTML = `<section class="card wide" id="office" hidden><div class="typed"><p class="unit"><b id="ohead"></b><span id="owhen"></span></p><p class="note" id="ohelp"></p><div class="men" id="omen"></div></div><div><fieldset id="oheight"><legend>Height</legend></fieldset><fieldset id="oorders"><legend>Orders to your flight</legend></fieldset><fieldset id="osecond"><legend>The second flight</legend></fieldset><p class="note" id="osay" role="status"></p><p id="owing"></p><div class="row"><button class="go" id="ofly">Take off</button><button id="ostay">Stay down today</button><button id="oback">Back</button></div></div></section>
<section class="card" id="chapter" hidden><p class="when" id="chwhen"></p><h2 id="chhead"></h2><p id="chtext"></p><p class="note" id="chnote"></p><div class="row"><button class="go" id="chgo">Go on</button><button class="home">Menu</button></div></section>`;
const SHORT = { patrol: 'patrol', escort: 'escort', intercept: 'two-seaters', balloon: 'balloon', look: 'reconnaissance', strafe: 'trenches' };
const START = `<fieldset id="startat"><legend>Start in</legend></fieldset><fieldset id="startas"><legend>Arrive as</legend></fieldset>`;

// g: what the game lends us: $, el, show, camp(), war(), save(), fly(plan), debrief(result), ease(), names of aircraft
export function career(g) {
  const { $, el, show } = g, C = g.camp, S = g.war; $('brief').insertAdjacentHTML('beforebegin', HTML); $('whobox').insertAdjacentHTML('beforeend', START); let P = null, busy = 0; const from = { at: 0, as: 0 };
  const radios = (box, name, list, value, pick) => { const l = $(box).querySelector('legend'); $(box).replaceChildren(l, ...list.map(([v, text, off]) => { const L = el('label'), i = el('input'); i.type = 'radio'; i.name = name; i.value = v; i.checked = v === value; i.disabled = !!off; i.onchange = () => pick(v); L.append(i, el('span', text)); return L; })); };
  // the planning table: from there to the desk, or straight to the aircraft
  const table = planner({ ...g, radios, desk: p => office(p), go: p => { muster(S(), C()); P = { ...plan(S(), C()), ...p }; P.skill = skills(); g.fly(P); } });
  const TITLES = () => C().posts || ['New pilot', C().side === 'A' ? 'Flight commander' : 'Kette leader', C().side === 'A' ? 'Squadron commander' : 'Staffel leader'];
  // ---------- starting ----------
  function drawStart() { radios('startat', 'startat', C().parts.map((p, i) => [i, p.name]), from.at, v => { from.at = v; if (!v && from.as === 2) from.as = 1; drawStart(); $('startat').querySelector('input:checked').focus(); }); radios('startas', 'startas', TITLES().map((t, i) => [i, t, i === 2 && !from.at && !C().endless]), from.as, v => from.as = v); }
  function begin(name) { const s = fresh(name), at = place(C(), C().parts[from.at].start); s.day = from.as === 2 ? Math.max(at, place(C(), C().vacancy)) : at; s.rank = from.as ? from.as + 1 : 0; if (s.rank) { delete s.grade; grade(s, C()); } s.rep = from.as === 2 ? 6 : 0; s.read = from.at ? from.at - 1 : 0; from.at = from.as = 0; return s; }
  // ---------- between the parts of the war ----------
  function chapter(then) {
    const s = S(), k = partOf(C(), s.day), p = C().parts[k]; if (!p.text || (s.read || 0) >= k) return false; const ride = C().missions[s.day].ride || C().type; s.read = k; $('chwhen').textContent = p.when; $('chhead').textContent = p.title; $('chtext').textContent = p.text; $('chnote').textContent = `You fly the ${g.name(ride)}. ${C().ground || 'The ground and the front line are still those of April 1917.'}`; show('chapter'); $('chgo').onclick = () => { g.save(); then(); }; $('chgo').focus(); return true;
  }
  // ---------- the desk ----------
  const wide = () => S().rank >= COMMAND, say = t => $('osay').textContent = t;
  function office(given = null) { const s = S(); muster(s, C()); g.save(); P = { ...plan(s, C()), ...given }; $('oheight').hidden = !!given; back = given ? table.open : g.brief; draw(); say(given ? '' : HEIGHTS[P.height][1]); show('office'); $('ofly').focus(); if (!s.pending) return; hold(true);
    second((t, home) => { if (!home) return say(t); hold(false); P.men = P.men.filter(m => !s.lost[m]); refill(s, C(), P); draw(); say(t || HEIGHTS[P.height][1]); $('ofly').focus(); }); }
  function draw() {
    const s = S(), d = flight(C(), s), all = pool(s, C()), mine = all.filter(m => P.men.includes(m.name)), rest = all.filter(m => !P.men.includes(m.name)), at = document.activeElement?.dataset?.man;
    $('owhen').textContent = `${d.date}. ${d.title}`; $('ohead').textContent = wide() ? `Your ${C().side === 'A' ? 'squadron' : 'Staffel'}` : `Your ${C().side === 'A' ? 'flight' : 'Kette'}`; $('ohelp').textContent = `Pick up to ${P.seats} to fly with you. The bar is how good a man is. ${wide() ? 'Three flights without a rest and it shows.' : 'Leave a tired man behind and he recovers.'}`;
    $('omen').replaceChildren(...[...mine, ...rest].map(m => { const on = P.men.includes(m.name), two = P.away.includes(m.name), b = el('button', null, two ? 'two' : ''), bar = el('i'), fill = el('b'); fill.style.width = `${Math.round(m.skill * 100)}%`; bar.append(fill); b.type = 'button'; b.dataset.man = m.name; b.setAttribute('aria-pressed', on); b.append(el('span', on ? '✓' : ''), el('span', m.name), bar, el('small', on && m.worn ? 'Worn out' : on ? 'With you' : two ? 'Second flight' : m.worn ? 'Worn out' : m.tired ? 'Tired' : 'Resting')); b.setAttribute('aria-label', `${m.name}, ${on ? 'with you' : two ? 'second flight' : 'not flying'}${m.worn ? ', worn out' : ''}`); b.onclick = () => { if (on) P.men = P.men.filter(n => n !== m.name); else if (P.men.length < P.seats) P.men.push(m.name); else return say(`You have ${P.seats} places. Leave somebody behind first.`); refill(s, C(), P); say(m.worn && !on ? `${m.name} has flown ${m.tired} times without a rest. His hands shake.` : ''); draw(); }; return b; }));
    if (at) [...$('omen').children].find(b => b.dataset.man === at)?.focus({ preventScroll: true });
    const pick = (key, set) => v => { P[key] = v; if (key === 'second') { refill(s, C(), P); draw(); } say(set[v][1]); $(`o${key}`).querySelector('input:checked')?.focus({ preventScroll: true }); }, opts = set => Object.entries(set).map(([k, [t]]) => [k, t]);
    radios('oheight', 'oheight', opts(HEIGHTS), P.height, pick('height', HEIGHTS)); radios('oorders', 'oorders', opts(ORDERS), P.orders, pick('orders', ORDERS)); $('osecond').hidden = $('ostay').hidden = !wide(); if (wide()) radios('osecond', 'osecond', opts(SECOND), P.second, pick('second', SECOND)); $('ostay').disabled = !P.men.length;
    $('owing').textContent = wide() ? `${standing(s, C())}. Today it wants the second flight to ${{ escort: 'look after the camera machines', patrol: 'go looking for a fight' }[wanted(s, C())]}.${C().id === 'sixty' && s.scold % 3 === 2 ? ' You have crossed the lines too often lately, and it has noticed.' : ''}` : ''; $('owing').hidden = !wide();
  }
  let back = g.brief; $('oback').onclick = () => back(); $('ofly').onclick = () => { if (!busy) { P.skill = skills(); g.fly(P); } };
  const skills = () => Object.fromEntries(pool(S(), C()).map(m => [m.name, m.skill]));
  // Flies something in the background, a few milliseconds at a time
  function away(job, done, tell) { const id = ++busy; const turn = () => { if (id !== busy) return; const t = performance.now(); let q; do q = job.next(); while (!q.done && performance.now() - t < 14); if (q.done) { busy = 0; done(q.value); } else { tell?.(q.value); setTimeout(turn, 4); } }; setTimeout(turn, 30); }
  $('ostay').onclick = () => { if (busy) return; const s = S(), [leader, ...men] = P.men; P.skill = skills(); hold(true); away(flown(Mission, flight(C(), s), C(), { leader, men, skill: P.skill, lost: s.lost, ease: g.ease() * DEPUTY, seed: seed(s), orders: P.orders, height: P.height, way: P.way }), r => { free(); g.debrief({ ...r, absent: true, claims: r.claims }); }, t => say(`${leader} has taken them out. You wait on the grass. ${Math.floor(t / 60)} minutes gone.`)); };
  const hold = on => { for (const b of ['ofly', 'ostay', 'oback']) $(b).disabled = on; }, free = () => hold(false), seed = s => s.day * 97 + (s.sorties || 0) * 31 + s.flights * 13 + salt(s) + 5;
  // Leaving a screen stops whatever was being flown for it
  function stop() { busy = 0; free(); }
  // ---------- afterwards ----------
  // Call right after settle(). Tired men, losses, and a second flight that comes home a moment later
  function after(r, before) {
    const s = S(), led = before.rank >= LEAD && P, d = before.sortie || C().missions[before.day], mine = r.absent ? P.men : led ? P.men : d.flight.filter(m => !before.lost.includes(m)), two = before.rank >= COMMAND && P, says = aftermath(s, C(), r, d); if (P && r.plan) says.unshift(...settleUp(C(), s, d, P, r).slice(0, 2)); r.held = P && r.plan && !r.absent ? verdict(C(), d, P, r.plan) : []; delete s.scheme; tally(s, C(), mine, r.lost, two ? P.away : [], !!before.sortie); s.pending = two ? { kind: P.second, asked: before.asked, men: P.away, skill: P.skill || {}, day: before.day, made: !!before.sortie, on: d.date, seed: seed(s) } : null; P = null; if (C().endless) says.unshift(...C().turn(s, r, d)); says.push(...christen(s, C(), d.date)); muster(s, C()); g.save(); return says;
  }
  // Finishes the second flight and hands over one line about it. Safe to call again after a reload
  function second(tell) {
    const s = S(), q = s?.pending; if (!q) return tell(''); const end = two => { if (S() !== s || s.pending !== q) return; const text = report(s, C(), q.kind, q.asked, two, q.made); s.pending = null; if (C().endless) C().second(s, two); if (text) note(s, q.on || '', text); christen(s, C(), q.on); muster(s, C()); g.save(); tell(text, true); }; if (q.men.length < 2) return end(null); const [leader, ...men] = q.men; tell(`${leader}'s flight is not back yet.`);
    away(flown(Mission, errand(C(), q.day, q.kind), C(), { leader, men, skill: q.skill, ease: g.ease(), seed: q.seed }), end);
  }
  // ---------- what to fly today: the next historical mission, or an ordinary patrol first ----------
  function choose(redraw) {
    const s = S(); if (C().endless) return duties(redraw); const next = C().missions[s.day], list = board(C(), s); radios('choice', 'choice', [...(next ? [[-1, `Mission: ${next.title}`]] : []), ...(table.may(list[0]) ? [[99, 'Plan one yourself']] : []), ...list.map((d, i) => [i, d.title])].slice(0, 4), s.sortie?.planned ? 99 : s.sortie ? list.findIndex(d => d.kind === s.sortie.kind) : -1, v => { if (v === 99) table.start(); else s.sortie = v < 0 ? null : list[v]; g.save(); redraw(); $('choice').querySelector('input:checked')?.focus({ preventScroll: true }); });
    $('choicesay').textContent = next ? 'The mission, or patrols first, as many as you like' : 'The missions are done. Patrols go on as long as you like'; ladder($('bnext'));
  }
  // In the long war: three orders for today, each at another piece of the front, and every one of them moves the war on
  function duties(redraw) {
    const s = S(), f = s.front; radios('choice', 'choice', [...f.orders.map((d, i) => [i, d.duel ? d.title : `${SECTORS[d.sector].short}: ${SHORT[d.kind] || d.title}`]), ...(table.may(f.orders[0]) ? [[99, 'Plan one yourself']] : [])], s.sortie?.planned ? 99 : f.pick, v => { if (v === 99) table.start(); else pick(C(), s, v); g.save(); redraw(); $('choice').querySelector('input:checked')?.focus({ preventScroll: true }); });
    $('choicesay').textContent = `${threat(C(), f)}. ${chance(f)}`; ladder($('bnext'));
  }
  // The rungs of the ladder in a row, how far you are towards the next one, and what is missing in words
  function ladder(box, up = null) {
    const s = S(), L = C().ladder, g = grade(s, C()), m = missing(s, C()), row = el('span', null, 'rungs'); row.setAttribute('aria-hidden', true);
    L.forEach((q, i) => { const b = el('i', null, i === up ? 'new' : i <= g ? 'on' : ''); b.title = q.name || q.rank; if (i === g + 1) { const f = el('b'); f.style.width = `${Math.round(m.part * 100)}%`; b.append(f); } row.append(b); });
    box.replaceChildren(el('b', L[g].rank), row, el('span', ahead(s, C()))); return box;
  }
  const mark = () => { const s = S(); return { rank: s.rank, grade: grade(s, C()), day: s.day, sortie: s.sortie, lost: Object.keys(s.lost), asked: s.rank >= COMMAND ? wanted(s, C()) : null }; };
  return { begin, newcomer: () => { const s = fresh(); s.rank = from.as ? from.as + 1 : 0; if (s.rank) delete s.grade; grade(s, C()); return s; }, choose, ladder, ahead: () => ahead(S(), C()), extra: () => { muster(S(), C()); S().sortie = board(C(), S())[0]; }, chapter, office, table, after, second, mark, stop, drawStart, get plan() { return P; }, set plan(p) { P = p; }, reset: () => { from.at = from.as = 0; } };
}
