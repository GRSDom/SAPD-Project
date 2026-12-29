# Conclusioni e sviluppi futuri {#ch:conclusions}

## Risultati rispetto agli obiettivi {#sec:conc-results}

ArtDex realizza il ciclo di gioco della proposta, cioè luogo raggiunto, timbro, storia, quiz e classifica, ed è in esercizio con giocatori reali. Rispetto agli obiettivi dell'introduzione:

- **O1, gioco senza rete.** Raggiunto con un client che porta con sé regole, contenuti, mappa e stato, e registra le azioni come fatti in un outbox locale. Ritrasmissioni e duplicati sono innocui per costruzione, e i test con un server finto che perde le risposte lo verificano.
- **O2, eventi di geofence affidabili.** Raggiunto con una macchina a stati per luogo, filtro di accuratezza, isteresi e una politica separata per i cerchi sovrapposti, verificati con test, con i centri controllati sul posto e con una prova sul campo su Android e iPhone. L'eccezione è Vico Ciacianella, che si timbra dalle vie vicine.
- **O3, un server arbitro.** Raggiunto con la stessa funzione `reconcile` su client e server, la classificazione delle operazioni in unibili e arbitrate e un lock per giocatore, ora su una sola connessione.
- **O4, un nucleo indipendente dalla piattaforma.** Raggiunto come proprietà strutturale verificata da compilatore e linter; non è stato provato con un guscio nativo.
- **O5, privacy per progetto.** Raggiunto: le coordinate non lasciano il telefono, il server conserva solo fatti, la mappa non chiede nulla a server di terze parti.
- **O6, un sistema vero.** Raggiunto: HTTPS, rilascio di tipo pull, backup, test di carico, beta pubblica.

Il contributo principale, rispetto allo stato dell'arte, è avere trattato in un'unica architettura documentata il progresso offline con i suoi conflitti e gli eventi di geofence con un GPS rumoroso, due aspetti che la letteratura letta tratta separatamente o non tratta (Sezione {ref:sec:sota}). La gestione dei conflitti specifica per l'applicazione non è nuova, come mostra Bayou {cite:terry_managing_1995}; ciò che il progetto aggiunge è il suo adattamento a un gioco basato sulla posizione, con la classificazione esplicita delle operazioni e la derivazione dello stato dai fatti.

## Lezioni apprese {#sec:conc-lessons}

**Le decisioni cambiano, e conviene che il cambiamento sia scritto.** I 42 emendamenti degli ADR mostrano un'architettura che si è mossa: la modalità demo con un percorso simulato è stata tolta, l'ipotesi «un dispositivo per giocatore» è caduta con gli account, la classifica mensile è diventata settimanale e globale, PostGIS è rimasto senza funzioni spaziali da usare. In nessun caso il confine esagonale ha dovuto cambiare forma: le modifiche sono rimaste negli adattatori, nelle regole del nucleo o nell'interfaccia. Il confine non è però rimasto intatto ovunque: la regola del timbro e la scelta del luogo più vicino sono finite nell'hook `useGame`, un'erosione verso l'interfaccia che i vincoli automatici non intercettano, perché controllano che il nucleo non dipenda dalla piattaforma e non che le regole stiano nel nucleo. Che il confine sia sopravvissuto a tanti cambiamenti è la prova più concreta del suo valore, più di qualsiasi argomento a priori.

**L'erosione arriva dal codice scritto senza contesto.** La PR #40, scritta con uno strumento AI che non conosceva il repository, ha messo la stessa regola in tre posti con tre risultati diversi e ha aperto difetti di sicurezza. La cura non è stata una raccomandazione in più, ma una regola strutturale: un unico insieme di funzioni pure, usato da client e server, e vincoli automatici sul confine. Le regole che contano devono essere codice eseguito a ogni modifica, cioè *fitness function* {cite:ford_evolutionary_2022}.

**I difetti di concorrenza sfuggono ai test che non generano concorrenza.** Il blocco del pool di connessioni è stato introdotto da una correzione di concorrenza ed è sfuggito sia ai test unitari sia al test di carico. L'ha trovato una lettura indipendente. Per un sistema che ha l'arbitraggio tra dispositivi tra i suoi requisiti principali, la revisione del codice che tocca i lock va trattata come un passo di validazione a sé.

