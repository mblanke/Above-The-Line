# The Escadrille Lafayette

The third campaign: 19 missions, 18 May 1916 to 2 December 1917, in four parts. Aircraft to fly: Nieuport 11, Nieuport 17 with a
Vickers, SPAD VII. New to meet or guard: Fokker E.III, LVG C.II, Morane-Saulnier P.

## Moved
**None of it happened over Arras.** The squadron flew in Alsace, at Verdun, on the Somme, round Saint-Quentin and on the Aisne. The game
has only the Arras ground, so every mission is flown there. Each briefing names the real place and says that it is off our map (`where`,
`moved`). Distances from the lines are ours. The front line is that of Arras on the date of the flight (`docs/front.md`).

## Sourced
- Dates, places, losses and claims: "What happened that day" in each mission, with links in the game (`SOURCES` in `lafayette.js`).
  Four missions are `documented`: they rest on the squadron's own log of September to November 1917. The others are `reconstructed`,
  mostly from McConnell's book of 1917, the US Air Force history, and secondary lists including Wikipedia.
- Letters on the aircraft of Thaw, Lufbery, Rumsey, Bert Hall and McConnell, and the Indian head: Sengupta, *The Lafayette Escadrille*.
- News: headlines and dates of nine American articles are from the Library of Congress list. **We could not read the articles**, so the
  text under each headline is ours, from the squadron's history, and the page says so. Two cables were read in the paper itself.

## Where sources disagree
- Lufbery's day of six claims: the log has 24 October 1917, the US Air Force history 23 October.
- Who shot down Campbell on 1 October 1917: two-seaters in the log, Albatros scouts in the US Air Force history.
- Who flew with Thenault and Chapman on 23 June 1916.
- Victories on the Oberndorf raid: three or four.

## Our choice or estimate
- Who flew with whom, how many enemies there were, and which aircraft a man had that day, unless the text says so. Every pilot's skill.
- Médaille militaire at four victories and Légion d'honneur at seven follow Lufbery. Croix de guerre at one is ours. So are the
  promotions: Thenault really kept the command until January 1918, so your last step is to lead in the air.
- American papers reach you 10 to 75 days late.
- Uniforms (`Tools/people/french.py`), collar patches, cuff stripes, képi and pilot's badge: general knowledge, `source_ref: UNSOURCED`. The Indian head is simplified.
- The Farman F.40, Caudron R.4 and Aviatik C.I fly themselves (`game/lafayette-types.js`). Still standing in: Sopwith Strutters for whatever bombers flew on 18 August 1917, and Farmans alone for the mixed Farmans and Breguet-Michelins of the Oberndorf raid.

## Tests
`node --test test/lafayette.test.mjs`, and `WAR=lafayette node test/campaign.test.mjs`. Nobody has flown it by hand yet.
