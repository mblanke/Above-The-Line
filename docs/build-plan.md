> **Old plan, for an Unreal version that was dropped on 26 December 2026.** Useful for history and long-term design only. Current work: `docs/tasks.md`.

# ABOVE THE LINES
## WW1 Air Combat Simulation with Real-Terrain Rendering: Build Plan

Title: **ABOVE THE LINES** (neutral to both sides; every mission crosses the lines). Decided 24 December 2026. Codename ATL.
Repo: `above-the-lines`. Working title only; trademark search required before release.

Document status: v0.5. Supersedes v0.4. **Order of work is now `docs/restart-plan.md`**; where the two disagree, that file wins. This document is the long-term design reference.
Changes from v0.3: aircraft availability by historical re-equipment (§5.7), structural and pilot physics (§12.1).
Confidence levels are stated per section.

---

## 1. Bottom line

Build a spiritual successor to Red Baron (1990) in Unreal Engine 5 with Nvidia's RTX branch for rendering, JSBSim for flight dynamics, real elevation data re-dressed to 1917 landcover, and a data-driven career that runs from new pilot to wing or Geschwader command.

Sequence the work so the flight model and AI are proven before any art budget is spent. Graphics are the lowest-risk component; the flight model, AI, historical mission data and campaign are where comparable projects have failed.

Solo/2-person effort to a playable vertical slice: 18 to 36 months.
Full release scope: 25 to 45 person-years.
Contract art and research at hero quality: roughly CAD 500k (§13).
Confidence: moderate (comparable titles, not a bottom-up estimate).

---

## 2. Scope

### 2.1 In scope (v1.0)
- Single player only
- Western Front, Flanders/Artois sector, one 120 × 120 km terrain tile
- July 1916 to November 1918 timeline, front line moves at historical dates
- 20 aircraft: 6 hero-tier flyable, 6 standard-tier flyable, 8 AI-only
- Career mode: British (RFC/RAF), German (Luftstreitkräfte), French, American; new pilot through flight leader, squadron command and wing/group/Geschwader command
- Historical mission generator with three fidelity layers (§7)
- Quick mission and "Fly Famous Aces" duel mode

### 2.2 Out of scope (v1.0)
- Multiplayer
- VR (design for it, do not ship it)
- Other fronts (Italian, Eastern, Palestine, naval)
- Two-seater gunner position as player
- Console

### 2.3 Non-negotiables
- Terrain and aircraft data distributable offline; no streamed Google/Bing tiles in the shipped build
- Flight model reproduces rotary-engine gyroscopic effects and wing-warping types
- Every rank, medal and promotion rule sourced to a documented period regulation
- Every scripted mission carries a source reference (AIR 1 piece, communiqué date, Jasta diary)

---

## 3. Architecture

| Layer | Choice | Why | Alternative rejected |
|---|---|---|---|
| Engine | Unreal Engine 5.8 (NvRTX 5.8 branch) | DLSS 3/4, RTXGI, Nanite, PCG, Substrate, Cesium plugin all first-class | Unity HDRP (weaker DLSS path), Godot (no RT) |
| Rendering | NvRTX: DLSS Super Resolution + Frame Generation, RTX Direct Illumination, Nanite for terrain and aircraft | Free headroom on 4000-series; wire shadows on wings need RTXDI | Lumen-only (fallback for non-RTX cards) |
| Flight dynamics | JSBSim (C++ lib, compiled in) | Open source, XML aircraft definitions, proven in FlightGear | Custom 6-DOF (months of work before first flight) |
| Terrain source | Copernicus DEM GLO-30 + own 3D Tiles via cesium-native | Redistributable, offline, accurate ridgelines | Google Photorealistic 3D Tiles (stream-only, modern landcover) |
| Landcover | UE5 PCG framework driven by georeferenced 1917 trench maps | Period accuracy, procedural, cheap to iterate | Hand-painted landscape (does not scale) |
| AI | Behaviour Trees + Utility AI scoring, energy-state aware, ace parameter profiles | Deterministic, debuggable, tunable | ML AI (untestable, non-deterministic) |
| Campaign | SQLite world state + JSON rule tables + Python-generated historical schedule | Data-driven, moddable, testable outside engine | Hard-coded C++ campaign |
| Mission generation | Three-layer: scripted historical days, record-book days, rule-generated days | Traceable accuracy where data exists, honest generation where not | Pure random generator (Red Baron 1990 approach) |
| Damage | Component-based (spars, wires, engine, fuel, pilot), structural failure at g-limits, fabric tears as geometry | Matches WW1 failure modes | Hitpoint model |
| Audio | MetaSounds | Free; per-engine samples are the immersion | Wwise (better tooling, licence cost) |
| Build/CI | GitHub Actions + UE5 headless cook on self-hosted runner; JSBSim validation gate | Reproducible builds from day one | Manual builds |

---

## 4. Phases and deliverables

### Phase 0: Feasibility spike (weeks 1 to 8)
- UE5 on NvRTX branch, builds clean, DLSS FG confirmed
- JSBSim plugin, Sopwith Camel flying with rotary gyroscopic torque (nose drops turning right, rises turning left)
- Cesium for Unreal streaming Google 3D Tiles over Ypres as a scale reference (prototype only, deleted after)
- One AI Albatros D.III that holds energy and gets on your tail
- Go/no-go: Camel feels right and AI beats a novice, or stop

Exit: 20-minute flight, 60 fps at 1440p with DLSS Quality on an RTX 4070.

