> **Old task list for the dropped Unreal version.** The research tasks R1 to R6 are still useful.

# Tasks

Claude Code works from the top. A task is ticked only after its **Proof** ran and passed in that session.
Size: S is under an hour of Claude's time, M is one sitting, L is several. Sizes are guesses until M1 is done.

## M1. Fly the Camel in Unreal (MacBook)

- [ ] **1.1 You: tools and engine.** `START_HERE.md` steps 1 and 2.
  Proof: `xcodebuild -version` shows 26.0 to 26.3; `/Users/Shared/Epic Games/UE_5.8` exists.
- [ ] **1.2 Project shell (S).** Create `Game/AboveTheLines.uproject`: C++, blank, UE 5.8, modules `AboveTheLines` and
  `AboveTheLinesTests`. Fixed physics-independent step; no starter content.
  Proof: `Build.sh AboveTheLinesEditor Mac Development` exits 0 and the editor opens the project.
- [ ] **1.3 JSBSim plugin (M).** Don't write a bridge: JSBSim ships one, made by Epic, for UE 5.5 to 5.8 on Mac and Windows.
  Clone `JSBSim-Team/jsbsim` at tag `v1.3.3` outside the repo, run `./JSBSimForUnrealMac.sh`, copy
  `UnrealEngine/Plugins/JSBSimFlightDynamicsModel` to `Game/Plugins/`. If the v1.3.3 plugin won't compile on 5.8, take only
  the plugin's `Source` from master (`eee3eb0`, 24 Dec 2026) and keep the 1.3.3 library.
  Delete every aircraft and engine it copies into `Resources/JSBSim`: they state no licence. Copy ours in from `Data/aircraft`
  with a build step, so there is one source of truth. Keep the LGPL notice and the library as a separate dylib.
  Proof: project builds; `Resources/JSBSim/aircraft` holds only `sopwith_camel`.
- [ ] **1.4 Same aircraft, same numbers (M).** Automation test `ATL.Flight.CamelMatchesHeadless`: fly the sea-level speed run,
  the 3048 m speed run and the climb in Unreal, using the autopilot in `Tools/fm_validate/validate.py`.
  Also `ATL.Flight.GyroSign`: nose drops turning right, rises turning left.
  Proof: within 1 % of `validate.py`, run from the command line with `-nullrhi`.
- [ ] **1.5 Import the aircraft (S).** The models exist: 182 specs in `Models/`. Run `cd Models && npm i && npm i --no-save playwright &&
  npx playwright install chromium && npm run export`, then import `sopwith_camel`, `albatros_d5a`, `nieuport_17` and `albatros_d3` from
  `Models/out/glb`. Noses point along glTF -Z: check they face Unreal +X. Parts are named nodes: `propeller_0`, `engine_0`, `rudder`,
  `wing_lower_L` and so on. Keep them separate, with `propeller_0` turning about its own origin.
  Proof: editor screenshot of all four on the ground, propellers turning, spans within 1 % of the specs.
- [ ] **1.6 Pawn, controls, cameras (M).** `AAircraftPawn` on `JSBSimMovementComponent`. Enhanced Input for mouse, keys, gamepad and
  flight stick. Port the assisted-flying layer from `sim.js` `controls()`; `G` toggles full control. Cockpit, chase and
  padlock cameras, as in `game.js` `camera()`.
  Proof: automation test flies 20 min on scripted input with no crash, no NaN, and no altitude jump over 5 m.
- [ ] **1.7 Somewhere to fly (S).** 14 km test map: the prototype's height function as a Landscape, sun, volumetric cloud, fog.
  Placeholder only. Real terrain is M4.
  Proof: 60 fps at 1440p equivalent on the MacBook, from `stat unit`, in a saved capture.
- [ ] **1.8 You: fly it.** 20 minutes. Fill in `docs/feel-log.md`. **M1 is done when you want to keep flying.**

## M2. Fight one Albatros

- [ ] **2.1 Albatros flight model (M).** `Data/aircraft/albatros_dva`, original XML, sourced targets from task R2, passing `validate.py`.
- [ ] **2.2 Guns and hits (M).** Port `Guns` from `sim.js`: ballistics, jams, bullets passing through fabric to pilot, tank, engine,
  spar. Parts and chances in a data file, not in C++.
  Proof: a port of the JS tests gives the same hit rate within 10 % over 200 seeded bursts.
