// Prints every line there is to record, as JSON: node Tools/voices/lines.mjs. Each is { who, key, text }: the game looks a recording up by who and key
import { CALLS, aloud } from '../../Prototype/game/voicelines.js';
import { lines } from '../../Prototype/game/talk.js';
const out = new Map(), add = (who, key, text) => out.set([who, key, text].join('|'), { who, key, text });
for (const [key, [who, , , say]] of Object.entries(CALLS)) for (const text of say) for (const w of who === 'mate' ? ['mate1', 'mate2'] : [who]) add(w, key, text);
// the men on the ground: ask them under every condition that changes what they say
const base = { type: 'Sopwith Camel', wind: [0, 0], hour: 6, title: '', flights: 3, victories: 0, last: null, lost: false, foe: '' };
const winds = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 9, Math.sin((i * Math.PI) / 4) * 9]), asks = [];
for (const spins of [true, false]) for (const wind of [[0, 0], ...winds]) for (const last of [null, { ok: true }, { ok: false }]) for (const title of ['', 'Dawn']) for (const victories of [0, 1, 7]) asks.push({ ...base, spins, wind, last, title, victories, flights: 1, lost: true, foe: 'Voss' });
for (const w of asks) for (const role of ['own', 'mechanic', 'pilot']) for (const t of lines(role, { ...w, call: 'sir' })) for (const address of ['sir', '']) {
  const text = aloud(address ? t : t.split(', sir').join(', X'), address || 'X'); for (const who of role === 'pilot' ? ['mate1', 'mate2'] : ['mechanic']) add(who, text, text);
}
console.log(JSON.stringify([...out.values()], null, 1));