### Phase 1: Terrain pipeline (months 3 to 6)
- Copernicus DEM for the tile; georeferenced trench maps to a 1917 land-use raster; front-line masks by date
- 3D Tiles bake; PCG graphs for hedgerow fields, poplar roads, Flemish village kits, crater zones, trench networks
- Start with the 30 × 30 km Ypres salient core, expand outward

Exit: fly Ypres to Arras (60 km) with no visible modern feature at 60 fps.

### Phase 2: Flight model and damage (months 5 to 10)
- JSBSim XML for all 12 flyables, tuned to published figures within 5 %
- Rotary model: blip switch, castor-oil mist; wing-warping types; structural g-limits; gun jams, Lewis drum changes

Exit: blind test, 3 sim players identify Camel vs Dr.I vs SE5a by handling alone.

### Phase 3: AI (months 8 to 14)
- Behaviour tree skeleton, utility scoring layer, ace profiles, Jasta/Flight formation logic, Archie and balloon defence
- AI must also drive the simulated flights the player does not fly at command tier (§5.4)

Exit: Richthofen profile beats the median tester from neutral start 60 % of the time; novice AI loses 70 %.

### Phase 4: Career, ranks, awards, missions (months 12 to 22)
- Career ladder and command tier per §5
- Rank and award tables per §6, sourced
- Mission generator per §7, with digitised record books for three squadrons in year one
- Historical ace roster, grounding and reprimand mechanics, endings

Exit: 40-hour career playthrough by an external tester, no soft-locks, every scripted mission traceable to its source.

### Phase 5: Art and audio (months 14 to 30)
- 6 hero aircraft at photogrammetry-referenced quality (§9), 6 standard flyables, 8 AI-only
- Shared WW1 material library and rigging toolset built first
- Village and airfield kits, pilot characters, volumetric weather
- Audio: Le Rhône, Clerget, Oberursel, Mercedes, Hispano-Suiza engine families

### Phase 6: Polish and release (months 28 to 34)
- Minimum spec RTX 3060, recommended 4070
- Steam page; early access decision at month 24 with quick-mission mode only if career slips

---

## 5. Career and progression design

### 5.1 Principle
Rank is not the progression axis. Command scope is. Every promotion gives the player more decisions and never fewer flights, until the one that ends the game.

Historical shape: RFC majors (squadron COs) still flew and died flying; Lt-Colonel meant a wing desk. German Jasta leaders were Leutnants; Geschwader commanders (Rittmeister/Hauptmann) flew until the end. US Pursuit Group commanders (Lt-Col Hartney, 1st Pursuit Group) planned operations and flew. This gives three different flavours of the top tier.

### 5.2 Ladder

| Stage | Typical rank | What the player controls | What it unlocks |
|---|---|---|---|
| New pilot | 2Lt / Leutnant / Sergent / 2nd Lt | Nothing; fly wing on the flight leader | Survive 5 sorties, first victory |
| Flight leader | Captain / Leutnant / Lieutenant / 1st Lt | Route, altitude, when to engage, 4 to 5 aircraft | Choose targets, balloon claims, first pick of new types |
| Squadron CO | Major / Oberleutnant (Jasta) / Capitaine / Major | Missions accepted from wing, pilot assignments, rest rotations, aircraft allocation, paint scheme (German) | Named historical pilots posted to you; requests to HQ; protect or send a green pilot |
| Wing / Group / Geschwader | Lt-Col / Rittmeister-Hauptmann / Commandant / Lt-Col-Colonel | Daily planning map for 3 to 6 squadrons (§5.4) | Set-piece operations; aces work for you |
| Staff | Colonel+ (British) | Nothing in the air | An ending, not a level |

### 5.3 Mechanics
- Promotion as an offer with a cost. British Lt-Col to Colonel means a staff desk: honours, survival screen, game over. Declining costs reputation with HQ. Both are legitimate outcomes.
- Grounding pressure. After 30 to 40 victories HQ tries to send the player home to instruct. Fight it (spend reputation), take a two-month posting (time skip, new types on return), or accept.
- Notoriety. Once a known ace, enemy AI aces hunt the player's paint scheme; newspapers report fights.
- Reputation currency. Earned by victories, bringing pilots home, completing unglamorous recon escorts. Spent on aircraft requests, transfers (Jasta 11, 56 Sqn, SPA 3, 94th Aero), declining postings, protecting a pilot.
- Medals as the visible skill ladder, with ceremonies as events: Kaiser audience, Buckingham Palace investiture, Berliner Illustrirte photo.
- Leaderboard against the real roster by date: where the player sits against Ball, Fonck, Richthofen on the same day.
- Endings: killed, captured, wounded out, grounded to instruct, promoted to staff, survived to 11 November. Each writes a different final career log.

### 5.4 Command tier (Wing / Pursuit Group / Jagdgeschwader / Groupe de Combat)
Planning layer, one map screen each morning:
- Army HQ issues 3 to 6 tasks for the day (offensive patrol, recon escort, balloon line, ground attack for an infantry push)
- Player assigns squadrons and times, stacks patrols at altitude, sets rendezvous, allocates new aircraft; weather and serviceability constrain
- Flights the player does not fly are simulated with the same AI, so the plan has consequences

Flying layer:
- Player leads any one flight of the day
- Sortie budget: 2 to 3 per week before HQ notices; a reprimand meter rises with each extra. At the top: British side, Trenchard's office grounds the player (an ending); US side, Mitchell shrugs; German side, no ceiling below Geschwader
- Player's death now has strategic cost: the wing loses its plan for a week and the AI deputy runs it worse

