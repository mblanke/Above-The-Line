// The challenges as you see them: the page in the menu, your best scores, the board while you fly, and the medal afterwards. The rules are in challenges.js.
import { CHALLENGES, MEDALS, better, challenge, clock, medalOf, told } from './challenges.js';
import { TYPES } from './sim.js';

const $ = id => document.getElementById(id),
  el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  },
  set = (e, v) => {
    if (e.textContent !== v) e.textContent = v;
  };
const KEY = 'atl_arcade',
  KEEP = 5;
const IDS = Object.keys(CHALLENGES);

// What was saved, by whatever version, comes out as scores that can be shown
export function tidy(book) {
  const out = {};
  for (const id of IDS) {
    const q = book?.[id];
    const list = (Array.isArray(q?.list) ? q.list : []).filter(v => Number.isFinite(v) && v >= 0);
    out[id] = {
      list: list.sort((a, b) => (better(id, a, b) ? -1 : 1)).slice(0, KEEP),
      splits: Array.isArray(q?.splits) ? q.splits.filter(Number.isFinite) : null,
    };
  }
  return out;
}
// Puts a score in its place. Returns that place, 0 for a new best, or -1 when it did not make the list
export function enter(book, id, score, splits = null) {
  if (score == null || (!CHALLENGES[id].time && score <= 0)) return -1;
  const l = book[id].list;
  let i = l.findIndex(v => better(id, score, v));
  if (i < 0) i = l.length;
  if (i >= KEEP) return -1;
  l.splice(i, 0, score);
  l.length = Math.min(l.length, KEEP);
  if (!i) book[id].splits = splits ? [...splits] : null;
  return i;
}
const read = () => {
  try {
    return tidy(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return tidy(null);
  }
};

// A round medal on a striped ribbon. m: 0 gold, 1 silver, 2 bronze, 3 not won yet
export function medal(m, id) {
  const e = el('span', `amedal m${m}`);
  e.setAttribute('role', 'img');
  e.setAttribute('aria-label', m < 3 ? `${MEDALS[m]} medal` : 'No medal yet');
  e.innerHTML = `<svg viewBox="0 0 60 92" aria-hidden="true"><path class="rib" d="M14 0h32l-5 40H19z"/><path class="stripe" d="M25 0h10l-1.6 40h-6.800z"/><circle class="rim" cx="30" cy="62" r="27"/><circle class="face" cx="30" cy="62" r="22.500"/>${SIGN[id]}</svg>`;
  return e;
}
const SIGN = {
  waves: '<path class="sign" d="M12 54h36v5H12zM12 62h36v5H12zM12 70h36v5H12zM27 48h6v32h-6z"/>',
  balloons: '<path class="sign" d="M30 46c9 0 14 6 14 12 0 8-7 11-11 15h-6c-4-4-11-7-11-15 0-6 5-12 14-12zM26 75h8v6h-8z"/>',
  race: '<path class="sign" d="M17 46h4v33h-4zM39 46h4v33h-4zM21 48h18l-3 9-3-6-3 6-3-6-3 6z"/>',
  gunnery: '<path class="sign" fill-rule="evenodd" d="M30 46a16 16 0 1 0 .1 0zM30 51a11 11 0 1 1-.1 0zM30 56a6 6 0 1 0 .1 0z"/>',
};

export class Arcade {
  // fly(make, line): start a flight; again(): the same one at once
  constructor({ fly, again }) {
    Object.assign(this, { fly, again });
    this.book = read();
    this.page = $('challenges');
    const b = (this.board = el('div'));
    b.id = 'board9';
    b.hidden = true;
    this.big = el('b');
    this.small = el('span');
    this.gain = el('em');
    b.append(this.big, this.gain, this.small);
    $('hud').append(b);
    const row = $('pause').querySelector('.row');
    this.restart = el('button', '', 'Start over');
    this.restart.hidden = true;
    this.restart.onclick = () => again();
    row.insertBefore(this.restart, row.lastElementChild);
    this.fill();
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.book));
    } catch {
      /* private window */
    }
  }
  start(id) {
    this.fly(
      () => challenge(id, { best: this.book[id].list.length ? { score: this.book[id].list[0], splits: this.book[id].splits } : null }),
      CHALLENGES[id].title,
    );
  }
  fill() {
    const won = IDS.filter(id => medalOf(id, this.book[id].list[0]) < 3).length;
    set($('say-challenges'), won ? `${won} of ${IDS.length} medals` : 'Against the clock');
    this.page.replaceChildren(
      ...IDS.map(id => {
        const C = CHALLENGES[id],
          best = this.book[id].list[0],
          m = medalOf(id, best),
          b = el('button', 'dare'),
          words = el('span', 'words');
        b.dataset.challenge = id;
        words.append(el('b', '', C.title), el('span', '', `${C.say} You fly the ${TYPES[C.mine].name}.`));
        const goal = m ? `${MEDALS[m - 1]}: ${told(id, C.medals[m - 1])}` : 'Gold won';
        words.append(el('span', 'tally', `Your best: ${told(id, best).toLowerCase()}. ${goal}`));
        b.append(medal(m, id), words);
        b.onclick = () => this.start(id);
        return b;
      }),
    );
  }
  // Once a picture
  draw(run) {
    const on = !!run?.arcade;
    if (this.board.hidden === on) this.board.hidden = !on;
    if (this.restart.hidden === on) this.restart.hidden = !on;
    if (!on) return;
    set(this.big, run.board.big);
    set(this.small, run.board.small);
    const g = run.gain,
      show = !!g && run.b.t - g.t < 1.6;
    if (g !== this.last) {
      this.last = g;
      this.gain.classList.remove('on');
      if (g) {
        set(this.gain, g.n ? `+${g.n}` : g.text);
        void this.gain.offsetWidth;
        this.gain.classList.toggle('bad', g.bad || /^\+\d+\.\d/.test(g.text || ''));
      }
    }
    this.gain.classList.toggle('on', show);
  }
  // On the page after the flight: the medal, and where this one stands among your best
  finish(run) {
    const id = run.arcade,
      C = CHALLENGES[id];
    if (run.placed === undefined) {
      run.placed = enter(this.book, id, run.score, run.splits);
      this.save();
      this.fill();
    }
    const m = medalOf(id, run.score),
      box = el('div', 'result'),
      side = el('div'),
      list = el('ol');
    const big = el('p', 'score', run.score == null ? 'No time' : told(id, run.score));
    const next = C.medals[m - 1],
      say = run.placed === 0 ? 'Your best yet.' : '',
      more =
        m === 0 ? 'Gold.' : m < 3 ? `${MEDALS[m]}. ${MEDALS[m - 1]} takes ${told(id, next)}.` : `Bronze takes ${told(id, C.medals[2])}.`;
    side.append(big, el('p', '', `${say ? say + ' ' : ''}${more}`));
    this.book[id].list.forEach((v, i) => {
      const l = el('li', i === run.placed ? 'now' : '', C.time ? clock(v) : v.toLocaleString('en-GB'));
      list.append(l);
    });
    if (this.book[id].list.length) side.append(el('p', 'when', 'Your five best'), list);
    box.append(medal(m, id), side);
    $('endplates').replaceChildren(box);
  }
}
