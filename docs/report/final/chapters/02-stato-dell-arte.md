# Stato dell'arte, background e contesto {#ch:background}

Questo capitolo ha tre parti. La prima richiama i concetti del corso che strutturano la relazione: che cos'è un'architettura, come la si descrive e come si esprimono i requisiti di qualità. La seconda descrive il contesto del progetto: la proposta, la città e gli utenti. La terza è la rassegna della letteratura, condotta all'inizio del progetto e aggiornata in due round successivi, che individua le lacune a cui il progetto risponde.

## Background: architettura, viste e qualità {#sec:bg-theory}

### Architettura come strutture e come decisioni

Il corso presenta più definizioni di architettura software {cite:course_l01,course_l02}. Per Perry e Wolf un'architettura è fatta di elementi, forma e *rationale* {cite:perry_foundations_1992}; per Bass, Clements e Kazman è l'insieme delle strutture necessarie a ragionare sul sistema, cioè elementi, relazioni e proprietà di entrambi {cite:bass_practice_2021}; per Taylor, Medvidovic e Dashofy è l'insieme delle *decisioni di progetto principali* prese sul sistema, rationale compreso {cite:taylor_foundations_2009}. Usiamo entrambe le lenti. La lente strutturale guida le viste del Capitolo {ref:ch:arch}; la lente delle decisioni guida il metodo (Capitolo {ref:ch:method}), perché ogni scelta significativa del progetto è registrata in un Architecture Decision Record nel formato di Nygard {cite:nygard_documenting_2011} con contesto, alternative e conseguenze.

Dal corso riprendiamo anche due distinzioni che si sono rivelate concrete. La prima è tra **architettura prescrittiva** (quella pensata) e **descrittiva** (quella realizzata), con i due modi in cui divergono: la *deriva* (decisioni che non violano la prescrizione ma ne riducono la chiarezza) e l'*erosione* (decisioni che la violano, come un modulo di interfaccia che interroga direttamente il database) {cite:course_l02}. Il progetto ha avuto un caso di erosione documentato, regole di punteggio scritte in tre punti diversi, ed è da lì che è nato l'ADR 0010 (Sezione {ref:sec:method-adr}). La seconda è il principio di Parnas: scomporre il sistema in moduli attorno alle decisioni che probabilmente cambieranno {cite:parnas_criteria_1972}. La piattaforma client (PWA oggi, forse nativa domani) è la decisione più instabile del progetto, ed è quella che l'architettura esagonale nasconde dietro le porte.

### Componenti, connettori e viste

Usiamo il vocabolario del corso: un **componente** è il luogo della computazione e dello stato, un **connettore** è il luogo dell'interazione, le **porte** sono i punti di interazione dei componenti e i **ruoli** quelli dei connettori {cite:course_l02}. Per i connettori seguiamo la tassonomia di Mehta et al. {cite:mehta_taxonomy_2000}: chiamata di procedura, evento, accesso ai dati, collegamento, flusso, arbitro, adattatore, distributore. Questa terminologia è utile qui perché due elementi centrali del progetto sono connettori più che componenti: l'adattatore che traduce `navigator.geolocation` nella porta `LocationProvider` e il server che fa da *arbitro* tra le azioni offline di dispositivi diversi.

Per descrivere l'architettura usiamo le viste. Lo standard ISO/IEC/IEEE 42010 separa l'architettura dalla sua descrizione e lega ogni vista a un punto di vista che inquadra le preoccupazioni di alcuni stakeholder {cite:iso_42010_2022}; il modello 4+1 di Kruchten propone le viste logica, di sviluppo, di processo e fisica tenute insieme da scenari {cite:kruchten_41_1995}; *Views and Beyond* raggruppa le viste in tre tipi, modulo, componente e connettore, allocazione {cite:clements_documenting_2010}; C4 offre quattro livelli di zoom, contesto, container, componenti e codice {cite:brown_c4}. Il Capitolo {ref:ch:arch} usa i tre tipi di *Views and Beyond*, con diagrammi ai livelli 1 e 2 di C4, e chiude con gli scenari che li attraversano, come nel «+1» di Kruchten.

### Stili, pattern architetturali e design pattern

Il corso distingue tre livelli di astrazione {cite:course_l02,buschmann_posa_1996}: lo **stile architetturale** (una collezione nominata di decisioni che vincola le decisioni specifiche e favorisce certe qualità: a strati, client–server, publish–subscribe…), il **pattern architetturale** (una soluzione parametrizzata a un problema ricorrente a livello di sistema) e il **design pattern** nel senso della *Gang of Four*, cioè oggetti e classi che collaborano per risolvere un problema di progetto in un contesto {cite:gamma_design_1994}. Il catalogo dei pattern del Capitolo {ref:ch:impl} indica per ciascuno il livello, come suggerito anche nella lezione sulle architetture AI («be explicit about the abstraction level of each pattern») {cite:course_l04}.

### Requisiti non funzionali e modelli di qualità

La lezione sui requisiti non funzionali sostiene che l'architettura è modellata dalle qualità, non dalle funzioni {cite:course_l03,bass_practice_2021}. Ne usiamo quattro strumenti:

