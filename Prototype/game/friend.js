// The page where two people meet: one opens a fight and gets a code, the other types it in. Then both choose a machine, and the one who opened it sets the fight and starts it.
// The line itself is the Windows app's (App/shell/wire.cjs); what goes over it is in friendly.js, and the fight in shared.js
import { HEIGHTS, HOURS, MACHINES, PLACES, SKILLS, STARTS, WEATHERS, row } from './fight.js';
import { TYPES } from './sim.js';
import { FLYABLE, FOES, Line, MODES, PROTOCOL, machine, readWord, tidy } from './friendly.js';
import { Shared } from './shared.js';
import { clean } from './named.js';

const NEWEST = 'https://github.com/mblanke/Above-The-Line/releases/tag/windows';
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const COUNT = n => Array.from({ length: n }, (_, i) => [i, String(i)]);
const TERMS = [
  ['mode', 'The fight', MODES],
  ['foes', 'Enemies', COUNT(9).slice(1), 'together'],
  ['skill', 'Their pilots', SKILLS, 'together'],
  ['start', 'How it begins', STARTS, 'together'],
  ['height', 'Height', HEIGHTS],
  ['place', 'Over', PLACES],
  ['hour', 'Hour', HOURS],
  ['weather', 'Weather', WEATHERS],
];
const an = type => `${/^[AEFHLMNRSX]\.|^[AEIOU]/.test(TYPES[type].name) ? 'an' : 'a'} ${TYPES[type].name}`;
// The fight in words, for the one who did not set it
export function told(p) {
  const q = tidy(p),
    word = (list, v) => row(list, v)[1],
    men = { '.25': 'green pilots', '.6': 'veterans', '.97': 'aces' }[q.skill],
    who =
      q.mode === 'against'
        ? `Against each other${q.mates ? `, each with ${q.mates} more` : ''}`
        : `Together${q.mates ? `, with ${q.mates} more` : ''}, against ${q.foes === 1 ? an(q.foe) : `${q.foes} ${TYPES[q.foe].name}, ${men}`}`;
  return `${who}. Over ${q.place}, ${word(HEIGHTS, q.height)} up. ${row(HOURS, q.hour)[2]}, ${row(WEATHERS, q.weather)[2]}.${q.mode === 'together' ? ` ${word(STARTS, q.start)}.` : ''}`;
}
// How far the code reaches, and what to do if that is not far enough
const elsewhere = port => `To fly over the internet, let your friend open the fight instead. Or open UDP port ${port} in your router by hand, stop here, and type your own internet address before you open the fight again.`;
const REACH = {
  internet: () => ['It works over the internet. Your router lets your friend in while this fight is open, and shuts that door when you stop.'],
  given: r => [`It leads to the address you typed. UDP port ${r.port} has to be open there.`],
  none: r => ['It works only inside your home, because your router did not answer.', elsewhere(r.port)],
  refused: r => ['It works only inside your home, because your router will not let anybody in.', elsewhere(r.port)],
  shared: r => ['It works only inside your home, because your provider shares one internet address among several homes.', 'To fly over the internet, let your friend open the fight instead.'],
};
const WRONG = {
  code: 'That is not a whole code. It has four groups of five letters and numbers.',
  address: 'That is not an internet address. It looks like four numbers with dots between them. Leave it empty if you do not know it.',
  broken: 'The game could not open a line on this computer.',
  nobody: 'Nobody answered. Is the fight still open, and is the code right? If Windows asks whether the game may use the network, allow it, on both computers.',
};

