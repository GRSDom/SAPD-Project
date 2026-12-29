# Validazione {#ch:validation}

La validazione segue i livelli descritti nella Sezione {ref:sec:method-verification}, dal test unitario del nucleo alla beta con giocatori reali, e si chiude collegando le evidenze agli scenari di qualità della Sezione {ref:sec:arch-scenarios}. I livelli ricalcano la catena della qualità di ISO/IEC 9126 vista a lezione {cite:course_l03}: qualità del processo (pull request e CI), qualità interna (compilatore e lint sul confine), qualità esterna (test, test di carico, verifiche in Chrome) e qualità in uso (prova sul campo e beta); una buona qualità interna è necessaria ma non sufficiente per quella in uso. Per ogni risultato distinguiamo ciò che è stato misurato da ciò che è stato solo osservato, e dichiariamo cosa non è stato verificato.

## Test automatici {#sec:val-tests}

Alla consegna il repository contiene 208 test automatici, eseguiti dalla CI a ogni pull request insieme a formattazione, lint, controllo dei tipi e build (Tabella {ref:tab:tests}).

<figure class="table" id="tab:tests" markdown="1">
<figcaption>Test automatici per area (Vitest). I test del nucleo non usano browser, GPS né timer reali.</figcaption>

| Area | File | Test | Cosa verificano |
|---|---|---|---|
| Sincronizzazione (`sync.test.ts`) | 1 | 32 | `reconcile` (duplicati, ordine, motivi di rifiuto, orologio del server, lotti), `syncOutbox` con risposte perse, rifiuti definitivi e temporanei, `restoreProgress` (nuovo dispositivo, risposta persa, azzeramento da un altro dispositivo, idempotenza, server irraggiungibile) |
| Punteggi e classifiche (`score.test.ts`) | 1 | 19 | Equivalenza con `deriveProgress`, regola settimanale, spareggio per tempo, giocatori senza punti |
| Quiz (`quiz.test.ts`) | 1 | 17 | Sorteggio deterministico per giocatore e settimana, confine della settimana in UTC, `canAnswer`, ordine delle opzioni |
| Geofence (`geofenceWatcher`, `placeHere`, `geo`) | 3 | 22 | Un evento per transizione, nessuna uscita al primo fix, isteresi, filtro di accuratezza, cerchi sovrapposti con le coordinate reali di cattedrale e museo |
| Altro nucleo (progresso, bussola, contenuti, archivio) | 6 | 43 | Regole di timbro, filtro della bussola, coerenza dei 23 luoghi e delle 230 domande, adattatore in memoria |
| API: autenticazione | 5 | 43 | Registrazione, login, refresh e versione di sessione, Google, reset, verifica email, cancellazione con i fatti, validazione degli input |
| API: sync e classifica | 4 | 20 | Servizio di sync (concorrenza compresa), controller, classifiche, repository PostgreSQL su una sola connessione |
| API: email | 1 | 4 | Adattatore di Azure Communication Services |
| Web: client di autenticazione | 1 | 8 | Ripristino della sessione offline, rifiuto del refresh, timeout, nickname con accenti |
| **Totale** | **23** | **208** | |

</figure>

Tre caratteristiche rendono questi test una prova dei driver e non solo una rete di sicurezza.

**Iniezione di guasti.** L'adattatore finto `fakeApiClient` esegue la vera `reconcile` e può perdere la richiesta o la risposta, il classico rischio delle ritrasmissioni: il server ha elaborato i fatti ma il client non lo sa. I test verificano che dopo la ritrasmissione i punti siano gli stessi e che nessun fatto sia contato due volte (QS2).

**Concorrenza.** Un test invia due risposte simultanee alla stessa domanda per lo stesso giocatore e verifica che il server ne accetti una sola; senza il lock per giocatore il test fallisce (QS4). Un secondo test, aggiunto con la correzione della Sezione {ref:sec:val-review}, usa un pool finto con una sola connessione e fallisce se lettura e scrittura escono dalla connessione che tiene il lock.

