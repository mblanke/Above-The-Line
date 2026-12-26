# Engines

`kit/engines.js` builds every engine you can see. A spec gives the position, type and cylinder count; the make is read from the text of `engine`.

| Built like | Used for | What shows |
|---|---|---|
| Le Rhône | Le Rhône, Oberursel UR.II | One push-pull rod per cylinder at the front, copper intake pipes |
| Clerget | Clerget, Bentley, Siemens and other rotaries | Two rods per cylinder at the front, intake pipes behind |
| Gnome | Gnome, Monosoupape, Oberursel U.0 and U.I | One rod, no intake pipes |
| Salmson | Water-cooled radials | Smooth water jackets instead of fins |
| Mercedes | Mercedes, and any straight six not named below | Overhead camshaft in a tube, open rockers, upright shaft at the back |
| Benz | Benz, Austro-Daimler, Hiero, Beardmore, Maybach, Sunbeam, Renault, Lorraine, Curtiss | Pushrods beside the cylinders and open rockers |
| Rolls-Royce | Rolls-Royce, Liberty, Fiat, SPA, Isotta, Puma | Separate cylinders, camshaft under a cover |
| Hispano | Hispano-Suiza, Viper, Arab | Cylinders cast in one block |
| R.A.F. | R.A.F. and the air-cooled Renaults | Fins, pushrods, and an air scoop unless the spec has its own |

## Moving parts
- `engine_k` turns with the propeller (rotaries only). `motor_ka` and `motor_kb` are the rockers of alternate cylinders. Everything else is in `airframe`.
- `userData.exhaust` lists the open ends of the exhaust pipes: steel rods of 40 mm radius or more with more than two points.
- A pusher's engine is turned round, with its shaft toward the propeller. The crankshaft is .105 m (times `scale`) below the spec's `z`.
- Aircraft with 24 cylinders or more get plainer springs and fins, to stay under 120,000 triangles.

## From published sources
- Mercedes D.III: single overhead camshaft in a tube, shaft at the rear, carburettor on the left, plugs on both sides, two magnetos ([Wikipedia](https://en.wikipedia.org/wiki/Mercedes_D.III), [The Vintage Aviator](https://thevintageaviator.co.nz/projects/mercedes-engine/daimler-mercedes-d-iii-series-engine)).
- Le Rhône 9J: one push-pull rod, copper pipes ([Wikipedia](https://en.wikipedia.org/wiki/Le_Rh%C3%B4ne_9J)). Clerget 9B: pushrods and rockers ([Wikipedia](https://en.wikipedia.org/wiki/Clerget_9B)).
- R.A.F. 1a: air-cooled 90 degree V8 ([Smithsonian](https://airandspace.si.edu/collection-objects/royal-aircraft-factory-raf-1a-v-8-engine/nasm_A19640016000)). Benz Bz.IV: pushrods and double rockers ([Wikipedia](https://en.wikipedia.org/wiki/Benz_Bz.IV)).

## Estimated
Outlines, fin counts, pipe runs, colours, the exhaust side, the vee angle of the water-cooled engines, and every engine not listed above. Cylinder spacing is the spec's (.19 m unless given), so overall lengths are not the published ones. No engine has been checked against a drawing yet.
