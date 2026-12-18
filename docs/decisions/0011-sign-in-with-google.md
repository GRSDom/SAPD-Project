# 0011 – Sign in with Google

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-11-11
- **Deciders:** project team

## Context

[ADR 0008](0008-authentication.md) gives every player an email and password account. A password reset goes through a security question. The ADR lists three open weaknesses:

- the reset reveals whether an email is registered;
- there is no per-account lockout;
- refresh tokens cannot be revoked.

For the beta in Lucera, testers mostly use phones that already have a Google account. Asking them for a new password and a security question is also the slowest step of the first visit.

The rest of the system must not change. The session is ours: a 15-minute access token and a 7-day refresh token. The offline behaviour, the sync and the restore of the progress ([ADR 0005](0005-offline-sync-and-conflict-handling.md)) all rest on that session.

## Options considered

1. **OAuth authorization-code flow with redirects.** It needs a client secret on the server, a callback route and state handling. The page leaves the app, and the PWA loses its place when the redirect comes back.
2. **An identity provider service (Firebase Auth, Auth0).** It would replace our session with theirs, and change the offline and sync code. It is another processor of personal data and another account to manage.
3. **Google Identity Services with an ID token (chosen).** Google's button runs in the page. It returns a signed ID token (a JWT) that the server verifies with Google's public keys. The server then issues its own tokens, exactly as after a password login.
4. **Sign in with Apple.** It is technically the same as option 3, but it needs the Apple Developer Program ($99 a year), a Services ID and a domain verification file. Apple's "offer Apple if you offer Google" rule applies to App Store apps, not to a PWA. Postponed until there is a native app.

## Decision

Option 3, next to email and password, which remain.

- **Server** (`apps/api/src/auth`):
  - `GoogleTokenVerifier` is a port, and `googleTokenVerifier` its adapter with `jose`. The adapter checks the signature against Google's published keys, the issuer, the audience (`GOOGLE_CLIENT_ID`) and the expiry, and requires `email_verified`.
  - `POST /auth/google { credential, nickname?, privacyVersion? }` (rate limit as login) handles three cases:
    - a Google account already known by its `sub` signs straight in;
    - otherwise, the player with the same verified email gets the Google account linked;
    - otherwise, the answer is `needsProfile` with a nickname suggested from the Google name. The client sends the same token again with the chosen nickname and the accepted privacy notice version, and the account is created with no password and no security question.
  - Every path ends in the same `tokensFor(player)` as a password login. The tokens now also carry `hasPassword`.
  - `GET /auth/config` gives the login page the client id. With `GOOGLE_CLIENT_ID` empty, sign-in with Google is off and the API answers 503 to `/auth/google`.
- **Data:** `players.google_sub` (unique when present), and `password_hash` becomes nullable. A passwordless account cannot log in with a password, has no password to change, and confirms its deletion by typing its email.
- **Client:**
  - `GoogleSignIn` loads Google's script only on the login page, only when a client id is configured and the device is online, and draws Google's own button.
  - `GoogleProfileForm` asks a first-time player for the nickname, which is public in the ranking, and for the privacy consent, with the same `ConsentField` as the registration.
  - The profile hides the password forms for passwordless accounts.
- **Privacy notice** (version `2026-11-11b`): it now says what Google tells us (email, name, account id, and never the password), and that only the login page loads Google's button.

**Patterns:**

- **Ports and adapters**: the token verifier, with a local key set in the tests.
- **Strategy**: password or Google credential to prove identity, followed by one token issuance.
- **Federated identity** for authentication only: the session stays ours.

## Consequences

- **Easier:** the offline and sync behaviour are unchanged, because after the sign-in the tokens are the usual ones. Players who use Google have no password to forget, and avoid the security-question reset with its weaknesses.
- **Linking by email trusts Google's `email_verified`.** Someone who controls an email verified at Google gets the account registered with that email. This is the usual behaviour of "Sign in with Google", and it is why an unverified email is refused.
- **Third party:** Google's script runs on the login page, and Google learns that the player uses ArtDex when the player signs in with it. The notice says so.
- **Setup:** an OAuth client in the Google Cloud Console (web application). Its authorised JavaScript origins must list `https://game.artdexapp.tech`, plus `http://localhost` and `http://localhost:5173` for development. No redirect URI and no secret are needed.
- **Tests:**
  - the verifier: a valid token; the wrong audience, issuer or expiry; an unverified email; a foreign key;
  - `googleSignIn`: a new player through the profile step, a known account, linking by email, an invalid token, a taken nickname, the feature off;
  - deletion of a passwordless account.
