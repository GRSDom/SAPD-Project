# Implementazione e design pattern {#ch:impl}

Questo capitolo scende dalle viste al codice. Per ogni parte indichiamo i file, il comportamento e i pattern, nominati al loro livello di astrazione: stile, pattern architetturale, design pattern o idioma {cite:course_l02,course_l04}. La Sezione {ref:sec:impl-catalog} li raccoglie in un catalogo.

## Organizzazione del codice {#sec:impl-layout}

```text
packages/game-core/src/
  ports/index.ts        LocationProvider, HeadingProvider, LocalStore, ApiClient, Clock, IdGenerator
  domain/               geo, location, poi, geofenceWatcher, placeHere, heading,
                        progress (fatti), quiz, score, sync (reconcile, syncOutbox, restoreProgress)
  content/              lucera.ts (23 luoghi e geofence), luceraContent.ts (storie, foto, quiz)
  testing/              memoryLocalStore, fakeApiClient (adattatori finti, esportati per i test)
apps/web/src/
  adapters/             browserLocation, browserHeading, dexieStore, httpApiClient, browserIds
  game/                 useGame (stato di gioco), useSync (ciclo di sincronizzazione), storeName
  map/                  MapView (MapLibre), offlineTiles (PMTiles in memoria), style
  ui/  auth/  app/      componenti React, autenticazione, hook di presentazione
apps/api/src/
  auth/                 controller, servizio, guardia JWT, repository utenti, Google, validazione
  sync/                 controller, SyncService, porta FactRepository e adattatori PostgreSQL e memoria
  leaderboard/          LeaderboardService e controller
  mail/                 porta Mailer: Azure Communication Services, console
  rate-limits.ts, db/, health.controller.ts, main.ts
```

## Il nucleo: dominio e porte {#sec:impl-core}

Il nucleo è TypeScript puro. Il suo `tsconfig.json` include solo la libreria `ES2023`, senza tipi DOM né Node, quindi un riferimento a `window`, `navigator` o `process` non compila; ESLint aggiunge i divieti che il compilatore non vede (Sezione {ref:sec:method-ai}). Le porte sono interfacce TypeScript; questa è quella della posizione:

```ts
export interface LocationFix extends Position {
  readonly accuracyMeters?: number;   // coords.accuracy del browser
  readonly heading?: number;
}
export interface LocationProvider {
  watch(onFix: (fix: LocationFix) => void,
        onError?: (reason: LocationErrorReason) => void): () => void;
}
```

L'elemento centrale del dominio è il **fatto**, un evento immutabile che dice cosa ha fatto il giocatore, mai dove si trovava:

```ts
export type ProgressFact =
  | { type: "poi:visited";   id: string; poiId: string; at: string; rulesVersion: number }
  | { type: "quiz:answered"; id: string; poiId: string; questionId: string;
      choice: number;        at: string; rulesVersion: number };
```

L'identificativo viene dalla porta `IdGenerator` (un UUID generato con `crypto` nel browser), la data dalla porta `Clock`, la versione delle regole da una costante. Punti, timbri e risultati dei quiz non sono memorizzati da nessuna parte: `deriveProgress(facts, content)` li calcola come una *fold* sui fatti. È l'idea dell'*event sourcing* ridotta all'essenziale: lo stato è una funzione della storia, e la storia contiene solo fatti accettati.

## Elaborazione degli eventi di geofence {#sec:impl-geofence}

Il caso d'uso `watchGeofences(pois, locationProvider, clock, onEvent, options)` (`domain/geofenceWatcher.ts`, ADR 0003) trasforma il flusso grezzo di posizioni in eventi di dominio `poi:entered` e `poi:exited`. È una **macchina a stati per luogo** (Figura {ref:fig:geofence}): lo stato di ogni luogo è *mai visto*, *dentro* o *fuori*, e un evento è emesso solo su una transizione.

<figure id="fig:geofence">
<img src="figures/geofence-states.svg" alt="Macchina a stati del geofence" style="width:100%">
<figcaption>Macchina a stati di un luogo in <code>watchGeofences</code>. L'isteresi (si entra a r, si esce a r + 15 m) e il filtro di accuratezza eliminano gli eventi spuri dovuti al rumore del GPS.</figcaption>
</figure>

