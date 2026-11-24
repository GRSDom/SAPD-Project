# 0008 – Authentication: JWT with bcrypt password hashing

- **Status:** accepted
- **Date:** 2026-10-28
- **Deciders:** project team

## Context

The game now requires players to identify themselves so that:
- progress stored in PostgreSQL is tied to a verified identity (not only an anonymous `player_id`);
- future features (team challenges, leaderboards) can correlate players;
- the sync endpoint can be protected with a bearer token.

The course grades the architecture, so the choice of token format and storage strategy must be
justified, not just "use Auth0".

## Options considered

1. **JWT (stateless, self-contained)** – access token + refresh token; no server-side session store
   required; works offline (the access token is already in `localStorage`); standard in PWAs.
2. **Session cookies with a server-side store** – simpler revocation, but requires a Redis or
   PostgreSQL session table and doesn't survive the service worker's offline shell.
3. **Third-party auth (Auth0, Supabase)** – hides the auth design; the course brief explicitly
   says "we grade the architecture", and ADR 0001 already ruled out BaaS for the same reason.

## Decision

**Option 1 – JWT with two-token strategy.**

| Concern | Choice | Rationale |
|---|---|---|
| Password storage | `bcrypt` (12 rounds) | Industry standard; adaptive cost factor |
| Access token TTL | 15 minutes | Short enough to limit blast radius of a stolen token |
| Refresh token TTL | 7 days | Reasonable session length for a mobile game |
| Transport | `Authorization: Bearer` header | Avoids CSRF; explicit and visible |
| Client storage | `localStorage` | PWA shells have no HttpOnly cookies by default; XSS risk is accepted and documented |
| Revocation | Not implemented yet | Stateless by design; logout only clears client-side tokens; a blocklist ADR can follow |
| Player id | `crypto.randomUUID()` | No `Math.random()` per AGENTS.md; not correlated to email |

### Schema

```sql
CREATE TABLE players (
  id            text        PRIMARY KEY,          -- UUID
  nickname      text        NOT NULL,
  email         text        NOT NULL UNIQUE,
  password_hash text        NOT NULL,             -- bcrypt $2b$
  created_at    timestamptz NOT NULL DEFAULT now()
);
```

### Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Creates player, returns `{ accessToken, refreshToken, player }` |
| POST | `/auth/login` | Verifies credentials, returns same shape |
| POST | `/auth/refresh` | Exchanges refresh token for new pair (stateless rotation) |

### Client flow

1. `main.tsx` calls `restoreSession()` on mount: if a non-expired access token exists it decodes
   the payload locally (no round-trip); if expired it hits `/auth/refresh`; if that fails it
   shows `AuthScreen`.
2. `AuthScreen` calls `apiLogin` / `apiRegister` which store tokens in `localStorage`.
3. Future API calls (e.g. `/sync`) will attach the access token as `Authorization: Bearer`.

## Consequences

- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must be set in production; the API refuses to
  start auth endpoints without them (documented in `.env.example`).
- `localStorage` is accessible to JavaScript, so XSS is a threat. Mitigations: strict CSP,
  short access TTL, no sensitive data beyond the player id and nickname in the payload.
- Refresh token rotation is stateless: a stolen refresh token that is used before the legitimate
  client can refresh is undetectable. A server-side blocklist addresses this (future ADR).
- The `players` table is created lazily on first request like `facts` (same pattern as ADR 0005).

## Amendment 2026-11-05: the routes are now protected, and the identity comes from the token

A review of PR #40 ([docs/review](../review/2026-11-05-pr40-review.md)) found that the token was issued but never checked: `POST /auth/update-profile` took the player id from the body and answered with fresh tokens for it, `POST /sync` stored facts for any `playerId`, and `GET /leaderboard` published every player id, so anyone could take over any account and set any score. Fixed as follows.

- **`JwtAuthGuard`** (`apps/api/src/auth/jwt-auth.guard.ts`) verifies `Authorization: Bearer <access token>` with the access secret and HS256 only (a refresh token, an expired one, one signed with another key or with `alg: none` is refused), and puts the token's subject in the request. `@CurrentPlayer()` reads it. The guard protects `update-profile`, `change-password`, `delete-account`, `POST /sync` and `GET /leaderboard`; register, login, refresh and the password reset stay public.
- **The player id is never read from a body.** `update-profile` and `change-password` act on the token's player; `delete-account` needs the token and the password; `/sync` refuses (403) a body whose `playerId` is not the token's, so facts are stored only for the signed-in player.
- **Erasure.** Deleting an account also deletes every fact of that player (`FactRepository.deleteAll`), because the facts hold visit and answer dates and would otherwise stay in the leaderboard.
- **The leaderboard no longer publishes ids:** each row has `isMe`; the endpoint needs a token. The fake players that the in-memory repository added to an empty ranking were removed.
- **Client:** `authedPost` and `authedGet` in `authClient.ts` send the access token and, on a 401, exchange the refresh token once and retry; the sync adapter uses them.

