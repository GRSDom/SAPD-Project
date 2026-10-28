# shin2017narrative

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** J. Shin, J. Kim, W. Woo. "Narrative design for Rediscovering Daereungwon: A location-based augmented reality game". 2017 IEEE International Conference on Consumer Electronics (ICCE), pp. 384-387, January 2017. (Zotero metadata, item `KV2NBNEK`.)
- **DOI / URL:** 10.1109/ICCE.2017.7889364 / https://ieeexplore.ieee.org/document/7889364/
- **Stream:** S1 (also touches S5, AR for heritage, but only as a design)
- **Peer-reviewed:** unknown (IEEE conference proceedings per Zotero metadata; the paper itself does not state its review process)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page convention: "p. N" is the page of the PDF file (1 to 4); the printed pages are 384 to 387. The text layer is readable for prose; Fig. 1 to 4 and Table 1 and 2 are garbled in the text and were not viewed as images: nothing in this note relies on them except the level table (Table 2), whose content is also described in prose on p. 4. All quotes below were confirmed on the stated page with `zotero-cli read KV2NBNEK --find`.

## Claim

The paper proposes the narrative design of *Rediscovering Daereungwon*, a first-person AR role-playing game for a Korean tomb complex (Gyeongju, Silla dynasty) in which the visitor is a "scavenger" who walks from the entrance to the innermost tomb. Three Points of Interest (PoIs) become three sequential game levels with escalating challenges, and the story arc is laid out with the Memorable Experience Design (MED) framework and Schell's Interest Curve (both taken from Bulencea and Egger, 2015, as cited by the authors). It is a design paper: the authors say that the implementation and the user evaluation are future work (p. 4).

## Key passages

- p. 1: "few have stressed the role of an overarching narrative based on the PoI features withins the heritage space" (typo "withins" is in the original). Why it matters: the gap the authors claim for themselves, a narrative that binds the PoIs together and follows the navigation route, as opposed to isolated information or quizzes per PoI. The related work on p. 1 reads three AR heritage applications and faults them for lacking a narrative that considers routes (Alba Iulia: lacks "pre-designed narratives that consider the navigation routes"), or for not taking trajectories into account (a garden heritage app in Portugal, per the paper: "it does not fully take into account the trajectories").
- p. 2: "Every element of the game will be wrapped inside a consistent, continuous narrative from the moment the visitor initiates the game upon entering the site until its termination at the exit of the site." Why it matters: the whole visit is one story with a defined start and end, not a set of independent unlocks.
- p. 2: "The order in which the three PoIs are navigated from entrance to exit aligns with the overarching progression of the game narrative." Why it matters: the visiting order is part of the design; PoIs are "sequentially laid-out stages" (p. 2). A mission that spans several POIs, with a fixed order.
- p. 3: "This curve is also aligned with the spatial progression of the navigational route the player has to take." Why it matters: difficulty and emotional intensity are mapped on the physical route (the Interest Curve, the MED "life jackets" and "easter eggs", p. 3), a content-design method rather than a technical one.
- p. 4: "It is impossible to play level 2 without having played level 1" and "it is much easier to play level 3 having played level 2". Why it matters: the only mechanical rule in the paper: progress carries over through rewards (a shovel from level 1 is needed in level 2; "gold coins earned from the previous level" buy weapons and armor in level 3, p. 4). It is a prerequisite and carried-over-state rule, described in prose; no data model.
- p. 4: "Once the player exits Daereungwon after the succession of challenges, all the treasures disappear from the game application." Why it matters: in this design the progress is deliberately not kept after the visit (the opposite of a persistent passport).
- p. 1: "It will operate within the grounds of the complex, with visual markers detected by outdoor GPS installed at various locations of the site to augment game content on the visitors' handheld mobile devices." and p. 2: "Markers installed at the PoIs and other locations in the routes that link them with additional augmented content." Why it matters: the only statements about how the game finds the player. The wording ("visual markers detected by outdoor GPS") is unclear: markers are physical objects installed on site, GPS is named as the detection system, and the paper never explains the mechanism. No radius, accuracy or matching rule is given.
- p. 2: "individually operated on the visitors' own devices". Why it matters: a single-player game on the visitor's phone (the paper does not mention teams, see Limitations).
- p. 1: "the effect of an integrated, cohesive narrative centered around the main PoIs ... on visitor engagement and immersion will be examined". Why it matters: the research question is stated but not answered here.
- p. 4: "The actual implementation of this AR-driven mobile system, accompanied by visual markers detected with an outdoor GPS system, is left for future work" and "Proving the validity of this approach with a sound user evaluation method will also be important". Why it matters: confirms there is no system and no evaluation in this paper.

