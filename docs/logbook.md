# The logbook and its photographs

Menu, **Logbook**. Also on the squadron book ("Your logbook") and, after a flight, by clicking a photograph on the report.

## What it does
- One line for every campaign flight: date, machine, time in the air, greatest height, what was done, claims (confirmed or not), who was lost, how it ended. Promotions and medals stand in red under the flight that earned them.
- It is part of the career, so "Fly it again" takes the line back out, and a new pilot starts a new book after the old one. Careers begun before the logbook get lines for the flights already flown, without times, heights or pictures: those were never kept.
- The game takes up to three photographs of a flight by itself. In order of preference: one you shot down, the wreck of your own machine, the closest an enemy came, you and your flight close together. If nothing happened: you, at the top of the flight.
- **The full stop key** takes your own: up to eight in one flight, from wherever you are looking. In "Watch it again" the Photograph button or Enter does it, because there the full stop goes one picture forward. Pictures from flights outside a campaign are kept as loose photographs.
- A photograph can be opened large, seen in colour, thrown away, or saved as a file.
- Pictures stay on the player's computer, in the game's own storage (IndexedDB). Nothing is sent anywhere. Clearing the browser's data for the game deletes them.

## Why it does not make a flight stutter
In the air a press of the key only notes the time and where the camera was. Nothing is drawn, copied or saved. The picture is made after the landing, while the report is on screen: the moment is built up again from the recorder's tape a few milliseconds at a time, drawn once, and stored.

| Measured, 28 December | |
|---|---|
| A press of the key in flight, 300 presses | median 0 ms, worst 0.5 ms (60 Squadron), worst 0.1 ms (Lafayette); worst 2.6 ms (Jasta 11) with the test suite running beside it |
| Six pictures developed behind the report, drawn in software | about 30 s; one drawing 3 to 4 s |
| The same on a graphics card | **not measured** |

`window.atl.dark.stats` holds `made`, `longest` (one piece of work, ms) and `drawing` (one drawing, ms) for whoever measures it on the 4090.

## Sourced
- British book: buff cover, title "Pilot's Flying Log Book", columns for date and hour, pilot, machine type and number, passenger, time, height, course and remarks. From a description of a surviving 1917 to 1919 book, Army Book 425: https://pprune.org/archive/index.php/t-529717.html. That is a forum post, so a lead rather than a primary source. Copies to check against, not yet read: https://collection.sciencemuseumgroup.org.uk/documents/aa110099078 and https://transcribe.awm.gov.au/transcription/item/awm20187853.

## Ours
- Columns for hour, pilot, passenger, course and machine number are left out. The game has no serial numbers for these machines and none are invented.
- The remarks are written by the game from what happened in the flight. They are not quotations.
- Pilots did not photograph their own fights like this. The cameras stand where no camera could have.
- The handwriting is La Belle Aurore, with Caveat's capital I. Both are under the SIL Open Font License, files beside the fonts.

## Unsourced
- The German "Flugbuch" and French "Carnet de vols": the names are ordinary words, the layout is the British one. No surviving book was compared.

## Untested
- On a real graphics card, on touch screens, and by a person flying.
