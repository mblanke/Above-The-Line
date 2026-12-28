# The Somme, 1916 and 1918: what is sourced and what is not

The third front: 60 by 60 km round 50.0 north, 2.66 east, from Amiens to Bapaume and Péronne. Pick a flight in the menu under **Single missions**, **Other fronts**, or open the game with `#somme-july16` (or another line, below) after its address. The missions of 24 Squadron and of the Flying Circus that belong here go there by themselves; the game loads the other ground on the way, as it does for Flanders.

Tags as in `.claude/rules/history.md`. *Lead* means the source is Wikipedia or a web page: the book it cites still has to be checked.

## The ground

| In the game | Source or rule | State |
|---|---|---|
| Heights every 125 m (`somme/ground.js`) | Copernicus DEM GLO-30, a radar survey of 2010 to 2015 with 30 m between points | Measured, then changed: woods and buildings are cut out by rule |
| Towns, rivers, canals, roads, railways (`places.js`, `lines.js`) | Overture Maps, mostly OpenStreetMap | Surveyed today. Roads between two towns are today's shortest main road. Some old lines round Bapaume and Bertincourt are gone, so the track there follows roads in places |
| 687 ponds and side arms (`marsh.js`) | The same | **Today's shores.** The valley was a marsh of ponds then too, but some of these are gravel pits dug since, and which ones is not worked out |
| 90,109 houses in 487 places (`houses.json`) | Overture footprints of today | **Which of them stood then is a guess**, and villages near the line were built again after the war (from general knowledge, UNSOURCED). Heights are guesses |
| Chalk soil, crops by month, hedges | Made by rule | Generated |

Built by `Tools/terrain/somme.py`: `fetch` (about 0.4 GB kept), then `build`. There is no finer measured ground for the Somme yet, so the game looks for `ground-somme/`, does not find it and carries on.

## The war

**No trench map has been used.** Everything in this table is drawn by eye between villages from general knowledge of the battle, tag `generated`, source_ref: UNSOURCED. To be checked against the trench maps.

| Address | The line of |
|---|---|
| `#somme-july16` | before 1 July 1916, also used for spring 1916 |
| `#somme-aug16` | late August 1916 |
| `#somme-sept16` | late September and October 1916 |
| `#somme-nov16` | November 1916, also used for 13 March 1918 |
| `#somme-1918` | April to July 1918, in front of Amiens |
| `#somme-1918aug` | the evening of 9 August 1918 |

Also by eye: the trenches behind the lines, the woods, the churned ground between the line of July 1916 and the later ones, how badly each village is hit, the number of shell holes, the trains and columns, and the outline and exact place of every airfield. Two known errors of the kind: 13 March 1918 is flown over the line of November 1916, although the line then ran east of Péronne; and the line of 9 August 1918 moved while the fight went on.

## The flights

| Flight | Known | Ours | source_ref |
|---|---|---|---|
| Three in one evening, 22 August 1916 | Albert Ball of 11 Squadron destroys three Roland C.IIs in one flight, the first west of Bapaume about 19:00, the others near Vaux by about 19:45, and later fights fourteen more | How many Rolands, their courses and heights, the weather | *Lead*: Wikipedia, Albert Ball, citing Shores 1990 and Bowyer 2004 |
| Hawker, 23 November 1916 | As in `famous.js`, now south of Bapaume | As there | As there |
| The last flight, 21 April 1918 | As in `famous.js`, now over the Somme near Vaux | As there | As there |
| The bridges of the Somme, 9 August 1918 | About 700 sorties against the bridges, none broken; 107 Squadron loses five of twelve on 9 August; Jagdgeschwader I falls from fifty aircraft to eleven | That you are at Brie, who flies with you, numbers, courses, the hour. Sopwith two-seaters stand in for the D.H.9 | *Lead*: Western Front Association, *The RAF at the Battle of Amiens, 8-11 August 1918* |

A stand-in pilot flew each of the two new ones 5 times. Ball: never lost, but never got all three. The bridges: 3 won, 2 killed. That says they can be flown to an end, not how hard they are for a person.

## The campaigns

- **24 Squadron**: all 17 missions. **The Flying Circus**: 15 of 22. The other seven were fought on the Aisne, the Marne or elsewhere off this map and stay over Arras.
- `frontFor` in `when.js` asks `somme/when.js` first; a mission that is not listed there goes to Arras as it stood that day (`docs/front.md`). `somme/when.js` says which line and which place each mission has; `somme/moves.js` moves its points there. The places are those the missions name, put on the map by eye.
- No mission goes more than 6.5 km beyond the lines, and 24 Squadron starts at most 5.5 km from its first point. Allaines, Vélu and some others really lay deeper; flying there would take ten minutes and more.
- Each moved mission was flown 6 times by the stand-in pilot on its new ground: 4 to 6 wins, none stuck.

## Tests

In `Prototype`: `ATL_FRONT=somme-july16 node --test test/somme.test.mjs`, and again with each of the other five lines. Pictures: `FRONT=somme-sept16 node test/views.cjs <folder> test/somme.json`. Frame rate and late graphics programs: `test/rate.cjs` and `test/shaders.cjs` with the same `FRONT`.

## Not there yet
- Trench maps, for the lines and the woods.
- Landmarks: the basilica of Albert with its leaning Virgin, the cathedral of Amiens.
- Finer measured ground, as Arras and Flanders have on Kronos.
- Night raids, flying school and the other campaigns stay at Arras.

## Credits that must stay in the game
- Heights: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
- Map: © OpenStreetMap contributors, ODbL 1.0; Overture Maps Foundation. `places.js`, `lines.js`, `marsh.js` and `houses.json` are derived databases under the ODbL.
