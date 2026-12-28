# The early war, August 1915 to November 1916

Two campaigns about the same fight, one from each side. The first is flown before the player knows how air fighting works, because nobody did.

- **Immelmann** (`game/douai.js`): the Fokkers of Feldflieger-Abteilung 62 at Douai, 21 missions, 1 August 1915 to 18 June 1916.
- **24 Squadron** (`game/hawker.js`): Major Hawker's D.H.2s, 17 missions, 25 March to 23 November 1916.

New aircraft (`game/pioneers.js`): Fokker E.I and E.IV, Halberstadt D.II, Bristol Scout, Vickers F.B.5, Morane-Saulnier L, Albatros C.I, Roland C.II.
All eight can also be flown in the fight builder. The published figures and ours are in `docs/fm-types.md`.

## Moved
- Fa. 62's field was La Brayelle at Douai, which is on our map, and so are most of its fights. Three missions happened just off the edge.
- 24 Squadron lived at Bertangles and fought mostly over the Somme, south of our map. Here it flies from Filescamp and over the Arras ground.
- Each briefing names the real place, and says so when it is off the map (`where`, `moved`).
- The front line is that of the day near Arras (`docs/front.md`). Immelmann's flights are over their real places, which now lie as far behind the
  German lines as they did then: Quéant and Bapaume are some 20 km back. 24 Squadron's flights stand in for the Somme, so each keeps the
  distance from the line that it had on the line of April 1917.

## Sourced
- "What happened that day" in each mission links to what it rests on (`SOURCES` in both files).
- Only one mission is tagged `documented`, 5 January 1916, because Boelcke's own letters describe it. The rest are `reconstructed` from
  secondary lists (The Aerodrome, HistoryNet, Don Hollway, armedconflicts.com, Wikipedia) or `generated`. **No combat report, squadron
  record book or war diary has been read.** Wikipedia is a lead and not a source, so those missions still need checking against one.
- The German awards follow the dates of Immelmann and Boelcke: Pour le Mérite after eight victories, on 12 January 1916.

## Where sources disagree
| What | One version | Another |
|---|---|---|
| Boelcke's Morane behind Immelmann | 9 September 1915 | 26 August 1915. The place is unknown |
| Immelmann's first Fokker | E.3/15 | E.13/15 |
| The raid on Douai, 5 January 1916 | ten aircraft (Boelcke's letter) | fourteen |
| Immelmann's victory of 12 January 1916 | near Bapaume | near Tourcoing |
| Immelmann against two D.H.2s | 25 April 1916 | 27 April 1916 |
| Immelmann's total | 15 | up to 17 |
| How Immelmann died | shot down by McCubbin and Waller | own anti-aircraft fire (German air service); his gun shot off the propeller (his brother) |
| Savage's F.E.2b on 18 June 1916 | Immelmann | Mulzer |
| Hawker's order "Attack everything" | 22 June 1916 | 30 June 1916 |

Parschau's fall on 21 July 1916 near Allaines is not confirmed. "Neuville" in the lists is taken to be Neuville-Saint-Vaast.

## Our choice or estimate
- Who flew beside you, how many enemies there were, the weather and every pilot's skill, unless the text names them.
- The ranks. You stay a Leutnant and get more to do; "in charge of the Fokkers" was not a real post. With 24 Squadron, Hawker keeps the
  command until his death, and you lead in the air.
- Iron Cross, First Class, at two victories. The rest of the German steps follow the two men.
- Colours of enemy aircraft. Immelmann's machine carries the numbers E.3/15 and E.37/15 on our E.I and E.III; how they were painted on is ours.
- German uniforms are those of the Jasta 11 campaign. No difference between 1915 and 1917 has been looked up: `source_ref: UNSOURCED`.
- The newspaper is made from real papers of 1915 and 1916, listed with links in `Prototype/game/earlynews.js`. We read the libraries’ machine reading, or a summary of it, not the pages. Days without a source have no paper: most of autumn 1915 for Immelmann, and September and November 1916 for 24 Squadron.

## Stand-ins
- Fokker E.III for the E.II, the same aircraft with a different wing. The Fokker D.II and D.III and the Morane N and BB fly themselves (`game/early-types.js`).
- The Bristol Scout's gun pointed off to one side, past the propeller. The game knows no such mounting, so ours fires forward over the wing.

## Computer pilots in the Eindecker
Their usual turns threw away height the Fokker could not win back, and they never fired. Slow types now have their own lowest speed (`slow` in
the flight model) and turn flat and patiently (`Pilot` in `sim.js`). The Fokker E.III already had enemies in the Lafayette campaign, so its
five missions with one were flown again, eight times each: won 7, 8, 7, 8 and 7 times.

## Tests
- `node --test test/early-war.test.mjs`: speed and climb within 5 %, and both campaigns complete and sourced.
- `WAR=fa62 node test/campaign.test.mjs` and `WAR=sq24 ...` fly every mission with a stand-in pilot. Each was won at least twice in six to eight tries.
  Hardest: `ecoust` (2 of 6), `propeller` and `tenraid` (2 of 8).
- `PAIR=fokker_e4,fb5 node test/shaders.cjs`: no graphics program is built in mid-flight.
- Nobody has flown them by hand yet, and none of it has been seen on the RTX 4090.
