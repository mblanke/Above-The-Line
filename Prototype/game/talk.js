// What the men on the airfield say to you. All of it is made up for the game: nobody here is a real person and no line is a quotation.
// Every line is true of the flight you are about to make: the machine, the wind, the hour, what happened last time.
// w: { type, spins, theirs, french, wind: [north, east] m/s, hour, title, rank, flights, victories, last, lost, foe, tired, side }
import { TURN } from './region.js';
const QUARTERS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const windFrom = ([n, e]) => QUARTERS[Math.round(((Math.atan2(-e, -n) - TURN) / (Math.PI * 2)) * 8 + 16) % 8];
export function sir(w) {
  return w.call || (w.theirs ? 'Herr Leutnant' : w.french ? 'mon ami' : 'sir');
}
export function lines(role, w) {
  const S = sir(w),
    kmh = Math.round(Math.hypot(...w.wind) * 3.6),
    from = windFrom(w.wind),
    out = [];
  if (role === 'own') {
    out.push(`The ${w.type} is ready, ${S}. Tanks full, guns loaded. Climb in when you like.`);
    out.push(
      kmh < 8
        ? `Hardly a breath of wind, ${S}. She will want a longer run to get off.`
        : `The wind is in the ${from}, ${kmh} kilometres an hour. Mind it when you turn, ${S}.`,
    );
    if (w.spins) out.push(`The whole engine goes round with the propeller, ${S}, so she pulls to one side. Give her time before you turn.`);
    else out.push(`Let the engine warm, ${S}. She does not like to be hurried when the water is cold.`);
    if (w.flights === 1) out.push(`One flight behind you, ${S}. The next is easier. So they tell me.`);
    if (w.last && !w.last.ok) out.push(`Never mind last time, ${S}. You came back, and so did she.`);
    out.push(`I will swing her for you. Shout when the switch is on, ${S}.`);
  } else if (role === 'mechanic') {
    out.push(`Morning or evening, there is always one of them in pieces, ${S}.`);
    if (w.spins) out.push(`Castor oil, ${S}. It gets into everything, and it never comes out of your clothes.`);
    out.push(`A wire that hums is a good wire, ${S}. It is the quiet ones I go over twice.`);
    out.push(`Yours is the one standing out in front, ${S}.`);
    if (w.victories > 0)
      out.push(
        w.victories === 1
          ? `We heard about your first, ${S}. The whole shed did.`
          : `That is ${w.victories} now, ${S}. We are keeping count in here.`,
      );
    if (w.lost) out.push('There is room in the shed that there was not last week. Nobody says much about it.');
    if (w.hour < 7) out.push(`Up since three, ${S}. They fly better if you warm the oil first.`);
    if (kmh > 25) out.push(`Too much wind to leave a door open today, ${S}.`);
  } else {
    if (w.title) out.push(`So it is "${w.title}" for you${w.surname ? `, ${w.surname}` : ''}. Come and have something hot when you are back.`);
    else out.push('Nothing on the board for you today. Take her up anyway, it is a pity to waste the light.');
    if (w.foe) out.push(`${w.foe} has been seen about. If you meet him, do not try to turn with him alone.`);
    if (w.last)
      out.push(
        w.last.ok
          ? 'That was well done, the last one. Do not let it go to your head.'
          : 'We all have days like your last. Look behind you more often, that is all I know.',
      );
    if (w.lost) out.push('Sit anywhere. Nobody minds which chair, only do not ask whose it was.');
    out.push('Look behind you. Then look again. That is all the advice there is.');
    if (kmh > 15)
      out.push(
        `The wind is in the ${from}. ${/west/.test(from) ? `It will carry you ${TURN ? 'over the lines' : 'east'} faster than you think, and it will be against you coming home.` : 'For once it will help some of us home.'}`,
      );
    out.push('That gramophone has one record. We have asked for another.');
    if (w.victories >= 5) out.push(`${w.victories}${w.surname ? `, ${w.surname}` : ''}! They will be wanting your photograph.`);
  }
  return out;
}
// The next thing this man has to say. m.told remembers how far he has got, so that he does not repeat himself at once
export function speak(m, role, w) {
  const l = lines(role, w);
  // your own mechanic begins at the beginning; any other man with something nobody has said yet, if there is such a thing left
  if (m.told !== undefined) m.told = (m.told + 1) % l.length;
  else m.told = role === 'own' ? 0 : Math.floor((Math.abs(m.n * 7.3 + m.e * 3.1) % 1) * l.length) % l.length;
  const heard = w.heard || new Set();
  for (let i = 0; i < l.length && heard.has(l[m.told]); i++) m.told = (m.told + 1) % l.length;
  heard.add(l[m.told]);
  return l[m.told];
}
