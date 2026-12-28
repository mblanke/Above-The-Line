# Life on the ground: what is sourced and what is not

`Prototype/game/towns.js` decides how badly each house is hit (`harm`), `ruins.js` draws it. `traffic.js` is the timetable of everything on the roads and railways, `rolling.js` the shapes, `columns.js` draws them and lets them be shot at. Tags as in `.claude/rules/history.md`.
Wikipedia is a lead, not a source: rows marked *lead* still need the book it cites.

| In the game | Fact | Tag | source_ref |
|---|---|---|---|
| Arras worst round the squares and town hall | The Germans shelled the centre heavily in October 1914; town hall and belfry destroyed, cathedral a complete ruin | documented | Kennedy, *Ypres to Verdun* (1921), Gutenberg 57144 |
| About a quarter of the houses in Arras beyond repair, another fifth with the roof broken open | "more than half the houses are damaged beyond possibility of reconstruction" by the end of the war, which includes the shelling of 1918. Outer districts less damaged. The share for April 1917 is **our estimate** | reconstructed | Kennedy, same |
| People, movement and half-ruined old houses in Arras in early 1917 | Old houses in rubble, people living in cellars | documented | Gibbs, *From Bapaume to Passchendaele* (1918), Gutenberg 35403 |
| Villages between the old and new German lines south of Arras are heaps | "towns and villages were demolished" in the withdrawal of March 1917 (Operation Alberich) | reconstructed, *lead* | Watson 2015 p. 328 and Boff 2018 pp. 149-150, via Wikipedia, Operation Alberich |
| Which villages those are | Those lying between the two lines, by position. Not checked one by one | generated | UNSOURCED |
| Villages beside the line nearly gone | Villages round Vimy "reduced to signboards" by 1918 | reconstructed | Kennedy, same (seen in 1918, so later than the game) |
| Columns keep to the real roads, trains to the real railways | Surveyed courses, IGN BD TOPO (`lines.js`) | documented | IGN BD TOPO, Licence Ouverte 2.0 |
| Lorries in convoy about 23 m apart at 16 km/h | "about 25 yards" apart, not above 10 mph | documented | *The Motor-Bus in War*, Gutenberg 46283 |
| London buses carrying troops, painted dull green-grey | Buses of the London General company served in France in service grey-green | documented | same |
| Heavy railway traffic west of Arras | The neighbourhood was served by two single lines, and much new railway was built for the battle | documented | Haig's despatch, London Gazette 30462 |
| Engines shut off steam when an aircraft is near | German trains cut their steam when they heard aircraft. Used for both sides; the British half is **our guess** | documented (German) | Bott, *Cavalry of the Clouds*, Gutenberg 31211 |
| Columns stop and men leave the road under attack | German transport hid under trees or stood still when aircraft came | reconstructed | Bott, same. The scattering itself is UNSOURCED |

## Invented by rule
- Where every column and train is, and when. No march table was used.
- What a column is made of, the 75 seconds it stays down, the space between horse-drawn wagons, and marching at 4.9 km/h.
- What each train carries, its length, its speed (about 28 km/h) and its timetable.
- The number of hits that stops a wagon, a lorry or an engine.
- Shapes and sizes of wagons, guns, lorries, engines and trucks: usual types of the time, not measured from drawings. Both engines share one shape; German green with red-brown wheels and British grey are our choice, not taken from a source.
- The state of every single house. The footprints are real; the damage is not a record of any house.
- What the houses look like: brick, limewash, tile and slate, windows and shutters, in the manner of the region.
- The shelled plots between the houses.

## Known to be wrong
- The houses include some rebuilding of the 1920s, so a village may be ruined in its 1930 plan and not its 1914 one.
- After 9 April the fighting moved east, and villages such as Monchy-le-Preux were destroyed within days. The game keeps the state of 8 April all month.
- Lens is shown lightly damaged. It was a German strongpoint under fire for two years, so this is probably too kind.
- Troops moved mostly at night and in the early morning (Bott). The game has the same traffic at every hour, so the roads are too busy by day.
- The Arras to Achiet line has no trains. The Germans wrecked it as they withdrew; when it reopened is UNSOURCED.
- The railway is drawn with two tracks everywhere, though Haig's despatch speaks of single lines.
- Railway banks have no bridges or crossings: a road runs into the bank.
- At the end of its run a train turns round on the spot when nobody has reason to look: the engine appears at the other end.
- West of Hénin-Liétard we drew a short curve where the surveyed line ran into a junction and back.
