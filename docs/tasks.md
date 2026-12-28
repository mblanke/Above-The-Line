# Tasks

One at a time, top down. Prove each one, commit, tick it, add a line with the result.

## Now, on Kronos
- [ ] **1. Frame rate.** `cd Prototype; $env:GPU=1; node test/rate.cjs 2560 1440`, then 3840 2160. Proof: `docs/performance.md` names the RTX 4090, not llvmpipe or SwiftShader. Compare once with the "Test this computer" button in Chrome.
- [ ] **2. Terrain.** Follow `docs/terrain-runbook.md`. `probe` is the first contact with the real IGN server: if a line says FAIL, fix layer names in `Tools/terrain/arras.py` from the server's own capabilities list. Proof: `build` prints `OK: Hill 145 reads ...`, and a screenshot over Vimy.
- [ ] **3. Stick support.** Written fresh in `Prototype/game/stick.js` (27 December), so the 0.1.2 zip is not needed. The X56 stick and throttle are read as two devices, and "Set up my stick" learns any other. Tested with pretend devices only (`test/stick.test.mjs`). Left: Marc-Andre's real X56.
- [ ] **4. Windows app.** `App/` (27 December): Electron, offline, installer, ground folder picked in the menu. Starts and flies with the network blocked, on Linux with software drawing. Left: a start on Kronos with the RTX 4090 and the real ground.
- [ ] **5. Graphics, sized to task 1.** In order: shadows from aircraft, houses and trees on the ground; thicker clouds you can fly through; denser trees; better aircraft textures. Keep 60 fps at 4K on the 4090 in the worst scene. Measure before and after each.

## Done since the handover
- [x] **Weapons in detail** (26 December, in the cloud copy). Real gun types with working parts on all 182 aircraft: `Models/GUNS.md`. 182 of 182 pass the size check.

## Then
- [x] **Engines in detail** (26 December). Real engine types with moving parts, exhaust smoke, and observers who turn with their guns: `Models/ENGINES.md`.
- [ ] **5b. Guns and engines checked** against drawings or museum photographs (Spandau and Lewis first).
- [x] **6. The German side of April 1917.** Jasta 11, sourced like 60 Squadron's missions. Every mission marked documented, reconstructed or generated.
- [ ] **7. Aircraft outlines** checked against period or museum drawings from three sides. Order: Nieuport 17, Albatros D.III, B.E.2c, DFW C.V, Camel, Albatros D.V.
- [x] **8. Remove post-1917 ground** (motorways, high-speed line, quarries, later heaps): `Data/terrain/modern.csv`.
- [ ] **9. Real trenches**, traced from the 1917 maps (National Library of Scotland, CC-BY; want edition 6A of sheet 51B.NW).
- [x] **10. Streets that match the 1950s photos**: `Prototype/game/houses.json`, 148,678 houses dated before 1932 in 255 places. It includes some rebuilding of the 1920s, so mining towns are larger than in 1917.
- [x] **11. Mission recorder**, as in the 1990 game: `Prototype/game/recorder.js`, tested by `test/recorder.test.mjs` and `test/film.cjs`.
  - [x] **Seven cameras for it** (27 December): director, cockpit, chase, enemy, fly-by, around and free, with slow motion on a kill, highlights only, one picture at a time, and names with flight paths. `Prototype/game/replay.js`, tested by `test/replay.test.mjs` and `test/replay.cjs`. Seen in software drawing only, not yet on the 4090.
- [x] **12. Famous fights**: Hawker, Voss, Richthofen's last flight, in `Prototype/game/famous.js`, tested by `test/famous.test.mjs`. They are flown over Arras, not where they happened.
- [x] **13. Landmarks**: `Prototype/game/landmarks.js`, placed by measurement (`SIGHTS` in `towns.js`).
- [x] **15. A longer career, with command**: April 1917 to 1918 on both sides, 23 more missions, and a third promotion that gives you the squadron. `docs/career.md`, tested by `test/command.test.mjs`, `test/campaign.test.mjs` and `test/command-flow.cjs`.
  - [x] **Patrols between the missions**: as many as you like, counting for rank; being shot down no longer ends a career. `game/patrols.js`, `test/patrols.test.mjs`, `test/patrol-flow.cjs`.

- [x] **16. Escadrille Lafayette** (27 December): third campaign, 19 missions, five new aircraft. `docs/lafayette.md`, tested by `test/lafayette.test.mjs` and `test/campaign.test.mjs`. Nobody has flown it by hand yet.
- [x] **Flying school** (27 December): nine lessons from the controls to a first fight, with an instructor who reacts to how you fly. `Prototype/game/school.js`, tested by `test/school.test.mjs` and `test/school.cjs`. Flown by a stand-in pupil only. Pass marks and the wording of the flying advice are ours; quotations carry their source.
- [x] **14. Later aircraft to fly**: Fokker D.VII added, S.E.5a given its Lewis gun, figures in `docs/fm-types.md`, tested by `test/later.test.mjs`. The Camel was already complete.
- [x] **Battle damage** (27 December): `Prototype/game/wounds.js`, tested by `test/damage.test.mjs` and `test/damage.cjs`. Hole sizes, burning speed, leak rate and how wrecks lie are estimates. The look was redone the same day (`scraps.js`, `scars.js`, new fire and smoke in `fx.js`, wings that bend and wrecks that crush in `wounds.js`); the new look has not yet been measured on the RTX 4090.
- [x] **Difficulty levels** (28 December): Easy, Gentle, Normal, Hard, Brutal, or your own mix. `Prototype/game/level.js`, `docs/difficulty.md`, tested by `test/level.test.mjs`, `test/level-flow.cjs` and `test/levels.mjs`. Nobody has flown them by hand.
- [x] **Parachutes** (28 December): hold Backspace to jump; German computer pilots do it from April 1918. `Prototype/game/jump.js`, `canopy.js`, `docs/parachutes.md`, tested by `test/jump.test.mjs` and `test/jump.cjs`. Nobody has tried it by hand, and not on a graphics card.
- [x] **Paint shop** (27 December): `Prototype/game/paintshop.js`, tested by `test/paint.test.mjs` and `test/paintshop.cjs`. Your paint is worn in the campaign, Quick fight and free flight, not in the Famous fights. No sourced scheme was found for the Nieuport 17 or the S.E.5a, so theirs are invented. Not yet measured on the RTX 4090.
- [x] **Logbook and photographs** (28 December): every flight, claim, promotion and medal in a pilot's logbook, up to three photographs a flight taken by the game, the full stop key for your own, each can be saved as a file. `docs/logbook.md`, tested by `test/logbook.test.mjs` and `test/logbook.cjs`. Seen in software drawing only: how long developing takes on the 4090 is not measured.


## Only Marc-Andre can answer
- How does it fly? What felt wrong goes in `docs/feel-log.md`.
- Do the engines, guns and music convince? They were rebuilt on 27 December and measured (`node test/listen.cjs out`), but no one has listened to them yet. Loudness, pipe lengths and gun tone are estimates.

Research left over from the first plan: R1 to R6 in `docs/tasks-unreal-old.md`.
