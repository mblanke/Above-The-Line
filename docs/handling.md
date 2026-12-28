# How the aircraft handle

Run `node test/handling.mjs` in `Prototype/` to print these again, or add types to see only those.

## What changed on 27 December 2026
- **A turn holds its bank.** Before, holding the pull key let the bank creep on by itself: the Albatros D.III went from 52 to 85 degrees turning left and lost 150 m in 25 seconds. Now it stays where you put it.
- **The stall is worked out along the wing.** Each side has three strips with their own angle and speed, so a wing drops, the ailerons fade and a spin follows from the lift and drag curves.
- **Every fighter can spin.** Assisted: only with full back stick and full pedal together. Let go and it comes out and levels itself. Full control: any careless stall can do it. Opposite pedal, then stick forward.
- **Full control starts trimmed.** Hands off for ten seconds the Nieuport 17 used to bank 40 degrees; now 9.
- **Assisted feet lead the stick.** Rolling swings the nose the wrong way (adverse yaw). In Assisted the rudder now cancels about half of it; without that, the computer pilots hit about a third to half as often. Full control leaves it all to you.
- **Computer pilots roll upright before pulling out** when low, instead of pulling through on their backs.
- **It shakes before it stalls**, about 3 degrees before, and says so on the screen.
- **Rough air**, strongest near the ground. In a Nieuport at 350 m it rocks the wings through about 7 degrees and shifts the load by about a quarter of a g. Strengthened later that day, with the shake before the stall, because neither showed in the picture at 4K.
- **Letting go in Assisted really recovers** (27 December). On the keys the stick eases back to the middle, and that last bit of movement used to cancel the recovery: a Nieuport 17 lost 618 m and was still in a steep dive. Now 6 types, both ways, with the keys held for 6 different times, came out in 72 to 240 m. 184 mission flights with the same seeds ended exactly as before. Test: `test/sim.test.mjs`.

## Forgiving, for the player only (27 December, evening)
Marc-Andre, after a first flight on the new handling: "i couldn't recover from a little stress... that's a little too accurate and unforgiving". A real pilot feels load and speed through the stick and stops in time. A key tells you nothing. So `forgive` (set for the player in `Battle.add`, code at the end of `handling.js`) feels it for you. Computer pilots fly as before.

- **Pulling**: the stick gives at most about three quarters of the load that would break the wings, less when already fast. With the ground coming up it goes to nearly all of it: pulled out of a 45 degree dive at 200 km/h with the key held, 26 to 35 m is enough, and 52 to 75 m with the wings shot to pieces.
- **Diving**: the push fades out near 60 degrees down. When the dive gets too fast the engine eases back and the nose comes up by itself.
- **Letting go**: after half a second hands off in a spin, a steep dive or on her back, she flies herself back to level, in Full control too. Touching the stick in Full control takes over again.
- **Wings** give for 0.7 s of overload before they break, unless it is half as much again as they can carry. Shot-up wings are still weaker, and gunfire can still take them off.

| | Before | Now |
|---|---|---|
| Ten keyboard mistakes, 7 types, sound and damaged wings, both settings: broken, still spinning or still diving at the end | 197 of 280 | 0 of 280 |
| Hands off after 5 s of full dive, Assisted | all 7 types broke | 53 to 215 m lost |
| Hands off in a spin, Assisted | 62 to 151 m lost | the same |
| Hands off in a spin, Full control | 6 of 7 types broke | 95 to 141 m lost |

Difficulty, old handling against new, same seeds: a stand-in pilot won 721 and 692 of 1,040 mission flights (all 65 missions, 16 each; the difference could be chance, and it already flies with a careful hand); a pupil on the keys won 39 and 41 of 48 of the flying school's fights.

Found on the way: limiting how fast the nose may come up, and not only the load, halved the wins in the two hardest missions, because a snatched shot came too late. So the limit is loose until the load has built up.

All limits are choices for play, not history. Test: "forgiving" in `test/sim.test.mjs`.

## Strain, for the player (28 December)
Marc-Andre: "strain is still way too high ..". Measured on the keys, ten types: a long dive held the bar in the red (above .75) for 61 to 84 % of the time, only from speed, and a hard turn in Assisted shook the picture for up to 94 % of the time, because it flies at the edge of the stall. So with `forgive` (every level but Brutal):

