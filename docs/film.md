# The opening film and the story scenes

The game plays its own films: no video files, only its own land, sky, aircraft, men, damage and sound, with a camera that has a list of shots.
`game/cinema.js` is the projector, `game/opening.js` the opening, `game/scenes.js` the story scenes, `game/flight-paths.js` the paths.

## When they play
- The opening (about 100 s, 21 shots) plays the first time anybody joins a campaign on this computer, and from the menu under "Opening film".
- An arrival scene plays when a new career starts at the first day of a campaign, a scene before each new part of it, and one at its end.
- Any key of Escape, Space or Enter, a click, or the Skip button ends a film. Skip the opening and you go straight to your orders. Skip a scene between two parts and its words are on the page that follows; watch it and that page is left out.
- "Story scenes: Leave out" under Settings turns off everything except the menu entry. They are also left out where the graphics are too slow, and under test scripts.

## What is sourced
- The words before each part are the campaign's own, unchanged. Their sources stand in `later60.js`, `later11.js`, `lafayette.js`, `douai.js`, `hawker.js` and `circus.js`.
- Places, dates, aircraft types, unit colours and the front line are the game's, with the sources given for those.

## Three days that really happened
All three are `reconstructed`: they rest on secondary accounts, with links in the campaign files. No combat report has been read.

| Scene | From the sources | Staged by us |
|---|---|---|
| **Immelmann, 18 June 1916**, end of `fa62` | An evening fight over Lens with F.E.2bs of 25 Squadron. The British credited McCubbin and Waller, the German air service blamed its own guns, his brother the gun that shot through the propeller (`SOURCES` imm, wiki, holl, eagle in `douai.js`). Aged twenty-five | The picture takes no side: the Fokker breaks up and nobody is seen to fire. Which part broke first, how many F.E.s, the bursts, and the number E.37/15, although he flew another machine that evening |
| **Hawker, 23 November 1916**, end of `sq24` | A long circling fight with Manfred von Richthofen in an Albatros D.II, always lower, with a west wind; Hawker ran for the lines and was shot in the head; Richthofen's eleventh (hawker, mvr, somme in `hawker.js`) | The size of the circle, the heights, which way they turned, and plain paint on the Albatros. The picture ends before he is hit |
| **21 April 1918**, before the part "Jagdgeschwader Richthofen" of `circus` | Richthofen in the all-red triplane followed May's Camel west, very low, over the Australian lines. Who fired is disputed (last, man, wolff in `circus.js`) | The distances and the bursts he fires. The picture ends before he is hit and shows nobody who might have done it |

They are flown over the country round our own airfields, not over Lens, Bapaume or the Somme. The first two are shown only if you live to the end of the campaign.

## What is invented (generated)
- Every man in the films. None is a real person, also not the commander who shakes your hand.
- The staging: who stands where, the chairs, the walk to the machines, the salute.
- The grave with a broken propeller for a cross. That airmen's graves were marked with propellers is generally known, but we have no source for one at these fields: UNSOURCED.
- The captions of the arrival and the end ("There is a bed free. Nobody says whose it was."). They are ours, and nobody is quoted.
- "Nobody here can teach you this" (Douai, August 1915) is ours too. 24 Squadron's caption says Bertangles, where it was; the field you see is Filescamp.
- The paint of the triplanes and D.VIIs beside yours in the Flying Circus scenes, except the copies of the two Richthofens' and Kirschstein's. German uniforms of 1915, 1916 and 1918 are those of 1917: UNSOURCED.
- The fight in the opening: 9 April 1917 is the date of its sky and front line, not a record of one real fight.
- The weather of each scene follows its month in a rough way, not the record of the day.

## Adding to them
- A new campaign gets its scenes by itself, from `parts[].text`, `field`, `base`, `type` and `mark`. To choose the pictures for a part, add `campaign/start` to `PICK` in `scenes.js`; without that it gets waiting, walking and flying.
- A new picture is an entry in `BEATS`: who is there (`begin`), what they do (`step`), and where the camera is (`view`).
- Pictures of any shot: `node test/cinema.cjs <out> <film> [set.shot:seconds]`, where film is `opening`, `jasta/arrival`, `sixty/1`, `lafayette/end` or `sixty/dead`. Timings on a real graphics card: `GPU=1 PLAY=1 node test/cinema.cjs out opening`.
- The three pieces of music are cut to the opening: change a length there and `Tools/music/compose.py` has to follow. `test/scenes.test.mjs` compares them.
