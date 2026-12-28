# Parachutes

Hold **Backspace** to jump: 0.6 s from a burning or broken aircraft, 1.4 s from a sound one, so that nobody leaves her by mistake. When fire or a broken wing means she is lost, the screen says so. A lost wing can be flown down on every level but Brutal, so there it asks: fly her down, or jump. Under the canopy: arrows look round, C changes between outside and your own eyes, Space goes on to the landing.
Code: `Prototype/game/jump.js` (rules and fall, no graphics), `canopy.js` (pictures and keys). Who has one is a row on the Difficulty page.

| | Easy to Hard | Brutal |
|---|---|---|
| Who has one | you, always | only Germans, from 1 April 1918 |
| Does it open? | always | 2 times in 3 |
| Too low | hurt, never killed | can kill |

Computer pilots: Germans from 1 April 1918, at every level. In a fight without a date they have them if a Fokker D.VII is there.

## Sourced
All of this is from secondary works; no primary German document has been seen. Fidelity: reconstructed.

- The German pack was the Heinecke, issued in 1918, with a line made fast to the aircraft that pulled it open. "A full third of the first 70 airmen to bail out died." First reported successful jump in combat: Vizefeldwebel Weimar, 1 April 1918, from an Albatros D.Va. HistoryNet, <https://historynet.com/heinecke-parachute-a-leap-of-faith-for-wwi-german-airmen/>
- **The sources disagree.** Others call Steinbrecher's jump of 27 June 1918 the first. The month of issue is given as "early 1918 (February?)" by Dan San-Abbott on The Aerodrome forum, which is a lead and not proof: <https://theaerodrome.com/forum/threads/parachutes-in-the-german-air-service.2642/>. The game uses Weimar's date.
- Silk canopy 21 feet across, about 20 lines: the same forum post.
- Udet jumped in late June 1918 (28 or 29) from about 400 m, was caught on the rudder, and his canopy opened about 60 m up. South African Military History Society, <http://samilitaryhistory.org/vol116jm.html>
- British airmen had none in aeroplanes. On 21 March 1918 the House of Commons was told that "no parachute suitable for use from an aeroplane has yet been arrived at": <https://api.parliament.uk/historic-hansard/written-answers/1918/mar/21/parachutes>. An order of 16 September 1918 required them on single-seaters (South African Military History Society); that any reached the front before the Armistice is not shown by anything we found.

## Estimated
- Mass of man and pack 95 kg, drag of man and canopy, 0.9 s until the pack is pulled open and 1.7 s to fill. Result: about 8 m/s at the ground, and a safe jump from about 30 m in level flight. No wartime measurement was found.
- Length of the lines, the vent, the seams, and the cut of the harness. The legs are those of our officers.

## Invented for play
- That British, French and earlier German airmen can jump at all, on every level but Brutal.
- What happens on the ground. Behind your own lines you walk home. Beyond them the chance of getting back unseen is 95 % within 150 m, 70 % within 800 m, 40 % within 3 km, 20 % further on; otherwise you are a prisoner. On every level but Brutal the career goes on.
- One computer pilot in four does not get out; the others take 1 to 3 seconds. One pack in three fails.
- Both men of a two-seater always jump, the second 1.4 s later over the other side.

## Tested
`test/jump.test.mjs` (fall, fates, levels, who may jump, recorder). `node test/jump.cjs out burn` or `two` does it with the real key in a browser and photographs each part. `test/shaders.cjs` includes a jump: nothing is built in mid-flight.
Not tested: on a graphics card, with a stick or by touch, and by anyone's hand. Watching a fight again shows the jump, but the cameras stay with the aircraft. The stick has no button for it.
