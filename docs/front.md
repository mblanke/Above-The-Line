# The front line: what is sourced and what is not

## The line follows the date
`Prototype/game/artois.js` holds seven front lines near Arras and `when.js` the first day of each. The line is chosen when the page loads. When the next
orders of a campaign belong to another line, the page loads again and comes back to those orders. The next visit starts on the line that was flown last.

| Line | From | What decides it | Tag | source_ref |
|---|---|---|---|---|
| `1915` | start | Loos, Hulluch and Souchez German until the attacks of 25 September 1915 | reconstructed, *lead* | Wikipedia, Battle of Loos and Third Battle of Artois (citing Doughty, Greenhalgh) |
| `1916` | 26 September 1915 | Loos and Souchez Allied; Hulluch and Hill 70 German | reconstructed, *lead* | same |
| `1916`, south of Arras | | Beaurains, Monchy-au-Bois and Gommecourt German until February and March 1917 | documented | Haig's despatch, London Gazette 30140 |
| `april` | 18 March 1917 | British at Saint-Léger and Beaurains on 19 March; the new German line joins the old one at Tilloy | documented | same |
| `after` | 12 April 1917 | Monchy taken on 11 April, Wancourt and Héninel on the 12th, Vimy, Willerval and Bailleul on the 13th, Liévin by the evening of the 14th. General line of 14 April: 1,000 yards east of Bailleul, down to a point opposite Fontaine | documented | Haig's despatch, London Gazette 30462 |
| `summer` | 4 May 1917 | Gavrelle 23 April, Guémappe 24 April, Arleux 28 April, Rœux 13 to 14 May, Bullecourt 17 May, Avion 28 June, Hill 70 15 August. Fresnoy lost again on 8 May, Chérisy given up on 3 May | documented | same |
| `spring18` | 23 March 1918 | Monchy given up on 22 March, Hénin and Neuville-Vitasse lost on 28 March, Feuchy held, Ayette retaken on 2 April | reconstructed | Conan Doyle, *The British Campaign in France and Flanders, January to July 1918*, Gutenberg 65046 |
| `autumn18` | 26 August 1918 | The line of 26 September: Havrincourt, Mœuvres, the west side of the Canal du Nord, the Sensée floods at Écourt-Saint-Quentin. Plouvain British by the end of August | documented | Haig's despatch, London Gazette 31111 |

The despatches name villages, not trenches. Between those villages every line is **drawn by eye**, good to a few hundred metres at best, and no trench map
was used. The scans were read through a text extract, so the wording should be checked against the page before it is quoted.

Estimated, or known to be wrong (`source_ref: UNSOURCED`):
- Which side held the villages that the table does not name, above all Agny, Wailly, Ficheux, Ransart, Berles and Bienvillers before 1917, and Mercatel,
  Boyelles, Moyenneville and Bucquoy in 1918. They come from general knowledge of the front.
- Each line stands still between its dates. Hill 70 and Avion are British from 4 May 1917, up to three months early. On 26 August to 25 September 1918 the
  line is already that of 26 September.
- The ground won and kept at Cambrai in November and December 1917 is missing. It lies in the south-east corner of the map.
- How torn the ground is along each line, how ruined each village is, and Lens falling to pieces from 1917 to 1918 are guesses.
- The old line of 1916 keeps its craters and four of its trenches after the armies have moved on. Older traces of the other lines show only in ruined villages.
- The Hindenburg Line and the other named rear lines are there from 18 March 1917 on. No rear lines are drawn before that.
- Jasta 11 lives at Roucourt from the line of `after` to that of `summer`, and at La Brayelle before. The month is sourced in the campaign, the day is not.
  All three airfields are drawn on every line; whether each was in use in 1915 has not been looked up.
- "Famous fights", night raids, lessons and quick fights are flown over whichever line is loaded.

Test: `node --test test/fronts.test.mjs` checks for each line who holds which village, that guns stand on their own side, and that every mission of that time
starts in reach of its goal. `node test/lines-flow.cjs <outdir>` plays the change of line in the browser. `test/campaign.test.mjs` flies each mission over
the line of its own day. To see one line: `#arras-1916` behind the address, or `ATL_FRONT=arras-1916` for a test.

Missions moved because the true line had gone past their old places: `roeux`, `howard`, `major`, `switch`, `douai`, `hendecourt`, `third`, `croisilles`,
`inchy` and `canal` of 60 Squadron, `oppy`, `arleux` and `guemappe` of Jasta 11. The balloon of `clark` stands 600 m further back.

## Guns, flak and balloons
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
- The trenches are typical, not traced from the 1917 maps (task 9).
- It snowed on 9 April. The game's Easter Monday has no snow.
