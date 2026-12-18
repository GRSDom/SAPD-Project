# 0004 – Docker topology

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-10-19
- **Deciders:** project team

## Context

Docker is mandatory for the course. The stack is a PWA, a NestJS API and PostgreSQL with PostGIS ([ADR 0001](0001-technology-stack.md)). Both team members use Apple Silicon Macs (arm64), and the project should start with a single command on any machine, including the examiner's.

Constraints found while testing:

- the official `postgis/postgis` image has no arm64 build, so on our Macs it would run under emulation;
- PostgreSQL 18 images store data in a versioned subdirectory of `/var/lib/postgresql`, not in `/var/lib/postgresql/data`.

## Options considered

1. **Everything in Compose, including dev hot reload via bind mounts** – one workflow, but slow file watching on macOS and a heavier setup.
2. **Compose for the whole stack, native tooling for daily development** – `docker compose up --build` runs the production-like stack; during development only the database runs in Docker (`docker compose up db`) and `npm run dev` runs api and web natively with hot reload.
3. **Containers only for the database** – simplest, but api and web would not be shipped as containers.

For the database image: official `postgis/postgis` under amd64 emulation, or the community `imresamu/postgis` (native arm64, same PostGIS and PostgreSQL versions, maintained by a contributor to the official docker-postgis project).

## Decision

Option 2, with three services in `docker-compose.yml`:

| Service | Image | Notes |
|---|---|---|
| `db` | `imresamu/postgis:18-3.6` (overridable via `POSTGIS_IMAGE`) | named volume `pgdata`, healthcheck with `pg_isready`, published on `127.0.0.1` only |
| `api` | multi-stage build from `apps/api/Dockerfile` (Node 24 alpine) | runs as the non-root `node` user, production dependencies only, healthcheck on `GET /health`, starts after `db` is healthy |
| `web` | multi-stage build from `apps/web/Dockerfile`, served by nginx | proxies `/api/` to the API, so the PWA and the API share one origin (no CORS, one host for the service worker); SPA fallback; `sw.js` never cached |

Both Dockerfiles use the repository root as build context because of npm workspaces, and copy manifests before sources to make the dependency layer cacheable. Credentials come from `.env` (gitignored, template in `.env.example`); Compose refuses to start if they are missing.

Patterns applied: multi-stage build (build tooling stays out of runtime images), Reverse proxy / single entry point (nginx in front of the API).

## Consequences

- `docker compose up --build` is the whole setup: web on `http://localhost:8080`, API on `http://localhost:3000`, database on `localhost:5432`. Verified on arm64: all services healthy, `postgis_version()` returns 3.6, data survives `docker compose down`.
- Geolocation and service workers need a secure context: `localhost` qualifies, a phone on the local network does not. Testing on a phone still needs HTTPS (tunnel or local certificates), to be solved separately.
- We depend on a community image for PostGIS. If an official arm64 build appears, switch the default and keep the variable.
- `apps/api` does not import `packages/game-core` yet. When it does, both Dockerfiles must build `game-core` first, and this ADR will need an update.
- No database migrations or seeding yet: they come with the data model ADR.

Production: [ADR 0009](0009-deployment-on-azure.md) adds a production overlay (`docker-compose.prod.yml`) on top of this topology: registry images instead of local builds, a TLS-terminating Caddy in front of nginx, closed ports and nightly backups.

## Amendment 2026-11-12: nginx finds the API again after it is recreated

**Context.**
- `proxy_pass http://api:3000/` made nginx look the name `api` up once, when the web container started.
- An update that changes only the API (its image is built separately) recreates the API container, possibly at a new address, while the web container keeps running. `/api/` would then answer 502 until someone restarted it.
- Separately, a missing `/assets/…` file fell back to `index.html`, served with status 200 to a script tag. A tab still running the previous release loaded HTML as JavaScript (the old MapLibre worker, for example) and the map stayed blank without an error.

**Decision.**
- **Address of the API:** `resolver 127.0.0.11 valid=10s` (Docker's DNS) and a variable upstream, with the `/api/` prefix stripped by a `rewrite`.
- **Built files:** `/assets/` answers 404 for a missing file, and caches the hashed files for a year (`immutable`).
- **Tried locally with `docker compose up --build`:** `/api/health` with and without a query string, a missing asset (404), a real one (200, cached), a deep link to the app (200). The API container was removed and recreated at a different address (172.18.0.3 → 172.18.0.5) with the web container left running, and `/api/health` still answered.
