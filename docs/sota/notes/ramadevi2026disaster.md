# ramadevi2026disaster

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** N. Ramadevi, Seelam Hima Bindu, A. Veneela, M. V. Subramanyam, C. Shoba Bindu, Farooq Sunar Mahammad. "A Disaster Management System with Offline OSM Caching, Conflict-Aware Synchronization, and QR Code based Emergency Location". In *Proceedings of the 6th International Conference on Soft Computing for Security Applications (ICSCSA 2026)*, IEEE, pp. 344-351, August 2026. (Metadata from Zotero item URA6Z7H3.)
- **DOI / URL:** 10.1109/ICSCSA69367.2026.11708139 / https://ieeexplore.ieee.org/document/11708139/
- **Stream:** S2
- **Peer-reviewed:** unknown (conference proceedings indexed in IEEE Xplore, per Zotero metadata; the paper says nothing about a review process and the conference was not checked)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-8); the printed pages are 344-351 (PDF p. 3 is printed 346). The text layer interleaves the two columns, so Fig. 3 and the tables were also read on page images. Every quote below was located with `--find` in phrase mode on the page given, except the abstract sentence of p. 1, which is quoted from the Zotero abstract.

## Claim

The paper presents AapatSahay, a Flutter/Android disaster-response app that works offline: local storage in Hive with a queue of changes to send to Firebase Firestore, a two-tier cache of OpenStreetMap tiles, QR-code sharing of resource data between phones, and queued alerts (p. 2-3). For conflicts between offline edits of the same record it proposes a "Synchronization Priority Score" (SPS), a weighted sum of data freshness, timestamp consistency and verification status, and the highest-scoring record is synchronised (p. 3). The authors report measurements on three Android phones with emulated networks: offline retrieval 0.68 s, sync latency 1.24 s on 4G, a tile cache hit ratio of 94.3% in 21.2 MB, sync success 91.2-97.0% on connected networks (Tables II, III; p. 4-5).

What the conflict-aware sync does (section III.D and Fig. 3, p. 3): when connectivity returns, the app retrieves the locally modified records and the corresponding server records, computes the SPS of each record in the conflict, synchronises the one with the highest SPS, keeps the other conflicting records in the local queue to retry in the next synchronisation cycle, then updates the local cache (Fig. 3, steps 3-8). The weights are alpha = 0.4 (freshness F), beta = 0.3 (timestamp consistency T), gamma = 0.3 (verification V), each factor in 0-1; V is 1 if verified and 0 if not (Fig. 3).

## Key passages

- p. 2: "Any user-generated inputs will be saved in Hive instantaneously and placed in a queue for synchronization later." – the local store plus pending queue, the same shape as our outbox.
- p. 2: "The architecting follows the model of local-first provision of services when the data is stored locally" – their statement of the architectural stance.
- p. 3: "Conflict may arise when various responders attempt to update the same record during disaster response operations." – the conflict class they treat: several people editing one mutable record offline.
- p. 3: "Traditional methods, such as Last-Write-Wins (LWW), function on the basis of timestamps comparison only, meaning that trustworthy data may be overwritten by some recently updated and less trusted data." – their motivation against LWW: trust, not only recency.
- p. 3: "F – freshness of data, T – the consistency between timestamps, and V – verification status." – the three terms of the SPS (the formula is SPS = alpha F + beta T + gamma V, normalised 0-1).
- p. 3: "Each of those parameters is given a weight reflecting its significance in disaster-response situations." – the weights are chosen by the authors; the same paragraph says they put "an emphasis on data freshness".
- p. 3: "The record with the highest value of the SPS metric is used to synchronize with the Firebase Firestore while holding other records in the local synchronization queue to wait until the next synchronization attempt." – the whole resolution rule: one winner per round, the others wait.
- p. 3: "This approach based on priority rules allows avoiding redundant overwriting of records, preserving only truly reliable records updated via reliable fields." – their claim for the benefit.
- p. 3: "The company loads medium-resolution tiles (zoom levels 8-12) to provide general geographical coverage and uses high-resolution tiles (zoom levels 13-18) depending on user navigation behavior and requests." – the two-tier tile cache; the high zoom levels depend on what the user asks for.
- p. 4: "Using the Developer options of Android devices, several network environments were emulated" – how the networks were produced (Offline, 2G, 3G, 4G, Wi-Fi); Table I: 3 Android phones, 250 resource records, "100 Updates per Network Condition", "10 Independent Trials per Experiment".
- p. 4: "In the future development of the AapatSahay framework, the field testing with the diverse sets of smartphones and disaster response teams will take place." – the authors state that field testing has not been done (repeated on p. 7: "validating the system by conducting large-scale real-world deployments in conjunction with disaster response agencies").
- p. 5: "Overall, the framework outperforms the existing solutions and better addresses the needs in disaster response." – their conclusion from Table IV, a yes/no feature table; see Limitations for what Fig. 4 shows.
- p. 7: "and 100% deterministic conflict resolutions" – in the conclusion; I found no experiment, table or definition in section V that produces this figure (a search for "deterministic" finds only this occurrence).

## Relevance to us

Stream S2, feeds [ADR 0005](../../decisions/0005-offline-sync-and-conflict-handling.md), [ADR 0006](../../decisions/0006-offline-map.md) and gaps G4 and G5. It is a native Flutter app, not a PWA, so the evidence transfers only as an example of the design.

**ADR 0005 (sync and conflicts):**

