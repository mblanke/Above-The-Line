# Difficulty

One choice in the menu (Difficulty, also reached from the orders), from Easy to Brutal. Normal was the game as it was before there were levels; since 28 December the player's own aircraft is much tougher on every level but Brutal. Code: `Prototype/game/level.js`. All of it is a choice for play, not history.

| | Easy | Gentle | Normal | Hard | Brutal |
|---|---|---|---|---|---|
| Enemy skill | 55 % of what it was | 88 % | as it was | 45 % of the way to perfect | 75 % of the way to perfect |
| How many go for a man alone at once | 1 | 2 | 2 | 3 | 4 |
| What a hit does to you | 14 % | 28 % | 35 % | 35 % | the same as to them |
| What your hits do to aircraft | 150 % | 110 % | the same as theirs | the same | the same |
| Keys ease the nose onto an enemy near the sight (Assisted) | yes | yes | yes | half as much | no |
| How close a round of yours must pass to his body, 1 is the real size | 4 | 3 | 2 | 1 | 1 |
| The keys begin to help with aiming (Assisted) | 600 m, 34° off the nose | 600 m, 34° | 600 m, 34° | 380 m, 14° | never |
| Spares her own wings, levels herself when you let go | yes | yes | yes | yes | no |
| Shot down | you recover | you recover | you recover | you recover | career over |
| Parachute (`parachutes.md`) | yes | yes | yes | yes | only Germans from April 1918 |

- Enemies never cheat: the same aircraft, air and guns at every level. Only their skill changes.
- The five rows of choices under "Or mix your own" can be set one by one. The level then reads "Your own mix".
- "Enemy in the campaign: Gentler" from before is now "Beginners" (the same 55 %). "One life" is kept. Both moved here from Your pilot.
- A quick fight and Build a fight keep the enemy pilots chosen there. Damage, help and how many attack at once follow the level. In famous fights and raids the level sets the enemy pilots too, but the gunners of airships and bombers shoot as well as ever, and airships are as hard to burn as ever.
- Flying school is the same at every level. Assisted or Full control stays a setting of its own.
- In Brutal, Assisted still stops a spin when you let go.

Since 29 December 2026 your rounds do two to three times the harm on every level but Brutal, and enemies ease out of a turn now and then: see `docs/dogfights.md`. The table below is older than that.

## Measured
Before the player's aircraft was made tougher (`docs/handling.md`, "Damage"), so all but Brutal are easier now than this table says.
`node test/levels.mjs`: a stand-in pilot of skill .7, all 65 missions, the same seeds for each level (28 December 2026).

| | Job done | Shot down or crashed |
|---|---|---|
| Easy | 85 % | 10 % |
| Gentle | 78 % | 16 % |
| Normal | 68 % | 25 % |
| Hard | 58 % | 36 % |
| Brutal | 53 % | 45 % |

130 flights a level (`FROM=1`, 2 of each mission). Chance alone moves each figure by about 4 points, so the order is sound but the size of one step is not exact.
Gentle was first set at 78 % skill, 65 % damage and 120 % for your hits: over 65 flights it came out like Easy (12 % and 14 % shot down or crashed), so it was made harsher.
The stand-in flies with a careful hand and does not use the keys, so it does not feel the help with aiming, or the loss of the forgiving hand. **Nobody has flown the levels by hand yet.**

Tests: `test/level.test.mjs`; `node test/level-flow.cjs out` clicks through the page and starts flights.

## A clumsy player
`node test/clumsy.mjs [flights] [levels]` flies the first five missions of all six campaigns with somebody who has only the keys: he answers what he sees half a second late, holds a key at least a third of a second, pulls as hard as he can, never touches the throttle, shoots from 450 m and hardly looks at the ground. It is a model of a beginner, not a beginner.

