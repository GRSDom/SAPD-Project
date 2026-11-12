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

## Amendment 2026-10-27: real GPS, accuracy limit and exit margin

The position now comes from the device GPS (`browserLocation`, behind the `LocationProvider` port), so the jitter flagged above as "to watch" is real. Two rules were added in `game-core`, both parameters of `watchGeofences` and shared by the stamp rule (`visitFact`):

- **Accuracy limit:** a fix whose reported error (`coords.accuracy`) is above `DEFAULT_MAX_ACCURACY_METERS` (35 m) is shown on the map, with its error circle, but is **not used to enter a place or to stamp it**. Fixes of unknown accuracy (the simulated route) are accepted. The interface says "Posizione incerta ±N m" and explains why the stamp is disabled.
- **Exit margin (hysteresis):** a place is entered at its radius (50 m) and left only beyond the radius plus `DEFAULT_EXIT_MARGIN_METERS` (15 m), so noise at the edge cannot flip the state and fire repeated `poi:entered` and `poi:exited`.

Not decided by evidence: both numbers are **starting values to tune in a field walk**. The state-of-the-art notes do not give a value (the filtering study measured three fixed points and the predictive-monitoring paper has no hysteresis), see `docs/sota/notes/ozdemir2019geofencing.md` and `aadhitya2026predictive.md`. A raised accuracy limit makes unlocks easier in narrow streets and also easier to obtain from a bad fix, so it is a fairness trade-off, not only a technical one.

Still open: a crossing that happens **between two fixes** is not detected (the paper of Nguyen and Krumm shows this is the main failure with sparse fixes, `docs/sota/notes/nguyen2022reliable.md`); the on-device compass heading; behaviour with the screen off (a PWA cannot keep reading the position).

Verified with the browser's Geolocation API emulated in headless Chrome (permission granted and denied, accuracy 10 m and 80 m, an approach to 58 m and 82 m); **not yet tested on a real phone outdoors**.

## Amendment 2026-11-11: overlapping circles

Two places can be closer than their radii: the cathedral and the diocesan museum are about 26 m apart, with 50 m circles. The interface offered "the last circle entered", so a player standing at the cathedral was offered the museum, and the cathedral could only be stamped from its marker on the map (finding P1-5 of the UI audit of 2026-11-11).

**Decision:** the watcher is unchanged (one inside/outside state per place, with hysteresis). The interface now keeps the **set** of places the player is in, and a pure rule in `game-core` picks the place to offer: `placeHere(inside, position, stamped)`. A place not stamped yet comes first, then the one whose centre is nearest to the player.

At the cathedral the sheet offers the cathedral. Once it is stamped, it offers the museum next door. Once both are stamped, it opens the nearest one. Unit tests use the real coordinates of the two places, and the sequence was checked end to end in Chrome.

**Pattern:** the selection is a **policy** separate from the event source, so changing it (for example, listing every place in range) does not touch the watcher.

## Amendment 2026-11-11: asking for the position, and saying when there is none

The UI audit of 2026-11-11 found three problems with the position:

- **Cold prompt.** The browser asked for the position as soon as the app opened, on top of the mayor's tutorial.
- **Denied position looked like weak GPS.** A player who denied the permission saw "Cerco la tua posizione… meglio all'aperto" forever, with no cause and no way out.
- **Fake puck.** Without a fix, the map drew "La tua posizione" at a fixed point in the old town.

**Decision:**

- **The position starts only after an explanation.** `useGame` no longer watches the position on mount (`locating` starts false). After the tutorial, `LocationPrompt` explains in one screen why the game needs the position and that it stays on the phone, then starts it. It shows nothing when the permission is already granted, or when the player was already asked on this device: the browser remembers the answer. "Più tardi" is allowed.
- **The map sheet names the problem and the way out**, from `locationError`:
  - not started: "Attiva la posizione";
  - denied: "Posizione non consentita", how to allow it, and "Riprova";
  - unsupported: an insecure connection or a browser without geolocation;
  - timeout or unavailable: the outdoor hint and "Riprova".
- **No position, no puck.** The marker stays hidden until the first real fix.
- **The sheet no longer re-announces every distance to a screen reader.** Only its title, which changes with the state, is a live region (audit finding P1-9).

The old `LocationGate`, unused since the demo mode was removed, is replaced by `LocationPrompt`, which has no demo option.

**Verified in Chrome:**

1. No prompt during the tutorial; the explanation appears after it, with no puck on the map.
2. "Più tardi" leaves "Attiva la posizione" in the sheet.
3. A denied permission shows the cause and "Riprova".
4. After allowing it, "Riprova" finds the place.
5. A reload starts the position without the explanation.
6. A browser that already granted the permission never sees the explanation.

## Amendment 2026-11-12: the stamp button follows the stamp rule, and a lost signal stops stamping

**Context.** Two bugs in what the player sees.
- **A button that did nothing.** The map sheet offered "Timbra il luogo" from the geofence watcher, which keeps a player "inside" until 15 m past the circle and ignores fixes worse than 35 m. The stamp itself needs a precise fix inside the circle. Between 50 and 65 m, or with a vague fix in the narrow streets, the sheet said "puoi timbrare" and the button did nothing, without a word. The monument sheet already did the right thing.
- **A stale fix after the GPS failed.** When the GPS reported a timeout or no signal, the last fix stayed in use. The puck froze with no message, and a stamp could use a position of unknown age.

**Decision.**
- Both sheets ask `canStamp` and explain with the same sentence (`ui/stampHelp.ts`): inside the circle, signal lost, position too vague, or "ora sei a X m". The map sheet's button is disabled when stamping is not possible.
- `useGame` reads a timeout or "unavailable" error that follows a fix as `signalLost`. The fix still shows on the map, but it counts as uncertain and does not stamp until the next fix clears the error. No age threshold: an iPhone standing still may deliver no new fix for a long time, and that fix is still good.
