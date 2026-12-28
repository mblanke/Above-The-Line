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
