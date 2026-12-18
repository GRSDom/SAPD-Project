# Appendici {#appendices .unnumbered .appendix-start}

Le appendici raccolgono le informazioni pratiche per verificare il lavoro: dove si trova il codice, come si esegue e il glossario dei termini del dominio.

# Repository ed esecuzione {#app:repo}

## Repository e consegna

- Repository Git: <https://github.com/GRSDom/SAPD-Project> (ramo `main`; ogni modifica è entrata tramite pull request, la storia completa è consultabile).
- Applicazione in esercizio: <https://game.artdexapp.tech> (beta pubblica fino al 30 dicembre 2026).
- Decisioni architetturali: `docs/decisions/` (ADR 0001–0012); stato dell'arte: `docs/sota/`; kit della beta: `docs/beta/`.
- Questa relazione è generata da `docs/report/final/` con `python docs/report/final/build.py`.

## Esecuzione locale

Requisiti: Node.js ≥ 24 e Docker. Dalla radice del repository:

```bash
cp .env.example .env            # poi due segreti JWT casuali, vedi docs/development.md
docker compose up --build -d    # stack completo: http://localhost:8080
```

Per lo sviluppo con ricaricamento a caldo: `npm ci`, `docker compose up -d db`, poi `npm run dev -w @sapd/api` e `npm run dev -w @sapd/web` (gioco su <http://localhost:5173>). I controlli della CI: `npm run lint && npm run typecheck && npm test && npm run build`.

Il browser fornisce la posizione solo su HTTPS o `localhost`. Per provare un luogo senza essere a Lucera: Chrome DevTools, menu *Sensors*, *Location*, con le coordinate del luogo prese da `packages/game-core/src/content/lucera.ts` (per esempio la cattedrale: 41,5080667, 15,3350518).

# Glossario {#app:glossary}

<figure class="table" markdown="1">
<figcaption>Termini del dominio e dell'architettura.</figcaption>

| Termine | Significato |
|---|---|
| POI, luogo | Punto di interesse: un luogo reale con coordinate, cerchio, storia, foto e quiz |
| Geofence, cerchio | Area attorno a un luogo (raggio 50 m) il cui ingresso genera un evento |
| Fix | Una lettura della posizione dal GPS, con l'errore stimato in metri |
| Isteresi | Margine (15 m) oltre il raggio necessario per considerare il giocatore uscito |
| Timbro | Il fatto `poi:visited`: il giocatore era nel cerchio con una posizione precisa |
| Fatto | Evento immutabile registrato dal dispositivo (`poi:visited`, `quiz:answered`); lo stato è derivato dai fatti |
| Outbox | Fatti registrati sul dispositivo e non ancora confermati dal server |
| Sync | Ripristino dei fatti del server e invio dell'outbox, con un esito per fatto |
| Operazione Weak / Strong | Unibile offline senza coordinamento / richiede il server come arbitro |
| Chiavi della città | Il badge per aver timbrato tutti i luoghi del giro |
| ADR | Architecture Decision Record: una decisione con contesto, alternative e conseguenze |

</figure>
