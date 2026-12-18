# 0002 – Frontend platform and separation of game logic

- **Status:** accepted
- **Date:** 2026-10-19
- **Deciders:** project team

## Context

The course brief asks for a mobile **web** game built as a Progressive Web App ([project brief](../project-brief.md)). The team also thought of a more "Pokémon Go"-style native smartphone game, and wants to keep that option open: a PWA cannot read the position with the screen off or use the operating system's geofencing, while a native shell (Capacitor, React Native) can.

If rules and mechanics live inside React components or browser APIs, going native later means a rewrite. Keeping them apart is also what the course grades: clear responsibilities and explicit patterns.

## Options considered

1. **PWA with game logic inside the React app** – fastest to start, but rules, geolocation and storage get tangled with the UI and the browser.
2. **PWA with a framework-free game core behind ports (Hexagonal / Ports and Adapters)** – a little more structure up front; the platform becomes a replaceable adapter.
3. **Native app (React Native / Expo) now** – outside the brief, needs tutor approval, and the frontend would be rewritten.

## Decision

Option 2: the client is a PWA now, built so that the platform can change later.

**`packages/game-core`** (replaces `packages/shared` from ADR 0001) holds everything that is not platform-specific:

- domain model: POI, geofence, mission, quiz, badge, team, player progress;
- rules: geofence matching, mission progression, scoring, badge awarding, team challenges;
- event and sync types and schemas, the outbox of pending events, conflict resolution;
- **ports**, i.e. the interfaces to the outside world: `LocationProvider`, `LocalStore` (progress and outbox), `ApiClient`, `Clock`, `IdGenerator`.

It is pure TypeScript with no framework: no React, DOM, Node or NestJS imports. It is compiled with only the ES library (no `DOM`, no Node types), so touching `window` or `navigator` fails the build.

**Adapters** implement the ports in each app:

| Port | `apps/web` (now) | Native shell (maybe later) | Tests and demo |
|---|---|---|---|
| `LocationProvider` | `navigator.geolocation` | Capacitor / React Native location, background geofencing | **simulated route** |
| `LocalStore` | IndexedDB (Dexie) | SQLite | in memory |
| `ApiClient` | `fetch` plus service worker | `fetch` | fake server |

`apps/web` contains only presentation (React components, map rendering, service worker) and the browser adapters. The UI calls game-core use cases and renders their state; it never decides rules itself. `apps/api` imports `game-core` for validation and sync reconciliation, and implements server-side geofence queries with PostGIS.

**Enforcement:**

- `game-core` TypeScript config without DOM and Node types;
- an ESLint import rule (or dependency-cruiser) blocking `game-core` from importing anything from `apps/*` or UI libraries;
- game-core tests run in plain Node with fake adapters, no browser needed.

Patterns applied: Hexagonal architecture, Strategy (replaceable platform adapters), Outbox (offline event queue).

## Consequences

- Moving to Capacitor or React Native later means writing new adapters and a new UI shell; rules, sync and tests stay untouched.
- The simulated `LocationProvider` is also the **demo tool**: the game can be shown in class without walking around the city.
- Rules can be unit-tested fast and deterministically, without a map, a browser or GPS.
- Extra up-front effort: ports must be designed deliberately and the boundary kept clean in every PR.
- Geofence logic still exists twice (on the device for offline, PostGIS on the server); both must be tested against the same cases from `game-core`.
- AR and background location are explicitly out of scope for the PWA.

## Amendment 2026-11-10: no in-app demo

The team removed the demo mode (PR #50, 2026-11-09): the game now runs on the real GPS only, so the consequence above ("the simulated `LocationProvider` is also the demo tool") no longer holds. What stays true:

- the boundary is unchanged: positions still enter `game-core` only through the `LocationProvider` port, and the `game-core` tests drive it with fake providers (routes, noisy fixes), without a browser or GPS;
- the game can still be shown without walking, by overriding the browser's position (Chrome DevTools > Sensors > Location, or the `Emulation.setGeolocationOverride` command for automated checks); the coordinates of each place are in `packages/game-core/src/content/lucera.ts`;
- `apps/web/src/adapters/simulatedLocation.ts` was no longer used by the app and was removed on 2026-11-11; the `game-core` tests keep their own fake providers.

Consequence for the exam: a live demonstration needs either the real place or the location override on a laptop; the override shows the geofence, the stamp and the sync end to end exactly as on a phone.

## Amendment 2026-12-18: no geofencing on the server, and what the table above still says

Two statements of the decision above did not survive the later ADRs, and are kept here as history:
- **"`apps/api` implements server-side geofence queries with PostGIS."** It never did. ADR 0003 put the match on the device and ADR 0005 decided that raw positions never leave it, so the server receives facts ("visited place X"), not coordinates, and has nothing to match. The server validates facts against the known places and the rules (`reconcile`), not against a position. PostgreSQL still runs on the PostGIS image of ADR 0004, but no spatial type or function is used. Keeping the image costs nothing and leaves the option open (for example travel feasibility between visits, ADR 0005), but it is not a dependency of the current design.
- **The "Tests and demo" column** of the adapters table: since the amendment of 2026-11-10 the simulated route serves only the `game-core` tests (`luceraDemoRoute`, `interpolateRoute`), through fake `LocationProvider`s; there is no demo adapter in the app.