**Gli agenti AI amplificano il processo che trovano.** Con un contesto condiviso (`AGENTS.md`), regole verificate dalla CI, ADR da leggere e una persona che approva ogni merge, gli agenti hanno permesso a due persone di costruire e mettere in esercizio un sistema completo in dieci settimane. Senza quel contesto lo stesso strumento ha prodotto erosione. Il caso conferma le indicazioni del corso: supervisione umana, tracciabilità, privilegi minimi e validazione indipendente non sono accessori dell'uso dell'AI, ma ciò che ne rende affidabile il risultato {cite:course_l05,anthropic_agents}. Resta una domanda aperta, segnalata anche dalla rassegna (lacuna G7): una giustificazione scritta in modo fluente da un agente rischia di sembrare più verificata di quanto sia, e la regola che un riferimento esiste solo se è stato aperto e salvato è stata necessaria proprio per questo.

**Dire la verità nell'interfaccia è un requisito architetturale.** Uno stato provvisorio che il server può correggere è accettabile solo se il giocatore lo vede come tale. I timbri «in attesa», i motivi dei rifiuti, la posizione «incerta ±N m» sono la parte visibile della scelta di privilegiare la disponibilità.

## Limiti {#sec:conc-limits}

- Squadre, sfide di squadra e missioni su più luoghi non sono realizzate (Sezione {ref:sec:intro-scope}).
- Un attraversamento del cerchio avvenuto tra due fix non viene rilevato (lacuna G8 della rassegna). Con cerchi di 50 m e fix ogni pochi secondi a passo d'uomo è raro, ma è un limite dichiarato.
- Una PWA non legge la posizione a schermo spento e non usa il geofencing del sistema operativo.
- La beta ha avuto 10 iscritti e 4 giocatori attivi: abbastanza per mettere il sistema in esercizio con utenti reali, non per misurare sul campo il gioco offline, l'usabilità o l'apprendimento.
- Le regole si fidano dell'orologio del dispositivo entro un margine (dieci minuti nel futuro, una settimana nel passato per le risposte); lo spoofing del GPS è fuori dal perimetro, come deciso all'inizio.
- I fatti registrati con una versione delle regole precedente non sono ancora gestiti: finché le regole non cambiano il problema non si manifesta.
- Il ripristino dal backup è documentato ma non provato; manca un monitoraggio con allarmi e un obiettivo di servizio.
- La *safety* di chi gioca camminando in strada non è stata trattata come requisito.

## Sviluppi futuri {#sec:conc-future}

1. **Squadre e missioni.** Le operazioni sono già classificate come *Strong* (Tabella {ref:tab:op-classes}): una missione si conclude al più una volta e una sfida esclusiva la vince la prima conclusione valida ricevuta dal server. Servono nuovi tipi di fatto, la loro regola in `reconcile` e una vista di squadra che non esponga chi ha visitato cosa e quando.
2. **Guscio nativo.** Un'app Capacitor o React Native con adattatori per la posizione in background e il geofencing del sistema operativo, senza toccare `game-core`: è la verifica sperimentale di QS5.
3. **Versioni delle regole.** Una derivazione per versione, in modo che un fatto registrato con le regole vecchie si giudichi con quelle, prima di cambiare `RULES_VERSION`.
4. **Attraversamenti tra fix e soglie.** Controllare il segmento tra due fix consecutivi; usare un raggio per luogo, già previsto dal modello dei dati, più stretto nei vicoli come Vico Ciacianella; tarare accuratezza e isteresi su misure raccolte sul campo.
5. **Plausibilità degli spostamenti.** Rifiutare due timbri incompatibili con il tempo trascorso, usando solo le coordinate note dei luoghi e le date dei fatti, senza posizioni dei giocatori: è l'unico uso previsto di PostGIS.
6. **Ruolo di editor.** Un'interfaccia per creare luoghi, storie e quiz, oggi versionati nel codice. È l'argomento di Bass per cui un'architettura è un'astrazione trasferibile {cite:bass_practice_2021}: lo stesso nucleo, con altri contenuti, servirebbe un'altra città, e permetterebbe di estendere il gioco ad altre città.
7. **Esercizio.** Content Security Policy, un obiettivo di servizio con monitoraggio e allarmi, prova periodica del ripristino dal backup, migrazioni dello schema con uno strumento dedicato.
8. **Il confine nell'altra direzione.** Spostare `canStamp` e la scelta del luogo in `game-core` e aggiungere una *fitness function* che lo mantenga, per esempio vietando nell'app web gli import delle funzioni di dominio di basso livello.
9. **Safety.** Un avviso nel tutorial e nella mappa a guardare la strada mentre ci si sposta (*hazard warning*).
10. **Valutazione dell'apprendimento.** Con una scuola, un pre-test e un post-test e un gruppo di controllo: è la lacuna G2 della rassegna, fuori dal perimetro di un corso di architettura ma naturale per un serious game.
