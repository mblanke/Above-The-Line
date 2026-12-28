# The career

Four careers: 60 Squadron (21 missions) and Jasta 11 (25), April 1917 to 1918, and the Escadrille Lafayette (19), May 1916 to December 1917, see `docs/lafayette.md`, and the Flying Circus (22), March to August 1918, see `docs/circus.md`. You can start in any part, as a new pilot,
a flight leader, or in command from the second part on.

| Post | How you get it | What you decide |
|---|---|---|
| New pilot | You start here | Nothing. Follow the leader |
| Flight leader | Flights, victories and a good name | Which men fly with you, the height, how freely they may attack |
| In command | 10 flights and 5 victories, once the post falls vacant | All of that, a second flight, who rests, and whether you go yourself |

The post falls vacant on 5 August 1917 for 60 Squadron and 14 May 1917 for Jasta 11. In the Escadrille Lafayette, Captain Thenault keeps the command and you lead in the air from 26 June 1917.

## Patrols, as many as you like
- On every briefing you choose: the mission of that day, or one of three patrols the game makes up. New ones come after every flight. The rules are in `patrols.js`.
- A patrol counts for flights, victories, rank, medals and tiredness. It never moves the date. After the last mission, "Keep flying patrols" goes on.
- Patrols are invented, and the briefing says so. They have no sources, except for the enemy aces in them ([rivals.md](rivals.md)). No real man dies in one: he is hurt and rests.
- Promotions take 3 flights; 6 flights and 3 victories; 10 flights and 5 victories. The screens say what is missing. Command also waits for the date the post is free (`war.vacancy`).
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
- The ground, the trenches and the front line stay those of April 1917, also in 1918.
- Three missions happened off our map and say so: `third`, `triplanes`, `fokker`.
- Stand-ins: Sopwith Strutters, Bristols and S.E.5as for the D.H.5, Bristols for the D.H.9.
- An enemy is 30 % less skilled when a deputy leads in your place (`DEPUTY` in `command.js`).
- Losses are heavier than in the real war. The computer's pilots fight to the end more often than real ones did.

## Measured, 27 December 2026
- Made-up patrols: 280 flown by a stand-in pilot over all three campaigns, 241 won, shot down or captured in 27, none stuck. Hardest: the balloon and the two-seaters over the German side (13 of 20 each). Nobody has flown them by hand.
With the new handling and battle damage in the game, a stand-in pilot flew every mission 8 times. Every mission can be won; the hardest were won 1 time in 8 (`major`, `cagnicourt`, `crack`, `oppy`).
In 36 flights, 60 Squadron's second flight did its job 34 times and lost 16 of 144 men.
Nobody has flown these missions by hand yet.