- **The ground (28 December 2026).** 45 % of 270 flights ended with him dead or down, nearly always an undamaged aircraft flown into the ground in a turning fight, 2.5 to 14 minutes in. The game never said a word about it. Now `game/lookout.js` warns him and, in the last moment, levels the wings and pulls: 2 % of 360 flights. It works with Assisted handling on every level but Brutal, with keys, stick, mouse and touch, and not in lessons, landings or with a wing gone. The aircraft flies as before; only the hands get help. `ALONE=1` flies without it.
- **Hitting something.** He shot down nobody in 60 flights on Easy. The keys now help from further out and further off the nose, and rounds that pass close count (rows in the table above): about 0.6 victories a flight on Easy, 0.4 on Gentle and 0.2 to 0.3 on Normal, over 90 flights each. Hard and Brutal are as they were.
- **Balloons.** The help with aiming never knew about balloons, and a balloon took about 25 hits to burn. Now the keys help with an enemy balloon within 700 m, and it catches fire 4, 3 or 2 times as easily on Easy, Gentle and Normal. The two early balloon missions went from 0 to 15 of 18 won.
- **Quick fights.** Of his quick fights (18 for each size and level), 44 to 83 % were not over after 15 minutes, except one against one on Easy (11 %). Beaten enemies had flown home, up to 25 km away, and the game kept waiting for them. Now a man who flies home is let go (`game/leave.js`), and Enter ends a fight, built ones too, when you are out of rounds, your engine is failing, they have had enough, or nothing is settled after four minutes. Nobody is made to stop.
- **The flying school.** `node test/clumsy-pupil.mjs` flies the nine lessons with the same sort of hands. Before: stall and "leading a target" 0 of 8, landing 4 of 8 (always a crash on the German side), the others 6 to 8 of 8; "fly level" was asked just as strictly however long he had tried. Now the instructor asks for less the longer you are in one step: strict for 20 seconds, down to a third after a minute. Close to the grass with the engine idling, the hands get a little help to ease her down, outside the school too. All nine lessons: 8 of 8.
- **The way home.** A fight drifts with the men in it, up to 7 km behind the other side's lines, and the flight back could take minutes with nobody near. Once the work is done and no enemy is within 1.8 km, Enter (or a tap on the order) ends the mission at home. Not with a fire, a spin or a wing gone.

## Even missions
29 December 2026. Every mission is flown by two test pilots: a careful one (the stand-in, skill .7) and the clumsy one on the keys. All of these rules are for play and ours; none is history.

- **The enemy lets you go.** From a minute after the order to go home his fighters turn back one by one, the farthest first (`letGo()`, `campaign.js`). Most late losses were men chased for minutes after the work was done. Not on Hard and Brutal.
- **A two-seater shot up badly goes home**, and that counts as stopped (`turnBack()`): the losses of all its parts add up to .9 of one part.
- **Many rear guns shoot wider.** Where more than two machines in a mission have a gunner, each adds 20 % to the spread of all of them (`wild`). Five or six at once is what killed the clumsy one most. Not on Hard and Brutal.
- **Late scouts come to you**: from their own side, but from no more than 1.1 km away. Before, you were home before they arrived.
- **Firing at the ground**: 20 rounds within 150 m, on Hard and Brutal 30 within 110 m as before. The help with aiming now knows the smoke, as it knows a balloon (`still`).
- **One gun** (Nieuport, SPAD and the like): in one pass there is time for half the rounds. Up to Normal 12 of them hold a target on the ground instead of 20, and a balloon catches fire twice as easily per hit (`single`). 16 flights each at Verdun, clumsy pilot: "fort" 38 to 75 % won, "casale" 25 to 56 %. Part of the second is the test pilot himself: he used to circle a balloon for ever, and now flies off after half a minute and comes back. An estimate for play, not history.
- **Machines without a forward gun** turned for home in the first second, because that gun was empty. That left three missions without an enemy.
- Single missions were moved closer to the enemy or given weaker pilots where they stood out. Numbers of aircraft that are documented were not touched.

`node test/balance.mjs [flights] [level]` makes the table for the campaigns (about eight minutes with 8 flights on 4 cores), `node test/balance-single.mjs` the one for the flights that stand alone, `test/balance.test.mjs` checks the rules in seconds.

Normal, 8 flights of each of the 125 campaign missions by each pilot, same seeds and same test pilots, main 9d86e0a against this version (the changes of `dogfights.md` included):

| | Before | Now |
|---|---|---|
| Careful pilot: job done | 91 % | 96 % |
| Careful pilot: shot down or crashed | 6 % | 2 % |
| Clumsy pilot: job done | 79 % | 91 % |
| Clumsy pilot: shot down or crashed | 12 % | 8 % |
| Missions the careful pilot wins less than half the time | 2 | 0 |
| Missions the clumsy pilot wins less than half the time | 19 | 0 |

With 8 flights one mission's figure can be off by 15 to 20 points; the totals are sound to about 1 or 2. Patrols count as won when you come home after the fight, so most stand near 100 %. Hard and Brutal were not measured again. **Nobody has flown these missions by hand yet.**
