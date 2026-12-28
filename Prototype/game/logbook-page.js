// The logbook on the screen: an open book, the flights written down on the left, the photographs stuck in on the right.
// The heads of the columns are those of Army Book 425, the RFC's own log book, as described from a surviving one: see docs/logbook.md
import { album, save } from './album.js';
import { hours, lastWord, remarks, totals, adopt } from './logbook.js';
import { named, full } from './named.js';

const HTML = `<section class="card" id="logcard" hidden><div class="leaf" id="lgleft"></div><div class="leaf" id="lgright"></div>
<div class="row" id="lgrow"><button id="lgprev">Earlier</button><button id="lgnext">Later</button><span id="lgpage"></span><button id="lgwho" hidden></button><button id="lgloose" hidden>Loose photographs</button><button class="go" id="lgback">Close the book</button></div>
<div id="lglook" hidden role="dialog" aria-label="Photograph"><figure><img alt=""><figcaption></figcaption></figure><div class="row"><button id="lgsave" class="go">Save as a file</button><button id="lgtone" aria-pressed="false">In colour</button><button id="lgdrop">Throw it away</button><button id="lgshut">Back to the book</button></div></div></section>`;
const PER = 4; // flights on a page
const TONE = 'grayscale(1) sepia(.32) contrast(1.12) brightness(1.04)';
const HEADS = {
  A: { book: 'Pilot’s Flying Log Book', small: 'Army Book 425', cols: ['Date', 'Machine', 'Time', 'Height', 'Remarks'] },
  C: { book: 'Flugbuch', small: 'Pilot’s flying log book', cols: ['Date', 'Machine', 'Time', 'Height', 'Flight and remarks'] },
  F: { book: 'Carnet de vols', small: 'Pilot’s flying log book', cols: ['Date', 'Machine', 'Time', 'Height', 'Flight and remarks'] },
};
const HOUR = { early: 'early', morning: '', noon: 'noon', evening: 'evening' };

