# 0003 – Geofence event processing and state tracking

- **Status:** accepted
- **Date:** 2026-10-19
- **Deciders:** project team

## Context

A core architectural driver of the location-based serious game (brief section 2) is **geolocation event processing**: matching player coordinates against geofenced Points of Interest (POIs) to trigger content (stories, quizzes, missions).

The `LocationProvider` port emits position updates whenever the underlying device (or simulated source) receives a GPS fix. We need to decide how to translate this raw stream of positions into high-level domain events (`poi:entered`, `poi:exited`) while satisfying the following requirements:

1. **Architecture boundary (ADR 0002):** Geofencing logic and transition detection must remain in `packages/game-core`, independent of React, the DOM, or platform APIs.
2. **Deduplication:** A player walking around inside a 50m geofence should trigger `poi:entered` exactly once upon crossing the perimeter, not on every continuous GPS update.
3. **Clean boundary transitions:** A player starting their session outside a POI should not receive a false or synthetic `poi:exited` event on their first location fix.
4. **Privacy:** As dictated by `AGENTS.md`, raw position traces must not be persisted unnecessarily; only domain events triggered by POI interactions are recorded.

## Options considered

1. **Event detection in React hooks / UI layer:** Directly check POI coordinates in a React `useEffect` whenever the browser emits a geolocation update.
   - *Pros:* Quick to prototype.
   - *Cons:* Violates ADR 0002; couples domain game logic to the UI framework; impossible to test cleanly without browser mocking; impossible to reuse with native shells or in server-side validation.
2. **Server-side geofencing:** Stream all player positions to the NestJS API via WebSockets / HTTP to compute geofence crossings with PostGIS.
   - *Pros:* Offloads computation from the client.
   - *Cons:* Completely breaks the **offline-first PWA** driver; leaks high-frequency location data to the server (privacy risk); increases server load and latency.
3. **Pure client-side domain use case with state machine and ports (`watchGeofences`):** A domain use case in `game-core` that consumes `LocationProvider` and `Clock` ports and maintains per-POI transition state in memory.
   - *Pros:* Works 100% offline; testable with in-memory fake adapters without timers or GPS; zero UI or framework dependencies; emits discrete `poi:entered` / `poi:exited` domain events.
   - *Cons:* In-memory state resets if the watcher is recreated (must be managed at the appropriate lifecycle scope in the app).

## Decision

We chose **Option 3**: implement `watchGeofences` in `packages/game-core/src/domain/geofenceWatcher.ts`.

### Patterns applied

- **Hexagonal / Ports & Adapters:** Position inputs arrive via `LocationProvider`, timestamps via `Clock`. No browser or platform globals are referenced.
- **State Machine pattern:** A per-POI state (`undefined` -> `inside: boolean`) tracks each POI's status. Events are emitted strictly on state transitions (`wasInside !== nowInside`).
- **First-fix suppression:** When `wasInside === undefined && !nowInside`, the transition is suppressed so no synthetic "exited" event is fired on startup.
- **Observer / Subscription:** Returns an idempotent unsubscribe callback to stop listening to location updates when unmounted or paused.

## Consequences

- **What gets easier:**
  - Game logic (mission triggers, badge awards, quiz unlocking) can subscribe to discrete `poi:entered` / `poi:exited` domain events.
  - Complete test coverage using fake adapters without real GPS delays or Vitest timer mocking.
- **What to watch for:**
  - **GPS jitter:** If a player stands exactly on the boundary line, noisy GPS fixes could cause alternating enter/exit events. A future enhancement can introduce a hysteresis buffer (e.g. enter at radius $R$, exit at $R + \epsilon$) or a time-based debounce if field testing shows excessive bounce.
