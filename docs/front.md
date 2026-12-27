# The front line: what is sourced and what is not

`Prototype/game/batteries.js` decides where guns stand and when they fire, `flak.js` what the ground throws at aircraft, `warfront.js` how it looks.
Test: `node --test test/warfront.test.mjs`. Pictures: `node test/views.cjs <outdir> test/front.json` (with `GROUND=1`, the finest ground).

Tags as in `.claude/rules/history.md`. Wikipedia is a lead, not a source: rows marked *lead* still need the book it cites.

| In the game | Fact | Tag | source_ref |
|---|---|---|---|
| Shells per second for each day of April | 2,689,000 shells before the attack, on 39 km of front. Bombardment from 20 March on Vimy, from 4 April elsewhere | reconstructed, *lead* | Wynne p. 173 and Nicholls, both via Wikipedia, Battle of Arras (1917) |
| Heaviest fire on 9 April, moving forward 91 m every three minutes | Creeping barrage, 100 yards every three minutes. Zero hour 05:30 | reconstructed, *lead* | Nicholson and Cook, via Wikipedia, Battle of Vimy Ridge |
| "Ribbon" of flashes on 9 April | "long ribbon of incandescent light" | documented | Bishop, *Winged Warfare* (1918), Gutenberg 75637. He was in 60 Squadron |
| Water in the shell holes | "glistening water" in the shell holes | documented | Bishop, same |
| German flak bursts black | Black smoke | documented | Bishop, same |
| British flak bursts white | Unchanged from the earlier version of the game | generated | UNSOURCED |
| Turning throws the gunners off | Pilots dodged the bursts by turning | documented | Bott, *Cavalry of the Clouds*, Gutenberg 31211 |
| Batteries of four anti-aircraft guns, reaching 5.8 km | British 13-pounder battery | reconstructed | longlongtrail.co.uk, 13-pounder anti-aircraft battery |
| Flaming onions: ten balls of fire, near balloons | "about ten balls of fire", too fast to dodge | documented | Bishop, same; Scott, *Sixty Squadron R.A.F.*, Gutenberg 47416 |
| Their reach, about 1,500 m | 5,000 feet | reconstructed, *lead* | Wikipedia, Flaming onion |
| Balloons at 620 to 1,000 m above the ground | 800 to 3,000 feet (Bishop); 2,500 to 3,000 feet (Scott); 1,000 to 1,500 m (WFA). The game takes the lower range | reconstructed | Bishop; Scott; Western Front Association, Observation Balloons on the Western Front |
| Balloons about 5 km behind the line | About three miles | reconstructed | Western Front Association, same |
| Two observers jump when it burns | Two men came down by parachute | documented | Bishop, same |
| Machine guns firing up from the trenches | Heavy fire from the ground at low height | documented | Scott, same |
| Trenches with bays and traverses | Bays 12 to 18 feet, traverses 9 by 9 feet | documented | J. S. Smith, *Trench Warfare* (1917), Gutenberg 61519. **Drawn about twice that size**, the least half-metre ground can show |

## Invented by rule
- The place of every battery, flak post, balloon, wagon and man. None is a recorded position.
- How the shells are shared between days, and between the British and the Germans (about 40 %); fire outside the attack front; the heavier days late in April.
- Flak accuracy and damage. Measured with a stand-in: flying straight for three hours is hit 20 times, turning constantly once.
- The look and size of each kind of burst.

## Difficulty
Every mission flown 20 times by the stand-in pilot, with this work and without it, on main at 82a938a: 278 wins of 460, against 291. That is within chance. The balloon attack of 8 April (`gasbag`) is truly harder: 8 of 20 against 15, and on the version before 14 of 44 against 25.

## Known to be wrong
- The front line does not move. After 9 April the British were up to several kilometres further east, so later missions are flown over the line of 8 April.
- The trenches are typical, not traced from the 1917 maps (task 9).
- It snowed on 9 April. The game's Easter Monday has no snow.
