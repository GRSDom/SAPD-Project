# Developing locally: step-by-step guide

How to run the game on your Mac, change it, and get the change into production. *Versione italiana: [development.it.md](development.it.md); keep the two in step when you change one.* Written for a teammate joining the code after working on other parts of the project; every command below was run on a clean checkout on an Apple Silicon Mac (2026-11-09).

Contents: [1. Install the tools](#1-install-the-tools-once) · [2. Get the code](#2-get-the-code) · [3. Configure](#3-configure-your-env) · [4. Run the game](#4-run-the-game) · [5. Where things live](#5-where-things-live) · [6. Make a change](#6-make-a-change-from-branch-to-production) · [7. Working with an AI assistant](#7-working-with-an-ai-assistant) · [8. Try it on a phone](#8-try-it-on-a-phone) · [9. Troubleshooting](#9-troubleshooting)

## 1. Install the tools (once)

| Tool | Why | Install | Check |
|---|---|---|---|
| Homebrew | installs the rest | https://brew.sh | `brew --version` |
| Git | version control | `brew install git` | `git --version` |
| Node.js **24 or later** | runs everything | `brew install node` | `node -v` prints `v24` or more |
| Docker Desktop | runs PostgreSQL, and the whole stack | https://www.docker.com/products/docker-desktop (Apple Silicon) | `docker --version` |
| GitHub CLI | pull requests from the terminal | `brew install gh`, then `gh auth login` | `gh auth status` |

Start Docker Desktop once from Applications and leave it running (the whale icon in the menu bar). If `docker` is "command not found" after installing, run `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` or add that line to `~/.zshrc`.

An editor: VS Code works well; its Docker extension shows the containers (choose the Docker Desktop context, not the Azure one).

## 2. Get the code

First time:

```bash
cd ~/Desktop
gh repo clone GRSDom/SAPD-Project "SAPD Project"
cd "SAPD Project"
```

Every time you start working, bring `main` up to date:

```bash
git switch main
git pull
npm ci          # installs exactly what package-lock.json says; run it after every pull
```

`npm ci` takes about 10 seconds and prints `added ... packages`. Use `npm ci`, not `npm install`, unless you are adding a dependency (section 6).

## 3. Configure your `.env`

The settings and secrets of your machine live in `.env`, which is never committed.

```bash
cp .env.example .env
```

Then open `.env` and replace the two JWT placeholders with your own random values. Generate each with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

The rest of the template already works for local development: `DATABASE_URL` points at the database you start in the next step, with the same user and password.

If you already had a `.env` from before November 2026, compare it with `.env.example`: it probably lacks `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `DATABASE_URL`, and `docker compose` will then refuse to start (see [Troubleshooting](#9-troubleshooting)).

## 4. Run the game

There are two ways. Use **A** every day, **B** before a pull request that touches the Dockerfiles, `docker-compose*.yml` or `apps/web/nginx.conf`, or to see exactly what production runs.

### A. Daily development: database in Docker, apps on your Mac (hot reload)

Three terminals, all in the project folder:

```bash
# terminal 1: the database (runs in the background; once is enough until you restart the Mac)
docker compose up -d db
docker compose ps            # wait until db says "(healthy)"

# terminal 2: the API on http://localhost:3000 (restarts by itself when you save a file)
npm run dev -w @sapd/api     # wait for "Found 0 errors. Watching for file changes."

# terminal 3: the web app on http://localhost:5173 (reloads the page when you save)
npm run dev -w @sapd/web
```

Open **http://localhost:5173**. The web app forwards `/api/...` to the API, so everything runs on one address.

1. Register an account on the login screen (it lives only in your local database).
2. The tutorial starts; then the game asks for your position. The game uses the real GPS only (there is no demo mode since PR #50). On a Mac the position comes from Wi-Fi and is far from Lucera, so to try a place **override the position in Chrome**: DevTools (`Cmd+Option+I`) > menu `⋮` > More tools > **Sensors** > Location > "Other…", enter the latitude and longitude of a place from `packages/game-core/src/content/lucera.ts` (for example the cathedral, `41.5080667`, `15.3350518`), then tap "Usa la mia posizione". Change the coordinates to walk to the next place.

Stop: `Ctrl+C` in terminals 2 and 3. The database keeps running; `docker compose stop db` stops it, and your data stays.

### B. The whole stack in Docker (as in production)

```bash
docker compose up --build -d     # about a minute and a half the first time
docker compose ps                # api and db "(healthy)", web "Up"
```

Open **http://localhost:8080** (nginx serves the built app and forwards `/api/` to the API). This is the production build: no hot reload; after a change run `docker compose up --build -d` again. Stop with `docker compose down`.

Do not run A and B at the same time: both use port 5432 for the database (and B also 3000).

### Resetting your local data

`docker compose down -v` deletes the database volume: accounts and progress are gone, the next `docker compose up -d db` starts empty. The progress stored in the browser stays until you clear the site data (Chrome DevTools > Application > Storage > Clear site data).

## 5. Where things live

```
packages/game-core/   the game rules, in plain TypeScript, with their tests (no React, no browser, no NestJS)
apps/web/             the PWA: React screens (src/ui, src/App.tsx), browser adapters (src/adapters), map (src/map)
apps/api/             the NestJS server: accounts (src/auth), sync (src/sync), ranking (src/leaderboard)
docs/decisions/       the ADRs: why the architecture is what it is
deploy/, docker-compose*.yml, apps/*/Dockerfile   containers and production
```

The one rule to keep in mind (ADR 0002, `AGENTS.md`): **a game rule goes in `packages/game-core` with a test, never in a component or in the API.** Points, quiz limits, rewards, what counts as a visit: game-core. The screens only show what game-core computes; the API only stores facts and asks game-core what to accept. Before adding a mechanic, look at `packages/game-core/src/domain/` for the functions that already exist (`deriveProgress`, `scoreSince`, `quizState`, `reconcile`...).

A significant choice (a new library, a data model, a new rule with trade-offs) gets an ADR in `docs/decisions/`: copy `0000-template.md` and add it to the table in `docs/decisions/README.md`.

## 6. Make a change, from branch to production

1. **Branch** from an up-to-date `main` (`main` is protected: nobody can push to it directly):
   ```bash
   git switch main && git pull && npm ci
   git switch -c feat/<issue-number>-<short-name>      # e.g. feat/52-team-ranking; fix/..., docs/... for other kinds
   ```
2. **Change** the code, with section 4 A running to see the result.
3. **Run the checks** that the CI runs; all four must pass:
   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```
   A behaviour change needs a test: game-core tests sit next to the code (`*.test.ts`), the API's in `apps/api/src`. Run one workspace with `npm test -w @sapd/game-core`.
4. **Adding a dependency?** Install it in the right workspace and commit the lock file with it, or the CI fails (it happened once):
   ```bash
   npm install <package> -w @sapd/web      # or -w @sapd/api
   git add package.json apps/web/package.json package-lock.json
   ```
   and say why it is needed in the pull request.
5. **Commit** in English with Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`):
   ```bash
   git add <files>
   git commit -m "feat: show the team ranking"
   ```
   Never commit `.env`, keys or passwords. Check with `git status` before committing.
6. **Pull request**:
   ```bash
   git push -u origin HEAD
   gh pr create --base main      # fill in the template: what, why, architecture, checklist
   ```
   GitHub runs the CI (`check` and `docker`); both must be green.
7. **Review**: the other teammate approves (you cannot approve your own pull request). Answer the comments, push fixes to the same branch.
8. **Merge** (squash) once approved and green. **That is the deploy**: GitHub builds the images, and within about ten minutes the server picks them up by itself (ADR 0009). Check https://sapd-lucera.spaincentral.cloudapp.azure.com after a few minutes. If you changed `docker-compose*.yml`, `deploy/` or the `Caddyfile`, tell Domenico: those files are copied to the server by hand.

Keep pull requests small and about one thing: the other person reviews them, and the two of you may be editing different parts at the same time.

## 7. Working with an AI assistant

A chat assistant that cannot see the repository will invent things that do not fit (that is how the review of PR #40 found rules written in components, `any`, invented photo credits). To avoid it:

- Paste `AGENTS.md` at the start of the conversation: it has the architecture, the commands and the rules.
- Paste the **current** content of the files you want changed, and ask for complete files or exact replacements back.
- Ask it to put rules in `game-core` with tests, and to tell you which files it changed.
- Run the four checks yourself before committing, and paste any error back to it.
- Do not accept: `as any`, `console.log`, empty `catch {}` that hides errors, comments in Italian, utility classes like `flex mt-2` (Tailwind is not installed: they do nothing), new dependencies without a reason, and facts or credits it cannot point to a source for.

## 8. Try it on a phone

The browser gives the position only over HTTPS or on `localhost`, so `http://<your-mac-ip>:5173` will not get the GPS. Two ways:

- **Production**: after the merge, open https://sapd-lucera.spaincentral.cloudapp.azure.com on the phone.
- **Your branch, before merging**: serve the production build and open a temporary HTTPS tunnel:
  ```bash
  npm run build -w @sapd/web && npm run preview -w @sapd/web      # http://localhost:4173, keep it running
  brew install cloudflared                                        # once
  cloudflared tunnel --url http://localhost:4173                  # prints https://<random>.trycloudflare.com
  ```
  The API must be running too (section 4 A, terminal 2): the preview forwards `/api` to it. Anyone with the tunnel address can open it while it runs; stop it with `Ctrl+C` when done.

## 9. Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| `failed to connect to the docker API` / `Is Docker running?` | Docker Desktop is closed | Open Docker Desktop and wait for the whale icon to stop animating |
| `docker: command not found` | the CLI is not on your `PATH` | `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` |
| `required variable JWT_ACCESS_SECRET is missing a value` from `docker compose` | your `.env` predates the accounts | Copy the `JWT_*` and `DATABASE_URL` lines from `.env.example` into `.env` (section 3) |
| API stops with `DATABASE_URL is required for auth endpoints` | `.env` has no `DATABASE_URL` | Same as above |
| API logs `ECONNREFUSED 127.0.0.1:5432` | the database container is not running | `docker compose up -d db`; the API retries by itself |
| `password authentication failed` | the database volume was created with another password than the one now in `.env` | Put the old password back, or reset: `docker compose down -v` then `docker compose up -d db` (deletes local data) |
| `Bind for 0.0.0.0:5432 failed: port is already allocated` (or 3000, 8080) | something else uses the port: the other way of section 4, or a second copy of the project | `docker ps` to see what runs; `docker compose down` in the other folder; `lsof -i :3000` for a process |
| `npm ci` says the lock file is not in sync | someone changed a `package.json` without the lock file | `npm install`, then commit `package-lock.json` in a pull request |
| `Failed to resolve entry for package "@sapd/game-core"` | dependencies not installed | `npm ci` in the project root |
| "Troppe richieste: riprova tra qualche minuto." | the API limits login and password attempts per address (ADR 0008) | Wait a minute (15 for the password reset), or restart the API in terminal 2 |
| The page shows an old version | a service worker cached it (preview, Docker or production; not the dev server) | Chrome DevTools > Application > Service workers > Unregister, then reload |
| The position never arrives on the Mac | macOS has location off for the browser | System Settings > Privacy & Security > Location Services > allow your browser; or override it in DevTools > Sensors (section 4 A) |
| A test fails only on the CI | it depends on something on your machine | Run the four checks after `rm -rf node_modules && npm ci` |
