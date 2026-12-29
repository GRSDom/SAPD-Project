# Requisiti, architettura, stili architetturali e stack tecnologico {#ch:arch}

Questo capitolo è la descrizione architetturale del sistema nel senso di ISO/IEC/IEEE 42010 {cite:iso_42010_2022}: parte da stakeholder e preoccupazioni, fissa i requisiti e gli scenari di qualità che guidano l'architettura, presenta le viste e gli stili e chiude con lo stack tecnologico e il registro delle decisioni.

## Stakeholder e preoccupazioni {#sec:arch-stakeholders}

<figure class="table" id="tab:stakeholders" markdown="1">
<figcaption>Stakeholder del sistema e loro preoccupazioni principali.</figcaption>

| Stakeholder | Preoccupazioni |
|---|---|
| Giocatore (studente, residente) | Funziona mentre cammino anche senza rete? Il timbro scatta davanti al monumento? Non perdo i progressi? Dove finisce la mia posizione? |
| Docente o accompagnatore di un gruppo | Trenta ragazzi sulla stessa rete possono registrarsi e giocare insieme? Il contenuto è corretto? I minori sono tutelati? |
| Gruppo di sviluppo (due persone e agenti AI) | Si può cambiare una regola senza rompere il resto? Si può verificare senza andare a Lucera? Si lavora in parallelo senza conflitti? |
| Esercizio (lo stesso gruppo) | Un rilascio è sicuro e reversibile? I dati sopravvivono alla perdita della macchina? Il sistema sta in 1 GiB di RAM e nel credito studenti? |
| Docenti del corso | Le scelte sono giustificate, i pattern espliciti, il sistema eseguibile con Docker? |
| Città e patrimonio | I contenuti sono corretti e le immagini usate legittimamente? |

</figure>

## Requisiti funzionali {#sec:arch-fr}

La Tabella {ref:tab:fr} riporta i requisiti funzionali con il loro stato alla consegna. Gli identificativi sono usati nel resto della relazione.

<figure class="table" id="tab:fr" markdown="1">
<figcaption>Requisiti funzionali e stato alla consegna.</figcaption>

| ID | Requisito | Stato |
|---|---|---|
| RF1 | Il giocatore vede su una mappa la propria posizione, la direzione e i luoghi di Lucera | Realizzato (mappa 3D inclinata, vista 2D, bussola) |
| RF2 | Entrando nel cerchio di un luogo con una posizione abbastanza precisa, il giocatore può timbrarlo; ogni luogo si timbra una volta | Realizzato |
| RF3 | Il timbro sblocca la storia e la foto del luogo | Realizzato |
| RF4 | Presso un luogo timbrato il giocatore risponde a due domande sorteggiate per lui ogni settimana; ogni domanda vale una volta, la prima volta che è giusta | Realizzato |
| RF5 | Il passaporto mostra i timbri, il loro stato (in attesa, confermato) e i risultati dei quiz | Realizzato |
| RF6 | Completare il giro dei luoghi consegna le chiavi della città (badge) | Realizzato |
| RF7 | Classifica settimanale e globale, con la posizione del giocatore | Realizzato |
| RF8 | Account con email e password o con Google; verifica dell'email; reset della password; cancellazione dell'account e dei dati | Realizzato |
| RF9 | Progressi sincronizzati tra più dispositivi dello stesso giocatore | Realizzato |
| RF10 | Azzeramento dei progressi su richiesta | Realizzato |
| RF11 | Squadre, sfide di squadra e classifiche di squadra | Non realizzato, rimandato (Sezione {ref:sec:intro-scope}) |
| RF12 | Missioni su più luoghi | Non realizzato, rimandato |
| RF13 | Ruolo di editor dei contenuti | Non realizzato: i contenuti sono versionati nel codice |

</figure>

## Requisiti non funzionali e vincoli {#sec:arch-nfr}

Seguendo la classificazione del corso, cioè quella di Sommerville {cite:sommerville_se_2016} più i requisiti fisici {cite:course_l03}, e la regola del corso per cui un requisito senza scala, misura, obiettivo e condizioni è un desiderio {cite:course_l03}, la Tabella {ref:tab:nfr} raccoglie i requisiti non funzionali e i vincoli. I vincoli sono decisioni già prese, con zero gradi di libertà {cite:glinz_nfr_2007,course_l03}.

