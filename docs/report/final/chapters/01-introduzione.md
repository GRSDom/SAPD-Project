# Introduzione {#ch:intro}

## Contesto e motivazione {#sec:intro-context}

Molti centri storici minori hanno un patrimonio ricco ma poco visitato e poco raccontato. Lucera, in provincia di Foggia, ne è un esempio: colonia latina nel 314 a.C., un anfiteatro augusteo, la colonia saracena di Federico II, la fortezza svevo-angioina, la cattedrale angioina, musei e porte urbiche, tutto in un centro che si percorre a piedi in poco più di un'ora. Il progetto parte da una domanda semplice: si può trasformare la visita della città in un gioco che premi chi ci va davvero, e che insegni qualcosa su ciò che si sta guardando?

La Proposta 3 del corso, *Location-Based Serious Game for Cultural Heritage*, chiede esattamente questo: un gioco web per dispositivi mobili in cui raggiungere fisicamente un luogo reale sblocca storie, quiz e missioni, con punti, badge e classifiche come ricompensa e con contenuti che insegnano la storia di ciascun sito. La proposta fissa anche due requisiti architetturali, che in questa relazione chiamiamo *driver*:

1. **Architettura offline-first.** Una Progressive Web App che continua a funzionare senza connessione e sincronizza i progressi con il server al ritorno della rete, gestendo i conflitti.
2. **Elaborazione di eventi di geolocalizzazione.** Le posizioni dei giocatori vengono confrontate con i *geofence* dei punti di interesse per attivare contenuti, ricompense e sfide.

Nel vocabolario del corso sono *requisiti architetturalmente significativi*: senza di essi l'architettura sarebbe molto diversa {cite:course_l03}. Un gioco sempre online potrebbe essere un'applicazione web a tre livelli come tante. Il fatto che il giocatore cammini in vicoli con segnale debole, spesso con un piano dati limitato o all'interno di gruppi scolastici su una sola rete, sposta invece il baricentro del sistema dal server al dispositivo, e con esso i problemi difficili: dove vive lo stato, chi decide se un'azione è valida, cosa succede quando due dispositivi dello stesso giocatore non sono d'accordo.

## Obiettivi {#sec:intro-goals}

Il corso valuta l'architettura e la sua giustificazione più del numero di funzioni. Abbiamo quindi fissato obiettivi in quest'ordine:

- **O1. Giocabilità senza rete.** Timbrare un luogo, leggerne la storia e rispondere al quiz devono funzionare offline, con la mappa e le foto già sul telefono, senza perdere né duplicare nulla al ritorno della rete.
- **O2. Eventi di geofence affidabili con un GPS rumoroso.** Un ingresso nel cerchio di un luogo deve produrre un solo evento, una posizione imprecisa non deve sbloccare nulla e due luoghi vicini non devono confondersi.
- **O3. Un server arbitro, non un contatore.** Le regole che devono valere tra dispositivi (una domanda a settimana, un timbro per luogo, la classifica) le decide il server, con le stesse funzioni che il client usa per mostrare subito uno stato provvisorio.
- **O4. Un nucleo indipendente dalla piattaforma.** Le regole di gioco non devono dipendere dalla PWA, perché un guscio nativo (Capacitor, React Native) potrebbe sostituirla (in ISO/IEC 25010, *adaptability*); devono essere verificabili senza browser né GPS.
- **O5. Privacy per progetto.** La posizione è un dato personale: non deve lasciare il dispositivo, né comparire in un log.
- **O6. Un sistema vero, in esercizio.** Docker e Git sono obbligatori nel corso; abbiamo voluto anche portare il gioco su Internet, con HTTPS, backup e una beta con giocatori reali, per verificare le scelte fuori dal laboratorio.

## Contributi {#sec:intro-contrib}

Il risultato è **ArtDex**, in esercizio su <https://game.artdexapp.tech>, con 23 luoghi di Lucera, una storia e dieci domande ciascuno. I contributi che rivendichiamo, e che il resto della relazione argomenta, sono:

1. un'**architettura esagonale** in cui il nucleo di gioco (`packages/game-core`) è TypeScript puro e parla con l'esterno solo tramite porte (`LocationProvider`, `LocalStore`, `ApiClient`, `Clock`, `IdGenerator`), con il confine fatto rispettare da compilatore e linter;
2. un **elaboratore di eventi di geofence** sul dispositivo, a macchina a stati per luogo, con soglia di accuratezza, isteresi in uscita e una politica separata per i cerchi sovrapposti;
3. un **protocollo di sincronizzazione** basato su fatti immutabili, outbox locale e ricevitore idempotente, con una classificazione esplicita delle operazioni di gioco in *unibili offline* e *arbitrate dal server*, ispirata al vocabolario Weak/Strong della letteratura {cite:kohler_consistent_2025} e adattata a un gioco;
4. la **documentazione delle decisioni** in 12 ADR con emendamenti datati, che conservano la storia dell'architettura e i ripensamenti, scritti da due persone insieme ad agenti di programmazione AI;
5. una **validazione a più livelli**: test con adattatori finti che perdono, duplicano e riordinano messaggi, un test di carico sul budget della macchina di produzione, un sopralluogo a Lucera e una beta pubblica.

Non rivendichiamo effetti sull'apprendimento dei giocatori, né una valutazione comparativa dei pattern: il perimetro di queste affermazioni è discusso nel Capitolo {ref:ch:validation}.

## Perimetro rispetto alla proposta {#sec:intro-scope}

La proposta cita anche missioni su più luoghi, badge e classifiche di squadra. Dopo la rassegna della letteratura (Capitolo {ref:ch:background}) e un primo ciclo di sviluppo abbiamo ristretto il perimetro, come la proposta stessa consente («il gruppo deve rifinire il perimetro e giustificare le scelte»):

- **realizzati:** timbro del luogo (presenza fisica nel geofence), storia, quiz settimanale con due domande sorteggiate per luogo, passaporto dei timbri, un badge (le *chiavi della città*, al completamento del giro), classifica settimanale e globale, account, gioco offline con sincronizzazione;
- **non realizzati e rimandati:** squadre, sfide di squadra e missioni su più luoghi. Il progetto della sincronizzazione li ha già classificati come operazioni *Strong*, che richiedono il server come arbitro (Sezione {ref:sec:arch-sync-classes}), quindi aggiungerli non cambia l'architettura; abbiamo preferito consolidare il ciclo principale e portarlo a giocatori veri.

## Struttura del documento {#sec:intro-structure}

Il Capitolo {ref:ch:background} richiama i concetti del corso che usiamo, descrive il contesto (la proposta, la città, gli utenti) e riporta lo stato dell'arte con le lacune che il progetto affronta. Il Capitolo {ref:ch:method} descrive il metodo di lavoro: processo, decisioni documentate e sviluppo assistito da agenti AI. Il Capitolo {ref:ch:arch} raccoglie requisiti, scenari di qualità, viste architetturali, stili e stack tecnologico. Il Capitolo {ref:ch:impl} scende nell'implementazione e cataloga i design pattern con il punto del codice in cui si trovano. Il Capitolo {ref:ch:validation} presenta la validazione, inclusa la beta pubblica, e il Capitolo {ref:ch:conclusions} chiude con i risultati, le lezioni apprese e gli sviluppi futuri.

Il codice e la storia del lavoro sono nel repository <https://github.com/GRSDom/SAPD-Project>; l'Appendice {ref:app:repo} spiega come eseguire il sistema.
