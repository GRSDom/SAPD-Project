# Candidates for stream S2 – offline-first and synchronisation

First pass done by Claude on 2026-10-20. **Status of every entry: metadata checked against Crossref (the DOI resolves to this title, authors, venue and year); abstract not yet read by a team member; not yet in Zotero.** Nothing here may be cited in the report until a team member has opened the paper (see the rules in [README.md](README.md)).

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

## What this pass suggests (hypotheses, not findings)

- The foundations (A) are about general data replication; none of the titles concerns **game progress** (points, badges, unlocked content), where some operations are naturally mergeable (counters, sets) and others need rules (a mission completed twice, a team ranking).
- The survey-style papers (C) look generic and of mixed quality. If reading confirms this, "no study treats conflict resolution for location-based games offline" is a candidate gap for [gaps.md](gaps.md). It must be tested with more searches (see [search-log.md](search-log.md)) before it is written down.
- A design idea to check against A: counters and sets suggest CRDT-style merge for points and badges, with server-side validation for unlocks.

## Next steps

1. Open each DOI, read the abstract, discard or keep, and save the survivors in Zotero (collection `S2`).
2. Run the S2 strings from [search-log.md](search-log.md) on IEEE Xplore and ACM DL and log the runs: the strings above found only what a general search engine returns.
3. Write a note in `notes/` for each paper actually read.
