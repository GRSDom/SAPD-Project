# schneider2017geogames

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Joachim Schneider, Steffen Schaal, Christoph Schlieder, "Geogames in education for sustainable development: Transferring a simulation game in outdoor settings", 2017 9th International Conference on Virtual Worlds and Games for Serious Applications (VS-Games), pp. 79-86, 2017 (Zotero item HKCR9QF4)
- **DOI / URL:** 10.1109/VS-GAMES.2017.8056574 / https://ieeexplore.ieee.org/document/8056574/
- **Stream:** S1
- **Peer-reviewed:** yes (conference paper in the VS-Games proceedings, IEEE; Zotero itemType conferencePaper). The paper itself does not describe the review process.
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Reading note on the PDF: the text layer of this PDF is garbled (the body text of pages 1-8 comes out as shifted characters; only the abstract was readable and `zotero-cli read --find` matched only an abstract phrase). All pages were therefore read as page images and the quotes below were transcribed from the images. They could NOT be confirmed with `--find`, so the verifier should check each one by eye. Page numbers are PDF pages (1-8); the printed page number is the PDF page plus 78 (PDF p. 1 is printed p. 79).

## Claim

The authors design a smartphone Geogame ("Simulation Geogame") in which a simplified forest-management simulation (balancing timber income and the wildcat population) is played in short slots between outdoor, place-based tasks. They compare it with a structurally similar digital treasure hunt without the simulation, in a field study with 264 German secondary school students. Overall enjoyment did not differ significantly between the two games; the simulation was nevertheless liked and playable, although it took only about 3% of playing time, most of which went to walking. The study measures enjoyment and perceived autonomy, not learning gains.

## Key passages