<figure class="table" id="tab:nfr" markdown="1">
<figcaption>Requisiti non funzionali e vincoli (prodotto, organizzativi ed esterni secondo Sommerville, più i fisici), con la caratteristica di ISO/IEC 25010:2023 corrispondente.</figcaption>

| ID | Tipo | Requisito | ISO/IEC 25010:2023 |
|---|---|---|---|
| RNF1 | Prodotto | Timbro, storia e quiz funzionano senza rete dopo la prima apertura; nessun fatto perso né contato due volte alla riconnessione | Affidabilità: *availability*, *fault tolerance*, *recoverability* |
| RNF2 | Prodotto | Una posizione con errore stimato oltre 35 m non sblocca nulla; l'ingresso in un luogo genera un solo evento anche con rumore al bordo | Idoneità funzionale: *correctness* |
| RNF3 | Prodotto | Le regole che valgono tra dispositivi sono decise dal server; il client non può sceglierle né forzarle | Sicurezza: *integrity* |
| RNF4 | Prodotto | Le regole di gioco non dipendono dalla piattaforma e si verificano senza browser | Manutenibilità: *modularity*, *testability*; Flessibilità: *adaptability* |
| RNF5 | Prodotto | Con 30 telefoni su un solo indirizzo, nessuna richiesta rifiutata e sync p95 sotto 100 ms sulla macchina di produzione | Efficienza: *capacity*, *time behaviour* |
| RNF6 | Prodotto | L'interfaccia dice sempre cosa è in attesa, cosa è confermato e cosa il server ha rifiutato | Capacità di interazione: *self-descriptiveness*, *user error protection* |
| RNF7 | Esterno (normativo) | La posizione non lascia il dispositivo e non compare nei log; età minima 14 anni; informativa e consenso; cancellazione su richiesta {cite:gdpr_2016} | Sicurezza: *confidentiality* |
| RNF8 | Prodotto | Accessibilità WCAG 2.2 AA, leggibilità all'aperto, testi in italiano semplice | Capacità di interazione: *inclusivity*, *operability* |
| V1 | Organizzativo | Applicazione web; Git e Docker obbligatori | – |
| V2 | Organizzativo | Due sviluppatori; costo nel credito Azure for Students | – |
| V3 | Fisico | Connettività intermittente; GPS del telefono rumoroso e a intervalli irregolari | – |

</figure>

Tre osservazioni completano la tabella.

**Le caratteristiche dei requisiti non funzionali.** La riservatezza della posizione (RNF7) è trasversale: tocca gli adattatori, i log, lo schema del database e la scelta di non mandare mai coordinate al server. Si è anche tradotta in requisiti funzionali, come la cancellazione dell'account e il consenso (RF8), che è il confine sfumato tra requisiti funzionali e non funzionali visto a lezione {cite:course_l03}. RNF6 e RNF8 sono invece qualitativi e non hanno una misura: è una debolezza che dichiariamo (Sezione {ref:sec:val-scenarios}).

**Safety.** La caratteristica nuova di ISO/IEC 25010:2023 (*operational constraint*, *risk identification*, *fail safe*, *hazard warning*) non è stata trattata come requisito, ed è un limite: chi gioca cammina in strada con il telefono in mano. ArtDex non ha misure dedicate, come un avviso nel tutorial a guardare la strada (*hazard warning*); è tra gli sviluppi futuri (Capitolo {ref:ch:conclusions}).

**Qualità dei dati.** I contenuti hanno requisiti di qualità dei dati nel senso di ISO/IEC 25012 {cite:course_l03}: l'*accuracy* delle coordinate (i centri delle aree, partiti da OpenStreetMap e Wikidata, sono stati verificati sul posto, Sezione {ref:sec:val-field}), la *completeness* e la *consistency* dei contenuti (un test verifica i 23 luoghi e le 230 domande), la *credibility* delle storie e la *traceability* delle foto, ciascuna con autore e licenza.

## Scenari di qualità e albero di utilità {#sec:arch-scenarios}

