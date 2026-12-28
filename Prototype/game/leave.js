// How a fight with no story ends when nobody wins it. Beaten men fly home, and are let go once they are clear; a fight that goes round and round can be left with one key.
// The times and distances are choices for play, not history
import { dist } from './sim.js'; import { ground } from './battle.js';
export const LONG = 240, FAR = 6000;             // seconds before you may leave a fight that settles nothing; metres at which somebody has left it
const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
// A man who got away is out of it for everybody
export function forget(b) { const all = b.foes; b.foes = function (a) { return all.call(this, a).filter(q => !q.left); }; }
export function letGo(run) {
  const { b, me } = run, ours = b.planes.filter(q => q.side === me.side && !q.out);
  for (const a of run.foesLeft) if (dist(a.pos, me.pos) > FAR || a.brain?.quit && !ours.some(q => dist(q.pos, a.pos) < (q === me ? 1500 : 600))) a.left = true;
}
// Why you may end it now, or nothing. Never as a way out of a crash: not on fire, in a spin, with a wing gone or close to the ground
export function why(run) {
  const { me, b } = run, foes = run.foesLeft; if (run.done || !foes.length || me.out || me.crashed || me.broken || me.fire || me.spin || me.alt - ground(me.pos[0], me.pos[1]) < 40) return '';
  if (me.spent && me.t.rounds) return 'Out of rounds'; if (me.hp.engine < .45) return 'Engine failing'; if (foes.every(a => a.brain?.quit)) return foes.length > 1 ? 'They have had enough' : 'He has had enough';
  return b.t - (run.since || 0) > LONG ? 'Nobody is winning' : '';
}
export function leave(run) { const w = why(run); if (!w) return false; run.broke = true; run.why = w; run.done = true; return true; }
const PAST = { 'Nobody is winning': 'Nobody was winning', 'They have had enough': 'They had had enough', 'He has had enough': 'He had had enough' };
export const broke = run => { const n = run.foesLeft.length; return `${PAST[run.why] || run.why}. ${cap(num(n))} of them ${n === 1 ? 'was' : 'were'} still flying.`; };
// The page after a quick fight
export function report(run) {
  const { me, b } = run, foes = b.planes.filter(p => p.side !== me.side), all = foes.length, down = foes.filter(p => p.out).length, left = all - down, rows = [['They lost', `${down} of ${all}`]]; if (me.crashed) return { rows };
  if (run.broke) return { head: 'You broke away', text: broke(run), rows };
  const text = !left ? all === 1 ? 'Your enemy is down.' : 'Every one of them is down.' : down ? `${cap(num(down))} ${down === 1 ? 'is' : 'are'} down. ${cap(num(left))} got away.` : all === 1 ? 'He got away.' : 'Every one of them got away.';
  return { head: down ? 'The sky is yours' : 'They would not stay', text, rows };
}
