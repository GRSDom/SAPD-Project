# 0006 – Offline map

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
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
- **Open:** photo markers with local licensed images, the AR moment (a separate decision). The compass and the real `LocationProvider` adapter are done, see the amendments below.

## Amendment 2026-10-27: the map turns with the compass

The camera used to turn only with the direction of travel taken from two positions, so a player standing in front of a monument could not turn the map by turning. It now follows the **device compass**.

- **Port and adapter:** `HeadingProvider` (`enable()`, `watch()`) in `game-core`; `browserHeading` in `apps/web` reads the DeviceOrientation events. Chrome and Firefox on Android give an absolute orientation (`deviceorientationabsolute`); Safari gives `webkitCompassHeading` and, on iOS, only grants the sensor after a **tap**, so `enable()` is called in the same click as "Usa la mia posizione" (the permission is asked together with the position). Nothing is stored or sent. Magnetic north is used as it comes (a few degrees from true north in Lucera).
- **Pure logic in `game-core`, with tests:** `compassHeading(alpha, beta, gamma)` combines the horizontal direction of the top edge (phone flat) and of the back (phone upright), which agree in between, so the heading is continuous across the way a phone is really held; `createHeadingFilter` is a circular moving average (350° and 10° average to 0°) with a dead band, so the map does not tremble; `chooseHeading` takes the compass while a reading is younger than 3 s, otherwise the direction of travel, otherwise the last heading.
- **Demo mode** does not use the compass (the walk is simulated and sets its own direction). The manifest asks for portrait orientation, because the maths assumes it.
- **Verified:** unit tests of the maths; in headless Chrome against the dev build, with the sensor permission granted and absolute orientation events fed to the page, the map bearing followed upright, tilted and flat poses, took the short way across north, and held its direction when the sensor stopped. Chrome's own orientation emulation only produces relative events, so the absolute path was tested with synthetic events; with the permission denied the app keeps the direction of travel.
- **Not verified, to test on real phones:** the iOS permission dialog and `webkitCompassHeading`, the accuracy and drift of real magnetometers (they need calibration near metal and in narrow streets), how the 10 readings per second weigh on a mid-range phone together with the 3D map, and landscape (not handled).

## Amendment 2026-10-28: interactive exploration and Lucera spatial barrier

The map was previously non-interactive (`interactive: false`), rigidly tethering the camera to the player's position or the demo walk. Players could not inspect monuments or look around freely.

- **Interactive exploration with auto-follow decoupling:**
  - Removed `interactive: false`: drag pan, pinch-to-zoom, pitch and rotate are enabled natively via MapLibre.
  - Introduced a `following` state in `MapView.tsx`: user drag or gesture (`movestart` with `originalEvent`, `dragstart`) decouples the camera so players can pan freely without the location engine snapping the view back.
  - Added a dedicated recenter button (under the compass, with a crosshair/target icon) allowing players to re-couple the camera and ease smoothly back to their location.
- **Lucera spatial barrier (`maxBounds`):**
  - Camera movement is strictly constrained to the Lucera area using MapLibre's `maxBounds` set to `[ [15.31, 41.495], [15.355, 41.52] ]` (approx. ~1.5 - 2 km around the historic center, matching the bounding box in `scripts/make-lucera-tiles.sh`).
  - Constrained `minZoom` to `13.8` (so users cannot zoom out into void space where tiles do not exist) and `maxZoom` to `19.5`.
  - The map camera hits an impenetrable boundary when attempting to drag outside Lucera.


## Amendment 2026-11-12: a still compass is a live compass

**Context.** The compass adapter called `onHeading` only when the filtered heading changed by 2° or more, while `chooseHeading` treats a compass with no reading for 3 s (`COMPASS_MAX_AGE_MS`) as dead. A player who stopped and held the phone steady therefore looked like a dead compass: at the next GPS fix the map swung back to the direction of the last walk, and a twitch swung it back again.

**Decision.**
- The adapter passes on every reading, rate-limited to one every 100 ms, repeating the last filtered heading when the filter keeps it still.
- The `HeadingProvider` port documents it: each call says the compass is alive. The same value does not re-render anything.

## Amendment 2026-11-23: no turning on GPS drift, and a compass that can be switched on with a tap

**Context.** Testers reported that the map and the compass needle sometimes turned by themselves. Two causes, both deterministic.
1. **GPS drift read as walking.** Without a live compass the map faces the direction of travel, taken from the last two fixes once they were more than 4 m apart. A phone standing still drifts by more than that from fix to fix, so the map pointed in random directions.
2. **No compass on an iPhone from the second opening on.** Safari grants the compass only from a tap. The first time, "Usa la mia posizione" was that tap; afterwards the position starts by itself (LocationPrompt) and the compass request has no tap, so it fails silently. The map then turned only with the GPS, hence cause 1. Two requests could also answer in either order, and the last one won, so a success could be overwritten by a failure.

**Decision.**
- `movementBearing(from, to)` in game-core gives a direction of travel only for a move longer than 8 m and longer than the two fixes' error radii together, since two fixes of the same still place can be that far apart. Otherwise the map keeps its heading. Tests in `heading.test.ts`.
- The compass is switched on and never off by a late answer (`enableCompass`).
- When the compass is off, its button is dashed with a grey needle. The first tap asks for the compass, which an iPhone allows from a tap; if it is refused, the tap points the map north as before.

**Checked in the browser.** Standing still with the GPS drifting 6 m in every direction, the map stays put (before: 0°, 45°, −135°, 135°, −45°, 180°). A 30 m walk north turns it to 0°. With an iPhone-like permission that needs a tap, the app reopened shows the compass off, and one tap switches it on.
