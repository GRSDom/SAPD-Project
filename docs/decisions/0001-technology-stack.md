# 0001 – Technology stack

- **Status:** proposed
- **Date:** 2026-10-19
- **Deciders:** project team

## Context

The game is a mobile web app with two architectural drivers (see [project brief](../project-brief.md)):

- **Offline-first:** the client must hold content and record progress without connectivity, then sync and resolve conflicts.
- **Geolocation event processing:** positions are matched against geofenced POIs, both on the device (offline) and on the server (validation, team challenges).

Other forces: a team of two working in parallel with AI agents (Claude Code, Gemini), a mandatory Docker setup, and a course that grades how clearly patterns and responsibilities are expressed in the code.

## Options considered

1. **TypeScript full stack (React PWA + NestJS + PostgreSQL/PostGIS)** – one language, domain types shared by client and server; mature PWA tooling; PostGIS handles geofence queries natively.
2. **React PWA + Python (FastAPI) + PostgreSQL/PostGIS** – strong backend ecosystem, but two languages and domain models duplicated across client and server.
3. **Firebase / Supabase BaaS** – built-in offline sync and auth, but it hides exactly the sync and event-processing architecture the course asks us to design.

## Decision

Option 1:

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript | Shared types for POIs, events and sync payloads |
| Repo layout | Monorepo with npm workspaces: `apps/web`, `apps/api`, `packages/game-core` (see [ADR 0002](0002-frontend-platform-and-game-core-separation.md)) | One clone, one PR per feature across client and server; npm ships with Node, no extra tool |
| Runtime | Node.js LTS (≥ 24), same major pinned in Docker images | |
| Client | React + Vite + `vite-plugin-pwa` (Workbox) | Service worker caching strategies for the offline-first shell |
| Client storage | IndexedDB via Dexie | Structured local store for content and the outbox of pending progress events |
| Map | MapLibre GL JS (or Leaflet) on OpenStreetMap tiles | Open data, no API key, tiles cacheable offline |
| Server | NestJS | Modules, dependency injection and layered structure make patterns explicit; can run on the Fastify adapter |
| Database | PostgreSQL + PostGIS | Spatial types and indexes, `ST_DWithin` for geofence checks |

## Consequences

- Client and server share validation and event schemas through `packages/game-core`, so a sync payload changes in one place.
- Geofence logic exists twice (on-device for offline, PostGIS on the server); `game-core` must keep the rules consistent.
- Geolocation and service workers require HTTPS: fine on `localhost`, but testing on a phone needs a tunnel or local certificates.
- Left to later ADRs: sync protocol and conflict resolution, geofence event pipeline, ORM, authentication, testing tools, Docker topology.