Gli scenari in sei parti della lezione sulla qualità {cite:course_l03,bass_practice_2021} rendono verificabili i requisiti più importanti. Ogni scenario ha una coppia (I, D): importanza per il prodotto e difficoltà per l'architettura, alta, media o bassa, come nell'albero di utilità di ATAM {cite:kazman_atam_2000}. Gli scenari (A, A) guidano il progetto; il Capitolo {ref:ch:validation} riporta per ciascuno l'evidenza raccolta.

<figure class="table small" id="tab:scenarios" markdown="1">
<figcaption>Scenari di qualità (sorgente, stimolo, ambiente, artefatto, risposta, misura) con importanza e difficoltà.</figcaption>

| ID | Qualità | Sorgente e stimolo | Ambiente | Artefatto | Risposta | Misura | (I, D) |
|---|---|---|---|---|---|---|---|
| QS1 | Disponibilità offline | Il giocatore timbra e risponde al quiz senza rete | In campo, modalità aereo, app aperta a freddo | PWA, `game-core`, IndexedDB | Il gioco continua; i fatti vanno nell'outbox e partono al ritorno della rete | 0 fatti persi o duplicati; conferma entro un minuto dal ritorno della rete | (A, A) |
| QS2 | Integrità sotto ritrasmissioni | La rete perde la risposta a una sync, il client ritrasmette | Rete instabile | Endpoint `/sync`, `reconcile` | Il server riconosce i fatti già visti | Punti identici dopo N ritrasmissioni; 0 doppioni | (A, A) |
| QS3 | Correttezza del geofence | Il GPS oscilla al bordo del cerchio o perde precisione | Vicoli stretti, telefono reale | `watchGeofences`, `canStamp` | Un solo evento di ingresso; timbro disabilitato con fix incerto, con il motivo | 0 ingressi ripetuti entro il margine di 15 m; 0 timbri con errore > 35 m | (A, A) |
| QS4 | Arbitraggio tra dispositivi | Due telefoni dello stesso giocatore rispondono alla stessa domanda | Entrambi offline, poi online insieme | `SyncService`, lock per giocatore | Il server accetta la prima risposta e rifiuta l'altra con un motivo | 1 risposta contata; nessuno stallo con richieste concorrenti | (A, A) |
| QS5 | Adattabilità della piattaforma | Il gruppo sostituisce la PWA con un guscio nativo | Sviluppo | Porte di `game-core` | Si scrivono nuovi adattatori | 0 moduli di `game-core` modificati | (A, M) |
| QS6 | Riservatezza della posizione | Un giocatore usa il gioco per un'ora | Esercizio | Tutto il sistema | Nessuna coordinata trasmessa, salvata o registrata nei log | 0 coordinate nelle richieste, nel database e nei log | (A, M) |
| QS7 | Capacità | Una classe di 30 telefoni su un Wi-Fi gioca insieme | Produzione, 1 GiB di RAM | Stack completo | Le richieste sono servite | 0 rifiuti; sync p95 < 100 ms; CPU < 50 % | (M, M) |
| QS8 | Rilasciabilità e ripristino | Un rilascio difettoso o la perdita della VM | Esercizio | Pipeline e backup | Rollback a un tag; ripristino da backup | Rollback in un comando; perdita dati ≤ 1 giorno | (M, B) |

</figure>

Gli scenari QS1–QS4 sono i due driver tradotti in termini misurabili e sono quelli che condizionano le scelte di questo capitolo. Nel progetto i due driver sono anche in tensione: QS1 chiede di scegliere la disponibilità durante una partizione di rete, QS3 e QS4 chiedono invarianti che una replica locale da sola non può garantire. La Sezione {ref:sec:arch-sync-classes} descrive come l'architettura risolve questa tensione.

Dell'ATAM {cite:kazman_atam_2000,course_l03} usiamo, oltre all'albero di utilità, i concetti di analisi. Non abbiamo svolto una valutazione completa con gli stakeholder, che per un gruppo di due persone sarebbe stata una simulazione.

