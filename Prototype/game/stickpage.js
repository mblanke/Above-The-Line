// The list of what each button of the stick does, on the Controls page. Press a line, press a button, done.
// A line lights up while its button is down, so a stick can be learned by pressing things. The rules are in buttons.js.
import { BUTTONS } from './controls.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// save: called after every change
export function jobsPage(box, sticks, save) {
  const say = el('p', 'jobsay'), grid = el('div', 'jobs'), back = el('button', '', 'The usual buttons'), rows = {}; say.setAttribute('role', 'status'); let asked = null, was = '';
  box.append(el('h3', '', 'What each button does'), say, grid, el('div', 'row')); box.lastChild.append(back);
  const usual = 'Press a line, then the button you want for it. A line lights up while its button is held down.';
  const draw = () => {
    const all = sticks.jobs(), key = JSON.stringify([all, asked]); if (key === was) return; was = key;
    for (const j of all) {
      const r = rows[j.id] ||= row(j), on = asked === j.id; r.name.textContent = on ? 'Press a button…' : j.name || 'none'; r.line.classList.toggle('asked', on); r.line.classList.toggle('none', !j.name && !on);
      r.off.hidden = !j.name && !on; r.off.textContent = on ? 'Leave it' : 'Clear'; r.off.setAttribute('aria-label', on ? 'Leave it as it was' : `No button for: ${j.does}`);
    }
  };
  function row(j) {
    const wrap = el('div', 'job'), line = el('button', 'line'), name = el('b'), off = el('button', 'off'); line.append(el('span', '', j.does), name); wrap.append(line, off); grid.append(wrap);
    line.onclick = () => { if (asked === j.id) return stop(); if (!sticks.choose(j.id)) { say.textContent = 'No stick found yet. Plug it in and press any button on it.'; return; } asked = j.id; say.textContent = `Now press the button for: ${j.does}.`; draw(); };
    off.onclick = () => { if (asked === j.id) return stop(); sticks.clear(j.id); say.textContent = `No button for: ${j.does}.`; asked = null; line.focus(); save(); draw(); }; return { line, name, off };
  }
  const stop = () => { sticks.choose(null); asked = null; say.textContent = usual; draw(); };
  back.onclick = () => { sticks.reset(); asked = null; say.textContent = 'The usual buttons are back.'; save(); draw(); };
  addEventListener('keydown', e => { if (e.code === 'Escape' && asked) { e.stopImmediatePropagation(); e.preventDefault(); stop(); } }, true);
  say.textContent = usual; BUTTONS.rows = () => sticks.jobs().filter(j => j.name && j.id !== 'guard').map(j => j.id === 'chute' ? [chute() || j.name, chute() ? 'Hold both together to jump by parachute' : 'Parachute: it needs a second button'] : [j.name[0].toUpperCase() + j.name.slice(1), j.does]);
  const chute = () => { const a = sticks.name('chute'), b = sticks.name('guard'); return a && b ? `${a} and ${b}` : ''; };
  return {
    // Every frame while the page is open
    step() {
      if (asked && !sticks.want) { asked = null; say.textContent = usual; }     // a setup or a flight came in between
      const got = asked && sticks.wanted(), does = k => sticks.jobs().find(j => j.id === k)?.does;
      if (got) { asked = null; const lost = got.taken.map(does).filter(Boolean); say.textContent = `${does(got.k)}: ${got.name}.${lost.length ? ` That button did something else before, so this has no button now: ${list(lost)}.` : ''}`; save(); }
      draw(); const down = sticks.down(); for (const k in rows) rows[k].line.classList.toggle('down', down.includes(k));
    },
    jump: control => control === 'stick' && chute() ? `hold ${chute()}` : 'hold Backspace',
  };
}