**Determinismo.** Tempo, identificativi e casualità arrivano da porte, quindi ogni test è ripetibile: il sorteggio settimanale, il confine della settimana e i rifiuti per data nel futuro si verificano con un orologio fisso.

Il limite è altrettanto chiaro: l'interfaccia React ha pochi test automatici. È una scelta coerente con l'architettura, perché le regole non vivono nei componenti, ma significa che il comportamento visibile è verificato in Chrome e sul campo, non dalla CI.

## Vincoli statici sul confine {#sec:val-static}

Il confine esagonale è verificato a ogni pull request da due meccanismi indipendenti (Sezione {ref:sec:method-ai}): la compilazione di `game-core` senza tipi DOM e Node e le regole ESLint che vietano import di framework, globali di piattaforma, `Date.now()`, `new Date()`, `Math.random()` e `console`. Alla consegna `game-core` non importa nulla fuori da sé stesso e non viola nessuna regola. Questi vincoli sono la nostra risposta, parziale, alla lacuna G6 della rassegna: non misurano un beneficio rispetto a un'alternativa, ma rendono il confine verificabile e quindi stabile nonostante il ritmo di sviluppo e l'uso degli agenti.

## Verifiche end-to-end in Chrome {#sec:val-e2e}

I comportamenti che coinvolgono browser, service worker e più dispositivi sono stati verificati in Chrome con la posizione emulata (DevTools, *Sensors*, oppure `Emulation.setGeolocationOverride` per le verifiche automatizzate), la rete disattivata e più profili o schede. Ogni verifica è registrata nell'ADR corrispondente:

- **mappa offline** (ADR 0006): con il service worker attivo, rete spenta e pagina ricaricata, la mappa 3D di Lucera, i marcatori e i cerchi vengono disegnati dalla cache;
- **persistenza** (ADR 0005): timbro e due risposte, ricarica della pagina, timbro, risultato del quiz e punti (150) restano; l'azzeramento svuota l'archivio e sopravvive alla ricarica;
- **due dispositivi** (ADR 0005, 11 novembre): il telefono A timbra; il telefono B accede e vede il timbro, ne aggiunge un altro che A vede alla ricarica; l'azzeramento di B è rifiutato offline, funziona online e A lo segue;
- **due schede** (ADR 0005, 24 novembre): un timbro nella prima scheda compare subito nel passaporto della seconda; i casi offline (timbro in attesa, ricarica offline, conferma al ritorno della rete) passano anche con il lock attivo sulla build di produzione;
- **posizione** (ADR 0003, 11 novembre): nessuna richiesta di permesso durante il tutorial, spiegazione prima della richiesta, «Più tardi», permesso negato con causa e «Riprova», nessun indicatore di posizione prima del primo fix reale;
- **cerchi sovrapposti** (ADR 0003): davanti alla cattedrale si propone la cattedrale, dopo il timbro il museo diocesano.

## Prestazioni: test di carico {#sec:val-load}

Lo script `tools/loadtest/loadtest.mjs` simula telefoni che si registrano, ripristinano i progressi e poi, ogni 7–13 secondi, inviano un timbro o una risposta con le vere regole di `game-core`, aprendo la classifica circa una volta al minuto. Lo stack completo (nginx, API, PostgreSQL) gira in Docker con i limiti di CPU e memoria della macchina di produzione. La Tabella {ref:tab:load} riporta i risultati del 24 novembre 2026.

<figure class="table" id="tab:load" markdown="1">
<figcaption>Test di carico sul budget della VM di produzione, prima e dopo la cache della classifica e il nuovo limite generale.</figcaption>

| Scenario | Prima | Dopo |
|---|---|---|
| **Classe**: 30 giocatori su un indirizzo, 60 s + 60 s | 159 sync su 282 rifiutate (429) dal limite di 120/min per indirizzo | 0 rifiuti; sync p95 21 ms; classifica p95 58 ms; CPU dell'API al massimo 20 % |
| **Evento**: 150 giocatori, 120 s + 180 s | 0 errori; sync p95 19 ms; classifica p95 39 ms; CPU al 50 % | (non ripetuto) |
| **Stress**: 400 giocatori, 120 s + 120 s | CPU al 100 %, 1.939 timeout; classifica p50 30 s | 0 errori; sync p95 15 ms; classifica p95 7 ms; registrazione p95 283 ms; CPU all'88 % |

