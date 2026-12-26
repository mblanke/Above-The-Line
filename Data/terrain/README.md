# The Arras front, 8 April 1917

Used by `Prototype/game/country.js`. 50 x 50 km, centred on 50.32 N 2.80 E, one height every 125 m.

| What | State |
|---|---|
| Town positions | GeoNames (CC BY 4.0, credit geonames.org), via the `all-the-cities` package. Marked `g` in `places.js` |
| Izel-les-Hameau, Bullecourt, Roucourt, La Brayelle | Published coordinates |
| About 35 small villages (marked `h`) | Set by hand, about 500 m either way. **Check** |
| Front line | Traced between villages each side held on 8 April; a test checks 19 of them. Good to a few hundred metres. On 30 March the southern part was further west |
| Vimy Ridge 145 m, about 60 m above the plain, steep on the east; La Brayelle 30 m | Published |
| All other heights | **Estimated.** Replace with IGN RGE ALTI |
| Rivers, main roads, railways, rear trench lines | Real routes, drawn from a few points each. **Approximate** |
| Woods | 16 real ones by eye, 260 small copses invented |
| Pit heaps, fields, houses, village lanes | Invented, in the right style and the right towns |

## Dropping in measured heights
`grid()` in `country.js` returns 401 x 401 heights in metres, rows north to south, columns west to east. Fill it from IGN RGE ALTI
resampled to 125 m (or lower `CELL`) and nothing else has to change: the flight model, the wheels and the drawn land all read it.
The IGN servers can't be reached from the cloud workspace, so do this on the MacBook or Kronos.