// app: the line, or nothing in a browser. fly(make): starts the flight that make() gives. free(): can a flight start now? page(): shows this page. tell: the word on the cover
export function setupFriend({ box, tell, opt, save, app, name, fly, free, page }) {
  const mine = () => (opt.friend ||= {}),
    keep = change => {
      Object.assign(mine(), change);
      save();
    };
  let state = 'closed', // closed, opening, open (waiting with a code), looking, met
    hosting = false,
    door = null, // { code, reach, why, port }
    line = null,
    timer = 0,
    him = null, // { protocol, name, mine }
    plan = tidy(mine().plan),
    fight = null, // { id, run, early: words that came before the flight was made }
    tally = [0, 0],
    note = '';
  const myName = () => clean(mine().name) || name() || 'Your friend',
    myMachine = () => machine(mine().mine || opt.mine),
    same = () => him && him.protocol === PROTOCOL,
    me = () => line?.say({ k: 'me', protocol: PROTOCOL, name: myName(), mine: myMachine() });

  function meet() {
    const now = (line = new Line({ host: hosting, send: b => line === now && app.send(b), hear: w => line === now && hear(readWord(w)), sky: b => line === now && fight?.run?.sky(b) }));
    him = null;
    note = '';
    state = 'met';
    clearInterval(timer);
    timer = setInterval(() => (now.dead ? lost('silent') : now.pump()), 50);
    me();
    if (hosting) line.say({ k: 'plan', plan });
    draw();
  }
  function lost(why) {
    const n = him?.name || 'Your friend';
    clearInterval(timer);
    if (line?.dead) hang();
    line = null;
    fight?.run?.end('none', 'lost');
    fight = null;
    state = hosting && door ? 'open' : 'closed';
    note = (why === 'left' ? `${n} has gone.` : `The line to ${n} went dead.`) + (state === 'open' ? ' The same code still works.' : '');
    draw();
  }
  function hear(w) {
    if (!w) return;
    if (w.k === 'me') {
      if (him && him.name !== w.name) tally = [0, 0];
      const first = !him;
      him = w;
      if (first) return draw(hosting ? 'fight' : 'mine');
    } else if (w.k === 'plan' && !hosting) plan = w.plan;
    else if (w.k === 'start' && !hosting) return begin(w);
    else if (w.k === 'busy' && hosting && fight?.id === w.id) {
      if (fight.run) fight.run.end('none', 'busy');
      else fight.early.push(w);
      return;
    } else if ('id' in w) {
      if (fight?.id !== w.id) return;
      if (fight.run) fight.run.hear(w);
      else if (fight.early.length < 300) fight.early.push(w);
      return;
    }
    draw();
  }
  // Both computers make the same fight from this one word
  function begin(w) {
    if (!same()) return;
    if (!hosting && !free()) return void line.say({ k: 'busy', id: w.id });
    const now = (fight = { id: w.id, run: null, early: [] }),
      l = line,
      names = hosting ? [myName(), him.name] : [him.name, myName()];
    fly(() => {
      const run = (now.run = new Shared({ ...w, hosting, names, say: q => l.say(q), show: b => l.pump(b), time: () => l.time }));
      for (const q of now.early) q.k === 'busy' ? run.end('none', 'busy') : run.hear(q);
      if (line !== l) run.end('none', 'lost'); // he went while the world was being laid out
      return run;
    });
  }
  // The one who opened it starts the fight, and flies it again
  function launch() {
    if (!hosting || !same() || !free()) return;
    const w = { k: 'start', id: 1 + Math.floor(Math.random() * 1e9), seed: Math.floor(Math.random() * 2 ** 31), plan, host: myMachine(), guest: him.mine };
    line.say(w);
    begin(w);
  }
  async function open() {
    hosting = true;
    note = '';
    state = 'opening';
    draw();
    const r = await app.host({ address: mine().address || '' });
    if (state !== 'opening' || !hosting) return;
    door = r.error ? null : r;
    state = r.error ? 'closed' : 'open';
    note = WRONG[r.error] || '';
    draw(r.error ? null : 'copy');
  }
  async function join(code) {
    hosting = false;
    door = null;
    note = '';
    state = 'looking';
    draw('stop');
    const r = await app.join(code);
    if (r.error && state === 'looking') {
      state = 'closed';
      note = WRONG[r.error];
      draw('code');
    }
  }
  function hang() {
    clearInterval(timer);
    app.stop();
    line = door = him = null;
    fight?.run?.end('none', 'lost');
    fight = null;
    tally = [0, 0];
    state = 'closed';
    note = '';
    draw('open');
  }
  app?.on((what, data) => {
    if (what === 'met' && (state === 'open' || state === 'looking' || state === 'opening')) meet();
    else if (what === 'packet') line?.take(data);
    else if (what === 'lost' && state === 'met') lost(data);
    else if (what === 'failed' && state === 'looking') {
      state = 'closed';
      note = WRONG[data] || WRONG.nobody;
      draw('code');
    }
  });

  // ---------- the page ----------
  const button = (text, k, act, cls = '') => {
      const b = el('button', cls, text);
      b.type = 'button';
      b.dataset.k = k;
      b.onclick = act;
      return b;
    },
    field = (label, k, value, long, act, hint = '') => {
      const d = el('div', 'ask'),
        l = el('label', '', label),
        i = el('input');
      Object.assign(i, { type: 'text', id: 'friend-' + k, value, maxLength: long, placeholder: hint, autocomplete: 'off', spellcheck: false });
      l.htmlFor = i.id;
      i.dataset.k = k;
      i.onchange = () => act(i.value);
      d.append(l, i);
      return d;
    },
    pick = (label, k, groups, value, act) => {
      const d = el('div', 'ask choose'),
        l = el('label', '', label),
        s = el('select');
      s.id = 'friend-' + k;
      l.htmlFor = s.id;
      s.dataset.k = k;
      for (const [head, types] of groups) {
        const g = el('optgroup');
        g.label = head;
        for (const t of types) {
          const o = el('option', '', TYPES[t].name);
          o.value = t;
          o.selected = t === value;
          g.append(o);
        }
        s.append(g);
      }
      s.onchange = () => act(s.value);
      d.append(l, s);
      return d;
    },
    sides = types => [
      ['British and French', types.filter(t => MACHINES[t].side === 'A')],
      ['German', types.filter(t => MACHINES[t].side === 'C')],
    ],
    choose = (label, k, list, value, act) => {
      const f = el('fieldset');
      f.append(
        el('legend', '', label),
        ...list.map(([v, word]) => {
          const l = el('label'),
            i = el('input');
          Object.assign(i, { type: 'radio', name: 'friend-' + k, value: v, checked: v === value });
          i.dataset.k = `${k}-${v}`;
          i.onchange = () => act(v);
          l.append(i, el('span', '', word));
          return l;
        }),
      );
      return f;
    },
    set = change => {
      plan = tidy({ ...plan, ...change });
      keep({ plan });
      line?.say({ k: 'plan', plan });
      draw();
    };
  const PAGES = {
    none: () => {
      const a = el('a', '', 'the Windows app'),
        p = el('p');
      a.href = NEWEST;
      a.target = '_blank';
      a.rel = 'noopener';
      p.append('A browser cannot reach another computer directly, so this works only in ', a, '. It is free, and both of you need it.');
      return [p];
    },
    closed: () => {
      const two = el('div', 'two'),
        a = el('div', 'half'),
        b = el('div', 'half'),
        more = el('details'),
        code = field('The code', 'code', '', 60, () => {}, 'XXXXX-XXXXX-XXXXX-XXXXX'),
        go = () => join(code.querySelector('input').value);
      code.onkeydown = e => {
        if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
        e.preventDefault();
        go();
      };
      more.open = !!mine().address;
      more.append(
        el('summary', '', 'If your friend cannot reach you'),
        field('Your own internet address', 'address', mine().address || '', 15, v => keep({ address: v.trim() }), 'Leave this empty at first'),
        el('p', 'note', 'Only for those who have opened UDP port 24917 in their router by hand, or who share a private network.'),
      );
      a.append(el('h3', '', 'You open the fight'), el('p', '', 'You get a code to give to your friend, and you set the rules.'), button('Open a fight', 'open', open, 'go'), more);
      b.append(el('h3', '', 'Your friend has opened it'), code, button('Join', 'join', go, 'go'));
      two.append(a, b);
      return [field('Your name, as your friend sees it', 'name', mine().name || name() || '', 24, v => keep({ name: clean(v) }), 'Any name you like'), two];
    },
    opening: () => [el('p', 'wait', 'Asking your router to let your friend in…'), button('Stop', 'stop', hang)],
    open: () => {
      const r = door,
        copy = button('Copy the code', 'copy', async () => {
          await navigator.clipboard.writeText(r.code).catch(() => {});
          copy.textContent = 'Copied';
        }, 'go'),
        line = el('div', 'row');
      line.append(copy, button('Stop', 'stop', hang));
      return [
        el('p', '', 'Give this code to your friend:'),
        el('output', 'code', r.code),
        line,
        el('p', 'wait', 'Waiting for your friend…'),
        ...(REACH[r.why] || REACH[r.reach])(r).map(t => el('p', '', t)),
        el('p', 'note', (r.reach === 'home' ? '' : 'The code holds your internet address. Give it only to your friend, and not where others can read it. ') + 'If Windows asks whether the game may use the network, allow it.'),
      ];
    },
    looking: () => [el('p', 'wait', 'Looking for your friend…'), button('Stop', 'stop', hang)],
    met: () => {
      if (!him) return [el('p', 'wait', 'Your friend is there. One moment…'), button('Hang up', 'stop', hang)];
      const out = [],
        row1 = el('div', 'row'),
        men = el('div', 'two'),
        his = el('div', 'ask choose');
      if (!same()) return [el('p', 'bad', `${him.name} has another version of the game. Both of you need the newest one: let it update, start it again, and come back here.`), button('Hang up', 'stop', hang)];
      his.append(el('b', 'label', `${him.name} flies`), el('p', 'his', TYPES[him.mine].name));
      men.append(
        pick('You fly', 'mine', sides(FLYABLE), myMachine(), v => {
          keep({ mine: v });
          me();
          draw();
        }),
        his,
      );
      out.push(el('p', 'with', `You and ${him.name}`), men);
      if (tally[0] + tally[1]) out.push(el('p', 'tally', `Against each other this evening: you ${tally[0]}, ${him.name} ${tally[1]}`));
      if (hosting) {
        const terms = el('div', 'terms');
        for (const [k, label, list, only] of TERMS)
          if (!only || only === plan.mode) {
            terms.append(choose(label, k, list, plan[k], v => set({ [k]: v })));
            if (k === 'mode') terms.append(choose(plan.mode === 'against' ? 'More on each side' : 'More on your side', 'mates', COUNT(4), plan.mates, v => set({ mates: v })));
            if (k === 'foes') terms.append(pick('Of what kind', 'foe', sides(FOES), plan.foe, v => set({ foe: v })));
          }
        out.push(terms);
        row1.append(button('Fight', 'fight', launch, 'go'));
      } else out.push(el('p', 'plan', told(plan)), el('p', 'wait', `${him.name} sets the fight and starts it. Keep this page open.`));
      row1.append(button('Hang up', 'stop', hang));
      out.push(row1, el('p', 'note', 'You both fly by the same rules, whatever your difficulty. A pause stops the fight for both of you, empty guns are filled again after 20 seconds, and there are no parachutes.'));
      return out;
    },
  };
  // Draws the page, and puts the focus back where it was, or on the control named
  function draw(to) {
    const at = document.activeElement,
      k = box.contains(at) ? at.dataset.k : null,
      typing = k && at.matches('input[type=text]') && box.contains(at) ? at.value : null;
    const said = el('p', 'bad', note);
    said.setAttribute('role', 'status');
    said.hidden = !note;
    box.replaceChildren(el('h2', '', 'Fly with a friend'), ...(state === 'closed' ? [el('p', '', 'The two of you in one fight, each at your own computer: side by side, or against each other.')] : []), said, ...PAGES[app ? state : 'none']());
    const next = !box.closest('[hidden]') && (to || k) && (box.querySelector(`[data-k="${CSS.escape(to || k)}"]`) || (k && box.querySelector('button.go,button')));
    if (next) {
      if (typing !== null && next.dataset.k === k) next.value = typing;
      next.focus({ preventScroll: true });
    }
    tell(state === 'met' && him ? `With ${him.name}` : { opening: 'One moment', open: 'Waiting', looking: 'Looking' }[state] || 'Online, two of you');
  }
  return {
    draw,
    // After a fight: counted once. Gives the word for the button that leads on
    over(run) {
      if (run !== fight?.run || run.counted) return;
      run.counted = true;
      if (run.versus && run.over && run.over.won !== 'none') tally[run.over.won === (hosting ? 'host' : 'guest') ? 0 : 1]++;
      draw();
    },
    get next() {
      return state === 'met' && hosting ? 'Fly again' : 'Back to your friend';
    },
    again() {
      if (state === 'met' && hosting && same()) launch();
      else page();
    },
    get state() {
      return state;
    },
  };
}