</figure>

Il test ha avuto due conseguenze architetturali, entrambe registrate negli ADR: il limite generale è passato da 120 a 600 richieste al minuto per indirizzo, perché una classe su un solo Wi-Fi supera il vecchio limite con le sole sincronizzazioni (ADR 0008), e la classifica è calcolata una volta e condivisa per 10 secondi (ADR 0010). È un esempio concreto del passo «valutare» del processo di qualità del corso {cite:course_l03}: una tattica (*limit rate*) tarata male per un caso d'uso reale (la classe), corretta da una misura.

Il test ha anche un limite che la revisione finale ha messo in luce: con tempi di risposta di 15–20 ms le sincronizzazioni contemporanee erano poche, e il problema del pool di connessioni descritto più avanti non si è manifestato.

## Prova sul campo a Lucera {#sec:val-field}

Il 23 novembre 2026 il gruppo ha verificato sul posto i centri dei 23 cerchi, che erano partiti da OpenStreetMap e Wikidata e in alcuni casi differivano di decine di metri dalla posizione reale del monumento. La lista di controllo per la prova (`docs/beta/field-test.it.md`) copre, luogo per luogo, a che distanza scatta il timbro, se la posizione risulta incerta nelle vie strette, la correttezza di foto e quiz, e poi il gioco in modalità aereo (timbro, avvio a freddo, quiz offline), due telefoni sullo stesso account, il reset della password e la batteria consumata.

**Risultati.** La prova è stata svolta con telefoni Android e iPhone, con Chrome e Safari. Gli esiti, osservati dal gruppo e non misurati con strumenti, sono questi.

- **Timbro.** Il timbro si attiva in tutti i luoghi provati. L'unico luogo in cui la posizione risulta imprecisa è Vico Ciacianella, noto come uno dei vicoli più stretti d'Europa: tra muri così vicini il GPS perde precisione, e l'area di 50 m si estende alle vie vicine, tanto che si riesce a timbrare il vicolo anche senza vederlo.
- **Aree sovrapposte.** Davanti alla cattedrale l'app propone la cattedrale e, dopo il timbro, il museo diocesano, senza ambiguità per il giocatore.
- **Offline.** In modalità aereo il timbro resta in attesa di invio e viene confermato al ritorno della rete; l'app si riapre anche senza connessione.
- **Due telefoni con lo stesso account.** Dopo un aggiornamento della pagina timbri e punti coincidono sui due dispositivi, come previsto dal ripristino dei progressi dal server (Sezione {ref:sec:impl-sync}).
- **Batteria.** Il consumo è apparso contenuto, ma non è stato misurato in modo sistematico. È un compromesso tra la tempestività degli eventi e l'efficienza energetica: la posizione è letta di continuo mentre l'app è aperta. La letteratura propone intervalli di rilevamento variabili {cite:nakagawa_variable_2013}, una tattica di riduzione della domanda che resta uno sviluppo futuro.

Il caso di Vico Ciacianella mostra il compromesso del raggio unico: 50 m tollerano l'errore del GPS nelle vie normali, ma in un vicolo così stretto bastano per timbrarlo dalla strada accanto. Il modello dei dati prevede già un raggio per ogni luogo (`geofence.radiusMeters`), quindi un'area più stretta per i vicoli è una modifica dei contenuti, non dell'architettura; resta da bilanciare con il filtro di accuratezza, perché proprio lì il GPS è meno preciso (Capitolo {ref:ch:conclusions}).

## Beta pubblica {#sec:val-beta}