- **Punti di sensibilità.** Il raggio dell'area e la soglia di accuratezza determinano QS3; la dimensione del pool di connessioni del server determinava QS4, come ha mostrato il blocco della Sezione {ref:sec:val-review}.
- **Punti di compromesso.** Raggio e accuratezza: un'area più larga tollera il GPS ma permette di timbrare un luogo senza vederlo (Vico Ciacianella, Sezione {ref:sec:val-field}), una più stretta fa il contrario. La durata dei token (15 minuti l'accesso, 7 giorni il rinnovo) bilancia sicurezza e gioco offline. Le porte del nucleo favoriscono modificabilità e testabilità al costo di un'indirezione. La lettura continua della posizione favorisce la tempestività degli eventi al costo dell'energia.
- **Rischi.** L'assenza di monitoraggio e un ripristino dal backup scritto ma mai provato (QS8).

## Viste architetturali {#sec:arch-views}

Presentiamo il sistema con i tre tipi di vista di *Views and Beyond* {cite:clements_documenting_2010}: componenti e connettori (che cosa gira e come interagisce), moduli (come è scomposto il codice) e allocazione (dove gira). Chiudiamo con gli scenari che le attraversano, il «+1» di Kruchten {cite:kruchten_41_1995}. Come chiede ISO/IEC/IEEE 42010, ogni vista risponde a preoccupazioni precise degli stakeholder della Tabella {ref:tab:stakeholders} (Tabella {ref:tab:viewpoints}).

<figure class="table" id="tab:viewpoints" markdown="1">
<figcaption>Preoccupazioni degli stakeholder e viste che le inquadrano (ISO/IEC/IEEE 42010).</figcaption>

| Preoccupazione | Stakeholder | Vista o sezione che risponde |
|---|---|---|
| Funziona senza rete? Non perdo i progressi? | Giocatore | Componenti e connettori; scenario «Timbro offline»; Sezione {ref:sec:arch-sync-classes} |
| Il timbro scatta davanti al monumento? | Giocatore | Moduli (`game-core`); Sezione {ref:sec:impl-geofence} |
| Dove finisce la mia posizione? | Giocatore, docente | Componenti e connettori: il server riceve fatti, mai posizioni (QS6) |
| Trenta ragazzi sulla stessa rete possono giocare insieme? | Docente | Allocazione; QS7 e test di carico |
| Si può cambiare una regola, o la piattaforma, senza rompere il resto? Si verifica senza andare a Lucera? | Gruppo di sviluppo | Moduli (esagonale); QS5 |
| Un rilascio è reversibile? I dati sopravvivono alla perdita della macchina? | Esercizio | Allocazione; QS8 |
| I contenuti sono corretti e le immagini usate legittimamente? | Città, docente | Qualità dei dati (Sezione {ref:sec:arch-nfr}) |

</figure>

### Vista componenti e connettori {#sec:arch-cc}

La Figura {ref:fig:containers} mostra il sistema al livello dei container di C4 {cite:brown_c4}: unità eseguibili o distribuibili separatamente, che non vanno confuse con i container Docker {cite:course_l02}.

<figure id="fig:containers">
<img src="figures/containers.svg" alt="Vista dei container" style="width:100%">
<figcaption>Vista componenti e connettori al livello dei container di C4. La PWA porta con sé il nucleo di gioco e lo stato; il server riceve fatti, mai posizioni.</figcaption>
</figure>

I componenti sono tre: la **PWA** sul telefono (interfaccia React, `game-core` e adattatori del browser, con IndexedDB e la cache del service worker), l'**API** NestJS e **PostgreSQL**. Caddy e nginx sono processi distinti ma senza logica applicativa: li trattiamo come connettore distributore. Due servizi esterni completano il quadro: Google Identity Services per l'accesso con Google e Azure Communication Services per le email.

Nella tassonomia di Mehta et al. {cite:mehta_taxonomy_2000} i connettori del sistema sono di sette tipi, e nominarli aiuta a vedere dove stanno le responsabilità:

