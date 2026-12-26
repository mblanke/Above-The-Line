# ABOVE THE LINES

**Engine decision, 26 December 2026:** no Unreal. The game is the three.js one in `Prototype/`, to be packaged as a Windows app. It replaces every Unreal step below and in `docs/build-plan.md`, `docs/restart-plan.md`, `docs/tasks.md` and `START_HERE.md` until those are rewritten.

WW1 air-combat sim. UE 5.8 (launcher build on macOS, NvRTX on Windows from M5), JSBSim flight
dynamics, real-elevation terrain re-dressed to 1917 landcover, data-driven career.
Work from `docs/tasks.md` (`/next-task`). Order and reasons: `docs/restart-plan.md`. Long-term design: `docs/build-plan.md`.
`Prototype/game/sim.js` is the tested reference for flight assists, guns, damage and enemy AI: port it, don't reinvent it.

## Machines
- **MacBook** (M4 Pro, 48 GB): main machine for M1 to M4. UE 5.8 launcher build, C++, tests, data, GIS.
  Xcode 26.0 to 26.3 only. No DLSS or NvRTX here.
- **Kronos** (Windows 11, Ryzen 9 5950X, 128 GB, RTX 4090): NvRTX engine build, rendering, PCG, packaging,
  performance testing. The only machine that can produce a shippable build.
- Everything RTX-specific is gated: plugins use `PlatformAllowList: ["Win64"]` in
  `.uproject`; C++ uses `#if PLATFORM_WINDOWS`. The project must open on both machines.
- Check `hostname` before running engine commands; Kronos-only skills refuse elsewhere.

## Commands
- Python env: `python -m venv .venv && source .venv/bin/activate && pip install -r Tools/requirements.txt`
- Lint/format: `ruff check Tools && ruff format Tools`
- Tests: `pytest Tools -q`
- Flight-model validation: `python Tools/fm_validate/validate.py all` (flies each aircraft headless; ±5 %)
- Order of battle: `python Tools/campaign_gen/gen_oob.py Data/campaign/oob_source.csv`
- Terrain: see `Tools/terrain_pipeline/README.md` (GDAL; run on Mac)
- Reference harvest: `python Tools/reference/ww1_aircraft_image_harvest.py --dry-run`
- Prototype tests: `cd Prototype && npm test`
- Aircraft models: `node Models/make.cjs <slug|all> [--glb]`, then `python Models/fleet.py`. Read `Models/SPEC.md` first
- Engine build, Mac: `"/Users/Shared/Epic Games/UE_5.8/Engine/Build/BatchFiles/Mac/Build.sh" AboveTheLinesEditor Mac Development -Project="$PWD/Game/AboveTheLines.uproject"`
- Engine build, Kronos: `scripts/build_kronos.ps1 -Target Editor|Game`

## Conventions
- Metric everywhere. Altitudes m, speeds km/h in data, m/s internally. Dates ISO 8601.
- Currency CAD in any costing. Separate assumptions from outputs; state confidence.
- Every historical claim in data files carries `source_ref`. No source, no row.
- JSBSim XML: unknown coefficients are estimated and flagged `<!-- EST: reason -->`.
- Campaign rule tables are JSON under `Data/campaign/`; never hard-code rules in C++.
- Python 3.11, type hints, ruff. C++: UE5 coding standard, no raw `new`.
- Commits: conventional (`feat:`, `fix:`, `data:`, `docs:`, `fm:` for flight model).
- Never commit `Data/reference/` images; manifest CSV only. Large rasters via Git LFS.

- Opus is the session default. It owns the JSBSim bridge, AI layer, NvRTX work,
  architecture, and anything expensive to unwind.
- Fable (`/model claude-fable-5-2`, or the `historian` / `art-director` agents) for
  design, history, art direction, naming. Switch back before implementation.
  is the fallback. Their output passes the same gates as everything else.

## Definition of done
- A task is done when a command proves it: `validate.py`, `pytest`, or a screenshot from the
  running editor. "It compiles" and "the file exists" are not proof.
- If a number passes for the wrong reason (engine over its rated power, say), it has failed.
- One milestone at a time, in `docs/restart-plan.md` order. No new design until M1 flies.

## Unreal editor
- UE 5.8, because NvRTX has a 5.8 branch. Do not move to 5.9 until NvRTX does.
- Epic's Unreal MCP plugin drives the editor at http://127.0.0.1:8000/mcp. Same machine only,
  no authentication, one agent per editor. Commit before every editor session.

## Don'ts
- Don't trust JSBSim's gyroscopic sign (1.3.3 has it reversed). See sopwith_camel.xml.
- Don't copy the Camel or Dr.I bundled with JSBSim into the game: they state no licence.
- Don't invent historical facts, serials, pilots, or dates. Say "unsourced" instead.
- Don't add streamed Google/Bing tiles to shipped content; prototype only.
- Don't package release builds on the Mac; Kronos does that from M5.
- Don't edit `Engine/` (pinned submodule) without a plan-mode discussion first.
