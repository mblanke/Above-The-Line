# Restart plan

24 December 2026. This file sets the order of work. `build-plan.md` is the long-term design.

## Where we are
- September produced a design and a scaffold. No game code, no repo on GitHub, no aircraft.
- As of today one aircraft exists: a Sopwith Camel that flies headless and passes its gate.

## The change in approach
September planned by phase: terrain for months, then flight, then AI, then art. Nothing was fun
until year two. From now on every milestone ends in something you can fly, and nothing new gets
designed until the current one is done.

| # | You can... | Done when | Where |
|---|---|---|---|
| M0 | Fly a Camel headless | `validate.py all` and `pytest Tools` pass. **Done 24 Dec** | anywhere |
| M1 | Fly it yourself in Unreal, with a stick | 20 min flight, no crash; in-engine speed within 1 % of headless; 60 fps at 1440p | Kronos |
| M2 | Fight one Albatros | It gets on a novice's tail unaided, and loses to you when you fly well; guns and jams work | Kronos |
| M3 | Tear the wings off | Over-g and over-speed break the right part, with warning sounds; limits are sourced | Kronos, Mac |
| M4 | Do it over Ypres in 1917 | 30 x 30 km real terrain, no modern feature visible, 60 fps | Mac, Kronos |
| M5 | See one aircraft look epic | One hero Camel: translucent linen, real rigging, spinning rotary. Judged from a 60 s capture | Kronos |
| M6 | Live one month at the front | 10 to 15 missions in April 1917 with a squadron, losses, one medal and one promotion | both |

M6 is the vertical slice. Bishop, Richthofen, wing command, other nations and 19 more aircraft wait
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
For M1 use the launcher build of 5.8, not NvRTX: no engine compile, and nothing in M1 needs it.
Switch at M5, when the picture matters.

## Known gaps
- Damping, stability and inertia in the Camel are estimates (`EST` in the XML). Speed, climb and engine
  power match published figures. Handling is unproven until you fly it. Stall is not gated yet.
- Mason's Camel figures are used. King's are slower (104.5 mph and 11 min 45 s at 10,000 ft).
  Both were read through flyingmachines.ru, not the books.
- Structural limits and squadron dates are all UNSOURCED. The tools reject the squadron rows.
- Cesium for Unreal support for 5.8 has not been checked. It matters at M4.
- The name is still open; "Above the Lines" is a placeholder.

## M1 kickoff prompt
Paste into Claude Code on Kronos, in the repo root, with an empty UE 5.8 C++ project open:

> Read CLAUDE.md and docs/restart-plan.md. Deliver M1 only. First run validate.py and pytest and show
> me they pass. Then build the JSBSim bridge plugin: compile JSBSim 1.3.3 as a dynamic library, step it at
> 120 Hz off the game thread, load Data/aircraft/sopwith_camel, and drive a placeholder Camel pawn
> with interpolated state. Map stick, rudder and throttle through Enhanced Input. Add an automation
> test that repeats the sea-level speed run in-engine and fails if it differs from validate.py by more than
> 1 %. Use the Unreal MCP tools to build the test map and to screenshot your work. Commit at each working
> step. Stop and show me when I can fly it.
