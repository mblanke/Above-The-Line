# Flanders 1917: what is sourced and what is not

The second front: 60 by 60 km from Kemmel and Menin to the sea, with Dunkirk in the west and Bruges in the east. Pick it in the menu under **Flanders 1917**, or open the game with `#flanders` after its address. The game loads one front at a time, so changing over loads the page again.

Tags as in `.claude/rules/history.md`. *Lead* means the source is Wikipedia or a web page: the book it cites still has to be checked.

## The ground

| In the game | Source or rule | State |
|---|---|---|
| Heights every 125 m (`flanders/ground.js`) | Copernicus DEM GLO-30, a radar survey of 2010 to 2015 with 30 m between points | Measured, then changed: woods and buildings are cut out by rule. **Hilltops read too low**: Cassel 129 m, where about 176 is given, Kemmel 133 of about 156. The given heights are from memory, UNSOURCED |
| Coast, towns, rivers, canals, roads, railways (`places.js`, `lines.js`) | Overture Maps 2026-12-16.0, mostly OpenStreetMap | Surveyed today. Roads between two towns are today's shortest main road, which is often but not always the old one. Zeebrugge's harbour of after 1917 is not taken out |
| 74,796 houses in 229 places (`houses.json`) | Overture footprints of today | **Which of them stood in 1917 is a guess.** Heights are guesses |
| Dunes up to about 15 m, surf, sandbanks | Made by rule | Generated |
| Crops, hedges, farm ponds | Made by rule | Generated |

Built by `Tools/terrain/flanders.py`: `fetch` (about 450 MB, under a minute on a fast line), then `build` (about a minute). Run again from nothing on 28 December 2026, it gave the same four files, byte for byte.

## The war

| In the game | Fact | Tag | source_ref |
|---|---|---|---|
| Two front lines, one for July and one for September | Traced by hand between villages, a few hundred metres either way at best | reconstructed | UNSOURCED: drawn from general knowledge of the battle, not from a map. To be checked against the trench maps |
| The floods between Dixmude and Nieuport | The water lay between the river and the railway from Nieuport to Dixmude; the Belgians held the bank | reconstructed | Breton, *The Belgian Front*, Gutenberg 49328 |
| Shape of the floods, islands, dykes, the marsh south of Dixmude | By eye | generated | UNSOURCED |
| Ypres, Dixmude and Nieuport in ruins | How badly each is hit is set by eye | generated | UNSOURCED |
| Heaps of brick, stumps of wall and brick dust between those ruins, in 22 places hit at least half | Invented, by dice that depend on the place (`flanders/rubble.js`). Streets are kept open | generated | UNSOURCED |
| Water in the moat of Ypres | Swans on the water beside the ramparts, about 1917 (the museum puts a question mark to the year). Its outline is today's, from OpenStreetMap; whether every arm held water then is not known | reconstructed | Australian War Memorial P00437.020 |
| Cloth Hall and Saint Martin's as ruins | The Hall was about 125 m long, with a belfry of 70 m, and was a ruin by November 1916. Places and directions are those of the rebuilt ones. How much stood is by eye | reconstructed, *lead* | Wikipedia, Ypres Cloth Hall |
| Shell holes: 1.4 times as many as at Arras in July, 2.6 times in September | Guesses | generated | UNSOURCED |
| Rear lines (Wilhelm, Flandern I and II), woods | Roughly placed by hand | generated | UNSOURCED |
| Droglandt, Marckebeke, Bisseghem, Varssenaere | The villages are right, the fields are set by eye. Their plans are those of the three Arras fields | generated | UNSOURCED |
| Trains and columns | Real lines, invented traffic | generated | UNSOURCED |

## The flights

| Flight | Known | Ours | source_ref |
|---|---|---|---|
| Even he could be hit, 6 July | Richthofen is hit in the head by a formation of 20 Squadron and comes down near Wervicq; credit to Cunnell and Woodbridge, disputed | F.E.2b for F.E.2d, two companions, heights, hour, a wholly red D.V | *Lead*: Wikipedia, Donald Cunnell, citing Guttman and Dempsey 2009, pp. 85-88, and Gibbons, p. 152 |
| The Black Flight, 21 July | Collishaw and four other Canadians of Naval Ten dive on about twenty scouts over Passchendaele; Collishaw claims three out of control | Nine opponents, evening, heights. Sharman was dead the next day (22 July: Commonwealth War Graves Commission, casualty 597239) | *Canadian Airmen and the First World War*, booklet 10, Department of National Defence |
| Gothas over the sea, 4 July | 18 Gothas raid Harwich and Felixstowe about 7 in the morning; of 20 naval aircraft from Dunkirk five find them and attack without result | Six Gothas, G.V for G.IV, height, course, that you fly a Camel | *Lead*: Ian Castle, iancastlezeppelin.co.uk |
| Low over Bisseghem, 16 August | Lieutenant Crang of 70 Squadron bombs the aerodrome from about 500 feet, fires into two canvas hangars with both guns, sets a hangar and a two-seater alight | The Camel (the booklet does not name the type), the plan of the field, machine guns, the scouts that follow | Same booklet |
| Guynemer does not come back, 11 September | With Bozon-Verduraz he meets a two-seater near Poelcapelle and does not return | SPAD VII for XIII, D.F.W. for Rumpler, three scouts, weather | Ministère de la Défense, SGA/DMPA, *Guynemer*, 2007; the Rumpler and Wissemann: *lead*, Wikipedia |
| Voss, alone, 23 September | As in `famous.js`, now over its own ground | As there | As there |

