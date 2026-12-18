# 0005 – Offline sync and conflict handling

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-10-21
- **Deciders:** project team

## Context

The first architectural driver of the project is an offline-first PWA that "keeps working without connectivity and synchronises progress with the server when back online, handling conflicts" ([project brief](../project-brief.md)). [ADR 0001](0001-technology-stack.md) put a local store (IndexedDB) and an outbox on the client and deferred the sync protocol and conflict policy to a later ADR; [ADR 0002](0002-frontend-platform-and-game-core-separation.md) places the outbox and conflict logic in `packages/game-core`, behind the ports `LocalStore`, `ApiClient`, `Clock` and `IdGenerator`.

Scope decisions agreed on 2026-10-21 (see the brief): the player can visit POIs, answer quizzes and progress through missions offline; the client unlocks content offline and the server accepts or rejects it at sync; leaderboards and team challenges need connectivity; anti-cheating is out of scope for the demo.

What the state of the art says ([gaps.md](../sota/gaps.md), G4):

- Local-first systems keep the primary copy on the device and give the server a supporting role, and they warn that teams writing their own ad-hoc merging and conflict resolution end up with data sync solutions that "are often unreliable and brittle" ([kleppmann2019local](../sota/notes/kleppmann2019local.md)). Their finding that conflicts are rare comes from document editing, so we must not assume it for competing teams.
- A local check of an invariant ("never negative", "at most once") is not enough once replicas merge: some operations must be coordinated, others can stay local ([kohler2025consistent](../sota/notes/kohler2025consistent.md)). The paper's system is for Java replicas in a cluster, so we take the vocabulary (Weak / Strong operations), not the tool.
- An offline PWA with a local event queue decouples the moment of the action from the moment of delivery, but says nothing about conflicts ([turchyn2026offline](../sota/notes/turchyn2026offline.md)).

## Options considered

1. **Last-write-wins on a state snapshot.** Simple. Two devices or a retry can overwrite or double-count points; "completed once" is not guaranteed. Rejected.
2. **A CRDT for the whole player state (e.g. Automerge or Yjs).** Converges offline without a server decision. But merge alone does not preserve invariants such as "a mission is completed at most once" or "only one team wins an exclusive challenge", it stores the full history, and it adds a heavy dependency to a client whose data is small. Rejected as the whole solution; we borrow the idea that grow-only sets and sums of facts merge without conflict.
3. **Client records facts, server derives and arbitrates (chosen).** Each operation is classified as mergeable offline or needing the server as arbiter.
4. **Always online for unlocks.** Trivially consistent, but breaks the driver. Rejected.

## Decision

Option 3.

**The client records facts, not totals.** Each player action is an immutable event in the client outbox: `PoiVisited`, `QuizAnswered`, `MissionStepCompleted`, `MissionCompleted`. An event carries a client-generated id (`IdGenerator`), the player id, a device id, a per-device sequence number, the `Clock` timestamp, the version of the game rules, and its payload. It never carries raw positions: the geofence match already happened on the device ([ADR 0003](0003-geofence-event-processing.md)) and only the fact ("entered POI 12") is recorded, in line with the privacy rule in `AGENTS.md`.

**Scores, badges and mission state are derived from accepted facts.** The same pure functions in `game-core` compute them on the client (provisional state, shown immediately) and on the server (authoritative state). Points are never a counter that is incremented and merged: they are a function of the set of accepted facts, so retries and duplicates cannot double-count.

**Each operation has a class, in the sense of the Weak/Strong split above:**

| Operation | Class | Rule at sync |
|---|---|---|
| Visit a POI | Weak: mergeable | Facts form a grow-only set; duplicates (same player and POI) are idempotent |
| Answer a quiz | Weak with a tie rule | One counted answer per player and quiz: the earliest by device sequence; across devices, the earliest client timestamp, ties broken by event id |
| Complete a mission | **Strong: server arbiter** | The server accepts the first completion it can verify and rejects later duplicates ("at most once") |
| Exclusive team challenge | **Strong: server arbiter** | The first valid completion in server receipt order wins; it needs connectivity by decision |
| Team contribution | Weak | Contributions are facts per player; the team total is derived, never stored as a shared counter |
| Badges | Derived | Awarded by the server from accepted facts; idempotent |
| Leaderboard | Server-only, read-only on the client | Cached snapshot, shown as possibly stale while offline |
| POI and quiz content | Server to client | Versioned, read-only on the client |

