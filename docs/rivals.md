# Rivals and squadron life

The rules are in `Prototype/game/rivals.js`, the squadron book in `mess.js`. Everything is kept in the saved career. Careers saved before this go on, with an empty book.

## What happens
- **Real aces.** On made-up patrols you may meet one who was at the front in those weeks. In the missions they stay where the mission has them. Once met, they come back.
- **Strangers.** An enemy who shoots down you or a friend, or hits you hard, and gets away is remembered by the paint on his machine. At most two at a time. He gets better with every man he shoots down, and has one of four ways of fighting, which you learn by the second meeting.
- **On a patrol** a rival takes the place of two enemies and prefers to go for you. A line of text and his marker name him from 1000 m.
- **A duel** takes the third patrol's place when there is a score: two meetings with a winner, or three without. At least four flights lie between two duels with the same man. It is won when he is down or runs for home. Nobody comes with you.
- **Shot down**, a real ace is hurt and back after three flights. The second time he is out of your war. Down alive on your side, he is a prisoner. A stranger can die. **No real man dies in anything the game made up.**
- **Your squadron.** Flights, victories, and who shot an enemy off whose tail are kept. A "New pilot" gets a name from the others after two flights.

## Sourced
The dates, victories and ends of the 18 aces, each with a link in the book under "The real man". Tag: reconstructed. All but Bishop's are Wikipedia, which is a lead and not a primary source: still to be chased. Dates decide when each can be met.

## Our choice, not history
- That any of them hunted you, or fought alone against you. **No source for an arranged duel was found**, and the game says so. Notes dropped between enemies are sourced ([Legion Magazine](https://legionmagazine.com/in-days-of-yore-how-ww-i-rivals-revived-chivalry-in-war/)).
- How good each ace is, and the fighting habits of those not already in `tactics.js`.
- Strangers, their paint, and the nicknames.
- That Little and Gontermann were opposite these squadrons. The colours of Tutschek, Rumey and Ball are sourced without a date or a machine.
- In a duel an ace flies at 95 % of his skill, and against Jasta 11 at 82 %. McCudden is never met alone.
- Ball flies his Nieuport in a duel. That he kept one for flying alone is [sourced](https://en.wikipedia.org/wiki/Albert_Ball).

## Measured, 28 December 2026
A stand-in pilot flew all of this. Nobody has flown it by hand.

| | Flown | Won | Shot down or captured |
|---|---|---|---|
| Patrols without a rival (60 Squadron and Jasta 11) | 202 | 174 | 18 |
| Patrols with a rival | 69 | 56 | 10 |

Duels, won of 20 flown:

| 60 Squadron | | Jasta 11 | |
|---|---|---|---|
| Tutschek | 13 | MacLaren | 12 |
| Rumey | 12 | Mannock | 7 |
| Schäfer | 10 | Little | 6 |
| Allmenröder | 9 | Beauchamp-Proctor | 6 |
| Festner, Wolff, Lothar v. Richthofen | 7 | Bishop | 4 |
| Richthofen | 6 | Ball | 3 |
| Strangers | 7 to 12 | Strangers | 4 to 6 |

With a full-strength McCudden 0 of 16 were won, and 1 of 20 with a weakened one, so he is not offered. The Escadrille Lafayette was flown before the last change: 9 to 16 won of 16.
The 65 missions still fly. For the eight weakest the results are identical to those before this change, flight by flight.

## The three campaigns of December 2026

Flown by the same stand-in pilot (`drive()` in command.js, skill .7).

- **Immelmann (fa62) has no duels.** He won 1 of 56 against strangers and 0 of 12 against Hawker and Ball. A Fokker that turns with a Gunbus or a D.H.2 loses, and a weaker opponent (skill .15) or 700 m of height made no difference. Rivals are still met on patrols and missions, with friends about.
- **24 Squadron**: Fokkers are beaten easily (37 of 40 strangers, 24 of 24 aces). Against the Albatros D.II, strangers were beaten 7 of 32 times, on two of the four days tried never. With `duels: { albatros_d2: .8 }` it is 14 of 64, Richthofen 7 of 24, Boelcke 2 of 8. Which kind of pilot he is matters more than the day: 4 of 24 (comes straight at you) to 10 of 24.
- **The Flying Circus**: strangers 32 of 48, Beauchamp-Proctor 10 of 18, MacLaren 5 of 18. Left as it was.
- **Patrols**: 24 Squadron won 119 of 150 and was killed 10 times, the Circus 61 of 72 and 7 times. Immelmann's killed him 29 times in 90, so the enemy there now flies in twos and threes (`few`): killed 31 times in 144, and the hardest historical missions of that campaign are as hard.
