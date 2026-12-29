# Metodologia {#ch:method}

Il metodo di lavoro ha dovuto rispondere a tre condizioni: un gruppo di due persone con tempo limitato, un corso che valuta la giustificazione delle scelte più delle funzioni, e l'uso quotidiano di agenti di programmazione AI. Ne è nato un processo iterativo e incrementale, guidato da issue e pull request, in cui ogni decisione significativa lascia una traccia scritta e ogni modifica passa da controlli automatici e da una revisione umana.

## Fasi del progetto {#sec:method-phases}

Il lavoro si è svolto dal 19 ottobre al 30 dicembre 2026, in cinque fasi. I numeri tra parentesi sono pull request del repository; la storia completa è nella cronologia di Git (121 commit su `main`, 92 issue e pull request).

<figure class="table" id="tab:phases" markdown="1">
<figcaption>Fasi del progetto e loro risultati principali.</figcaption>

| Fase | Periodo | Risultati principali | ADR |
|---|---|---|---|
| 0. Impostazione | 19–21 ott | Monorepo, CI, regole per gli agenti; rassegna della letteratura (round 1); rifinitura del perimetro; brief del ciclo di gioco | 0001–0003 |
| 1. Nucleo e driver | 21–28 ott | `game-core` con watcher dei geofence, fatti salvati su IndexedDB, mappa offline, outbox ed endpoint di sync, autenticazione | 0004–0008 |
| 2. Consolidamento | 1–12 nov | Revisione della PR #40 e unificazione delle regole di punteggio; deploy su Azure; accesso con Google; audit dell'interfaccia; ripristino dei progressi dal server; robustezza (#72, #73) | 0009–0011 |
| 3. Preparazione e apertura della beta | 13–26 nov | Contenuti di Lucera verificati sul posto (23 nov); reset della password via email; test di carico (24 nov); classifiche settimanale e globale; sincronizzazione tra schede | 0012 |
| 4. Beta pubblica e consegna | 23 nov–30 dic | Beta aperta a giocatori reali, segnalazioni tramite issue; correzioni dalla revisione finale; relazione, presentazione e demo | – |

</figure>

La sequenza non è stata pianificata a cascata: ogni fase ha prodotto un gioco funzionante, e le fasi successive hanno cambiato decisioni precedenti quando l'esperienza lo ha richiesto. Gli ADR ne conservano la traccia (Sezione {ref:sec:method-adr}).

## Flusso di lavoro con Git {#sec:method-git}

Il flusso, descritto in `docs/workflow.md` e in `AGENTS.md`, è lo stesso per persone e agenti:

