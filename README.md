# SAPD Project – Location-Based Serious Game for Cultural Heritage

Course project for *Software Architecture and Pattern Design*, Politecnico di Bari, A.A. 2026/2027 (Proposal 3).

An offline-first Progressive Web App in which players discover a city's cultural heritage by physically visiting points of interest, unlocking stories, quizzes and missions, and competing for points, badges and team rankings.

- Brief and open scope questions: [docs/project-brief.md](docs/project-brief.md)
- Architecture decisions: [docs/decisions/](docs/decisions/)
- Team and AI workflow: [docs/workflow.md](docs/workflow.md)

## Getting started

Requirements: Node >= 24 and Docker (Docker Desktop or OrbStack).

```bash
cp .env.example .env          # local credentials, never committed
docker compose up --build     # web on http://localhost:8080, API on http://localhost:3000
```

Daily development with hot reload: run only the database in Docker and the apps natively.

```bash
docker compose up -d db
npm install
npm run dev -w @sapd/api      # terminal 1
npm run dev -w @sapd/web      # terminal 2
```

Checks: `npm run lint && npm run typecheck && npm test && npm run build`.

### Trying the game with a real GPS

The browser gives the position only on **HTTPS or `localhost`**, so a phone cannot use `http://<ip-of-the-mac>:5173`. Without the position the game still works in demo mode (`?demo` in the address starts the simulated walk).

To test on a phone outdoors, serve the production build over HTTPS with a tunnel (not tested yet in this repository):

```bash
npm run build -w @sapd/web && npm run preview -w @sapd/web      # http://localhost:4173
brew install cloudflared                                        # once
cloudflared tunnel --url http://localhost:4173                  # prints an https://....trycloudflare.com address
```

Open that address on the phone, tap "Usa la mia posizione" and allow the position (on iPhone, keep "Posizione precisa" on). Anyone with the address can open the page while the tunnel runs; stop it when done.
