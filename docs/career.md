# The career

Four careers: 60 Squadron (21 missions) and Jasta 11 (25), April 1917 to 1918, and the Escadrille Lafayette (19), May 1916 to December 1917, see `docs/lafayette.md`, and the Flying Circus (22), March to August 1918, see `docs/circus.md`. You can start in any part, as a new pilot,
a flight leader, or in command from the second part on.

| Post | What you decide |
|---|---|
| New pilot | Nothing. Follow the leader |
| Flight leader | Which men fly with you, the height, how freely they may attack |
| In command | All of that, a second flight, who rests, and whether you go yourself |

## Your pilot's name
A campaign begins with "Who are you?". The game then uses rank and family name in the orders, the squadron book, medal scenes, the report in the newspaper, the story scenes, the mess, replays and the last page. Each campaign keeps its own pilot. The name can be changed at any time under "Your pilot", and a career begun without one is asked once. When a pilot is killed ("One life"), the next one gets a name of his own. Someone who has the name of a real man in the campaign flies beside him, and the page says so.

## Planning your own missions
Once you command, "Plan the flight" on the order opens a map (`game/planning.js` has the rules, `game/planmap.js` the screen).
- On a historical day the target, the hour and the enemy are given. The way there, the height and the men are yours. Days with a script of their own (21 April 1918) and duels are flown as before.
- "Plan one yourself" offers five targets. One of them is what Wing asks for. You also choose the hour.
- The plan on the table when you sit down can be flown as it is: "Take off now".

What the plan decides, all of it our own rules (source_ref: UNSOURCED):
| You choose | What it does |
|---|---|
| The way | Each enemy patrol keeps to its own piece of sky and to two of the four hours. One that lies within 2.5 km of your way is there. Reports miss one of three and are up to 1.5 km off |
| The last leg | Out of the sun: they see you from 1.6 km instead of 2.6 km. Into the sun: from 2.9 km |
| The hour | Which patrols are up, where the sun stands, and the light: pictures taken early or in the evening bring nothing |
| The height | As before: 450 m lower or higher. High up the batteries shoot better |
| Passing batteries | On a flight you planned, a battery close by shoots better and a far one worse |
| A long way over their side | More than 95 seconds before the target, and a pair waits for you |
| The same way at the same hour as last time | A pair waits for you |
| A detour | You have petrol for 11 minutes |

After the flight the game says how the plan held up. A success helps the next two plans: pictures or a look give exact reports, a burned balloon makes batteries shoot badly, a stopped two-seater means nobody waits for you, and a won fight or an attack on the trenches keeps one patrol at home. What Wing asked for counts double for your standing, and failing at it costs.

## The ladder
Every campaign has its own ladder of real ranks and posts, in `Prototype/game/ranks.js`. A step takes 2 to 6 flights and 1 to 3 successes since the step before. A success is a job done or a confirmed victory. Patrols count, but nobody needs them.

| Campaign | From the bottom up |
|---|---|
| 60 Squadron | Sergeant, Flight Sergeant, Second Lieutenant, Lieutenant, Captain (leads a flight), deputy to the Major, Major (has the squadron), Lieutenant-Colonel |
| 24 Squadron | Sergeant, Flight Sergeant, Second Lieutenant, Lieutenant, Captain (leads a flight), leading the squadron in the air, Major |
| Jasta 11 | Unteroffizier, Vizefeldwebel, Offizierstellvertreter, Leutnant, wingman to the Rittmeister, leader of a Kette, Oberleutnant, leader of the Staffel, Hauptmann |
| Flying Circus | The same without Offizierstellvertreter |
| Immelmann | Unteroffizier, Vizefeldwebel, Leutnant, a Fokker of your own, leading the Fokkers, Oberleutnant, in charge of the Fokkers, Hauptmann |
| Lafayette | Caporal, Sergent, Adjudant (leads a patrol), Adjudant-chef, Sous-lieutenant (leads in the air), Lieutenant, Capitaine |

A pilot who does well is promoted in these missions (`TELL=1 node --test test/ranks.test.mjs`): 60 Squadron 2, 4, 6, 9, 12, 16, 19 of 21. 24 Squadron 2, 4, 6, 9, 11, 15 of 17. Jasta 11 2, 4, 6, 8, 11, 14, 17, 22 of 25. Flying Circus 2, 4, 6, 9, 12, 15, 19 of 22. Immelmann 2, 5, 8, 11, 15, 18, 20 of 21. Lafayette 2, 5, 8, 12, 14, 17 of 19.

