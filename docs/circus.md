# The Flying Circus

The fourth campaign: Jagdgeschwader I, 22 missions, 13 March to 10 August 1918, in five parts. You fly the Fokker Dr.I for 17 missions and
the D.VII for the last five. The code is in `Prototype/game/circus.js`. No new aircraft were needed.

## Moved
**None of it happened over Arras.** The Geschwader flew over the Somme, then on the Aisne and the Marne. Since 28 December 2026 the 15 missions
that belong to the Somme are flown there, over the line of spring or of August 1918: see `docs/somme.md`. The other seven lie off both maps and are
still flown over the Arras ground, with the front line of Arras on the date of the flight (`docs/front.md`); their briefings name the real place. Distances from the lines are ours.

## 21 April 1918
You fly beside Richthofen. About 40 seconds after the fight begins a Camel runs for home and he follows it, over the lines and down to about
200 metres above the ground, where he is hit from below. Nothing you do changes that, and nobody is credited: who fired is still disputed.
- He really was lower than this, and really followed May out of a fight. The timing and distances are ours.
- If you go home before it happens, he is lost all the same. If he is shot down on an earlier day, he walks home.
- "The last flight" under Famous fights is the same day, flown as Richthofen himself.

## Sourced
Dates, places, times, claims and losses are under "What happened that day" in each mission, with links in the game (`SOURCES`). They rest on
victory lists, on Bodenschatz (the adjutant, *Jagd in Flanderns Himmel*, as translated at meettheredbaron.com), on Udet's memoirs, on
Richthofen's own reports as quoted there, and on Wikipedia and The Aerodrome. Those last two are leads, not primary sources. Three missions
(18, 24 and 25 March) are `documented`: they rest on the adjutant's diary or on Richthofen's own report, read in translation. The other 19
are `reconstructed`.
- Paint with a source: Richthofen's partly red 477/17 and the all-red 425/17, Weiß's white triplane, Kirschstein's black and white stripes,
  Löwenhardt's yellow D.VII. The exact patterns are ours.

## Where sources disagree
- The day Lothar von Richthofen crashed: 13 March in his own biography, 18 March in Wikipedia's article on the triplane. We use 13 March.
- Who the 67th, 69th and 78th victims were.
- The date of Udet's first flight with Jasta 11, and the day he went on leave.
- Who killed Richthofen: Brown was credited, a machine gunner on the ground is thought more likely.

## Our choice or estimate
- Who flew beside whom unless the text says so, how many enemies there were, and every pilot's skill.
- The British pilots named in the 21 April fight besides May and Brown: general knowledge, `source_ref: UNSOURCED`.
- Briefings are written by us in the voice of the Staffel. Small touches such as the English jam at Léchelle are invented.
- Your promotions, and the command of the Staffel after Weiß's death.
- The F.K.8, Breguet 14, SPAD XIII and Nieuport 28 are real types in the game (`game/later-types.js`, figures in `fm-types.md`). Nothing stands in for another aircraft here any more.
- The newspaper uses real German papers of 1918, listed with links in `Prototype/game/earlynews.js`. We read the libraries’ machine reading, or a summary of it, not the pages. Numbers of victories are the army report’s own.

## Tests
`node --test test/circus.test.mjs` (people, paint, sources, 21 April), `WAR=circus node test/campaign.test.mjs` (every mission flown),
`node test/circus.cjs out` (pictures). Nobody has flown it by hand yet, and it has not been run on the 4090.