**Sync protocol.** The client sends its pending events in per-device order to `POST /api/sync` together with the last server version it has seen. The server processes each event idempotently by event id, validates it (schema, known POI, sequence, a plausibility check later described), and answers with one result per event (`accepted`, `duplicate` or `rejected` with a reason) plus the authoritative progress snapshot and any content updates. The client removes confirmed events from the outbox, replaces its provisional state with the authoritative one, and shows corrections to the player. Retries use exponential backoff and are safe because of idempotence. Sync is attempted on app start, when the browser reports it is back online, and periodically while the app is in the foreground. The Background Sync API is an optimisation where it exists, never a requirement.

**Validation at sync, without raw positions.** The server rejects malformed or unknown events and impossible sequences. As a later hardening it can check travel feasibility between consecutive visits using the known POI coordinates and event timestamps, which needs no raw player positions. Anti-cheating beyond this is out of scope for the demo and listed in the consequences.

**Where it lives.** Event types, the derivation functions, the outbox use case and the classification are in `packages/game-core`; the client adapters (IndexedDB through the `LocalStore` port, `fetch` through `ApiClient`) in `apps/web`; the sync endpoint and persistence in `apps/api`. Tests use a fake `ApiClient` that can drop, duplicate and reorder messages and simulate long disconnections.

Patterns applied: Outbox (client side), Idempotent Receiver, derive-state-from-facts (state as a fold over accepted events), optimistic local state with server-authoritative reconciliation, and the Weak/Strong operation classification.

## Consequences

- **Easier:** retries and duplicates are harmless; there are no hand-written merges of totals; the rules are tested once and shared by client and server; the architecture boundary of ADR 0002 stays intact (the server reuses `game-core`).
- **Harder:** the provisional state on the client can be corrected after sync (points or a mission may be refused), so the interface must show what is pending and tolerate corrections, in the spirit of the sync indicator seen in [turchyn2026offline](../sota/notes/turchyn2026offline.md). Rule versions must be tracked: an event recorded under an old rules version must still derive correctly.
- **Needs to be built first:** `apps/api` does not yet import `game-core` (it is ESM and `game-core` has no build step, see `AGENTS.md`). A separate decision on how to build and consume `game-core` from the API comes before the server side of this ADR.
- **Assumption to confirm:** one active device per player. Multi-device use is handled by the tie rules above but not designed for; the client clock is not trusted for ordering across devices.
- **Unverified, to check before relying on it:** whether the browser can evict IndexedDB data that has not synced yet. Kleppmann et al. warn about this for browser local storage and cookies, and the paper does not say it for IndexedDB. Mitigations to evaluate: requesting persistent storage and syncing early.
- **Not covered:** GPS spoofing and other cheating, location privacy beyond not logging positions, sync of content authored by editors, and a measured evaluation on real phones. Anti-cheating and privacy papers are still to be read in SOTA round 2.
- **Open decision:** how long to keep acknowledged events on the client, and how to migrate stored events when their schema changes.

## Amendment 2026-10-27: facts are now saved on the device

The first half of this ADR is implemented: the player's facts are stored on the device and the progress is derived from them at start.

- **Port and adapter:** `LocalStore` (`game-core`) with `loadFacts`, `appendFact` (a fact whose id is already stored is ignored, so a retry cannot duplicate it) and `clearFacts`; `dexieLocalStore` in `apps/web` stores them in IndexedDB through Dexie (the choice of [ADR 0001](0001-technology-stack.md)), ordered by an append sequence, with a unique index on the fact id. A fake `memoryLocalStore` serves the tests.
- **One database per position source** (`sapd-progress-gps`, `sapd-progress-demo`), so a demo walk never mixes with real facts.
- **At start** the interface loads the facts, derives the progress with `deriveProgress`, and blocks stamping until the load is done; **every new fact is appended as it happens**. If a write fails (storage full or blocked by the browser) the player sees "Progressi non salvati" instead of losing it silently.
- **Persistent storage:** the app asks the browser not to evict the data (`navigator.storage.persist()`), best effort and not shown to the player. Whether a browser can still evict unsynced IndexedDB data is **unverified** (Kleppmann et al. warn about this for local storage and cookies, not for IndexedDB), and the reason the sync should not wait too long.
- **Reset:** the passport has "Azzera i progressi su questo telefono" behind a confirmation whose default is Cancel. It only deletes the local facts; once the server exists, facts already accepted there must not be affected.

