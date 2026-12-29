# Verdun, 1916: what is sourced and what is not

The fourth front, and the campaign with Escadrille N 23 that is flown over it: 60 by 60 km, from the edge of the Argonne to Saint-Mihiel and from Souilly to the hills beyond Damvillers. In the menu: **Verdun, N 23** among the sides, and two free flights under **Single missions**, **Other fronts**. By address: `#verdun-feb16`, `apr16`, `july16`, `nov16`, `dec16`.

Tags as in `.claude/rules/history.md`. *Lead* means that the source is a web page: the book or record behind it still has to be checked.

## The map is turned

The game needs a front that runs down the map with the Allies on the left. At Verdun the French stood in the south. So the map is turned: up is west-north-west, and `TURN` in `region.js` (66 degrees) is what a true bearing needs added. The sun, the moon, the stars, the compass, the briefing map and the words for directions all ask for it. Anything new that speaks of north must do the same.

## The ground

| In the game | Source or rule | State |
|---|---|---|
| Heights every 125 m (`verdun/ground.js`) | Copernicus DEM GLO-30 | Measured, then changed. Two thirds of the map is forest today, planted over the battlefield. What the trees add is measured across the edges of the woods and taken off. Summits come out up to 15 m low: Fort Douaumont 374 m for 388, the Mort-Homme 280 for 295, Hill 304 at 299 |
| Towns, the Meuse, roads, railways (`places.js`, `lines.js`) | Overture Maps, mostly OpenStreetMap | Surveyed today. The narrow-gauge railway along the road from Bar-le-Duc is not there |
| Houses (`houses.json`) | Overture footprints of today | Which of them stood then is a guess. The nine villages that were never built again have none of their own |
| Forests (`woods.js`) | 320 ovals laid over today's forest, outside the battlefield | Today's outlines, tag `generated` |
| Woods of the battlefield (`front.js`) | The names are real, the outlines are by eye | source_ref: UNSOURCED |

Built by `Tools/terrain/verdun.py`: `fetch`, then `build`. There is no finer measured ground for Verdun; the game looks for `ground-verdun/`, does not find it and carries on.

## The front

