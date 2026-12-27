# ABOVE THE LINES

A First World War air combat game for Windows. First campaign: 60 Squadron RFC, April 1917, over the real Arras front.
Built on **three.js**, in `Prototype/`. **There is no Unreal version**: it was dropped on 26 December 2026. Ignore `Game/`, `.claude/rules/unreal.md`,
the `build-kronos` skill, and the old plans in `docs/restart-plan.md`, `docs/build-plan.md` and `docs/tasks-unreal-old.md`.

Work from `docs/tasks.md`, one task at a time. `Prototype/README.md` says what each file does. `docs/terrain-runbook.md` covers the map data.

## What Marc-Andre wants
- Real physics, accurate history, very high-end graphics, an install of about 20 to 50 GB with real map data.
- Show pictures and measured numbers, not descriptions.
- Say plainly what is sourced, what is estimated and what is untested. Ask one question at a time.

## Machines
- **Kronos**: Windows 11, Ryzen 9 5950X, 128 GB, RTX 4090. The working copy lives here. Stick: Logitech X56.
- **MacBook**: M4 Pro, 48 GB. Not in use for this at the moment. Never work on two copies at once.

## Commands (PowerShell, from the project folder)
- Play: `.\.venv\Scripts\python Prototype\serve.py`
- Tests: `cd Prototype; npm test` and `.\.venv\Scripts\python -m pytest Tools -q`
- Every mission flown by a stand-in pilot (a few minutes): `cd Prototype; npm run test:campaign`
- Does it start and fly: `cd Prototype; $env:GPU=1; node test/smoke.cjs out`. Full play-through with pictures: `node test/shots.cjs out`. Effects: `node test/fx.cjs out`
- Frame rate: `cd Prototype; $env:GPU=1; node test/rate.cjs 2560 1440` (adds to `docs/performance.md`)
- Without `GPU=1` the browser tests draw in software, which is slow and proves nothing about speed.
- Aircraft: read `Models/SPEC.md`, edit `Models/specs/*.json`, run `node Models/make.cjs <slug|all>`, then `Prototype/assets.py` and `Models/fleet.py`.
  `Prototype/game/kit.js`, `guns.js`, `engines.js` and `planes.json` are copies: never edit them.
- Flight models: `.\.venv\Scripts\python Tools\fm_validate\validate.py all` (within 5 %)

## Conventions
- Metric everywhere. Altitudes m, speeds km/h in data, m/s internally. Dates ISO 8601.
- Currency CAD in any costing. Separate assumptions from outputs; state confidence.
- Every historical claim in data files carries `source_ref`. No source, no row.
- JSBSim XML: unknown coefficients are estimated and flagged `<!-- EST: reason -->`.
- Python 3.11, type hints, ruff.
- Commits: conventional (`feat:`, `fix:`, `data:`, `docs:`, `fm:` for flight model).
- Never commit `Data/reference/` images; manifest CSV only. Large rasters via Git LFS.

## Definition of done
- A command, a measurement or a picture proves it. "The file exists" is not proof. Look at every render yourself.
- If a number passes for the wrong reason, it has failed. Never loosen a test to pass; if a test is wrong, say why.
- Commit after each task. The live web copy on claude.ai is not updated from here.

## Don'ts
- Don't trust JSBSim's gyroscopic sign (1.3.3 has it reversed). See sopwith_camel.xml.
- Don't copy the Camel or Dr.I bundled with JSBSim into the game: they state no licence.
- Don't invent historical facts, serials, pilots, or dates. Say "unsourced" instead.
- Don't add streamed Google/Bing tiles to shipped content; prototype only.

## Merging

Many branches change the same files. Once per clone, from this folder: `npm --prefix Prototype install; node Prototype/merge.mjs setup`. After that, `git merge origin/main` lays out both sides of the shared game files the same way before it merges them, so a branch that started before the files were laid out one statement a line still merges.

`battle.js`, `campaign.js`, `fx.js`, `game.js`, `land.js`, `models.js`, `sim.js` and `sky.js` in `Prototype/game` are kept in Prettier's layout: run `npm run format` in `Prototype` before you commit a change to one of them.
