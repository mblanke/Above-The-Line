# Flight figures for the two-seaters and scouts added in December 2026

Each type was tuned until the flight model matched the speed and climb below. Handling, breaking loads and the spread of the observers' guns are estimates.

| Type | Loaded weight | Engine | Speed | Climb | Source |
|---|---|---|---|---|---|
| F.E.2b | 1,378 kg | 160 hp | 147 km/h at sea level | 10,000 ft in 39 min 44 s | https://en.wikipedia.org/wiki/Royal_Aircraft_Factory_F.E.2 |
| R.E.8 | 1,215 kg | 140 hp | 166 km/h | 2,000 m in 21 min | https://en.wikipedia.org/wiki/Royal_Aircraft_Factory_R.E.8 |
| Sopwith Triplane | 699 kg | 130 hp | 188 km/h at 1,524 m | 1,829 m in 5 min 50 s | https://en.wikipedia.org/wiki/Sopwith_Triplane |
| SPAD VII | 705 kg | 150 hp | 193 km/h at sea level | 2,000 m in 6 min 40 s | https://en.wikipedia.org/wiki/SPAD_S.VII |
| Sopwith 1½ Strutter | 975 kg | 130 hp | 160 km/h at 1,981 m | 1,981 m in 9 min 10 s | https://en.wikipedia.org/wiki/Sopwith_1%C2%BD_Strutter |
| Fokker Dr.I | 586 kg | 110 hp | 180 km/h at 2,600 m | 5.7 m/s (1,000 m in 2 min 55 s) | https://en.wikipedia.org/wiki/Fokker_Dr.I |
| S.E.5a | 880 kg | 200 hp | 217 km/h at sea level, 203 km/h at 3,048 m | 3,048 m in 10 min 20 s to 13 min 15 s | sea level and faster climb: Mason; at height and slower climb: Green and Swanborough; both via https://flyingmachines.ru/Site2/Crafts/Craft25441.htm |
| Fokker D.VII (Mercedes) | 880 kg | 170 to 180 hp | 189 km/h at sea level | 1,000 m in 3 min to 4 min 15 s; 3,000 m in 13 min 49 s | weight: https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/198094/fokker-d-vii/ ; speed: Herris, https://flyingmachines.ru/Site2/Arts/Art62253.htm ; climb: Flugsport 1919 via https://en.wikipedia.org/wiki/Fokker_D7 |
| D.H.2 | 654 kg | 100 hp | 150 km/h at sea level | 3,000 m in 24 min 45 s | https://en.wikipedia.org/wiki/Airco_DH.2 |
| Albatros D.II | 888 kg | 160 hp | 170 km/h | 2,000 m in about 9 min (estimate) | speed: https://en.wikipedia.org/wiki/Albatros_D.II |
| Bristol F.2A | 1,240 kg (estimate) | 190 hp | 177 km/h (estimate) | 1,830 m in 14 min 30 s (estimate) | engine and numbers built: https://en.wikipedia.org/wiki/Bristol_F.2_Fighter |

Two-seaters fly to their work at a cruise of about 120 km/h, which is an estimate too.

## Escadrille Lafayette types, December 2026

| Type | Loaded weight | Published | In the game | Source |
|---|---|---|---|---|
| Nieuport 11, 80 hp | 480 kg | 162 km/h at 2,000 m; 2,000 m in 8.5 min, 3,000 m in 15 min | 162 km/h; 512 s, 899 s | Davilla and Soltan, via https://flyingmachines.ru/Site2/Crafts/Craft25458.htm |
| Fokker E.III, 100 hp | 610 kg | 140 km/h at sea level; 1,000 m in 5 min, 2,000 m in 12 min | 140 km/h; 299 s, 703 s | Grosz and Kondratyev, via https://flyingmachines.ru/Site2/Crafts/Craft25488.htm |
| Morane-Saulnier P, 110 hp | 730 kg | 155.8 km/h at 2,000 m; 2,000 m in 8 min 45 s, 3,000 m in 15 min 50 s | 155.6 km/h; 553 s, 952 s | Davilla and Soltan, via https://flyingmachines.ru/Site2/Crafts/Craft25563.htm |
| LVG C.II, 160 hp | 1,405 kg | 130 km/h; no climb figure | 130 km/h; 1,000 m in 597 s (**estimate**) | https://flyingmachines.ru/Site2/Crafts/Craft224228.htm |

- The books give anything from 15 to 30 min for the Fokker E.III to 3,000 m. The game takes 1,299 s.
- The Morane P reaches 2,000 m 5.3 % late (553 s against 525); the test holds it to its speed and to 3,000 m.
- The French Nieuport 17 is our Nieuport 17 with one synchronised Vickers instead of the Lewis on the top wing.
- 47 rounds in the Lewis drum and 500 in the Vickers belt: McConnell, *Flying for France*. Handling, breaking loads and other ammunition are estimates.
- Checked by `node --test test/lafayette.test.mjs`.