- **Wings carry twice the load and 1.6 times the speed** of the real figures (`limits` in `handling.js`). The stick still asks for the same load, so turns are as tight as before. The bar shows the share of the new strength.
- **With sound wings the bar stayed at .40 or below** in hard turns, snatches, jinking, long dives and hauling out. With the wings shot to nothing it reached about .8 in a hard pull. No creaking, warning or shaking comes from strain below .74.
- **The stall's shake and sound** are left out until she is really going (`felt`). Assisted: 0 % of a hard turn for nine of the ten types, 14 % for the D.VII. Full control still shakes when you haul her into a stall. The stall and spin lessons keep the whole warning.
- **Shot-up wings matter much less** than before: they no longer fold from your own flying. Collisions still take them off.
- **Brutal keeps the real limits.**

Same seeds, old against new, stand-in pilot: 556 and 550 of 750 missions won, 113 and 114 killed. All of it is a choice for play, not history. The bullets about pulling, diving and wings giving above are the first, milder version; the letting go and the lifted nose are unchanged.

## Every way the player's wing can come off (28 December, evening)
Marc-Andre, on version 0.3.36 or earlier: "2 missions and i lose a wing right away". Which way it went is not known. With `forgive`:

| Cause | Before | Now |
|---|---|---|
| Load and speed | broke past the real limits, sooner with hits | sound wings never break; the worst the keys could do to wings with nothing left did not break them either |
| Bullets, shells | only weakened the wings, which then broke under load | the same weakening, but from half strength down she rolls up to a quarter slower, and at a third the screen says the wings are in rags |
| Touching an enemy | one wing off, both machines, at once | both are torn (35 % of the wings) and thrown apart, with a warning; with wings already in rags it is the real thing |
| Touching your own men | the same | they pass through |
| A machine that starts weak (78 to 90 %) | broke sooner | sound, as far as flying goes |

750 mission flights by a stand-in: 21 lost a wing before, all in collisions, and none now; 568 won against 556. Brutal keeps every real limit. The numbers are choices for play.

## Damage, for the player (28 December, night)
Marc-Andre: "plane is still fragile and the slightet damage causes stalls". Every engine hit used to cost 9 to 19 % of the power for good, and a key held back on what was left hung her on the propeller. On every level but Brutal (`forgive`), now, all of it a choice for play and not history:

- A hit does 35 % of the harm (`SOAK` in `handling.js`), from bullets, shells and flaming onions alike. Brutal, and every other aircraft, keep the old figures.
- Engine and controls work whole down to half gone, then fade to 72 % of the power and 70 % of the answer at worst (`pull`, `grip`). An empty tank still stops the engine.
- She never hangs on her propeller: as she slows the nose comes down by itself, whatever key is held (`nose` in Assisted, `ease` in Full). With speed in hand and the stick held back she still goes over the top of a loop.
- In Full the feet now stop a spin nobody asked for, as they did in Assisted. Full back stick with full pedal is still a spin on purpose, and the stall and spin lessons of the flying school are untouched.

Measured (keys, 0, 6 and 20 hits in one place, six types, climbing, pulling, turning, level, 40 s): Assisted stalled up to 4.4 s with a hit engine and 2.7 s unhurt, now never. Random clumsy keys, 168 flights of 60 s with 10 random hits: Assisted, stalled in 34 before and 7 after; Full, 24 % of the time before and 0.9 % after. Stand-in pilot, 125 missions, 3 flights each on the same seeds: won 291 before and 338 after, killed 44 and 18. So Normal is easier than it was. Not flown by Marc-Andre yet.

## The hard turn, for the player (28 December, night)
S and D held together rolled her past the vertical and wound her down in a spiral: 366 to 604 m lost in 15 s. In Assisted, on every level but Brutal, with the stick back she now stops at about 75 degrees of bank, flatter while the nose is below the horizon (`lean` in `handling.js`): 42 to 105 m lost in the same 15 s, turning 397 to 557 degrees. Without back stick she still rolls all the way round. The shake and sound of the stall wait in Assisted until half the wings have let go (`felt`); in such a turn there is none. Stand-in pilot, 106 missions, 3 flights each on the same seeds, with a slightly flatter limit (1.2 radians, now 1.3): won 283 against 289 before.

## Coming down (28 December, night)
Marc-Andre: "if I can land a plane with a torn wing.. is the pilot automatically dead?" It was so: a lost wing counted as dead however she came down. Now the way she meets the ground decides (`arrival` in `sim.js`), for the player on every level. All limits are choices for play, not history.