Set-piece operations at this tier: Messines 7 June 1917, Cambrai 20 November 1917, Kaiserschlacht 21 March 1918, Amiens 8 August 1918, Saint-Mihiel 12 September 1918.

Recommendation: US career is the fully sanctioned version (Hartney template); British is rule-bending with the reprimand meter; German ceiling is Geschwader command, which already flies.

### 5.5 Famous-ace careers and unlocks
Scripted careers for named aces, gated on milestones inside a normal career, never on finishing one. Campaign completion rates on any difficulty sit in the low single digits on hard; content gated behind that is content nobody sees.

| Ace | Career shape | Unlock (any of) |
|---|---|---|
| Richthofen | Jasta 11 from January 1917, Bloody April as centrepiece, July 1917 head wound, JG 1 command with the planning layer (§5.4), 21 April 1918 over Morlancourt | Pour le Mérite in a German career; or survive to April 1918 in any German career |
| Bishop | 60 Squadron on the Nieuport, lone-wolf patrols, the 2 June 1917 aerodrome raid VC and its unwitnessed claims; survives the war, pulled off operations in 1918 | MC or DSO as a Canadian in the RFC; or 20 victories in any Allied career |

Design rules:
- Fixed history until the player diverges. Surviving Richthofen's date is allowed; everything after is flagged alternate history and the leaderboard splits historical / what-if.
- Bishop is the flagship: the claims-verification mechanic (§7) is the career. Solo victories without a witness carry confirmation risk; his career is where the player feels it.
- Hard-mode campaign completion earns cosmetics and leaderboards only: Richthofen's all-red Dr.I, Bishop's Nieuport 17 B1566, Circus paint sets, an Iron Man board.
- Each further ace is data plus set-piece missions, 40 to 60 h. Priority order: Barker (27 October 1918, VC), Collishaw (Black Flight), MacLaren, then Ball, Mannock, McCudden, Guynemer, Fonck, Rickenbacker, Voss, Udet, Boelcke, Immelmann for the duel mode.
- Legal: Bishop died in 1956; personality rights can persist after death in some Canadian provinces. Legal review of the estate position before his name goes on a box. Richthofen carries no such issue.

### 5.6 Promotion pacing and playtime
Assumptions: average flown mission 25 min wall-clock including briefing, compressed transit, fight, debrief (confidence moderate; comparable sims run 20 to 35 min). Player flies about one sortie per active day, others auto-resolve; weather grounds roughly a third of days.

Historical pacing (Hard), from Richthofen (Jasta 2 September 1916 to Jasta 11 command January 1917, JG 1 June 1917), Bishop (60 Squadron March 1917, flight commander by April, Major 1918), McCudden (Captain August 1917, Major 1918):

| Stage | Flown missions | Cumulative | Hours |
|---|---|---|---|
| New pilot to flight leader | 40 to 60 | 60 | 25 |
| Flight leader to squadron CO | 80 to 120 | 180 | 75 |
| Squadron CO to wing / Geschwader | 60 to 90 | 260 | 110 |

Game pacing (Normal), the target:

| Stage | Flown missions | Cumulative | Hours |
|---|---|---|---|
| New pilot to flight leader | 12 to 18 | 15 | 6 |
| Flight leader to squadron CO | 30 to 40 | 50 | 21 |
| Squadron CO to wing / Geschwader | 25 to 35 | 80 | 33 |
| Wing tier to an ending | 20 to 30 | 105 | 44 |

German careers reach the top tier 10 to 15 missions earlier (Jasta command at Leutnant, Geschwader still flies); British careers are longest (Major is the last flying rank, the Lt-Col offer is the exit). Implementation: `rank_rules` carries a `pace` multiplier per difficulty (1.0 historical, 0.35 normal). Calendar time stays historical either way, so the front, aircraft types and events land on real dates and Normal simply skips more days. Permadeath restarts are the real length driver: a death at mission 40 costs 17 h, which is why the §5.5 unlocks sit before the end.

### 5.7 Aircraft availability by historical date
Availability is driven by each squadron's real re-equipment record, not by the calendar alone.

- `squadron_equipment(squadron_id, aircraft_type, date_from, date_to, count_hint, source_ref)` is the source of truth. 56 Squadron gets SE5s April 1917; 60 Squadron stays on Nieuports until SE5a in July; Jasta 11 goes D.III, D.V, Dr.I, D.VII on its real dates.
- Superiority windows fall out of the data: Fokker Scourge (late 1915), Albatros in Bloody April, Camel/SE5a from summer 1917, D.VII from summer 1918. An Albatros D.V pilot in autumn 1917 is fighting Camels and feels it.
- New types arrive in ones and twos. The CO allocates; the flight commander gets first pick; new pilots inherit the old type. Reputation (§5.3) can buy an earlier one. Transfers are the other way to get the aircraft you want.
- Serviceability follows the type: Dr.I grounding November 1917, SE5 Hispano gear failures, Camel engine supply.
- Nothing appears before its first documented unit delivery or lingers past withdrawal; both come from the roster (§8) and the equipment table, never from code.

---

## 6. Ranks and awards

### 6.1 Ranks (junior to senior, as used by pilots)

