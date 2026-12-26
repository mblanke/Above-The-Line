# Real terrain: download and build

Turns IGN survey data into the ground for the game. Run it on Kronos (Windows) or the MacBook. The cloud workspace can't reach the server.
The real server was reached on 26 December 2026. Its old photos come as PNG and are kept as JPEG.

**Needs:** Python 3.10 or later, 60 GB free, about 20 GB of download. Everything can be stopped and restarted.

| Step | Kronos, PowerShell, in the `above-the-lines` folder | Expect |
|---|---|---|
| 1. Set up | `python -m pip install numpy pillow` then `$env:ATL_TERRAIN = "D:\atl-terrain"` (any drive with room) | `Successfully installed` or `already satisfied` |
| 2. Test the server | `python Tools\terrain\arras.py probe` | Four lines starting `OK`; the three height lines read about 145 m |
| 3. Download | `python Tools\terrain\arras.py fetch` | A progress line every 20 tiles, ending `failed 0` |
| 4. Check | `python Tools\terrain\arras.py check` | Four lines, each `0 missing, 0 damaged` |
| 5. Build | `python Tools\terrain\arras.py build` | About 65,000 tiles, 8.7 GB, then `OK: Hill 145 reads ...` |
| 6. Fly it | Double-click `Play.bat`, or `python Prototype\serve.py` | `Measured ground: yes`, and the game opens in the browser |

On the MacBook use `python3`, forward slashes, and `export ATL_TERRAIN=~/atl-terrain`.
`ATL_TERRAIN` lasts only for that window: set it again in a new one.

**If a step fails**
- One `far` tile (`far_x006_y000`, in Belgium) has no French data. It is always reported missing, and the build works without it.
- `probe` says FAIL for `strip`: the laser survey may not cover Arras yet. Run `fetch core far photo` and carry on; the 1 m ground still works.
- `fetch` reports failures: run it again. It only asks for what is missing. If the server is slow, add `--jobs 2`.

**Undo:** delete or rename the `ground` folder inside `ATL_TERRAIN` and the game goes back to modelled ground. Delete the whole `ATL_TERRAIN` folder to free the disk. Nothing in the repo is changed.

Once the tiles are built and flown, `raw` and `work` can go: the game only reads `ground`.

## What you get
`ground/<level>/<east>/<north>.bin`: tiles of 257 x 257 heights. Level 0 has one every 0.5 m over the battlefield, level 1 every 1 m
over 36.9 x 36.9 km, and each level above is half as fine, out to 131 x 131 km. The game loads fine tiles near you and coarse ones far away.

The 1917 trenches and shell holes are dug by the game itself (`tiles.js`), on top of measured or modelled ground. Their positions follow
the traced front line and are typical, not surveyed. Tracing the real ones from the trench maps is still to do.

`ground/photo` holds the 1950 to 1965 air photos, evened out and cut to the same tiles. The game colours them for April and lays the shelled ground over them.

## Still to do by hand
- Take out post-1917 ground: circles (quarries, later pit heaps) go in `Data/terrain/modern.csv`, strips (motorways, the high-speed railway) in `Data/terrain/modern-lines.csv`. Rebuild after a change.
- The 1950s photos are 33 years late. They are a guide for field shapes, not proof of 1917.
- Trenches come from the 1917 trench maps, traced (see `map-sources.md` in the project).

## Where 20 to 50 GB comes from (estimates, not measurements)
| Part of the installed game | GB |
|---|---|
| Ground heights, 1 m plus 0.5 m on the battlefield | 5 to 8 |
| Ground colour and material maps | 8 to 15 |
| Aircraft, about 20 types at hero quality, 4K to 8K textures | 5 to 12 |
| Towns, ruins, trees, trenches, vehicles | 3 to 8 |
| Sound, sky, effects, program | 2 to 4 |
| **Total** | **23 to 47** |
