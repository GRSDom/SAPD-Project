# Search log

Draft Boolean strings: refine them after the first results, and **log every run** (add a row, never overwrite). Databases: IEEE Xplore (IX), ACM Digital Library (ACM), Google Scholar (GS).

## Strings

**S1**
```
("location-based game" OR "location-based games" OR "pervasive game" OR "mobile game")
AND ("cultural heritage" OR "heritage" OR "museum")
AND ("serious game" OR "serious games" OR "gamification")
```

**S2**
```
("offline-first" OR "local-first" OR "progressive web app")
AND ("synchronization" OR "conflict resolution" OR "CRDT" OR "eventual consistency")
```

**S3**
```
("geofence" OR "geofencing")
AND ("GPS" OR "positioning error" OR "location accuracy" OR "hysteresis" OR "spoofing")
```
```
("location privacy" OR "location data") AND ("mobile game" OR "location-based game")
```

**S4**
```
("hexagonal architecture" OR "ports and adapters" OR "architecture decision records")
```
```
("event-driven architecture") AND ("game" OR "serious game")
```

**S5** (not run yet; question and rationale in [README.md](README.md))
```
("augmented reality") AND ("cultural heritage" OR "heritage" OR "museum" OR "historical site")
AND ("mobile" OR "smartphone") AND ("serious game" OR "game" OR "gamification" OR "learning")
```
```
("WebAR" OR "WebXR" OR "web-based augmented reality" OR "browser-based augmented reality")
AND ("mobile" OR "smartphone" OR "performance" OR "tracking")
```
```
("augmented reality") AND ("GPS" OR "compass" OR "sensor-based" OR "geolocation")
AND ("outdoor" OR "tourism" OR "cultural heritage") AND ("registration" OR "accuracy" OR "tracking")
```
```
("augmented reality") AND ("mobile game" OR "location-based game")
AND ("pedestrian safety" OR "distraction" OR "accidents")
```

## Runs

| Date | Stream | Database | String (or variant) | Results | Imported | Notes |
|---|---|---|---|---|---|---|
| 2026-10-20 | S2 | IX | `("offline-first" OR "local-first" OR "progressive web app") AND ("synchronization" OR "conflict resolution" OR "CRDT" OR "eventual consistency")` | 33 | 33 | IEEE Xplore search. CSV exported; screening in progress. |
| 2026-10-20 | S3 | IX | `("geofence" OR "geofencing") AND ("GPS" OR "positioning error" OR "location accuracy" OR "hysteresis" OR "spoofing")` | 151 | 151 | IEEE Xplore search. CSV exported; screening in progress. |
| 2026-10-20 | S1 | IX | `("location-based game" OR "location-based games" OR "pervasive game" OR "mobile game") AND ("cultural heritage" OR "heritage" OR "museum") AND ("serious game" OR "serious games" OR "gamification")` | 7 | 7 | IEEE Xplore search. CSV exported; screening in progress. |

| 2026-10-20 | S4 | IX | `("hexagonal architecture" OR "ports and adapters" OR "architecture decision records")` | 39 | n/a | IEEE Xplore, CSV in `runs/2026-10-20-ieee-s4-hexagonal-adr.csv`. Noisy: "hexagonal" also matches circuits, image processing and the HARTS multicomputer (about half of the results); roughly 13 relevant. |
| 2026-10-27 | S3 | Web | `GPS spoofing cheating location-based mobile game detection` | n/a | 0 | Round 2, general web search (not IX, ACM or GS). Results were patents and vendor blogs; none usable. Led to the two follow-up runs below. See [candidates-round2.md](candidates-round2.md). |
| 2026-10-27 | S3 | Web | `GPS spoofing detection smartphone location verification proof of location crowdsourced mobile apps paper IEEE` | n/a | 0 | Round 2, web. 2 candidates kept (Crowd-GPS-Sec, Liu and Papadimitratos preprint). Not imported: awaiting a team member. |
| 2026-10-27 | S3 | Web | `Pokémon GO location spoofing cheating players study academic` | n/a | 0 | Round 2, web. 1 candidate kept (Paay et al., MobileHCI 2018). |
| 2026-10-27 | S3 | Web | `location privacy location-based games players geotracking ethics`; `Rauti Laato location-based games as interfaces for collecting user data` | n/a | 0 | Round 2, web. 2 candidates kept (Rauti and Laato 2020; Xu et al., CHI 2026). Metadata checked on Crossref or the publisher page. |
| 2026-10-27 | S1 | Web | `location-based game cultural heritage narrative points of interest mobile evaluation learning museum` | n/a | 0 | Round 2, web. 2 candidates kept (Rubino et al. 2015; Jones et al. 2019), others listed as unverified names. |
| 2026-10-27 | S2 | Web | `Shapiro conflict-free replicated data types 2011 Kleppmann JSON CRDT Beresford` | n/a | 0 | Round 2, web. Shapiro et al. 2011 candidate (Crossref-checked). JSON CRDT was already in Zotero. |
| 2026-10-27 | S4 | Web | `architecture decision records large language models generation study`; `serious game software architecture reference architecture systematic review` | n/a | 0 | Round 2, web. The ADR and LLM papers found were already in Zotero (Dhar et al.); serious-game architecture SLR (Sandí Delgado and Bazán) unverified. |
| 2026-10-20 | S4 | IX | `("event-driven architecture") AND ("game" OR "serious game")` | 2 | n/a | IEEE Xplore, CSV in `runs/2026-10-20-ieee-s4-event-driven-game.csv`. Too narrow: one marginal hit (SOA for MMOGs, 2012). Needs broader variants. |