Verified in headless Chrome: stamp and two quiz answers, a page reload keeps the stamp, the quiz result and the points (150), reset empties the store and survives a reload. **Not verified on real phones** (iOS Safari storage rules, private browsing, quota).

Still to do for the rest of this ADR: the **outbox** proper (a device id, a per-device sequence number and the version of the rules on every fact, none of which exist yet), the sync endpoint, per-event server results, and a **schema migration** plan for stored facts (the database is at version 1).

## Amendment 2026-10-27: the outbox and the sync endpoint exist

The rest of this ADR is implemented as described in [ADR 0007](0007-consuming-game-core-from-the-api.md): facts carry the rules version, the client keeps an outbox and sends it to `POST /sync`, the server answers one result per fact plus a snapshot, and both sides run the same `reconcile`. Differences from the text above: the identity is an **anonymous player id** and the sequence number is **per player** (no separate device id until multi-device is designed); a second visit to a place is answered `duplicate` and not stored; a quiz answer is rejected as `visit-missing` if the place was not visited; the mission and exclusive-challenge operations, badges and the leaderboard are not implemented. The migration of stored facts is the Dexie schema upgrade to version 2 (the first one); the retention of acknowledged facts is still open (they stay stored).

## Amendment 2026-11-11: the progress is restored from the server

Until now sync went one way, from the device to the server. A player who logged in on a new phone, or whose browser cleared its storage, saw an empty passport and could stamp everything again. The leaderboard then showed the server's points on the podium and the device's points in the player's own banner, on the same screen. The UI audit of 2026-11-11 found this. Now that players have accounts ([ADR 0008](0008-authentication.md)), one player on several devices is the normal case, so the assumption "one active device per player" above no longer holds.

**Decision:** the facts confirmed on a device are a **copy of the server's**, and the outbox holds the device's **proposals**.

- **Endpoint.** `GET /sync` returns every fact accepted for the player of the token. The client checks its shape with `parseFactList`; malformed entries are dropped.
- **Restore.** The `restoreProgress` use case (`game-core`) fetches that list and calls `LocalStore.replaceConfirmed`:
  - facts the device does not have are added as confirmed;
  - confirmed facts the server no longer has are removed (a reset made on another device);
  - a fact still in the outbox that the server already has leaves it (the answer to an earlier sync was lost);
  - the other outbox facts are kept and judged by `reconcile` when they are sent, exactly as before.

  Running it twice changes nothing, and if the server cannot be reached nothing changes.
- **When.** `useSync` restores before sending the outbox: on start, and again every 10 minutes while the app is open (the page becoming visible or the network coming back wakes it). If the restore fails, it backs off like a failed sync.
- **Reset.** With the progress on the account, a reset that only cleared the device would be undone by the next restore. `resetProgress` now erases the server's copy first (`DELETE /sync`, 5 every 15 minutes per address) and then the device's. Offline it changes nothing and says so. The passport button is now "Azzera i progressi", and the confirmation says it applies to every phone and to the ranking. Deleting the account still erases everything (ADR 0008).

**Patterns:** **replica of authoritative state plus outbox of pending operations**, the same split as optimistic replication with a server arbiter. The server's set of facts only grows, except through an explicit reset or account deletion. The device mirrors it, and its own facts wait in the outbox until the server judges them, so a merge never has to compare two totals.

**Consequences:**

- **Two devices at once.** The quiz answers of two devices used in the same week are judged in arrival order, and the second one may be refused (`quiz-locked`); the facts are still never lost or counted twice. Facts still in another device's outbox at the moment of a reset are sent afterwards and count again. This is accepted: a reset is a rare, deliberate action.
- **Cost.** Each restore downloads all the player's facts (a few hundred at most for this game). An incremental `since` cursor can be added if that grows.
- **The interface is consistent by construction.** After a restore, the passport, the profile and the leaderboard banner are derived from the same facts the server ranks, except for what is still pending.
- **Verification.** Covered by unit tests in `game-core`: a new device, outbox facts kept, a lost sync answer, a reset from another device, idempotence, and an unreachable server. The API has a test for the restore and the reset. The two-phone scenario was checked end to end in Chrome: phone A stamps; phone B logs in and sees the stamp, then stamps another place, which A sees on reload; B's reset is refused offline and then works online, and A follows it on reload.

## Amendment 2026-11-12: only final refusals delete a fact

