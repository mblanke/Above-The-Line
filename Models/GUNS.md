# The guns

`kit/guns.js` builds every machine gun and its mounting. A spec only says where a gun is; the type is read from `kind`, then from `armament`, then from the nation.
Pictures of them working in the game: `cd Prototype; node test/guns.cjs out`.

| Gun | Length | Barrel | Source |
|---|---|---|---|
| LMG 08/15 "Spandau" | 1.25 m | 0.72 m | [Smithsonian](https://airandspace.si.edu/collection-objects/machine-gun-lmg-0815-792-mm/nasm_A19740160000) (length); [The Vintage Aviator](https://www.thevintageaviator.co.nz/node/193) (barrel) |
| Vickers, aircraft | 1.10 m | 0.72 m | [The Vintage Aviator](https://thevintageaviator.co.nz/projects/reproduction-guns/vickers-machine-gun), general figures for the gun |
| Lewis, aircraft, 97-round drum | 0.965 m | 0.665 m | [The Vintage Aviator](https://www.thevintageaviator.co.nz/projects/reproduction-guns/lewis-gun) |
| Parabellum LMG 14 | 1.22 m | 0.70 m | [Wikipedia](https://en.wikipedia.org/wiki/Parabellum_MG_14). The Vintage Aviator gives 1.465 m overall, so this is not settled |
| Schwarzlose M.7/12 | 0.945 m | 0.53 m | [Wikipedia](https://en.wikipedia.org/wiki/Schwarzlose_MG) |
| Fiat-Revelli, Hotchkiss | 1.18 m, 1.27 m | 0.654 m, about 0.78 m | UNSOURCED: from general knowledge, not checked |

**Sourced details.** Spandau: casing 92.5 mm across, solid for 13 cm at the breech and 5 cm at the muzzle; cocking handle on the right; empty cases
leave forward through a tube under the casing; chutes carry the empty *belt*, not the cases ([Spandau machine gun](https://www.wikiwand.com/en/articles/Spandau_machine_gun)).
Nieuport: the breech rides an I-section curved rail and slides back and down to bring the drum to the pilot, with a Bowden cable to the trigger
([Foster mounting](https://en.wikipedia.org/wiki/Foster_mounting)). 60 Squadron's own history says one Lewis on the top plane with "a double drum with ninety rounds"
([Scott, 1920](https://gutenberg.org/files/47416/47416-h/47416-h.htm)).

**Estimated.** Everything else: receiver outlines, rivets, slot counts and patterns, colours, chute and rail shapes, ring mounts, the handling time in the drum change,
how far handles move, and which way Vickers and Lewis cases fly. No drawing has been checked. The game's observer does not turn with the gun yet.

Moving nodes: `gun_n`, `crank_n`, `drum_n`, `belt_n`, `ring_n`, `mount_n`, each in the gun's own frame. `Prototype/game/models.js` (`arm`) works them.
