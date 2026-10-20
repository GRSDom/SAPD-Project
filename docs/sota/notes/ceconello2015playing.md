# ceconello2015playing

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Mauro Ceconello, Alessandra Spagnoli, Davide Spallazzo, Umberto Tolino, "Playing design mobile serious games to valorize design culture in the urban space", 2015 Digital Heritage (conference), vol. 2, pp. 671-674, 2015 (Zotero item M84SUH8G)
- **DOI / URL:** 10.1109/DigitalHeritage.2015.7419595 / https://ieeexplore.ieee.org/document/7419595/
- **Stream:** S1
- **Peer-reviewed:** unknown (conference paper in the 2015 Digital Heritage proceedings, IEEE Xplore; neither the metadata nor the text says anything about a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page numbers below are PDF pages (1-4). The PDF text layer is fine for prose; only Fig. 1 (D.Hunt screenshots) and Fig. 2 (game kit) are flagged as garbled and were not viewed as images: nothing in this note relies on them.

## Claim

The paper describes *Play Design!*, an applied research project that produced two location-based serious games set in downtown Milan, to teach design culture to high-school students: *D.Hunt*, a single-player GPS treasure hunt, and *D.Learn*, a role-play game for teams of three that mixes a smartphone with a paper map and a card deck. Both were built on an off-the-shelf mobile-learning platform. The authors report, on the basis of ratings, informal interviews and observation, that players found the games enjoyable and reported learning, and that the physical tools helped social engagement in the team game. They state that the data is not significant quantitatively.

## Key passages

- p. 2: "only after visiting the right place and solving the clue, the following location is indeed disclosed." – D.Hunt unlocks content as a strict sequence: reaching a place and answering is the gate to the next place (a linear mission). The path has "fourteen selected locations" (p. 2), each with a question or hint tied to the place.
- p. 2: "once the player is located through the GPS, the smartphone starts the game and provides the first hint." – the only statement about how location triggers content: GPS positioning of the player starts the game. The paper gives no radius, accuracy or matching method.
- p. 2: "Each task is then assigned with a score and at the end of the game, the user is associated with a particular profile based on the achieved score." – points per task plus an end-of-game profile (a rough analogue of our badges; the paper does not use the word badge).
- p. 2: "allows to create location-based games with no coding skills." – the games were built on the Mobile Learning Academy platform, not coded from scratch. The authors justify it by limited resources and because the goal was "the testing of the potentials of location-based games to valorize design" (p. 2). The games are reachable through "the free app *Mobile Learning Academy* for iOS and Android" (p. 3), so the delivery is a native app, not a web app.
- p. 2: "the game session must start at the same time, and it lasts for one hour and a half." – D.Learn is a synchronous, supervised, team event (teams of three, "from two to four" teams, p. 2), with registration on a website and a kit handed out in Piazza Duomo. Roles inside a team: one player with the smartphone, one with a paper map who plans the strategy, one with a card deck for quizzes and the final riddle (p. 2).
- p. 3: "the team with more skills steals points from its opponent." – the team challenge: when two teams meet, a score-stealing challenge starts. Teams collect points by answering questions and "skills" by crossing reward places and challenging other teams (p. 2). Reward points are also gained "in special locations" (p. 3).
- p. 3: "The data gathered in the first year of life of the games are therefore not so significant if read from a quantitative point of view" – the evaluation. D.Hunt "has been played about a hundred times by single players" (p. 3) without supervision, so feedback is only a one-to-five star rating and short comments. For D.Learn, feedback came from "informal interviews conducted with the teams" and direct observation, and "the number of played sessions was significantly lower" (p. 3). No sample size is given for D.Learn.
- p. 3: "several young players reported an increased knowledge on design related issues" – the learning outcome is self-reported, not measured with a test.
- p. 4: "in order to collect more reliable and quantifiable data" – the authors' stated future work: more sessions of both games, and more integration between digital and physical tools.

## Relevance to us

Stream S1 (location-based games for heritage). The paper is a small design case, useful as precedent for the game structure rather than for the architecture. No ADR in `docs/decisions/` is directly supported or challenged; the closest is [ADR 0003](../../decisions/0003-geofence-event-processing.md) (geofence events) and the scope questions in `docs/project-brief.md`.

- **Content gated by place (POI) and by sequence.** D.Hunt matches our POI -> unlock -> quiz loop, and its "visit the place, solve the clue, then the next place is disclosed" chain is a single-player mission spanning several POIs (glossary: Story / Quiz / Mission). Our `poi:entered` event would be the trigger; the paper only says GPS locates the player, so it gives no evidence about geofence design.
- **Team mechanics (brief: "how teams form, what team challenges look like").** D.Learn gives one concrete answer: fixed teams of three with distinct roles, formed by registration, and a team challenge when two teams meet, resolved by stealing points. Inferred: this requires the app to know where other teams are (the smartphone player controls "the position of the other teams", p. 2), so it implies shared state and connectivity, which is in tension with offline-first; the paper does not discuss it.
- **Points and profile.** Scores per task and an end profile resemble our points and badges; no mention of rankings or badges in the text (a search for "badge" and "ranking" finds nothing).
- **Build vs reuse.** The authors chose an off-the-shelf no-code platform to focus on content and testing (pp. 2-3). We build our own PWA because the course grades the architecture; this is a contrast to cite, not a lesson for the architecture.
- **Physical tools to avoid isolation behind the screen (p. 4)** is a design hint for team challenges, not a requirement for our scope.
- **Offline-first and sync: no direct link.** The text never mentions connectivity, offline use or synchronisation (searched for "offline", "connectivity", "network", "internet": no hits).

## Limitations

Stated by the authors:

- p. 3: the first-year data "are therefore not so significant if read from a quantitative point of view"; D.Hunt feedback was limited to star ratings and short comments, and for D.Learn the number of sessions was "significantly lower" (p. 3).
- p. 3: D.Hunt ratings and comments are "not completely reliable" (stated on p. 3 as "despite not completely reliable"); the future work (p. 4) is to collect "more reliable and quantifiable data".
- p. 2: the platform was an off-the-shelf solution adopted partly because of "limited resources", and the goal was not "an innovative app".

Inferred (ours):

- Inferred: learning is self-reported through informal interviews and observation, with no pre/post test, no control group and no stated number of participants, so the learning claims cannot be used as evidence of effect size.
- Inferred: the paper says nothing about GPS accuracy, geofence size, cheating or spoofing, offline operation, or privacy of location data, which are our architectural concerns; it cannot support or challenge any of them. Candidate entry for [gaps.md](../gaps.md): empirical evidence on offline behaviour and geofence reliability in urban location-based heritage games.
- Inferred: the platform and its location mechanics are a black box in the paper, so the trigger logic (client or server) is unknown.