Dal 23 novembre al 30 dicembre 2026 ArtDex è aperta al pubblico su <https://game.artdexapp.tech>. La beta è la parte della validazione che nessun test può sostituire: giocatori che non hanno scritto il codice, telefoni e reti reali, la città vera. È anche, nel vocabolario del corso, la valutazione della **qualità in uso** (ISO/IEC 25019) e una prima forma di **monitoraggio in esercizio**, limitata a misure aggregate lette a fine beta {cite:iso_25019_2023,course_l03}. ISO/IEC 25019 distingue tre caratteristiche: *beneficialness* (usabilità, accessibilità, idoneità), *freedom from risk* e *acceptability* (esperienza, fiducia, conformità). La beta tocca soprattutto la prima e la terza: l'adozione e il gioco prolungato, e la fiducia nel timbro che il questionario chiede.

**Organizzazione.** I partecipanti arrivano tramite una locandina con QR code (`docs/beta/locandina/`) e il passaparola. La registrazione richiede di avere almeno 14 anni e di accettare l'informativa, che indica anche la data di cancellazione dei dati della beta. I problemi si segnalano dal profilo («Segnala un problema»), con un questionario finale anonimo o con un messaggio; ogni segnalazione diventa una issue GitHub con un modulo dedicato (bug bloccante, bug, estetico, opinione) da cui vengono rimossi email, nomi e coordinate. Una correzione approvata è in produzione entro una decina di minuti, grazie al rilascio di tipo pull.

**Misure.** Le misure sono solo aggregate e si ottengono con un account di sola lettura sul database (`docs/beta/metriche.sql`): partecipanti e registrazioni per settimana, giocatori attivi e ritorni in giorni diversi, timbri per luogo, distribuzione dei luoghi timbrati per giocatore, **quota di azioni arrivate al server più di due minuti dopo essere state compiute** (cioè giocate offline, misurate dalla differenza tra la data del dispositivo e quella di ricezione), ritardo al 90° percentile, risposte ai quiz per domanda, attività per giorno e ora. Il questionario anonimo (`docs/beta/questionario.it.md`) misura la comprensione del gioco, la percezione di timbro, posizione e funzionamento offline, l'apprendimento percepito, l'effetto della classifica e l'usabilità con la System Usability Scale.

**Risultati.** Alla chiusura della beta gli account registrati sono 10. Quattro iscritti hanno giocato con continuità, timbrando luoghi e rispondendo ai quiz; gli altri sei hanno aperto l'app ed esplorato la mappa senza timbrare nessun luogo. Il dato si legge direttamente dalla classifica globale (Tabella {ref:tab:beta}): il primo timbro di ogni luogo vale 100 punti, quindi un giocatore a 0 punti non ha timbrato nulla. Il quarto attivo è l'account con cui un membro del gruppo ha registrato il video dimostrativo durante la beta: i giocatori attivi esterni al gruppo sono tre.

<figure class="table" id="tab:beta" markdown="1">
<figcaption>Classifica globale alla chiusura della beta pubblica (dicembre 2026). Punteggio: 100 punti per il primo timbro di un luogo, 50 per la prima risposta corretta a ogni domanda (ADR 0010). Con dieci domande per luogo, un luogo vale al più 600 punti: da qui il numero minimo di luoghi timbrati.</figcaption>

| Posizione | Punti | Lettura |
|---|---|---|
| 1 | 4.500 | Almeno 8 luoghi; almeno 44 risposte corrette a domande diverse, perché i timbri dei 23 luoghi valgono al più 2.300 punti |
| 2 | 2.400 | Almeno 4 luoghi |
| 3 | 1.100 | Almeno 2 luoghi |
| 4 | 350 | 2 luoghi e 3 risposte corrette: l'account del video dimostrativo, di un membro del gruppo |
| 5–10 | 0 | Nessun timbro: app e mappa esplorate senza giocare sul posto |
| **Totale** | **8.350** | 4 giocatori attivi su 10 iscritti |

</figure>

Tre osservazioni, che con un campione di dieci persone sono indicazioni e non misure.

**Il sistema ha retto l'esercizio reale.** Per cinque settimane il gioco è rimasto disponibile su Internet, con giocatori su telefoni e reti che il gruppo non controllava, e con rilasci in produzione durante la beta. Ogni punto della Tabella {ref:tab:beta} è un fatto registrato sul telefono di un giocatore, inviato dall'outbox e accettato da `reconcile`: la catena del secondo driver ha funzionato con utenti reali, anche se la beta non permette di dire quante di queste azioni siano state compiute offline.

