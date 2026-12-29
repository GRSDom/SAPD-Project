# Domande probabili e risposte

Preparazione alla discussione dopo la presentazione. Le domande vengono da una revisione indipendente che ha confrontato le cinque lezioni del corso con la relazione e le slide (29 dicembre 2026). Ogni risposta rimanda alla sezione della relazione in cui è sviluppata; i numeri di sezione sono quelli del PDF.

## Architettura e stili

**1. L'esagonale è uno stile o un pattern? Perché non un client a strati e basta?**
Lo trattiamo come stile, perché vincola l'organizzazione dell'intero nucleo: le regole stanno al centro, la piattaforma fuori, dietro le porte (4.6). Un client a strati avrebbe comunque messo la piattaforma in basso e le regole sopra, ma lasciando che le regole dipendano da essa: l'esagonale inverte la dipendenza, ed è ciò che rende il nucleo verificabile senza browser e riusabile dal server (Parnas: si nasconde la decisione più instabile, cioè la piattaforma, 2.1).

**2. Il server è un componente o un connettore?**
Un componente: calcola (`reconcile`) e possiede stato (PostgreSQL). Il connettore arbitro è il lock per giocatore che serializza le sue sincronizzazioni, più il Web Lock tra le schede. Caddy e nginx, senza logica applicativa, sono un connettore distributore (2.1, 4.5.1).

**3. Che differenza c'è tra una porta esagonale e una porta del modello componenti e connettori?**
Le porte esagonali (`LocationProvider`, `LocalStore`…) sono interfacce *richieste* dal nucleo, le dipendenze esplicite dal contesto che per Szyperski definiscono un componente; gli adattatori le *forniscono*. Le porte del modello C&C sono i punti di interazione di un componente con i connettori (2.1).

