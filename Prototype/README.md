# Prototype

A browser game used to answer two questions early: how does it feel, and is the fight fun? It is also the
reference for the Unreal port. `game/sim.js` has no graphics, so its behaviour can be tested and copied exactly.

| File | Holds |
|---|---|
| `game/sim.js` | Flight, engine, guns, damage, structural failure, enemy pilot |
| `game/battle.js` | Any number of aircraft, target choice, formation, observers, balloons, anti-aircraft fire |
| `game/campaign.js` | The ten missions of April 1917, their sources, and the running month |
| `game/country.js` | The shape of the land and the front line |
| `game/models.js` | Cockpits, countryside and sky |
| `game/kit.js`, `guns.js`, `engines.js`, `planes.json` | Copied from `Models/` by `assets.py`. Don't edit here |
| `game/sound.js` | All sound, synthesised |
| `game/country.js`, `places.js` | The real Arras front: towns, rivers, roads, front line, heights |
| `game/tiles.js`, `ground-worker.js`, `stream.js` | Ground tiles: made or read from disk, trenches and shell holes dug in, shown fine near you and coarse far off |
| `game/batteries.js` | Where guns, flak and balloons stand, and how heavy the shelling was each day. No graphics |
| `game/flak.js` | Flak that corrects its aim, flaming onions, machine guns from the trenches. No graphics |
| `game/warfront.js` | Draws all that, with gun pits, men, wagons, winches and parachutes. Sources: `docs/front.md` |
| `game/veil.js` | Keeps far clouds from showing through smoke |
| `game/fx.js`, `sound.js` | Fire, smoke, crashes, shell bursts; engines, guns and wind. No recordings |
| `test/rate.cjs` | Measures frame rate, writes `docs/performance.md` |
| `test/fx.cjs` | Photographs each effect |
| `test/guns.cjs` | Photographs the guns firing, the drum change and the observers' guns |
| `game/towns.js`, `buildings.js` | Street plans, houses, churches, ruins, wire |
| `game/land.js` | Paints it; towns, woods, pit heaps |
| `serve.py` | Runs the game on this computer, with measured ground if built |
| `test/smoke.cjs` | Two-minute check that it starts and flies |
| `game/game.js` | Controls, cameras, sound, menus |
| `test/warfront.test.mjs`, `test/front.json` | Tests the front line; views of it for `test/views.cjs` |
| `test/sim.test.mjs` | Matches JSBSim within 2 %, wing failure, gunsight, enemy skill ladder |
| `test/campaign.test.mjs` | Flies every mission to an end, several times (about 10 minutes) |
| `test/shots.cjs` | Plays the game in a headless browser and takes screenshots (needs `npx playwright install chromium`) |

Sourced: weight, area, power, speed and climb of the Camel, Nieuport 17 and Albatros D.III; the people and losses in the
campaign. **Estimated:** all handling, everything about the Albatros D.V, B.E.2c and DFW, all
breaking loads, bullet damage, and most ground heights (see `Data/terrain/README.md`). Don't copy an estimate into `Data/` as fact.