**Il quiz premia chi gioca a lungo.** Il primo classificato ha risposto correttamente ad almeno 44 domande diverse. Le domande si sbloccano due per luogo a settimana e solo sul posto, quindi un risultato simile richiede quasi tutti i luoghi in una settimana oppure ritorni sugli stessi luoghi in settimane diverse: in entrambi i casi è il gioco prolungato che la classifica settimanale vuole premiare (ADR 0010).

**Sei iscritti su dieci non hanno timbrato.** Il timbro richiede di trovarsi nell'area del luogo, a Lucera. Una spiegazione plausibile, non verificata, è che questi iscritti abbiano provato l'app da lontano, dopo averla ricevuta con il passaparola. Per un gioco basato sulla posizione la conversione da iscritto a giocatore dipende dalla presenza fisica più che dall'interfaccia, e un'esperienza parziale per chi è lontano (storie e mappa consultabili, quiz solo sul posto) è un possibile sviluppo.

**Cosa la beta non misura.** Con quattro giocatori attivi la quota di azioni arrivate offline, il ritardo di sincronizzazione e il punteggio SUS del questionario non avrebbero valore statistico, e non li riportiamo come risultati. Le proprietà offline (QS1, QS2) restano dimostrate dai test, dalle verifiche in Chrome e dalla prova sul campo della Sezione {ref:sec:val-field}, non dai numeri della beta.

## Revisione prima della consegna {#sec:val-review}

Prima della consegna il repository è stato rivisto da capo, con una revisione del codice indipendente affidata a un agente senza accesso alle conclusioni del resto del lavoro, e ogni segnalazione è stata verificata nel codice prima di agire. La Tabella {ref:tab:review} riporta gli esiti.

<figure class="table small" id="tab:review" markdown="1">
<figcaption>Esiti della revisione finale e loro trattamento.</figcaption>

| Segnalazione | Gravità | Trattamento |
|---|---|---|
| `PostgresFactRepository.exclusive` teneva il lock su una connessione e leggeva e scriveva su altre: con dieci sincronizzazioni contemporanee (la dimensione del pool, una classe che torna online) ogni richiesta aspettava una seconda connessione che non arrivava, e l'API si bloccava fino al riavvio | Bloccante | **Corretto**: lettura, giudizio e scrittura in una transazione sulla connessione del lock (`pg_advisory_xact_lock`); test con un pool di una connessione; emendamento all'ADR 0005 |
| Nickname con accenti mostrati come «NiccolÃ²» dopo il riavvio dell'app (payload del JWT decodificato come Latin-1) | Da correggere | **Corretto**, con un test |
| Refusi nei nomi di due luoghi visti dai giocatori | Minore | **Corretti** (gli id, salvati nei fatti, non cambiano) |
| Documenti non allineati: ADR ancora «proposti», brief con decisioni già prese, affermazione su PostGIS mai realizzata, file inutilizzati | Minore | **Corretti**; emendamento all'ADR 0002 |
| I fatti con una versione delle regole precedente sarebbero rinviati per sempre | Latente | **Documentato**: con `RULES_VERSION` = 1 non si manifesta; serve una derivazione per versione prima di cambiare le regole (Capitolo {ref:ch:conclusions}) |
| `canStamp` e la scelta del luogo più vicino sono calcolati nell'hook `useGame`; un movimento da tastiera attivo solo in sviluppo aggira la porta della posizione | Erosione (debito) | **Documentato**: da spostare in `game-core` e da riscrivere come adattatore `LocationProvider` |
| `update-profile` verifica la password con il limite generale di richieste | Da valutare | **Non cambiato durante la beta**: la stessa rotta salva tutorial e avatar e un limite stretto bloccherebbe una classe; da separare in una rotta dedicata |
| L'ADR 0008 cita una Content Security Policy non ancora configurata | Minore | **Documentato** come lavoro futuro (serve consentire Google Identity e i worker di MapLibre) |

</figure>

