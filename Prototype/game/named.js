// Who you are: the name you give your pilot, and how the game says it. Each campaign keeps its own pilot. No graphics, so Node can test it.
// A career without a name is called 'You' inside the save, as it always was; everything here then falls back to "you" or to the rank alone.
import { title } from './ranks.js';

export const NOBODY = 'You', LONGEST = 24;
// What was typed, made fit to print: one line, no odd signs, not too long. Nothing usable gives ''
export const clean = t => { const q = [...String(t ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim(); return /\p{L}/u.test(q) && !/^you$/i.test(q) ? q : ''; };
export const named = s => !!s && s.name !== NOBODY && !!s.name;
// The family name, with the small words that belong to it: Manfred von Richthofen gives von Richthofen
const SMALL = /^(von|van|der|den|de|du|di|la|le|zu|zum|ter|ten|mac|mc|st\.?|o')$/i;
export function surname(name) { const w = name.split(' '); let i = w.length - 1; while (i > 0 && /^(jr\.?|sr\.?|ii|iii)$/i.test(w[i])) i--; while (i > 1 && SMALL.test(w[i - 1])) i--; if (i === 1 && SMALL.test(w[0])) i = 0; return w.slice(i).join(' '); }
export const rankOf = (s, war) => title(s, war).split(',')[0];
// Captain Marchand. Without a name: the rank alone
export const full = (s, war) => named(s) ? `${rankOf(s, war)} ${surname(s.name)}` : rankOf(s, war);
// In a list of men: Marchand (you). Without a name: You
export const listed = (s, first = false) => named(s) ? `${surname(s.name)} (you)` : first ? 'You' : 'you';
// A new name for the pilot of this career. The dice of a career were cast with the length of its first name, so that length is kept: nothing already on the table changes
export function rename(s, text) { s.salt ??= s.name.length; s.name = clean(text) || NOBODY; s.asked = true; delete s.heir; return s; }
export const salt = s => s.salt ?? s.name.length;
// Ask when a new pilot takes over, and once in a career that began without a name
export const ask = s => !s || !!s.heir || !named(s) && !s.asked;
// Somebody in the squadron already has this name
export const twin = (text, war) => { const n = clean(text); return n && war.roster.concat(...war.parts.map(p => p.men || [])).find(m => surname(m).toLowerCase() === surname(n).toLowerCase()) || ''; };
