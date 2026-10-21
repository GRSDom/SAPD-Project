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
| 2026-10-20 | S4 | IX | `("event-driven architecture") AND ("game" OR "serious game")` | 2 | n/a | IEEE Xplore, CSV in `runs/2026-10-20-ieee-s4-event-driven-game.csv`. Too narrow: one marginal hit (SOA for MMOGs, 2012). Needs broader variants. |
