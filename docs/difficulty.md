# Difficulty

One choice in the menu (Difficulty, also reached from the orders), from Easy to Brutal. Normal was the game as it was before there were levels; since 28 December the player's own aircraft is much tougher on every level but Brutal. Code: `Prototype/game/level.js`. All of it is a choice for play, not history.

| | Easy | Gentle | Normal | Hard | Brutal |
|---|---|---|---|---|---|
| Enemy skill | 55 % of what it was | 88 % | as it was | 45 % of the way to perfect | 75 % of the way to perfect |
| How many go for a man alone at once | 1 | 2 | 2 | 3 | 4 |
| What a hit does to you | 14 % | 28 % | 35 % | 35 % | the same as to them |
| What your hits do to aircraft | 150 % | 110 % | the same as theirs | the same | the same |
| Keys ease the nose onto an enemy near the sight (Assisted) | yes | yes | yes | half as much | no |
| Spares her own wings, levels herself when you let go | yes | yes | yes | yes | no |
| Shot down | you recover | you recover | you recover | you recover | career over |
| Parachute (`parachutes.md`) | yes | yes | yes | yes | only Germans from April 1918 |

- Enemies never cheat: the same aircraft, air and guns at every level. Only their skill changes.
- The five rows of choices under "Or mix your own" can be set one by one. The level then reads "Your own mix".
- "Enemy in the campaign: Gentler" from before is now "Beginners" (the same 55 %). "One life" is kept. Both moved here from Your pilot.
- A quick fight and Build a fight keep the enemy pilots chosen there. Damage, help and how many attack at once follow the level. In famous fights and raids the level sets the enemy pilots too, but the gunners of airships and bombers shoot as well as ever, and airships are as hard to burn as ever.
- Flying school is the same at every level. Assisted or Full control stays a setting of its own.
- In Brutal, Assisted still stops a spin when you let go.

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