Tests: the guard (valid, missing, malformed, wrong key, refresh token, expired, no subject, `alg: none`, no secret configured), the sync controller (own player stored, another player's id refused and nothing stored), account deletion (own facts erased, others kept, wrong password changes nothing) and the leaderboard (no ids). Checked against the running API and PostgreSQL: 16 requests with and without tokens, and the web app stamping and syncing with the token.

Still open: rate limiting and lockout on login and on the security-question reset (which also reveals whether an email exists), restricted CORS and `helmet`, the email inside the token payload (this ADR says only id and nickname), revocation of refresh tokens, and a decision on a password reset by email instead of the security question.

## Amendment 2026-11-05 (later): rate limits, no CORS, and what the token really carries

With the API public on Azure ([ADR 0009](0009-deployment-on-azure.md)), passwords and security answers could be guessed without limit.

- **Rate limits per client address** with `@nestjs/throttler` (`apps/api/src/rate-limits.ts`): login, registration and token refresh at most **10 a minute**; the security question, the password reset with it, password change and account deletion at most **5 every 15 minutes**; every other route **120 a minute** (a player syncs far less); `GET /health` is exempt because the container health checks call it every few seconds. A refused request gets `429` with "Troppe richieste: riprova tra qualche minuto.", which the interface shows as it is.
- **Client address behind the proxies:** Express is told how many proxies stand in front (`TRUST_PROXY_HOPS`, 1 behind nginx, 2 in production behind Caddy and nginx), so the limits count the player's address and not the proxy's. Caddy replaces any `X-Forwarded-For` sent by a client, so the header cannot be used to dodge the limits from the internet.
- **No CORS:** the API is reached only through the same origin as the PWA (nginx proxies `/api/`), so it no longer sends `Access-Control-Allow-Origin: *`; a page on another site cannot call it from a browser.
- **The token payload** carries `sub`, `nickname`, `email`, `avatarId` and `introSeen`, not only the id and nickname written above. The same data is cached by the client in `localStorage` (`sapd_player_info`), so removing it from the token alone would protect nothing; it is recorded here as it is.

Checked against a local API and PostgreSQL: the 11th login a minute from one address gets 429 while another address still gets through; the 6th security-question request in 15 minutes gets 429; 150 health checks in a row are never limited; a cross-site preflight gets no CORS header.

Still open: per-account lockout (the limits are per address, so many addresses could still try one account slowly), a password reset by email link instead of the security question (which also reveals whether an email is registered), revocation of refresh tokens.

## Amendment 2026-11-09: offline-safe session restore

**Problem.** The first driver of the project (offline-first PWA) conflicted with the client flow in this ADR: when the access token had expired and the device was offline, `restoreSession()` called `apiRefresh()`, which threw a network error; the catch called `clearTokens()` and returned `null`; `main.tsx` then showed `AuthScreen` — a login wall for a player who had every right to keep playing with their locally-stored facts.

**Fix.** `restoreSession()` now checks the `sapd_player_info` cache in `localStorage` before wiping the tokens. If a cached profile exists (`cached && cached.id`), it returns that profile immediately so the player stays in the game; `clearTokens()` is called only when there is genuinely nothing to restore:

```ts
try {
  return (await apiRefresh()).player;
} catch {
  // Offline but profile is cached → keep playing; sync will retry later.
  if (cached && cached.id) return cached as Player;
  clearTokens();
  return null;
}
```

The tokens are intentionally left in `localStorage` in the offline case. When the device comes back online, `useSync` resumes the outbox and `authedPost`/`authedGet` will trigger a refresh at the next API call. If the refresh token has also expired by then, the next `authed*` call throws and the app can prompt re-login at that point — after the player's offline session, not before it.

**UI.** The HUD chip `.chip--sync` now appears whenever `sync.status === "offline"` (not only when there are pending facts), with the text "Offline · progressi salvati" to reassure the player. `.chip--sync` and `.chip--warn` received `position: relative; z-index: 25` so they render above the absolute-positioned compass and recenter buttons (`z-index: 20`).

**Leaderboard.** The leaderboard distinguishes a network error (offline) from other server errors and shows a dedicated "📡 Sei offline" banner instead of the generic retry message, consistent with the project brief note that leaderboards need connectivity.

## Amendment 2026-11-11: privacy notice and recorded consent

The beta collects personal data of people outside the team, so registration now requires accepting a privacy notice.

- **Notice.** `PrivacyNotice` (Italian, in the app) states:
  - who processes the data;
  - what is stored and why: the account; the stamps and answers with their time, which reveal that a player was at a place at a given time; the position never leaves the phone;
  - what other players see in the ranking;
  - where the data live (Azure, EU) and that there are no third parties or trackers;
  - consent as the legal basis, retention, the 14-day backups, and the player's rights, including deletion from the profile.

  It is reachable from the registration form and from the profile. The contact address and the latest deletion date are left for the team to fill before the beta.
- **Recorded consent.** `POST /auth/register` requires `privacyVersion`. The server stores it in `players.privacy_version` with `privacy_accepted_at`, so the consent can be demonstrated (GDPR art. 7(1)). Accounts created earlier have `NULL`. When the notice changes in substance, `PRIVACY_VERSION` changes too.

## Amendment 2026-11-11: an offline session is not a refused session

The amendment of 2026-11-09 kept the cached profile whenever the refresh failed, and expected "the app can prompt re-login" if the refresh token had expired. Nothing did. Tested on the production build with the service worker:

- When the server **refused** the refresh token (expired after 7 days, or the account deleted from another device), the player stayed in the game with a dead session. Every sync failed, and the header said "Offline" although the network worked. The player was never asked to log in again.
- A token without a player id gave the session invented values (`player-1`, `esploratore@lucera.it`), so two players could share one local store.
- Calls without network showed the browser's "Failed to fetch".

**Decision** (`authClient.ts`):

- **Two kinds of failure.** `fetch` failing without an answer becomes `ApiError` with status 0, carrying an Italian message ("Sei offline: …"), and `isOfflineError` tells it apart from a refusal.
- **Refused refresh.** When the server answers 401 or 403 to the refresh, at start or during any authenticated call, `endSession` clears the tokens and fires `sapd:session-expired`. The app goes back to the login, which says "La sessione è scaduta: accedi di nuovo. I progressi salvati su questo telefono non si perdono." The facts in the device store are sent after the next login.
- **Offline.** If the refresh fails only because the network is missing, the cached profile keeps the player in the game, as before.
- **No invented identity.** A token without `sub` means no session.
- **Offline-ready notice.** A one-time "ArtDex è pronta anche senza connessione" appears when the service worker is active, which means the app, the map and the photos are precached. Before that moment, going offline would leave the player without the app.

**Verified** with web unit tests (the first web tests: offline restore, refused refresh, missing `sub`, offline errors, a refresh lost to the network) and on the production build with the service worker in Chrome:

1. A reload offline shows the app, session, progress, photos and map from the cache.
2. A stamp made offline survives closing the app.
3. An access token that expired while offline keeps the player in.
4. Back online, the token is refreshed and the stamp is sent and confirmed.
5. The leaderboard explains that it is offline.
6. Login offline explains why it fails.
7. A refused session with a stamp waiting goes back to the login with the notice, and after the login the stamp is sent.

## Amendment 2026-11-12: bounded input, and deletion that really deletes

**Context.** A bug hunt found three problems.
- **The email check could freeze the API.** It was `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, with no length limit. On `"a@" + "." x 99 900 + "@"` (a 100 kB body, under the JSON limit) it took about 17 s of CPU, and Node serves one request at a time. Ten registrations a minute from one address were enough to keep the API down.
- **Nicknames were not checked on the server** for password accounts: any length, invisible characters, and right-to-left overrides that let a player pass for another in the ranking.
- **Deleting an account did not delete everything.**
  - The facts were erased before the player row, in two statements. A sync from another device with a still valid access token (up to 15 minutes) wrote them back for an account that no longer existed: they could never be deleted and showed in the ranking as "Esploratore".
  - The phone kept the progress database (visits with dates) and a never-read copy of the profile, against what the privacy notice promises.

**Decision.**
- **Input:** `apps/api/src/auth/validation.ts` holds every check, each linear and preceded by a length limit:
  - email: at most 254 characters, checked without a regular expression;
  - nickname: NFC, 2 to 20 characters, at least one letter or digit, no `\p{C}` characters (control, zero-width, bidi), the same rule for password and Google accounts;
  - password: at most 128 characters;
  - security question and answer: at most 120 and 100;
  - any other text field: at most 200, tokens 4096.
- **Unique nickname:** a unique index on `LOWER(nickname)`. The check before the INSERT alone let two registrations take the same name at the same moment. The index is skipped while duplicates exist, which only happens on a development database.
- **Facts belong to players.**
  - `facts.player_id` references `players(id)` with `ON DELETE CASCADE`. Both repositories add the constraint when both tables exist (`db/factsBelongToPlayers.ts`), `NOT VALID` for rows already there.
  - Deleting the account deletes its facts in one statement.
  - A late sync now fails with a foreign-key violation, which `SyncService` turns into 401: the device's refresh is refused too, so it goes back to the login.
- **The device forgets the player.** After the deletion the web app goes straight to the login, with "Account eliminato: i tuoi dati sono stati cancellati dal server e da questo telefono". `forgetPlayerOnDevice` deletes:
  - the session;
  - the `sapd_*<id>` flags;
  - the old `sapd_profile_*` copies, which are no longer written;
  - the `sapd-progress-<id>` IndexedDB database.

  A plain logout keeps the database on purpose: unsent facts are sent after the next login (above).

**Consequences.**
- Production had 5 accounts, no orphan facts and no duplicate nicknames when this was deployed, so the constraint and the index hold for all the data.
- Still open: refresh-token revocation, so a deleted account's tokens stay valid until they expire. They are now harmless, because every write needs the player row.

## Amendment 2026-11-12 (later): a profile save sends only what changed

**Context.** Every profile save sent nickname, email and avatar from the device's copy of the profile: the access token (up to 15 minutes old) or the offline cache. This covered the avatar picker, the end of the tutorial and the personal data form. So a nickname changed in Safari came back when the avatar was saved in the home-screen app.

**Decision.** Every field of `POST /auth/update-profile` is optional, and the server keeps the stored value of what is left out. The web app sends:
- `{ avatarId }` from the avatar picker;
- `{ introSeen: true }` at the end of the tutorial, in the background, so the last step no longer freezes while it saves;
- `{ nickname, email }`, plus the password when the email changes, from the form.

A test checks that an avatar saved on one device keeps a nickname changed on another.

## Amendment 2026-11-23: open beta, with limits for groups, a nickname filter and a minimum age

**Context.** The open beta invites people the team does not know, also in groups (a class on one Wi-Fi shares one address), and shows every nickname in a public ranking.

**Decision.**
- **Rate limits per address** (`rate-limits.ts`):
  - login, registration, Google sign-in and refresh: 10 → **40 a minute**, so a group signing up together is not locked out (bcrypt keeps each attempt slow);
  - email reset, password change, deletion, progress reset: 5 → **20 every 15 minutes** (the reset email has its own limit of one every 2 minutes per account);
  - the old security question stays at **5 every 15 minutes** (`SECURITY_QUESTION_LIMIT`), because an answer is easier to guess than a password.
- **Nickname filter.** `normalizeNickname` refuses names containing roots of insults, blasphemies and hate words (`isOffensive`). Before matching it normalizes:
  - case and accents;
  - digits read as letters (4 → a, 0 → o);
  - spaces and symbols;
  - repeated letters.

  The roots are chosen not to hit ordinary words or surnames ("nazionale", "trapezio", "Porta Troia", Negro, Bocchino). A test checks them, together with every place name. It is a first filter, not moderation: `deploy/rename-player.sh` renames a player by hand.
- **Minimum age 14.** In Italy a person under 14 cannot consent alone to this processing (GDPR art. 8, Codice privacy art. 2-quinquies), and the beta collects no parent's consent. The consent box reads "Ho almeno 14 anni, ho letto l'informativa…" at registration, at the first Google sign-in and when linking Google. The notice (version `2026-11-23`) says who can play, and that an account of a younger person is deleted.
- **Bug reports.** Profile → "Segnala un problema" opens an email to the project contact. It has prompts and a technical line (browser, installed app or not, time) that the player sees and can delete. Nothing is sent by itself.

**Consequences.** Group sign-ups work; offensive names are mostly stopped at the door and the rest can be fixed in a minute. A school activity with pupils under 14 needs a parent consent flow first.

## Amendment 2026-11-24: 600 requests a minute per address

The load test (`tools/loadtest`) found that a class of 30 phones on one Wi-Fi went over the general limit of 120 requests a minute per address with their syncs alone: 159 of 282 were refused. Nothing was lost, since refused facts stay in the outbox, but the players would have seen "invio in corso" for minutes. The general limit is now 600 a minute per address. The routes that guess passwords and answers keep their tight limits (amendment of 2026-11-23).

## Amendment 2026-11-24 (later): a password change ends the other sessions

**Context.** Refresh tokens could not be revoked: after a password change or an email reset, a device someone else had signed in on kept its session for up to 7 days.

**Decision.**
- `players.session_version` goes up every time the password changes (`updatePassword`: change in the profile, or reset by email). Both tokens carry it (`sv`).
- `refresh` refuses a token whose version is older, answering "La password è cambiata: accedi di nuovo".
- The device that changed the password gets new tokens from `POST /auth/change-password`, so it stays signed in; the profile says the other devices must sign in again.
- Tokens issued before this change have no `sv` and count as version 0, the starting value, so nobody was signed out by the deploy.

**Consequences.**
- An access token stays valid until it expires (at most 15 minutes): the guard does not read the database on every request. Revoking those too would cost one query per request, which the beta does not need.
- Tests: two devices, a password change on one, the other's refresh refused, the changer's new tokens working. Tried against PostgreSQL.