| Service | Sequence | Notes |
|---|---|---|
| RFC / RAF (army ranks) | Sergeant, Flight Sergeant (NCO pilots); 2nd Lieutenant; Lieutenant; Captain (flight commander); Major (squadron CO); Lt-Colonel (wing); Brigadier-General (brigade) | RAF kept army ranks from April 1918; Pilot Officer etc. arrived 1919 |
| RNAS (to March 1918) | Flight Sub-Lieutenant; Flight Lieutenant; Flight Commander; Squadron Commander; Wing Commander | Merged into RAF 1 April 1918 |
| French Aéronautique Militaire | Caporal; Sergent; Adjudant; Sous-lieutenant; Lieutenant; Capitaine; Commandant | Many aces flew as NCOs (Guynemer began as caporal, Fonck as sergent) |
| US Air Service | 2nd Lieutenant; 1st Lieutenant; Captain; Major; Lt-Colonel; Colonel | |
| German Luftstreitkräfte | Flieger; Gefreiter; Unteroffizier; Sergeant; Vizefeldwebel; Feldwebel; Offizierstellvertreter; Leutnant; Oberleutnant; Hauptmann; Major | NCO pilots common; cavalry officers kept cavalry titles (Rittmeister = captain, e.g. Richthofen); Jasta leaders usually Leutnant or Oberleutnant |

### 6.2 Awards

| Nation | Award | Who / threshold | Notes |
|---|---|---|---|
| British | Mention in Despatches | Any | |
| | Military Medal, DCM | Other ranks | |
| | Military Cross | Officers to captain | Bar for second award |
| | DSO | Officers, usually captain and up | |
| | DFC, AFC / DFM, AFM | Officers / other ranks, RAF from June 1918 | |
| | Victoria Cross | Exceptional; 19 to airmen | |
| French | Croix de Guerre | Bronze star or palm per citation | |
| | Médaille militaire | NCOs (and generals) | |
| | Légion d'honneur | Chevalier, then Officier for top aces | |
| American | Distinguished Service Cross | | |
| | Medal of Honor | Luke posthumously; Rickenbacker's in 1930 | Plus French awards |
| German (Prussian) | Iron Cross 2nd then 1st Class | Nearly every frontline pilot | |
| | Knight's Cross, Hohenzollern House Order with Swords | Usual step before the top award | |
| | Pour le Mérite (Blue Max) | Officers only; 8 victories early 1916 (Boelcke, Immelmann), raised to 16, then ~20 to 30 by 1918 | Threshold is a time-indexed rule in `award_rules` |
| | Golden Military Merit Cross | NCO ceiling | |
| German (other states) | Bavaria: Military Max Joseph Order (knighthood, "Ritter von"); Saxony: Military Order of St Henry; Württemberg: Military Merit Order; Baden: Zähringer Lion | By pilot's home state | |

Rule table format:
```
award_rules(award_code, nation, rank_min, rank_max, ranks_group, min_victories, requires_recommendation, prior_award_required, date_from, date_to, source_ref)
```

---

## 7. Mission generation and historical accuracy

### 7.1 Sources
- Squadron Record Books and Combat Reports, UK National Archives AIR 1: daily sorties per RFC squadron, times, altitudes, serials, crews, outcomes
- RFC/RAF Communiqués ("Comic Cuts"): daily summary of every claim and loss, 1915 to 1918
- German side: Kofl and Jasta war diaries where they survive; Franks/Bailey/Guest compilations of daily victories, losses and airfield moves
- Casualties: Henshaw, *The Sky Their Battlefield* (RFC/RAF, by date); *Casualties of the German Air Service*
- Weather: Met Office Western Front observations in AIR 1; Communiqué "no flying" notes
- Front lines and objectives: trench map series by date; *The War in the Air* (Jones)

### 7.2 Three layers, in priority order
1. **Scripted historical days** (about 60). Big operations hand-built from the record; everything the player's squadron actually flew that day is on the board.
2. **Record-driven days.** Where a squadron record book exists, the day's sorties are pulled directly; the player takes one of the real slots. Flight-mates are the people who were actually there.
3. **Rule-generated days.** Standing orders of the period: RFC dawn/mid-morning/evening patrol cycles, German Sperre barrage patrols, escort tasking tied to corps recon schedules, balloon strikes when a new balloon line goes up, ground attack when the front-line dataset shows movement. Weather from the daily record, serviceability roll per aircraft.

### 7.3 Things to get right that Red Baron did not
- Prevailing westerly wind: RFC fought over German lines and fought the wind home; Germans mostly fought over their own side
- Corps recon as the real job: escort and recon are the bulk, dogfights the exception
- Timing: Jastas engaged RFC dawn patrols in the morning; evening light favoured the west-facing attacker
- Archie and balloon positions from trench maps

### 7.4 Fidelity tagging
Each briefing carries a tag: documented / reconstructed / generated. Records are thin for many German units and most French escadrilles, and none give exact routes. Say so in-game.

### 7.5 Data tables
```
mission_types(code, side, min_date, max_date, altitude_band_m, formation_size, duration_min, historical_frequency)
daily_ops(date, squadron_id, sortie_time, type, count, target_area, fidelity, source_ref)
weather_daily(date, cloud_base_m, visibility_km, wind_dir_deg, wind_ms, flyable)
standing_orders(wing_id, date_from, date_to, patrol_slots_json)
```

### 7.6 v1.0 research scope
Digitise one year of record books for one RFC squadron (56 or 60), one Jasta (11 or 5), one escadrille (SPA 3). About 200 h of research. Generator itself about 300 h. Community/modders extend from there.

---

## 8. Aircraft

### 8.1 v1.0 roster

