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
