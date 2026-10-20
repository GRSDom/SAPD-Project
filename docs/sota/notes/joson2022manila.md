# joson2022manila

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** M. J. M. Joson, C. P. Cayetano, J. Dionisio, J. R. T. Belen, E. Q. Ramirez, J. R. Bermudez, R. R. H. Guadana, "Manila Crossing: A Design of a Retro 2D Gamified Learning as a Solution for Educational Virtual Tour in the Pandemic Period", 2022 IEEE 14th International Conference on Humanoid, Nanotechnology, Information Technology, Communication and Control, Environment, and Management (HNICEM), December 2022, pp. 1-6 (Zotero key 9BDGGGPI)
- **DOI / URL:** 10.1109/HNICEM57413.2022.10109529 / https://ieeexplore.ieee.org/document/10109529/
- **Stream:** S1
- **Peer-reviewed:** unknown (IEEE conference proceedings; the PDF does not describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20. The PDF is 6 pages with a two-column layout, so the text layer interleaves the columns. Pages 3-5 were also read as page images (Figures 2-7 are flagged as garbled in the text layer; Figures 2 and 3 were viewed on p. 4). Quotes below were confirmed with `--find` as phrases in the text layer, and by eye on the page images where a sentence crosses columns or pages.
- **Verified by:**

## Claim

The paper presents the design of Manila Crossing, a single-player 2D pixel-art adventure for primary pupils, built with the Godot engine, as a substitute for school field trips during the pandemic. Players walk around three maps modelled on Manila parks and public places, talk to non-player characters for hints and collect three relics per stage; each relic shows a historical fact. The game is described as "offline" because it is a stand-alone mobile game. It is a design description only: it reports no evaluation, no participants and no results, and it does not use the player's real location.

## Key passages

Offline operation and progress

- pp. 3-4: "Manila Crossing is an offline mobile game that can be played by users without internet connection, the purpose of an offline game is to help the user to play the game in single player mode and have the freedom to explore the maps" – the only statement of what "offline" means. The sentence continues across the column and page break (p. 3 right column into p. 4 left column). Nothing explains how the app is delivered or installed, and no storage technology, service worker or sync is mentioned (searches for "sync", "storage", "saved" and "cloud" find nothing in the PDF text).
- p. 4: "if the player has played the game before, he/she could just go to Load Game, and choose whichever game file the player would like to continue." – progress is kept as game files chosen from a Load Game menu. Figure 2 (p. 4) draws a box labelled "Local Game Files" attached to the Load Game branch, which I read from the page image only (the text layer does not contain it). The paper does not say where these files live, what they contain or how they are written.

Game mechanics

- p. 3: "The main goal of the game is to collect historical relics that will be scattered throughout the maps; the relics will contain historical facts that will be extremely useful to the students." – the core mechanic: collect items, each carrying educational content. Appears in the methodology section (p. 3).
- p. 4: "And in every relic found, a fact about the relics will be given." – content is delivered at the moment of collection.
- p. 4: "After completing the 3 relics in the very first stage, the player can now proceed to the next stage." – linear progression through three stages of three relics each, then "the players’ score will appear" (p. 4). There are no badges, teams or rankings.
- p. 3: "The game will feature three different maps that will serve as the game's main environment, which will include parks and public sites with historical connections that are quite comparable to the real thing." – the maps are in-game pixel-art scenes (Figure 5 on p. 5 shows an example based on Rizal Park). They are not a real-world map.

Use of location

- p. 5: "This will help to be an alternative for fieldtrips that need to go to the place, and because of this, it will be safer for students because we know how dangerous it is to get sick or any virus nowadays." – the game replaces going to the site. The paper's own framing is a "virtual tour". The words "GPS", "sensor" and "geofence" never occur in the PDF text, and "location" occurs only in a generic related-work remark (p. 3) and in a reference title (p. 6).
- p. 3: "Serious games for heritage can be played while at home, in a public place, while traveling through a city, or at school." – background drawn from other work. The same paragraph, citing reference [6], names an "augmented visit (indoor or outdoor, such as visiting a city) requiring mobile devices" as one of three settings. The authors do not build that setting.

Evaluation and method

- p. 3: "Implementation - It will be implemented when the game is finished, and we have game trial or so-called beta games that will test our game to our client if they want the game or if there are some changes needed to do it." – the testing step is written in the future tense. The paper says it "used mixed methodology" (p. 3) but reports no survey, instrument, participant count or result; searches for "survey", "questionnaire", "respondents", "participants" and "results" find nothing.
- p. 3: "Manila Crossing was created using a software application called Godot, a cross-platform, free and open-source game engine that is designed to create 2D and 3D games targeting PC games, mobile and Web." – a game-engine build, not a web app. The development process follows ADDIE (Fig. 1, p. 3), with a school (Muntinlupa Cosmopolitan School) as client.

## Relevance to us

Little direct support for the architecture. It is a low-evidence example of the "offline heritage game for young learners" idea, and it shows what the offline-only end of the design space looks like.

- Offline-first PWA (ADR 0001, brief question "what exactly must work offline"): the game works offline simply because everything is on the device and no server exists. It has no sync, no conflict handling and no server-side state, which are the hard parts of our driver. It gives no evidence on caching, storage or reconciliation, so it does not support or challenge ADR 0001 or any later sync ADR.
- Geolocation event processing (ADR 0003): not applicable. There are no geofences and no physical visit; the "virtual tour" is the opposite of our premise that players unlock content by physically reaching a POI. It can serve as a contrast case: a heritage game that removes the need to travel.
- Game mechanics (brief scope): the "collect a relic, read a fact" loop, and three stages of three relics each, is a simple pattern for tying content to collectable items. Our POI-unlocks-story/quiz/mission model covers the same idea, with the unlock coming from presence instead of in-game walking. The paper adds nothing on points, badges or teams.
- Limits of transfer: single player, children, a native Godot build, a pandemic context, and no reported results. Any claim like "this works for learning" would have to come from other sources.

## Limitations

What the authors state:

- No limitations section. The Evaluation step (p. 3) only says the aims are "to promote and learn about historical sites", and testing is described as planned (p. 3), not carried out.

Inferred (not stated by the authors):

- No evidence that the game teaches anything: no learning measure, no user feedback, no sample, no instrument (inferred from searching the text; the Conclusion on p. 5 asserts benefits, e.g. "a strong belief to create a game that people can enjoy but also learn from is advantageous", without data).
- "Offline" means standalone single-player, not offline-first: nothing in the paper concerns storing progress for later sync or resolving conflicting data. Where saved game files live (device storage, app data) is not described.
- No location use, so nothing on geofencing, GPS accuracy, battery or privacy. This paper cannot inform gaps about location-based triggering.
- Single-player only; no teams, rankings or multiplayer, so nothing for our team mechanics.
- Weak source for design decisions: the related-work section leans mostly on web pages, blog posts, a thesis and a news article (references [3]-[6] and [8] on p. 6), with few peer-reviewed sources on heritage serious games (one is [7], a heritage-games article cited by DOI). Input for [gaps.md](../gaps.md): S1 offers no empirical evaluation of an offline heritage game and no example combining offline play with real-world location.