| Tier | Central Powers | Entente |
|---|---|---|
| Hero flyable (6) | Fokker Dr.I, Albatros D.Va, Fokker D.VII | Sopwith Camel, S.E.5a, SPAD XIII |
| Standard flyable (6) | Fokker E.III, Albatros D.III, Pfalz D.IIIa | Nieuport 17, Sopwith Pup, Bristol F.2b |
| AI-only (8) | Halberstadt D.II, Rumpler C.IV, DFW C.V, Gotha G.V | R.E.8, F.E.2b, DH.4, Nieuport 28 |

Rationale: covers the full timeline and every handling archetype (wing-warp, rotary, inline, two-seater). Camel and Dr.I are the marketing aircraft.

### 8.2 Period type list (for roster database, AI-only expansion and modding)
Roughly 150 operational types 1914 to 1918; several hundred with prototypes and trainers. This is the operational set by nation and role, in rough service-entry order.

**Britain (RFC, RNAS, RAF)**
Single-seat fighters: Sopwith Tabloid, Bristol Scout, Martinsyde S.1, Airco DH.2, F.E.8, B.E.12, Sopwith Pup, Sopwith Triplane, Airco DH.5, Martinsyde G.100/G.102 Elephant, S.E.5, S.E.5a, Sopwith Camel (F.1, naval 2F.1), Sopwith Dolphin, Sopwith Snipe, Bristol M.1C (Middle East). RFC also flew Nieuport 11/16/17/23/24/27 and SPAD VII.
Two-seat fighters: Vickers F.B.5 Gunbus, F.E.2b, F.E.2d, Sopwith 1½ Strutter, Bristol F.2A/F.2B.
Reconnaissance and artillery observation: B.E.2a/b/c/d/e, Avro 504 (early), R.E.7, Armstrong Whitworth F.K.3, F.K.8, R.E.8, Airco DH.1.
Bombers: Airco DH.4, DH.9, DH.9A, F.E.2b (night), Handley Page O/100, O/400, Blackburn Kangaroo (coastal). V/1500 and Vickers Vimy missed the war.
Naval: Sopwith Baby, Sopwith Schneider, Short 184, Short 320, Fairey Campania, Felixstowe F.2A, F.3, Curtiss H-12, Beardmore W.B.III, Sopwith Cuckoo (October 1918).

**France**
Fighters: Morane-Saulnier L, N, P, AI; Nieuport 10, 11, 12, 16, 17, 21, 23, 24, 27, 28; SPAD VII, SPAD XII (37 mm cannon), SPAD XIII, SPAD XVII; Hanriot HD.1.
Reconnaissance: Blériot XI, Morane-Saulnier L and BB, Caudron G.3, G.4, G.6, R.4, Farman MF.7, MF.11, HF.20, F.40, Dorand AR.1/AR.2, Sopwith 1A2, SPAD XI, Salmson 2 A2, Breguet 14 A2, Caudron R.11 (escort gunship).
Bombers: Voisin III, V, VIII, X; Breguet-Michelin BM.IV; Paul Schmitt 7; Letord 1 to 5; Breguet 14 B2; Farman F.50.

**Germany**
Fighters: Fokker E.I to E.IV, Pfalz E.I to E.IV, Halberstadt D.II, D.III, D.V, Albatros D.I, D.II, D.III, D.V, D.Va, Fokker D.I to D.V, Roland D.II, D.III, D.VIb, Fokker Dr.I, Pfalz D.III, D.IIIa, Siemens-Schuckert D.I, D.III, D.IV, Fokker D.VI, Fokker D.VII, Pfalz D.VIII, D.XII, Fokker D.VIII (E.V), Junkers D.I, Rumpler D.I.
Two-seat fighter and ground attack: Halberstadt CL.II, CL.IV, Hannover CL.II, CL.III, CL.IIIa, Junkers J.I, Junkers CL.I, AEG J.I/J.II, Albatros J.I.
Reconnaissance: Albatros B.II, C.I, C.III, C.V, C.VII, C.X, C.XII; Aviatik B.I, C.I, C.III; AGO C.IV; LVG B.I, C.II, C.V, C.VI; DFW C.V (most numerous German type); Rumpler C.I, C.IV, C.VII, C.VII Rubild; Roland C.II Walfisch; Halberstadt C.V.
Bombers: AEG G.IV, Gotha G.II, G.IV, G.V, Friedrichshafen G.II, G.III, Zeppelin-Staaken R.VI and other R-types, Siemens-Schuckert R-types; Zeppelin and Schütte-Lanz airships.
Naval: Albatros W.4, Hansa-Brandenburg W.12, W.19, W.29, W.33, Friedrichshafen FF.33, FF.49.

**Austria-Hungary**
Fokker A.III (E.III), Hansa-Brandenburg D.I, Aviatik (Berg) D.I, Albatros D.III (Oeffag), Phönix D.I, D.II, D.III; Hansa-Brandenburg C.I, Lloyd C.II to C.V, Lohner B and C types, Aviatik C.I, Ufag C.I, Phönix C.I; Lohner L flying boats.

**Italy**
Nieuport-Macchi 11 and 17, Hanriot HD.1, SPAD VII and XIII, Ansaldo A.1 Balilla, Ansaldo SVA.5, SVA.9, SVA.10; SAML S.1/S.2, Pomilio PC, PD, PE, SIA 7B, Fiat-Farman types; Caproni Ca.1/Ca.3, Ca.4, Ca.5; Macchi L.3, M.5, M.7.

