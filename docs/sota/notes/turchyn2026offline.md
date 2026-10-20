# turchyn2026offline

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** D. Turchyn, A. Yurchenko, O. Semenikhina, "Offline-First PWA for Teaching Informatics in Wartime Conditions: Architecture and Survey Results", 2026 49th MIPRO ICT and Electronics Convention (MIPRO), May 2026, pp. 642-647 (Zotero key TN5IBNSW)
- **DOI / URL:** 10.1109/MIPRO70003.2026.11591668 / https://ieeexplore.ieee.org/document/11591668
- **Stream:** S2
- **Peer-reviewed:** unknown (conference paper in the MIPRO 2026 proceedings on IEEE Xplore; the PDF does not describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20. The PDF text layer is garbled (font encoding), so the pages were read from page images and each quote was cross-checked against the decoded text layer. Page numbers below are PDF pages 1-6 (printed pages 642-647).
- **Verified by:**

## Claim

The paper describes a three-layer offline-first PWA for teaching informatics in war-affected Ukraine (client PWA with local persistence and an event queue; service-worker/cache layer; online layer for synchronization, AI hints and teacher analytics). A pilot survey (33 pupils, 10 teachers, 5 experts, 5-point Likert) reports high ratings for usability under unstable connectivity. It is an architecture description plus a perception survey: it does not measure learning outcomes, and it does not describe conflict handling.

## Key passages

Architecture

- p. 3: "The offline/edge layer (service worker and cache) ensures that the core content can be launched and accessed without a network and provides an offline fallback, while the online layer handles result synchronization, AI-based hints, and generation of learning analytics for the teacher." – the three-layer split (client, offline/edge, online) shown in Fig. 1; core learning works offline, everything else is deferred.
- p. 3: "Technically, the solution is built on Next.js (App Router) with a separation between server and client components." – stack is Next.js, not React+Vite; no Workbox, IndexedDB or Background Sync is mentioned anywhere in the paper.
- p. 3: "This is implemented via the Web Storage API (local storage), which persists data across browser sessions." – local persistence is the Web Storage API (key-value, small quota), not IndexedDB; used for code, intermediate answers and task completion states.
- p. 3: "it is reasonable to log events locally (time, action type, task identifier, response state), accumulate them in a queue, and synchronize later." – the event-queue (outbox) idea, with the event fields the authors list.
- p. 4: "Crucially, the moment the action is performed is decoupled from the moment the data are delivered." – the key sync principle; it follows the sentence (p. 3-4) saying local events (task completion, an attempt, a received hint) "are appended to a queue and sent to the server when the network becomes available". The paper gives no detail on retries, ordering, idempotency or deduplication.
- p. 3: "It intercepts network requests and returns cached responses, allowing the application to start and continue functioning even when the internet is unavailable." – the service worker acts as a network proxy with cached responses; the paper names no caching strategy or library for the implementation (the related-work section on p. 2 mentions a generic "cached assets first" strategy from MDN).
- p. 3: "an explicit online/offline status indicator is provided so that learners understand whether their work is being stored locally or has already been synchronized." – a UX pattern for sync visibility.
- p. 4: "Importantly, the AI module is an optional layer rather than a precondition for platform functionality" – optional online features degrade gracefully.
- p. 4: "Leaderboards and rankings are not central to the learning experience" – the authors choose non-competitive, individual-progress mechanics; relevant to our team rankings.

Evaluation

- p. 4: "Data were collected during pilot implementation in 2025 in the frontline city of Shostka" – the same page gives the sample: 33 school learners (grades 7-11), 10 teachers, 5 experts (2 informatics teachers, 2 university instructors, 1 IT professional). Data collection was anonymous.
- p. 4-5: "Responses were analyzed at the item level: for each statement, the mean (M) and standard deviation (SD) were calculated." – descriptive statistics only, plus the share of 4-5 scores and thematic coding of open-ended answers; no inferential tests.
- p. 5: "This pilot study focused on perceived usability, acceptability, and contextual fit of the PWA platform rather than on comparing learning outcomes." – what was measured: perceptions, not performance, not sync correctness, not measured offline behaviour.
- p. 5 (Table I, as read from the page image): learners rated comfort of learning under unstable internet/stress M=4.73 (SD 0.45, 100% scored 4-5) and multi-level hints/AI usefulness M=4.70 (SD 0.47, 100%); teachers rated fit with frontline conditions M=4.70 (100%); experts rated adaptability to frontline conditions M=4.80 (100%). Experts also gave "the highest possible ratings to offline operation with synchronization (M = 5.0)" (p. 5, five respondents).
- p. 5: "The lowest means were recorded for intuitiveness of the interface/navigation (M = 3.8), stability under unstable internet (M = 4.0), and adequacy of analytical reports (M = 4.0)." – experts' weakest items: the offline-first claim is rated high, but stability under weak connectivity is among the lowest scores.
- p. 6: "The study has clear limitations: it is based on small, non-random samples and focuses on perceptions and user experience rather than on learning gains compared to alternative tools." – the authors' own caveat on the evidence.

## Relevance to us

- Supports the offline-first driver in [ADR 0001](../../decisions/0001-technology-stack.md) and the brief ("keeps working without connectivity and synchronises progress with the server when back online"): the paper's core/deferred split (play, read, save progress offline; analytics and extras deferred) is a concrete model for the open brief question "what exactly must work offline", and its event queue with decoupled action and delivery time matches the outbox in ADR 0001/0002.
- Challenges ADR 0001 only mildly: the paper uses Web Storage (localStorage) and Next.js; we chose IndexedDB (Dexie) and Vite+Workbox. The paper gives no argument for Web Storage over IndexedDB, so it is weak evidence either way (inferred: for a game with content, maps and an outbox, a structured store as in ADR 0001 is still the safer choice).
- Does not help with the brief's "handling conflicts": the paper never describes conflict detection or resolution (the word does not appear). The sync described is a one-way, append-only upload of learner events (inferred: each learner's data is probably not edited from several devices, so conflicts are not a problem there). For our open question "which data can conflict and the resolution policy", look at S1/S3 sources instead.
- No link to ADR 0003 (geofence event processing) or ADR 0004: no geolocation in the paper. The "status indicator" and "AI optional layer" ideas are minor UX/degradation patterns for ADR 0002's ports.
- Design contrast for the game: the paper avoids leaderboards on purpose, while our brief includes team rankings. Worth citing when we justify how rankings are presented (inferred: team rather than individual ranking may soften the effects the authors worry about, but the paper does not test this).

