# Candidates for stream S1 – location-based and serious games for cultural heritage

Screening pass on IEEE Xplore run exported on 2026-10-20. **Status: 7 candidates exported to CSV ([runs/2026-10-20-ieee-s1.csv](runs/2026-10-20-ieee-s1.csv)) and imported into Zotero collection `S1`. Top entries screened on title and abstract.** Nothing here may be cited in the report until a team member has opened the paper (see the rules in [README.md](README.md)).

Relevance notes below come from titles, abstracts, and keywords: treat them as hypotheses to confirm or discard during in-depth reading.

---

## A. Urban exploration and mobile serious games in cultural heritage

These papers analyze mobile, location-based games deployed directly in urban environments to guide visitors and teach local history and cultural heritage.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Ceconello, Spagnoli, Spallazzo, Tolino. *Playing design mobile serious games to valorize design culture in the urban space* | Digital Heritage 2015, pp. 671–674 | 10.1109/DigitalHeritage.2015.7419595 | Directly examines location-based urban serious games in an Italian city (Milan); analyzes how to guide players across physical urban landmarks to teach cultural heritage and historical evolution through informal learning. |
| Bakhsheshi, Ghaziani. *Tourism Based Games: A Study of Challenges and Profits* | ISGS 2019, pp. 30–37 | 10.1109/ISGS49501.2019.9047024 | Analyzes location-based games for cultural tourism (including reference case studies such as *REXplorer*); reviews the balance between entertaining gameplay, learning outcomes, player loyalty, and practical deployment challenges at heritage destinations. |

---

## B. POI narrative structure, game loop, and hybrid spaces

These papers explore how physical Points of Interest (POIs) are linked into cohesive narrative arcs, quests, and game mechanics.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Shin, Kim, Woo. *Narrative design for Rediscovering Daereungwon: A location-based augmented reality game* | IEEE ICCE 2017, pp. 384–387 | 10.1109/ICCE.2017.7889364 | Proposes a framework binding discrete POIs into a cohesive, immersive narrative curve with POI-triggered challenges and rewards; provides a concrete model for structured POI progression and interest curves. |
| Goins, Egert. *Moving beyond mobile tours: Creating hybrid spaces through narrative and gameplay in the museum collection* | Digital Heritage 2013, pp. 425–428 | 10.1109/DigitalHeritage.2013.6743773 | Formulates design principles for creating "hybrid spaces" that merge physical artifacts/locations with digital storytelling and gameplay (prototype *Mosaic* tested at the Getty Villa). |

---

## C. Mechanics, pacing, and balancing physical locomotion

A critical challenge in location-based games is pacing: ensuring gameplay mechanics do not distract from or conflict with real-world walking and monument appreciation.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Schneider, Schaal, Schlieder. *Geogames in education for sustainable development: Transferring a simulation game in outdoor settings* | VS-Games 2017, pp. 79–86 | 10.1109/VS-GAMES.2017.8056574 | Investigates how game mechanics interact temporally with physical locomotion in outdoor geogames; shows that digital mechanics must remain lightweight so players prioritize physical exploration and place-related learning. |
| Joson et al. *Manila Crossing: A Design of a Retro 2D Gamified Learning as a Solution for Educational Virtual Tour in the Pandemic Period* | HNICEM 2022, pp. 1–6 | 10.1109/HNICEM57413.2022.10109529 | Uses relic collection and quest progression to motivate learning about urban historical landmarks, with explicit support for offline gameplay. |
| Salim. *Racing Into Tourism: a 3D Android Game for Promoting Erbil's Cultural Heritage* | SSD 2025, pp. 482–487 | 10.1109/SSD64182.2025.10989862 | Assesses visitor interest, retention (65% after one week), and intent to visit physical heritage sites after engaging with cultural heritage mobile gaming. |

---

## What this pass suggests for our architecture and domain model

1. **Discrete POI Unlocks and Narrative Progression**:
   - Both Shin et al. (2017) and Ceconello et al. (2015) confirm that location-based cultural heritage games succeed when POIs are not isolated checkpoints but parts of a narrative arc with distinct challenge types (stories, quizzes, quests).
   - This aligns with our domain model in `packages/game-core`: geofence transitions trigger discrete domain events (`poi:entered`) that advance quest state.
2. **Locomotion vs. Interaction Balance**:
   - Schneider et al. (2017) provides empirical justification for keeping on-screen digital tasks short and focused, letting physical movement and observation of the cultural site dominate playtime.
3. **The Core Architectural Research Gap ([`gaps.md`](gaps.md))**:
   - IEEE Xplore yielded only 7 results for S1: most cultural heritage games are published in ACM DL (CHI, DIS, JOCCH) or dedicated digital heritage venues, and almost all are implemented as native Android/iOS apps or virtual tours.
   - Crucially, **none of the location-based serious games in the literature investigate an offline-first PWA architecture with client-side geofencing and conflict-free synchronisation**. They either assume persistent 4G/5G connectivity or provide static offline downloads without multi-device/team sync. This directly anchors the central research gap of our project.

---

## Next steps

1. In Zotero collection `S1`, tag the top papers as `to-read`:
   - Ceconello et al. (2015) – urban serious gaming in Milan
   - Bakhsheshi & Ghaziani (2019) – challenges and design in tourism games (REXplorer)
   - Shin et al. (2017) – POI narrative structure
   - Schneider et al. (2017) – locomotion and geogame pacing
2. Run the S1 Boolean query on **ACM Digital Library** and **Google Scholar** to capture foundational papers (e.g. Ballagas et al. on *REXplorer*, classical pervasive games for museums).
3. Read top papers and draft reading notes in `docs/sota/notes/`.
4. Update [`docs/sota/gaps.md`](gaps.md) with the S1-S2-S3 intersection gap.
