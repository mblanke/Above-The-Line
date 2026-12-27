# Tasks

One at a time, top down. Prove each one, commit, tick it, add a line with the result.

## Now, on Kronos
- [ ] **1. Frame rate.** `cd Prototype; $env:GPU=1; node test/rate.cjs 2560 1440`, then 3840 2160. Proof: `docs/performance.md` names the RTX 4090, not llvmpipe or SwiftShader. Compare once with the "Test this computer" button in Chrome.
- [ ] **2. Terrain.** Follow `docs/terrain-runbook.md`. `probe` is the first contact with the real IGN server: if a line says FAIL, fix layer names in `Tools/terrain/arras.py` from the server's own capabilities list. Proof: `build` prints `OK: Hill 145 reads ...`, and a screenshot over Vimy.
- [ ] **3. Stick support.** Needs the 0.1.2 test build zip from Marc-Andre (its source is in `resources/app`). Take `stick.js`, `main.js` and `package.json` whole. Move only the stick parts of its `game.js` and `index.html` into ours. **Never copy its `game.js` over ours**: that erases the terrain, towns, effects and sound. Proof: the stick tests, then his Logitech X56.
- [ ] **4. Windows app.** Electron, offline (three.js and fonts bundled), reading ground tiles from a folder the player picks. Proof: it starts with no internet.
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
- [x] **12. Famous fights**: Hawker, Voss, Richthofen's last flight, in `Prototype/game/famous.js`, tested by `test/famous.test.mjs`. They are flown over Arras, not where they happened.
- [x] **13. Landmarks**: `Prototype/game/landmarks.js`, placed by measurement (`SIGHTS` in `towns.js`).
- [x] **14. Later aircraft to fly**: Fokker D.VII added, S.E.5a given its Lewis gun, figures in `docs/fm-types.md`, tested by `test/later.test.mjs`. The Camel was already complete.

## Only Marc-Andre can answer
- How does it fly? What felt wrong goes in `docs/feel-log.md`.
- Do the engines, guns and music convince? They were rebuilt on 27 December and measured (`node test/listen.cjs out`), but no one has listened to them yet. Loudness, pipe lengths and gun tone are estimates.

Research left over from the first plan: R1 to R6 in `docs/tasks-unreal-old.md`.