## Relevance to us

Stream S1, with a limited fit: the paper is about narrative content design, not architecture. No ADR is supported or challenged directly. Everything in this section is **inferred** unless it quotes the paper.

- **Specific answers asked for S1 papers:**
  - Offline behaviour: **not discussed.** The text never mentions connectivity, network, offline use or storage (a search of the text layer for "offline", "network", "internet", "server", "connectiv", "wifi", "team", "ranking", "radius", "geofenc", "accuracy", "privacy" and "cheat" finds nothing).
  - Geofence or location technique: **not discussed in any usable way.** GPS is named only in the sentence about "visual markers detected by outdoor GPS" (p. 1, p. 4); no geofence, radius, accuracy or trigger rule is described. It cannot inform [ADR 0003](../../decisions/0003-geofence-event-processing.md).
  - Team or shared state: **not discussed.** The game is operated "individually" on the visitor's own device (p. 2); there are no teams, rankings or shared state.
  - Learning evaluation: **none.** Content aims at "heightening the understanding and awareness of the historical context" (p. 2), but no test, study or data is reported; the user evaluation is future work (p. 4).
- **Sequence of POIs as a mission with prerequisites.** The three-level chain with carried-over rewards is a concrete example of the "mission spanning several POIs" of our glossary. In our architecture such a rule would live in `packages/game-core` and be evaluated from the player's local facts (visited POIs, rewards), so it works offline; the paper itself says nothing about where the rule runs.
- **Contrast with persistent progress.** The design wipes the rewards at the exit (p. 4); our passport keeps progress and syncs it, so the "treasures" of such a design would need an explicit decision on what persists and what is session-only (inferred).
- **Content-design hint, not a requirement.** The MED framework and the Interest Curve (rise and fall of difficulty, rest moments, rewards between challenges, p. 3) could guide how we order the quizzes and stories of a route; this belongs to the game-design brief, not to the architecture. We have not read Bulencea and Egger, so what the framework says beyond this paper's summary is unverified.
- **S5 (AR) angle.** The paper uses AR as the presentation layer on top of the PoIs. The AR technique (markers, tracking, outdoor accuracy) is not described, so it gives no evidence for an AR ADR.

## Limitations

Stated by the authors:

- p. 4: "The actual implementation ... is left for future work"; the user evaluation is future work ("Proving the validity of this approach with a sound user evaluation method will also be important"). The paper calls itself "the first step in this endeavor" (p. 4).
- p. 4: "a more detailed plan of the interactive elements in the narrative design" is also left for future work.

Inferred (ours):

- Inferred: no implemented system, no pilot, no user, no data. The title says "location-based augmented reality game", but what the paper delivers is a narrative and level design; it cannot be cited as evidence that the approach engages visitors or teaches history.
- Inferred: the location mechanism is an unexplained "outdoor GPS" plus markers; nothing about GPS error, matching radius, or what happens when the fix is poor or absent. It cannot support or challenge any decision on geofencing.
- Inferred: nothing about offline use, sync, privacy of location, cheating, teams or competition.
- Inferred: single-site, three-PoI design in a specific cultural context; whether the narrative method scales to a city with many POIs and a free route is not argued (the route here is a fixed linear sequence).
- Inferred: the reference list on p. 4 looks unreliable (author names and venues are scrambled in the PDF text, e.g. one entry carries a 1955 date, and the numbers used in the related-work text do not match the order of the list); do not take bibliographic details of Sabou and Maiorescu, Guimar and Figueiredo or Harrd from this paper without opening the originals.

Input for [gaps.md](../gaps.md): reinforces G1 (a heritage location-based game paper that says nothing about offline behaviour or geofence reliability) and G2 (no learning evaluation), and G3 is not touched (single player). New candidate observation: some S1 papers are design-only proposals without an implementation; "evidence" from S1 is often a concept, not a measured system.