**Context.** `syncOutbox` deleted every fact the server refused, whatever the reason.
- A fact refused as `unsupported-rules-version` was deleted from the phone. A player offline during a deploy that changed `RULES_VERSION`, or an old tab still open after it (the service worker updates without reloading), lost their stamps for good.
- The new `future-time` refusal (ADR 0010 amendment) would do the same to a phone with a fast clock.

**Decision.**
- `RETRY_LATER` lists the refusals that may pass later: `future-time` and `unsupported-rules-version`. Those facts stay in the outbox, are not reported as refused, and are sent again on a later round. `SyncOutcome.deferred` counts them.
- Every other refusal is final and the fact is discarded, as before: a quiz already locked, a visit missing, an unknown place or question.
- The sync loop backs off when the server took nothing (every fact deferred), by counting the results instead of the outbox size. This also stops treating facts recorded during a request as a failure.

**Consequences.**
- A deploy no longer destroys offline progress.
- Answers recorded offline while the questions of a place change can still be refused (`quiz-locked`: the weekly draw depends on the pool), and are discarded. This only happens when the content changes.

## Amendment 2026-11-12 (later): one sync at a time, and requests that give up

**Context.** Three races and one hang.
- **Two syncs of the same player on the server.** Two devices or two tabs syncing at the same moment were both judged against the same old facts. A question could get a second answer in a week, and a reset that landed between the read and the write was undone by the write.
- **A reset while a restore was in flight.** On the device, a restore whose answer had been read before the reset wrote every fact back as confirmed.
- **A request with no answer.** On weak signal or behind a captive portal, `fetch` could hang for minutes. The sync loop waited with "invio in corso" on screen and ignored every wake-up.

**Decision.**
- `FactRepository.exclusive(playerId, work)`: PostgreSQL takes a per-player advisory lock (`pg_advisory_lock(5005, hashtext(player))`) on its own connection for the whole read-judge-write of a sync and for the reset; the in-memory adapter keeps a promise queue per player. A test with two simultaneous answers to the same question accepts one and refuses the other, and fails without the lock.
- On the device, `useSync.exclusive` serializes the sync rounds and the reset: the reset waits for the running round, and no round starts until it ends.
- Every API request gives up after 20 s (`REQUEST_TIMEOUT_MS`) and counts as offline (status 0), so the loop backs off and tries again.
- A storage error inside a round no longer leaves the status stuck on "invio in corso": the round counts as failed and is retried.

**Not done.** Two tabs on the same device still share one IndexedDB without telling each other. A restore in one tab can briefly remove a fact the other just confirmed, until the next restore brings it back. It is rare and heals itself.

## Amendment 2026-11-24: tabs of the same browser keep in step

The amendment of 2026-11-12 left two tabs of one player on the same device out: they share one IndexedDB but did not tell each other anything. Now:
- **Web Locks.** `useSync.exclusive` also takes `navigator.locks` (`sapd-sync-<player>`) when the browser has it (Safari 15.4+, Chrome), so sync rounds and resets of different tabs never overlap. A restore read in one tab before the other confirmed a fact can no longer delete that fact.
- **BroadcastChannel.** After recording a fact or a reset, a tab posts on `sapd-progress-<player>`, and the other tabs load the progress again. A tab that comes back to the front loads it too.

Checked with two tabs of one player: a stamp in the first shows in the second's passport at once (0 → 1); before, it stayed at 0. The offline scenarios pass with the lock on the production build: a stamp confirmed online, one waiting offline, an offline reload, and the waiting one confirmed back online.

## Amendment 2026-12-18: the lock and the facts share one connection

**Context.** The pre-submission review found that `PostgresFactRepository.exclusive` held the advisory lock on one pool connection while the sync read and wrote the facts through the pool, which needs a second connection. With ten syncs at once (the pool's default size, and a class coming back online together), each held a connection and waited for another one: the pool has no timeout, so the API hung until it was restarted, and `/health` does not touch the database, so nothing restarted it. The load test of 2026-11-24 never had ten syncs in flight at the same moment.

**Decision.** `exclusive(playerId, work)` hands `work` a `PlayerFacts` (`load`, `save`, `deleteAll`) bound to the connection that holds the lock. In PostgreSQL the step is one transaction: `BEGIN`, `pg_advisory_xact_lock(5005, hashtext(player))`, read, judge, write, `COMMIT` (the lock is released by the commit or the rollback). The in-memory adapter keeps its promise queue per player.

**Consequences.** A request never needs a second connection, so concurrent syncs wait in the pool's queue instead of deadlocking. A sync is now all or nothing. A test with a one-connection fake pool fails if any read or write leaves the locked connection.
