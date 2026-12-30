# Medals and promotions

After a mission that earns one, the game cuts to your own airfield at evening: your aircraft, the men drawn up, the award given, then a close look at it. The menu entry "Medals and promotions" shows every award of the chosen campaign without earning it, and says so.

- `campaign.js` / `jasta.js`: `medals` and `steps` (promotions) hold id, name, goal, text and rule. `settle()` returns its text lines as before; the list also has `.won`, the awards in the order to show.
- `awards.js`: the scene and its camera. `medals.js`: the awards in 3D. `people.js` and `people/`: the men (see below). `game.js`: `honour(list, then, { trial })`.
- `sky.lens = { sharp, blur }` turns on depth of field in `sky.js`.
- Tests: `test/awards.cjs` (pictures), `test/award-flow.cjs` (through the debrief and the menu, by keyboard).

## The men
- `Tools/people` makes them, once, on any machine with Blender's Python module; the game only loads the results in `Prototype/game/people`. The bodies, skin and bones start from MakeHuman (CC0, taken from the npm package `ara3d-data` 1.4.0). `garments.py` cuts coat, breeches and boots and lets them hang as real cloth; `sew.py` and `dress.py` add collars, pockets, belts, straps and caps; `folds.py` presses the creases of wear into the cloth; `skin.py` draws the skin of a face, pores and stubble included, at 2048 by 2048; `heads.py` makes eight men aged 20 to 52, with every hair, brow, lash and moustache as its own strand, and the moves a face can make; `export.py` writes three sizes of each man: about 90,000, 15,000 and 2,000 triangles and a head of 57,000 to 85,000 or 11,000 to 15,000, plus leather-coated airmen for the cockpits (15,000 and 2,200).
- Remake: `python export.py <MakeHuman assets> <work folder> Prototype/game/people <name>` after `garments.py`, `dress.py` and `heads.py`; each file starts with what it needs.
- The airmen's heads near the camera (leather helmet, goggles, scarf, fur collar) come from `flyer_head.py`, run last on the exported `*_flyer_1.bin`: `python flyer_head.py <MakeHuman assets> Prototype/game/people`. The cut of the helmet and goggles is drawn from general knowledge of the type: UNSOURCED. 63,599 triangles a man within 45 m (14,970 before); the far version is unchanged.
- The French: `french.py` cuts the tunic, képi and cuff stripes. The stripes are small meshes of their own (`galon_sergent.bin` and so on), so one uniform serves every rank: `load(kits, faces, lods, extra)` and `new Figure(kit, { extra: ['galon_sergent'] })`.
- `people.js`: `await load(kits, faces, lods)`, then `new Figure(kit, { face, lod, tall, shadow, seed })` (seed: who he is, for his blinking and the shade of his cloth). Pose it with `rest`, `lean`, `look`, `arm`, `leg`, `turn` and `salute`, then `apply()`. `live(t, { yaw, up, busy, ...mood })` lets him blink and look about, with a mood of `smile`, `raise`, `frown` and `speak` from 0 to 1 (`feel` sets one directly), and `breathe(k)` lifts his shoulders; call both each frame. `bearing` in `awards.js` stands a man in line in his own way. `wear(at)` gives a group that rides on the cloth. `frozen(figure)` bakes a pose into a plain mesh for crowds. `flyer(theirs, gunner)` gives the man in a cockpit, near and far.
- The scene is prepared, and each camera view drawn once, while the screen is still black (`rehearse`). Before that it waits until the fine ground has loaded, at most 6 seconds: the coarse ground lies up to 20 cm too high and would hide the men's feet.

The ceremony close-ups (29 December 2026), remade after a look at them on the 4090:

- The handshake is one measured grip (`GRIPS.clasp` and `handshake()` in `people.js`): web to web, thumbs crossed, and the fingers of both hands curled round the edge of the other. Fingers that close lean towards the thumb (`slant`) and the palm hollows (`cup`); without both, ring and little finger miss the other hand. The hands overlap by at most about 5 mm where they press together, and no more than that while they close and open.
- `pin` is the grip for setting a medal in place: the fingers that do nothing are folded away, or they sink into the other man's coat.
- `cuffs()` in `sew.py` ends the cuff at the wrist, and `Work.narrow()` in `dress.py` tapers the sleeve inside it, so the cuff closes round the arm.
- `ribbon()` and `buttonhole()` in `medals.js`: the Iron Cross, Second Class hangs from a stitched hole beside the button. The size of the hole and the width of the ribbon in it are UNSOURCED.
- Pockets on the skirt of a coat end 145 mm from its middle (`pocket()` in `dress.py`): further out the coat turns away and they were torn over its folds. The seam of the sleeve is left out under the arm, and the armpits are not baked dark, since only a raised arm shows them.
- A salute is led by the joints, not by the hand (`fold` in `arm()`): the elbow folds first, the upper arm swings out after it and turns as it goes, turning out by up to 20 degrees so that the hand passes beside the face, and the hand stays in line with the forearm until it is nearly at the cap. It takes 0.8 s up and 0.8 s down. `salute(k, true)` brings the elbow a little forward, for a man seen from behind. The exact place of the hand and the height of the elbow are judged by eye: UNSOURCED. `soothe()` in `export.py` takes the clouds out of the skin pictures.
- `drape.js` finds which way the cloth between chest, arm and forearm faces while an arm is raised or bent. The graphics card only turns it with the bones, which lit the armpit like a hollow, with dark smears and pale splinters. How fast the pull of each bone changes along the cloth is worked out once, in `closeup(...kits)` after `load()`; the vertex program does the rest, so a moving man costs the processor nothing. Only for the nearest grade. `test/drape.test.mjs` measures it: of that cloth 8 % was lit wrongly in a salute, now 2 %.
- The armpit has a bone of its own (`pits()` and `hollow()` in `people.js`), made on loading. It rises towards the shoulder with the arm. Without it the coat ran in one slope from the belt to the elbow.
- The last salute is seen from further behind the officer and from eye height, so that his hand shows at his cap. Judge a salute in the scene's own camera: from the side it can look right and still hide a mouth or end behind a neck.
- `arm()` sets out from the arm as it is, elbow and all, and `swivel()` turns the elbow evenly round the line from shoulder to hand. `soft` keeps an arm that reaches far from snapping straight. `test/arms.test.mjs` steps through four scenes at 60 a second: no elbow or hand may gain more than 5 mm from one step to the next, except at a cut.
- `hang(o, bent)` lets an arm hang slightly bent, as in life; use it for everyone whose arms are at his sides.
- In `dress.py` the cloth follows the bones in a narrower curve round the elbow (`tight`) than at the shoulder (`soft`). On loading, `elbows()` in `people.js` gives the elbow one bone more (`lowerarm00`) that turns half as far, so a folded arm keeps its thickness; without it the sleeve ended like a cut pipe.
- Where cloth is drawn out between two bones (the armpit of a raised arm), it is lit by the way it really faces, not by the way its corners were told (`dress()` in `people.js`).
- The shade of clouds in `sky.js` treats broad flat things as walls. Within 2.5 times the distance the lens is sharp at (`folk`) nothing counts as a wall, or it lies on men's chests in ragged patches.
- Buttons cast no baked shade on the coat: in the middle grade it became a smudge as wide as a hand.
- Look at whole movements in steps of about 0.1 s, not only at the poses they lead to.
- German coats close left over right, with the red piping on that edge. This is from general knowledge: UNSOURCED.

## What is sourced
- Pour le Mérite: blue Maltese cross, gold edge and eagles, crowned F, "Pour le Mérite" over three arms, black ribbon with silver stripes, worn at the neck; about 16 victories early in 1917 (Wikipedia; Australian War Memorial C146668; Warfare History Network, which also gives 12 January 1917 for Richthofen's).
- Hohenzollern House Order, Knight's Cross with Swords: white enamel lined in black, wreath of laurel and oak, "VOM FELS ZUM MEER", on the black ribbon with white stripes (Australian War Memorial C93980; Wikipedia).
- Iron Cross: black and white ribbon, Second Class through a buttonhole, First Class pinned on the left (Wikipedia). W, crown and 1914 on the front are from general knowledge, not checked against a source.
- Military Cross, 46 by 44 mm, crowns, white-purple-white ribbon; Distinguished Service Order, 41 mm, white enamel, crown in a green wreath, red ribbon edged blue (Wikipedia, after the Medal Yearbook).
- Officers' stars: one, two and three, the star of the Order of the Bath, in gilding metal, on the shoulder as an allowed alternative from 1917 (Western Front Association).

- France: Croix de guerre with palm, Médaille militaire, Légion d'honneur, knight. Lufbery had the Médaille militaire after four victories and the Légion d'honneur after seven (sources in `lafayette.js`); the game uses those two numbers.

## What is invented
In the Escadrille Lafayette: the cuff stripes, the képi, the collar patches and the pilot's badge are from general knowledge, not checked against a source (source_ref: UNSOURCED), and one victory for the Croix de guerre is our choice.

The parade, who hands over each award, the uniforms in detail (cut, pockets, belts, caps and piping are modelled from general knowledge and are UNSOURCED), the flying clothing, the mechanics' dress tunics, the case the medal comes in, the faces (no real person is shown), the airfield layout, and the victories each award needs in the game (only the Pour le Mérite figure has a source). In Jasta 11 the two "promotions" are roles, not ranks. What we do know of badges of rank and uniforms by year is in `docs/insignia.md`.