- **adattatori** (conversione): gli adattatori del browser convertono `navigator.geolocation`, `deviceorientation`, IndexedDB e `fetch` nelle porte di `game-core`;
- **chiamata di procedura** remota: HTTPS e JSON tra PWA e API (`POST /sync`, `GET /sync`, `GET /leaderboard`, `/auth/*`), con un token JWT nell'intestazione;
- **accesso ai dati**: Dexie su IndexedDB nel client, il driver `pg` su PostgreSQL nel server;
- **evento**: le notifiche del browser (rete tornata, pagina di nuovo visibile) che avviano la sincronizzazione, le callback degli osservatori di posizione e bussola, `BroadcastChannel` tra le schede;
- **collegamento** (*linkage*): le due applicazioni legano `game-core` al momento della build, e l'API ne importa la versione compilata (ADR 0007);
- **distributore**: Caddy e nginx instradano le richieste (TLS, file statici, `/api/` verso l'API);
- **arbitro** (coordinamento): il lock consultivo per giocatore nel server, che serializza le sincronizzazioni dello stesso giocatore, e il Web Lock che fa lo stesso tra le schede di un browser. Il server che decide quali operazioni accettare è invece un componente: chiamarlo «arbitro» descrive il suo ruolo nel protocollo, non il tipo di elemento.

### Vista dei moduli {#sec:arch-modules}

Il codice è un monorepo TypeScript con tre *workspace* npm (ADR 0001): `packages/game-core`, `apps/web` e `apps/api`. La relazione d'uso è a senso unico: le due applicazioni dipendono da `game-core`, `game-core` non dipende da nulla. La Figura {ref:fig:hexagon} mostra la stessa scomposizione nella forma dell'architettura esagonale.

<figure id="fig:hexagon">
<img src="figures/hexagon.svg" alt="Vista dei moduli esagonale" style="width:100%">
<figcaption>Vista dei moduli: il nucleo di gioco con le sue porte e i tre insiemi di adattatori (browser, test, server). Le frecce tratteggiate indicano «implementa» o «importa».</figcaption>
</figure>

<figure class="table" id="tab:modules" markdown="1">
<figcaption>Dimensione dei moduli (righe di TypeScript, CSS escluso) alla consegna.</figcaption>

| Modulo | Responsabilità | Codice | Test |
|---|---|---|---|
| `packages/game-core` | Dominio, regole, sincronizzazione, contenuti, porte | 1.756 | 1.395 |
| `apps/api` | Autenticazione, endpoint di sync e classifica, persistenza, email | 2.134 | 996 |
| `apps/web` | Presentazione, adattatori del browser, mappa, service worker | 5.656 | 105 |

</figure>

Il nucleo ha quasi tante righe di test quante di codice, l'applicazione web pochissime: è la conseguenza voluta del confine. Le regole si verificano nel nucleo con adattatori finti; l'interfaccia, che per progetto non contiene regole, si verifica in Chrome e sul campo. La revisione finale ne ha trovate due finite nell'hook `useGame`: è un caso di erosione, discusso nella Sezione {ref:sec:val-review}.

### Vista di allocazione {#sec:arch-allocation}

La Figura {ref:fig:deploy} mostra dove gira il software e come ci arriva.

<figure id="fig:deploy">
<img src="figures/deployment.svg" alt="Vista di allocazione" style="width:100%">
<figcaption>Vista di allocazione: dalla pull request alla macchina di produzione. Il server tira le immagini; nessuno spinge codice sul server.</figcaption>
</figure>

Il gioco gira su una sola VM Azure nell'Unione Europea (la posizione è un dato personale e i dati restano nell'UE), con Docker Compose: lo stesso `docker-compose.yml` dello sviluppo più un overlay di produzione (ADR 0009). Le immagini sono costruite una volta dalla CI, per x86 e Arm, e pubblicate su GitHub Container Registry con l'hash del commit; un timer di systemd sulla VM le tira ogni cinque minuti. Il server non espone nulla oltre a Caddy (porte 80 e 443); il database ascolta solo sul loopback, i backup notturni vengono copiati su Azure Blob Storage.

### Scenari trasversali {#sec:arch-scenarios-cross}

Due scenari attraversano le tre viste e ne mostrano la coerenza; il loro flusso dettagliato è nel Capitolo {ref:ch:impl}.

**Timbro offline.** Il giocatore entra nel cerchio della cattedrale in modalità aereo. L'adattatore della posizione consegna il fix a `watchGeofences`, che emette `poi:entered`; `placeHere` sceglie il luogo da proporre; il giocatore timbra e `visitFact` produce un fatto immutabile salvato in IndexedDB e messo nell'outbox. L'interfaccia mostra il timbro «in attesa di invio» e i punti provvisori. Al ritorno della rete il ciclo di sincronizzazione ripristina i fatti del server, invia l'outbox, riceve un esito per fatto e uno snapshot autorevole; il timbro diventa «confermato».

