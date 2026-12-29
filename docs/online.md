# Flying with a friend

Two people, each with the Windows app, in one fight: together against the computer's pilots, or against each other. On the menu: Fly now > Fly with a friend.

## How it goes
1. One opens a fight and gets a code of four groups of five letters and numbers.
2. The other types it in. The two computers talk straight to each other. There is no server, no account and no cost.
3. Both choose a machine. The one who opened it sets the fight and starts it, and can start it again as often as you like.

## The parts
| File | What it does |
|---|---|
| `App/shell/code.cjs` | Writes and reads the code |
| `App/shell/router.cjs` | Asks the router (UPnP) to let UDP in on one port, and takes that back |
| `App/shell/wire.cjs` | The encrypted line |
| `App/shell/friend.cjs` | What the page may ask of the line |
| `Prototype/game/friendly.js` | What the two games say to each other, and the checks on everything that arrives |
| `Prototype/game/shared.js` | One fight flown by two games |
| `Prototype/game/friend.js`, `friend.css` | The page |

## Who decides what
- Each game flies its own player. The host's game also flies everybody else.
- All others are shown where their own game says, 30 times a second, carried on by speed and turn to make up for the delay.
- Whoever fires decides whether it hit, by what was on their own screen. Whoever is hit works out the damage.
- The host's game says when it is over.
- It is built for two people who trust each other. A changed game could cheat in a duel. It cannot do harm outside the fight.

## Safety
- Nothing listens, and the router is not touched, until a player presses Open a fight. The way in is shut on Stop, on Hang up and on quitting. If the computer loses power it runs out by itself, on routers that allow a time limit.
- The code holds the internet address, the port and a secret of 40 bits. The key made from it is stretched with scrypt; each meeting has fresh X25519 keys, and every packet is sealed with AES-256-GCM. A stranger who finds the port gets no answer.
- Whoever has the code can join, and can read the address in it. So it should go only to the friend.
- Every number from the other game is checked before it is used. Names are cut to 24 characters and shown as plain text.
- The two exchange the names they typed, their machines and the flying. Nothing else is sent, and nothing goes to anybody else.
- `PROTOCOL` in `friendly.js` must go up when the words, the packets or the way a fight is laid out change. If it is forgotten, a sum over the opening positions still stops two versions from flying together.

## Rules chosen for play (not history)
Hits in a duel count as on any other aircraft, not the forgiving third a player normally gets. Rounds may pass a little wide. Empty guns are filled after 20 seconds. No parachutes. The difficulty level of either player does not count. A pause stops both.

## Measured
Stand-in pilots, two games in one process, a pretend line (`node --test test/shared.test.mjs`):

| Line | Delay one way | Lost packets | How far the friend is shown from the truth: half the time under, 99 % under |
|---|---|---|---|
| home | 2 to 3 ms | none | 0.02 m, 0.05 m |
| town | 20 to 26 ms | 0.5 % | 0.03 m, 0.05 m |
| ocean | 75 to 95 ms | 2 % | 0.04 m, 0.21 m |
| awful | 150 to 240 ms | 15 % | 0.12 m, 0.43 m |

People move the stick more sharply than the stand-ins, so expect more than this. Data: about 2 kB a second from the guest and 2 to 6 kB from the host with three enemies.

## Not tested
- A real internet connection, a real router and the question Windows' firewall asks. The router test uses a pretend one.
- Two people flying.
- Speed on the RTX 4090.

## When it cannot connect
- Some routers have UPnP switched off, and some providers share one address among many homes. The page says which it is. If the friend opens the fight instead, it usually works, because only one of the two needs to be reachable.
- If neither can be reached, one of them can open UDP port 24917 by hand and type their own address, or both can join the same private network.
- A meeting server would fix most of what is left. That is an outside service, so it is not built.
