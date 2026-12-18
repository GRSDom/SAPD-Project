# Video demo: shooting script

The final submission needs "a video demo of the working program". This is the script for a **4–5 minute** video in Italian: what to show, in what order, and the voice-over. It is built to show the two architectural drivers working, not every screen: geofence events (scenes 3–4) and offline play with sync and conflicts (scenes 5–6). The presentation (`docs/presentation/`) explains the architecture; the video proves it runs.

Output: `demo-artdex.mp4`, H.264, 1920×1080 (or the phone's native resolution, vertical), under 200 MB, so it fits in the submission zip (`tools/submission/`).

## Before recording

**Where.** Two options, which can be mixed:

- **On site in Lucera** with the phone's screen recorder (Android: quick settings > Screen recorder; iPhone: Control Centre > Screen Recording). This is the most convincing take for scenes 3–5: the real GPS, a real monument, airplane mode for real.
- **At a desk** with Chrome on the production site, `https://game.artdexapp.tech`, the device toolbar on (DevTools > `Ctrl+Shift+M`, a phone such as Pixel 7) and the position set by hand in **DevTools > ⋮ > More tools > Sensors > Location** (see `docs/development.md`). Record the window with OBS Studio or the Windows Snipping Tool (video mode).

**Privacy, to check before every take** (location is personal data, `AGENTS.md`):

- At a desk, set the Sensors position **before** you tap «Consenti accesso alla posizione»: otherwise the map may show where you are recording from.
- Use a demo account created for the video (nickname such as `demo-sapd`), not a personal one. Do not show its email on screen; skip the profile page or blur it.
- The rankings show the nicknames of real beta players. Show them for a second or blur them in editing.
- Close other tabs, notifications and the bookmarks bar.

**Positions used below** (from `packages/game-core/src/content/lucera.ts`; each place's area has a 50 m radius):

| Point | Latitude | Longitude | Notes |
|---|---|---|---|
| Start, Via Gramsci side | 41.5094 | 15.3352 | outside every area (nearest place 73 m away) |
| Cattedrale | 41.5080667 | 15.3350518 | also within the area of the Museo Diocesano: the two areas overlap |
| On the way to Porta Troia | 41.5066 | 15.3347 | outside every area |
| Porta Troia | 41.5057421 | 15.3341524 | |

**Two devices** for scene 6: two Chrome profiles (or a phone and a computer) signed in to the same demo account.

## Scenes

Times are indicative; the voice-over is what to say, in Italian.

### 0. Title (0:00–0:08)

A still: logo, «ArtDex – demo», «Gruppo N · Software Architecture and Design Patterns · Politecnico di Bari». Use the cover of the presentation.

### 1. Opening the game (0:08–0:35)

Open `game.artdexapp.tech`, sign in to the demo account (or «Crea account»). Show the «Aggiungi a schermata Home» / install prompt in passing.

> ArtDex è una Progressive Web App: si apre dal browser e si può installare come un'app. Accediamo con un account creato per la demo.

### 2. Asking for the position (0:35–0:55)

Show the screen that explains why the game needs the position before the browser asks, then «Consenti accesso alla posizione». (Set the Sensors position to **Start** first.)

> Prima della richiesta del browser il gioco spiega perché serve la posizione. La posizione resta sul dispositivo: al server arrivano solo i fatti, come «ho timbrato la cattedrale», mai le coordinate.

### 3. Reaching a place: the geofence (0:55–1:45)

The map of Lucera with the places. Tap the cathedral: its distance. Change the Sensors position from **Start** to **Cattedrale** (on site: walk to the square). The sheet of the nearby place appears and «Timbra il luogo» becomes active. Stamp it, then show the story and the photo with its credit.

Then show the overlap: after the cathedral is stamped, the game proposes the Museo Diocesano, whose area overlaps.

> Il gioco confronta ogni lettura del GPS con le aree dei luoghi, cinquanta metri attorno a ognuno. Siamo a più di settanta metri: nessun luogo è vicino. Entriamo nell'area della cattedrale: il gioco genera un evento di ingresso e il timbro si abilita. Una lettura troppo imprecisa, oltre trentacinque metri di errore, non abilita nulla, e il giocatore vede il motivo.
>
> Qui due aree si sovrappongono, cattedrale e museo diocesano. La scelta del luogo da proporre è una politica separata: prima la cattedrale, dopo il timbro il museo.

### 4. The weekly quiz (1:45–2:15)

Open «Quiz della settimana» for the cathedral, answer the two questions (one right, one wrong if you like), show the points.

> Ogni luogo ha dieci domande; ogni settimana il gioco ne sorteggia due per giocatore, in modo deterministico: client e server calcolano lo stesso sorteggio senza scambiarsi nulla.

### 5. Playing offline (2:15–3:10)

Go offline: on the phone airplane mode; at a desk DevTools > Network > **Offline**. Reload the page: the app and the map still load. Move the position to **On the way to Porta Troia**, then to **Porta Troia**. Stamp: the sheet says «Timbro salvato sul dispositivo, in attesa di invio.» and the place is «Luogo timbrato · in attesa di invio». Answer its quiz offline.

Go back online. Within a few seconds «in attesa di invio» disappears. Open «Passaporto» and show the two stamps.

> Ora siamo senza rete, come capita nei vicoli o dentro una chiesa. Ricarichiamo: l'app e la mappa arrivano dalla cache del service worker. Timbriamo Porta Troia: il timbro è salvato sul dispositivo, in una coda di uscita, ed è segnato come in attesa di invio. Il gioco continua: rispondiamo anche al quiz.
>
> Torna la rete. La coda parte da sola: il server riceve i fatti, li giudica con le stesse regole del client e conferma. Se la risposta del server si perdesse, il client ritrasmetterebbe, e il server riconoscerebbe i fatti già visti: niente doppioni.

### 6. Two devices, one answer (3:10–3:55)

Two Chrome profiles signed in to the demo account, both near a third place with its quiz open, for example the Museo Diocesano (stamp it on both if needed). Put **both** offline. Answer the **same** question on both, with different answers. Bring device A online first, then device B.

Device B shows «1 azione rifiutata dal server e non conteggiata». Reload both: points and quiz result are the same on both.

> Lo stesso giocatore usa due dispositivi, entrambi offline, e risponde alla stessa domanda in due modi diversi. Quando tornano online, il server fa da arbitro: vale la prima risposta che riceve. La seconda è rifiutata, con un messaggio visibile, e non conta. Dopo la sincronizzazione i due dispositivi mostrano gli stessi punti.

### 7. Ranking and passport (3:55–4:15)

«Classifica», tabs «Settimanale» and «Globale» (blur other nicknames). Then «Passaporto · Lucera».

> La classifica settimanale si azzera ogni lunedì e premia chi torna ai monumenti; quella globale conta tutto. Le calcola il server, a partire dai fatti accettati.

### 8. Behind the scenes (4:15–4:45, optional)

A terminal at the repository root running `npm test` (the summary lines with the test counts), then on GitHub a merged pull request with its green checks, and the list of ADRs in `docs/decisions/`.

> Le regole che abbiamo visto stanno in un nucleo TypeScript senza dipendenze dalla piattaforma, provato da test automatici con un GPS simulato e un server finto che perde le risposte. Ogni modifica passa da una pull request con i controlli della CI, e ogni scelta architetturale è registrata in un ADR.

### 9. Closing (4:45–4:55)

A still: `game.artdexapp.tech`, `github.com/GRSDom/SAPD-Project`, the QR code (last slide of the presentation).

## Editing checklist

- [ ] No real position of the person recording, no email, other players' nicknames blurred.
- [ ] The voice-over matches what is on screen; cut the waits (GPS, network).
- [ ] Captions for the button names, in case the audio is played muted.
- [ ] Exported as MP4 (H.264, AAC), under 200 MB, length 4–5 minutes.
- [ ] Watched once end to end before it goes into the zip.