- p. 1: "Geogames, that is, location-based games played in outdoor environments, have been shown to support a wide range of learning experiences in areas such as cultural heritage and biodiversity." – the paper's own definition of a Geogame (abstract; the only passage confirmed by `--find`). It also names cultural heritage explicitly as a learning area.
- p. 2: "Embedded in a framing narrative players are directed to real places outdoors to solve specific tasks affecting the “virtual” game on the smartphone." – how a Geogame couples the physical and the virtual: real places carry tasks that feed the on-screen game. Same page: designing one means "defining a consistent set of learning outcomes, conceiving well-balanced game mechanics, and finding a suitable geographic playing field", organised in three levels (performative, narrative, ludic; Fig. 1).
- p. 4: "For getting access to the simulation, players have to move on to a specific place and solve one of the place-based tasks in the field. Thus, advancing and succeeding in the simulation game is directly connected to outdoor locomotion and the solving of tasks in the field." – the core mechanic: location-based tasks gate each simulation session. The paper gives no geofence or position-matching mechanism; Fig. 4 shows a task confirmed by scanning a QR code, and p. 5 says the game client "logged the GPS tracks and game actions".
- p. 4: "The players of the Simulation Geogame were free to choose the order, in which they visited the geographic places where they solved the tasks." – the treasure hunt used a fixed linear order (p. 4: "for technical reasons linked to the editor, the players of the treasure hunt had to accomplish the place-based tasks in a fixed order"). Free order versus linear order is the one structural variable besides the simulation.
- p. 3: "Both games are designed for 90 – 120 minutes duration played in teams of 3-4 students with one smartphone shared by each team. The total walking distance in both games is about 4 km." – session format: one shared phone per team, which is a team-play precedent. The tasks were place-based, such as taking photos of the habitat or recording an argument at a stack of wood (p. 3).
- p. 5: "Participants of the study were secondary school students from Germany (N=264, age 12.19±1.23)" – sample, with teams assigned randomly to a game right before the assessment (n=120 treasure hunt, n=144 Simulation Geogame; p. 5). Method: short version of the Intrinsic Motivation Inventory (interest/enjoyment subscale, 4 items, Cronbach's alpha 0.87; perceived choice, 3 items, alpha 0.70; 5-level Likert), a school mark from 1 to 6, a multiple-choice "which parts did you like" question, plus GPS and action logs.
- pp. 5-6: "For the whole sample, the test was not significant for the IMI scale and the school marks" (p. 5), then Table II (p. 6): enjoyment 3.86±1.04 vs 3.67±1.08 for the whole sample; in the general-education sub-sample (n=62) 4.19±0.76 vs 3.24±1.22, p<0.01. Perceived autonomy did not differ either, so "research question 2 has to be rejected" (p. 6). Table III (p. 6): the simulation was chosen by 57 of the 144 Simulation Geogame players (39.6%), "Navigate with GPS" by 105 (72.9%).
- p. 6: "the time ratios compare roughly as 1 : 9 : 24" – median time on simulation tasks, place-based tasks and physical locomotion, from the logs of 114 games on the playing field (Fig. 5: 166 s, 1573 s, 3990 s). The authors comment on p. 7: "actual playing time for the simulation game is about 3%" and "The fact that most time is spent on physical locomotion is a common finding for educational Geogames".
- p. 7: "Spending only a minimal fraction of playing time on the simulation game shows that players do not realize and understand its important role for success." – stated limitation of the design. The authors also suggest keeping the simulation "playable during locomotion time" and warn that more simulation time may become "a distraction from the natural environment".
- p. 7: "there may exist a critical threshold of playing time of the simulation below which is not relevant for the players’ enjoyment" – design recommendation, with the option to omit the element if the threshold cannot be reached and it is not educationally required.

## Relevance to us

Stream S1 (location-based and serious games). The paper is about a different topic from ours: environmental education and a sustainability simulation in a UNESCO biosphere reserve, with 12-year-old school pupils on a school trip. Transfer to cultural-heritage city exploration is by analogy only; the authors mention cultural heritage once, as an area where Geogames have supported learning (abstract), and do not study it.

What it can inform, tied to `docs/project-brief.md` and the glossary in AGENTS.md:

- Definition and design vocabulary: its Geogame definition and the performative/narrative/ludic levels give a vocabulary for describing our POI, story, quiz and mission content ("Story / Quiz / Mission" unlocked at a POI) and for separating staging, narrative and game rules.
- Time budget: in its data about 3% of playing time went to the simulation and most to walking. For us, the equivalent is the proportion of time spent on quizzes and missions versus moving between POIs, which argues for keeping per-POI game interactions short and meaningful. This is an inference from one study, not a measured result for cultural heritage.
- Location gating: unlocking game content by solving a task at a place matches our brief ("unlock stories, quizzes and missions by physically visiting real places"), and the brief's open question on how unlocks are validated. The paper offers no technique for this: its validation is a QR scan (treasure hunt example) and photos, and it does not discuss geofencing, spoofing or offline operation. There is therefore no direct link to the architecture drivers (offline-first sync, geolocation event processing) or to ADRs 0001-0004; the paper does not help with the geofence-matching question.
- Team play: teams of 3-4 sharing one phone is one data point for the open "team mechanics" question; the paper does not study team rankings or challenges.
- Free versus linear route: the Simulation Geogame let teams choose the order of places, but players did not perceive greater autonomy, so route freedom was not a differentiator there.
- Evaluation design: IMI interest/enjoyment subscale plus logged GPS and action data is a reusable evaluation pattern for a course demo. It measures enjoyment, not learning.

## Limitations

Stated by the authors:

- The simulation took very little playing time and players did not understand its role for success, although the briefing presented it as the crucial factor for credits (p. 7).
- The current version achieves the design goals "on the ludic levels but scarcely represented in the narrative and on the performative level" (p. 7).
- The treasure hunt had to use a fixed task order for technical reasons of the editor (p. 4), so the comparison differs in more than the simulation (p. 5 Table I also lists the narrative as different).
- Enjoyment was significantly higher for the Simulation Geogame only in the general-education sub-sample; the authors offer a possible explanation (more computer-game use, p. 7) but do not test it.

Inferred (not stated by the authors):

- Inferred: no learning outcome is measured here (research questions concern enjoyment and perceived autonomy); the claim that Geogames foster connectedness to nature and biodiversity knowledge is attributed on p. 1 to earlier results of the same project and not tested in this paper.
- Inferred: one region, one age group (about 12 years), one school trip setting, and self-reported enjoyment; generalisation to adult tourists or city residents is open.
- Inferred: the playing-time analysis covers only the Simulation Geogame (GPS and actions were recorded only there, p. 6), so there is no logged baseline for the treasure hunt.
- Inferred: medians of the three time components are not additive, so the "about 3%" is an approximation by the authors.
- Inferred: no technical architecture (offline behaviour, sync, geofencing, anti-cheating) is described, so the paper is no evidence for gaps.md items on those topics.
