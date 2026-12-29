# Dogfights

How a fight feels for the person at the controls, and what was done about it on 29 December 2026. Everything here is for play, not history. Nothing of it touches Brutal, whose results in 250 test flights are the same as before.

## What was wrong
Measured with `node test/dogfight.mjs`: fights of one, two and four a side at 1,300 m, flown by a stand-in on the keys (a third of a second late, only whole keys) and one on a flight stick (late, with an unsteady hand).

- **A stick had no help with aiming at all**, only the keys had. The stand-in on the stick had not one hit in 48 minutes of fights of one against one on Normal.
- **An enemy needed 33 hits in the body**, or 62 spread over body and wings, before he went down (median of 400). The stand-in on the keys made about four a minute.
- **The marked enemy jumped** to another 12 to 18 times a minute in a crowd, and the help with aiming jumped with it.
- **No sign that you were hitting.** No sound, and a puff of dust 20 cm wide.
- **No warning** of somebody behind you, where most of the hits came from.

## What there is now
| | Where | Easy | Gentle | Normal | Hard | Brutal |
|---|---|---|---|---|---|---|
| Your rounds do so many times the harm | `punch`, `level.js` | 3 | 2.5 | 2 | 2 | 1 |
| A ring where to aim, inside 400 m | `ring()`, `duel.js` | yes | yes | yes | no | no |
| Help with aiming, on keys, stick, mouse and touch (Assisted) | `KeyStick`, `keys.js` | full | full | full | half | none |
| Enemies ease out of a turn while you are after them | `slips()`, `tactics.js` | often | often | every 10 to 15 s | half as often | never |
| Your hits seen and heard, how he is in words, "Behind you!" | `Duel`, `duel.js` | yes | yes | yes | yes | no |

The mark stays on one enemy until another has clearly been the better one for a moment (`Eye`, `keys.js`). Holding T still keeps it where it is.

## Measured, Normal, 24 fights each, four minutes at most
| | One against one won | Hits a minute | Longest without a chance | Mark jumps a minute, four a side |
|---|---|---|---|---|
| Keys, before (12 fights) | 33 % | 3.7 | 59 s | 15.8 |
| Keys, now | 83 % | 7.4 | 26 s | 2.3 |
| Stick, before (12 fights) | 0 % | 0 | 110 s | 17.9 |
| Stick, now | 75 % | 7.0 | 32 s | 2.1 |

Missions: the clumsy player on the keys (`test/clumsy.mjs`, 90 flights a level) brings down 1.1 a mission instead of .6 on Easy and .6 instead of .3 on Normal, and wins as many missions as before (Normal 88 % against 86). The careful stand-in on Normal: 90 % won before and after, 1.03 brought down instead of .75.

Not flown by a person yet, neither on the keys nor on the X56, and the new sounds have not been heard by anybody.

## Behind a two-seater
A fighter comes at a two-seater from below and pulls up to shoot once he is within 155 m. A machine that climbs badly never got that near, and sat 200 to 300 m behind without firing: over twelve fights of five minutes, up to 279 s on average for an Eindecker behind a B.E.2c and 220 s for an Albatros W.4 behind a Short. After twelve seconds he now shoots from where he is, from up to 110 m further off (`lurk` in `Pilot.think`, `sim.js`). The same two pairs now wait 27 and 87 s. The missions come out as before (250 flights on Normal, 92 % won against 90).