La prima segnalazione è la più istruttiva. Era un difetto di concorrenza introdotto proprio da una correzione di concorrenza (il lock per giocatore del 12 novembre), invisibile ai test unitari, che usano il repository in memoria, e al test di carico, che non generava abbastanza richieste contemporanee. L'ha trovato una lettura indipendente del codice. È un argomento a favore della revisione come strumento di validazione accanto ai test, e del principio delle lezioni per cui l'autovalutazione non sostituisce una validazione indipendente {cite:course_l04}.

## Esito degli scenari di qualità {#sec:val-scenarios}

<figure class="table small" id="tab:qs-outcome" markdown="1">
<figcaption>Evidenza raccolta per ogni scenario di qualità della Tabella {ref:tab:scenarios}.</figcaption>

| Scenario | Evidenza | Esito |
|---|---|---|
| QS1 Disponibilità offline | Test di outbox e ripristino; mappa e app da cache in Chrome; prove in modalità aereo sul campo con Android e iPhone; beta in esercizio per cinque settimane | Soddisfatto in laboratorio e osservato sul campo; non misurato su un campione ampio |
| QS2 Integrità sotto ritrasmissioni | Test con risposte perse e duplicati; `ON CONFLICT DO NOTHING` | Soddisfatto (test) |
| QS3 Correttezza del geofence | Test di isteresi, primo fix, accuratezza, cerchi sovrapposti; centri verificati sul posto; prova sul campo | Soddisfatto, con un'eccezione: Vico Ciacianella si timbra dalle vie vicine |
| QS4 Arbitraggio tra dispositivi | Test di concorrenza; verifica con due telefoni in Chrome e sul campo; correzione dello stallo del pool | Soddisfatto dopo la correzione |
| QS5 Adattabilità | Confine verificato da compilatore e lint; nucleo testato senza browser | Soddisfatto come proprietà strutturale; non provato con un guscio nativo reale |
| QS6 Riservatezza della posizione | I fatti non hanno coordinate; schema del database senza colonne di posizione; tile della mappa serviti dal nostro server | Soddisfatto per costruzione |
| QS7 Capacità | Test di carico: classe di 30 su un indirizzo con 0 rifiuti e p95 21 ms | Soddisfatto sul budget di produzione |
| QS8 Rilasciabilità e ripristino | Rilascio pull e rollback per tag in uso da novembre; backup notturni su Blob | Rilascio soddisfatto; ripristino dal backup scritto ma non provato |

</figure>

Due requisiti non hanno uno scenario e lo dichiariamo. L'onestà dell'interfaccia (RNF6: in attesa, confermato, rifiutato) è stata verificata nelle prove in Chrome e sul campo, ma senza una misura. La conformità a WCAG 2.2 AA (RNF8) è un obiettivo di progetto non misurato con uno strumento o un audit di accessibilità.

## Minacce alla validità {#sec:val-threats}

- **Test e realtà.** I test del nucleo provano la correttezza delle regole con adattatori finti; non provano il comportamento di un GPS reale, che è stato osservato sul campo ma non misurato in modo sistematico.
- **Campione della beta.** Dieci iscritti, quattro dei quali attivi, arrivati con la locandina e il passaparola attorno al gruppo: i numeri descrivono questa beta, non un pubblico, e la classifica è dominata dal primo giocatore (54 % dei punti). Il questionario è anonimo e volontario, quindi risponde chi è più motivato.
- **Nessun confronto.** Non abbiamo costruito un'architettura alternativa (per esempio con un CRDT o sempre online) da confrontare: i benefici dell'esagonale e della classificazione delle operazioni sono argomentati e verificati come proprietà, non misurati rispetto a un riferimento.
- **Autori e revisori.** Chi ha scritto il codice ha anche scritto molti dei test; la revisione incrociata tra agenti e persone attenua il problema ma non lo elimina, come mostra il difetto trovato solo nella revisione finale.
- **Apprendimento.** Il questionario chiede l'apprendimento *percepito*; non c'è un pre-test né un gruppo di controllo, coerentemente con la lacuna G2 della rassegna, che il progetto non pretende di colmare.
