# Two-seaters

Fly the aeroplane, work the rear gun, drop bombs, take photographs. Menu: **Two-seaters**, six flights. Bristol and 1½ Strutter are also in the quick fight.

| Key | What it does |
|---|---|
| M | Change places: take the rear gun, or fly again. The other man does the other job |
| Y | Look straight down, through the bombsight or the camera |
| N | Let a bomb go, or take a picture |
| at the gun | Arrows, mouse or stick swing it, Space or the trigger fires, W A S D tell the pilot where to go |

Files in `Prototype/game`: `gunseat.js` (gun, crew), `stores.js` (bombs, camera), `twoseat.js` (the six flights), `seatview.js` (all drawing).
Check: `node --test test/twoseat.test.mjs`. Pictures: `node test/twoseat.cjs out [names]`.

## The flights

| Flight | Aircraft | Tag | Rests on |
|---|---|---|---|
| The ridge on glass | B.E.2c | generated | [RCAF on Vimy](https://www.canada.ca/en/department-national-defence/maple-leaf/rcaf/2019/04/air-power-and-the-battle-for-vimy-ridge.html) for how the work was done |
| Six of 59 Squadron, 13 April 1917 | R.E.8 | reconstructed | [Bloody April Revisited, BJMH](https://bjmh.gold.ac.uk/index.php/bjmh/article/download/790/912/1013) |
| The yard at Hénin-Liétard, 13 April 1917 | F.E.2b | reconstructed | the same |
| A visit to La Brayelle, night of 5 April 1917 | F.E.2b | reconstructed | [100 Squadron](https://en.wikipedia.org/wiki/No._100_Squadron_RAF), which quotes FlyPast of April 2007 |
| Fly her like a scout | Bristol F.2A | generated | [HistoryNet](https://www.historynet.com/the-fighter-built-for-two/) for the lesson of 5 April |
| Counting the English guns | D.F.W. C.V | generated | [D.F.W. C.V](https://en.wikipedia.org/wiki/DFW_C.V) |

Where sources disagree:
- **Hénin-Liétard**: the journal says 25 Squadron lost F.E.2ds, other accounts say F.E.2bs. You fly a 2b, because that is the model we have.
- **La Brayelle**: rests on Wikipedia quoting a magazine; another site gives other numbers. Still to be chased to the squadron record book in the National Archives.

## Estimated, not sourced
- Six Lewis drums, four Parabellum belts; 4.5 seconds to change a drum, 7 to change a belt.
- 18 plates in the camera. The lens (10 inch) and the plate (4 by 5 inch) are [sourced](https://bookdome.com/arts/Airplane-Photography/General-Characteristics-Of-Hand-Operated-Cameras.html) for the early British cameras; the Germans get the same.
- How many bombs each machine carries, their drag and how far they do harm.
- The bombsight. A real one of 1917 was set by hand for height and wind. Ours works out the place of impact by itself, on purpose.
- Every course, height, escort and number of enemies. The enemy arrives when part of the work is done, so that you meet him.

## Made easier on purpose
- The gun slows down and helps a little near a target when handling is Assisted.
- The gun will not fire into your own tail, wings, propeller or pilot. Real ones could.
- The other man flies by himself, follows the course and swings her when somebody sits behind.
- You must hit two or three targets yourself; the others in the formation bomb too.