- The Hive store with a queue of pending changes is the same pattern as our outbox (p. 2, p. 5). The paper does not describe idempotent delivery, identifiers, sequence numbers or versioning of rules, which ADR 0005 specifies (inferred from absence in the text I read).
- SPS is a different kind of resolution from ADR 0005. It arbitrates between competing versions of one mutable record using a weighted score. ADR 0005 avoids that conflict class by recording immutable facts and deriving state, and it settles the remaining operations with explicit rules (first valid completion wins, duplicates are `duplicate`, impossible events are `rejected`). Inferred: SPS gives weight to freshness (0.4) and so leans towards the latest version, which is the opposite of what an "at most once" or "first valid completion wins" rule needs; a score cannot express an invariant such as "completed at most once", and the paper discusses no invariants.
- The verification term V is a trust idea. The paper does not say who or what sets a record to "verified" (the word appears only in the abstract and introduction, p. 1). Inferred: the nearest thing in our design is server validation at sync, which ADR 0005 keeps simple on purpose (anti-cheating is out of scope).
- Their sync measurements (latency and success per network condition, p. 5) show which numbers an evaluation of ours could report, but ADR 0005 would also need correctness checks under drops, duplicates and reordering, which this paper does not report.

**ADR 0006 (offline map):**

- The paper caches tiles in two tiers: zoom 8-12 for general coverage and zoom 13-18 on demand (p. 3). It reports a hit ratio of 94.3% with 21.2 MB for tiles and data (Table II, p. 4). ADR 0006 chose the opposite: one fixed extract of 1.3 MB for the Lucera area (zoom 0-15) fetched whole and precached, so that every tile in the area is available offline.
- Inferred: with an on-demand tier, a tile requested for the first time while offline is a miss (the paper does not say what the app shows then). A small fixed play area, as ours, avoids that, at the price of the area limit already noted in ADR 0006. The paper does not say how large the area is, what format the tiles are, or how the hit ratio was measured (route, duration, number of requests), so the 94.3% cannot be compared with our case.
- The paper says nothing about the browser or the OS evicting the cache, which ADR 0006 lists as not verified.

## Limitations

Stated by the authors:

- Field testing with different phones and real disaster teams, and large-scale deployments, are future work (p. 4, p. 7).
- No limitations section; the conclusion lists future work only (p. 7).

Inferred (label: inferred; these are what I found in the text, tables and figures):

- Inferred: **the conflict mechanism is not evaluated.** Table I counts "updates" per network condition, not conflicts; there is no injected conflict workload, no comparison with LWW, no count of lost or wrongly overwritten records, and Table VI only marks conflict-aware sync "Successful" in a functional check. The conclusion's "100% deterministic conflict resolutions" (p. 7) has no matching experiment. "Sync success" (Table III) is not defined in the text I read and is reported per network quality, not per conflict outcome.
- Inferred: **the SPS is under-specified and unjustified.** T ("consistency between timestamps") has no formula; V is binary (Fig. 3) with no source; the weights 0.4/0.3/0.3 have no sensitivity analysis; what finally happens to the queued "losing" records is not stated (they "wait until the next synchronization attempt", p. 3, and are retried, Fig. 3 step 7), so I cannot tell whether they are ever discarded, merged or rescored.
- Inferred: **evidence is a lab measurement, not a simulation and not a field study.** Real phones (three, with the same specification, Table I; 10 trials with means, standard deviations and 95% confidence intervals, Table V), but networks are emulated with the Android developer options (p. 4) and the workload is 100 updates per condition.
- Inferred: **internal inconsistencies.** The abstract says "over 96% synchronisation success across connected networks", while Table III gives 91.2% (2G) and 95.6% (3G). Table III reports 89.4% sync success for the offline row with no latency and no explanation. Storage is 21.2 MB for tiles and data (Table II) and 96 MB of offline cache plus a 41 MB application (Table VII, p. 6). The text says "four different network environments" and lists five (p. 4).
- Inferred: **the comparison is weak.** Table IV is a yes/no feature list for four other systems. In Fig. 4 (p. 5) the bars show offline retrieval of 0.68 s for AapatSahay against 1.10 s (Kumar et al.) and 0.45 s (OsmAnd), and alert delivery of 1.03 s against 0.91 s (Kumar et al.); I read these values off the chart labels. So the others are faster in two of the three latency comparisons shown, yet the text says the framework "outperforms the existing solutions" (p. 5). The paper does not say where the other systems' numbers come from, and the OsmAnd entry (also labelled "Imteaj et al.") has no entry in the reference list (p. 7-8).
- Inferred: no data loss test, no failure injection, no duplicate or reordering test; the domain is mutable shared records, with no invariants (uniqueness, bounds) and no competing parties with opposing interests.
- Inferred, effect on gaps.md: **G4 stays.** The paper does treat conflicts for offline mobile data, but with a heuristic score for mutable records, no invariants and no evaluation of the mechanism, so it does not cover game progress or operations that need an arbiter. It does contradict any reading of G4 that says offline mobile apps never address conflicts; the current G4 text only says that about the Turchyn paper, so no change is needed there. **G5 needs narrowing:** G5 says evidence for offline-first PWAs is perception-based with "no measured data loss, sync latency or failure injection". This paper does measure sync latency and success on phones (a native app, not a PWA), so G5 should say "no measured data loss, conflict correctness or failure injection" and note that sync latency is measured here (with emulated networks).