1. si apre una **issue** e la si assegna, per evitare che due persone o due agenti lavorino sugli stessi file;
2. si crea un **branch** `<tipo>/<issue>-<descrizione>` da `main` aggiornato;
3. si lavora con commit piccoli in formato *Conventional Commits* (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`);
4. se il lavoro tocca una scelta architetturale si scrive o si emenda l'**ADR**;
5. si apre una **pull request** con un modello che chiede il perché, l'impatto architetturale, i test e gli strumenti AI usati;
6. la **CI** esegue formattazione, lint, controllo dei tipi, test e build di tutti i workspace, più la build delle immagini Docker e la verifica della configurazione di produzione;
7. **revisione incrociata**: il codice scritto con un agente lo rivede l'altro agente, poi lo approva l'altro membro del gruppo;
8. *squash merge* su `main`, che è protetto: vi si entra solo tramite pull request approvata.

L'ultimo passo ha anche un ruolo operativo: il server di produzione aggiorna da solo le immagini pubblicate da `main` (Sezione {ref:sec:impl-infra}), quindi **approvare una pull request equivale ad approvare un rilascio**. Nessuno, persona o agente, può distribuire codice in produzione senza la revisione dell'altro membro del gruppo.

## Decisioni documentate: gli ADR {#sec:method-adr}

Ogni scelta significativa (pattern, libreria, modello dei dati, strategia di sincronizzazione o di conflitto) ha un Architecture Decision Record in `docs/decisions/`, copiato da un modello con contesto, opzioni considerate, decisione, pattern applicati e conseguenze {cite:nygard_documenting_2011}. È la lente delle decisioni del corso resa pratica: l'architettura è l'insieme delle decisioni principali con il loro rationale {cite:taylor_foundations_2009,course_l02}.

Due regole hanno reso gli ADR utili e non decorativi:

- **Gli ADR non si riscrivono, si emendano.** Quando una decisione cambia, l'ADR riceve un emendamento datato con contesto, decisione e conseguenze. I 12 ADR hanno 42 emendamenti. L'ADR 0005 sulla sincronizzazione, per esempio, documenta come l'ipotesi iniziale «un solo dispositivo attivo per giocatore» sia caduta quando sono arrivati gli account, e cosa è cambiato di conseguenza. Ogni emendamento è una nuova decisione prescrittiva; alcuni, come quelli dopo la PR #40 e dopo il blocco del pool di connessioni (Sezione {ref:sec:val-review}), rispondono a una divergenza tra l'architettura realizzata e quella prescritta e documentano il lavoro fatto per riallinearle.
- **Ogni ADR nomina i pattern e dichiara cosa non è verificato.** Le conseguenze distinguono ciò che è stato provato (con test, in Chrome, sul campo) da ciò che è solo stimato, come l'uso della memoria della macchina di produzione prima del test di carico.

L'episodio più istruttivo è la revisione della PR #40 (`docs/review/2026-11-05-pr40-review.md`). La PR aggiungeva classifica, profilo e limite settimanale ai quiz, ed era stata scritta con un assistente conversazionale che non conosceva il repository. La revisione ha trovato un caso da manuale di **erosione architetturale** {cite:course_l02}: la regola del punteggio era scritta in tre punti (il nucleo di gioco, un componente React e una query SQL) con tre risultati diversi, il limite ai quiz viveva in un componente e leggeva un campo inesistente, una ricompensa era decisa nell'interfaccia e salvata solo in `localStorage`. La revisione ha trovato anche difetti di sicurezza gravi, riprodotti contro l'API in esecuzione: un profilo modificabile senza autenticazione e una sincronizzazione che accettava fatti per qualsiasi giocatore. La risposta è stata l'ADR 0010: un unico insieme di funzioni pure in `game-core`, usate dal dispositivo e dal server, e una guardia di autenticazione su tutte le rotte. Il caso mostra perché il confine architetturale va fatto rispettare dagli strumenti, non affidato alla memoria di chi scrive (Sezione {ref:sec:method-ai}). Nel lessico del corso, questa revisione e quella finale prima della consegna sono attività di **recupero dell'architettura**: ricostruiscono dal codice l'architettura descrittiva e la confrontano con quella prescritta, per riallinearle {cite:course_l02}.

## Rassegna della letteratura {#sec:method-sota}

La rassegna (Sezione {ref:sec:sota}) è stata condotta con stringhe di ricerca booleane su IEEE Xplore, una per filone (S1 giochi sulla posizione per i beni culturali, S2 offline-first e local-first, S3 geofencing ed eventi di posizione, S4 pattern architetturali e documentazione), con importazione in una libreria Zotero condivisa, selezione su titolo e abstract, lettura integrale e una nota per articolo con tesi, rilevanza e limiti (`docs/sota/`). Le lacune emerse (`docs/sota/gaps.md`) hanno guidato decisioni concrete: la classificazione delle operazioni di sincronizzazione (lacuna G4), l'isteresi del geofence (G9), il limite degli attraversamenti tra due rilevamenti (G8).

Una regola di progetto riguarda direttamente l'uso dell'AI: **un riferimento bibliografico esiste solo se è stato aperto (pagina dell'editore o DOI) e salvato in Zotero**; nessun riferimento si completa a memoria, e ciò che non è verificato si dichiara tale. Le note redatte da un agente sono marcate come bozze finché un membro del gruppo non le verifica. Per lo stesso motivo, nella bibliografia di questa relazione i riferimenti presi dalle slide del corso sono contrassegnati a parte.

## Sviluppo assistito da agenti AI {#sec:method-ai}

Il gruppo ha usato due agenti di programmazione: **Claude Code**, soprattutto per implementazione, refactoring su più file e debug, e **Gemini** (CLI e Code Assist), soprattutto per revisione delle pull request, test, documentazione e ricerca. La divisione non era rigida. Le lezioni 4 e 5 del corso offrono un quadro per descrivere questo processo {cite:course_l04,course_l05}; la Tabella {ref:tab:agentic} lo applica al progetto.

<figure class="table" id="tab:agentic" markdown="1">
<figcaption>Il ciclo di sviluppo agentico della lezione 5 e dei pattern della lezione 4, come è stato realizzato nel progetto.</figcaption>

| Elemento del corso | Come è realizzato nel progetto |
|---|---|
| **Obiettivo** definito da una persona | Issue scritta e assegnata da un membro del gruppo; perimetro di una issue per branch |
| **Piano ed esecuzione** | L'agente lavora sul branch con le regole di `AGENTS.md`; le scelte architetturali producono un ADR prima del codice |
| **Validazione** con criteri esterni (*Evaluator–Optimizer*) | CI su ogni PR: formattazione, lint con le regole del confine, tipi, oltre 200 test, build, immagini Docker. La revisione dell'altro agente non sostituisce i test: la lezione 4, a proposito del pattern *Reflection*, ricorda che «self-critique is not a substitute for independent validation» |
| **Supervisione umana** (*Human-in-the-Loop*) | Nessun merge senza l'approvazione dell'altro membro; `main` protetto; il merge è anche l'approvazione del rilascio |
| **Tracciabilità** | ADR con emendamenti, Conventional Commits, PR con il campo «strumenti AI usati», revisioni scritte in `docs/review/` |
| **Privilegi minimi** | Gli agenti non hanno credenziali di produzione: il server si aggiorna da sé leggendo il registro delle immagini; i segreti stanno in `.env`, fuori da Git |
| **Prompt come artefatto versionato** | `AGENTS.md`, unica fonte delle regole per tutti gli agenti (importato da `CLAUDE.md` e dalla configurazione di Gemini) e modificato solo tramite PR |

</figure>

Tre scelte meritano una motivazione.

**Le regole sono codice, non raccomandazioni.** Le lezioni avvertono che un output plausibile non è un output corretto e indicano tra le sfide dell'AI a livello di repository la coerenza semantica e la manutenibilità nel lungo periodo, che si perdono proprio con la deriva e l'erosione dell'architettura {cite:course_l05}. Per questo il confine esagonale non è affidato alla disciplina: `game-core` è compilato senza le librerie DOM e Node, quindi un riferimento a `window` o `navigator` non compila; ESLint vieta in `game-core` gli import di React, NestJS, Dexie e MapLibre, i globali del browser e di Node, `Date.now()`, `new Date()`, `Math.random()` e `console`. Queste regole funzionano come *fitness function* architetturali nel senso di Ford et al. {cite:ford_evolutionary_2022}: ogni PR, umana o generata, le esegue.

**Un contesto condiviso e versionato.** `AGENTS.md` descrive il progetto, il glossario, lo stack, il confine architetturale, le convenzioni e le regole sulla privacy e sulla letteratura. È lo stesso file per entrambi gli agenti, quindi le regole non divergono tra uno strumento e l'altro, e si modifica con una PR come qualsiasi altro codice.

**Una revisione da due prospettive.** Il codice scritto con un modello lo rivede l'altro modello, poi una persona. La PR #40, scritta con uno strumento esterno senza il contesto del repository, mostra cosa succede quando questa catena manca (Sezione {ref:sec:method-adr}); la revisione finale prima della consegna, svolta da un agente senza accesso alle conclusioni degli altri, ha trovato un difetto reale di concorrenza nel repository PostgreSQL, descritto e corretto nella Sezione {ref:sec:val-review}.

**Un agente per volta, instradato da una persona.** Nella terminologia della lezione 4 il processo è un'architettura a **singolo agente**: ogni issue è affidata a un solo agente, e la scelta tra Claude e Gemini per tipo di lavoro è un *Routing* fatto dalla persona, non da un orchestratore; un sistema multi-agente non era giustificato {cite:course_l04}. Il ripristino dopo un errore dell'agente (*recovery*, lezione 5) è il normale flusso Git: un branch per issue si corregge o si scarta prima del merge. Dei rischi di sicurezza dello sviluppo con agenti, la catena delle dipendenze è coperta dalla regola per cui ogni nuova dipendenza, anche proposta da un agente, va giustificata nella PR; le segnalazioni dei giocatori, che diventano issue, sono input non fidato e ne vengono rimossi email, nomi e coordinate prima che un agente le legga.

La letteratura letta non offre studi su gruppi che mescolano persone e agenti AI nella scrittura e revisione degli ADR (lacuna G7 della rassegna). Questo progetto è un caso, non una valutazione: lo discutiamo tra le lezioni apprese (Capitolo {ref:ch:conclusions}).

## Strategia di verifica {#sec:method-verification}

La verifica segue i livelli della lezione sui modelli di qualità: valutare con prototipi, test di carico e prove con utenti, poi monitorare in esercizio {cite:course_l03}. Nel progetto i livelli sono:

1. **test unitari del nucleo** con adattatori finti (GPS simulato, archivio in memoria, server finto che perde, duplica e riordina messaggi), deterministici perché tempo, identificativi e casualità arrivano da porte;
2. **test dell'API** con il repository in memoria e un orologio iniettato;
3. **verifiche end-to-end in Chrome**, con posizione emulata, rete disattivata e più schede o profili, documentate negli emendamenti degli ADR;
4. **test di carico** dello stack completo con i limiti di CPU e memoria della macchina di produzione;
5. **prova sul campo** a Lucera con telefoni reali, secondo una lista di controllo (`docs/beta/field-test.md`);
6. **beta pubblica** con giocatori reali, metriche aggregate dal database e un questionario anonimo.

Il Capitolo {ref:ch:validation} riporta i risultati di ciascun livello e li collega agli scenari di qualità del Capitolo {ref:ch:arch}.