## Limitations

Stated by the authors:

- p. 6: small, non-random samples; focus on perceptions and user experience; no learning-gain comparison with alternative tools; results "indicative rather than representative of all war-affected schools".
- p. 5: the study is a pilot on perceived usability, acceptability and contextual fit, not on learning outcomes.
- p. 5-6: expert ratings show weaker intuitiveness of navigation (M = 3.8), stability under unstable internet (M = 4.0) and analytical reports (M = 4.0).

Inferred (not stated by the authors):

- Inferred: no technical evaluation of the offline layer (no measured data loss, sync latency, cache behaviour or failure injection); "offline works" rests on user ratings. Five experts is a very small base for the M = 5.0 on offline operation with synchronization.
- Inferred: sync design is only sketched (queue, deferred send); conflict handling, retries, ordering, idempotency, storage quotas and service-worker update strategy are not described. Not usable as evidence for our conflict-resolution policy.
- Inferred: Web Storage is synchronous and size-limited; the paper does not discuss this, and it only holds small learner state, not heavy content such as map tiles.
- Inferred: educational web app with no geolocation, so transfer to a location-based game is partial (offline principles transfer; geofencing and map caching are not covered). Sources cited are largely web documentation (MDN, web.dev, Next.js, UNICEF) rather than peer-reviewed work.
- Inferred: all pages have a garbled text layer; the Table I values above were read from the page image and should be rechecked against the PDF.