**Faster than history.** Nobody rose from sergeant to major in twenty flights. What we checked:
- James McCudden: Flight Sergeant 23 January 1916, commissioned from 1 January 1917, Major in April 1918 (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/James_McCudden)).
- Alan Wilkinson of 24 Squadron: flight commander and temporary Captain 22 February 1916, temporary Major with 23 Squadron 10 May 1917 (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/Alan_Wilkinson_(RAF_officer))).
- Oswald Boelcke: Hauptmann 21 May 1916, the youngest in the army (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/Oswald_Boelcke)).
- Sebastian Festner of Jasta 11 was a Vizefeldwebel (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/Sebastian_Festner)). Wilhelm Reinhard led Jasta 11 for a time as Oberleutnant (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/Jasta_11)).
- Raoul Lufbery: Adjudant after five victories, by 12 October 1916 (reconstructed, [Wikipedia](https://en.wikipedia.org/wiki/Raoul_Lufbery)).
- source_ref: UNSOURCED for the rest: how the badges of the new ranks looked, and that a Lieutenant-Colonel, a second Major or a second Capitaine would have gone on flying with his old squadron. The game calls that last part its own addition.

The scenes show sergeants in the plain tunic of the men. Their stripes, the Major's crown and the German shoulder straps of each rank are not drawn yet. An Adjudant-chef wears the stripe of an Adjudant.

Careers saved before the ladder keep their rank, and what they have done beyond it counts towards the next.

The post falls vacant on 5 August 1917 for 60 Squadron and 14 May 1917 for Jasta 11. In the Escadrille Lafayette, Captain Thenault keeps the command and you lead in the air from 26 June 1917.

## Patrols, as many as you like
- On every briefing you choose: the mission of that day, or one of three patrols the game makes up. New ones come after every flight. The rules are in `patrols.js`.
- A patrol counts for flights, victories, rank, medals and tiredness. It never moves the date. After the last mission, "Keep flying patrols" goes on.
- Patrols are invented, and the briefing says so. They have no sources, except for the enemy aces in them ([rivals.md](rivals.md)). No real man dies in one: he is hurt and rests.
- Promotions follow the ladder above. Command also waits for the date the post is free (`war.vacancy`).
- Shot down or captured, you keep your rank and everything earned, and may fly the same day again. "Your pilot" has the old rule: one life, a new pilot starts.
- Careers saved before this go on as they were. Pilots who died under the old rule stay dead.

## How command works
- Men get tired. After three flights without a rest they fly worse. A day down takes off two flights. Men who live get better.
- The dead stay dead. Gaps are filled by "New pilot 1", "New pilot 2" and so on: we don't invent names.
- The second flight, and your own flight when you stay down, are really flown by the computer with the same aircraft, guns and pilots,
  in the background. It takes a second or two. The result is the same if you reload.
- Wing (Headquarters on the German side) asks for something each day. Doing it helps your name.
- British squadron commanders were discouraged from crossing the lines (source_ref: UNSOURCED, to be chased). In the game, every third mission you fly in command costs you a little.

## Sourced
Dates, places, claims and losses in each mission's "What happened that day", with links in the game. Each mission carries a tag:
documented, reconstructed or generated. Most links are secondary (squadron history, Wikipedia, The Aerodrome), not the original records.

## Our choice, not history
- How good each man is, how many enemies there were unless the text says so, and most wingmen on most days.
- The thresholds for medals and promotions. Yours is not a career anyone had: the real commanders of those months are named in the texts.
- The front line follows the date of the flight (`docs/front.md`). Fields and trees stay those of April in every season.
- Three missions happened off our map and say so: `third`, `triplanes`, `fokker`.
- The D.H.5 and D.H.9 fly themselves (`game/later-types.js`). Which other types were in the air on those two days is our guess.
- An enemy is 30 % less skilled when a deputy leads in your place (`DEPUTY` in `command.js`).
- Losses are heavier than in the real war. The computer's pilots fight to the end more often than real ones did.

## Measured, 27 December 2026
- Made-up patrols: 280 flown by a stand-in pilot over all three campaigns, 241 won, shot down or captured in 27, none stuck. Hardest: the balloon and the two-seaters over the German side (13 of 20 each). Nobody has flown them by hand.
With the new handling and battle damage in the game, a stand-in pilot flew every mission 8 times. Every mission can be won; the hardest were won 1 time in 8 (`major`, `cagnicourt`, `crack`, `oppy`).
In 36 flights, 60 Squadron's second flight did its job 34 times and lost 16 of 144 men.
Nobody has flown these missions by hand yet.
