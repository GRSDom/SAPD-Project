# SAPD Project – Location-Based Serious Game for Cultural Heritage

Course project for *Software Architecture and Pattern Design*, Politecnico di Bari, A.A. 2026/2027 (Proposal 3).

**ArtDex** is an offline-first Progressive Web App in which players discover the cultural heritage of Lucera by physically visiting its monuments: reaching a place unlocks its stamp, its story and a weekly quiz, and points feed a weekly and a global ranking. Missions and team challenges from the original proposal are future work ([project brief](docs/project-brief.md)).

Live: https://game.artdexapp.tech (open beta until 2026-12-30). Final report and presentation: [docs/report/final/](docs/report/final/).

- Brief and open scope questions: [docs/project-brief.md](docs/project-brief.md)
- Architecture decisions: [docs/decisions/](docs/decisions/)
- Team and AI workflow: [docs/workflow.md](docs/workflow.md)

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

The browser gives the position only on **HTTPS or `localhost`**, so a phone cannot use `http://<ip-of-the-mac>:5173`. On a laptop, Chrome DevTools > Sensors > Location sets any position, for example a place of the game (see the guide).

To test on a phone outdoors, serve the production build over HTTPS with a tunnel (not tested yet in this repository):

```bash
npm run build -w @sapd/web && npm run preview -w @sapd/web      # http://localhost:4173
brew install cloudflared                                        # once
cloudflared tunnel --url http://localhost:4173                  # prints an https://....trycloudflare.com address
```

Open that address on the phone, tap "Consenti accesso alla posizione" and allow the position (on iPhone, keep "Posizione precisa" on). Anyone with the address can open the page while the tunnel runs; stop it when done.
