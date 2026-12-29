// Everything that is said aloud. No sound here, so Node can test it, and Tools/voices/make.py reads it to know what to record.
// All of it is written for the game: nobody here is a real person. Nor could anyone be heard in the air: there was no radio, and the engine drowned every shout.
// The voices stand for what a wingman showed you with his hands, his wings and his lights (docs/voices.md)
const SIDES = { ahead: 'dead ahead', behind: 'behind us', 'to the right': 'on the right', 'to the left': 'on the left' }, LEVELS = { '': '', ', above': ', high!', ', below': ', low!' };
// name: [who says it, how pressing it is, seconds before it may be said again, the words, a few ways of putting it]
export const CALLS = {
  ...Object.fromEntries(Object.entries(SIDES).flatMap(([s, say]) => Object.entries(LEVELS).map(([l, up]) => ['enemy ' + s + l, ['mate', 2, 20, [`Enemy, ${say}${up || '!'}`]]]))),
  prey: ['mate', 2, 30, ['There they are, ahead of us!']],
  scouts: ['mate', 3, 30, ['Scouts! Coming down on us!']],
  tail: ['mate', 4, 14, ['Behind you! Break!', 'Look out, on your tail!', 'He is right behind you!']],
  got: ['mate', 1, 8, ['You got him!', 'He is going down!', 'Good shooting!']],
  lost: ['mate', 1, 15, ['We have lost one!', 'One of ours is going down!']],
  hurt: ['mate', 1, 10, ['I am hit. Going home.']],
  engine: ['mate', 1, 10, ['My engine is going. I am turning back.']],
  empty: ['mate', 1, 10, ['Out of rounds. Going home.']],
  yes: ['mate', 1, 4, ['Right!', 'With you!', 'Understood!']],
  home: ['mate', 1, 60, ['That will do. Home!']],
  'give attack': ['you', 3, 1, ['Get that one!']],
  'give free': ['you', 3, 1, ['At them, lads!']],
  'give cover': ['you', 3, 1, ['Cover me!']],
  'give close': ['you', 3, 1, ['Close up on me!']],
  'give home': ['you', 3, 1, ['Home! Go home!']],
  contact: ['mechanic', 3, 5, ['Contact!']],
};
// The words on the screen name the aircraft, the ace, the numbers and your rank. What is heard is the same line without them, so that each line is recorded once. A German mechanic's sir is recorded as Herr Leutnant, a French one's as mon ami
export function aloud(text, address = 'sir', french = false) {
  let t = text.split(', ' + address).join(address === 'sir' || address === 'Herr Leutnant' || (french && address === 'mon ami') ? ', sir' : '');
  for (const [a, b] of [
    [/^The .+? is ready\b/, 'She is ready'], [/, \d+ kilometres an hour/, ''], [/^So it is ".*?" for you.*?\. /, 'So you are next. '], [/^.+ has been seen about\. If you meet him, do/, 'One of their aces has been seen about. If you meet him, do'],
    [/^That is \d+ now/, 'That is another one'], [/^\d+.*! They will/, 'Look at you! They will'],
  ]) t = t.replace(a, b);
  return t;
}
