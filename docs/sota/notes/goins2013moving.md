# goins2013moving

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Elizabeth Goins, Christopher Egert. "Moving beyond mobile tours: Creating hybrid spaces through narrative and gameplay in the museum collection". 2013 Digital Heritage International Congress (DigitalHeritage), vol. 1, pp. 425-428, October 2013. (Zotero metadata, item `NCVHGWWS`.)
- **DOI / URL:** 10.1109/DigitalHeritage.2013.6743773 / https://ieeexplore.ieee.org/document/6743773/
- **Stream:** S1
- **Peer-reviewed:** unknown (IEEE conference proceedings per Zotero metadata; the paper itself does not state its review process)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page convention: "p. N" is the page of the PDF file (1 to 4); the printed pages are 425 to 428. **The text layer of this PDF is unusable** (pages 1 and 4 are garbled by a font encoding problem, pages 2 and 3 have no text layer at all), so the paper was read from the four page images and every quote below was transcribed from the image by eye. `zotero-cli read --find` cannot confirm these quotes (it finds only the phrase "hybrid space" in the abstract), so each quote needs a human check against the PDF. The abstract and the figures were read; Fig. 1 to 3 show the game structure and screens and carry no data.

## Claim

The paper presents *Mosaic*, an iPod Touch game prototype for the Getty Villa museum (ancient Roman mosaics), as an example of a design strategy that creates a "hybrid space": the game blends the real gallery and a fictional world by treating real objects and fictional elements "exactly the same within the narrative logic". The game mixes a hidden-object game (the museum is the game board), role-play (the player takes the role of a Roman child) and a match-3 battle against "guardians" of real objects, and it organises the visit through quests that can be played in any order rather than a linear tour. It is a design description of a prototype that "will be" play-tested; no results are reported.

## Key passages

- p. 1 (abstract): "Mosaic attempts to create a hybrid space by blurring the line between museum and game world through integration of objects and spaces with story, user interface and game play." Why it matters: the paper's contribution, a design strategy, not a technical method or an evaluation.
- p. 1: tours have "two basic structures: linear and random"; "The downside to the linear tour is that the visitor has no freedom, they must follow the tour. The random tour, on the other hand, allows visitors complete freedom." The authors then cite the Mobile Manifesto (Proctor, as cited by the authors) for the view that a linear structure is needed to control the experience, because "a number of visitors were actually frustrated by too much freedom". Why it matters: the linear versus free-order trade-off that our missions across POIs will also face.
- p. 2, footnote 1: "Developed in Flash and Adobe AIR for iPod Touch, the game is touch-based and preloaded onto the units (no WiFi)." Why it matters: the only statement about connectivity in the paper; the game works fully without a network because everything is preloaded on a device lent by the museum.
- p. 2: "Mosaic is a mobile game prototype, not available to the general public, designed for the J. Paul Getty Trust (Getty Villa)". Why it matters: a prototype in a closed setting.
- p. 3: "Mosaic will be play tested by select audience members in a social space on iPod Touch units that the museum loans out to its visitors." Why it matters: evaluation is planned, not done.
- p. 3: "the design allows player freedom in several in-game ways: adjustment of difficulty, quest paths, and non-linear quests that can be played in any order." Why it matters: the opposite choice to a strict sequence of stages; quests are the unit that organises the visit.
- p. 3: "Quests serve to structure player experience in a number of ways: 1.) Advance the narrative 2.) Express educational content 3.) Give the player an action to accomplish that exists both in the museum and the game world." Why it matters: a compact statement of what a quest is for; maps onto our Story / Quiz / Mission content.
- p. 3: "To fulfill the quest, players must find the object within the galleries by using a map of the Getty Villa floor plan which overlays the imaginary setting from the narrative" and, in the section on levels, "Players must find the object for each quest and enter in the code attached to it. This then opens the battle screen". Why it matters: the "location" mechanic is not a position fix at all: the player proves presence at an object by typing a code attached to it, on a floor-plan map. No GPS, geofence or positioning technology is mentioned anywhere in the paper.
- p. 3: "teams can choose to compete or to work together to solve levels more efficiently. However, none of this is prescribed by the game, instead allowing players to socialize, or not, on their own." Why it matters: the only statement about teams; social play is encouraged by design, outside the game's own mechanics.
- p. 3: "educational objectives fell more directly under the affective domain of Bloom's taxonomy [12] and not "time spent with object" or cognitive domain goals. Educational goals and outcomes were developed and focused on the history of mosaics but were considered secondary to creating player engagement." Why it matters: the authors say learning is secondary to engagement and is not defined as knowledge to be tested.
- p. 2: "Assessment of student players in a classroom setting showed that they actually read narrative elements such as character dialogue and weighed the decisions required during the game." Why it matters: this is a result the authors **report from another study** (Holden and Sykes, the language-learning game *Mentira*, as cited), not from Mosaic.
- p. 4 (conclusion): "quest structures can be used to organize player experience rather than linear or branching forms of narrative". Why it matters: the paper's design recommendation.

