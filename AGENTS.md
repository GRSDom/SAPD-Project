# AGENTS.md

Shared instructions for every AI coding agent working in this repo (Claude Code, Gemini CLI, Gemini Code Assist).
`CLAUDE.md` imports this file and `.gemini/settings.json` loads it: edit the rules here, nowhere else.

## Project

Course project for *Software Architecture and Pattern Design* (Politecnico di Bari, A.A. 2026/2027), **Proposal 3 – Location-Based Serious Game for Cultural Heritage**. Full brief: [docs/project-brief.md](docs/project-brief.md).

Players explore a city with a mobile web app. Physically reaching a point of interest unlocks stories, quizzes and missions; points, badges and team rankings reward exploration, while the content teaches the history of each site.

The course grades the **architecture and its justification**, so the two drivers below matter more than feature count:

- **Offline-first PWA** – the game keeps working without connectivity and syncs progress with the server when back online, handling conflicts.
- **Geolocation event processing** – player positions are matched against geofenced POIs to trigger missions, rewards and team challenges.

## Glossary

| Term | Meaning |
|---|---|
| POI | Point of interest: a real place with coordinates and content |
| Geofence | Area around a POI (e.g. radius in metres) whose entry triggers events |
| Story / Quiz / Mission | Content unlocked at a POI; missions may span several POIs |
| Badge | Achievement awarded by rules over player progress |
| Team | Group of players sharing a ranking and team challenges |
| Sync | Reconciliation of offline client progress with the server |

## Stack

See [ADR 0001](docs/decisions/0001-technology-stack.md). TypeScript monorepo with npm workspaces:

- `apps/web` – React + Vite PWA (`vite-plugin-pwa`/Workbox), MapLibre on OpenStreetMap: presentation and browser adapters only
- `apps/api` – NestJS
- `packages/game-core` – pure TypeScript game domain and rules, sync and conflict logic, and the ports (interfaces) to the outside world; see [ADR 0002](docs/decisions/0002-frontend-platform-and-game-core-separation.md)
- Database: PostgreSQL + PostGIS

### Architecture boundary (hexagonal)

The client is a PWA today but must be replaceable by a native shell later, so **game rules never live in the UI or in platform code**:

- `packages/game-core` must not import React, the DOM, Node APIs, NestJS or anything from `apps/*`. It talks to the outside only through ports (`LocationProvider`, `LocalStore`, `ApiClient`, `Clock`, `IdGenerator`).
- Platform code (`navigator.geolocation`, IndexedDB/Dexie, `fetch`, service worker) lives in adapters inside `apps/web`; React components only call game-core use cases and render state.
- A new rule or mechanic goes in `game-core` with unit tests that use fake adapters. Never add it to a component.
- The game uses the real GPS only (PR #50): there is no in-app demo. Tests use fake `LocationProvider`s in `game-core`; to try a place locally, override the position in Chrome DevTools > Sensors (see `docs/development.md`).
- Inside `game-core`, time comes from `Clock`, ids from `IdGenerator`, and there is no `Date.now()`, `new Date()`, `Math.random()` or `console.*`: ESLint enforces it, so rules stay deterministic and raw positions never reach a log.

Commands (run from the repo root, Node >= 24):

- `npm install` – install all workspaces
- `npm run lint` / `npm run typecheck` / `npm test` / `npm run build` – checks across all workspaces (CI runs all four on every PR)
- `npm run dev -w @sapd/web` – PWA dev server (Vite)
- `npm run dev -w @sapd/api` – API in watch mode (NestJS, `GET /health`)

Notes: TypeScript is pinned to 6.0.x because `typescript-eslint` does not support 7 yet. `apps/api` is ESM (NestJS 12): relative imports need the `.js` extension. `apps/api` imports `game-core` from its compiled `dist` while `apps/web` and the tests read the TypeScript source ([ADR 0007](docs/decisions/0007-consuming-game-core-from-the-api.md)): `npm run build|typecheck|dev -w @sapd/api` build `game-core` first. The API needs `DATABASE_URL` to start (accounts live in PostgreSQL, see `.env.example`); the in-memory fact repository serves the tests.

Docker (see [ADR 0004](docs/decisions/0004-docker-topology.md)): copy `.env.example` to `.env`, then

- `docker compose up --build` – whole stack: web on :8080 (nginx proxies `/api/` to the API), API on :3000, PostgreSQL + PostGIS on :5432
- `docker compose up db` – database only, for daily development with `npm run dev` (hot reload) running natively
- `docker compose down` keeps the data volume; `docker compose down -v` deletes it
- Production: `docker-compose.prod.yml` is an overlay (images from the registry, Caddy with HTTPS, nightly backups) described in [ADR 0009](docs/decisions/0009-deployment-on-azure.md) and the runbook [docs/deploy/azure.md](docs/deploy/azure.md); CI publishes the images from `main` and the VM pulls them by itself every five minutes (`deploy/auto-update.sh`)

On macOS the Docker CLI may need `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` if Docker Desktop did not link it.

## Rules for agents

- Every significant architectural choice (pattern, library, data model, sync or conflict strategy) gets an ADR in `docs/decisions/`, with context, alternatives and consequences. Name the patterns used explicitly.
- Never commit to `main`. Work on `<type>/<issue>-<short-slug>` branches (e.g. `feat/12-geofence-engine`) and open a PR.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Stay within the scope of the current issue: the other teammate may be editing other files in parallel.
- Add or update tests with every behaviour change and run them before declaring a task done.
- Never commit secrets: config goes in `.env` (gitignored) and is documented in `.env.example`.
- Justify every new dependency in the PR description.
- Code, identifiers, comments, commits and docs in English.
- The texts a player sees are in Italian and follow [docs/ui-copy.md](docs/ui-copy.md): plain, market-standard terms, one word per concept.
- Location is personal data: do not log raw positions and store only what the game needs.

## Literature and references

The state-of-the-art work lives in [docs/sota/](docs/sota/README.md). Never invent or complete a bibliographic reference from memory: a reference exists only if it was opened (publisher page or DOI) and saved in the team's Zotero library. Mark anything unverified as such.

<!-- BEGIN zotero-cli skill (managed by `zotero-mcp install-skill`) -->

## Zotero library access

Read and write a Zotero library from the shell with the `zotero-cli` command - search papers by keyword or meaning, read PDF full text and page ranges, get and set metadata, manage collections, tags, notes and annotations, add items by DOI/URL/ISBN, and export bibliographies. Use whenever the user asks about their Zotero library, references, citations, papers they have saved, or their reading notes.

Read `.agents/skills/zotero-cli/SKILL.md` before using it. Prefer it over the Zotero MCP server when you have shell access: the MCP tool schemas cost ~13k tokens of context on every request, this costs only what you run.

Quick check that it is set up: `zotero-cli config`. Pass `--json` whenever you will parse the output.

<!-- END zotero-cli skill -->
