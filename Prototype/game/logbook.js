// The pilot's logbook: what is written down after every flight, and which moments of a flight are worth a photograph. No graphics, so Node can test it.
// The entries are part of the saved career (s.logbook), so whatever undoes a flight undoes its entry too. The photographs are kept apart, see album.js.
import { F, FLAG } from './recorder.js';
import { full, named } from './named.js';

export const PLATES = 8; // photographs of your own on one flight
export const AUTO = 3; // the most the game takes by itself
const cap = t => t && t[0].toUpperCase() + t.slice(1);
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = n => NUMBER[n] || String(n);
const list = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

// ---------- writing it down ----------
// What the tape knows about your own flight: the greatest height, in metres
export function highest(tape) {
  const me = tape?.planes.indexOf(tape.me) ?? -1;
  if (me < 0) return 0;
  return Math.round(tape.frames.reduce((top, f) => (me < f.n ? Math.max(top, -f.d[me * F + 2]) : top), 0));
}
// After settle(). s: the career, d: the day that was flown, r: its result, was: { past, flights } from before, news: what settle() returned
export function enter(s, war, d, r, was, news, { top = 0, type = d.ride || war.type } = {}) {
  const book = (s.logbook ||= []),
    won = (news.won || []).map(q => q.name),
    gone = news[0] === 'another';
  if (r.absent && !won.length) return null;
  const e = {
    id: `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    p: was.past, // which of your pilots, counted from 0
    who: gone ? pilot(s.past.at(-1)) : named(s) ? full(s, war) : '',
    on: d.date,
    hour: d.hour || '',
    title: d.title,
    where: d.where || '',
    won,
  };
  if (!r.absent)
    Object.assign(e, {
      n: was.flights + 1,
      type,
      wind: d.wind || 0,
      min: Math.max(1, Math.round((r.time || 0) / 60)),
      top: Math.round(top / 10) * 10,
      fate: r.taken ? 'taken' : r.fate,
      ok: !!r.ok,
      jumped: !!r.jumped,
      made: !!d.made,
      claims: r.claims.map(({ what, who, ok }) => ({ what, who: who || '', ok: !!ok })),
      lost: [...r.lost],
    });
  book.push(e);
  return e;
}
const pilot = p => (p && named(p) ? `${(p.title || '').split(',')[0]} ${p.name}`.trim() : (p?.title || '').split(',')[0]);
// A career from before there was a logbook: its missions are copied in from the squadron's papers. Patrols were never kept one by one, so they are missing, and so are times and heights
export function adopt(s, war) {
  if (s.logbook) return s.logbook;
  let p = 0,
    n = 0;
  s.logbook = (s.log || []).flatMap((l, i) => {
    const d = war.missions.find(m => m.id === l.id);
    if (!d) return [];
    const e = {
      id: `old${i}`,
      p,
      who: '',
      n: ++n,
      on: d.date,
      title: d.title,
      where: d.where || '',
      won: [],
      type: d.ride || war.type,
      wind: d.wind || 0,
      min: 0,
      top: 0,
      fate: l.fate,
      ok: !!l.ok,
      made: false,
      copied: true,
      claims: (l.claims || []).map(({ what, who, ok }) => ({ what, who: who || '', ok: !!ok })),
      lost: l.lost || [],
    };
    if (l.fate === 'killed' || l.fate === 'prisoner') {
      p++;
      n = 0;
    }
    return [e];
  });
  // the last of them flew the ones that did not end him
  const last = s.past?.length || 0;
  for (const e of s.logbook) e.p = Math.min(e.p, last);
  return s.logbook;
}
// The remarks column, short, as a tired man writes. short(what): how he calls a machine
export function remarks(e, name = t => t) {
  const sure = e.claims.filter(c => c.ok),
    not = e.claims.filter(c => !c.ok),
    say = l => {
      const by = {};
      for (const c of l) by[c.what] = (by[c.what] || 0) + 1;
      return list(Object.entries(by).map(([w, n]) => `${count(n)} ${name(w)}${n > 1 ? 's' : ''}`));
    },
    whom = sure.map(c => c.who).filter(Boolean),
    t = [
      cap(e.title.replace(/[.]$/, '')) +
        '.' +
        (e.where && !e.title.includes(e.where)
          ? ` ${/^(near|around|over|between|on|in|at|along|behind|above|south|north|east|west)\b/i.test(e.where) ? cap(e.where) : `Over ${e.where}`}.`
          : ''),
    ];
  if (!e.ok && e.fate === 'home') t.push('Job not done.');
  if (sure.length) t.push(`${cap(say(sure))}, confirmed.${whom.length ? ` ${list(whom)}, they tell me.` : ''}`);
  if (not.length) t.push(`${cap(say(not))} claimed, nobody saw it.`);
  if (e.lost.length) t.push(`${list(e.lost)} did not come back.`);
  if (e.fate === 'landed') t.push(e.jumped ? 'Jumped. The parachute opened. Down on our side of the lines.' : 'Came down on our side of the lines.');
  if (e.fate === 'wounded') t.push('Shot down. Hospital.');
  if (e.fate === 'taken') t.push('Shot down on their side, caught, and got away.');
  return t.join(' ');
}
// What somebody else had to write under a man's last flight
export const lastWord = e => ({ killed: 'Did not return. Killed in action.', prisoner: 'Did not return. Prisoner of war.' })[e.fate] || '';
// The totals at the foot of a page: everything up to and including entry i of one pilot
export function totals(entries, i = entries.length - 1) {
  const l = entries.slice(0, i + 1).filter(e => e.n);
  return {
    flights: l.at(-1)?.n || 0,
    min: l.reduce((s, e) => s + e.min, 0),
    sure: l.reduce((s, e) => s + e.claims.filter(c => c.ok).length, 0),
  };
}
export const hours = min => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}` : `${min} min`);

// ---------- which moments ----------
// Reads the tape after the flight, so flying pays nothing for it. Returns at most AUTO of { t, kind, who, mates }, in the order they happened.
//   fall     one you shot down, just after he was hit for the last time      balloon   the same for a balloon
//   wreck    where you came down yourself                                    near      the closest you and an enemy came
//   flight   you and the others, close together                              high      nothing happened: you, at the top of the flight
export function moments(tape, most = AUTO) {
  if (!tape || tape.length < 8) return [];
  const T = tape.frames,
    P = tape.planes,
    me = P.indexOf(tape.me),
    end = T.at(-1).t,
    out = [];
  if (me < 0) return [];
  const at = (f, j) => [f.d[j * F], f.d[j * F + 1], f.d[j * F + 2]],
    gap = (f, i, j) => Math.hypot(f.d[i * F] - f.d[j * F], f.d[i * F + 1] - f.d[j * F + 1], f.d[i * F + 2] - f.d[j * F + 2]),
    lost = (f, j) => j >= f.n || f.d[j * F + 23] & 7; // dead, crashed or down
  // some count as down only when they reach the ground: then the moment before is the picture
  const ends = j => (tape.events.find(e => e.kind === 'crash' && e.a === j)?.t ?? 1e9) - 0.9;
  const falls = tape.moments
    .filter(m => m.mine)
    .map(m =>
      m.a >= 0
        ? { t: Math.max(0, Math.min(end, m.t + 0.7, ends(m.a))), kind: 'fall', who: m.a }
        : { t: Math.min(end, m.t + 0.8), kind: 'balloon', who: m.a },
    );
  out.push(...falls.slice(0, 2));
  const own = tape.events.find(e => (e.kind === 'crash' || e.kind === 'landed') && e.a === me);
  if (own) out.push({ t: Math.min(end, own.t + 2.4), kind: 'wreck', who: me });
  const clear = t => out.every(m => Math.abs(m.t - t) > 6) && (!own || t < own.t);
  let near = null,
    flight = null,
    high = null;
  for (let i = 15; i < T.length; i += 5) {
    const f = T[i];
    if (lost(f, me) || f.d[me * F + 23] & FLAG.gone) break;
    const p = at(f, me);
    if (!high || -p[2] > -high.z + 5) high = { z: p[2], t: f.t };
    let mates = [];
    for (let j = 0; j < f.n; j++) {
      if (j === me || lost(f, j)) continue;
      const d = gap(f, me, j);
      if (P[j].side !== tape.me.side) {
        if (d < 65 && clear(f.t) && (!near || d < near.d)) near = { d, t: f.t, who: j };
      } else if (d < 130) mates.push([d, j]);
    }
    if (mates.length && i % 15 === 0 && clear(f.t)) {
      mates = mates.sort((a, b) => a[0] - b[0]).slice(0, 4);
      const score = mates.length - mates.at(-1)[0] / 200 - (f.t < 4 ? 0.5 : 0);
      if (!flight || score > flight.score) flight = { score, t: f.t, mates: mates.map(m => m[1]) };
    }
  }
  if (near) out.push({ t: near.t, kind: 'near', who: near.who });
  if (flight && clear(flight.t)) out.push({ t: flight.t, kind: 'flight', who: me, mates: flight.mates });
  if (!out.length && high) out.push({ t: Math.min(high.t, end - 1), kind: 'high', who: me });
  return out.slice(0, most).sort((a, b) => a.t - b.t);
}
// What is written under a print. m: a moment, or a picture of your own (kind 'mine'); name(type): the name of an aircraft; claims: from the report
export function caption(m, tape, name = t => t, claims = []) {
  const P = tape.planes,
    who = P[m.who],
    min = Math.floor(m.t / 60),
    when = min < 1 ? 'just after we set out' : `${count(min)} ${min === 1 ? 'minute' : 'minutes'} out`,
    a = t => `${/^[AEIOU]|^(F\.|R\.|S\.|L)/.test(t) ? 'An' : 'A'} ${t}`;
  if (m.kind === 'fall') {
    // the claims stand in the order of the aircraft, not of the falls: with two of one type, each must get its own
    const alike = [...new Set(tape.moments.filter(q => q.mine && q.a >= 0 && P[q.a].type === who.type).map(q => q.a))].sort((x, y) => x - y),
      sure = !!claims.filter(c => c.what === name(who.type))[alike.indexOf(m.who)]?.ok;
    return `${who.pilot ? `${who.pilot}, ` : ''}${who.pilot ? name(who.type) : a(name(who.type))} going down. ${sure ? 'Confirmed.' : 'Nobody else saw it.'}`;
  }
  if (m.kind === 'balloon') return 'The balloon, alight.';
  if (m.kind === 'wreck') return `What was left of my ${name(who.type)}.`;
  if (m.kind === 'near') return `${who.pilot ? who.pilot : a(name(who.type))}. As near as I want to see one.`;
  if (m.kind === 'flight') {
    const men = (m.mates || []).map(j => P[j].pilot).filter(Boolean);
    return men.length
      ? `With ${list(men.slice(0, 3))}${men.length < (m.mates || []).length ? ' and others' : ''}, ${when}.`
      : `Not alone, ${when}.`;
  }
  if (m.kind === 'high') return `A quiet one. My ${name(who.type)}, ${when}.`;
  return m.view === 0 ? `From my own seat, ${when}.` : `${cap(when)}.`;
}