Four more flights take place over the sea, with ships and seaplanes: see `docs/coast.md`.

On Normal, 8 flights each (29 December 2026), won by a careful test pilot and by a clumsy one on the keys: Richthofen 7 and 5, Black Flight 5 and 4, Gothas 4 and 3, Bisseghem 8 (the clumsy one cannot hold a Camel level enough to bomb), Guynemer 8 and 8, Voss 7 and 8. For play, and ours: the Black Flight must beat three of the nine and is no longer won by the clock; only the two nearest Gothas fire at you; the F.E.s in their ring shoot wider than one alone. Table: `node test/balance-single.mjs 8`. Rerun: `N=8 ATL_FRONT=flanders node --test test/flanders.test.mjs` in `Prototype`, and with `ATL_FRONT=flanders/voss17` for the September line.

Frame rate: `$env:FRONT='flanders'; node test/rate.cjs 2560 1440` in `Prototype`. Late graphics programs: `test/shaders.cjs` with the same setting.

## The finer ground (Kronos only)

`Tools/terrain/flanders_fine.py fetch`, then `build`, makes `ground-flanders/` beside Arras's `ground/`: a height every metre over 61 by 61 km, about 6 GB to keep from the download and 10 GB for the game. The game uses it by itself when it is there. Needs `pip install numpy scipy pillow pyproj`; set `ATL_FLANDERS` and `ATL_TERRAIN` to folders with room.

After a build, `node Tools/terrain/steep.mjs <.../ground-flanders> --write` leaves out the houses that would stand on the side of a rampart or a bank (more than 2.5 m from corner to corner, a guess; heaps of brick 1.2 m; Cassel on its hill is left alone). Run it again when `flanders.py` has made `houses.json` anew. The bank along the east of Ypres is the old rampart, and the banks near Courtrai at 50.80 north, 3.21 east follow a railway, so both stay.

- **Source:** Digitaal Hoogtemodel Vlaanderen II, bare ground, 1 m, flown 2013 to 2015. Free for any lawful use, with the credit "Bron: Digitaal Vlaanderen" (Modellicentie voor gratis hergebruik, 1.0). West of the border: IGN, as at Arras.
- **Heights** in Belgium count from low water at Ostend. The tool takes off 2.33 m to reach mean sea level. That figure is from memory, UNSOURCED; `build` prints how the result compares with the light version.
- **French heights** read 0.75 m higher than the Belgian ones where the two surveys overlap (median of 4,051 places), so the tool takes that off them.
- **It is today's ground.** Motorways, trunk roads, landfills, quarries and reservoirs are replaced by the ground round them. Within 250 m of a motorway, 150 m of a trunk road, and in works, shops, building sites and golf courses, any bank or cutting narrower than 200 m that stands out by a metre goes too (`Data/terrain/flanders-modern.json`; widths by eye). Sea walls are cut to a slope of 6 in 100. Railways, harbours, lakes and other banks made since are still in it, and something older than 1917 may be lost beside a big road.
- **Wallonia** has neither survey. There the ground follows the light version, shifted to meet the survey at the edge.
- **Fast enough since pull request 103** (29 December 2026, RTX 4090, 5120 x 1440, Full, 60 s at 130 m over Ypres): 1.5 % of pictures late, longest 28 ms, against 1.1 % and 29 ms without it. Before that it was too slow (28 December, 80 m: 95 % within 17.0 and 17.8 ms, against 15.7 to 17.2). It needs `game/thin.js` and `game/settle.js`, so don't put it beside an older version.
- Tried and taken out again: every second metre away from the trenches. It drew 1.3 million fewer triangles, gave no measurable gain (17.3 to 18.3 ms) and softened the rampart at Ypres.
- **The moat of Ypres and the beach are evened out as the game runs.** The water gets one level for each stretch, taken from the measured heights in its middle, and its banks climb no steeper than 1 in 1 for the first few metres (`game/pools.js`). The beach becomes one slope up to the first dunes, so today's furrows are gone. Checked on a made-up survey with walls, waves and a notch.
- A dark blue strip where the sea meets the beach, and shaded dunes that look like water, were seen with it and mended in `game/flanders/water.js`. Checked on made-up steep dunes, and on the measured ground on 29 December. How much warm light the sand throws into the shade is by eye.
- Half-metre ground at the trenches is worked out from the metre survey as the game runs; nothing finer was measured.

## Not there yet
- The finer ground has gaps over Wallonia (Comines, Ploegsteert, Mouscron): see below.
- Night raids, flying school and the campaigns stay at Arras; choosing one goes back there.
- The line does not move during a flight or between flights of the same month.

## Credits that must stay in the game
- Finer ground: Bron: Digitaal Vlaanderen (DHMV II); IGN, Licence Ouverte 2.0.
- Heights: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Map: © OpenStreetMap contributors, ODbL 1.0; Overture Maps Foundation. `places.js`, `lines.js`, `moat.js` and `houses.json` are derived databases under the ODbL.