## Relevance to us

Stream S1, loosely: the paper is about museum game design, not about outdoor location technology. No ADR is directly supported or challenged. Everything below is **inferred** unless quoted.

- **Specific answers asked for S1 papers:**
  - Offline behaviour: **one sentence only.** The game is "preloaded onto the units (no WiFi)" (p. 2, footnote 1), so it runs without a network. Nothing about synchronisation, saved progress, data collected or conflicts; the units are shared loan devices.
  - Geofence or location technique: **none.** Presence at a place is proven by finding an object and entering "the code attached to it" (p. 3); the map is a floor plan. The paper does not say why (GPS indoors is a known problem, but the authors do not state that, so it is our inference). It gives no evidence about geofence design.
  - Team or shared state: **mentioned, not implemented as a mechanic.** Groups can compete or cooperate, "none of this is prescribed by the game" (p. 3); the game "can be played simultaneously by different members of a family or group" (p. 3). No shared state, ranking or team challenge in the game is described.
  - Learning evaluation: **none.** Play-testing is future ("will be play tested", p. 3); learning goals are in the affective domain and "secondary" (p. 3).
- **Physical code as proof of presence.** A code attached to a real object is a way to validate presence that works without GPS and without connectivity. It matches the QR-code validation seen in other S1 notes (see G1 in [gaps.md](../gaps.md)) and could be an alternative or a complement to geofence matching in [ADR 0003](../../decisions/0003-geofence-event-processing.md) where GPS is weak (indoors, inside monuments). The paper does not discuss cheating: a code can be shared between players (inferred).
- **Quest as the content unit, free order.** The quest structure (advance the story, express educational content, give an action that exists in both worlds, p. 3) with free order is a counter-example to a fixed chain; for our missions it means deciding whether a mission across POIs has a required order or not. A free order also simplifies offline play (no prerequisite chain to evaluate) but weakens the narrative (inferred).
- **Hybrid space as a design goal.** Blurring real and fictional objects is a content and UI approach for the PWA's story text and map; it creates no architectural requirement (inferred).
- **Closed device loan versus bring-your-own device.** Mosaic runs on lent iPod Touch units with a preloaded game; our PWA runs on players' phones and is installed from the web. The "no WiFi" design is possible there because nothing needs to sync (inferred); ours must keep progress and reconcile it later.

## Limitations

Stated by the authors:

- p. 2 and p. 3: Mosaic is a prototype "not available to the general public" that "will be play tested" and was "designed to be audience tested" (abstract, p. 1); no results from Mosaic are in the paper.
- p. 3: learning outcomes were "considered secondary to creating player engagement".

Inferred (ours):

- Inferred: a design strategy paper with no user study, no data, no sample; it cannot be used as evidence of engagement or of learning with the approach.
- Inferred: an indoor museum gallery navigated with a floor plan; nothing transfers directly to an outdoor city game with geofences, GPS noise or walking routes.
- Inferred: no description of how game state is stored, how progress persists across sessions, or what happens on a restart; the only technical statements are the platform (Flash and Adobe AIR) and the footnote on offline use. Flash and AIR are obsolete technologies for a 2026 PWA (our remark, not the paper's).
- Inferred: the only team content is a design intention (no shared state, no ranking), so it neither supports nor challenges our team challenges (G3).
- Inferred: the text layer is unusable and the paper had to be read from page images; this note has a higher risk of transcription slips than the notes read from text.

Input for [gaps.md](../gaps.md): G1 (a museum game paper with no offline or location technique detail, apart from a one-line "no WiFi"); G2 (learning goals defined as affective and secondary, no evaluation reported); G3 (teams exist only as optional social play, no shared state). New candidate observation: proof of presence by physical code is used instead of positioning, and its cheating resistance is not discussed in the S1 papers read so far.