**Due dispositivi.** Lo stesso giocatore usa un telefono e un portatile. Ogni dispositivo ha i fatti confermati dal server come copia e i propri come proposte nell'outbox. Se entrambi rispondono alla stessa domanda offline, il server, sotto il lock del giocatore, accetta la prima risposta che riceve e rifiuta l'altra con il motivo `quiz-locked`; il secondo dispositivo scarta il fatto rifiutato e mostra la correzione.

## Stili architetturali {#sec:arch-styles}

Gli stili sono collezioni di decisioni con compromessi noti {cite:course_l02}; il sistema ne combina diversi, ciascuno in una parte precisa (Tabella {ref:tab:styles}).

<figure class="table" id="tab:styles" markdown="1">
<figcaption>Stili architetturali usati, dove e con quali compromessi.</figcaption>

| Stile | Dove | Qualità favorite | Costo accettato |
|---|---|---|---|
| **Esagonale** (porte e adattatori) | `game-core` e i suoi adattatori | Adattabilità, testabilità, modularità | Porte da progettare in anticipo; due modi di risolvere `game-core` (sorgente e compilato, ADR 0007) |
| **Client–server** con client spesso | PWA e API | Disponibilità offline; dati centralizzati per classifiche e arbitraggio | Il server è un punto singolo di guasto per ciò che richiede la rete |
| **Offline-first / local-first** con server arbitro | Fatti sul dispositivo, server autorevole | Disponibilità durante le partizioni | Stato provvisorio che può essere corretto; l'interfaccia deve dirlo |
| **A strati** nel server | Controller, servizi, repository di NestJS | Separazione delle responsabilità, iniezione delle dipendenze | Indirezione in più |

</figure>

Alcuni elementi che si potrebbero scambiare per stili non lo sono, e conviene dirlo. I **fatti immutabili** con lo stato derivato sono un pattern (event sourcing leggero, Tabella {ref:tab:patterns}), non lo stile *event-driven*: non c'è un bus tra produttori e consumatori. **PostgreSQL** è il livello dei dati dell'API, non lo stile *repository condiviso*: nessun altro componente vi accede e i componenti non interagiscono attraverso di esso. Il **proxy inverso** (Caddy e nginx, TLS e stessa origine per PWA e API) è un connettore distributore. Tra gli altri stili visti a lezione {cite:course_l02}, la catena del geofence nel nucleo (filtro di accuratezza, macchina a stati, scelta del luogo) assomiglia a una pipeline **pipe-and-filter** in piccolo; il **peer-to-peer** tra i dispositivi di un giocatore è escluso dalla scelta del server come arbitro; l'interfaccia React non segue MVC, perché gli hook fanno da Facade sul nucleo (Sezione {ref:sec:impl-web}).

Le alternative scartate dicono quanto le scelte. **Microservizi**: per due persone e un dominio piccolo la complessità distribuita non era giustificata dai requisiti («complexity should be earned by requirements») {cite:course_l04}. **Backend-as-a-Service** (Firebase, Supabase): offre sincronizzazione offline già pronta, ma nasconde proprio l'architettura di sincronizzazione e di elaborazione degli eventi che il corso chiede di progettare (ADR 0001). **Un CRDT per tutto lo stato del giocatore**: converge senza server, ma l'unione da sola non preserva invarianti come «una risposta per domanda a settimana», e la letteratura stessa ammette che i vincoli di unicità non si esprimono con i CRDT {cite:kleppmann_conflict-free_2017} (ADR 0005). **Geofencing sul server**: avrebbe richiesto di inviare un flusso continuo di posizioni, contro il primo driver e contro la privacy (ADR 0003). È lo stesso ragionamento con cui la lezione 4 colloca l'elaborazione tra dispositivo (*edge*) e cloud: latenza, funzionamento disconnesso ed elaborazione locale dei dati, qui tutti a favore del dispositivo {cite:course_l04}.

## Disponibilità e consistenza: la classificazione delle operazioni {#sec:arch-sync-classes}

