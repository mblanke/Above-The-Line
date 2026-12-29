# The coast of Flanders 1917: what is sourced and what is not

Ships off Ostend and Zeebrugge, four aircraft on floats, and five flights. They are at the end of the Flanders page in the menu, or `#flanders/destroyers`, `monitors`, `babys`, `graham`, `c27`. Tags as in `.claude/rules/history.md`; *lead* means a web page whose own source still has to be checked.

The map ends about 8 km short of Zeebrugge. North of it there is only sea.

## The flights

| Flight | Known | Ours | source_ref |
|---|---|---|---|
| Five destroyers, 23 April | Naval bombers from Dunkirk find five destroyers between Blankenberghe and Zeebrugge, about five miles out. Sixteen bombs, four hits; then 32 more. The leader lies still, listing to port; four return. Sinking "most probable" | The Strutter for the Handley Page, the two W.4s, the hour, the ships' guns, two other Strutters | Otago Daily Times, 26 April 1917, from the Admiralty. The paper prints "Monday, April 25"; the Monday was the 23rd. Whether a ship sank was not checked in German records |
| The big guns at Ostend, 5 June | Erebus and Terror fire from 3.20 to 3.40 in the morning, 115 rounds, behind the smoke of twelve motor launches. Two D.H.4s spot, each with a guard. German batteries answer accurately. About twenty hits in a photograph next day | Strutters for the D.H.4s, Camels as guards, all German scouts, **full daylight**, six launches, four destroyers, half the real distance (they lay near 51°25' N 2°43' E) | Naval Staff Monographs, vol. XIX part 2. Shook's Camel victory that day: *lead*, Wikipedia, citing Franks p. 8 |
| Two Babys and a Short, 19 June | A Short and two Babys meet three German floatplanes about 8 miles NNE of Nieuport. Potvin and Rogers drown, Paine is taken prisoner. Graham claims one, lands beside a French destroyer and calls help | The German type (W.4), weather, hour, trawling drifters | naval-history.net casualty lists, June 1917. **Accounts differ**: rafweb (Air of Authority) has Graham in the Short. Dyck of Seeflug II: *lead*, The Aerodrome forum |
| Beside the destroyer, 19 June | After that fight Graham lands beside a French destroyer and calls help for the men in the water | That the Baby lies on the sea first and takes off, how far off the ship is, the last German, that a destroyer stays under way | rafweb (Air of Authority), R. Graham |
| The airship C.27, 11 December | Christiansen and a second Brandenburg from Zeebrugge shoot her down in flames; none of the crew lives. A Coastal had two machine guns | The place, clouds, three drifters, how much fire she stands (each hit on the gas has 1 chance in 2,500 of lighting it for each hit so far) | Airship Heritage Trust. "His fourth": *lead*, Wikipedia. One book gives 17 December, says flyingmachines.ru |

## The aircraft

Published figures, and what the game's aircraft do. The test `test/coast.test.mjs` flies them and allows 5 %.

| Aircraft | Speed | Climb | source_ref |
|---|---|---|---|
| Sopwith Baby | 161 km/h low | 3,048 m in 35 min | flyingmachines.ru; Royal Australian Navy, Sopwith Baby |
| Albatros W.4 | 159 km/h | 1,000 m in 5 min | *Lead*: Wikipedia. Loaded weight 1,070 kg is an ESTIMATE |
| Brandenburg W.12 | 160 km/h | 1,000 m in 7 min | *Lead*: Wikipedia |
| Short 184 | 142.4 km/h at 610 m | 610 m in 8 min 35 s | *Lead*: Wikipedia |

Handling, strength and moments of inertia are ESTIMATES. The W.12's were raised because it swung about too much to aim.

## On the water

You can alight on the sea and leave it again in any flight with a seaplane of your own (`game/floats.js`). She lies on her floats, pushes up a hill of water until about 9 m/s, climbs on to it and skims, and comes off at about 26 m/s. With the engine running you may lie there as long as you like; with a dead engine or no petrol the flight ends, and she floats. Computer pilots do not use the water.

Full throttle and no wind, measured by a stand-in: Baby 214 m and 15 s, W.4 252 m and 18 s, W.12 498 m and 33 s, Short 709 m and 46 s. **No published take-off run was found to check these against.** Resistance, draught, steering and how hard she may touch down are ESTIMATES. There are no waves that throw her about, no tide and no current.

## The ships

Lengths and beams of the monitors, destroyers, torpedo boats, launches and drifters are of real classes but were entered from general knowledge: UNSOURCED until checked. Their shapes are simplified. Colours, speeds, courses, how many guns point upwards and how well they shoot, how many hits stop a ship and how fast she settles are guesses (generated).

## How hard they are

On Normal, 8 flights each (29 December 2026, `IDS=monitors node test/balance-single.mjs 8`), won by a careful test pilot and by a clumsy one on the keys: destroyers 7 and 6, monitors 6 and 7, Babys 8 and 6, C.27 8 and 5. Both can be beaten; nobody has flown them by hand.

For play, and ours: a spotter with an Albatros within 700 m of him does not see where the shells fall, so the hits stop until you clear his tail, and ten hits at the end are enough. Half of the attackers at Ostend and off Nieuport go for the machines you guard. The Short flies at 330 m, because higher up the German floatplanes stayed below her and never fired. The airship's gunners spray wider and she burns sooner than at first.

Pictures: `node test/coast.cjs out [names]`.