Tre regole rendono la macchina robusta al GPS reale, tutte nate dall'esperienza e registrate negli emendamenti dell'ADR 0003:

- **Soppressione del primo fix.** Un giocatore che apre l'app fuori da un luogo non riceve un'«uscita» sintetica: la transizione *mai visto → fuori* non emette nulla.
- **Filtro di accuratezza.** Un fix con errore stimato superiore a 35 m (`DEFAULT_MAX_ACCURACY_METERS`) viene mostrato sulla mappa con il suo cerchio d'errore, ma non fa entrare, uscire né timbrare. L'interfaccia dice «Posizione incerta ±N m» e spiega perché il timbro è disabilitato.
- **Isteresi.** Si entra a 50 m dal centro e si esce solo oltre 65 m (`DEFAULT_EXIT_MARGIN_METERS` = 15), così il rumore al bordo non fa oscillare lo stato. La letteratura non dà valori per pedoni con smartphone (lacuna G9 della rassegna), quindi i due numeri sono valori iniziali da tarare sul campo, ed è dichiarato.

La decisione di *quale* luogo proporre è separata dalla sorgente degli eventi. La cattedrale e il museo diocesano distano circa 26 m e i loro cerchi si sovrappongono: la funzione pura `placeHere(inside, position, stamped)` propone prima un luogo non ancora timbrato, poi il più vicino. È una **policy** (una *Strategy* nel senso della Gang of Four {cite:gamma_design_1994}) intercambiabile senza toccare il watcher. Allo stesso modo `canStamp` applica la regola del timbro, che è più severa della macchina a stati: richiede un fix preciso *dentro* il cerchio (non nella fascia di isteresi) e un segnale non perso. Se il GPS segnala un timeout dopo un fix, l'interfaccia considera quel fix incerto finché non ne arriva uno nuovo.

Il watcher è un **Observer**: si iscrive alla porta della posizione e restituisce una funzione idempotente per annullare l'iscrizione. Il React hook `useGame` lo crea e lo distrugge con il ciclo di vita della schermata. La posizione non esce mai da questo flusso: non è salvata, non è inviata, non è registrata nei log.

## Sincronizzazione offline {#sec:impl-sync}

La Figura {ref:fig:sync} segue un timbro dal momento in cui è fatto offline a quello in cui il server lo conferma.

<figure id="fig:sync">
<img src="figures/sync-sequence.svg" alt="Sequenza di sincronizzazione" style="width:100%">
<figcaption>Sequenza di sincronizzazione: timbro offline, ripristino dei fatti del server, invio dell'outbox e arbitraggio sotto il lock del giocatore.</figcaption>
</figure>

### Outbox sul client

Ogni nuovo fatto è aggiunto subito all'archivio locale (`LocalStore.appendFact`), che l'adattatore Dexie implementa su IndexedDB con un indice unico sull'id: un fatto già presente è ignorato, quindi anche lato client una ripetizione è innocua. I fatti non ancora confermati formano l'**outbox** (pattern *Transactional Outbox*, qui sul dispositivo): `loadPending` li restituisce nell'ordine in cui sono stati registrati, con un numero di sequenza. Nel pattern originale la transazione rende atomici la modifica dello stato e il messaggio da inviare; qui le due cose coincidono, perché il fatto è insieme lo stato (da cui si derivano timbri e punti) e il messaggio, e una sola scrittura in IndexedDB le registra entrambe. Ogni account ha il proprio database IndexedDB, così due giocatori sullo stesso telefono non mescolano i fatti.

Il caso d'uso `syncOutbox(store, api, playerId)` invia fino a 100 fatti alla volta e, per ogni esito ricevuto, conferma il fatto (`markSynced`), lo scarta se il rifiuto è definitivo (`discard`) o lo lascia nell'outbox se il rifiuto può passare più tardi: un orologio del telefono avanti rispetto al server (`future-time`) o una versione delle regole diversa dopo un rilascio fatto mentre il giocatore era offline (`unsupported-rules-version`). Questa distinzione è stata introdotta dopo aver scoperto che un rilascio poteva cancellare i timbri di chi era offline (ADR 0005, emendamento del 12 novembre).

