# Field test in Lucera: checklist

What to check on site with real phones and real GPS, the part of the beta that cannot be tested from a desk. The Italian version, [field-test.it.md](field-test.it.md), is the one to fill in on site. Report the results in the repository or to the team.

Site: **https://game.artdexapp.tech**

## Before leaving

- [ ] Charge the phone and note the **battery at the start**.
- [ ] Note the phone model, the OS version and the browser.
- [ ] Install the app:
  - Android, in Chrome: menu ⋮, then "Install app";
  - iPhone, in Safari: Share, then "Add to Home Screen".

  From then on, always open the app from its icon.
- [ ] If the app was installed earlier, close it fully and reopen it, so it takes the new version. The login page must show the **ArtDex** logo.
- [ ] After the tutorial, the screen "Per giocare serve la tua posizione" appears. Tap "Usa la mia posizione", then allow it in the browser.
- [ ] On iPhone, allow the compass when it asks.
- [ ] Wait for **"ArtDex è pronta anche senza connessione"** before trying airplane mode: it appears once, when the app, the map and the photos are stored on the phone (with PR #62). Before it, the app may not open offline.

> **Other people:** until PR #60 (privacy notice and consent) is merged and completed with the contact address and the deletion date, test **with your own account only**.

## Place by place

For each of the 16 places, in loop order, record four things:

- **Does the stamp trigger?** At what distance from the monument does the bottom sheet offer "Timbra il luogo"? The circle is 50 m around the point on the map.
- **Is the position uncertain?** The sheet says so when the GPS error exceeds 35 m, which happens in narrow streets.
- **Photo.** Is it the right place, and do the credits at the bottom of the place sheet look correct?
- **Quiz.** Are the questions right and clear? Note the id and the reason for each wrong question.

The table to fill in is in the Italian version.

**Cathedral and diocesan museum.** Their circles overlap, 26 m apart:

- standing at the cathedral, the sheet must offer the cathedral;
- after stamping it, the sheet must offer the museum.

**After the last stamp of the loop.** Once the place sheet is closed, the mayor hands over the keys of the city, with places and points. The keys stay in the passport and the profile; tapping them shows the award again.

**Photos.** Every photo with a wrong subject or doubtful credits should be retaken on site, so the app can use the team's own photos with the team's own credit.

## Offline

- **Stamp in airplane mode.** At an unstamped place:
  - stamp it;
  - the header shows "Offline · 1 da inviare";
  - the sheet says "in attesa di invio".
- **Network back.** The chip goes away within a minute and the sheet says "Timbro confermato".
- **Cold start in airplane mode.** Close the app fully and reopen it. It must start, with the map, the photos and the progress in place.
- **Quiz offline.** In airplane mode, answer the quiz of a stamped place. Turn the network back on: the points stay.
- **Logout offline.** In airplane mode, go to Profile, then "Esci dall'account". The app must ask for confirmation; tap "Resta connesso".

## Two phones, one account

- The passport and the points must match on both phones (or on a phone and a computer).
- A stamp made on the first phone must appear on the second after closing and reopening the app.

## Forgotten password

- Log out, tap "Hai dimenticato la password?" and type your email. Within a couple of minutes the email "ArtDex · reimposta la password" arrives; note whether it landed in spam.
- Open the link on the phone: "Nuova password" appears. Set one, then log in with it.
- Open the same link again: it must say the link is not valid.

## Several players (only after PR #60)

- Each player registers, accepts the notice, and follows or skips the tutorial.
- The ranking must show everyone, with points that match each player's passport.
- Note any "azione rifiutata dal server" notice: who, where and when.

## At the end

- Note the battery at the end and the duration of the walk.
- For each problem, note the time, the place and a screenshot.
- Note what the players liked and disliked.