## S.E.5a and Fokker D.VII, December 2026

Measured in the game (`node --test test/later.test.mjs`): S.E.5a 222 km/h at sea level, 206 km/h at 3,048 m, 3,048 m in 674 s. D.VII 190 km/h at sea level, 3,000 m in 809 s, 1,000 m in 200 s.

- The sources disagree on the Mercedes D.VII. Herris's table gives 3,000 m in 11 min, but its climb figures are the same as those of the V 11 prototype, so the 1919 figures are used. No game figure is taken from the BMW version, which climbed far better.
- Against the 1919 figures the D.VII is close from 3,000 m up (4,000 m in 1,332 s against 1,368; 5,000 m in 2,379 s against 2,285) and climbs too fast below that (1,000 m in 200 s against 255, though Herris gives 180).
- S.E.5a guns: Vickers with 400 rounds, Lewis with one drum on the gun and three in the cockpit (King, *Armament of British Aircraft*, via https://flyingmachines.ru/Site2/Crafts/Craft25441.htm). Both fire on one trigger. Estimated: both guns' rate of fire, the 5 seconds to change a drum, and that the Lewis is set to cross the sight line at 120 m. Lewis jams are not modelled.
- D.VII strength: the prototype's wing failed at about 10.5 times its load in February 1918 (Weyl, via https://flyingmachines.ru/Site2/Crafts/Craft25495.htm). The game's limit of 8 is an estimate below that, for a service machine.

## Early war types, December 2026

| Type | Loaded weight | Published | In the game | Source |
|---|---|---|---|---|
| Fokker E.I, 80 hp | 563 kg | 130 km/h; 1,000 m in 7 min | 130 km/h; 418 s | Keimel, Green, Grosz, via https://flyingmachines.ru/Site2/Crafts/Craft25488.htm |
| Fokker E.IV, 160 hp | 724 kg | 170 km/h; 4.17 m/s at the start | 170 km/h; 1,000 m in 237 s | https://en.wikipedia.org/wiki/Fokker_E.IV |
| Halberstadt D.II, 120 hp | 730 kg | 145 to 150 km/h; 1,000 m in 3.5 to 4 min | 151 km/h; 246 s | https://flyingmachines.ru/Site2/Crafts/Craft25497.htm |
| Bristol Scout, 80 hp | 542 kg | 151 km/h; 3,048 m in 18.5 min | 151 km/h; 1,152 s | https://en.wikipedia.org/wiki/Bristol_Scout |
| Vickers F.B.5, 100 hp | 930 kg | 113 km/h at 1,500 m; 1,500 m in 16 min | 113 km/h; 948 s | https://en.wikipedia.org/wiki/Vickers_F.B.5 |
| Morane-Saulnier L, 80 hp | 655 kg | 125 km/h; 1,000 m in 8 min | 125 km/h; 488 s | https://flyingmachines.ru/Site2/Crafts/Craft25562.htm |
| Albatros C.I, 150 hp | 1,190 kg | 132 km/h; 1,000 m in 9.75 min | 132 km/h; 580 s | https://flyingmachines.ru/Site2/Crafts/Craft25577.htm |
| Roland C.II, 160 hp | 1,284 kg | 165 km/h; 1,000 m in 6 to 7 min | 165 km/h; 397 s | https://flyingmachines.ru/Site2/Crafts/Craft25587.htm |

- The three from Wikipedia still need a better source. The E.IV's 1,000 m in 240 s is worked out from its climb of 4.17 m/s.
- Handling, breaking loads and ammunition are estimates. The E.IV is heavier in the nose and turns more slowly than the E.III; by how much is an estimate.
- Checked by `node --test test/early-war.test.mjs`.

## Types of 1917 and 1918 that stand-ins used to fly for, December 2026

| Type | Loaded weight | Published | In the game | Source |
|---|---|---|---|---|
| Airco D.H.5, 110 hp | 677 kg | 164 km/h at 3,048 m; 1,981 m in 6 min 55 s | 164 km/h; 426 s | https://all-aero.com/2023/12/21/airco-dh-5 |
| Nieuport 28, 160 hp | 698 kg | 198 km/h at 2,000 m; 2,000 m in 5.5 min | 198 km/h; 328 s | Davilla and Soltan, Green and Swanborough, via https://flyingmachines.ru/Site2/Crafts/Craft25464.htm |
| SPAD XIII, 220 hp | 856 kg | 218 km/h at 2,000 m; 2,000 m in 4 min 40 s | 218 km/h; 279 s | Davilla and Soltan, Green and Swanborough, via https://flyingmachines.ru/Site2/Crafts/Craft25468.htm |
| Armstrong Whitworth F.K.8, 160 hp | 1,275 kg | 153 km/h at sea level; 1,981 m in 15.4 min | 153 km/h; 924 s | Tapper, via https://en.wikipedia.org/wiki/Armstrong_Whitworth_F.K.8 |
| Airco D.H.9, 230 hp | 1,719 kg with 460 lb of bombs | 176 km/h at 3,048 m; 3,048 m in 18.5 min | 176 km/h; 1,113 s | Mason, via https://flyingmachines.ru/Site2/Crafts/Craft25542.htm |
| Breguet 14, 300 hp | 1,769 kg | 195 km/h, height not given; 3,000 m in 16.5 min | 195 km/h at sea level; 990 s | https://en.wikipedia.org/wiki/Breguet_14 |

- The sources disagree. Loaded weight of the Nieuport 28: 698, 737 or 838 kg. Climb of the D.H.9 to about 3,000 m: 18.5 min here, and in another table nearly 32 min to 3,962 m.
- That the Breguet's 195 km/h was reached at sea level is our reading. A trial of 1917 on the same page gives 172 km/h at 2,000 m.
- The D.H.5 is remembered as poor at height. The published climb does not show that, and in the game it goes on climbing far above its published ceiling of 4,875 m.
- Handling, breaking loads, dive limits, ammunition and the spread of the observers' guns are estimates. The two Lewis guns of the Breguet are fired as one gun with twice the rate.
- Cockpits: only the SPAD XIII follows a list of instruments, that of the SPAD VII. The others are typical of their air force. The D.H.5, Nieuport 28, F.K.8, D.H.9 and Breguet have no source of their own (`source_ref: UNSOURCED`).
- Engine sounds: the D.H.9's Puma borrows the sound of the Beardmore, also six cylinders in line.
- Checked by `node --test test/later-types.test.mjs`.

## Farman F.40, Caudron R.4 and Aviatik C.I, December 2026

| Type | Loaded weight | Published | In the game | Source |
|---|---|---|---|---|
| Farman F.40, 130 hp | 1,120 kg | 135 km/h at 2,000 m; 2,000 m in 15 min | 135 km/h; 900 s | Davilla and Soltan, via https://flyingmachines.ru/Site2/Crafts/Craft224572.htm |
| Caudron R.4, 2 x 130 hp | 2,337 kg | 130 km/h at 2,000 m; 2,000 m in 18 min | 130 km/h; 1,089 s | Davilla and Soltan, via https://flyingmachines.ru/Site2/Crafts/Craft224561.htm |
| Aviatik C.I, 160 hp | 1,340 kg | 142 km/h; 1,000 m in 12 min; ceiling 3,500 m | 142 km/h; 1,000 m in 600 s (**estimate**) | Gray and Thetford, via https://en.wikipedia.org/wiki/Aviatik_C.I |

- The Aviatik's published climb and ceiling do not fit together: with 12 min to 1,000 m she could not get above about 2,000 m in our flight model. The climb was set to that of the LVG C.II, with the same engine and nearly the same weight.
- For the Caudron another author on the same page gives 1,650 kg and 7.5 min to 2,000 m. The heavier set is used.
- The Caudron flies on one propeller in the flight model, with the power of both engines. Losing one engine is not modelled.
- Observers' guns, handling and cockpits are estimates (`source_ref: UNSOURCED`).
- Checked by `node --test test/lafayette-types.test.mjs`.

## Fokker D.II and D.III, Morane-Saulnier N and BB, December 2026

| Type | Loaded weight | Published | In the game | Source |
|---|---|---|---|---|
| Fokker D.II, 100 hp | 576 kg | 150 km/h; 1,000 m in 4 min, 2,000 m in 8 min, 3,000 m in 15 min | 150 km/h; 240 s, 547 s, 959 s | Herris and Leckscheid, via https://flyingmachines.ru/Site2/Crafts/Craft29997.htm |
| Fokker D.III, 160 hp | 710 kg | 160 km/h; 1,000 m in 3 min, 2,000 m in 7 min, 3,000 m in 12 min | 160 km/h; 180 s, 409 s, 713 s | Keimel, Herris and Leckscheid, same page |
| Morane-Saulnier N, 80 hp | 444 kg | 144 km/h; 2,000 m in 10 min | 144 km/h; 600 s | Bruce, via https://en.wikipedia.org/wiki/Morane-Saulnier_N |
| Morane-Saulnier BB, 110 hp | 750 kg | 147 km/h; no climb figure | 147 km/h; 2,000 m in 572 s (**estimate**) | Parmentier, via https://en.wikipedia.org/wiki/Morane-Saulnier_BB |

- The Fokker D.II takes 14 % longer to 2,000 m and 7 % longer to 3,000 m than published; the test holds it to its speed and to 1,000 m.
- The climb of the Morane BB was set near that of the Morane P, with the same engine.
- Where the Fokker biplanes appear in the 24 Squadron campaign is our choice: the sources there do not say what the enemies flew.
- Handling, ammunition and cockpits are estimates (`source_ref: UNSOURCED`).
- Checked by `node --test test/early-types.test.mjs`.
