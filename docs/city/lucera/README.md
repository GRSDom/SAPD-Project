# Lucera city pack: summary and proposal

- **Status:** research done by AI agents on 2026-10-21 and spot-checked by Claude; **nothing here is verified by a team member yet**. Facts used in the game must be checked against their sources first (the same rule as for literature).
- **Details:** [history-and-monuments.md](history-and-monuments.md) (timeline, 13 candidate POIs, quizzes, licences, disputed facts) and [map-and-data.md](map-and-data.md) (OpenStreetMap coverage, distances, route, offline tiles, open data, the exact Overpass queries).

## What was found

- **History and monuments:** Lucera (Roman *Luceria*) has enough material for a good game: a Daunian and Roman town (Latin colony in 314 BC, an Augustan amphitheatre paid for by a local magistrate), the Saracen colony deported by Frederick II (to 1300), the Svevo-Angevin fortress, the Angevin cathedral (consecrated 1302), museums and gates. Thirteen candidate POIs with quizzes, access notes and sources are in the history file. Almost all of it rests on Italian Wikipedia; its cited books were not opened.
- **Map:** OpenStreetMap geometry is good (in the 1.5 km historic-core box: 728 road ways and 871 buildings), but **POI semantics are poor**: the two museums are not tagged as museums, there are duplicate church polygons and only 6 Wikidata tags. The game must keep its own POI list rather than read POIs from OSM.
- **Size is not a problem for offline:** the agent measured the Protomaps build of 2026-10-20 by byte range and found about 1.3 MB of vector tile data for the extended centre box (z0-15) and about 2.7 MB for the whole municipality. The real `extract` output is unverified.
- **Terrain:** the centre is a flat plateau (214 to 228 m), so the walk is easy.

## Proposed routes

The compact **centre loop** (8 stops, about 2.1 km straight line, about 68 minutes with 4 minutes per stop; recomputed by Claude from the listed coordinates: legs 225, 240, 269, 198, 146, 279, 330, 378 m):

Basilica Fasani → San Domenico → Cattedrale (with the diocesan museum and the Piazza Duomo as extra content) → Porta Troia → Teatro Garibaldi → Porta Foggia → Museo Fiorelli → Terme Romane → back to the Basilica.

Two optional spurs, as separate missions or a second session (offering both in one go is about 2 hours):

- **Fortezza svevo-angioina** (west, 770 to 1000 m from the core), with Villa comunale and SS. Salvatore on the way;
- **Anfiteatro augusteo** (east, 600 to 740 m).

No pair of centre-loop stops is closer than 100 m, so 50 m geofences do not overlap (closest: Cattedrale to Museo Fiorelli 113 m, Teatro to Porta Foggia 146 m). On Piazza Duomo, the cathedral, the diocesan museum and the bishop's palace are about 23 m apart and should be **one POI with several content items**.

## Risks and gaps

1. **The most iconic monuments (Fortezza, Anfiteatro) are outside the compact loop.** Decide whether the main game route should include them anyway, since they are what Lucera is known for.
2. **Content gaps:** the Terme Romane (on the loop) were not researched in the history file; San Domenico and Sant'Antonio Abate are `[single source]`.
3. **Coordinates differ between sources by up to 286 m** (Anfiteatro: OSM and Wikidata agree, the Regione Puglia point differs) and about 400 m (Villa comunale). Every geofence centre must be **surveyed on site**; being in Lucera, the teammate can do it.
4. **Facts that sources disagree on:** the canonisation year of Fasani (1985 or 1986), the start of the Saracen colony (1220, 1223, 1224 or 1223 to 1233), opening hours of the amphitheatre (MiC says temporarily closed, the Comune gives hours) and of the Fiorelli museum. Quiz questions must avoid the disputed facts.
5. **Licences:** OSM data needs ODbL attribution visible in the offline map; Wikipedia text is CC BY-SA and Commons images have per-file licences; fonts, sprites and the Protomaps style licence are `[UNVERIFIED]`; the MiC catalogue was blocked by an anti-bot page, so its Lucera content is unverified.
6. **Access:** the game must never require entering a paid or closed site; triggers go at the entrances or in public squares. Whether the arena can be seen from the street is unverified.

## What the project needs from this

- A fixed **POI list for the demo** (names, stable internal ids, geofence centre and radius, story, quiz), decided by the team and surveyed on site.
- The **demo route** for the simulated `LocationProvider` (ADR 0002): the centre loop above is a ready candidate.
- The **map extract** bounding box (the extended centre box B in `map-and-data.md`) for the offline-map ADR.
- The **illustration list** for the landmark drawings (one per POI).