Which village was held by whom on which day follows the Michelin guide of 1919 (https://gutenberg.org/files/53408/53408-h/53408-h.htm), tag `reconstructed`. `test/verdun.test.mjs` checks each line against it. **Between the villages the lines are drawn by eye, and no trench map was used**: source_ref: UNSOURCED, as are the trenches, the shell holes, where the ground is worst, how badly each village is hit, and the outline and exact place of every airfield.

| Address | The line of | Used for |
|---|---|---|
| `feb16` | the morning of 21 February 1916 | a free flight |
| `apr16` | spring 1916, Fort Douaumont and the Woëvre plain lost | 26 February to 7 June |
| `july16` | the furthest the Germans came | 8 June to 23 October |
| `nov16` | after Douaumont and Vaux were retaken | 24 October to 14 December |
| `dec16` | after 15 December | from 15 December |

Known errors: the front moved between those days and the game's does not. The game needs a line that never turns back on itself, so near Saint-Mihiel it runs straighter than it did; in February Marchéville is on the wrong side, and so is Saint-Remy-la-Calonne. On 24 October you fly over the line the attack reached that evening.

The two forts are earthworks that follow the ground, with shell holes, a stone front and two turrets. Plan and size are by eye.

## Escadrille N 23

Chosen because it was at Verdun from the end of February to December 1916, and because its men are well recorded.

Main source: Albin Denis, *Escadrille 23* (http://albindenis.free.fr/Site_escadrille/escadrille023.htm and `escadrille023_2.htm`), which works from the squadron's diary and personal files. *Lead*. Each mission names its other sources and says under "What happened that day" what is ours.

| Mission | Known | Ours |
|---|---|---|
| 2 March, Sweep the sky | Pétain's order to de Rose, 28 February; Navarre's victory that day | That N 23 met anybody |
| 17 March, Three cameras for Dun | Four Nieuports round three two-seaters, about ten Germans; Garet and Rimbault wounded; Lenoir and Pulpe credited | Moranes for the two-seat Nieuports; we turn back early |
| 20 March, The Russian | Pulpe's victory north of Maucourt | Your company |
| 9 April, The captain's Fokker | Beauchamp and de Lage near Esnes | The two-seater |
| 27 April, Deitz | He was killed near Véry | The rest |
| 22 May, Rockets | Eight Nieuports with Le Prieur rockets, six balloons burned, Beauchamp's over Flabas; Réservat captured (IRSEM) | No rockets in the game; where the balloons stand |
| 29 May, The Corsican | A probable for Casale and Lenoir at Brieulles; Brindejonc joins | That he flew that day |
| 17 June, Half past two | Lenoir's LVG at Septsarges; Navarre wounded that morning | Who was with him |
| 22 June, The evening before | Lenoir's victory at 20:00 | Who was with him |
| 27 June, The man from Sivry | Boelcke's nineteenth, near Douaumont | That N 23 met him |
| 2 July, Over our own roof | Garet and Ltn Neuhaus (FlAbt 203) collide and die near Vadelaincourt | One of the Germans is a two-seater |
| 30 July, Two for two | Lenoir and Brindejonc | The day of the new Nieuport |
| 18 August, Look at the cockades | Brindejonc killed near Vadelaincourt. **Disputed**: shot down by two French Nieuports, or his machine broke up | The two-seater |
| 25 September, Trompe la Mort | Lenoir's three-seater at Fromezey, and his wound; Essen the day before | Two-seaters instead |
| 24 October, In the fog | Attack at 11.40; Beauchamp scatters a column with a jammed gun | The enemy fighters; thinner fog |
| 25 October, Lenoir's last patrol | Killed near Hardaumont, SPAD 116, by Vzfw Schramm of Jasta 7. **Disputed**: 23, 24 or 25 October | The escort; he flies a Nieuport |
| 24 November, Two in one day | Casale's two balloons, one probable | Where they stood |
| 10 December, What the river hides | Casale's victory at Brabant | The rest |
| 15 December, Ten o'clock | The attack and what it took | The flight |
| 17 December, The captain goes first | Beauchamp killed over the wood of Vaux against four, probably by Dostler and Boes, FlAbt 252 (*Le Temps*, 20 December) | Who was with him |

Also ours: the skill of every pilot, all weather, which man flew with whom unless the fact names him, the Nieuport 11 where the squadron also had the Nieuport 16, and the promotions. Medal dates for Lenoir (1 April and 29 August 1916) come from The Aerodrome. *Lead*.

**Markings.** A long red band with each man's emblem in an oval, "Le Corse" for Casale and a skull for Lenoir: Albin Denis. The width and colour of the band and the drawing of the skull are by eye. Men whose emblem we do not know have an empty oval.

**Not checked by anybody**: the squadron's own diary (Service historique de la Défense, JMO) and the French communiqués. That is the next step for the history.

## How it was tried

- No mission goes more than 5.5 km beyond the lines on its own latitude. Dun, Brieulles, Septsarges and Étain really lay deeper.
- A stand-in pilot flew every mission 6 times, the two balloon missions 12. Every one can be won. Hardest: 30 July (3 of 6, killed 3 times), then the balloons (7 of 12 each). That says nothing about how it feels.
- The music (`n23` in `Tools/music/compose.py`) is new and original. It was checked by rule and nobody has listened to it.

In `Prototype`: `node --test test/verdun.test.mjs` runs itself for all five lines; `WAR=n23 N=6 node test/campaign.test.mjs` flies the campaign. Pictures: `FRONT=verdun-july16 node test/views.cjs <folder> test/verdun.json`.

## Not there yet
- The frame rate low over the closed forests, about 400,000 triangles. The first mission runs well on an RTX 4090 at 5120 x 1440 (0.1 % of pictures over 20 ms).
- The starting time on a real graphics card since the ground shares its program with Arras. Before, it was 26 to 27 s on a first visit.
- Trench maps; the narrow-gauge railway and the lorries of the road from Bar-le-Duc; the Nieuport 16 and its rockets; a two-seat Nieuport.
- The Lafayette's four Verdun missions are still flown over Arras. They could move here.

## Newspapers

Eleven of the twenty missions are followed by a paper. Eight items from the Malaya Tribune (Singapore, Reuter's London cables) were added to `game/earlynews.js` for this campaign: 29 February, 27 June, 15 and 16 August, 25 October, 16 and 17 December 1916. They were read through a summary of the library's machine reading, not from the page. No item was found for the other days, so those have no paper: the search for late September and late November failed because the library did not answer.