- [ ] **2.3 The pilot (L).** Port `Pilot` from `sim.js`, then target choice, formation and breaking off from `battle.js`. Same rule: it may touch only stick, rudder, throttle and trigger.
  Proof: headless Unreal tests matching `sim.test.mjs`: on a novice's tail in 10 of 12 fights; each skill level beats the one
  below by at least 1.4 to 1 over 40 seeded fights; at most 1 unforced crash in 60.
- [ ] **2.4 Duel map and debrief (M).** Start, win, loss, restart, and the prototype's debrief figures.
- [ ] **2.5 Sound (M).** Two engine families, guns, wind, strain creaks, wing failure, in MetaSounds.
- [ ] **2.6 You: go or no-go.** Ten fights. If you don't want an eleventh, we fix the fight before anything else gets built.

## M3. Tear the wings off

- [ ] **3.1 Loads (M).** Move `strain()` into Unreal, limits from `Data/aircraft/aircraft_structural.csv` once R1 has sourced them.
  Battle damage lowers the limit. JSBSim keeps flying the broken aircraft with changed coefficients.
- [ ] **3.2 Breaking parts (M).** Lower wing, upper wing, fabric. Each with its own warning sound at least 1 s before failure.
  Proof: dive test fails each type at its sourced speed, within 5 %; level flight and a 3 g turn never fail one.

## M4 to M6. Outline only; detail them when M2 passes

- [ ] **M4 Ypres, 1917.** 30 x 30 km. Copernicus DEM, trench maps to land use, PCG. Cesium for Unreal 2.32 supports 5.8 if needed.
- [ ] **M5 One hero Camel.** Kronos, NvRTX 5.8. Fable directs, you judge a 60 s capture.
- [ ] **M6 One month.** April 1917 with 60 Squadron RFC, against Jasta 11. A playable version exists: ten missions in
  `Prototype/game/campaign.js`, on the many-aircraft engine in `battle.js`. Port both once the prototype feels right.
  The Nieuport 17 and Albatros D.III flight models are done and pass `validate.py`.

## Research (any machine, any time, no engine needed)

Run with the `historian` agent. No figure goes in a data file without a page someone can open.

- [ ] **R1 Structural limits.** Static load tests and known failures: Albatros D.III and D.V lower wing, Fokker Dr.I, Nieuport 17, Camel.
- [x] **R2a Nieuport 17 and Albatros D.III performance.** In `validation.csv`. The Albatros sources conflict on climb; the row says how.
- [ ] **R2 Performance.** Albatros D.V/D.Va, B.E.2c, DFW C.V, then Dr.I, S.E.5a, D.VII, SPAD XIII: weights, speed at height, climb, power, with who tested it.
- [ ] **R3 April 1917.** 60 Squadron RFC (decided 24 Dec 2026) and Jasta 11: who, what they flew, from where, day by day.
  Started: `Data/campaign/april_1917_60sqn.csv` has 17 losses with sources, mostly from Scott's 1920 squadron history (public domain).
  Still to do: Bishop's dates and claims, who flew on 15 April, exact dates for the balloon attacks and the Paris machines, and the
  conflict over who came back on 16 April (Scott says Young; loss records say Pidcock and Leckie).
- [ ] **R4 Camel handling.** Pilot reports and any modern replica data on stability, spin entry and stall speed, to replace the `EST` values.
- [ ] **R6 Better model sources.** Four types are low confidence: Letord 1 and Breguet-Michelin BM.IV (few or no dimensions), Morane BB,
  Schütte-Lanz. 11 rest on Wikipedia alone: breguet_14, breguet_michelin_bm4, farman_hf20, lohner_l, macchi_m7, paul_schmitt_7, salmson_2, schutte_lanz_e_class, sia_7b, zeppelin_p_class, zeppelin_r_class.
  Also: 60 Squadron's unit markings, April 1917, for the Nieuport 17.
- [ ] **R5 Name check.** The name is "Above the Lines" (decided 24 Dec 2026). Trademark and Steam search before anything goes public.
  Known already: "Above the Lines" is also the title of a standard 1990s reference book on German aces by Franks, Bailey and Guest.
