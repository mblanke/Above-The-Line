// What you see of the flying school: the page in the menu, the instructor's card in flight, and the report afterwards. The lessons themselves are in school.js
import { LESSONS, CONTROLS, BOOKS } from './school.js';
import { keycap } from './controls.js';
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
const read = () => { try { return JSON.parse(localStorage.getItem('atl_school')) || {}; } catch { return {}; } }, NAMES = { sixty: 'Nieuport 17', jasta: 'Albatros D.III' };

export class Classroom {
  // opt: the player's settings; fly(id): start a lesson; show(card), watch(card): from game.js
  constructor({ opt, touch, fly, show, watch, menu }) {
    Object.assign(this, { opt, touch, fly, show }); this.book = read();
    const page = this.page = $('lessons'), card = this.card = $('lesson'); this.go = el('button', 'go'); this.go.onclick = () => fly(this.nextUp()); this.list = el('div'); this.list.id = 'syllabus'; page.append(this.go, this.list);
    this.head = el('p', 'lhead'); this.task = el('p', 'ltask'); this.caps = el('div', 'lkeys'); this.bar = el('div', 'lbar'); this.bar.append(el('i')); this.tip = el('p', 'ltip'); this.tip.setAttribute('role', 'status'); card.append(this.head, this.task, this.caps, this.bar, this.tip);
    // the pause screen gets two more buttons during a lesson
    const row = $('pause').querySelector('.row'), leave = row.lastElementChild; this.again = el('button', '', 'Lesson from the start'); this.skip = el('button', '', 'Skip this step'); for (const b of [this.again, this.skip]) { b.hidden = true; row.insertBefore(b, leave); } this.again.onclick = () => fly(this.run.lesson.id); this.skip.onclick = () => { this.run.skip(); $('resume').click(); };
    const r = $('report'); r.querySelector('#rnext').onclick = () => this.after ? fly(this.after) : menu(); r.querySelector('#ragain').onclick = () => fly(this.run.lesson.id); r.querySelector('#rwatch').onclick = () => watch('report'); $('learnkeys').onclick = () => fly('controls'); $('side').addEventListener('change', () => this.fill()); $('control').addEventListener('change', () => this.fill()); this.fill();
  }
  open(l) { return !l.pedals || this.opt.control !== 'touch'; }
  nextUp(from = -1) { const l = LESSONS.filter((q, i) => i > from && this.open(q)); return (l.find(q => !this.book[q.id]) || l[0])?.id; }
  fill() {
    const done = LESSONS.filter(l => this.book[l.id]).length, up = LESSONS.find(l => l.id === this.nextUp()); set(this.go, done === LESSONS.length ? 'Fly them again' : done ? `Next lesson: ${up.title}` : 'Start with the first lesson'); set($('say-school'), done ? `${done} of ${LESSONS.length} passed` : 'New here? Start here'); set($('schoolplane'), NAMES[this.opt.side] || NAMES.sixty);
    this.list.replaceChildren(...LESSONS.map((l, i) => { const b = el('button'), got = this.book[l.id], can = this.open(l); b.append(el('b', '', `${i + 1}. ${l.title}`), el('em', got ? 'passed' : '', !can ? 'Needs a keyboard or a stick' : got ? got.good ? 'Passed well' : 'Passed' : ''), el('span', '', l.about)); b.disabled = !can; b.dataset.lesson = l.id; b.onclick = () => this.fly(l.id); return b; }));
  }
  caps1(name) { const c = CONTROLS[name], say = c.text || this.opt.control !== 'keys' && c[this.opt.control]; return say ? el('span', 'does', say) : keycap(c.code); }
  // Once a picture. run: the lesson being flown, or null
  draw(run) {
    const on = !!run && !run.result; this.card.hidden = !on; for (const b of [this.again, this.skip]) if (b.hidden === !!run) b.hidden = !run; if (!run) return; this.run = run; if (!on) return;
    set(this.head, `${run.lesson.title}, ${Math.min(run.i + 1, run.steps.length)} of ${run.steps.length}`); set(this.task, run.text); const k = run.keys.join() + this.opt.control; if (this.shown !== k) { this.shown = k; this.caps.replaceChildren(...run.keys.map(q => q === '+' ? el('span', 'and', 'and') : this.caps1(q))); }
    const p = run.progress; this.bar.hidden = p === null; if (p !== null) this.bar.firstChild.style.transform = `scaleX(${p.toFixed(3)})`; this.card.classList.toggle('well', run.praise > 0); const tip = run.praise > 0 ? 'Good.' : run.tip || (run.stepT > 45 ? `Stuck? ${this.touch ? 'Pause' : 'P pauses'}, and you can skip this step there.` : ''); set(this.tip, tip);
  }
  report(run) {
    const q = run.result, l = run.lesson, i = LESSONS.indexOf(l), side = run.side === 'jasta' ? 'jasta' : 'sixty', then = l.then?.[side]; this.run = run; this.card.hidden = true;
    if (q.passed) { const was = this.book[l.id]; this.book[l.id] = { good: q.good || !!was?.good }; try { localStorage.setItem('atl_school', JSON.stringify(this.book)); } catch { /* private window */ } } this.fill();
    set($('rtitle'), q.passed ? q.good ? 'Passed, and well flown' : 'Passed' : q.skipped ? 'Some of it' : run.me.landed ? 'Down in one piece' : 'Not this time'); set($('rlesson'), `Lesson ${i + 1}, ${l.title.toLowerCase()}`); set($('rline'), q.line); $('rrows').replaceChildren(...q.rows.flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)])); $('rrows').hidden = !q.rows.length;
    $('rthen').hidden = !then; if (then) { set($('rfact'), then[0]); $('rsrc').textContent = BOOKS[then[1]][0]; $('rsrc').href = BOOKS[then[1]][1]; }
    this.after = LESSONS.slice(i + 1).find(x => this.open(x))?.id; const next = $('rnext'), again = $('ragain'), ok = q.passed; set(next, this.after ? `Next: ${LESSONS.find(x => x.id === this.after).title.toLowerCase()}` : 'To the squadron'); next.classList.toggle('go', ok); again.classList.toggle('go', !ok); set(again, ok ? 'Fly it again' : 'Try again'); $('rrow').prepend(ok ? next : again); this.show('report'); (ok ? next : again).focus({ preventScroll: true });
  }
}
