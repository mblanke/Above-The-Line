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
