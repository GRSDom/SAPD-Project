# Lucera: map and open-data coverage

Research note for the SAPD location-based game (offline-first PWA, ~50 m geofences, MapLibre GL JS over a single-file PMTiles extract, tilted avatar-following view).

- Date of all requests: **2026-10-21** (Overpass `timestamp_osm_base` was 2026-10-21T12:58-12:59Z).
- Convention: every number, coordinate and URL below comes from a request made in this session. Anything not verified is marked `[UNVERIFIED]`. Wikidata and Regione Puglia coordinates are reported as published; they were not field-checked.
- Scripts and raw responses are in the session scratchpad (not committed). Exact Overpass queries are in [Appendix A](#appendix-a-overpass-queries).

## 0. Summary and risks

| Topic | Finding |
|---|---|
| OSM coverage | The core is good: 1.5 x 1.5 km around the Duomo has 728 highway ways and 871 building ways. POI tagging is patchy: the Museo civico Fiorelli and the Museo diocesano are **not** tagged as museums in OSM, two viewpoints and one fountain have no name, and some churches are duplicated polygons. |
| Candidate POIs | 58 distinct OSM objects match the requested tags in the 1.9 x 2.7 km bbox (50 named, 8 unnamed). About 12 of them are worth a game stop (section 2). |
| Walk | Compact loop of 8 stops: 2.07 km straight-line, about 68 min including 4 min per stop. Fortezza and Anfiteatro are optional spurs (they sit 1-2 km away on opposite sides). |
| Terrain | The historic centre is a plateau (about 214-228 m); the real slope is at the town edges. Elevation data is coarse (±7 m). |
| Map size | **Not a problem.** The real Protomaps daily build, read by byte-range, gives 1.27 MB of tile data for the 5 km² bbox (z0-15) and 2.67 MB for the whole comune bbox. |
| Licence | ODbL (OSM data) plus attribution to OpenStreetMap contributors. If the OpenMapTiles schema is used, also "© OpenMapTiles" (BSD + CC-BY). Public Regione Puglia POI data is CC-BY-4.0. |

Three biggest risks:

1. **Coverage of POI semantics, not geometry.** OSM lacks museum tags and has ambiguous or duplicated church objects. The game should keep its own POI list (id, name, coordinates, wikidata) and use OSM only as the basemap.
2. **Coordinate disagreement between sources.** For the same monument, OSM, Wikidata and Regione Puglia differ by up to 286 m (Anfiteatro) and about 400 m (Villa comunale, Torre della Regina). A 50 m geofence needs field-surveyed coordinates (see section 2.4).
3. **Licence and attribution plumbing.** ODbL attribution must be visible in the offline map. Fonts (glyphs) and sprites for the style are an unverified offline dependency, and the licence of the chosen style code is `[UNVERIFIED]`. Size is not a risk.

## 1. OpenStreetMap coverage

### 1.1 Where is the centre and which bbox

Nominatim (`https://nominatim.openstreetmap.org/search?q=Lucera&format=json&limit=2`) returned the municipality relation 41284: centre 41.5082727, 15.3376465 (this is the `place` node used by OSM) and the comune bounding box lat 41.3932067-41.6013760, lon 15.1912756-15.4783846.

From the Overpass results:

- Fortezza svevo-angioina (way 1025593590): 41.5093554, 15.3217447 (centroid, west end of the town). The curtain wall encloses a large empty area, so a 50 m geofence on the centroid is useless: use a gate or a point on the visitor route (the centroid is 111 m from `Porta Lucera`, way 1025593592).
- Cathedral (way 404813260): 41.5080667, 15.3350518.
- Anfiteatro Romano Augusteo (way 32215446): 41.5082428, 15.3450353 (east end).

The Fortezza and the Anfiteatro are 2.2 km apart in longitude, so a single 1.5 km box cannot hold both. Two boxes were used:

| Box | South, West, North, East | Size (haversine) | Used for |
|---|---|---|---|
| **A (historic core)** | 41.5000, 15.3260, 41.5135, 15.3440 | 1501 m x 1499 m = 2.25 km² | Counts of streets, buildings (the requested 1.5 km box) |
| **B (extended)** | 41.499, 15.318, 41.516, 15.350 | 1890 m x 2665 m = 5.04 km² | POI listing, completeness grid, tile-size measurement (includes Fortezza and Anfiteatro) |

### 1.2 Counts

| Object | Box A (2.25 km²) | Box B (5.04 km²) |
|---|---|---|
| `highway=*` ways | 728 (628 named) | 979 (778 named) |
| `building=*` ways | 871 (31 named) | 1470 (44 named) |
| buildings with `addr:housenumber` | 1 | 2 |
| objects with `wikidata=` | 7 (2 nodes, 2 ways, 3 relations) | 16 (3 nodes, 8 ways, 5 relations) |

Box B in detail (from `out geom` and `out center`):

- Highway length is 117.9 km. By type, count and km: residential 525 / 54.0, tertiary 101 / 16.8, pedestrian 84 / 4.3, secondary 79 / 14.9, path 51 / 11.2, service 49 / 3.9, footway 46 / 4.4, steps 16 / 0.4, unclassified 11 / 3.1, track 7 / 4.8, tertiary_link 6, living_street 2, construction 2. 201 highway ways have no name.
- Building types: `yes` 870, `roof` 308, `shed` 205, industrial 25, church 17, school 10, residential 9, apartments 7.
- No building has `building:levels` or `height`. Any 3D extrusion in the tilted view will therefore use a default or flat height.
- Completeness check: a 300 m grid over box B has no empty cell inside the town. The only low-count cells are the Fortezza interior (0-3 buildings, expected: it is an open enclosure) and the town edges (north and east, countryside). Highway vertices are dense in all of them. Verdict: **street network and footprints look complete for the centre**. This is a counts-and-density check only, not a ground-truth comparison `[UNVERIFIED]` against a survey or the Catasto.
- Gaps that matter for the game: house numbers are almost absent (2 of 1470), so address-style hints cannot come from OSM. The `roof` and `shed` footprints (513 of 1470) are small structures that add visual clutter at high zoom.

### 1.3 POI candidates (box B)

Distinct OSM objects matching `tourism=attraction|museum|viewpoint|artwork`, `historic=*`, `amenity=place_of_worship`, `building=cathedral|church|castle|chapel`, `man_made=tower`, `amenity=fountain`, `place=square`, named parks, `tourism=information`: **58** (50 named, 8 unnamed, 6 with `wikidata`). No object has `tourism=artwork`, `building=cathedral` or `building=castle`. Coordinates are the node position, or the `center` of the way/relation. All coordinates are lat, lon.

The object type prefix is n=node, w=way, r=relation.

#### Heritage, tourism and towers

| OSM id | Name | Key tags | lat, lon | Notes |
|---|---|---|---|---|
| w1025593590 | Fortezza svevo-angioina di Lucera | historic=castle, wikidata=Q573650, wikipedia=it:Fortezza di Lucera, website | 41.5093554, 15.3217447 | No `building=castle`, no `tourism=attraction`. Centroid is inside the enclosure |
| w32215446 | Anfiteatro Romano Augusteo | historic=archaeological_site, building=amphitheatre, fee=yes, wikidata=Q2844414 | 41.5082428, 15.3450353 | Good |
| n403552056 | Porta Troia | historic=city_gate, tourism=attraction, wikidata=Q72161482 | 41.5057421, 15.3341524 | Good |
| n2314752281 | Porta Foggia | historic=ruins, tourism=attraction | 41.5055605, 15.3382265 | Named "Porta", tagged `ruins` rather than `city_gate`; no wikidata |
| n8599107536 | Terme Romane | historic=archaeological_site | 41.5101825, 15.3381894 | No wikidata, no tourism tag |
| w868475173 | Ex Convento di Sant'Anna | historic=monastery, building=yes, landuse=brownfield | 41.5084334, 15.3347995 | `brownfield` looks odd for a monastery |
| n4798628054 | Croce del Ss. Salvatore | historic=wayside_cross | 41.5133918, 15.327716 | |
| w404811831 | (no name) | historic=memorial | 41.4997046, 15.3336718 | Unnamed, near the railway station |
| w1025593591 | Porta di Castel Fiorentino | historic=city_gate | 41.5101447, 15.3227823 | Fortezza gates |
| w1025593592 | Porta Lucera | historic=city_gate | 41.5092678, 15.3230753 | Fortezza gate |
| w1025593593 | Porta Troja | historic=city_gate | 41.5083993, 15.3214264 | Fortezza gate. "Porta Troja" vs the "Porta Troia" in town |
| w1025593594 | Porta di Guardiola | historic=city_gate | 41.5093174, 15.3203375 | Fortezza gate |
| w404814445 | Torre della Leonessa (alt_name Torre della Regina) | man_made=tower, building=tower, tower:type=defensive | 41.508213, 15.3224535 | See the discrepancy in 2.4 |
| w1025593583 | Torre del Leone (alt_name Torre del Re) | man_made=tower, tower:type=defensive | 41.5097293, 15.3236543 | |
| w404816952 | (no name) | man_made=tower, tower:type=bell_tower | 41.5078567, 15.3317922 | Unnamed bell tower |
| n4798628035 | (no name) | tourism=viewpoint | 41.511831, 15.32882 | Unnamed viewpoint |
| n4798628055 | (no name) | tourism=viewpoint | 41.5134489, 15.3276394 | Unnamed viewpoint, next to the Villa comunale |
| n6117200162 | Mosaici di San Giusto | tourism=museum, fee=yes, addr:street=Piazza Beato Giovanni Vici | 41.5133266, 15.33052 | The only `tourism=museum` in box B |
| n429375491 | Chiosco telematico | tourism=information, information=office | 41.5054269, 15.3384202 | |
| w824317407 | Teatro Garibaldi | amenity=theatre, addr:street=Corso Giuseppe Garibaldi, check_date=2022-07-06 | 41.5058823, 15.336525 | **No wikidata** although Wikidata has Q37155992 |
| w404813272 | Politeama | amenity=theatre, ruins=yes | 41.5089414, 15.3320543 | Ruin |

#### Places of worship (27 objects with `amenity=place_of_worship`)

| OSM id | Name | lat, lon | Notes |
|---|---|---|---|
| w404813260 | Basilica cattedrale di Santa Maria Assunta | 41.5080667, 15.3350518 | wikidata=Q593993, building=church, basilica=minor, check_date=2022-07-06 |
| w404814239 | Basilica santuario di San Francesco Antonio Fasani | 41.5106103, 15.333683 | wikidata=Q3635642 |
| w627167330 | Chiesa del Santissimo Salvatore | 41.5138665, 15.3299955 | wikidata=Q45381099 (same QID as the library relation r6068418) |
| n5907694303 | Casa Natale di San Francesco Antonio Fasani | 41.5105079, 15.3358203 | |
| w404814372 | Chiesa di San Domenico | 41.508845, 15.3323577 | No wikidata (Q111524247 exists) |
| w404813273 | Chiesa di San Leonardo | 41.5081431, 15.3376246 | |
| w404814325 | Chiesa di Santa Maria delle Grazie alle Cammarelle | 41.5079328, 15.3318861 | |
| w404814057 | Chiesa di Santa Lucia | 41.5113743, 15.3368759 | |
| w404814457 | Chiesa di San Giovanni Battista | 41.505255, 15.3378478 | `image` points to a Commons file |
| w404814461 | Chiesa di Santa Maria della Spiga | 41.5118627, 15.339137 | |
| w404819198 | Chiesa di San Giacomo Maggiore | 41.5076031, 15.3392107 | |
| w404819595 | Chiesa di San Gaetano | 41.506668, 15.3376835 | |
| w404821805 | Chiesa di Santa Caterina | 41.5066235, 15.3367023 | |
| w404821061 | Chiesa di Cristo Re | 41.5085449, 15.3279096 | |
| w822904539 | Chiesa di Santa Maria del Carmine | 41.5099671, 15.3362579 | `building=yes`. A second, unnamed `building=church` (w404814258) sits at 41.5100383, 15.3362662: **duplicate** |
| w222475004 | Chiesa di Sant'Antonio Abate | 41.5099661, 15.3311941 | An unnamed duplicate (w404814040, 41.5099649, 15.3311948) overlaps it |
| w1155650422 | Chiesa del Ss. Sacramento | 41.5087868, 15.3328558 | |
| w1155650637 | Chiesa di San Bartolomeo | 41.5067538, 15.3329502 | |
| w1155651933 | Chiesa di Santa Maria della Libera | 41.5093197, 15.3336341 | |
| w404813645 | Chiesa di Santa Maria della Pietà | 41.5046556, 15.3320426 | |
| w222474999 | Ex convento della Pietà | 41.504438, 15.3322301 | place_of_worship on an ex-convent |
| w404814199 | Chiesa di Santa Maria delle Grazie | 41.4994137, 15.3389994 | |
| w404820554 | Chiesa di San Francesco Antonio Fasani | 41.50148, 15.3493584 | An unnamed place_of_worship with `fixme=shape` (w222478474, 41.5014855, 15.349386) overlaps it: **duplicate** |
| w404814432 | Centro della Comunità "Giovanni Paolo II" | 41.510818, 15.3378179 | `building=church` for a community centre: wrong-looking |
| w404813274 | Chiesa di San Pio X | 41.5003381, 15.3278102 | `building=residential` for a church: wrong-looking |

#### Squares, parks, fountains

| OSM id | Name | Tags | lat, lon | Notes |
|---|---|---|---|---|
| w222268870 | Piazza Giacomo Matteotti | place=square | 41.5102096, 15.3305555 | |
| w222313979 | Piazza del Carmine | place=square | 41.5095956, 15.3361219 | |
| w222275066 | Piazza Famiglia Lecce | place=square | 41.5064162, 15.3380171 | |
| w868174772 | Piazza San Francesco | place=square | 41.5103406, 15.3336764 | |
| w626290330 / n4798628071 | Piazza Beato Giovanni Vici da Stroncone | place=square | 41.513585, 15.3297912 | two objects |
| w36004811 | Piazza Giuseppe Papa | place=square, amenity=parking | 41.4998076, 15.3327991 | A car park, not a real piazza |
| w401817128 (plus 3 more ways) | Piazza del Duomo | highway=pedestrian | 41.5084584, 15.3342515 | No `place=square`: it is only street ways |
| r8709590 | Villa comunale di Lucera | leisure=park | 41.5133006, 15.3281007 | |
| w404811815 | Concertino | leisure=park | 41.5126372, 15.3293041 | |
| n13922575115 | "Fontana" | leisure=park | 41.5105472, 15.3296323 | **Wrong-looking**: a park named "Fontana" (probably a fountain) |
| n7680629576 | (no name) | amenity=fountain | 41.5096426, 15.3360783 | Unnamed fountain |

Other named features useful for flavour: Palazzo Nocelli (n4042251077, 41.5085853, 15.3342276) and Palazzo Cavalli (n4042251078, 41.5083325, 15.3341439) have no tags except a name; they are points with no tourism or historic tag.

#### Typos and anomalies spotted in names

`Piazza della Repubbliac` (w625767394) and `Piazza Giuseppe Maria Seconndo` (w667687868) are typos. `Piazza Beato Vici Giovanni da Stroncone` (w627167647) is a variant spelling of the same square.

#### What is missing

- **No museum is tagged for the two main museums.** A name search (`Museo|Fiorelli|...`, query `qm`) found no OSM object for the Museo civico Giuseppe Fiorelli or the Museo diocesano; only bus-stop names mention "Museo" and "Pinacoteca". Wikidata has both (section 5).
- **`wikidata=` coverage is low.** Only 6 of the 58 candidates carry the tag: Fortezza, Anfiteatro, Porta Troia, Cathedral, Basilica Fasani, SS. Salvatore (plus the library relation, the ITET school, the town and the roads). Wikidata items exist for many others (Teatro Garibaldi Q37155992, San Domenico Q111524247, Palazzo Mozzagrugno Q111524258, palazzo comunale Q135918526).
- `tourism=artwork`: zero objects.
- OSM does not tag a physical "entrance" for the Fortezza, the Anfiteatro or the museums. The game needs its own entry points.

## 2. Distances and walking route

### 2.1 Chosen POIs

12 stops, chosen for notability and spread. Elevation uses the EU-DEM 25 m values in section 3. Coordinates are those fetched in section 1, except the museum, which is the Wikidata item.

| Code | POI | Source id | lat, lon |
|---|---|---|---|
| FOR | Fortezza, Porta Lucera gate | OSM w1025593592 | 41.5092678, 15.3230753 |
| VIL | Villa comunale, viewpoint | OSM n4798628055 | 41.5134489, 15.3276394 |
| SAL | SS. Salvatore / Mosaici di San Giusto | OSM n6117200162 | 41.5133266, 15.33052 |
| DOM | Chiesa di San Domenico | OSM w404814372 | 41.508845, 15.3323577 |
| FAS | Basilica S. F. A. Fasani | OSM w404814239 | 41.5106103, 15.333683 |
| CAT | Cattedrale S. Maria Assunta | OSM w404813260 | 41.5080667, 15.3350518 |
| FIO | Museo civico Giuseppe Fiorelli | Wikidata Q21552075 (not in OSM) | 41.50759, 15.33625 |
| TEA | Teatro Garibaldi | OSM w824317407 | 41.5058823, 15.336525 |
| TRO | Porta Troia | OSM n403552056 | 41.5057421, 15.3341524 |
| FOG | Porta Foggia | OSM n2314752281 | 41.5055605, 15.3382265 |
| TER | Terme Romane | OSM n8599107536 | 41.5101825, 15.3381894 |
| ANF | Anfiteatro Augusteo | OSM w32215446 | 41.5082428, 15.3450353 |

### 2.2 Great-circle distance matrix (metres)

Haversine, R = 6371008.8 m, computed with `python3 -I`.

```
       FOR   VIL   SAL   DOM   FAS   CAT   FIO   TEA   TRO   FOG   TER   ANF
  FOR     0   600   767   774   896  1006  1113  1182  1002  1327  1263  1832
  VIL   600     0   240   645   594   860   969  1120  1014  1244   951  1560
  SAL   767   240     0   521   401   696   797   967   896  1076   728  1334
  DOM   774   645   521     0   225   240   353   478   376   610   508  1058
  FAS   896   594   401   225     0   305   398   577   543   677   378   981
  CAT  1006   860   696   240   305     0   113   272   269   384   352   832
  FIO  1113   969   797   353   398   113     0   191   270   279   330   735
  TEA  1182  1120   967   478   577   272   191     0   198   146   498   756
  TRO  1002  1014   896   376   543   269   270   198     0   340   597   948
  FOG  1327  1244  1076   610   677   384   279   146   340     0   514   641
  TER  1263   951   728   508   378   352   330   498   597   514     0   609
  ANF  1832  1560  1334  1058   981   832   735   756   948   641   609     0
```

### 2.3 Geofence overlap

With a 50 m radius two geofences overlap when the centres are closer than 100 m.

- **No pair of these 12 is closer than 100 m.**
- Closest pairs: CAT-FIO 113 m and TEA-FOG 146 m (the geofence edges are 13 m and 46 m apart; with GPS error of 10-30 m in narrow streets these will feel adjacent, so expect to trigger both or neither).
- Closer pairs exist among the other candidates:
  - Cathedral, Palazzo Vescovile and Museo diocesano are all on Piazza Duomo. The Regione Puglia coordinates give Cathedral (41.508026, 15.334429) and Museo diocesano (41.508232, 15.334416): about 23 m apart. In OSM, Palazzo Nocelli and Palazzo Cavalli are 28 m apart. Treat them as one POI with several content items.
  - Sant'Antonio Abate and its duplicate polygon, and Santa Maria del Carmine and its duplicate: 0-8 m (data duplicates, not real distinct places).
  - Cathedral to Teatro Garibaldi 272 m, TEA-TRO 198 m: fine.

### 2.4 Source coordinates disagree

For the same monument (metres between sources, computed):

| Monument | OSM vs Regione Puglia | OSM vs Wikidata | Regione vs Wikidata |
|---|---|---|---|
| Anfiteatro | **286** | 15 | 271 |
| Fortezza (centroid) | 7 | 21 | 25 |
| Cattedrale | 52 | 6 | 48 |
| Basilica Fasani | 27 | 21 | 47 |
| Teatro Garibaldi | 12 | 19 | 14 |
| San Domenico | 22 | 1 | 22 |
| Villa comunale (OSM centroid vs Regione point at Piazza Matteotti) | **400** | - | - |
| Torre della Regina (OSM alt_name of Torre della Leonessa vs Regione "Viale Castello") | **397** | - | - |

The Museo Fiorelli is 11 m apart between Wikidata and Regione Puglia. Conclusion: OSM and Wikidata agree for the Anfiteatro; the Regione Puglia point is probably wrong or refers to the access road `[UNVERIFIED]`. Every geofence centre should be surveyed on site before release.

### 2.5 Walking route

Assumptions (mine, not measured): straight-line distance times 1.3 as a street-detour factor, walking speed 4.5 km/h, 4 min dwell per stop. The street graph was not routed; real distances will differ.

Findings:

- All 12 stops as a loop: 4.61 km straight-line (about 6.0 km walked), 80 min walking, 140 min with 5 min per stop. **Too long for 60-90 min.**
- Compact loop (exhaustive search over the order of the 8 central stops, minimal straight-line length): FAS - DOM - CAT - TRO - TEA - FOG - FIO - TER - FAS.

| Leg | Straight-line (m) |
|---|---|
| FAS to DOM | 225 |
| DOM to CAT | 240 |
| CAT to TRO | 269 |
| TRO to TEA | 198 |
| TEA to FOG | 146 |
| FOG to FIO | 279 |
| FIO to TER | 330 |
| TER to FAS | 378 |
| **Total** | **2067** (about 2.69 km with the 1.3 factor) |

Estimated time: 36 min walking + 8 x 4 min = **about 68 min**. Adding SAL gives 2764 m straight and about 84 min (still inside 90 min).

Optional spurs (add on a second session or as an advanced route):

- **West spur, Fortezza**: FOR is 767-1006 m from the core (Cathedral 1006 m, DOM 774 m). VIL is 600 m from FOR and 240 m from SAL. The route FOR - VIL - SAL - FAS - DOM - CAT - TRO - TEA - FOG - FIO - TER is 2930 m straight, about 95 min (11 stops).
- **East spur, Anfiteatro**: ANF is 609 m from the Terme Romane, 641 m from Porta Foggia, 735 m from the museum. One-way spur about 10-15 min.
- Both spurs together make a one-way route FOR to ANF of 12 stops: 3.54 km straight, about 61 min walking (open path, optimal), but about 121 min with 5 min per stop. Do not offer it as a single 60-90 min session.

## 3. Elevation and terrain

Sources opened: Open-Meteo Elevation API (`https://api.open-meteo.com/v1/elevation`), documented as Copernicus DEM GLO-90, 90 m resolution (`https://open-meteo.com/en/docs/elevation-api`); and the Open Topo Data public API, dataset `eudem25m` (`https://api.opentopodata.org/v1/eudem25m`), described as EU-DEM, 25 m, vertical accuracy ±7 m RMSE (`https://www.opentopodata.org/datasets/eudem/`).

| Point | EU-DEM 25 m | Open-Meteo 90 m |
|---|---|---|
| Fortezza (Porta Lucera) | 241.0 | 241 |
| Villa comunale viewpoint | 220.4 | 205 |
| SS. Salvatore | 226.5 | 225 |
| Basilica Fasani | 225.0 | 226 |
| Cattedrale | 224.8 | 223 |
| Teatro Garibaldi | 222.9 | 224 |
| Porta Troia | 219.5 | 223 |
| Porta Foggia | 219.0 | 221 |
| Terme Romane | 214.2 | 214 |
| San Domenico | 228.1 | 227 |
| Anfiteatro | 197.1 | 194 |
| Railway station (Lucera, node 754507279) | 177.1 | 178 |

Reading:

- The whole 8-stop core loop lies within about 214-228 m: **no notable climb inside the loop**. Summing the POI-to-POI differences gives +13 m / -52 m for the one-way path FOR to ANF and +53 / -48 m for the 12-stop loop (these sums hide intermediate ups and downs, and ±7 m is comparable to the signal).
- The Fortezza is the high point (about 241 m): about 16 m above the cathedral over about 1000 m (1.6 % average).
- The Anfiteatro is lower: about 17 m below the Terme Romane over 609 m (2.8 %) and about 28 m below the cathedral.
- The steep part is the edge of the town, not the centre: station (177 m) to cathedral is +48 m over about 1000 m (4.8 % average, straight line). The OSM data has 16 `highway=steps` ways in box B (0.37 km), which is consistent with local stairs but their positions were not mapped here.
- Not verified: actual street gradients, accessibility (wheelchair or stroller) and the real hill profile. The Regione Puglia POI text for the Villa comunale says it stands on the "Colle del Belvedere", with views over the Tavoliere (that dataset's own description).

## 4. Vector tiles and offline feasibility

### 4.1 Sources

| Source | What | Size or limit (evidence) | Licence and attribution |
|---|---|---|---|
| **Protomaps daily build** | Planet vector tiles, zoom 0-15, one PMTiles file. `pmtiles extract` cuts a bbox: `pmtiles extract INPUT.pmtiles OUTPUT.pmtiles --bbox=MIN_LON,MIN_LAT,MAX_LON,MAX_LAT` (docs: `https://docs.protomaps.com/pmtiles/cli`) | Build `https://build.protomaps.com/20261020.pmtiles` is 139,013,292,063 bytes (HTTP HEAD, `accept-ranges: bytes`, last-modified 2026-10-20). Docs: full planet roughly 120 GB, each additional zoom level roughly doubles the size, builds URL "may change", do not hotlink (`https://docs.protomaps.com/basemaps/downloads`) | The docs describe the basemap as an ODbL "Produced Work", OpenStreetMap attribution required. Licence of the style code and of the `@protomaps/basemaps` repo: `[UNVERIFIED]` (not opened) |
| **OpenFreeMap** | Free hosted OpenMapTiles-schema vector tiles with MapLibre styles (`https://tiles.openfreemap.org/styles/liberty`, also bright, positron) | Tilejson (`https://tiles.openfreemap.org/planet`): maxzoom 14, version 20261018. Per the quick start (`https://openfreemap.org/quick_start/`, read through a summarising fetch): offline downloads allowed up to 3,000 tiles or 50 MB, at most 4 parallel requests, unique User-Agent; larger ones need contact; self-hosting supported | Attribution string from tilejson: "OpenFreeMap, © OpenMapTiles, Data from OpenStreetMap". It is an online service: it does not by itself give an offline file |
| **Geofabrik Italy** | `.osm.pbf` data (not tiles) | `https://download.geofabrik.de/europe/italy.html`: Sud 401 MB, Centro 367 MB, Isole 205 MB, Nord-Est 596 MB, Nord-Ovest 565 MB; `italy-latest` data up to 2026-10-20T20:23:47Z. Whether Foggia province is in "Sud" is `[UNVERIFIED]` (not checked). 401 MB is far over the 50 MB cap used in this research, so it was not downloaded | ODbL 1.0 (page footer) |
| **OpenMapTiles** | A schema and toolchain to generate tiles from OSM | Not downloaded | Per `https://openmaptiles.org/docs/`: schema/code "BSD + CC-BY" (variants and versions not specified there); data ODbL; attribution "© OpenMapTiles" and "© OpenStreetMap contributors" |
| **Overpass API** | Live queries, JSON, not tiles | See appendix | ODbL (`copyright` field in every response) |
| OpenStreetMap itself | Data | | `https://www.openstreetmap.org/copyright`: credit OpenStreetMap by displaying an attribution notice, and make clear the data is available under the Open Database License. The tile service of openstreetmap.org is not for third parties: "cannot provide a free-of-charge map API or map tiles for third-parties" |

`pmtiles` CLI: **not installed** on this machine (`which pmtiles` found nothing); nothing was installed.

### 4.2 Measured size of a bbox extract

The CLI was not available, so I read the real Protomaps daily build with HTTP byte-range requests, parsed the PMTiles v3 header, root directory and leaf directories with a small Python script, and summed the stored (gzip) length of every tile that intersects the bbox, de-duplicating identical tile data. 10 requests, 1.07 MB transferred in total (no large download). All tiles were found (no missing). Result is **tile data only**; the header, directories and metadata of a real extract add a small amount `[UNVERIFIED]` and the exact output of `pmtiles extract` was not produced.

Build 20261020, header: PMTiles version 3, zoom 0-15, tile type 1 (MVT), internal and tile compression gzip, clustered.

| Zoom | Box A tiles / bytes | Box B tiles / bytes | Comune bbox tiles / bytes |
|---|---|---|---|
| 0 | 1 / 66,795 | 1 / 66,795 | 1 / 66,795 |
| 1 | 1 / 77,373 | 1 / 77,373 | 1 / 77,373 |
| 2 | 1 / 126,563 | 1 / 126,563 | 1 / 126,563 |
| 3 | 1 / 117,372 | 1 / 117,372 | 1 / 117,372 |
| 4 | 1 / 127,035 | 1 / 127,035 | 1 / 127,035 |
| 5 | 1 / 115,543 | 1 / 115,543 | 1 / 115,543 |
| 6 | 1 / 77,902 | 1 / 77,902 | 1 / 77,902 |
| 7 | 1 / 54,680 | 1 / 54,680 | 1 / 54,680 |
| 8 | 1 / 84,788 | 1 / 84,788 | 2 / 135,571 |
| 9 | 2 / 101,414 | 2 / 101,414 | 4 / 188,530 |
| 10 | 2 / 43,041 | 2 / 43,041 | 4 / 71,765 |
| 11 | 2 / 13,945 | 2 / 13,945 | 6 / 60,033 |
| 12 | 2 / 21,474 | 2 / 21,474 | 20 / 161,869 |
| 13 | 4 / 42,750 | 4 / 42,750 | 56 / 184,652 |
| 14 | 4 / 67,098 | 4 / 67,098 | 196 / 333,198 |
| 15 | 6 / 104,456 | 12 / 135,276 | 729 / 775,376 |
| **Total z0-15** | **1,242,229 B (1.24 MB)** | **1,273,049 B (1.27 MB)** | **2,674,257 B (2.67 MB)** |

Notes:

- Box A is the 1.5 km core, box B the 5.04 km² extended area, the comune bbox is the Nominatim box (lat 41.3932067-41.6013760, lon 15.1912756-15.4783846).
- z0-z9 tiles cover big areas and hold 0.95 MB of the 1.27 MB (box B); z10-15 for box B is 0.32 MB. This is a floor on what a bbox extract keeps, since low-zoom tiles are whole tiles. If this matters, a custom build with `--minzoom` is possible but the docs warn it needs many more requests.
- Protomaps stops at z15. The tilted view at about z16-18 relies on MapLibre overzooming the z15 tiles (the building polygons will not be more detailed). `[UNVERIFIED]`: how it looks at pitch.
- Cross-check, OpenFreeMap (OpenMapTiles schema) real tiles for box B, z0-14: 25 tiles, 2,982,854 bytes (gzip as served), of which z10-14 is 281,693 bytes. z14 alone is 137,014 bytes for 4 tiles, about twice the Protomaps z14 (67,098 bytes): schemas differ, so use only as an order of magnitude.
- Order of magnitude for the team: **below 3 MB for the entire comune, about 1.3 MB for the walking area**. Well below the 50 MB OpenFreeMap offline cap too.
- Not counted: glyph PBFs (fonts) for labels, sprite sheets, the style JSON, the MapLibre bundle. These matter for offline: a style that references remote `glyphs`/`sprite` URLs will fail offline unless cached or bundled. `[UNVERIFIED]` size and licence of the fonts.

### 4.3 What remains unverified

- Output of the real `pmtiles extract` (file size including directories) and that the daily build keeps a stable URL (the docs say URLs may change; a pinned copy, for example one downloaded once and stored in the project's own bucket, is safer).
- Licence of the Protomaps style code, of its glyph fonts and sprites.
- Whether OSM contributors' tags (names, museums) change before the project is finished: all numbers are a snapshot of 2026-10-21.
- Rendering quality of buildings at pitch and the absence of building heights.
- OpenFreeMap terms beyond the quick-start page summary.
- Geofabrik regional file for Foggia province.

## 5. Open data from institutions

| Source | What I opened | What exists for Lucera | Licence seen |
|---|---|---|---|
| **Regione Puglia, dati.puglia.it** (CKAN) | `https://dati.puglia.it/ckan/api/3/action/package_search?q=...`, `package_show`, and the dataset files | Dataset "Luoghi pugliesi di interesse turistico, culturale, naturalistico - progressivo" (`https://dati.puglia.it/ckan/dataset/luoghi-di-interesse-turistico-culturale-naturalistico-progressivo`, modified 2026-10-17). I downloaded the CSV (`https://osservatorio.dms.puglia.it/opendata/puglia_luoghi/luoghi_interesse.csv`, 3.19 MB, 1,589 rows). **19 rows have `comune` = Lucera**, with id, Italian description, lat/lon and address: Anfiteatro romano, Basilica Fasani, Biblioteca Bonghi, Castello Svevo Angioino, Cattedrale, Chiesa del Carmine, Chiesa di San Domenico, Masseria Posta di Torrebianca, Museo Diocesano di Arte Sacra, Museo di Archeologia Urbana "Giuseppe Fiorelli", Palazzo Cavalli, Palazzo Curato, Palazzo Mozzagrugno, Palazzo Ramamondi, Palazzo Vescovile, Palazzo del Tribunale, Teatro Garibaldi, Torre della Regina, Villa Comunale. English names are present only for some rows. A search for "lucera" in the catalogue returned one dataset, a transport timetable (Foggia-Lucera 2021) | **CC-BY-4.0** (field `license_title` of the dataset). Other cultural datasets in the catalogue: "Luoghi della Cultura - progressivo" (CC-BY-4.0, JSON/XML, no row mentioning Lucera in the JSON I downloaded), many regional datasets with CC0 or CC-BY-4.0, a few with "Licenza Sconosciuta". Note the positional disagreements in 2.4 |
| **Comune di Lucera** | Homepage `https://www.comune.lucera.fg.it/` (read through a summarising fetch) | No "open data" section found on the homepage. It links place pages (Anfiteatro `.../vivere_il_comune/luoghi/luogo_7.html`, Fortezza `.../luogo_8.html`, Basilica `.../luogo_14.html`) and a map `https://www.geoplan.it/mappa/10861` (not opened further) | No licence mentioned on what I read. Treat as copyrighted text and photos |
| **Ministero della Cultura, Catalogo generale** `catalogo.beniculturali.it` / `catalogo.cultura.gov.it` | HTTP request | The site answered curl with an anti-bot challenge page ("Making sure you're not a bot", HTTP 401). **Content for Lucera `[UNVERIFIED]`**. The MiC page `https://cultura.gov.it/dati-della-cultura` mentions the linked-data platform `dati.cultura.gov.it`, and a SPARQL endpoint and an OAI repository on `dati.culturaitalia.it` | On that page, CC0 is stated only for data aggregated from CulturaItalia. No licence stated for `dati.cultura.gov.it`, nor for the Catalogo. Do not assume one |
| **Vincoli in Rete** (ISCR) | `http://vincoliinrete.beniculturali.it/VincoliInRete/vir/utente/login` (read through a summarising fetch) | Consultation of architectural and archaeological cultural properties with search and map; I did not run a Lucera search (login page only) | No licence or open-data download statement on the page. It says that any data used must cite "Istituto Superiore per la Conservazione ed il Restauro" and that "I dati presenti su VIR non sono certificati". Not suitable for bulk reuse without clarification |
| **Wikidata** | SPARQL (`https://query.wikidata.org/sparql`) for items with `P131 = Q51933` (Lucera): 88 distinct items, 52 with coordinates | See list below | **CC0** (`https://www.wikidata.org/wiki/Wikidata:Licensing`: structured data "released into the public domain under Creative Commons Zero") |
| **Wikimedia Commons** | `https://commons.wikimedia.org/wiki/Category:Lucera` | 10 subcategories (Architecture in Lucera, Art in Lucera, Events, Historical images, Lucera in art, Luceria (ancient city), People of Lucera, ...) and 45 files directly; no dedicated subcategories for monuments, churches or museums in the top category. Wikidata items carry `P373` Commons category names such as "Cittadella di Lucera", "Cathedral (Lucera)", "Amphitheatre (Lucera)", "Museo civico Giuseppe Fiorelli (Lucera)", "Porta Troia (Lucera)" (existence of those categories not individually opened) | "Files are available under licenses specified on their description page": each image needs its own licence check. Not all are free |

Wikidata items of interest (Wikidata coordinates, lon/lat flipped to lat, lon; not verified in the field):

| QID | Label | lat, lon | Remark |
|---|---|---|---|
| Q573650 | Castello di Lucera | 41.509413, 15.321508 | heritage designation "bene culturale italiano" |
| Q593993 | basilica cattedrale di Santa Maria Assunta | 41.50802778, 15.335 | |
| Q2844414 | anfiteatro romano di Lucera | 41.508256, 15.344853 | |
| Q3635642 | basilica Santuario di San Francesco Antonio Fasani | 41.5105625, 15.3334375 | |
| Q3868271 | Museo diocesano | 41.507858535, 15.334276805 | "bene culturale italiano"; not a museum in OSM |
| Q21552075 | Museo civico Giuseppe Fiorelli | 41.50759, 15.33625 | "bene culturale italiano"; not a museum in OSM |
| Q37155992 | Teatro Garibaldi | 41.506034, 15.3364153 | |
| Q72161482 | Porta Troia | 41.505726, 15.334177 | In OSM at 41.5057421, 15.3341524 (about 15 m) |
| Q111524247 | chiesa di San Domenico | 41.50885, 15.33236 | |
| Q111524258 | palazzo Mozzagrugno | 41.50548, 15.33591 | |
| Q135918526 | palazzo comunale | 41.506167603, 15.336580358 | |
| Q105620976 | Palazzo Candida | 41.51017, 15.33687 | |
| Q118690688 | Palazzo Vescovile di Lucera | 41.507806, 15.334519 | |
| Q3927686 | quercia di Santa Justa | none | monumental tree, no coordinates |
| Q45381099 | ex convento e chiesa del Santissimo Salvatore | 41.513485, 15.3299855 | |

Also returned by the query: about 36 schools (most of them without coordinates), further churches and chapels (some outside the town, for example in the countryside), a cemetery, archives and libraries. Many items were created in bulk from administrative registers, so their relevance for the game is limited.

Practical consequence: the game's own POI catalogue can be seeded from OSM (geometry), Wikidata (CC0 ids, labels, coordinates) and the Regione Puglia dataset (CC-BY-4.0 descriptions, with attribution to the Regione). Descriptions written by the team remain the safest content.

## Appendix A: Overpass queries

Endpoint `https://overpass-api.de/api/interpreter`, POST, `curl -s -A "sapd-student-project/1.0" --data-urlencode data@FILE.ql URL`. Large first attempts (a big bbox with many alternatives, and a case-insensitive name regex over a 0.05 x 0.06 degree box) returned an HTML "502 Gateway Timeout, server at capacity" page repeatedly, also on `overpass.kumi.systems` and `overpass.private.coffee`; `/api/status` reported free slots. Splitting into one category per query and retrying once after 20-30 s worked. About 25 requests in total over about 20 minutes. Box B = `(41.499,15.318,41.516,15.350)`; box A = `(41.5000,15.3260,41.5135,15.3440)`.

```
# Q-hist (box B)
[out:json][timeout:30];
nwr["historic"](41.499,15.318,41.516,15.350);
out center tags;

# Q-tourism
[out:json][timeout:30];
nwr["tourism"~"^(attraction|museum|viewpoint|artwork)$"](41.499,15.318,41.516,15.350);
out center tags;

# Q-worship
[out:json][timeout:30];
nwr["amenity"="place_of_worship"](41.499,15.318,41.516,15.350);
out center tags;

# Q-building-types
[out:json][timeout:30];
nwr["building"~"^(cathedral|church|castle|chapel)$"](41.499,15.318,41.516,15.350);
out center tags;

# Q-tower
[out:json][timeout:30];
nwr["man_made"="tower"](41.499,15.318,41.516,15.350);
out center tags;

# Q-squares-fountains-parks-info
[out:json][timeout:30];
(nwr["amenity"="fountain"](41.499,15.318,41.516,15.350);
 nwr["place"="square"](41.499,15.318,41.516,15.350);
 nwr["leisure"="park"]["name"](41.499,15.318,41.516,15.350);
 nwr["highway"="pedestrian"]["area"="yes"](41.499,15.318,41.516,15.350);
 nwr["tourism"="information"](41.499,15.318,41.516,15.350););
out center tags;

# Q-counts for box A (the same six statements were run with box B coordinates)
[out:json][timeout:60];
way["highway"](41.5000,15.3260,41.5135,15.3440);out count;
way["highway"]["name"](41.5000,15.3260,41.5135,15.3440);out count;
way["building"](41.5000,15.3260,41.5135,15.3440);out count;
way["building"]["name"](41.5000,15.3260,41.5135,15.3440);out count;
way["building"]["addr:housenumber"](41.5000,15.3260,41.5135,15.3440);out count;
nwr["wikidata"](41.5000,15.3260,41.5135,15.3440);out count;

# Q-highways geometry (length and type breakdown, box B)
[out:json][timeout:60];way["highway"](41.499,15.318,41.516,15.350);out geom tags;

# Q-buildings (centres, grid density, box B)
[out:json][timeout:60];way["building"](41.499,15.318,41.516,15.350);out center tags;

# Q-wikidata (box B)
[out:json][timeout:60];nwr["wikidata"](41.499,15.318,41.516,15.350);out center tags;

# Q-named-features (box B)
[out:json][timeout:60];nwr["name"~"^(Museo|Teatro|Palazzo|Torre|Porta|Fontana|Villa|Monumento|Arco|Mura|Casa|Convento|Santuario|Parco|Largo|Piazza)"](41.499,15.318,41.516,15.350);out center tags;

# Q-museum-search (box B)
[out:json][timeout:60];(nwr["name"~"[Mm]useo|Fiorelli|Mosaic|Teatro|Pinacoteca|Biblioteca|Mura"](41.499,15.318,41.516,15.350);nwr["tourism"~"gallery|museum|information"](41.499,15.318,41.516,15.350);nwr["museum"](41.499,15.318,41.516,15.350);nwr["amenity"~"theatre|arts_centre|library"](41.499,15.318,41.516,15.350););out center tags;
```

Note on the first exploratory query (centre discovery): `nwr["historic"](41.500,15.320,41.520,15.350)` returned 11 objects, which led to the choice of boxes A and B.

## Appendix B: Other requests (for reproducibility)

```
# Municipality centre and bbox
curl -A "sapd-student-project/1.0" "https://nominatim.openstreetmap.org/search?q=Lucera&format=json&limit=2"

# Elevation, EU-DEM 25 m (locations lat,lon separated by |)
curl "https://api.opentopodata.org/v1/eudem25m?locations=41.5080667,15.3350518|41.5092678,15.3230753|..."
# Elevation, Copernicus GLO-90 via Open-Meteo
curl "https://api.open-meteo.com/v1/elevation?latitude=41.5092678,41.5134489,...&longitude=15.3230753,15.3276394,..."

# Wikidata items located in Lucera (SPARQL)
SELECT ?item ?itemLabel ?coord ?inst ?instLabel ?commons ?heritage ?heritageLabel WHERE {
  ?item wdt:P131 wd:Q51933 .
  OPTIONAL { ?item wdt:P625 ?coord } OPTIONAL { ?item wdt:P31 ?inst }
  OPTIONAL { ?item wdt:P373 ?commons } OPTIONAL { ?item wdt:P1435 ?heritage }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "it,en". } } LIMIT 300

# Regione Puglia CKAN
curl "https://dati.puglia.it/ckan/api/3/action/package_search?q=lucera&rows=10"
curl "https://dati.puglia.it/ckan/api/3/action/package_search?q=beni+culturali&rows=20"
curl "https://dati.puglia.it/ckan/api/3/action/package_show?id=luoghi-di-interesse-turistico-culturale-naturalistico-progressivo"

# Tile-size measurement
curl -I https://build.protomaps.com/20261020.pmtiles          # 139013292063 bytes, accept-ranges: bytes
curl -r START-END https://build.protomaps.com/20261020.pmtiles # header (127 B), root directory, leaf directories
curl https://tiles.openfreemap.org/planet                      # tilejson
curl https://tiles.openfreemap.org/planet/20261018_080001_pt/{z}/{x}/{y}.pbf   # 25 tiles for box B, z0-14
```

To reproduce the extract with the real tool (not run here): `pmtiles extract https://build.protomaps.com/20261020.pmtiles lucera.pmtiles --bbox=15.318,41.499,15.350,41.516 --maxzoom=15` (syntax from the Protomaps docs; the date in the URL changes daily).
