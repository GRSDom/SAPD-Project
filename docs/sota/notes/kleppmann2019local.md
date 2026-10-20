# kleppmann2019local

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Martin Kleppmann, Adam Wiggins, Peter van Hardenberg, Mark McGranaghan. "Local-first software: you own your data, in spite of the cloud". In *Proceedings of the 2019 ACM SIGPLAN International Symposium on New Ideas, New Paradigms, and Reflections on Programming and Software (Onward! 2019)*, ACM, New York, NY, USA, pp. 154-178, 2019. (Metadata from Zotero item UHX2VGD3.)
- **DOI / URL:** 10.1145/3359591.3359737 / https://dl.acm.org/doi/10.1145/3359591.3359737
- **Stream:** S2
- **Peer-reviewed:** yes (ACM conference proceedings, Onward! 2019; the acknowledgments thank a shepherd and "anonymous reviewers", PDF p. 22)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page numbers below are PDF pages (1-25), not the proceedings page numbers (154-178).

## Claim

The authors propose "local-first software": applications that keep the primary copy of the data on the user's device and use servers only as secondary copies, so that they work offline and stay fast while still supporting multi-device access and collaboration. They state seven ideals (fast, multi-device, offline, collaboration, longevity, privacy, user control), score existing storage and sync approaches against them (thin-client web apps, mobile apps with local storage, backend-as-a-service such as Firebase, CouchDB), and conclude that none meets all seven. They propose CRDTs (Conflict-free Replicated Data Types) as a foundation and report an exploratory evaluation of three CRDT-based prototypes (Trellis, PixelPusher, PushPin) built with Automerge.

## Key passages

- p. 2: "In cloud apps, the data on the server is treated as the primary, authoritative copy of the data; if a client has a copy of the data, it is merely a cache that is subordinate to the server." – defines the server-authoritative model that local-first reverses.
- p. 2: "In local-first applications we swap these roles: we treat the copy of the data on your local device — your laptop, tablet, or phone — as the primary copy." – the core architectural stance; compare with our outbox plus server reconciliation.
- p. 12: "it makes the browser’s local storage unsuitable for storing data of any long-term importance." – the sentence refers to browsers deleting local storage when the user clears cookies; a durability warning for browser-side persistence.
- p. 13: "We have seen multiple app development teams writing their own ad-hoc diffing, merging, and conflict resolution algorithms, and the resulting data sync solutions are often unreliable and brittle." – motivates an explicit, tested conflict policy instead of improvised merging.
- p. 19: "we found that users surprisingly rarely encounter conflicts in their work when collaborating with others, and that generic resolution mechanisms work well." – their empirical finding on conflict frequency; see Limitations for its scope.
- p. 19: "Conflicts arise only if users concurrently modify the same property of the same object" – the one case a CRDT cannot merge automatically (the paper says the CRDT keeps the conflicting values and leaves resolution to the application or user, p. 15).
- p. 19: "Performance and memory/disk usage quickly became a problem because CRDTs store all history, including character-by-character text edits." – the main cost the authors report for the CRDT approach.
- p. 20: "The key difference between traditional systems and local-first systems is not an absence of servers, but a change in their responsibilities: they are in a supporting role, not the source of truth." – frames the server as a supporting "cloud peer" (backup, forwarding changes between peers).

Extraction note: the PDF text shows line-break hyphenation ("local- first", "net- work"); the quotes above are given with the words rejoined. The p. 20 and p. 21 quotes were located with `--find` on shorter fragments, not on the full sentence.

## Relevance to us

- **Offline-first driver (project brief, "Offline-First Architecture"):** the paper gives the principle behind it: the device holds the primary copy, the network is optional, and sync runs in the background (p. 2-4, 13). This supports the client-side choices in [ADR 0001](../../decisions/0001-technology-stack.md) (IndexedDB via Dexie holding content and an outbox) and [ADR 0002](../../decisions/0002-frontend-platform-and-game-core-separation.md) (`LocalStore` port, outbox and conflict resolution inside `game-core`).
- **Sync and conflict policy (brief open question "Which data can conflict during sync, and the resolution policy for each"; ADR 0001 defers it to a later ADR):** the paper is a reference for the design space (generic CRDT merge versus application-specific rules) and for the warning against ad-hoc merge code (p. 13). It can be cited in the future sync/conflict ADR as an alternative considered. It does not give a ready policy for game data.
- **Server role:** the "cloud peer" idea (p. 20) matches our API as a secondary copy that also validates progress; the paper does not cover server-side validation or cheating (inferred; the brief lists anti-cheating as an open question).
- **Storage durability (p. 12):** relevant to the choice of IndexedDB in the PWA: the paper warns about browser-local storage being cleared, so unsynced progress in the outbox is at risk until it reaches the server. The passage talks about `localStorage` and cookies; whether the same applies to IndexedDB on target browsers is not stated in the paper (inferred; to check elsewhere).
- No direct link to the geolocation event processing driver or [ADR 0003](../../decisions/0003-geofence-event-processing.md): the paper does not discuss location or geofencing.

## Limitations

Stated by the authors:

- Scope: the paper is about apps for creating documents or files and personal data repositories; the authors say they are not talking about "banking services, e-commerce, social networking, ride-sharing, or similar services, which are well served by centralized systems" (p. 2, footnote 3).
- Evaluation: "We did not follow a formal evaluation methodology, but rather took an exploratory approach to discovering the strengths and weaknesses of our prototypes." (p. 18). They also call the findings "somewhat subjective" (p. 18), based on a development team of five and about ten external users (p. 18).
- Maturity: "it is not yet advisable to replace a proven product like Firebase with an experimental project like Automerge in a production setting today." (p. 20).
- Open problems they list: growing CRDT change history (p. 19-20), network communication (p. 20), and user-interface questions for decentralized versioning and sharing (p. 19, 21).

Inferred (ours, not in the paper):

- Inferred: the conflict-rarity finding (p. 19) comes from small-team collaborative editing of documents, where users coordinate informally. It may not transfer to a game with competing teams, a shared leaderboard and server-validated unlocks, where concurrent updates to the same score or the same POI claim are likely and rules must be fair.
- Inferred: the paper targets installable Electron apps with peer-to-peer sync and says installed software gives a better local-first feeling than a browser tab (p. 4, p. 16), so its evidence is not about PWAs. It does mention Progressive Web Apps and service workers as helpful for offline (p. 21-22) but does not evaluate them.
- Inferred: no quantitative data on sync latency, storage size or battery, which matter for a mobile client; the paper offers no evidence on geolocation workloads.
