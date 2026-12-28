# On foot

You can walk about your own airfield: the mess, the sheds, the men, and your own aircraft in its own colours. Climb in and you fly.
Nobody has to. "Take off" on the briefing card starts a mission as it always did; "Walk out" beside it takes you there on foot. "Walk the airfield" in the menu does the same without a mission.

Code: `Prototype/game/onfoot.js` (walking, looking, climbing in), `solid.js` (what you cannot walk through), `company.js` (the men near you), `clubroom.js` (the mess), `fittings.js` (what stands in the sheds), `talk.js` (what they say), `foot.css`.
Check: `cd Prototype; node --test test/onfoot.test.mjs`, and `node test/onfoot.cjs out sixty|jasta|lafayette [day]` plays it through with real clicks, from the orders to the mission, and photographs every step.

## Keys

W A S D or the arrows walk, the mouse looks, Shift runs, E or a click uses, talks and climbs in, F opens the paint shop when you stand by your aircraft, the right button looks closely, Esc or P pauses. From the pause card you can go straight to the aircraft. On a touch screen there is a pad and a Use button.

## How it works

- Walls are not listed by hand. Every triangle that stands between shin (0.32 m) and head height (1.7 m) on the field is laid flat as a line on a plan, so whatever is built there is solid by itself. About 155,000 lines at Filescamp.
- The nearest men, within 9 m, change from copies into men with fingers, eyelids and a face that turns to you. At most five at once, fewer at some graphics settings and none at the lowest.
- The light in the mess is worked out once, for each corner of each board, from the windows, the lamps and the fire. Real sun comes through the windows on top of that. No lamp is added, because that would make the graphics card build every program again.
- After you climb in, the men swing the propeller. In a campaign the screen goes dark 2.6 s after she fires, and the mission begins where it always has.

## What is known

| What | Fidelity | source_ref |
|---|---|---|
| Filescamp had a mess with a large brick fireplace | documented | A. J. L. Scott, *Sixty Squadron R.A.F.* (1920), Project Gutenberg 47416 |

The kinds of building outside are covered in `airfields.md`.

## What is invented

- **The whole inside of the mess**: its size, windows, bar, piano, gramophone, armchairs, dartboard, colours and pictures (UNSOURCED). La Brayelle and the Lafayette's field have the same room with other curtains and another trophy.
- The trophy cloth on the wall. Both sides did cut such souvenirs from aircraft they brought down, but this one belongs to nobody (UNSOURCED).
- What stands in the sheds: benches, tool boards, spare engine, bare wing and fuselage, propellers. Made to look typical (UNSOURCED).
- **Every word that is said.** Nobody who speaks is a real person and no line is a quotation. What they say about the wind, the aircraft and your last flight is true of your game.
- How you climb in. The step and handholds of each aircraft are not modelled, and the same movement serves all of them.
- The names on the board are those of your own squadron book. The map is the briefing map of the flight.
