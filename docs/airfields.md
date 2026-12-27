# The airfields

Free flight and the medal parades take place on three fields: Filescamp Farm (60 Squadron), La Brayelle and Roucourt (Jasta 11).
Code: `Prototype/game/airfield.js` (plans, engine drill), `sheds.js` (buildings and gear), `motors.js` (lorries), `crew.js` (men), `maker.js` (surfaces).
Pictures: `cd Prototype; node test/airfield.cjs out nieuport` or `albatros_d3`; `FIELD=roucourt` for the third field.

## What is known

| What | Fidelity | source_ref |
|---|---|---|
| Filescamp lay in the orchard beside the grey walls of M. Tetus's house, half farm and half chateau | documented | A. J. L. Scott, *Sixty Squadron R.A.F.* (1920), Project Gutenberg 47416 |
| Corrugated-iron hangars, Nissen huts for officers and sergeants, a mess with a large brick fireplace | documented | Scott, as above |
| The hard tennis court came later, about May 1917, so it is left out | documented | Scott, as above |
| Bessonneau hangar: 20 m wide and 24 m deep inside, six bays, timber frame, ropes to pickets | reconstructed | Wikipedia, "Bessonneau hangar". A lead only: UNSOURCED until checked in a primary source |
| Crossley tender: 3.43 m between the axles, twin rear wheels. A squadron of 1916 had eleven light tenders | reconstructed | Wikipedia, "Crossley 20/25". A lead only, as above |
| Leyland lorry, R.A.F. type: 6.53 by 2.24 by 2.77 m | reconstructed | Published dimensions; UNSOURCED until checked in a primary source |
| Jasta 11 flew from La Brayelle until 13 April 1917, then from Roucourt | reconstructed | Wikipedia, "La Brayelle Airfield". A lead only, as above |

## What is invented

- **The plan of every field.** No plan or air photograph was used. Which shed stands where, how many there are, the roads, the orchard rows and the poplars are all made up. That Filescamp also had canvas hangars is an assumption.
- The German sheds and tents: size, planking and daubed colours. The German lorry. All paint and canvas colours.
- How many men there are, what each of them does and the tender's rounds.
- The engine drill: a man at the propeller, one at each wheel chock and one at a wing tip, chocks away when the throttle opens. This is the usual practice of the time, but no source is cited for these fields. Its timing is chosen for play.
- The half-covered wing on trestles and the spanner and rag in the mechanics' hands: section, rib spacing, shapes and sizes are invented (UNSOURCED), made to look typical.
- A surveyed road runs through the square that the game uses for Filescamp. It is painted over with grass there, because the true outline of the field is not known.

## Starting the engine

Free flight now begins with the engine stopped. After 2.6 seconds, or half a second after you open the throttle, the propeller is swung ("Contact!"). The wheels are held until the throttle passes 15 %.
The parked aircraft run up their engines one after another, and you can hear them.

## What it costs

Measured in the test browser: about 41 men, 55 to 58 pieces to draw and 220,000 to 445,000 triangles for the whole field, depending on how close you stand to the men.
Moving the men and vehicles takes 0.07 to 1.1 ms a frame on the test machine, more when it is busy. **The frame rate on the RTX 4090 has not been measured yet.**

- A field is built the first time you come within 9 km. Men are drawn up to 900 m, ropes up to 900 m, gear and lorries up to 2.6 km, buildings up to 15 km.
- Men within 26 m have about 19,000 triangles each, those farther off about 1,900.
- On the lowest detail setting there are fewer men and no driving tender.