| | Sinking less than | Bank less than | Nose down less than | Slower than |
|---|---|---|---|---|
| Down in one piece, not on fire | 5 m/s | 26 degrees | 11 degrees | 158 km/h |
| Wounded but alive | 13 m/s | 63 degrees | 34 degrees | 223 km/h |
| The same on Brutal | 8 m/s | 40 degrees | 20 degrees | 180 km/h |

Anything harder kills. On the far side of the lines you are a prisoner. Where flying is forgiving, a machine that has lost a wing keeps 55 % of her lift (42 % on Brutal), with less drag and much less roll (`RAGGED`), so she can be flown down but not kept up. Measured on the keys, 7 types, 42 flights each from 200 and 1,000 m, Assisted: flown with care, unhurt 81 of 84 and wounded 3; hands off, unhurt 33 and wounded 51; mashing the keys, killed 81 of 84. In Full with hands off 24 of 84 were killed. Computer pilots follow the old rule.

## Small repairs (28 December, night)
Marc-Andre: "can a pilot make small repairs?" J, the key that clears a jam (also Clear on a touch screen and the jam button on a stick), now also puts right the worst thing within reach (`repair.js`). A message says when. Three in a flight, one on Brutal. A hit breaks it off without using one up. In a two-seater the other man halves the time. Holes, spars and wings stay as they are until you land.

| Worst first | Takes | Gives |
|---|---|---|
| Fire | 2.5 s | the fire is out |
| Empty tank | 3 s | a fifth of a tank from the reserve, once |
| Leaking tank | 4 s | the leak stops |
| Engine below 45 % | 5 s | 35 % more, at most to 75 % |

**Sourced.** Side-slipping to keep the flames off: Alan McLeod, 27 March 1918, burning in the air ([Wikipedia](https://en.wikipedia.org/wiki/Alan_Arnett_McLeod), citing Voss, *Flying Minnows*, 1935, and the *London Gazette* 30663 of 30 April 1918; not chased to either). He did not put the fire out, he crashed. A fire in the fuselage beaten out in the air with a glove, and a tank holed so that "the pressure went, and with it the petrol supply" and the engine stopped: Alan Bott, [*Cavalry of the Clouds*](https://gutenberg.org/files/31211/31211-h/31211-h.htm), chapter III.
**Leads only.** The Camel's hand pump for tank pressure and its separate gravity tank ([Great War Forum](https://www.greatwarforum.org/topic/258102-inverted-fuel-supply/)).
**UNSOURCED, made up for play.** That a side-slip puts out a petrol fire, that a pilot plugs a leaking tank in the air, that nursing gives power back, that every type has a reserve tank, and all the times and amounts.

## Measured at 1,200 m in the game

| Type | Stall | Full circle, left / right | To 60 degrees of bank, left / right | Spin, left / right |
|---|---|---|---|---|
| Nieuport 17 | 82 km/h | 13.1 / 13.1 s | 1.03 / 1.29 s | 80 / 279 degrees a second |
| Albatros D.III | 87 km/h | 15.7 / 15.3 s | 1.32 / 1.55 s | 142 / 201 |
| Sopwith Camel | 73 km/h | 13.7 / 12.3 s | 0.97 / 1.12 s | 84 / 243 |
| Fokker Dr.I | 74 km/h | 11.4 / 12.9 s | 0.92 / 1.04 s | 85 / 261 |
| S.E.5a | 82 km/h | 16.7 / 13.6 s | 1.24 / 1.45 s | 182 / 222 |

The circle is the best of several tries by a simple autopilot, so differences of a second or two between left and right mean little.

## What is sourced and what is not
Speed and climb still match `Data/aircraft/validation.csv` for the Camel. **Handling is estimated**: the curves past the stall, spin rates, the tail's shielding, the slipstream, the rough air and `gentle` have no measurement behind them. No wartime spin test has been found and read yet.

Leads only, not primary sources:
- Javier Arango on his Camel, as summarised at https://forum.il2sturmovik.com/topic/71938-summary-of-essay-by-javier-arango-on-sopwith-camel-handling-characteristics: about 16 s for a circle either way, nose up turning left and down turning right, and a stall less gentle than the Dr.I's. The game's Camel circles in 12 to 14 s, quicker than that.
- https://www.flyingmag.com/pilots-places-pilots-adventures-more-calculated-sopwith-camel/: steady turns equal both ways, faster roll to the left. The game does both.

## For someone adding a type
Nothing new is required. `gentle`, 0 to 1, makes the lift fade past the stall instead of breaking. The Dr.I has .4.
