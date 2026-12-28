// Taking the last flight off your file. The career is kept as it was before each flight, so everything that flight changed goes with it:
// the count, claims, wounds, promotions, medals and men lost. Only the last flight, never one in the middle
const mark = s => [s.flights, s.day, s.sorties || 0, s.past.length, s.log.length].join('/');

// What to store when a flight has been entered: before is the file as it was, s as it is now
export const entry = (slot, before, s, r) => ({ slot, war: JSON.parse(before), after: mark(s), fate: r.fate, won: r.absent ? 0 : r.claims.filter(c => c.ok).length });

// The file without its last flight, or null when that is not known. kept: what entry() gave
export function without(slot, s, kept) {
  if (!s) return null; if (kept?.slot === slot && kept.after === mark(s)) return { war: kept.war, fate: kept.fate, won: kept.won };
  return rebuilt(s);
}

// A flight from before the game kept the file: worked back by hand, which is only certain in a young career without medals, losses or made-up patrols
function rebuilt(s) {
  const r = s.log.at(-1), won = r?.claims.filter(c => c.ok).length || 0; if (!r || !['home', 'landed', 'wounded'].includes(r.fate) || r.lost.length || s.log.length !== s.day || s.flights !== s.day || s.rank || s.grade > 1 || s.sorties || s.past.length || s.medals.length || Object.keys(s.lost).length || Object.keys(s.rivals || {}).length || s.pending) return null;
  const war = JSON.parse(JSON.stringify(s)); if (war.logbook?.length === s.log.length) war.logbook.pop(); war.log.pop(); war.day--; war.flights--; war.jobs -= r.ok ? 1 : 0; war.claims -= r.claims.length; war.victories -= won; war.rep -= (r.ok ? 2 : 0) + won; war.sortie = null;
  if (r.fate === 'wounded' && !--war.wounds) delete war.wounds; if (war.grade === 1 && war.mark?.flights === s.flights) { war.grade = 0; war.mark = { flights: 0, good: 0 }; }       // promoted after that very flight
  for (const m of Object.values(war.men || {})) if (m.tired) { m.tired--; m.flown--; } return { war, fate: r.fate, won };
}
export const told = (q, date) => `Your last flight, ${date}: ${{ home: 'home', landed: 'down on our side', wounded: 'shot down, wounded', killed: 'killed', prisoner: 'taken prisoner' }[q.fate]}, ${q.won ? `${q.won} confirmed` : 'nothing confirmed'}.`;
