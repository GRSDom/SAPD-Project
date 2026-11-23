# Questionario finale della beta (bozza)

Bozza da adattare. Va messo in un modulo online (Google Moduli o Microsoft Forms) **anonimo**:
- niente email, nickname o nome;
- la raccolta automatica degli indirizzi email va disattivata.

Così le risposte non si collegano agli account del gioco e non serve un'altra informativa oltre a quella iniziale qui sotto. Tempo previsto: circa 5 minuti.

La tabella in fondo collega ogni domanda a ciò che misura per la relazione (usabilità, driver dell'architettura, apprendimento).

---

## Testo introduttivo del modulo

> Grazie per aver provato ArtDex! Questo questionario è **anonimo** e facoltativo: non ti chiediamo nome, email o nickname. Le risposte servono a migliorare il gioco e, in forma aggregata, alla relazione del nostro progetto universitario (Politecnico di Bari, corso *Software Architecture and Pattern Design*). Ci vogliono circa 5 minuti. Per domande: d.grasso4@studenti.poliba.it

---

## A. Chi sei

1. **Quanti anni hai?** 14–17 · 18–24 · 25–44 · 45–64 · 65 o più
2. **Che rapporto hai con Lucera?** Ci vivo · Ci ho vissuto o ci vengo spesso · La conoscevo poco · Era la prima volta
3. **Che telefono hai usato?** iPhone · Android · Altro
4. **Hai aggiunto ArtDex alla schermata Home?** Sì · No, l'ho usata dal browser · Non so
5. **Quanti luoghi hai timbrato?** Nessuno · 1–3 · 4–10 · Più di 10 · Tutti quelli del giro

## B. Il gioco

Quanto sei d'accordo? 1 = per niente, 5 = del tutto. Ogni domanda ha anche «Non so / non mi è capitato».

6. Ho capito subito cosa dovevo fare.
7. Quando ero davanti a un monumento, il timbro funzionava.
8. La mia posizione sulla mappa era corretta.
9. Quando ero senza connessione, il gioco ha continuato a funzionare e non ho perso timbri o risposte.
10. I quiz erano chiari.
11. Ho imparato cose su Lucera che non sapevo.
12. La classifica mi ha spinto a giocare di più.
13. Tornerei a un monumento per rifare il quiz della settimana.

## C. Facilità d'uso (System Usability Scale)

Le dieci affermazioni della System Usability Scale, la scala standard di usabilità (SUS), in una traduzione di lavoro. Prima di pubblicare il modulo conviene sostituirla con una traduzione italiana validata, se ne avete una nelle fonti del corso. Scala: 1 = fortemente in disaccordo, 5 = fortemente d'accordo.

14. Penso che userei volentieri questa app spesso.
15. Ho trovato l'app inutilmente complicata.
16. Ho trovato l'app facile da usare.
17. Penso che avrei bisogno dell'aiuto di una persona esperta per usarla.
18. Ho trovato le varie funzioni dell'app ben integrate.
19. Ho trovato troppe incoerenze nell'app.
20. Penso che la maggior parte delle persone imparerebbe a usarla molto in fretta.
21. Ho trovato l'app molto scomoda da usare.
22. Mi sono sentito sicuro mentre la usavo.
23. Ho dovuto imparare molte cose prima di riuscire a usarla.

**Punteggio SUS.** Per ogni persona:
- domande dispari (14, 16, 18, 20, 22): punteggio − 1;
- domande pari (15, 17, 19, 21, 23): 5 − punteggio;
- somma i dieci valori e moltiplica per 2,5.

Il risultato va da 0 a 100. Per la relazione si riportano la media e la deviazione standard dei punteggi.

## D. Problemi

24. **Hai avuto qualcuno di questi problemi?** (più risposte)
    - La posizione non arrivava o era sbagliata.
    - Ero davanti al monumento ma non potevo timbrare.
    - Problemi ad accedere o a registrarmi.
    - L'email per recuperare la password non è arrivata, oppure è finita nello spam.
    - Ho perso timbri o progressi.
    - L'app era lenta o si bloccava.
    - Nessun problema.
    - Altro: ____
25. **Se hai avuto un problema, dove e cosa è successo?** (risposta libera)

## E. In generale

26. **Quanto consiglieresti ArtDex a un amico?** 0–10
27. **Cosa ti è piaciuto di più?** (risposta libera)
28. **Cosa cambieresti o aggiungeresti?** (risposta libera)
29. **Ricordi una cosa su Lucera che hai scoperto giocando?** (risposta libera, facoltativa)

---

## Cosa misura ogni domanda (per la relazione)

| Domande | Cosa misura | Collegamento |
|---|---|---|
| 14–23 | Usabilità complessiva (SUS, 0–100) | Qualità percepita dell'interfaccia |
| 6 | Facilità d'ingresso (tutorial, prima schermata) | ADR 0003, tutorial |
| 7, 8, 24 (posizione, timbro) | Affidabilità della geolocalizzazione e dei geofence | Driver **geolocation event processing**, ADR 0003 |
| 9, 24 (progressi persi) | Funzionamento offline e sincronizzazione | Driver **offline-first**, ADR 0005 |
| 10, 11, 29 | Apprendimento e chiarezza dei contenuti | Obiettivo serious game |
| 12, 13 | Motivazione: classifica e quiz settimanale | ADR 0010 |
| 24 (accesso, email) | Account e recupero password | ADR 0008, 0011, 0012 |
| 1–5 | Profilo dei partecipanti, per leggere i risultati | — |
| 26 | Gradimento complessivo (stile NPS) | — |

Le risposte vanno lette insieme ai numeri del gioco: `docs/beta/metriche.sql` (timbri per luogo, giocate offline, giro completato).
