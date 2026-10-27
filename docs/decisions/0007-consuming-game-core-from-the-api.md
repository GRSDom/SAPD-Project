# 0007 – Consuming game-core from the API, and the first server-side sync

- **Status:** accepted
- **Date:** 2026-10-27
- **Deciders:** project team

## Context

[ADR 0005](0005-offline-sync-and-conflict-handling.md) decides that the client and the server run the same pure rules, so that points and acceptance of facts are written and tested once. That needs `apps/api` (NestJS 12, ESM, run by Node) to import `packages/game-core`, which until now was only consumed as TypeScript source by Vite and Vitest (`"exports": "./src/index.ts"`). Node cannot run that, and the API's `rootDir` forbids compiling files outside `apps/api/src`.

Constraints: no new tooling for two developers; the web app and the tests must keep working without a build step (hot reload); `game-core` must stay free of Node, React and NestJS ([ADR 0002](0002-frontend-platform-and-game-core-separation.md)).

## Options considered

1. **Compile game-core to `dist` and let the API use it (chosen).** `tsc` emits JavaScript and declarations; `package.json` `exports` points Node at `dist`.
2. **Bundle game-core into the API** (esbuild or similar). One more tool and config for a gain we do not need.
3. **Run TypeScript directly in Node** (type stripping). Works for plain syntax, but `apps/api` is built with `tsc` and decorators, and the Docker image would ship sources; it also hides type errors.
4. **TypeScript project references** (`tsc -b`). The standard answer, but it requires `composite` everywhere and changes how every workspace type-checks; more change than the problem asks for.
5. **Duplicate the rules in the API.** Rejected: it defeats the point of ADR 0005.

## Decision

Option 1, with a custom export condition so that nothing else has to change:

```json
"exports": { ".": { "@sapd/source": "./src/index.ts", "types": "./dist/index.d.ts", "default": "./dist/index.js" } }
```

- `apps/web` (Vite `resolve.conditions`, `customConditions` in its tsconfig) and the Vitest runs in `apps/api` ask for `@sapd/source` and read the TypeScript directly: no build, hot reload keeps working.
- Node, `tsc` in `apps/api` and the Docker image use `default`/`types`, that is the compiled `dist`. `npm run build|typecheck|dev -w @sapd/api` run the `game-core` build first; the Docker build stage compiles `game-core` before the API.
- `game-core` was already written with explicit `.js` import extensions, so its output runs under Node's ESM unchanged.

**Server side of the sync** (the rest of ADR 0005 that was missing):

- `POST /sync` (the proxy and nginx strip `/api`) takes `{ playerId, events: [{ seq, fact }] }`. The body is untrusted: `parseSyncRequest` (game-core) checks its shape, drops unknown fields and caps a request at 100 events; the controller only turns an error into `400`.
- `reconcile` (game-core, pure) judges each fact on the facts accepted before it, in the device's own order, and answers one result per fact: `accepted`, `duplicate` (same id, or a second visit to the same place) or `rejected` with a reason (unknown place or question, invalid choice, bad time, unsupported rules version, answer before the visit). The client and the server run the same function; the test double `fakeApiClient` runs it too and can lose a request or an answer.
- The answer also carries a **snapshot** of what the server counts (`points`, stamped places), derived with the same `deriveProgress`.
- The server keeps facts behind a `FactRepository` port: PostgreSQL (`pg`, table `facts`, primary key `(player_id, id)`, `ON CONFLICT DO NOTHING`) when `DATABASE_URL` is set, memory otherwise. No position is stored: a fact only says that a place was visited or a question answered.
- The client outbox is the `LocalStore` port extended with `loadPending`, `markSynced` and `discard`; the Dexie adapter moves to schema version 2 (`sent` flag; the upgrade marks version-1 facts as unsent and gives them rules version 1). The use case `syncOutbox` and the back-off `retryDelayMs` are in game-core; timers, the `online` and `visibilitychange` events live in `apps/web`.
- Identity is an **anonymous player id** generated on the device and kept per position source. Accounts, teams and the multi-device rules of ADR 0005 are not designed yet, so the per-device sequence number is per player for now and no separate device id is sent.

Patterns applied: **Ports and adapters** (`ApiClient`, `LocalStore`, `FactRepository`), **Outbox** with **Idempotent Receiver**, **Strategy** for the repository (PostgreSQL or memory), **Parse, don't validate** at the boundary.

## Consequences

- **Easier:** one source of truth for the rules, tested without a server; a retry or a lost answer cannot double-count (tested with the fake server and verified against PostgreSQL); the web workflow is unchanged.
- **Harder:** two ways of resolving `@sapd/game-core` (source and compiled) that must stay in step: a new top-level export has to work in both, and a Node-only construct in `game-core` would break the web build rather than go unnoticed. The API needs `game-core` compiled before it type-checks.
- **Verified:** unit tests (client use case with a lossy fake server, `reconcile`, request parsing, the service with a memory repository); in headless Chrome against the real API and PostgreSQL: a stamp is sent at once, an answer given offline stays in the outbox with an "Offline" chip and is delivered when the network returns; a fact stored by schema version 1 survives the upgrade and is sent.
- **Not done:** the table is created on first use (`CREATE TABLE IF NOT EXISTS`); a migration tool is needed before the schema changes. There is no authentication, rate limit or anti-cheating (out of scope for the demo, ADR 0005), so anyone can post facts for any player id. The server clock and the plausibility checks between visits are not used yet. After a local reset the server still holds the old facts and the client cannot restore them (there is no read endpoint). Mission, team and leaderboard operations (the Strong class of ADR 0005) do not exist yet. Two simultaneous requests for the same player are safe for duplicates (primary key) but not serialised, so the "second visit is a duplicate" rule may let both through in a rare race; derived progress still counts the place once. Not tested on real phones or with long disconnections.
