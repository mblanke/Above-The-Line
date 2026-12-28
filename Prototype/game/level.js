// How hard the game is: one choice, easy to brutal, that sets four things. Normal is the game as it was before there were levels.
// The first half is numbers only, so Node can test it. All of them are choices for play, not history: see docs/difficulty.md for what each does to a stand-in pilot.
// Whatever the level, enemies fly the same aircraft through the same air, with no extra speed, strength or eyes.
import { clamp } from './sim.js';
import { CHUTES, had } from './jump.js';

// ease: below 1 the enemy's skill is multiplied by it; above 1 he goes that share of the way from what he is to perfect.
// gang: how many go for a man on his own at once
export const FOES = {
  easy: { name: 'Beginners', ease: .55, gang: 1 },
  gentle: { name: 'Gentler', ease: .88, gang: 2 },
  normal: { name: 'As they were', ease: 1, gang: 2 },
  hard: { name: 'Sharper', ease: 1.45, gang: 3 },
  brutal: { name: 'Deadly', ease: 1.75, gang: 4 },
};
// frail: how much each hit does to you, on top of the third that forgiving flying leaves of it (SOAK in handling.js). punch: how much each of yours does to another aeroplane. near: how much further from his body a round of yours may pass and still count
export const HARM = {
  kind: { name: 'Kind to you', frail: .4, punch: 1.5, near: 2 },
  mild: { name: 'Mild', frail: .8, punch: 1.1, near: 1.5 },
  fair: { name: 'Plain', frail: 1, punch: 1, near: 1 },
};
// aim: how much the keys ease the nose onto an enemy near the sight (Assisted only). reach: from how far (metres) and how far off the nose (radians) they begin to. wide: how generous the body he aims at is, 1 is the real one. forgive: she spares her own wings, and comes back to level when you let go (handling.js)
export const HELP = {
  full: { name: 'Full', aim: 1, reach: [600, .6], wide: 2, forgive: true },
  half: { name: 'Less with aiming', aim: .5, reach: [380, .24], wide: 1, forgive: true },
  none: { name: 'None', aim: 0, reach: [380, .24], wide: 1, forgive: false },
};
export const LIFE = { again: { name: 'You recover and keep your rank' }, one: { name: 'One life: a new pilot starts' } };
export const PARTS = { foes: FOES, harm: HARM, help: HELP, life: LIFE, chute: CHUTES };

export const LEVELS = {
  easy: { name: 'Easy', foes: 'easy', harm: 'kind', help: 'full', life: 'again', chute: 'all', say: 'Enemy pilots are beginners and come one at a time. You can take about seven times the hits they can, and your rounds count when they pass close.' },
  gentle: { name: 'Gentle', foes: 'gentle', harm: 'mild', help: 'full', life: 'again', chute: 'all', say: 'Enemy pilots are a little worse than they were. You can take more than three times the hits they can, and yours count for a little more.' },
  normal: { name: 'Normal', foes: 'normal', harm: 'fair', help: 'full', life: 'again', chute: 'all', say: 'Enemy pilots as good as they were. You can take about three times the hits they can. The aircraft forgives your mistakes.' },
  hard: { name: 'Hard', foes: 'hard', harm: 'fair', help: 'half', life: 'again', chute: 'all', say: 'Enemy pilots are sharper and come three at a time. You can take about three times the hits they can. The keys help you half as much with aiming.' },
  brutal: { name: 'Brutal', foes: 'brutal', harm: 'fair', help: 'none', life: 'one', chute: 'real', say: 'Enemy pilots are deadly and hunt in packs. Hits hurt you as much as them. Pull too hard and the wings come off. If you are killed or captured, your career is over. You have a parachute only if pilots really had them.' },
};
export const OWN = 'Your own mix';

const parts = Object.keys(PARTS), pick = (o, k) => PARTS[k][o[k]] || PARTS[k][LEVELS.normal[k]];
// The level these settings make up, or '' for a mix of your own
export const levelOf = o => Object.keys(LEVELS).find(id => parts.every(k => LEVELS[id][k] === o[k])) || '';
export const levelName = o => LEVELS[levelOf(o)]?.name || OWN;
export const choose = (o, id) => { for (const k of parts) o[k] = LEVELS[id][k]; return o; };
// Settings saved before there were levels, or damaged ones. "As they were" used to be called real
export function tidy(o) { if (o.foes === 'real') o.foes = 'normal'; if (o.chute === undefined && parts.every(k => k === 'chute' || LEVELS.brutal[k] === o[k])) o.chute = 'real'; for (const k of parts) if (!Object.hasOwn(PARTS[k], o[k])) o[k] = LEVELS.normal[k]; return o; }

export const hone = (skill, ease) => ease <= 1 ? skill * ease : skill + (Math.max(skill, .98) - skill) * (ease - 1);
export const ease = o => pick(o, 'foes').ease;
export const aim = o => pick(o, 'help').aim;
// Sets up a flight that has just been made. foes: this flight has enemies of its own (a famous fight, a raid), so the level decides how good they are.
// A mission has done that already, and in a quick fight or one you built you chose the enemy yourself
export function apply(run, o, foes = false) {
  const me = run.me, b = run.b, F = pick(o, 'foes'), H = pick(o, 'harm'), K = pick(o, 'help'); me.frail = H.frail; me.punch = H.punch; me.forgive = K.forgive; me.reach = K.reach; me.wide = K.wide * (K.wide > 1 ? H.near : 1);
  const date = run.def?.date ?? run.story?.date, C = pick(o, 'chute'); me.chute = { on: !C.real || had(me.side, date, me.type), real: C.real }; b.chutes = had('C', date, me.side === 'C' ? me.type : b.planes.find(q => q.side === 'C')?.type);
  if (F !== FOES.normal) b.gang = F.gang;
  if (foes && F.ease !== 1) for (const q of b.brains) if (q.ac.side !== me.side) { q.skill = hone(q.skill, F.ease); q.ac.gLimit = q.ac.t.gUlt * (.5 + .26 * clamp(q.skill, 0, 1)); }
}

// ---------- the page in the menu ----------
// changed: called after any choice. Returns a function that shows what is chosen now
export function levelPage({ $, opt, changed }) {
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const row = (box, name, all) => { for (const [value, q] of Object.entries(all)) { const l = make('label'), i = make('input'); Object.assign(i, { type: 'radio', name, value }); l.append(i, make('span', q.name)); box.append(l); } };
  row($('level'), 'level', LEVELS); for (const k of parts) row($(k), k, PARTS[k]);
  const sync = () => {
    const id = levelOf(opt); for (const i of $('level').querySelectorAll('input')) i.checked = i.value === id; for (const k of parts) for (const i of $(k).querySelectorAll('input')) i.checked = i.value === opt[k];
    $('levelsay').textContent = id ? LEVELS[id].say : 'Your own mix, from the choices below. Pick a level to go back to one of ours.';
  };
  $('level').addEventListener('change', e => { choose(opt, e.target.value); sync(); changed(); });
  for (const k of parts) $(k).addEventListener('change', e => { opt[k] = e.target.value; sync(); changed(); });
  sync(); return sync;
}
