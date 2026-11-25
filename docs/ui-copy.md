# UI copy

How the texts of the app are written: labels, messages, emails and API errors a player can see. The app is in Italian. These rules come from the copy review of 2026-11-25: the texts had drifted into a playful, first-person tone and used different words for the same thing.

## Tone

- Plain and professional, like a mainstream consumer app. No exclamation marks, no emoji in text, no cheering ("con successo", "Straordinario!", "Buona fortuna!").
- The player is addressed with *tu*.
- The system does not speak in the first person. Use an impersonal form: «Caricamento della classifica…», «Ricerca della posizione…», «Impossibile caricare la classifica». Not «Carico…», «Cerco…», «Non riesco…».
- One idea per sentence. Error messages say what happened, then what to do: «Link non valido o scaduto. Richiedine uno nuovo.»
- Confirmations are short: «Dati salvati.», «Avatar aggiornato.».
- Ellipsis is the single character `…`, never three dots.
- Buttons are short verbs: «Accedi», «Crea account», «Invia link», «Salva», «Annulla», «Elimina definitivamente».

The mayor's dialogues (tutorial, keys of the city) speak in his voice, in the first person, with the same plain tone.

## Glossary

Use these words, and only these, for these things.

| Use | Not | Notes |
|---|---|---|
| dispositivo | telefono | the app also runs on tablets and computers |
| percorso (del centro storico) | giro | the loop of places that earns the keys of the city |
| giocatore, giocatori | esploratore, esploratori | «Esploratore» stays only as the name of an avatar |
| luogo, luoghi | monumento (in counts and labels) | «monumenti» is fine in prose about history |
| timbro, timbrare | sbloccare, conquistare | the game's mechanic: the passport stamp |
| area del luogo, entro N m | cerchio | the geofence; the map draws it as a circle |
| risposta corretta / errata | esatta, azzeccata | |
| classifica settimanale / globale | di sempre, del mese | ADR 0010, amendment 2026-11-25 |
| si azzera | riparte | for the weekly ranking |
| accedi, accesso | entra, login | «Torna all'accesso» |
| crea un account, registrati | crea un profilo | |
| reimposta la password | recupera, scegli la nuova password | |
| invia link | mandami il link | |
| sessione scaduta | token non valido | for API errors the player can see |
| in attesa di invio | da sincronizzare | an action saved on the device, not yet on the server |
| posizione imprecisa | posizione incerta, poco precisa | |
| Campo obbligatorio mancante: … | … è obbligatorio | API validation |

## Where the texts are

- App: `apps/web/src` (components, `app/useTutorial.ts`, `ui/stampHelp.ts`, `ui/PrivacyNotice.tsx`).
- API errors shown to the player: `apps/api/src/auth`, `apps/api/src/leaderboard`.
- Emails: `apps/api/src/mail/messages.ts`.
- Docs that quote a label (`docs/beta/field-test*.md`, `docs/development*.md`, `README.md`) are updated together with it.
- A change to the privacy notice gets a new `PRIVACY_VERSION`.