Il ciclo di sincronizzazione (`useSync`) vive nell'app web perché timer ed eventi del browser sono codice di piattaforma. Parte all'avvio, dopo ogni nuovo fatto, al ritorno della rete, quando la pagina torna visibile e periodicamente; dopo un errore aspetta sempre di più (2, 4, 8 secondi… fino a 5 minuti: *retry con backoff esponenziale*), e ogni richiesta rinuncia dopo 20 secondi (*timeout*), così una rete che non risponde, per esempio dietro un captive portal, non blocca il ciclo.

### Ricevitore idempotente e arbitro sul server

Il server riceve `POST /sync` con `{ playerId, events: [{ seq, fact }] }`. Il corpo non è fidato: `parseSyncRequest` (in `game-core`) ne controlla la forma, scarta i campi sconosciuti e limita la dimensione (*parse, don't validate*); il controller rifiuta con 403 un corpo il cui `playerId` non coincide con il soggetto del token. Poi la funzione pura `reconcile` giudica ogni fatto, nell'ordine del dispositivo, rispetto ai fatti già accettati per quel giocatore:

```ts
export function reconcile(playerId: string, held: readonly ProgressFact[],
    events: readonly OutboxEntry[], content: ReadonlyMap<string, PoiContent>,
    nowMs: number): Reconciliation   // un esito per fatto + i fatti da salvare
```

Gli esiti sono `accepted`, `duplicate` (stesso id, o secondo timbro dello stesso luogo) o `rejected` con un motivo leggibile: luogo o domanda sconosciuti, scelta non valida, data non valida o nel futuro rispetto all'orologio del server, risposta prima del timbro, domanda non sorteggiata o già risposta nella settimana, risposta di una settimana troppo vecchia. Poiché ogni fatto è giudicato solo sui fatti accettati prima di lui, l'esito non dipende da come il client ha diviso i lotti. Questo è il pattern **Idempotent Receiver**: ritrasmettere è sempre sicuro, e il client può ritentare senza coordinarsi con nessuno.

La **stessa funzione** gira sul client nei test (`fakeApiClient` la esegue per simulare il server, perdendo a piacere richieste o risposte) e sul server in produzione. Il server la importa da `game-core` compilato (ADR 0007): le regole sono scritte e verificate una volta sola, un **shared kernel** nel senso del Domain-Driven Design.

Due sincronizzazioni dello stesso giocatore in contemporanea (due telefoni, due schede) verrebbero giudicate entrambe sugli stessi fatti vecchi, e una domanda potrebbe essere accettata due volte. Il server le serializza con un lock consultivo di PostgreSQL per giocatore: lettura, giudizio e scrittura avvengono in una sola transazione, sulla connessione che tiene il lock (`pg_advisory_xact_lock`). La revisione prima della consegna ha trovato che la versione precedente teneva il lock su una connessione e leggeva e scriveva su un'altra, con il rischio di esaurire il pool sotto carico; la correzione è descritta nella Sezione {ref:sec:val-review}. Sul dispositivo lo stesso problema esiste tra schede del browser: `useSync` prende un Web Lock per giocatore (`navigator.locks`), così cicli e azzeramenti di schede diverse non si sovrappongono, e un `BroadcastChannel` avvisa le altre schede quando un fatto viene registrato.

### Ripristino e azzeramento

La sincronizzazione va in entrambe le direzioni. `restoreProgress` scarica i fatti che il server ha accettato (`GET /sync`) e rende i fatti confermati del dispositivo una copia di quelli del server, lasciando nell'outbox le proposte non ancora giudicate. Ripeterlo non cambia nulla, e se il server non risponde non cambia nulla. È lo schema della **replica ottimistica con server arbitro**: il dispositivo replica lo stato autorevole e propone operazioni; non deve mai fondere due totali. L'azzeramento cancella prima la copia del server e poi quella del dispositivo, così un azzeramento offline non viene annullato dal ripristino successivo.

## Regole di gioco: punteggi, quiz, classifiche {#sec:impl-rules}

**Punteggi.** Un timbro vale 100 punti la prima volta, una domanda 50 la prima volta che è giusta. `scoreSince`, `weeklyScore` e `periodScore` (`domain/score.ts`) applicano le regole del totale e della classifica settimanale; il profilo, il passaporto, il banner della classifica e la classifica del server usano le stesse funzioni, quindi concordano per costruzione (ADR 0010).

**Quiz settimanale.** Ogni settimana ogni giocatore riceve due domande per luogo tra le dieci disponibili. Il sorteggio è una funzione pura degli input: un hash FNV-1a di giocatore, luogo e settimana inizializza un generatore Mulberry32 che guida un rimescolamento di Fisher–Yates. Telefono e server ottengono le stesse domande senza scambiarsi nulla e senza memorizzare il sorteggio. Anche l'ordine delle opzioni è rimescolato per giocatore, perché nei contenuti la risposta giusta era spesso la prima. La regola «la domanda è tra quelle sorteggiate per te questa settimana e non l'hai ancora risposta» è un predicato riusabile, `canAnswer`, che il client usa per mostrare il quiz e il server per giudicare la risposta: un esempio del pattern **Specification**. La settimana inizia il lunedì alle 00:00 UTC, sul client e sul server, per evitare che i due giudichino una risposta in settimane diverse.

**Classifiche.** `GET /leaderboard?period=weekly|global` carica i fatti, calcola i punteggi con `periodScore` e ordina con `rankPlayers`: a parità di punti è davanti chi li ha raggiunti per primo. La classifica è calcolata una volta e condivisa per 10 secondi: le richieste che arrivano nel frattempo attendono lo stesso calcolo, e un calcolo fallito non viene conservato (una *cache* con *single flight*, tattica di prestazione {cite:course_l03}). La classifica pubblica non contiene mai l'id di un giocatore, solo il nickname e l'avatar.

## Il server NestJS {#sec:impl-api}

NestJS organizza il server in **moduli** (`AuthModule`, `FactsModule`, il modulo della classifica) con **iniezione delle dipendenze**: i servizi ricevono le porte tramite token (`FACT_REPOSITORY`, `MAILER`, `SYNC_CLOCK`) e una *factory* sceglie l'adattatore all'avvio. `FactRepository` ha due adattatori, PostgreSQL e memoria (pattern **Repository** con **Strategy**), così i test del servizio di sincronizzazione girano senza database e con un orologio fisso. La porta `Mailer` ha un adattatore per Azure Communication Services e uno che stampa l'email sulla console in sviluppo.

La **guardia** `JwtAuthGuard` verifica il token di accesso (solo HS256, segreti distinti per accesso e refresh) e mette l'identità nella richiesta; l'identità viene sempre dal soggetto del token, mai dal corpo. È la risposta strutturale al difetto P0-1 della revisione della PR #40. Nel vocabolario delle tattiche del corso {cite:course_l03}, la sicurezza del server sta quasi tutta nella categoria *resist*: la guardia autentica e autorizza (*authenticate*, *authorise*), TLS e bcrypt cifrano (*encrypt*); la versione di sessione è una tattica *react* (*revoke*). I limiti per indirizzo sono la tattica *limit rate*, che il corso elenca tra le prestazioni e che qui serve anche contro i tentativi di indovinare le password. Mancano le tattiche *detect* e *recover* (un registro di audit), coerentemente con l'assenza di monitoraggio. Il resto della sicurezza è nell'ADR 0008 e nei suoi dieci emendamenti: password con bcrypt (costo 12), token di reset e di verifica salvati come hash e validi una volta, risposta uniforme alla richiesta di reset (nessuna enumerazione degli account), una versione di sessione che invalida i refresh token degli altri dispositivi al cambio password, limiti per indirizzo (600 richieste al minuto in generale, 40 al minuto per login e registrazione, 20 ogni 15 minuti per le operazioni sensibili) tarati sul test di carico, input limitati e verificati in tempo lineare, un filtro dei nickname offensivi. Tutte le query SQL sono parametrizzate. La cancellazione dell'account cancella i fatti con una chiave esterna `ON DELETE CASCADE`, e una sincronizzazione tardiva di un account cancellato viene respinta.

## Il client web {#sec:impl-web}

Nell'app web gli hook `useGame` e `useSync` sono lo strato applicativo: collegano gli adattatori alle porte, chiamano i casi d'uso di `game-core` e espongono lo stato ai componenti. Per i componenti fanno da **Facade** sul nucleo: un componente chiede `canStamp(poiId)` o `quizFor(poiId)` e mostra il risultato, senza conoscere le regole. La Facade però non è vuota: `canStamp` e la scelta del luogo più vicino sono calcolati nell'hook invece che in `game-core`. È un'erosione del confine nella direzione che i vincoli automatici non controllano (verificano che il nucleo non dipenda dalla piattaforma, non che le regole stiano nel nucleo), segnalata dalla revisione finale (Sezione {ref:sec:val-review}).

**Offline.** `vite-plugin-pwa` genera un service worker Workbox che mette in *precache* l'app, la mappa e le foto (42 file, circa 5 MB). La mappa è un estratto Protomaps del centro di Lucera in un unico archivio PMTiles di 1,3 MB, scaricato una volta e servito dalla memoria a MapLibre tramite una sorgente personalizzata (`MemorySource`): evita le richieste HTTP a intervalli di byte, a cui un service worker di precache non risponde (ADR 0006). Lo stile è generato nel codice senza etichette né icone, così non servono font o sprite in più offline. L'app avvisa una volta sola quando è pronta offline («ArtDex è disponibile anche offline»).

**Onestà dell'interfaccia.** Il passaporto distingue i timbri in attesa da quelli confermati, l'intestazione mostra «Offline · N da inviare», un fatto rifiutato produce un avviso con il motivo. La posizione viene chiesta solo dopo una schermata che spiega perché serve e che resta sul telefono; se il permesso è negato, l'interfaccia lo dice e indica come rimediare, invece di cercare il segnale all'infinito (ADR 0003, emendamento dell'11 novembre).

## Infrastruttura e rilascio {#sec:impl-infra}

Le immagini Docker sono **multi-stage**: lo stadio di build compila `game-core` e poi l'API o la PWA, lo stadio finale contiene solo il necessario per l'esecuzione (dipendenze di produzione per l'API, nginx con i file statici per il web) e gira come utente non privilegiato. Ogni servizio ha un controllo di salute; l'API parte solo quando il database è sano. La CI costruisce le immagini per x86 e Arm a ogni push su `main` e le pubblica con l'hash del commit (**immagine immutabile**, costruita una volta e identica ovunque).

Il rilascio è di tipo **pull**: un timer di systemd sulla VM esegue ogni cinque minuti `deploy/auto-update.sh`, che tira le immagini `latest`, riavvia ciò che è cambiato e aspetta il controllo di salute dell'API. Il server non espone nulla per ricevere comandi di rilascio e legge il registro con un token di sola lettura; `deploy.sh <tag>` fissa un commit per un rollback. Le alternative considerate nell'ADR 0009, un job SSH da GitHub o un runner sulla VM, avrebbero aperto la porta 22 a indirizzi variabili o permesso a un workflow di eseguire codice sul server prima della revisione. La configurazione arriva dall'ambiente (`.env.prod`, mai nel repository), Caddy ottiene e rinnova il certificato TLS e aggiunge gli header di sicurezza, tra cui una `Permissions-Policy` che limita posizione e sensori all'origine del gioco. Un servizio di backup esegue `pg_dump` ogni notte e conserva 14 giorni; un cron copia ogni dump su Azure Blob Storage con un token di sola scrittura.

## Catalogo dei pattern {#sec:impl-catalog}

La Tabella {ref:tab:patterns} raccoglie i pattern con il loro livello, il punto del codice e la qualità o la tattica che servono {cite:course_l03}. Il livello segue la regola pratica del corso {cite:course_l01}: Outbox, Idempotent Receiver e la classificazione Weak/Strong cambiano il protocollo tra client e server e sarebbero costosi da invertire, quindi sono architetturali; la Strategy di `placeHere` è locale a una funzione ed è un design pattern.

<figure class="table small" id="tab:patterns" markdown="1">
<figcaption>Catalogo dei pattern usati. Livello: S = stile, A = pattern architetturale o di sistemi distribuiti, C = connettore, D = design pattern, I = idioma o pratica.</figcaption>

| Pattern | Liv. | Dove | Problema risolto / qualità |
|---|---|---|---|
| Porte e adattatori (esagonale) | S | `game-core/ports`, `apps/web/adapters`, `FactRepository`, `Mailer` | Adattabilità della piattaforma, testabilità senza browser; tattica *encapsulate* e *intermediary* |
| Client–server, a strati | S | PWA/API; controller–servizio–repository | Separazione delle responsabilità |
| Proxy inverso (distributore) | C | Caddy e nginx | Punto di ingresso unico, TLS, stessa origine per PWA e API |
| Stato derivato dai fatti (event sourcing leggero) | A | `progress.ts`, `score.ts` | Nessun contatore da fondere; ritrasmissioni innocue; un calcolo per molte viste |
| Transactional Outbox (sul dispositivo) | A | `LocalStore.loadPending`, `syncOutbox` | Disaccoppia il momento dell'azione da quello della consegna |
| Idempotent Receiver | A | `reconcile`, `ON CONFLICT DO NOTHING` | Ritrasmissioni sicure (QS2) |
| Server arbitro, operazioni Weak/Strong | A | `reconcile`, `canAnswer` | Invarianti tra dispositivi durante le partizioni (QS4) |
| Replica ottimistica con stato autorevole | A | `restoreProgress`, `replaceConfirmed` | Più dispositivi, ripristino dopo la perdita dei dati locali |
| Shared kernel | A | `game-core` compilato e importato dall'API | Una sola implementazione delle regole |
| Retry con backoff esponenziale, timeout | A | `retryDelayMs`, `REQUEST_TIMEOUT_MS` | Tattiche di disponibilità *retry* |
| Mutua esclusione (lock consultivo, Web Locks) | A | `PostgresFactRepository.exclusive`, `useSync` | Serializzare le sync dello stesso giocatore |
| Publish–subscribe tra schede | A | `BroadcastChannel` in `useGame` | Coerenza tra schede dello stesso browser |
| Cache con single flight | I | `LeaderboardService` | Tattica di prestazione *cache*, realizzata con un idioma; carico della classifica |
| Pull-based deployment, immagine immutabile, config dall'ambiente | A | `auto-update.sh`, GHCR, `.env.prod` | Rilascio sicuro e reversibile; superficie d'attacco minima |
| Multi-stage build | I | `apps/*/Dockerfile` | Immagini piccole senza strumenti di build |
| Adapter (GoF) | D | `browserLocation`, `dexieLocalStore`, `httpApiClient`, `acsMailer` | Convertire un'API esterna nella porta attesa |
| Strategy (GoF) | D | `placeHere`, scelta del repository e del mailer, sorgente dei tile | Politiche intercambiabili |
| Observer (GoF) | D | `watchGeofences`, `HeadingProvider.watch` | Eventi di posizione verso i consumatori, con disiscrizione |
| Macchina a stati finiti | I | `watchGeofences` (stato per luogo, in una funzione pura; non il pattern State dei GoF) | Un evento per transizione; isteresi (QS3) |
| Facade (GoF) | D | `useGame` verso i componenti React | L'interfaccia chiama casi d'uso, non regole; l'eccezione `canStamp` è erosione (Sezione {ref:sec:impl-web}) |
| Repository | D | `FactRepository` con adattatori PostgreSQL e in memoria | Persistenza dietro una porta; servizio di sync provato senza database |
| Specification | D | `canAnswer` (interfaccia e `reconcile` sul server), `canTakeQuizHere` (interfaccia) | Una regola scritta una volta e interrogata da più chiamanti |
| Dependency Injection, Guard | D | Moduli e provider NestJS, `JwtAuthGuard` | Wiring delle porte; autenticazione trasversale |
| Parse, don't validate | I | `parseSyncRequest`, `parseFactList` | Input non fidato trasformato in tipi sicuri al confine |
| Funzione pura deterministica con seme | I | `weeklyQuestions` (FNV-1a, Mulberry32, Fisher–Yates) | Stesso sorteggio su client e server senza stato condiviso |

</figure>
