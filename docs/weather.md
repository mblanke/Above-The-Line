# Weather and night

What the game does with rain, snow, fog, cloud and the dark, and how sure we are of each number.
The rules are in `Prototype/game/weather.js` (no graphics, so tests can fly them). The look is in `sky.js`, `night.js`, `wet.js` and `soil.js`.

## Setting it
Any flight's `def` may carry `weather` (`clear`, `cloud`, `overcast`, `rain`, `storm`, `snow`, `mist`, `fog`) and `hour` (`dawn`, `early`, `morning`, `noon`, `evening`, `dusk`, `night`).
With a `date` and `time: 'HH:MM'` (GMT) the sun, moon and stars stand where they really stood. `moon` (0 to 1) and `moonAt` ([bearing, height] in degrees) override the moon.
`cloud`, `haze`, `grey`, `base`, `deep` and `wind` override single parts of a weather.

## What it does to a flight
| Effect | Rule | Confidence |
|---|---|---|
| Sun and moon | Short series from Meeus, *Astronomical Algorithms* | Checked against PyEphem at 6 moments, 1916 to 1918: better than 0.7 degrees |
| Stars | 2,309 stars to magnitude 5.3, Hipparcos positions | Measured data; licence in `game/LICENSE-stars.txt` |
| Cloud hides aircraft | The same cloud map on the processor as in the picture | Compared at 300 random places: worst difference 0.12 on a scale of 0 to 1 |
| Fog hides aircraft | The same sum as in the picture | Lid height and thickness ESTIMATED |
| Seeing a dark aircraft at night | 110 m by starlight, about 530 m under a full moon | ESTIMATED, no source yet |
| Seeing a lit aircraft (searchlight, fire, gun flash) | Up to the day range | ESTIMATED |
| Ice | Grows in cloud between 0 and -14 C and in wet snow; at worst 18 % less lift, more drag, 28 % less power; melts above 1 C | Shape from general knowledge of icing, numbers ESTIMATED |
| Wet magneto | In rain the engine misses for about a second, on average every 45 s in heavy rain | ESTIMATED; how often it happened is UNSOURCED |
| Rough air | Up to 2.8 times the usual in a thunderstorm, more inside cloud | ESTIMATED |
| Flak at night | Gunners need to see you: low, or lit | ESTIMATED |

## Missions with set weather
| Mission | Weather | Why |
|---|---|---|
| Jasta 11, 9 April 1917 | Snow | Sleet and snow that morning are in the mission's own sources. The cloud base (1,750 m) is ours, set so the mission can be flown |
| Jasta 11, 7 May 1917 | Thunderstorm | The thundercloud is in the mission's own sources. Lightning, rain and cloud base (1,900 m) are ours |

All other missions keep the sky they had. A date with a documented forecast can be added to its `def` in one word.

## Pictures
`cd Prototype; node test/views.cjs out test/weather.json`
