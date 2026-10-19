# Flusso di lavoro del team

## Strumenti AI

| | Mac A | Mac B |
|---|---|---|
| Claude Code | ✅ | se arriva il secondo abbonamento |
| Gemini CLI / Code Assist | ✅ | ✅ |

Tutti gli agenti leggono **[AGENTS.md](../AGENTS.md)**: le regole si modificano solo lì.
Per controllare che Gemini lo carichi: `/memory show` dentro `gemini`. Per Claude Code: `/memory`.

Divisione indicativa (non rigida, se finisce la quota si passa all'altro):

- **Claude Code** – implementazione delle feature, refactoring su più file, debug.
- **Gemini** – review delle PR, test, documentazione, analisi dell'intero repo, ricerca.
- **Review incrociata** – il codice scritto con un modello lo rivede l'altro, poi approva l'altro membro del team.

## Ciclo di un task

1. Si apre un'issue (template *Task*) e ci si assegna.
2. `git switch -c feat/<n>-<slug>` partendo da `main` aggiornato.
3. Si lavora con l'agente; commit piccoli in formato Conventional Commits.
4. Se il task comporta una scelta architetturale, si scrive l'ADR in `docs/decisions/`.
5. `git push -u origin HEAD` e si apre una PR (`Closes #<n>`).
6. Review incrociata AI + review umana, poi *squash merge* su `main`.

Due agenti in parallelo sullo stesso Mac: `git worktree add ../sapd-<slug> -b feat/<n>-<slug>` crea una seconda cartella su un altro branch.

## Regole

- Mai lavorare in due sugli stessi file contemporaneamente: è per questo che le issue vanno assegnate.
- `main` protetto su GitHub: si entra solo tramite PR.
- Mai committare `.env` o chiavi API.
