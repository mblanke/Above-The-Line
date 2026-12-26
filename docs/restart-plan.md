> **Old plan, for an Unreal version that was dropped on 26 December 2026.** Useful for history and long-term design only. Current work: `docs/tasks.md`.

# Restart plan

24 December 2026. This file sets the order of work; `tasks.md` breaks it into steps. `build-plan.md` is the long-term design.

## Where we are
- September produced a design and a scaffold. No game code, no repo on GitHub, no aircraft.
- Now: a Sopwith Camel that passes its gate, and a playable browser duel against an Albatros (`Prototype/`).
  The prototype already tries out M1 to M3 cheaply. Unreal copies what works.

## The change in approach
September planned by phase: terrain for months, then flight, then AI, then art. Nothing was fun
until year two. From now on every milestone ends in something you can fly, and nothing new gets
designed until the current one is done.

| # | You can... | Done when | Where |
|---|---|---|---|
| M0 | Fly a Camel headless | `validate.py all` and `pytest Tools` pass. **Done 24 Dec** | anywhere |
| M1 | Fly it yourself in Unreal, with a stick | 20 min flight, no crash; in-engine speed within 1 % of headless; 60 fps | MacBook |
| M2 | Fight one Albatros | It gets on a novice's tail unaided, and loses to you when you fly well; guns and jams work | MacBook |
| M3 | Tear the wings off | Over-g and over-speed break the right part, with warning sounds; limits are sourced | Kronos, Mac |
| M4 | Do it over Ypres in 1917 | 30 x 30 km real terrain, no modern feature visible, 60 fps | Mac, Kronos |
| M5 | See one aircraft look epic | One hero Camel: translucent linen, real rigging, spinning rotary. Judged from a 60 s capture | Kronos |
| M6 | Live one month at the front | 10 to 15 missions in April 1917 with 60 Squadron, in Nieuports, losses, one medal and one promotion | both |

M6 is the vertical slice. Playable Bishop and Richthofen careers, wing command, other nations and 19 more aircraft wait
until it is good. **Go/no-go after M2**: if fighting one Albatros is not fun, more content won't fix it.

## Who does what
| Work | Model |
|---|---|
| Code, flight model, AI, editor work | Opus 5.6 (`claude-opus-5-6`), session default |
| Art direction, history, career design | Fable 5.2 (`claude-fable-5-2`), via the agents |

You do three things no model can: fly it and say what feels wrong, judge the look, and hold scope.

## Engine choice
Unreal 5.8. NVIDIA lists an NvRTX branch for 5.8, and 5.8 ships Epic's MCP server, so Claude can work
in the editor directly. 5.9 came out on 10 December, but no NvRTX 5.9 branch was listed on 24 December.
M1 to M3 use the launcher build of 5.8 on the MacBook: Epic supports Nanite there from M2 chips on, in beta.
Switch at M5, when the picture matters.

## Known gaps
- Damping, stability and inertia in the Camel are estimates (`EST` in the XML). Speed, climb and engine
  power match published figures. Handling is unproven until you fly it. Stall is not gated yet.
- Mason's Camel figures are used. King's are slower (104.5 mph and 11 min 45 s at 10,000 ft).
  Both were read through flyingmachines.ru, not the books.
- Structural limits and squadron dates are all UNSOURCED. The tools reject the squadron rows.
- The prototype's Albatros, breaking loads and bullet damage are estimates, and so are most of its ground heights (`Data/terrain/README.md`).
- `Models/` holds 182 aircraft at game-placeholder quality: true to published size, but outlines, tails and paint are largely
  from general knowledge, not checked against photos. Hero versions (M5) start again from drawings and photographs.
- The Mac and Unreal steps were written from Epic's and JSBSim's documents. They have not been run on your MacBook.
- The name is "Above the Lines", decided 24 December. It has not had a trademark or Steam search (task R5).

## Kickoff
Open Claude Code in the repo and type `/next-task`. See `START_HERE.md`.