Durante una partizione di rete un sistema distribuito deve scegliere tra disponibilità e consistenza {cite:gilbert_cap_2002}. Un gioco offline-first sceglie la disponibilità, ma non per tutte le operazioni allo stesso modo. Seguendo la distinzione tra operazioni *Weak*, eseguibili localmente e unibili dopo, e *Strong*, che richiedono coordinamento {cite:kohler_consistent_2025}, abbiamo classificato ogni operazione di gioco (ADR 0005, Tabella {ref:tab:op-classes}). L'adattamento a un server centrale che fa da arbitro è nostro e richiama il server primario di Bayou {cite:terry_managing_1995}.

<figure class="table" id="tab:op-classes" markdown="1">
<figcaption>Classificazione delle operazioni di gioco e regola applicata in sincronizzazione (ADR 0005, 0010).</figcaption>

| Operazione | Classe | Regola alla sincronizzazione | Stato |
|---|---|---|---|
| Timbrare un luogo | Weak: unibile | I fatti formano un insieme che cresce soltanto; un secondo timbro dello stesso luogo è un duplicato idempotente | Realizzata |
| Rispondere a una domanda | Weak con arbitro | La domanda deve essere tra le due sorteggiate per quel giocatore in quella settimana, a luogo timbrato, non ancora risposta nella settimana; vince la prima che il server riceve | Realizzata |
| Punteggi, badge | Derivati | Calcolati dai fatti accettati con le stesse funzioni pure su client e server; mai contatori | Realizzata |
| Classifiche | Solo server | Calcolate dal server, sola lettura sul client; mostrate come possibilmente datate offline | Realizzata |
| Contenuti | Server → client | Versionati con l'app; sola lettura | Realizzata |
| Completare una missione | Strong: arbitro | Il server accetta la prima conclusione verificabile («al più una volta») | Progettata, non realizzata |
| Sfida di squadra esclusiva | Strong: arbitro | Vince la prima conclusione valida in ordine di ricezione; richiede la rete per decisione | Progettata, non realizzata |

</figure>

Il principio che rende la classificazione praticabile è che **il client registra fatti, non totali**. Ogni azione è un evento immutabile con un identificativo generato sul dispositivo, la data dell'orologio del dispositivo e la versione delle regole; i punti sono una funzione dell'insieme dei fatti accettati, quindi ritrasmissioni e duplicati non possono contare due volte. Il client mostra subito uno stato provvisorio calcolato con le stesse funzioni del server e lo sostituisce con quello autorevole dopo la sincronizzazione.

La classificazione ha anche una lettura in termini di disponibilità, che la lezione definisce come MTTF/(MTTF + MTTR) {cite:course_l03}. Le operazioni *Weak* non dipendono dal tempo di ripristino del server: il giocatore continua a giocare e l'outbox aspetta. Dal server dipendono solo il primo accesso, la classifica e le future operazioni *Strong*. Per questo una sola macchina senza ridondanza è stata una scelta accettabile; un obiettivo di servizio (SLO) e il monitoraggio che lo misuri restano da definire (Capitolo {ref:ch:conclusions}).

## Stack tecnologico {#sec:arch-stack}

<figure class="table" id="tab:stack" markdown="1">
<figcaption>Stack tecnologico, motivazione e qualità favorita.</figcaption>

