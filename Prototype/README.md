# Prototype

A browser game used to answer two questions early: how does it feel, and is the fight fun? It is also the
reference for the Unreal port. `game/sim.js` has no graphics, so its behaviour can be tested and copied exactly.

| File | Holds |
|---|---|
| `game/sim.js` | Flight, engine, guns, damage, structural failure, enemy pilot |
| `game/models.js` | Aircraft, countryside and sky, all built in code |
| `game/game.js` | Controls, cameras, sound, menus |
| `test/sim.test.mjs` | `npm test`: matches JSBSim within 2 %, wing failure, enemy skill ladder |
| `test/shots.cjs` | Plays the game in a headless browser and takes screenshots (needs `npm i -D playwright`) |

Sourced: Camel weight, area, power, speeds and climb. **Estimated:** Camel handling, everything about the Albatros, all
breaking loads, bullet damage, and the countryside, which is invented. Don't copy an estimate into `Data/` as fact.