**Russia**
Sikorsky Ilya Muromets, Anatra D and DS, Lebed XII, Nieuport and Morane licence types, Grigorovich M-5 and M-9.

**United States**
Nieuport 28, SPAD XIII, Sopwith Camel, S.E.5a, Salmson 2 A2, Breguet 14, DH-4 Liberty (only US-built combat type), Caproni Ca.5, Curtiss JN-4 (training); Navy: Curtiss H-16, HS-1/HS-2, F-5L.

**Belgium**
Farman HF.20, Nieuport 11, 17, 23, Sopwith 1½ Strutter, Hanriot HD.1, Sopwith Camel, SPAD VII and XIII, Breguet 14.

Roster database fields: `aircraft(id, type, nation, role, service_from, service_to, engine, power_kw, armament, production_count, tier, jsbsim_xml, model_asset)`.

---

## 9. Aircraft art pipeline (hero tier)

### 9.1 What hero quality means for a WW1 aircraft
The look is doped linen over wood; cheap models get this wrong.
- Translucent fabric: two-sided subsurface material with rib-shadow mask; light through the wing shows ribs and spar
- Sagging fabric between ribs, frayed stitching, dope brush strokes, patched bullet holes
- Wood: plywood grain on Albatros and Pfalz fuselages, varnished struts with visible laminations
- Metal: castor-oil staining behind the cowl, exhaust soot, oil drips, prop-thrown dirt
- Rigging: 60 to 120 individual flying and landing wires with turnbuckles; control cables that move with the stick
- Engine: full rotary with rotating cylinders visible through cowl cutouts; inline Mercedes with valve gear
- Cockpit: every instrument, Aldis sight, ammo counters, fabric interior, pilot with moving arms and head
- Damage as geometry: fabric tears, exposed ribs, wing shedding along the actual spar

