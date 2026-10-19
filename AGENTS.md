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

- `apps/web` – React + Vite PWA (`vite-plugin-pwa`/Workbox), IndexedDB via Dexie, MapLibre on OpenStreetMap
- `apps/api` – NestJS
- `packages/shared` – domain types, event and sync schemas, geofence rules shared by client and server
- Database: PostgreSQL + PostGIS

Commands to install, run, test and lint: to be added here once the workspace is scaffolded.

Docker setup is pending (mandatory for the course, to be configured later).

## Rules for agents

- Every significant architectural choice (pattern, library, data model, sync or conflict strategy) gets an ADR in `docs/decisions/`, with context, alternatives and consequences. Name the patterns used explicitly.
- Never commit to `main`. Work on `<type>/<issue>-<short-slug>` branches (e.g. `feat/12-geofence-engine`) and open a PR.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Stay within the scope of the current issue: the other teammate may be editing other files in parallel.
- Add or update tests with every behaviour change and run them before declaring a task done.
- Never commit secrets: config goes in `.env` (gitignored) and is documented in `.env.example`.
- Justify every new dependency in the PR description.
- Code, identifiers, comments, commits and docs in English.
- Location is personal data: do not log raw positions and store only what the game needs.
