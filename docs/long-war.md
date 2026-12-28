# The long war

A career without a last mission, on the British or the German side. On the first page: "Long war, British" and "Long war, German". The six historical campaigns are not touched by it.

**source_ref: UNSOURCED, all of it.** The squadron, its men, the attacks, their dates and every order are made up, and the game says so. No real person is in it, neither as a friend nor as an enemy, so nobody real can die in it. Real are the aircraft, the ground, and the notes about ranks and medals, which come from the other campaigns.

## What you do
Every day there are three orders, each at another of three pieces of the front: Vimy, the Scarpe, Tilloy. You take one. Once you command, "Plan one yourself" is there too. Every flight counts and moves the date by about five days.

Something is always being prepared:

| | What decides it |
|---|---|
| Their attack | How well that piece of the front is held on the day |
| Our attack | The same, but it must be held clearly better |
| A picked squadron sent against you, in its own paint | You and your flight must bring down four of them in time (three after a defeat) |

After 5 to 7 flights it is over, and a flight or two later the next thing begins.

## What follows from it (`Prototype/game/longwar.js`)
| | Changes with |
|---|---|
| The front, three times -5 to 5 | A job done there 0.7 to 1.4 up, and 0.2 for each enemy down; a failure 0.3 down. Where something is being prepared it sinks every flight |
| Enemy strength in the air, 0 to 10 | Down with every victory, up after a defeat, and slowly back to 5. Decides how many there are and how good |
| Machines on the field, up to 14 | Down with every one lost, one more every second flight. Decides how many fly with you |
| New aircraft | Success brings yours sooner and holds theirs up; defeat the other way round |
| Who lives | Your pilots have only nicknames. Who is lost stays lost and is in the squadron book. New ones come |

After a success you choose: new machines, two good men, or a quiet week. A defeat never ends the war: the line is patched up, two machines are sent, and the next task is easier.

When each side gets an aircraft without any help is our estimate: S.E.5a August 1917, Camel November 1917; Albatros D.V July 1917, triplane November 1917, Fokker D.VII May 1918. After 11 November 1918 the war simply goes on. The page says so.

## The ladder
British: up to Major as in 60 Squadron, then Lieutenant-Colonel, Colonel, Brigadier-General. German: up to Hauptmann as in Jasta 11, then Major, Oberstleutnant. That anybody of such a rank flew with a squadron is our addition, and the scene says so. The top takes about 80 flights.

## Measured
- Dice instead of flying (`TELL=1 node --test test/longwar.test.mjs`): somebody who does 85 of 100 jobs and always goes where it matters wins 78 to 90 of 100 tasks. The same pilot who never goes there wins 15 to 21. Somebody who does 55 of 100 jobs wins 33 to 37.
- A stand-in pilot flying the real orders did 8 to 9 of 10 jobs (83 flights) and was shot down in at most 7 of 100.
- Untested: how it feels over many evenings, flown by hand.

`node test/longwar-flow.cjs out longA` (or `longC`) plays it through the real pages and takes pictures.

The land is that of early April 1917 all through, whatever the date says (`frontFor` in `Prototype/game/when.js`): this war never fought the real battles that moved the line.