// g: $, el, show, camp(), war(), save(), name(type), back(), waiting()
export function logbook(g) {
  const { $, el } = g;
  $('debrief').insertAdjacentHTML('beforebegin', HTML);
  let page = 0,
    who = 0,
    loose = false,
    prints = [],
    urls = [],
    colour = false,
    looking = null,
    from = null;
  const side = () => ({ C: 'C', A: 'A', F: 'F' })[g.camp().paper] || g.camp().side,
    entries = () => (g.war() ? adopt(g.war(), g.camp()) : []),
    mine = () => entries().filter(e => e.p === who),
    pages = () => (loose ? Math.max(1, Math.ceil(single().length / 6)) : 1 + Math.ceil(mine().length / PER)),
    single = () => prints.filter(p => !p.flight),
    of = e => prints.filter(p => p.flight === e.id);
  const src = p => {
    const u = URL.createObjectURL(p.blob);
    urls.push(u);
    return u;
  };
  function forget() {
    const old = urls.splice(0); // not at once: a picture may still be on its way to the page
    setTimeout(() => old.forEach(u => URL.revokeObjectURL(u)), 5000);
  }
  async function load() {
    const C = g.camp();
    try {
      if (g.war()) await album.tidy(C.id, new Set(entries().map(e => e.id)));
      prints = (await album.all()).filter(p => p.book === C.id || !p.book);
    } catch (e) {
      console.warn('The album does not open:', e.message);
      prints = [];
    }
  }
  // at: the id of a flight to open at
  async function open(at = null, back = g.back) {
    from = back;
    loose = false;
    const l = entries();
    who = g.war()?.past?.length || 0;
    if (l.length && !l.some(e => e.p === who)) who = l.at(-1).p;
    const e = at && l.find(q => q.id === at);
    if (e) who = e.p;
    page = e ? 1 + Math.floor(mine().indexOf(e) / PER) : pages() - 1;
    $('lglook').hidden = true;
    draw();
    g.show('logcard');
    $('lgback').focus({ preventScroll: true });
    // the words are there at once, the photographs a moment later
    await load();
    if (!$('logcard').hidden) draw();
  }
  const pilotName = () => {
    const s = g.war(),
      C = g.camp(),
      p = s?.past?.[who];
    if (p) return { name: named(p) ? p.name : 'Name not given', rank: (p.title || '').split(',')[0] };
    return { name: s && named(s) ? s.name : 'Name not given', rank: s ? full({ ...s, name: 'You' }, C) : '' };
  };
  function draw() {
    forget();
    const H = HEADS[side()] || HEADS.A,
      n = pages();
    page = Math.max(0, Math.min(page, n - 1));
    if (loose) drawLoose();
    else if (!page) drawFront(H);
    else drawFlights(H);
    $('lgprev').disabled = page <= 0;
    $('lgnext').disabled = page >= n - 1;
    $('lgpage').textContent = page || loose ? `Page ${loose ? page + 1 : page} of ${loose ? n : n - 1}` : '';
    const men = new Set(entries().map(e => e.p)).size,
      past = (g.war()?.past?.length || 0) + 1;
    $('lgwho').hidden = men < 2 || loose;
    $('lgwho').textContent = `Pilot ${who + 1} of ${past}`;
    $('lgloose').hidden = !single().length && !loose;
    $('lgloose').textContent = loose ? 'The logbook' : 'Loose photographs';
    $('logcard').scrollTop = 0;
  }
  function drawFront(H) {
    const C = g.camp(),
      { name, rank } = pilotName(),
      l = mine(),
      t = totals(l),
      best = [...l].reverse(),
      left = el('div', null, 'cover'),
      line = (a, b) => {
        const p = el('p');
        p.append(el('span', a), el('b', b || ' ', 'hand'));
        return p;
      };
    const h = el('h2', H.book);
    if (side() === 'C') h.lang = 'de';
    if (side() === 'F') h.lang = 'fr';
    left.append(el('p', H.small, 'small'), h, line('Name', name), line('Rank', rank), line('Unit', C.endless ? C.unit : C.name), line('Begun', l[0]?.on || ''));
    $('lgleft').replaceChildren(left);
    const won = l.flatMap(e => e.won.map(w => [e.on, w])),
      sum = el('div', null, 'sum');
    sum.append(
      el('h3', 'So far'),
      line('Flights', String(t.flights || 0)),
      line('In the air', hours(t.min)),
      line('Confirmed', String(t.sure)),
    );
    if (won.length) {
      sum.append(el('h3', 'Promotions and medals'));
      const u = el('div', null, 'won');
      for (const [on, w] of won.slice(-9)) u.append(line(short(on), w));
      sum.append(u);
    }
    const p = best.flatMap(of).find(p => p.kind === 'fall' || p.own) || best.flatMap(of)[0];
    $('lgright').replaceChildren(...(p ? [stick([p], 1)] : []), sum);
    if (!l.length) sum.append(el('p', 'Nothing written yet. Every flight of this campaign goes in here by itself, with photographs.', 'note'));
  }
  const short = d => d.replace(/, (morning|noon|evening)$/, '');
  function drawFlights(H) {
    const l = mine(),
      i0 = (page - 1) * PER,
      some = l.slice(i0, i0 + PER),
      t = el('table'),
      head = el('tr');
    for (const c of H.cols) {
      const th = el('th', c);
      th.scope = 'col';
      head.append(th);
    }
    const th = el('thead'),
      tb = el('tbody');
    th.append(head);
    for (const e of some) {
      const r = el('tr');
      if (e.n) {
        const w = el('td', null, 'lgwords'),
          end = lastWord(e);
        w.append(el('p', remarks(end ? { ...e, fate: '' } : e, g.name)));
        if (e.won.length && !end) w.append(el('p', e.won.join('. ') + '.', 'red'));
        if (end) w.append(el('p', end, 'other'));
        if (e.copied) w.append(el('p', 'Copied from the squadron’s papers.', 'other'));
        r.append(
          el('td', short(e.on) + (HOUR[e.hour] ? `, ${HOUR[e.hour]}` : '')),
          el('td', g.name(e.type)),
          el('td', e.min ? hours(e.min) : ''),
          el('td', e.top ? `${e.top.toLocaleString('en-GB')} m` : ''),
          w,
        );
      } else {
        const w = el('td', e.won.join('. ') + '.', 'lgwords red');
        w.colSpan = 4;
        r.append(el('td', short(e.on)), w);
      }
      tb.append(r);
    }
    const now = totals(l, i0 + some.length - 1),
      foot = el('tfoot'),
      fr = el('tr'),
      a = el('td', 'Carried forward'),
      b = el('td', `${now.flights} ${now.flights === 1 ? 'flight' : 'flights'}, ${now.sure} confirmed`);
    a.colSpan = 2;
    fr.append(a, el('td', hours(now.min)), el('td', ''), b);
    foot.append(fr);
    t.append(th, tb, foot);
    $('lgleft').replaceChildren(t);
    const pics = some.flatMap(of);
    // six on a page: your own first, then one of every flight, then the rest
    const pick = pics.length <= 6 ? pics : [...pics.filter(p => p.own), ...some.flatMap(e => of(e).filter(p => !p.own).slice(0, 1)), ...pics].filter((p, i, a) => a.indexOf(p) === i).slice(0, 6);
    const more = pics.filter(p => !pick.includes(p));
    const kids = [];
    if (pics.length) kids.push(stick(pics.filter(p => pick.includes(p)), pick.length));
    else kids.push(el('p', g.waiting() ? 'The photographs are still in the bath. They will be here in a moment.' : 'No photographs of these flights.', 'none'));
    if (more.length) {
      const b = el('button', `${more.length} more behind these`, 'more');
      b.type = 'button';
      b.onclick = () => {
        const s = stick(pics, 9);
        $('lgright').replaceChildren(s);
      };
      kids.push(b);
    }
    $('lgright').replaceChildren(...kids);
  }
  function drawLoose() {
    const l = single().slice(page * 6, page * 6 + 6);
    $('lgleft').replaceChildren(stick(l.slice(0, 3), 3));
    $('lgright').replaceChildren(stick(l.slice(3), 3));
  }
  // Prints stuck to a page: a little crooked, each with its words under it
  function stick(l, n) {
    const box = el('div', null, `prints n${Math.min(n, 9)}`);
    l.forEach((p, i) => {
      const b = el('button', null, 'print'),
        im = el('img');
      let h = 7;
      for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 1009;
      b.type = 'button';
      b.style.setProperty('--turn', `${((h % 41) / 41 - 0.5) * (n > 1 ? 3.4 : 2)}deg`);
      im.src = src(p);
      im.alt = p.words;
      im.width = p.w;
      im.height = p.h;
      b.append(im, el('span', p.words, 'hand'));
      b.title = 'Look closer';
      b.dataset.i = i;
      b.onclick = () => look(p, b);
      box.append(b);
    });
    return box;
  }
  function look(p, b = null) {
    looking = { p, b };
    const e = entries().find(q => q.id === p.flight),
      im = $('lglook').querySelector('img');
    im.src = src(p);
    im.alt = p.words;
    im.style.filter = colour ? 'none' : TONE;
    $('lglook').querySelector('figcaption').textContent = `${p.words}${e ? ` ${short(e.on)}.` : ''}`;
    $('lgtone').setAttribute('aria-pressed', colour);
    delete $('lgdrop').dataset.sure;
    $('lgdrop').textContent = 'Throw it away';
    $('lglook').hidden = false;
    $('lgsave').focus({ preventScroll: true });
  }
  const shut = () => {
    if ($('lglook').hidden) return false;
    $('lglook').hidden = true;
    (looking?.b?.isConnected ? looking.b : $('lgback')).focus({ preventScroll: true });
    return true;
  };
  $('lgshut').onclick = shut;
  $('lgtone').onclick = () => {
    colour = !colour;
    look(looking.p, looking.b);
    $('lgtone').focus();
  };
  $('lgsave').onclick = () => {
    const { p } = looking,
      e = entries().find(q => q.id === p.flight),
      name = `Above the Lines ${e ? short(e.on) : ''} ${p.words}`.replace(/[^\p{L}\p{N} .-]/gu, '').replace(/[ .]+/g, ' ').trim().slice(0, 90);
    save(p, name + '.jpg', colour ? null : TONE).catch(e => console.warn('Not saved:', e));
  };
  $('lgdrop').onclick = async () => {
    if (!$('lgdrop').dataset.sure) {
      $('lgdrop').dataset.sure = 1;
      $('lgdrop').textContent = 'Sure? It is gone for good';
      return;
    }
    const { p } = looking;
    await album.drop([p.id]);
    prints = prints.filter(q => q !== p);
    if (loose && !single().length) loose = false;
    draw();
    shut();
  };
  $('lgprev').onclick = () => {
    page--;
    draw();
  };
  $('lgnext').onclick = () => {
    page++;
    draw();
  };
  $('lgwho').onclick = () => {
    const l = [...new Set(entries().map(e => e.p))];
    who = l[(l.indexOf(who) + 1) % l.length];
    page = 0;
    draw();
  };
  $('lgloose').onclick = () => {
    loose = !loose;
    page = 0;
    draw();
  };
  $('lgback').onclick = () => {
    forget();
    from();
  };
  // Escape closes the picture first, then the book. Page Up and Page Down turn the leaves
  addEventListener(
    'keydown',
    e => {
      if ($('logcard').hidden) return;
      if (e.code === 'Escape') {
        if (!shut()) $('lgback').click();
        e.stopImmediatePropagation();
        e.preventDefault();
      } else if ($('lglook').hidden && /^Page(Up|Down)$/.test(e.code)) {
        e.preventDefault();
        (e.code === 'PageUp' ? $('lgprev') : $('lgnext')).click();
      }
    },
    true,
  );
  // The small prints on the report, as they come out of the bath
  const strip = (box, p, open) => {
    const b = el('button', null, 'print'),
      im = el('img'),
      u = URL.createObjectURL(p.blob);
    im.onload = () => URL.revokeObjectURL(u);
    im.src = u;
    im.alt = b.title = p.words;
    b.type = 'button';
    b.append(im);
    b.onclick = open;
    box.append(b);
  };
  return {
    open,
    strip,
    look,
    // A picture has come while the book is open
    async came() {
      if ($('logcard').hidden || !$('lglook').hidden) return;
      await load();
      draw();
    },
    count: () => (g.war() ? entries().filter(e => e.n).length : 0),
  };
}
