# Medals and promotions

After a mission that earns one, the game cuts to your own airfield at evening: your aircraft, the men drawn up, the award given, then a close look at it. The menu entry "Medals and promotions" shows every award of the chosen campaign without earning it, and says so.

- `campaign.js` / `jasta.js`: `medals` and `steps` (promotions) hold id, name, goal, text and rule. `settle()` returns its text lines as before; the list also has `.won`, the awards in the order to show.
- `awards.js`: the scene and its camera. `medals.js`: the awards in 3D. `figures.js`: the men. `game.js`: `honour(list, then, { trial })`.
- `sky.lens = { sharp, blur }` turns on depth of field in `sky.js`.
- Tests: `test/awards.cjs` (pictures), `test/award-flow.cjs` (through the debrief and the menu, by keyboard).

## What is sourced
- Pour le Mérite: blue Maltese cross, gold edge and eagles, crowned F, "Pour le Mérite" over three arms, black ribbon with silver stripes, worn at the neck; about 16 victories early in 1917 (Wikipedia; Australian War Memorial C146668; Warfare History Network, which also gives 12 January 1917 for Richthofen's).
- Hohenzollern House Order, Knight's Cross with Swords: white enamel lined in black, wreath of laurel and oak, "VOM FELS ZUM MEER", on the black ribbon with white stripes (Australian War Memorial C93980; Wikipedia).
- Iron Cross: black and white ribbon, Second Class through a buttonhole, First Class pinned on the left (Wikipedia). W, crown and 1914 on the front are from general knowledge, not checked against a source.
- Military Cross, 46 by 44 mm, crowns, white-purple-white ribbon; Distinguished Service Order, 41 mm, white enamel, crown in a green wreath, red ribbon edged blue (Wikipedia, after the Medal Yearbook).
- Officers' stars: one, two and three, the star of the Order of the Bath, in gilding metal, on the shoulder as an allowed alternative from 1917 (Western Front Association).

- France: Croix de guerre with palm, Médaille militaire, Légion d'honneur, knight. Lufbery had the Médaille militaire after four victories and the Légion d'honneur after seven (sources in `lafayette.js`); the game uses those two numbers.

## What is invented
In the Escadrille Lafayette: the cuff stripes, the képi, the horizon-blue tunic and the pilot's badge are from general knowledge, not checked against a source (source_ref: UNSOURCED), and one victory for the Croix de guerre is our choice.

The parade, who hands over each award, the uniforms in detail, the faces, the airfield layout, and the victories each award needs in the game (only the Pour le Mérite figure has a source). In Jasta 11 the two "promotions" are roles, not ranks.
