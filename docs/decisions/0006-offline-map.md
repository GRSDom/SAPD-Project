# 0006 – Offline map

- **Status:** proposed
- **Date:** 2026-10-21
- **Deciders:** project team

## Context

The game is an offline-first PWA ([ADR 0001](0001-technology-stack.md)) and the [core-loop design brief](../design/core-loop-brief.md) asks for a tilted, avatar-following perspective map with a top-down option. Players walk through Lucera with an unreliable connection, so the map cannot depend on a tile server at play time. Constraints:

- the map must render with no network after the first visit, including its fonts and icons;
- the data is OpenStreetMap, whose licence (ODbL) requires visible attribution;
- the area is small (the centre of one town), so the data is small;
- the architecture boundary of [ADR 0002](0002-frontend-platform-and-game-core-separation.md): the map is presentation in `apps/web` and owns no game rule.

Facts measured in this project (see [docs/city/lucera/map-and-data.md](../city/lucera/map-and-data.md) and the prototype): an extract of the Protomaps basemap for the Lucera area (bbox 15.31,41.495 to 15.355,41.52, zoom 0 to 15, 47 tiles) is **1.3 MB**; the whole municipality is estimated at about 2.7 MB. OpenStreetMap geometry (roads, buildings) is good in the centre; POI tags are poor, so POIs come from our own list.

## Options considered

1. **Online raster tiles (OpenStreetMap or a commercial provider).** Simplest, but not offline, and public OSM tile servers restrict heavy use. Rejected: breaks the driver.
2. **Raster tiles cached by the service worker.** Works offline for visited areas only, large (many PNGs), and gives no tilt, extruded buildings or restyling. Rejected.
3. **Self-hosted vector tiles in a single PMTiles archive, rendered by MapLibre GL JS (chosen).** One static file, no tile server, restylable, supports tilt and extruded buildings.
4. **A different vector stack (OpenMapTiles with a tile server, or a native map SDK).** More infrastructure, or tied to a platform and its terms. Rejected for a PWA with two developers.

## Decision

Option 3, with these choices:

- **Data:** an extract of the Protomaps daily basemap for a bounding box around Lucera, zoom 0 to 15, produced by `scripts/make-lucera-tiles.sh` with the `pmtiles` command-line tool and committed as `apps/web/public/maps/lucera.pmtiles` (1.3 MB). The extract is regenerated when the area or the data needs refreshing; each regeneration adds a new binary to the git history, so do it rarely.
- **Loading:** the app downloads the whole archive once and serves tile bytes from memory through a custom PMTiles source (`MemorySource`) registered with MapLibre's `pmtiles://` protocol. This avoids HTTP range requests, which a precaching service worker does not answer by default.
- **Offline:** the archive and the bundled MapLibre worker are in the Workbox precache (`vite-plugin-pwa`, limit raised to 5 MB).
- **Style:** generated in code from the `@protomaps/basemaps` layer definitions with our own colours, **with every label and icon layer removed** (so no glyph or sprite files are needed, which would otherwise be extra offline assets), and buildings drawn as `fill-extrusion` for depth. The places that matter are our own markers, not map labels.
- **Camera:** tilted about 62 degrees, following the player's location puck, with a flat top-down view as an option. The camera's direction of travel comes from consecutive positions for now; the compass is a later step.
- **Attribution:** printed in the interface (OpenStreetMap contributors, ODbL, and Protomaps), because the map control is hidden.

Patterns applied: the map is a **view adapter** behind the game state (it receives positions, POIs and stamp state and owns no rule, ADR 0002); **Strategy** for the tile source (in-memory today, any `pmtiles` source tomorrow).

## Consequences

- **Verified in this prototype:** with Chrome headless (software WebGL), the production build renders the tilted 3D map of Lucera, markers, avatar and geofence rings; after the service worker was active, **with the network switched off and the page reloaded, the map still rendered** from the cache.
- **Not verified, to test on real phones before relying on it:** frame rate and battery with 3D buildings on mid-range Android and iPhone; memory use of holding the archive in RAM on low-end devices; behaviour when the browser evicts the cache; whether `pmtiles` and MapLibre need adjustments on iOS Safari.
- **No street or place names on the map.** It is a design choice that depends on the markers and on the text list of nearby places required for accessibility; if names are wanted later, glyph and sprite files must be hosted and precached.
- **The map is only as good as the data:** OpenStreetMap buildings are present in the centre; the sources disagree by tens of metres on some monuments, so geofence centres must be surveyed on site, independently of the map.
- **Area growth:** a larger area needs a larger extract and possibly a different loading strategy than holding everything in memory.
- **Licences:** ODbL for the data and BSD-3-Clause for MapLibre, `pmtiles` and `@protomaps/basemaps` (checked on npm); the licence of the planet-build service itself was not reviewed in full. A visible attribution is mandatory.
- **Open:** compass heading on iPhone (permission), a real `LocationProvider` adapter replacing the simulated one, photo markers with local licensed images, the AR moment (a separate decision).