- la classificazione di Sommerville in requisiti di **prodotto**, **organizzativi** ed **esterni** {cite:sommerville_se_2016}, utile perché alcuni vincoli del progetto sono normativi (il GDPR per i dati di posizione e l'età minima) e altri organizzativi (Docker obbligatorio, due sviluppatori);
- il **modello di qualità ISO/IEC 25010:2023**, con nove caratteristiche e quaranta sottocaratteristiche {cite:iso_25010_2023}, e il modello di qualità in uso ISO/IEC 25019:2023 {cite:iso_25019_2023}. Le sottocaratteristiche rilevanti per noi sono soprattutto *availability*, *fault tolerance* e *recoverability* (affidabilità), *modularity*, *testability* e *modifiability* (manutenibilità), *adaptability* e *replaceability* (flessibilità), *confidentiality* e *integrity* (sicurezza) e *user engagement* (capacità di interazione);
- lo **scenario di qualità in sei parti**, sorgente, stimolo, ambiente, artefatto, risposta e misura della risposta, con l'albero di utilità di ATAM per assegnare importanza e difficoltà {cite:course_l03,kazman_atam_2000};
- le **tattiche**, decisioni di progetto che influenzano la risposta di un attributo di qualità: per la disponibilità *retry* e *rollback*, per le prestazioni la cache e il controllo della domanda, per la modificabilità l'incapsulamento e l'intermediario {cite:course_l03}.

Il conflitto che domina il progetto è quello tra **disponibilità e consistenza** in presenza di partizioni di rete {cite:gilbert_cap_2002}. Un gioco che deve funzionare offline sceglie la disponibilità; il problema progettuale è stabilire quali invarianti possono aspettare la riconciliazione e quali no. È il tema della Sezione {ref:sec:arch-sync-classes}.

### Sviluppo assistito dall'intelligenza artificiale

Il progetto non contiene componenti di intelligenza artificiale: nel vocabolario delle lezioni 4 e 5 non è un sistema *AI-driven* né *AI-native* {cite:course_l04}. L'AI entra invece nel processo di sviluppo, nella prospettiva *AI for SE* {cite:course_l05}: due agenti di programmazione, Claude Code e Gemini, hanno lavorato sul repository insieme alle due persone del team. Le lezioni offrono un quadro per discuterlo: il ciclo agentico obiettivo–piano–esecuzione–validazione–feedback, con supervisione umana e tracciabilità trasversali; il principio per cui la plausibilità non è correttezza e ogni output generato richiede una validazione indipendente; la distinzione tra generare una funzione e mantenere coerente un intero repository nel tempo {cite:course_l05}. Il Capitolo {ref:ch:method} descrive come il processo del progetto ha messo in pratica questi principi.

## Contesto del progetto {#sec:bg-context}

### La proposta e i vincoli del corso

La proposta (Prof.ssa Mongiello, tutor Giovanni Mignogna e Vera Zizzo) richiede un'applicazione web, gruppi da due a quattro persone, Git e Docker obbligatori e libertà sugli altri strumenti; la proposta è un punto di partenza da rifinire. Il gruppo è composto da due persone. Il perimetro è stato rifinito in due momenti, registrati nel brief del progetto (`docs/project-brief.md`): il 21 ottobre 2026, dopo la rassegna della letteratura, su cosa deve funzionare offline, quali dati possono entrare in conflitto, dove avviene il confronto con i geofence e cosa richiede la rete; a novembre, sulla città, sui ruoli e sulle squadre (Sezione {ref:sec:intro-scope}).

### Lucera e i suoi luoghi

La città scelta è Lucera, che offre materiale storico di prima qualità in un centro pianeggiante e percorribile a piedi. La ricerca preliminare (`docs/city/lucera/`) ha misurato due fatti che hanno condizionato l'architettura. Il primo: la geometria di OpenStreetMap del centro è buona (strade ed edifici), ma la semantica dei punti di interesse è povera (musei non etichettati, chiese duplicate), quindi il gioco tiene una propria lista di luoghi invece di leggerla dalla mappa. Il secondo: l'intera area del centro in tile vettoriali pesa circa 1,3 MB, abbastanza poco da poter essere scaricata tutta e messa in cache, il che ha reso possibile una mappa interamente offline (ADR 0006).

Il gioco comprende 23 luoghi: un giro del centro (basilica di San Francesco Antonio Fasani, cattedrale, porte Troia e Foggia, teatro Garibaldi, museo civico Fiorelli, terme romane e altri) e diramazioni facoltative verso la fortezza svevo-angioina e l'anfiteatro augusteo. Ogni luogo ha un cerchio di 50 m, una storia, una foto con i crediti e dieci domande. I centri dei cerchi sono stati verificati sul posto dal team il 23 novembre 2026.

### Utenti

Il documento di prodotto (`PRODUCT.md`) individua due gruppi: **studenti in uscita didattica** (scuola superiore o università), che esplorano in gruppo con un obiettivo dato dal docente e per cui squadre e classifiche sono naturali; e **residenti e curiosi**, che giocano nel tempo libero, in più occasioni, da soli o con amici. Tutti giocano all'aperto con lo smartphone, camminando, spesso con una mano libera, alla luce del giorno, con una connessione che può mancare, essere lenta o costosa. Ne discendono requisiti che non sono solo tecnici: testi italiani semplici e coerenti (`docs/ui-copy.md`), leggibilità in pieno sole, bersagli grandi e un obiettivo di accessibilità WCAG 2.2 AA. Il gruppo scolastico introduce anche un vincolo di carico particolare: trenta telefoni che condividono un solo indirizzo IP e tornano online insieme.

## Stato dell'arte {#sec:sota}

La rassegna che segue è stata scritta a ottobre 2026 come primo prodotto del progetto ed è riportata invariata, salvo la numerazione; gli appunti di lettura di ciascun articolo sono nel repository (`docs/sota/notes/`) e i riferimenti nella libreria Zotero condivisa del gruppo. Nei capitoli successivi indichiamo come ciascuna lacuna è stata affrontata.

<!-- SOTA -->
