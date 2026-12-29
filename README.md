# ArtDex – Location-Based Serious Game for Cultural Heritage

Course project for *Software Architecture and Design Patterns*, Politecnico di Bari, A.A. 2026/2027, Proposal 3. Prof.ssa Marina Mongiello; tutors Giovanni Mignogna and Vera Zizzo.

**Group 4:** Samuel Piras (spokesperson), Domenico Grasso.

**ArtDex** is an offline-first Progressive Web App in which players discover the cultural heritage of Lucera by physically visiting its monuments: reaching a place unlocks its stamp, its story and a weekly quiz, and points feed a weekly and a global ranking. Missions and team challenges from the original proposal are future work ([project brief](docs/project-brief.md)).

Live: https://game.artdexapp.tech (the open beta ran from 23 November to 30 December 2026).

## Final submission

| What | Where |
|---|---|
| Final report (PDF) | [docs/report/final/relazione-finale.pdf](docs/report/final/relazione-finale.pdf), sources in [docs/report/final/](docs/report/final/) |
| Presentation | [docs/presentation/presentazione-finale.pptx](docs/presentation/presentazione-finale.pptx) |
| Architecture Decision Records | [docs/decisions/](docs/decisions/) (ADR 0001–0012) |
| Video demo | in the submission zip (too large for the repository); shooting script in [docs/demo/](docs/demo/) |
| Validation material | open beta in [docs/beta/](docs/beta/), pre-submission review in [docs/review/](docs/review/) |
| State of the art | [docs/sota/](docs/sota/) |

## Architecture in short

The course grades the architecture, so the project is driven by two requirements (report, chapter 4):

- **Offline-first PWA.** The game works without connectivity. Every player action is an immutable fact stored on the device (IndexedDB) and sent through an outbox; the server reconciles the facts idempotently and arbitrates conflicts between devices ([ADR 0005](docs/decisions/0005-offline-sync-and-conflict-handling.md)).
- **Geolocation event processing.** The phone matches its GPS readings against a 50 m area around each place, with hysteresis and an accuracy threshold, and turns them into enter and leave events; raw positions never leave the device ([ADR 0003](docs/decisions/0003-geofence-event-processing.md)).

The code is a TypeScript monorepo with a hexagonal (ports and adapters) core ([ADR 0002](docs/decisions/0002-frontend-platform-and-game-core-separation.md)):

| Workspace | Role |
|---|---|
| [packages/game-core](packages/game-core/) | Pure TypeScript game rules, geofence, sync and conflict logic, and the ports to the outside world; no React, DOM, Node or NestJS (enforced by ESLint and the compiler) |
| [apps/web](apps/web/) | React + Vite PWA, MapLibre map, browser adapters (GPS, IndexedDB, `fetch`, service worker) |
| [apps/api](apps/api/) | NestJS API on PostgreSQL; imports the compiled `game-core` so that client and server apply the same rules |

Production runs on an Azure VM with Docker Compose, Caddy and a pull-based deployment ([ADR 0009](docs/decisions/0009-deployment-on-azure.md), [runbook](docs/deploy/azure.md)).

More: [team and AI workflow](docs/workflow.md), [user-interface copy](docs/ui-copy.md), [instructions for AI agents](AGENTS.md).

## Getting started

**Step-by-step guide: [docs/development.md](docs/development.md)** (tools, configuration, running, making a change, troubleshooting). In italiano: [docs/development.it.md](docs/development.it.md).

In short, with Node >= 24 and Docker Desktop running:

```bash
cp .env.example .env          # then put two random JWT secrets in it (see the guide)
npm ci
docker compose up -d db       # PostgreSQL + PostGIS
npm run dev -w @sapd/api      # terminal 1: API on http://localhost:3000, reads .env
npm run dev -w @sapd/web      # terminal 2: the game on http://localhost:5173
```

The whole stack as in production: `docker compose up --build -d`, then http://localhost:8080.

Checks: `npm run lint && npm run typecheck && npm test && npm run build`.

### Trying the game with a real GPS

The browser gives the position only on **HTTPS or `localhost`**, so a phone cannot use `http://<ip-of-the-computer>:5173`. On a laptop, Chrome DevTools > Sensors > Location sets any position, for example a place of the game (see the guide).

To play outdoors with a phone, use the production site, https://game.artdexapp.tech: tap "Consenti accesso alla posizione" and allow the position (on iPhone, keep "Posizione precisa" on).
