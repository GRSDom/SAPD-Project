# Candidates for stream S2 – offline-first and synchronisation

First pass done by Claude on 2026-10-20; IEEE Xplore run added on the same day. **Status: foundational entries checked against Crossref; IEEE Xplore candidates exported to CSV and imported into Zotero collection `S2`. Top entries screened on title and abstract.** Nothing here may be cited in the report until a team member has opened the paper (see the rules in [README.md](README.md)).

Relevance notes below come from the titles and from general background, not from reading the papers: treat them as hypotheses to confirm or discard.

## A. Foundations (strong candidates)

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Kleppmann, Wiggins, van Hardenberg, McGranaghan. *Local-first software: you own your data, in spite of the cloud* | ACM Onward! 2019, pp. 154–178 | 10.1145/3359591.3359737 | Principles of local-first software, sets the vocabulary for offline-first design. Crossref lists it as a proceedings article; confirm it was peer-reviewed. |
| Shapiro, Preguiça, Baquero, Zawirski. *Conflict-Free Replicated Data Types* | SSS 2011, LNCS 6976, pp. 386–400 | 10.1007/978-3-642-24550-3_29 | The reference paper on CRDTs: a candidate answer for merging player progress without coordination. |
| Kleppmann, Beresford. *A Conflict-Free Replicated JSON Datatype* | IEEE TPDS 28(10), 2017, pp. 2733–2746 | 10.1109/TPDS.2017.2697382 | Applies CRDTs to JSON documents, closer to application state than the 2011 paper. |
| Terry et al. *Managing update conflicts in Bayou, a weakly connected replicated storage system* | ACM SOSP 1995, pp. 172–182 | 10.1145/224056.224070 | Classic on application-specific conflict detection and resolution; relevant to domain-specific merge rules. Crossref also lists a SIGOPS Review version (10.1145/224057.224070): cite only one. |
| Vogels. *Eventually consistent* | Communications of the ACM 52(1), 2009, pp. 40–44 | 10.1145/1435417.1435432 | Short, widely cited framing of eventual consistency trade-offs. |

## B. Progressive web apps and offline web (check relevance)

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Malavolta, Chinnappan, Jasmontas, Gupta, Ali Karam Soltany. *Evaluating the impact of caching on the energy consumption and performance of progressive web apps* | MOBILESoft 2020, pp. 109–119 | 10.1145/3387905.3388593 | Empirical evidence on service-worker caching; relevant to the caching strategy of the PWA. |
| Majchrzak, Hillmann. *Offline-provisioning and Synchronization of Content for Mobile Webapps* | WEBIST 2015, pp. 601–612 | 10.5220/0005423206010612 | Title matches our problem (offline content plus sync for mobile web apps). |

## C. Surveys found by search (lower confidence: check the venue before relying on them)

| Paper | Venue, year | DOI | Caveat |
|---|---|---|---|
| Faniband et al. *A Review of Data Synchronization and Consistency Frameworks for Mobile Cloud Applications* | IJACSA 2018 | 10.14569/IJACSA.2018.091284 | Review of sync frameworks; journal of modest standing, so verify rigour. |
| Fauzan et al. *A Systematic Literature Review on Progressive Web Application Practice and Challenges* | IPTEK, vol. 33 | 10.12962/j20882033.v33i1.13904 and 10.12962/j20882033.v33i1.3158 | Crossref has two records for the same title with different years (2022 and 2025): find the real publication year before citing. |
| Ningrum et al. *Offline-Capable Mobile Application: A Systematic Literature Review of Research Trends, Synchronization Mechanisms, UI/UX Patterns, and Usability Evaluation* | Ranah Research 8(3), 2026 | 10.38035/rrj.v8i3.2058 | Recent and on topic, but the journal is little known: check peer review and quality. |

## Heard of but not verified (do not use until found)

- A 2017 study by Malavolta et al. on service workers and PWA energy efficiency, mentioned in the text of the 2020 paper above.
- A "comparative systematic review" of sync techniques (2010–2026, 45 studies) and an "offline UX benchmarking" study: found by web search only, venue and peer review not confirmed.

## D. Candidates from IEEE Xplore run (2026-10-20)

Search string: `("offline-first" OR "local-first" OR "progressive web app") AND ("synchronization" OR "conflict resolution" OR "CRDT" OR "eventual consistency")`. 33 results exported (saved in [runs/2026-10-20-ieee-s2.csv](runs/2026-10-20-ieee-s2.csv)) and imported into Zotero collection `S2`.