**4. Quali tipi di connettore usate?**
Sette su otto della tassonomia di Mehta: chiamata di procedura (HTTPS/JSON), evento (rete tornata, posizione, `BroadcastChannel`), accesso ai dati (Dexie, `pg`), collegamento (l'API importa `game-core` compilato), arbitro (lock), adattatore (adattatori del browser), distributore (Caddy, nginx). Non usiamo il flusso (*stream*) (4.5.1).

**5. Perché questo pattern è architetturale e quello un design pattern?**
Regola pratica del corso: una decisione costosa da invertire e che tocca molte parti è architetturale. Outbox, Idempotent Receiver e la classificazione Weak/Strong cambiano il protocollo tra client e server; la Strategy di `placeHere` sta in una funzione (2.1, 5.9). La macchina a stati del geofence è un idioma (una funzione pura con stato per luogo), non il pattern State dei GoF.

**6. Perché non microservizi, Firebase o un CRDT?**
Microservizi: complessità distribuita non giustificata dai requisiti per due persone («complexity should be earned»). Firebase: nasconde proprio la sincronizzazione che il corso chiede di progettare. CRDT: convergono, ma non preservano invarianti come «una risposta per domanda a settimana» (4.6).

**7. Perché il geofencing sul telefono e non sul server?**
Il server avrebbe bisogno di un flusso continuo di posizioni: contro il gioco offline e contro la privacy. È lo stesso criterio della lezione 4 per collocare l'elaborazione tra *edge* e cloud: latenza, funzionamento disconnesso, dati trattati localmente (4.6, ADR 0003).

## Qualità e requisiti

**8. Quali caratteristiche di ISO/IEC 25010:2023 guidano il progetto? Perché *adaptability* e non *replaceability*?**
Affidabilità (availability, fault tolerance, recoverability), sicurezza (integrity, confidentiality), manutenibilità (modularity, testability), flessibilità (adaptability), capacità di interazione. *Replaceability* è la capacità di un prodotto di sostituirne un altro; portare il nucleo sotto un guscio nativo è *adaptability* a un altro ambiente (2.1, Tabella 4.3).

**9. E la safety, caratteristica nuova della 2023?**
Non l'abbiamo trattata come requisito, ed è un limite dichiarato: chi gioca cammina in strada. La misura più semplice è un avviso nel tutorial e sulla mappa (*hazard warning*), tra gli sviluppi futuri (4.3, 7.4).

**10. Avete fatto un ATAM?**
Non una valutazione completa con gli stakeholder: per due persone sarebbe stata una simulazione. Ne usiamo l'albero di utilità (I, D) e i concetti di analisi: punti di sensibilità (raggio e accuratezza per QS3, pool di connessioni per QS4), punti di compromesso (raggio contro precisione, come a Vico Ciacianella; durata dei token tra sicurezza e gioco offline; indirezione delle porte; energia del GPS), rischi (monitoraggio assente, ripristino non provato) (4.4).

**11. «Weak» significa sempre disponibile, ma una risposta può essere rifiutata. È davvero Weak?**
Si esegue offline e si unisce dopo, quindi è Weak; ha però un arbitro, perché l'invariante «una risposta per domanda a settimana» la decide il server alla prima ricezione. Il giocatore vede il rifiuto con il motivo (4.7).

**12. Dov'è la transazione nel Transactional Outbox?**
Il fatto è insieme lo stato (da cui si derivano timbri e punti) e il messaggio da inviare: una sola scrittura in IndexedDB registra entrambi, quindi l'atomicità che il pattern chiede è data da quella scrittura (5.4).

**13. Disponibilità del server, monitoraggio, MTTR?**
Le operazioni Weak non dipendono dal tempo di ripristino del server: si gioca e l'outbox aspetta. Dal server dipendono il primo accesso, la classifica e le future operazioni Strong; per questo una sola VM è stata accettabile. SLO e monitoraggio con allarmi mancano e sono dichiarati come limite (4.7, 7.3).

**14. Consumo di batteria del GPS?**
Non misurato: la prova sul campo lo ha osservato contenuto. È un compromesso tra tempestività degli eventi ed efficienza energetica; la tattica della letteratura è un intervallo di rilevamento variabile (Nakagawa et al.), sviluppo futuro (6.5).

**15. Il server accetta «ho visitato il luogo X» senza prova della posizione: l'integrità è reale?**
L'integrità garantita è quella tra dispositivi e contro le ritrasmissioni: il client non può scegliere le regole né contare due volte. Lo spoofing del GPS è fuori perimetro per scelta; il controllo di plausibilità degli spostamenti, che usa solo le coordinate dei luoghi e le date dei fatti, è tra gli sviluppi futuri (7.3, 7.4).

## Erosione, validazione e AI

**16. `canStamp` è nell'hook `useGame`: non è erosione?**
Sì, e lo diciamo (5.7, 6.7, 7.2). I vincoli automatici controllano che il nucleo non dipenda dalla piattaforma, non che le regole stiano nel nucleo; spostarle e aggiungere una fitness function nella direzione opposta è il primo debito da chiudere.

**17. Come avete validato? Cosa dice la beta?**
I livelli ricalcano la catena di ISO 9126: processo (PR e CI), qualità interna (compilatore e lint), esterna (208 test, carico, Chrome), in uso (prova sul campo, beta). La beta: 10 iscritti, 4 attivi; troppo pochi per misure come la quota offline o il SUS, e lo dichiariamo (6).

**18. Accessibilità (RNF8)?**
WCAG 2.2 AA è un obiettivo di progetto non misurato con uno strumento o un audit: lo dichiariamo (6.8).

**19. Come avete governato gli agenti AI?**
Architettura a singolo agente per issue, Routing tra Claude e Gemini fatto dalla persona, Human-in-the-Loop sul merge, tracciabilità (ADR, Conventional Commits, PR), privilegi minimi (nessuna credenziale di produzione), prompt versionato (`AGENTS.md`), validazione esterna (CI e revisione indipendente, perché l'autocritica non sostituisce la validazione) (3.5).

**20. Da dove vengono i pattern che non sono nelle slide del corso?**
Le fonti originali non sono nella bibliografia, perché la regola del progetto ammette solo riferimenti aperti e salvati in Zotero. A voce: l'esagonale è di Alistair Cockburn; Idempotent Receiver viene dal catalogo *Enterprise Integration Patterns* (Hohpe e Woolf); Transactional Outbox dal catalogo dei pattern per microservizi di Chris Richardson; Shared Kernel e Specification dal *Domain-Driven Design* di Eric Evans. **Da verificare prima di citarli per iscritto.**
