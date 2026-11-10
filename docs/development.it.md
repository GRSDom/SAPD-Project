# Sviluppare in locale: guida passo passo

Come avviare il gioco sul tuo Mac, modificarlo e portare la modifica in produzione. È la traduzione italiana di [development.md](development.md); se le due versioni non coincidono, fa fede quella inglese, e chi modifica una delle due aggiorna anche l'altra. Tutti i comandi sono stati eseguiti su un checkout pulito, su un Mac Apple Silicon (9 novembre 2026).

Indice: [1. Strumenti](#1-installa-gli-strumenti-una-volta) · [2. Il codice](#2-scarica-il-codice) · [3. Configurazione](#3-configura-il-tuo-env) · [4. Avvio](#4-avvia-il-gioco) · [5. Dove sta cosa](#5-dove-sta-cosa) · [6. Una modifica](#6-fai-una-modifica-dal-ramo-alla-produzione) · [7. Assistenti AI](#7-lavorare-con-un-assistente-ai) · [8. Sul telefono](#8-provarlo-sul-telefono) · [9. Problemi](#9-problemi-e-soluzioni)

## 1. Installa gli strumenti (una volta)

| Strumento | A cosa serve | Installazione | Verifica |
|---|---|---|---|
| Homebrew | installa tutto il resto | https://brew.sh | `brew --version` |
| Git | controllo di versione | `brew install git` | `git --version` |
| Node.js **24 o successivo** | fa girare tutto | `brew install node` | `node -v` stampa `v24` o più |
| Docker Desktop | fa girare PostgreSQL e lo stack completo | https://www.docker.com/products/docker-desktop (Apple Silicon) | `docker --version` |
| GitHub CLI | pull request dal terminale | `brew install gh`, poi `gh auth login` | `gh auth status` |

Avvia una volta Docker Desktop dalle Applicazioni e lascialo acceso (l'icona della balena nella barra dei menu). Se dopo l'installazione `docker` risponde «command not found», esegui `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` oppure aggiungi quella riga a `~/.zshrc`.

Come editor va bene VS Code; la sua estensione Docker mostra i container (scegli il contesto di Docker Desktop, non quello di Azure).

## 2. Scarica il codice

La prima volta:

```bash
cd ~/Desktop
gh repo clone GRSDom/SAPD-Project "SAPD Project"
cd "SAPD Project"
```

Ogni volta che inizi a lavorare, aggiorna `main`:

```bash
git switch main
git pull
npm ci          # installa esattamente ciò che dice package-lock.json; eseguilo dopo ogni pull
```

`npm ci` impiega una decina di secondi e stampa `added ... packages`. Usa `npm ci`, non `npm install`, a meno che tu non stia aggiungendo una dipendenza (sezione 6).

## 3. Configura il tuo `.env`

Le impostazioni e i segreti del tuo computer stanno in `.env`, che non va mai committato.

```bash
cp .env.example .env
```

Poi apri `.env` e sostituisci i due segnaposto JWT con valori casuali tuoi. Generali uno alla volta con:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Il resto del modello funziona già per lo sviluppo locale: `DATABASE_URL` punta al database che avvii al passo successivo, con lo stesso utente e la stessa password.

Se avevi già un `.env` di prima di novembre 2026, confrontalo con `.env.example`: probabilmente mancano `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` e `DATABASE_URL`, e allora `docker compose` si rifiuta di partire (vedi [Problemi e soluzioni](#9-problemi-e-soluzioni)).

## 4. Avvia il gioco

Ci sono due modi. Usa **A** ogni giorno, **B** prima di una pull request che tocca i Dockerfile, i `docker-compose*.yml` o `apps/web/nginx.conf`, oppure per vedere esattamente ciò che gira in produzione.

### A. Sviluppo quotidiano: database in Docker, app sul Mac (ricarica automatica)

Tre terminali, tutti nella cartella del progetto:

```bash
# terminale 1: il database (gira in background; basta una volta finché non riavvii il Mac)
docker compose up -d db
docker compose ps            # aspetta che db dica "(healthy)"

# terminale 2: l'API su http://localhost:3000 (si riavvia da sola quando salvi un file)
npm run dev -w @sapd/api     # aspetta "Found 0 errors. Watching for file changes."

# terminale 3: l'app web su http://localhost:5173 (ricarica la pagina quando salvi)
npm run dev -w @sapd/web
```

Apri **http://localhost:5173**. L'app web inoltra `/api/...` all'API, quindi tutto risponde allo stesso indirizzo.

1. Registra un account dalla schermata di login (esiste solo nel tuo database locale).
2. Parte il tutorial, poi il gioco chiede la posizione. Il gioco usa solo il GPS reale (dalla PR #50 non c'è più la modalità demo). Su un Mac la posizione arriva dal Wi-Fi ed è lontana da Lucera, quindi per provare un luogo **imposta la posizione in Chrome**: Strumenti per sviluppatori (`Cmd+Option+I`) > menu `⋮` > More tools > **Sensors** > Location > «Other…», inserisci latitudine e longitudine di un luogo preso da `packages/game-core/src/content/lucera.ts` (per esempio la cattedrale, `41.5080667`, `15.3350518`), poi tocca «Usa la mia posizione». Cambia le coordinate per «camminare» fino al luogo successivo.

Per fermare: `Ctrl+C` nei terminali 2 e 3. Il database resta acceso; `docker compose stop db` lo ferma e i dati restano.

### B. Tutto lo stack in Docker (come in produzione)

```bash
docker compose up --build -d     # circa un minuto e mezzo la prima volta
docker compose ps                # api e db "(healthy)", web "Up"
```

Apri **http://localhost:8080** (nginx serve l'app compilata e inoltra `/api/` all'API). È la build di produzione: niente ricarica automatica; dopo una modifica riesegui `docker compose up --build -d`. Per fermare: `docker compose down`.

Non usare A e B contemporaneamente: entrambi usano la porta 5432 per il database (e B anche la 3000).

### Azzerare i dati locali

`docker compose down -v` cancella il volume del database: account e progressi spariscono, e il prossimo `docker compose up -d db` riparte vuoto. I progressi salvati nel browser restano finché non cancelli i dati del sito (Chrome, Strumenti per sviluppatori > Application > Storage > Clear site data).

## 5. Dove sta cosa

```
packages/game-core/   le regole del gioco, in TypeScript puro, con i loro test (niente React, browser o NestJS)
apps/web/             la PWA: schermate React (src/ui, src/App.tsx), adattatori del browser (src/adapters), mappa (src/map)
apps/api/             il server NestJS: account (src/auth), sincronizzazione (src/sync), classifica (src/leaderboard)
docs/decisions/       gli ADR: perché l'architettura è fatta così
deploy/, docker-compose*.yml, apps/*/Dockerfile   container e produzione
```

L'unica regola da tenere sempre a mente (ADR 0002, `AGENTS.md`): **una regola del gioco va in `packages/game-core` con un test, mai in un componente o nell'API.** Punti, limiti dei quiz, ricompense, cosa conta come visita: game-core. Le schermate mostrano solo ciò che game-core calcola; l'API conserva i fatti e chiede a game-core cosa accettare. Prima di aggiungere una meccanica, guarda in `packages/game-core/src/domain/` le funzioni che esistono già (`deriveProgress`, `scoreSince`, `quizState`, `reconcile`...).

Una scelta importante (una nuova libreria, un modello dei dati, una nuova regola con dei compromessi) richiede un ADR in `docs/decisions/`: copia `0000-template.md` e aggiungilo alla tabella in `docs/decisions/README.md`. Gli ADR, come il codice, i commenti e i commit, si scrivono in inglese.

## 6. Fai una modifica, dal ramo alla produzione

1. **Ramo**, partendo da `main` aggiornato (`main` è protetto: nessuno può fare push direttamente):
   ```bash
   git switch main && git pull && npm ci
   git switch -c feat/<numero-issue>-<nome-breve>      # es. feat/52-team-ranking; fix/..., docs/... per altri tipi
   ```
2. **Modifica** il codice, con il modo A della sezione 4 acceso per vedere il risultato.
3. **Esegui i controlli** che fa la CI; devono passare tutti e quattro:
   ```bash
   npm run lint && npm run typecheck && npm test && npm run build
   ```
   Un cambio di comportamento richiede un test: quelli di game-core stanno accanto al codice (`*.test.ts`), quelli dell'API in `apps/api/src`. Per un solo workspace: `npm test -w @sapd/game-core`.
4. **Aggiungi una dipendenza?** Installala nel workspace giusto e committa il lockfile insieme, altrimenti la CI fallisce (è già successo):
   ```bash
   npm install <pacchetto> -w @sapd/web      # oppure -w @sapd/api
   git add package.json apps/web/package.json package-lock.json
   ```
   e spiega nella pull request perché serve.
5. **Commit** in inglese, con i Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`):
   ```bash
   git add <file>
   git commit -m "feat: show the team ranking"
   ```
   Non committare mai `.env`, chiavi o password. Controlla con `git status` prima del commit.
6. **Pull request**:
   ```bash
   git push -u origin HEAD
   gh pr create --base main      # compila il modello: cosa, perché, architettura, checklist
   ```
   GitHub esegue la CI (`check` e `docker`); devono essere entrambi verdi.
7. **Revisione**: approva l'altro membro del team (non puoi approvare la tua pull request). Rispondi ai commenti e fai push delle correzioni sullo stesso ramo.
8. **Merge** (squash) quando è approvata e verde. **Il merge è già il deploy**: GitHub costruisce le immagini e nel giro di una decina di minuti il server le scarica da solo (ADR 0009). Dopo qualche minuto controlla https://sapd-lucera.spaincentral.cloudapp.azure.com. Se hai cambiato `docker-compose*.yml`, `deploy/` o il `Caddyfile`, avvisa Domenico: quei file si copiano sul server a mano.

Tieni le pull request piccole e su un argomento solo: l'altro le deve rivedere, e potreste lavorare su parti diverse nello stesso momento.

## 7. Lavorare con un assistente AI

Un assistente in chat che non vede il repository inventa cose che non si incastrano (così la revisione della PR #40 ha trovato regole scritte nei componenti, `any` e crediti delle foto inventati). Per evitarlo:

- Incolla `AGENTS.md` all'inizio della conversazione: contiene l'architettura, i comandi e le regole.
- Incolla il contenuto **attuale** dei file da modificare, e chiedi indietro file completi o sostituzioni esatte.
- Chiedi di mettere le regole in `game-core` con dei test, e di dirti quali file ha cambiato.
- Esegui tu i quattro controlli prima del commit, e incollagli gli eventuali errori.
- Non accettare: `as any`, `console.log`, `catch {}` vuoti che nascondono gli errori, commenti in italiano, classi come `flex mt-2` (Tailwind non è installato: non fanno nulla), dipendenze nuove senza un motivo, e fatti o crediti per cui non sa indicare una fonte.

## 8. Provarlo sul telefono

Il browser dà la posizione solo su HTTPS o su `localhost`, quindi `http://<ip-del-mac>:5173` non avrà il GPS. Due strade:

- **Produzione**: dopo il merge, apri https://sapd-lucera.spaincentral.cloudapp.azure.com sul telefono.
- **Il tuo ramo, prima del merge**: servi la build di produzione e apri un tunnel HTTPS temporaneo:
  ```bash
  npm run build -w @sapd/web && npm run preview -w @sapd/web      # http://localhost:4173, lascialo acceso
  brew install cloudflared                                        # una volta
  cloudflared tunnel --url http://localhost:4173                  # stampa https://<casuale>.trycloudflare.com
  ```
  Deve essere acceso anche l'API (sezione 4 A, terminale 2): l'anteprima le inoltra `/api`. Chiunque abbia l'indirizzo del tunnel può aprirlo finché è attivo; fermalo con `Ctrl+C` quando hai finito.

## 9. Problemi e soluzioni

| Cosa vedi | Perché | Cosa fare |
|---|---|---|
| `failed to connect to the docker API` / `Is Docker running?` | Docker Desktop è chiuso | Apri Docker Desktop e aspetta che l'icona della balena smetta di muoversi |
| `docker: command not found` | il comando non è nel `PATH` | `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"` |
| `required variable JWT_ACCESS_SECRET is missing a value` da `docker compose` | il tuo `.env` è di prima degli account | Copia in `.env` le righe `JWT_*` e `DATABASE_URL` da `.env.example` (sezione 3) |
| L'API si ferma con `DATABASE_URL is required for auth endpoints` | in `.env` manca `DATABASE_URL` | Come sopra |
| L'API scrive `ECONNREFUSED 127.0.0.1:5432` | il container del database non è acceso | `docker compose up -d db`; l'API riprova da sola |
| `password authentication failed` | il volume del database è stato creato con una password diversa da quella ora in `.env` | Rimetti la vecchia password, oppure azzera: `docker compose down -v` poi `docker compose up -d db` (cancella i dati locali) |
| `Bind for 0.0.0.0:5432 failed: port is already allocated` (o 3000, 8080) | qualcos'altro usa la porta: l'altro modo della sezione 4, o una seconda copia del progetto | `docker ps` per vedere cosa gira; `docker compose down` nell'altra cartella; `lsof -i :3000` per un processo |
| `npm ci` dice che il lockfile non è sincronizzato | qualcuno ha cambiato un `package.json` senza il lockfile | `npm install`, poi committa `package-lock.json` in una pull request |
| `Failed to resolve entry for package "@sapd/game-core"` | dipendenze non installate | `npm ci` nella cartella principale del progetto |
| «Troppe richieste: riprova tra qualche minuto.» | l'API limita i tentativi di login e password per indirizzo (ADR 0008) | Aspetta un minuto (15 per il recupero della password), oppure riavvia l'API nel terminale 2 |
| La pagina mostra una versione vecchia | un service worker l'ha messa in cache (anteprima, Docker o produzione; non il server di sviluppo) | Chrome, Strumenti per sviluppatori > Application > Service workers > Unregister, poi ricarica |
| La posizione non arriva mai sul Mac | macOS ha la localizzazione spenta per il browser | Impostazioni di Sistema > Privacy e sicurezza > Servizi di localizzazione > consenti il browser; oppure impostala in Strumenti per sviluppatori > Sensors (sezione 4 A) |
| Un test fallisce solo nella CI | dipende da qualcosa sul tuo computer | Esegui i quattro controlli dopo `rm -rf node_modules && npm ci` |
