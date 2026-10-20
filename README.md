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