- **Not done:** revoking refresh tokens (still open from ADR 0008); unlinking Google from an account; Apple.

## Amendment 2026-11-12: linking an existing account needs its password

**Context.** The decision above linked Google to "the player with the same verified email". The email that is verified is Google's; the email of a password account was never verified by anyone. A bug hunt found the takeover:
1. someone registers an ArtDex account with another person's Gmail address and their own password, or changes their profile email to it;
2. when that person taps "Continua con Google", their Google identity is linked to the attacker's account and they play in it;
3. the attacker still logs in with the password and `GET /sync` shows the victim's stamps with dates, that is their movements.

The same route turned a stolen 15-minute access token into permanent access: change the email (no password asked), then sign in with Google.

**Decision.**
- When the Google email belongs to an account with a password and no Google link, `POST /auth/google` answers `{ needsPassword: true, email }`. The web app shows "Collega Google" (`GoogleLinkForm`): the account's password plus the privacy consent. Google is linked only if the password is right (403 otherwise), and `privacy_version` and `privacy_accepted_at` are recorded at that moment, because Google is a new way in that the notice covers.
- Changing the email of an account with a password needs that password (`currentPassword` on `update-profile`, 403 when wrong). An account that signs in with Google only keeps Google's email.
- A wrong password inside a session (change password, change email, delete account) answers 403, not 401. The client reads 401 as an expired access token and retries after a refresh, so one typo counted twice against the rate limit and could even end the session.

**Alternatives.**
- Verifying every email with a link (the email-based reset already in the tech debt) would make linking by email safe again. It needs an email provider and is still open.
- Refusing to link at all would force players who registered with a password to keep two separate accounts.

**Consequences.**
- No takeover through the email. A residual squat remains: someone can still register an address that is not theirs and block its owner from registering with it. The owner can still sign in with Google only by knowing that password, so in practice they write to the contact in the privacy notice. Email verification removes this.
- Tests: `auth.service.test.ts` covers link with and without the password, the email change with and without the password, the Google-only email, and 403 vs 401. The link form was tried in the browser with a simulated Google button.

## Amendment 2026-11-24: email verification, and Google links without a password

**Context.** The amendment of 2026-11-12 asked for the account's password before linking Google, because the email of a password account was never verified. That stopped the takeover, but:
- whoever registered someone else's address kept it: the owner could not register, and could only win it back with a reset;
- a player who forgot the password could not link Google at all.

**Decision.**
- **Verification.**
  - A password registration sends "Conferma la tua email": a link `APP_URL/?verify=<token>` that works once and for 7 days. Only the hash of the token is stored (`email_verifications`), with the address it was sent to.
  - `players.email_verified_at` records the proof. The tokens carry it (`ev`), and the profile asks to confirm, with "Mandami il link di conferma" (one email every 2 minutes at most).
  - Changing the email clears the proof and sends a new link to the new address.
  - A password reset by email also verifies the address, because the link reached that mailbox.
  - Accounts that sign in with Google are verified from the start: Google already checked the address, and existing Google accounts are marked so at the API's start.
- **Linking.** When Google's email belongs to an account, Google proves the player owns that address, so `POST /auth/google` answers `{ needsConsent, email, unverified }`. The "Collega Google" form asks only for the notice (age and consent), with no password.
  - **Verified account:** it is the same person, and Google is linked; the password keeps working.
  - **Unverified account:** whoever set the password did not prove the address was theirs. Linking clears that password and raises `session_version`, ending every session, so an address registered by someone else goes back to its owner, who keeps the account. The form tells the player.

**Consequences.**
- The squat of the 2026-11-12 amendment is closed, both by Google and by the email reset (which also ends sessions, ADR 0008).
- A player who never confirmed and then links Google loses the password way in, and can make a new password with "Hai dimenticato la password?".
- Accounts created before this change are unverified until they confirm, reset the password or link Google. The profile notice appears once their tokens carry `ev` (at the next refresh, within 15 minutes).
- Tests:
  - `auth.service.test.ts`: confirmation sent at registration; a link that works once; resend limited; reset verifies; linking a verified account keeps the password; linking an unverified one takes it over.
  - Playwright: the profile notice and its resend; the link confirming the email ("Email confermata: grazie!", token removed from the URL, notice gone); the consent-only form in both cases, with a simulated Google button.