### 9.2 Pipeline
1. Reference: Windsock Datafiles for drawings to the rib; museum photogrammetry (Shuttleworth, Old Rhinebeck, Musée de l'Air, RAF Museum Hendon, Deutsches Museum, The Vintage Aviator NZ). ~300 photos per aircraft, mirrorless camera, RealityCapture.
2. High-poly in Blender/ZBrush, Nanite import; no retopology for exteriors.
3. Fabric sag in Marvelous Designer, baked to mesh.
4. Substance Painter with a shared WW1 material library (linen, dope, plywood, brass, steel, castor oil) so all 20 aircraft read as one family.
5. Rigging wires as procedural splines with a wire-vibration shader; cables as cable components driven by control input.
6. UE5 Substrate for fabric subsurface and dope sheen; RTX Direct Illumination for wire shadows on the wing.

### 9.3 Sourcing options

| Option | Quality | Cost per aircraft (CAD) | Recommendation |
|---|---|---|---|
| Marketplace models (Fab, TurboSquid), uprated | Medium, inconsistent | 2k to 8k | No; rigging and cockpits always wrong |
| Contract generalist artist | Good | 12k to 20k | Standard tier (6) and AI-only (8) |
| Specialist aviation artist + photogrammetry | Hero | 25k to 35k | Hero six |
| In-house artist full time | Hero, consistent | ~110k/year, ~5 aircraft/year | Best value if funded |

Build the material library and rigging tools first (~CAD 40k one-time); that is what keeps the standard tier from looking like a different game.

---

## 10. Reference harvesting

Tool: `Tools/reference/ww1_aircraft_image_harvest.py` (delivered separately).

- Pulls every image in the Wikimedia Commons category for ~170 types; falls back to a File-namespace search when a category guess misses, and logs misses to `missing.txt`
- Filters images under 800 px wide; downloads originals at 1 request/second with an identifying User-Agent
- Writes `manifest.csv`: aircraft, source, filename, dimensions, mime, licence short name and URL, author, date, credit, page URL, local path
- Expected yield: 15k to 30k images, 20 to 40 GB

Why Commons: it federates the Bundesarchiv, Imperial War Museum, Library of Congress, NARA, San Diego Air & Space Museum and Australian War Memorial collections with a licence per file. Period photos (pre-1929) are public domain and usable in-game (archive screens, loading screens). Modern museum and airshow shots are typically CC-BY-SA: fine as texture reference, not for shipping.

Second pass candidates: IWM Collections API, Europeana API. Not for scraping: Google Images, Getty, Alamy.

Where to run: workstation with Python 3.10+ and internet.
```bash
pip install requests
python ww1_aircraft_image_harvest.py --dry-run
python ww1_aircraft_image_harvest.py --out ./ref --max-per-type 400
```
Expected: `./ref/<Type>/…jpg`, `./ref/manifest.csv`, `./ref/missing.txt`. Rollback: delete `./ref`.

Texture-critical detail those photos will not give: Windsock Datafiles (paper), Vintage Aviator build blogs, own photogrammetry visits.

---

## 11. Terrain pipeline

### 11.1 Data sources (all redistributable)

| Data | Source | Licence | Resolution |
|---|---|---|---|
| Elevation | Copernicus DEM GLO-30 | Free, attribution | 30 m |
| Hydrography | OpenStreetMap (waterways only) | ODbL | vector |
| 1917 land use | Georeferenced trench maps, McMaster / National Library of Scotland | Crown copyright expired | ~1:20,000 |
| Front lines by date | Derived from trench map series | Own work | vector |
| Airfields | Cross & Cockade, Airfields of WW1 references | Own work | point |

### 11.2 Commands
Where to run: workstation with QGIS, GDAL, Python 3.11, Blender 4.x.

```bash
# 1. DEM for the sector (Ypres–Arras–Lille bbox, EPSG:4326 in, UTM 31N out)
gdalwarp -te 2.4 50.1 3.6 51.1 -t_srs EPSG:32631 -r bilinear \
  copernicus_glo30_mosaic.tif sector_dem_32631.tif
# Expected: ~4000 x 3700 px GeoTIFF, 30 m cells

# 2. Validate: Messines ridge ~80 m, Ypres town ~20 m
gdallocationinfo -geoloc sector_dem_32631.tif 2.898 50.764
gdallocationinfo -geoloc sector_dem_32631.tif 2.887 50.851

# 3. Rasterise 1917 land-use polygons (digitised in QGIS)
gdal_rasterize -a class_id -tr 10 10 -ot Byte -a_nodata 0 \
  landuse_1917.gpkg landuse_1917_10m.tif

# 4. Front-line masks, one per date
for d in 1916-07 1917-04 1917-06 1917-11 1918-03 1918-08; do
  gdal_rasterize -burn 1 -tr 10 10 -ot Byte -where "date='$d'" \
    frontline.gpkg front_$d.tif
done

# 5. Tile the DEM to 3D Tiles (cesium-native). Output: sector_terrain/tileset.json, shipped with the game
```
Rollback: all steps are pure functions of source data; delete outputs and re-run. Source rasters under Git LFS.

### 11.3 In-engine
- Cesium for Unreal, georeference origin at Ypres Cloth Hall (50.8510 N, 2.8857 E)
- PCG reads `landuse_1917_10m.tif` and `front_<date>.tif`; spawns hedgerows, woods, villages, craters by class
- Nanite on all static scatter; World Partition streaming at 2 km cells

---

## 12. Flight model, campaign data, repo

### 12.1 Flight model, structural physics, pilot physiology
Aerodynamics:
- JSBSim as a static lib in a UE5 plugin; one instance per aircraft at 120 Hz on a worker thread, interpolated to render frame
- Aircraft XML from published figures (Munson, Windsock Datafiles); estimated coefficients flagged in XML comments
- Rotary: gyroscopic moment = I_engine × ω_engine × (pitch or yaw rate); Camel nose drops turning right and rises turning left; JSBSim 1.3.3 has this sign reversed and the model corrects it; departure and spin in the climbing right turn comes from the model, not a script
- Validation per aircraft: max speed at 0 and 3,000 m, time to 3,000 m, stall speed, service ceiling; each within 5 %; CI fails the build otherwise

Structural layer (real consequences; JSBSim is rigid, this sits on top):
- Load-factor envelope per type from the Datafiles: ultimate roughly +5 to +8 g, negative far lower; exceed it and the structure fails along the real load path
- Vne per type, with a flutter term above it for the single-spar sesquiplanes; fabric and rib failure above Vne on all types
- Asymmetric loads in rolls at speed; wire-braced load paths, so a cut flying wire lowers the limit
- Rotary over-speed in dives: thrown cylinders, seized crank, fire
- Failure is progressive and audible: creaks, wire twang, fabric ripple, crack, shed
- Thresholds live in `Data/aircraft/aircraft_structural.csv` (slug, g_pos_ult, g_neg_ult, vne_kmh, flutter_kmh, failure_mode, date_from, date_to, source_ref); the validation suite adds a dive test: each type fails at its documented speed ±5 %

Documented type-specific failures modelled:

| Type | Historical failure | Model |
|---|---|---|
| Albatros D.III / D.V | Lower-wing flutter and failure in dives (single-spar sesquiplane) | Vne + flutter term; lower wing sheds |
| Nieuport 17 / 27 | Lower wing shed in high-speed dives | Same, lower threshold |
| Fokker Dr.I | Upper-wing attachment and rib failures, Oct–Nov 1917 | Date-dependent limit until the fix |
| SE5a, Fokker D.VII | Robust; dive limits beyond combat speeds | High Vne, fabric strip on overspeed |
| DH.2, F.E.2b | Pusher structural limits in dives | Vne |

Pilot physiology (no g-suit, no oxygen, open cockpit):
- Grey-out and blackout under sustained positive g; red-out under negative
- Cold and hypoxia above ~4,500 m degrade reaction time and control precision with time at altitude
- Wounds from §12.1 damage model reduce control authority and can end the sortie

### 12.2 Campaign data model
```
pilots(id, name, nation, squadron_id, rank, victories, status, date_status_changed, is_historical, ace_profile)
squadrons(id, designation, nation, wing_id, airfield_id, aircraft_type, sector, date_from, date_to)
wings(id, designation, nation, sector, date_from, date_to)
airfields(id, name, lat, lon, elevation_m, nation, date_from, date_to)
missions(id, date, squadron_id, type, target_lat, target_lon, result, fidelity, source_ref)
awards(id, pilot_id, award_code, date, citation)
award_rules(...)                      # §6.2
rank_rules(nation, rank_from, rank_to, min_days, min_sorties, requires_command_slot, source_ref)
reputation_events(id, date, delta, reason)
front_lines(date, geometry)
player_log(date, event_type, detail)
```
All rule tables JSON, moddable. Historical order of battle generated by Python from curated CSV; never hand-edited in-engine.

### 12.3 Repo layout
```
above-the-lines/
  Engine/                 # UE5 NvRTX source (submodule, pinned)
  Game/
    Plugins/JSBSimFlightDynamicsModel/
    Plugins/CesiumForUnreal/
    Content/PCG/
    Content/Aircraft/
    Content/Materials/WW1Library/
  Data/
    terrain/              # GeoTIFFs, GPKG, 3D Tiles (LFS)
    campaign/             # CSV sources, JSON rule tables, digitised record books
    aircraft/             # JSBSim XML, roster CSV
    reference/            # manifest.csv only; images stay out of the repo
  Tools/
    terrain_pipeline/
    campaign_gen/
    fm_validate/
    reference/            # ww1_aircraft_image_harvest.py
  docs/
```

---

## 13. Effort and cost estimate

Assumptions (all weak until Phase 0 completes):
- Solo lead with UE5/C++ experience, part-time through Phase 1, full-time after; lead salary not counted
- Specialist aviation artist CAD 30k per hero aircraft; generalist CAD 16k per standard flyable, 10k per AI-only
- Audio CAD 6,000 per engine family; research CAD 40/h
- Own RTX 4080-class workstation; one RTX 3060 test machine to buy

| Phase | Lead effort | Contract cost (CAD) | Confidence |
|---|---|---|---|
| 0 Spike | 120 h | 0 | High |
| 1 Terrain | 400 h | 4,000 village kit | Moderate |
| 2 Flight/damage | 600 h | 0 | Moderate |
| 3 AI | 700 h | 0 | Low |
| 4 Career, awards, missions | 800 h (500 career + 300 generator) | 8,000 research (200 h) + 2,000 rules sourcing | Moderate |
| 5 Art/audio | 400 h supervision | Hero 6 × 30,000 = 180,000; standard 6 × 16,000 = 96,000; AI 8 × 10,000 = 80,000; material library + rigging tools 40,000; audio 5 × 6,000 = 30,000 | Moderate |
| 6 Polish | 400 h | 8,000 QA | Low |
| Hardware | | 1,500 | High |
| **Total** | **~3,400 h** | **~450,000** | |

Photogrammetry travel for the hero six (UK, France, Germany, NZ or US) not included; budget CAD 15,000 to 25,000 or rely on Datafiles and existing scan sets.

Scope drivers: each additional standard flyable is CAD 16,000 plus 40 h of tuning; each additional hero is 30,000 plus 60 h. Multiplayer would add 1,500 h and is excluded for that reason.

Alternative: in-house artist at CAD 110k/year for 2.5 years covers all 20 aircraft at consistent quality for ~275k, if the project is funded. Recommended over contracting if funding exists.

---

## 14. Licensing and legal

| Item | Status | Action |
|---|---|---|
| Unreal Engine | 5 % royalty above USD 1M gross | Accept |
| NvRTX branch | Free with UE licence | Accept |
| JSBSim | LGPL 2.1 | Dynamic link or ship modified source; confirm with counsel |
| Cesium for Unreal | Apache 2.0 | Accept |
| Cesium ion / Google 3D Tiles | Streaming only; non-commercial on Community tier | Prototype only |
| Copernicus DEM | Free, attribution | Credits |
| OSM | ODbL | Attribution; share-alike on derived hydrography only |
| Trench maps | Crown copyright expired | Verify per collection |
| Commons images | Per-file licence in manifest | PD in-game; CC-BY-SA reference only |
| AIR 1 records | Crown copyright, Open Government Licence for most | Verify per piece; cite |
| "Fokker" | Live trademark (Fokker Technologies) | Legal review before release |
| Title "AboveTheLines" | Unchecked; "Red Baron" is a live trademark (Sierra/Activision, Red Baron pizza) and Red Baron II already exists (1997), so no title of that shape | Trademark search |

---

## 15. Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | AI never feels like a human opponent | High | Critical | Phase 3 exit hard-gated; second AI iteration budgeted |
| 2 | JSBSim rotary/gyro behaviour insufficient | Medium | High | Custom moment term in Phase 0; custom FM only if spike fails |
| 3 | Hero art cost overruns | High | High | Fixed price per aircraft; start with Camel and Dr.I, add on schedule |
| 4 | Record-book digitisation slower than planned | Medium | Medium | Three squadrons in v1.0; generated layer covers gaps honestly |
| 5 | NvRTX branch lags UE mainline | Medium | Medium | Pin engine per phase |
| 6 | Command-tier simulation of unflown flights too slow | Medium | Medium | Abstract resolver for off-screen flights, full AI only near player |
| 7 | Period land-use digitising overruns | Medium | Medium | 30 × 30 km core first |
| 8 | Trademark on "Fokker" or title | Low | Medium | Legal review at Phase 4; rename list ready |
| 9 | Solo-dev burnout | High | Critical | Phase gates; quick-mission early access at month 18 if career slips |
| 10 | Performance on minimum spec | Medium | Medium | Nanite + DLSS; 3060 testing from Phase 1 |

---

## 16. First 30 days

1. Fork NvRTX UE5 branch, build, confirm DLSS FG in a blank level. (Days 1 to 3)
2. Build JSBSim as a static lib, write the UE5 bridge plugin, get a cube flying. (Days 4 to 10)
3. Camel XML from published data, rotary gyro term, fly it. (Days 11 to 18)
4. Cesium for Unreal, Google tiles over Ypres, fly the Camel over the real salient. Screenshot, then plan its deletion. (Days 19 to 21)
5. First AI Albatros on a minimal behaviour tree. (Days 22 to 30)
6. Kick off the reference harvester in the background (day 1); order Windsock Datafiles for the hero six.
7. Go/no-go review at day 30 against Phase 0 exit criteria.

---


*End of document.*