### High relevance (priority to read)

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Köhler, Zakhour, Weisenburger, Salvaneschi. *Consistent Local-First Software: Enforcing Safety and Invariants for Local-First Applications* | IEEE TSE 51(1), 2025, pp. 53–65 | 10.1109/TSE.2024.3477723 | Crucial for invariant preservation over CRDTs in local-first apps (*ConLoc*). Directly answers how to preserve application safety rules (e.g. non-repeatable quest rewards, consistency) without central locking. Peer-reviewed journal (IEEE TSE). |
| Singh, Yadav, Tyagi, Dewangan. *AI-Based Multilingual Smart Heritage Tourism* | EVST 2026, pp. 1–5 | 10.1109/EVST69093.2026.11660521 | Directly intersects Cultural Heritage and our stack: hybrid offline-first architecture in React.js + TypeScript using IndexedDB/localStorage and asynchronous sync with conflict resolution. |
| Ramadevi, Bindu, Veneela, Subramanyam, Bindu, Mahammad. *A Disaster Management System with Offline OSM Caching, Conflict-Aware Synchronization, and QR Code based Emergency Location* | ICSCSA 2026, pp. 344–351 | 10.1109/ICSCSA69367.2026.11708139 | Combines offline OpenStreetMap (OSM) tile caching with conflict-aware synchronization (Synchronization Priority Score, SPS). Very relevant to map tile caching in our PWA. |
| Turchyn, Yurchenko, Semenikhina. *Offline-First PWA for Teaching Informatics in Wartime Conditions: Architecture and Survey Results* | MIPRO 2026, pp. 642–647 | 10.1109/MIPRO70003.2026.11591668 | Layered client-side PWA with local progress persistence, event queue, Service Worker caching, and deferred sync for gamified/educational progress. |
| Alexia-Ioana, Nita. *Hybrid Online/Offline Localization System for Indoor – Outdoor Personnel Tracking* | ECAI 2026, pp. 1–7 | 10.1109/ECAI69016.2026.11613765 | Bridges S2 (offline sync) and S3 (geofencing): local-first sync layer buffering records on device and reconciling chronologically upon reconnection, governed by geofences. |
| Chakalov, Enkov. *Keeping Up When Disconnected: Applying Conflict-Free Replication to Digital Twin Architectures* | ICAI 2025, pp. 251–254 | 10.1109/ICAI67591.2025.11325012 | Surveys CRDT application for resilience and state synchronization during network partitions. |
| Olivier, Morcos, Fabro, Gérard. *A Local-First Collaborative Modeling Approach with Replicated Data Types* | MODELS-C 2025, pp. 472–481 | 10.1109/MODELS-C68889.2025.00069 | Metamodel-aligned replicated data types for offline and local-first collaboration. |

### Secondary architectural patterns (store-and-forward, queuing, energy)

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Niño et al. *An Application Hub for Offline Clinical Data Collection in Neurological Field Brigades* | COLCOM 2026, pp. 1–7 | 10.1109/COLCOM71387.2026.11703509 | Store-and-forward middleware persisting records locally and replaying asynchronously on reconnection. |
| Venkatesh et al. *A State-Resilient Framework for Uninterrupted Digital Payment Processing* | AIMLA 2026, pp. 1–4 | 10.1109/AIMLA67915.2026.11521079 | Resilient offline event queuing, rollback protection, and duplicate prevention. |
| Siffre, Ledoux, Pawlak, Guery. *Local-First Software for Green IT* | ICT4S 2025, pp. 58–68 | 10.1109/ICT4S68164.2025.00015 | Position paper analyzing energy and performance impacts across client/server for local-first synchronization. |
| Shigemoto, Higashino, Kawamura, Tsubo. *Offline Support of Android Applications for Mobile Sensing* | HPCC 2023, pp. 920–925 | 10.1109/HPCC-DSS-SmartCity-DependSys60770.2023.00133 | Automated testing and reliability verification for background synchronization under network transitions. |
| Bhoye et al. *An Intelligent Geo-Tagging and Tree Plantation Tracking System Using Flutter and FastAPI...* | ICETEMS 2026, pp. 1–6 | 10.1109/ICETEMS66917.2026.11469307 | Offline-first mobile data capture with geospatial coordinates and delayed cloud synchronization. |

## What this pass suggests (hypotheses, not findings)

- The foundations (A) are about general data replication; none of the titles concerns **game progress** (points, badges, unlocked content), where some operations are naturally mergeable (counters, sets) and others need rules (a mission completed twice, a team ranking).
- **CRDT Invariant Enforcement**: Köhler et al. (2025, IEEE TSE) directly confirms that raw CRDTs are insufficient for application-level invariants and that specialized verification / synchronization mechanisms are needed to preserve business logic safely. This strongly supports our design in `game-core`.
- **Cultural Heritage & Tech Stack**: Singh et al. (2026) validates that an offline-first architecture using React, TypeScript, and IndexedDB is an active research approach for cultural heritage sites with poor connectivity.
- **Offline Map Tile Caching**: Ramadevi et al. (2026) confirms the feasibility and architecture of combining offline OpenStreetMap caching with conflict-aware synchronization.
- **Candidate Gap**: while offline-first PWAs exist for education and cultural tourism, none in the literature integrates **geofencing-driven game mechanics with local-first conflict resolution**. This is a strong candidate gap for [gaps.md](gaps.md).

## Next steps

1. Screen candidates in Zotero collection `S2`: tag the top 5 papers as `to-read` and discard off-topic entries (e.g., historical false positive Viterbi 1989).
2. Read the top papers (starting with Köhler et al. 2025 and Singh et al. 2026) and write corresponding notes in `notes/` using [notes/_template.md](notes/_template.md).
3. Run the S2 strings on ACM Digital Library to complement the IEEE Xplore results.