| Livello | Scelta | Motivazione | ADR |
|---|---|---|---|
| Linguaggio | TypeScript 6 (strict), Node ≥ 24 | Un solo linguaggio e gli stessi tipi per eventi e payload di sync su client e server | 0001 |
| Repository | Monorepo, workspace npm | Una PR per una funzione che tocca client e server; nessuno strumento in più | 0001, 0007 |
| Client | React 19, Vite, `vite-plugin-pwa` (Workbox) | Precache dell'app e della mappa; aggiornamento automatico del service worker | 0001 |
| Archivio locale | IndexedDB tramite Dexie | Archivio strutturato per fatti e outbox, indice unico sull'id del fatto | 0001, 0005 |
| Mappa | MapLibre GL JS, tile vettoriali Protomaps in un archivio PMTiles servito dalla memoria | Mappa interamente offline (1,3 MB), 3D inclinata, nessun server di tile né chiave | 0006 |
| Server | NestJS 12 (ESM) su Express | Moduli e iniezione delle dipendenze rendono espliciti strati e porte | 0001 |
| Database | PostgreSQL 18 (immagine PostGIS) | Transazioni, lock consultivi, chiavi esterne con cancellazione a cascata | 0001, 0004 |
| Autenticazione | JWT (accesso 15 min, refresh 7 giorni), bcrypt costo 12, Google Identity | Funziona offline (il token è sul dispositivo); nessun BaaS | 0008, 0011 |
| Email | Azure Communication Services dietro la porta `Mailer` | Verifica dell'email e reset della password, dominio proprio | 0012 |
| Test | Vitest | Test veloci in Node per nucleo, API e client | – |
| Contenitori | Docker multi-stage, Compose | Stessa topologia in sviluppo, CI e produzione | 0004 |
| Esercizio | Azure VM, Caddy, GHCR, GitHub Actions | Free tier studenti, TLS automatico, rilascio di tipo pull | 0009 |

</figure>

Un solo linguaggio su client, server e nucleo e un unico repository riflettono anche la legge di Conway, per cui il sistema tende a rispecchiare la struttura di chi lo costruisce {cite:course_l01}: due persone, ciascuna con un agente, lavorano meglio su una funzione che tocca client e server con una sola pull request che coordinando due repository.

Lo stack è cambiato meno delle decisioni che contiene, con un'eccezione istruttiva. L'ADR 0001 sceglieva PostGIS per i controlli spaziali sul server (`ST_DWithin`). Le decisioni successive di fare il confronto con i geofence sul dispositivo (ADR 0003) e di non inviare mai posizioni (ADR 0005) hanno reso quei controlli inutili: il server giudica fatti («visitato il luogo X»), non coordinate. L'immagine PostGIS è rimasta perché non costa nulla e lascia aperta una verifica futura della fattibilità degli spostamenti, ma oggi nessun tipo o funzione spaziale è usato; l'ADR 0002 lo registra in un emendamento. È un esempio di come una decisione di privacy si propaghi allo stack.

## Registro delle decisioni {#sec:arch-adr}

<figure class="table small" id="tab:adr" markdown="1">
<figcaption>Le 12 decisioni architetturali, con il driver o la qualità che le motiva e i pattern che nominano. Tutte sono accettate; tra parentesi il numero di emendamenti.</figcaption>

| ADR | Decisione | Driver / qualità | Pattern nominati |
|---|---|---|---|
| 0001 | Stack TypeScript: React PWA, NestJS, PostgreSQL | Entrambi i driver; un solo linguaggio | – |
| 0002 (2) | PWA con nucleo di gioco separato da porte | Adattabilità, testabilità | Esagonale, Strategy, Outbox |
| 0003 (4) | Elaborazione degli eventi di geofence sul dispositivo | Driver 2, privacy | Macchina a stati, Observer, isteresi, policy separata |
| 0004 (1) | Topologia Docker | Vincolo Docker, rilasciabilità | Multi-stage build, reverse proxy |
| 0005 (6) | Sincronizzazione offline e gestione dei conflitti | Driver 1, integrità | Outbox, Idempotent Receiver, stato derivato dai fatti, Weak/Strong, lock |
| 0006 (4) | Mappa offline | Driver 1 | View adapter, Strategy per la sorgente dei tile |
| 0007 | `game-core` compilato per l'API; prima sync lato server | Un'unica fonte delle regole | Ports and Adapters, Repository (Strategy), Parse don't validate |
| 0008 (10) | Autenticazione JWT e bcrypt | Sicurezza, offline | Guard, token a due livelli, versione di sessione |
| 0009 (2) | Deploy su Azure con Docker | Rilasciabilità, costo | Pull-based deployment, immutable image, config dall'ambiente |
| 0010 (8) | Punteggi, tentativi ai quiz e classifiche | Coerenza delle regole | Stato derivato, shared kernel, server arbitro, Specification |
| 0011 (2) | Accesso con Google | Usabilità | Adapter per l'identità esterna |
| 0012 (3) | Reset della password via email | Sicurezza, usabilità | Porta `Mailer`, hashing dei token, risposta uniforme |

</figure>
