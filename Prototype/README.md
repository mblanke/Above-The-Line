# Prototype

A browser game used to answer two questions early: how does it feel, and is the fight fun? It is also the
reference for the Unreal port. `game/sim.js` has no graphics, so its behaviour can be tested and copied exactly.

| File | Holds |
|---|---|
| `game/sim.js` | Flight, engine, guns, damage, structural failure, enemy pilot |
| `game/handling.js` | The wings in strips: roll damping, wing drop, stall, spin; rigging, slipstream on the tail, rough air. Used by `sim.js` |
| `test/handling.mjs` | Prints how each type turns, rolls, stalls and spins (a few seconds) |
| `game/battle.js` | Any number of aircraft, target choice, formation, observers, balloons, anti-aircraft fire |
| `game/tactics.js` | How pilots fight: what they notice, attack, defend, stalk from below, zoom, feint; the aces' own habits with a source for each. The habits are sourced, their numbers are estimates |
| `game/campaign.js`, `jasta.js` | The rules of a career, and the April 1917 missions of 60 Squadron and Jasta 11, with sources |
| `game/paintshop.js`, `paint.js`, `schemes.js`, `badges.js` | The paint shop: the screen; how a scheme gets onto the aircraft; real schemes with sources, and invented ones; badges, national marks and lettering |
| `game/later60.js`, `later11.js` | The war after April 1917: 11 and 12 more missions, with sources. See `docs/career.md` |
| `game/lafayette.js`, `cuttings.js`, `french.js` | The Escadrille Lafayette: 19 missions, paint, sources; news from America; French medals and uniforms. See `docs/lafayette.md` |
| `game/douai.js`, `hawker.js`, `pioneers.js` | The early war: Immelmann and Boelcke at Douai (21 missions), 24 Squadron (17 missions), and the eight aircraft they needed. See `docs/early-war.md` |
| `game/lafayette-types.js` | Farman F.40, Caudron R.4 and Aviatik C.I, for the Lafayette campaign |
| `game/early-types.js` | Fokker D.II and D.III, Morane-Saulnier N and BB, for the early war campaigns |
| `game/later-types.js` | Six aircraft of 1917 and 1918: D.H.5, Nieuport 28, SPAD XIII, F.K.8, D.H.9, Breguet 14. Sources in `docs/fm-types.md` |
| `game/circus.js` | The Flying Circus, March to August 1918: 22 missions, paint, sources, and the script of 21 April. See `docs/circus.md` |
| `game/command.js` | Command, without graphics: who is fit to fly, orders, the second flight, losses |
| `game/level.js` | Difficulty, easy to brutal: what each level sets, and its page in the menu. See `docs/difficulty.md` |
| `game/duel.js` | What a dogfight tells you: the ring to aim at, your hits, how he is, who is behind you. See `docs/dogfights.md` |
| `game/named.js` | Your pilot's name, and how the game says it: rank and family name, or just "you" |
| `game/logbook.js`, `logbook-page.js`, `logbook.css` | The pilot's logbook: what is entered after a flight, which moments are worth a photograph and what is written under them; the open book on screen. See `docs/logbook.md` |
| `game/darkroom.js`, `print-worker.js`, `album.js` | Develops the photographs from the recorder's tape, behind the report; packs them beside the page; keeps them on the player's computer (IndexedDB) and saves one as a file |
| `test/logbook.test.mjs`, `logbook.cjs` | Checks the entries, moments and captions; flies, presses the key, reads the book and saves a picture in a browser (`DAY=4 node test/logbook.cjs out jasta`) |
| `game/planning.js`, `game/planmap.js` | Planning your own flight once you command: the rules, and the map you draw it on |
| `game/ranks.js` | The ladder of ranks in every campaign, what each step takes, and where you stand. No graphics |
| `game/longwar.js`, `game/warpage.js` | The long war, a career without a last mission: the rules, and the page with the map. See `docs/long-war.md` |
| `game/patrols.js` | Ordinary patrols made up by the game between the missions. No graphics |
| `game/jump.js`, `canopy.js` | Parachutes: who has one, the fall and what becomes of you; how they look, and the key. See `docs/parachutes.md` |
| `test/jump.test.mjs`, `jump.cjs` | Checks them without graphics; jumps with the real key in a browser and photographs it |
| `game/rivals.js` | Enemies who come back, duels, what the men of the squadron have done. No graphics. See `docs/rivals.md` |
| `game/mess.js` | The squadron book, on the screen |
| `game/office.js` | Command, on the screen: the desk, the pages between the parts of the war |
| `game/country.js` | The shape of the land |
| `game/artois.js`, `game/when.js` | The front line near Arras at seven dates, and which day belongs to which |
| `game/cockpits.js` | The cockpit of each aircraft: which instruments, from which source, and how they are built and moved |
| `game/models.js` | Fits the kit aircraft for flight: guns, moving surfaces, light |
| `game/afar.js` | An aircraft seen from far off, drawn as two pieces instead of forty or more |
| `game/airscrew.js` | The blur of a turning propeller, from the width of its blades |
| `game/people.js`, `people/` | The men: officers, mechanics and airmen, with eight faces that blink, look about and smile. Made by `Tools/people`, see `docs/awards.md` |
| `game/sleeve.js` | Lays the cloth round a bent elbow as a real sleeve lies |
| `game/drape.js` | Lights the cloth under a raised arm by the way it lies |
| `game/drape-worker.js` | Works out in the background what drape.js needs |
| `game/cinema.js`, `flight-paths.js` | Films played live by the game: sets, shots, men, cameras, captions; and the smooth paths the aircraft follow in them |
| `game/opening.js`, `scenes.js` | The opening film, and the scenes at arrival, between the parts of a campaign and at its end. What is sourced and invented: `docs/film.md` |
| `game/awards.js`, `medals.js` | The medal and promotion scenes, and the medals |
| `game/airfield.js` | The three airfields: plans, worn ground, engine drill. What is sourced and what is invented is in `docs/airfields.md` |
| `game/onfoot.js` | Walking about the airfield, with `solid.js`, `company.js`, `clubroom.js`, `fittings.js` and `talk.js`. See `docs/on-foot.md` |
| `game/sheds.js`, `motors.js`, `crew.js`, `maker.js` | Hangars, huts and gear; lorries and tenders; the ground crews; the surfaces they are made of |
| `game/kit.js`, `guns.js`, `engines.js`, `planes.json` | Copied from `Models/` by `assets.py`. Don't edit here |
| `game/synth.js` | Every sound effect, worked out from how it is made: ten engines, four machine guns, shells, wind. No recordings |
| `game/sound-worker.js` | Makes them in the background while the menu shows |
| `game/sound.js` | Mixes them: distance, side, passing pitch, wind and wires |
| `game/music.js`, `music/` | Which piece plays when. Each campaign has its own, and the fight has three layers that follow how close and how hot it is. All are original, written and rendered by `Tools/music/compose.py` |
| `game/region.js`, `flanders/` | The second front, Flanders 1917: which front is loaded, its ground, water, flights and menu page. Loaded only when chosen. See `docs/flanders.md` |
| `game/seaplanes.js`, `flanders/coast.js`, `ships.js`, `navy.js` | Life off the Flemish coast: four aircraft on floats, ships and an airship, four flights, and how the ships are drawn. See `docs/coast.md` |
| `game/somme/` | The third front, the Somme in 1916 and 1918: ground, six front lines (`front.js`), ponds, flights, and where the missions of 24 Squadron and the Flying Circus go (`when.js`, `moves.js`). See `docs/somme.md` |
| `game/verdun/`, `game/n23.js`, `game/forest.js` | The fourth front, Verdun in 1916: ground, five front lines (`front.js`), woods and forts, the campaign with Escadrille N 23, and the closed roof of crowns over the forests. See `docs/verdun.md` |
| `game/country.js`, `places.js` | The real Arras front: towns, rivers, roads, front line, heights |
| `game/tiles.js`, `ground-worker.js`, `stream.js`, `thin.js`, `settle.js` | Ground tiles: made or read from disk, trenches and shell holes dug in, shown fine near you and coarse far off. `thin.js`: few triangles where Flanders is flat. `settle.js`: houses and trees set on finer ground as it comes in |
| `game/pools.js` | Lays the water of the moat of Ypres level and cuts its banks to meet it |
| `game/batteries.js` | Where guns, flak and balloons stand, and how heavy the shelling was each day. No graphics |
| `game/flak.js` | Flak that corrects its aim, flaming onions, machine guns from the trenches. No graphics |
| `game/warfront.js` | Draws all that, with gun pits, men, winches and parachutes. Sources: `docs/front.md` |
| `game/veil.js` | Keeps far clouds from showing through smoke |
| `game/fx.js` | Fire, smoke, sparks, dust, shell bursts |
| `game/scraps.js` | What flies off: torn linen, split spars, ribs, bits of wing, clods, cartridge cases |
| `game/scars.js` | Furrows, craters and scorched grass where aircraft come down |
| `game/stick.js`, `keys.js` | Flight sticks and gamepads (the X56 as two devices); flying with keys |
| `game/buttons.js`, `stickpage.js`, `stickpage.css` | What each stick button does and how the stick answers; the page that changes them. The parachute takes two buttons held together |
| `game/gaze.js` | The little thumb stick of a flight stick swings the view |
| `game/strike.js` | Takes the last flight off a career; `atl_before` keeps the file as it was before it |
| `game/voice.js`, `voicelines.js`, `voices/` | What is said aloud: your orders, the wingmen's calls, the men on the airfield. The recordings are made by `Tools/voices/make.py`. See `docs/voices.md` |
| `game/signals.js`, `lights.js` | Orders to the men you lead: who sees a signal, how he answers, what he then does; and the coloured lights. See `docs/signals.md` |
| `test/signals.test.mjs`, `signals.cjs` | Checks every order without graphics; plays them in a browser and photographs them |
| `game/recorder.js` | Keeps a whole flight as numbers, 30 times a second, and plays it back as if it were the flight itself |
| `game/replay.js` | Watching it again: the director who cuts between cameras, the enemy's and the free camera, slow motion, the paths in the air. All worked out after the flight |
| `test/replay.test.mjs`, `replay.cjs` | Checks the director on real missions without graphics; photographs every camera in a browser |
| `game/wounds.js` | Damage you can see: bullet holes, torn cloth over ribs and spars, burning, wings that break away, wrecks. Drawn from the fight's events, so the recorder can rebuild it |
| `game/raiders.js` | Night raiders: airships with gas bags that leak and burn, their gunners, searchlights, bombs, the upward-firing B.E.2c |
| `game/raids.js` | The five night raids: briefing, sources, set-up, what wins. See `docs/raids.md` |
| `game/giants.js` | Draws the raids: airship hull and girders, fire showing through the cloth, beams, exhaust flames |
| `game/gunseat.js`, `stores.js` | The second seat: rear gun, crew, bombs and camera. Rules only. See `docs/two-seaters.md` |
| `game/twoseat.js` | The six two-seater flights: briefing, sources, set-up, what wins |
| `game/seatview.js` | Draws them: the gunner's eye, the sights, falling bombs, the plates and the mosaic |
| `test/twoseat.cjs` | Photographs them. `test/crewpilot.mjs` is the stand-in crew of `twoseat.test.mjs` |
| `test/raids.cjs` | Photographs the raids. `test/nightpilot.mjs` is the stand-in pilot of `raids.test.mjs` |
| `test/damage.cjs` | Photographs each kind of damage, and checks that the recorder shows the same (`film`) |
| `test/firsts.cjs` | Fails if a picture or a program reaches the graphics card for the first time in the middle of a fight of 12 against 12. Needs no graphics card |
| `test/melee.cjs` | How evenly the pictures come in a fight of 12 against 12, and whether a late one is the game's or the graphics card's fault |
| `test/rate.cjs` | Measures frame rate, writes `docs/performance.md` |
| `test/fx.cjs` | Photographs each effect |
| `test/cockpits.cjs` | Photographs every cockpit, ahead and looking down |
| `test/listen.cjs` | Records what the player hears in eight scenes as WAV files, and measures them |
| `test/guns.cjs` | Photographs the guns firing, the drum change and the observers' guns |
| `game/towns.js`, `buildings.js` | Street plans, how badly each house is hit, churches, wire |
| `game/ruins.js` | Every house, whole or shelled: four stages of ruin, drawn brick by brick within about 500 m. Sources and guesses: `docs/ground-life.md` |
| `game/traffic.js` | The timetable: which column or train is where at any second. No graphics, so a replay shows the same traffic as the flight. Sources and guesses: `docs/ground-life.md` |
| `game/rolling.js` | The shapes of troops, horses, wagons, guns, lorries, buses, engines and trucks, at three distances |
| `game/columns.js` | Draws the traffic, the railway tracks and engine smoke, and what happens when a column is shot at |
| `game/land.js` | Paints roads, water and diggings; towns, woods, pit heaps |
| `game/soil.js`, `ground-skin/` | The surface: crops, rows, soil, mud and shell holes, worked out at each pixel. The close-up pictures are made by `Tools/soil/make.py` from photographs by Poly Haven (polyhaven.com, CC0: free for any use); wheat, plough and stubble are grown row by row, because no free photograph has them |
| `game/trees.js` | Trees, bare and budding as in April, in leaf on the summer fronts (`SUMMER` in `region.js`): grown once, solid near you, pictures of themselves farther off |
| `game/verge.js` | Hedges round villages, willows and reeds along the water, and the grass that stands up within 220 m of you (where each plant stands is invented) |
| `game/sky.js` | Sky, haze, clouds, long shadows, and the steps from light to picture |
| `game/weather.js` | Weather and hour of the day: rules only, no graphics. Clouds, fog and night hide aircraft; ice, wet magnetos, rough air. What is sourced and what is estimated: `docs/weather.md` |
| `game/night.js`, `game/stars.json` | Moon and real stars, in the right place for the date. Star licence: `game/LICENSE-stars.txt` |
| `game/wet.js` | Falling rain and snow, drops on the goggles, lightning and its sound, snow and wet on the land |
| `serve.py` | Runs the game on this computer, with measured ground if built |
| `test/smoke.cjs` | Two-minute check that it starts and flies |
| `test/shaders.cjs` | Fails if the graphics card has to build a program in the middle of a fight, which stops the picture |
| `test/programs.cjs` | Fails if going from Arras to the Somme or Verdun needs a graphics program that is not built yet, which is most of the wait there. What differs between fronts goes into the numbers in `soil.js` (`plain`), never into its words |
| `game/game.js` | Controls, cameras, sound, what the menus do |
| `game/menu.js`, `paper.css`, `fonts/` | The first page and its sheets, and the look of every page: British buff, German grey-green. Fonts are local, open licences |
| `game/controls.js` | Every key in one list. The Controls page, the pause screen and the strip at take-off are drawn from it: add a new key here |
| `game/fight.js`, `fightdesk.js`, `fight.css` | Build a fight: any aircraft on either side, how many, how good, where, how high, hour, weather. The rules, the page, its look. A new hour or weather is one row in `HOURS` or `WEATHERS`; a new aircraft is one row in `MACHINES` (then run `test/ceiling.mjs` and `test/silhouettes.cjs`) |
| `game/friendly.js`, `shared.js`, `friend.js`, `friend.css` | Flying with a friend: what the two games say to each other, one fight flown by both, the page. The line itself is in `App/shell`. See `docs/online.md` |
| `game/challenges.js`, `arcade.js`, `fairground.js`, `arcade.css` | Challenges: waves of enemies, six balloons, the race down the Scarpe, toy balloons. The rules and what each medal takes (`CHALLENGES`), the page with the best scores and the board in flight, the gates and toy balloons as drawn. Invented games, not history, and the same at every difficulty. `node test/challenges.mjs <which> <tries>` shows what a stand-in scores, `test/arcade.cjs` photographs them |
| `game/silhouettes.png` | The recognition chart, drawn from the models by `test/silhouettes.cjs` |
| `test/fight.test.mjs`, `fight-flown.test.mjs`, `fight.cjs` | The fight builder's rules, whole fights flown by a stand-in, and the page used and photographed in a browser |
| `game/map.js` | The briefing map, drawn from the game's own ground |
| `game/news.js`, `earlynews.js`, `paper.js` | Real, credited news from 1915 to 1918, and the newspaper with a photograph of your own flight |
| `game/school.js`, `schoolroom.js` | The flying school: `school.js` holds the nine lessons, what the instructor watches for and the sources; it runs without graphics. `schoolroom.js` draws the page, the card in the air and the report |
| `test/pupil.mjs`, `school.test.mjs`, `school.cjs` | A stand-in pupil on the keys flies every lesson on both sides, and makes the usual mistakes; the same in the running game, with pictures (`node test/school.cjs out 1500 900 spin,landing`) |
| `test/menus.cjs`, `news.test.mjs` | Photographs and checks every menu; checks the dates and credits of the news |
| `test/paintshop.cjs`, `paint.test.mjs` | Paints, undoes, saves and flies like a player, with pictures; checks that every real scheme has a source |
| `test/fronts.test.mjs`, `test/lines-flow.cjs` | Who holds which village on each of the seven lines; the change of line played in the browser |
| `test/warfront.test.mjs`, `test/front.json` | Tests the front line; views of it for `test/views.cjs` |
| `test/weather.test.mjs`, `test/weather.json` | Tests the weather; views of it for `test/views.cjs` |
| `test/dogfight.mjs` | How a dogfight goes for a person on the keys and on a stick: hits, waits, warnings. No graphics |
| `test/balance.mjs`, `test/balance-single.mjs` | Which missions are too hard or too easy: every one flown by a careful and by a clumsy test pilot. See `docs/difficulty.md`. No graphics, some minutes |
| `test/sim.test.mjs` | Matches JSBSim within 2 %, wing failure, gunsight, enemy skill ladder |
| `test/tactics.test.mjs`, `test/pilots.mjs` | Tests what pilots see and choose; `npm run test:pilots` flies 100 even fights against the older, simpler pilot (3 minutes) |
| `test/later.test.mjs` | S.E.5a and Fokker D.VII against published figures, the S.E.5a's two guns, fair fights |
| `test/lafayette.test.mjs` | The 1916 aircraft against published figures; the Lafayette campaign complete and sourced |
| `test/early-war.test.mjs` | The 1915 and 1916 aircraft against published figures; both early campaigns complete and sourced |
| `test/later-types.test.mjs` | The six types of `later-types.js` against published figures, their guns and cockpits, and the missions they fly in |
| `test/circus.test.mjs`, `circus.cjs` | The Flying Circus complete and sourced, and 21 April as it happened; pictures of it |
| `test/campaign.test.mjs` | Flies every mission to an end, several times (15 minutes in one go). `WAR=jasta ONLY=fokker` flies one, so they can run side by side |
| `test/named.test.mjs`, `test/name-flow.cjs` | Names typed, changed and handed on; and the same played through in a browser |
| `test/planning.test.mjs`, `test/planning-flow.cjs` | The rules of planning, and the planning map played through in a browser |
| `test/shared.test.mjs`, `test/friend.cjs` | Two games in one fight on good and bad lines, and with a friend whose game sends rubbish; two real pages that meet, fly, pause, lose and leave |
| `test/ranks.test.mjs`, `test/syntax.test.mjs` | Promotions from the first mission to the last, old saved careers; and that every file parses |
| `test/longwar.test.mjs`, `test/longwar-flow.cjs` | The long war: 200 flights without an end, and whether choices matter; and played through the real pages, with pictures |
| `test/patrols.test.mjs`, `patrol-flow.cjs` | The rules of made-up patrols, wounds and old saved careers; and a career on patrols played through the real screens, with pictures |
| `test/rivals.test.mjs`, `rivals-flow.cjs` | The rules of rivals and duels, old saved careers; and the book, the orders, a duel and the report played through the real screens, with pictures |
| `test/command.test.mjs`, `command-flow.cjs` | The rules of command; and a career in command played through the real screens, with pictures |
| `test/shots.cjs` | Plays the game in a headless browser and takes screenshots (needs `npx playwright install chromium`) |

Sourced: weight, area, power, speed and climb of the Camel, Nieuport 17 and Albatros D.III; the people and losses in the
campaign. **Estimated:** all handling, everything about the Albatros D.V, B.E.2c and DFW, all
breaking loads, bullet damage, and most ground heights (see `Data/terrain/README.md`). Don't copy an estimate into `Data/` as fact.
