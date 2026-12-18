# 0012 – Password reset by email

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-11-13
- **Deciders:** project team

## Context

A forgotten password was recovered with a security question chosen at registration (ADR 0008). Its weaknesses were known from the start:
- answers can be guessed or looked up ("città natale");
- the answer is a second password that players forget too;
- the email of an account was never verified, which left the address squat described in ADR 0011.

The bug hunt of 2026-11-12 also counted two routes that check the answer, so the real budget of guesses was twice the documented one. The team decided to recover passwords by email and to stop asking the question.

## Options considered

1. **Resend**, a transactional email API. Free up to 3 000 emails a month, simple bearer-token REST, a new account outside Azure and three DNS records.
2. **Azure Communication Services (ACS) Email.** The app already runs on Azure (ADR 0009): the same subscription and credits, data location Europe, a few hundredths of a cent per email. The REST API is signed with HMAC-SHA256, or needs an SDK.
3. **SMTP with a team Gmail account.** No DNS work, but the sender is an `@gmail.com` address, it needs a library (nodemailer), and the credential of a personal account would live on the server.
4. **Keep the security question.** No email service, and none of the above solved.

## Decision

**ACS Email** (option 2), chosen by the team.

- **Resources** (`SAPD-RG`, data location Europe):
  - email service `sapd-artdex-email`, with an Azure-managed sender domain (`…azurecomm.net`), which works with no DNS;
  - communication service `sapd-artdex-comm`.

  `artdexapp.tech` can be added as a custom domain later, with its SPF and DKIM records at Name.com.
- **Port and adapters (hexagonal, as ADR 0002):**
  - `Mailer` (`apps/api/src/mail/mailer.ts`) is the port.
  - `acsMailer` signs the REST call with Node's `crypto`, so there is no new dependency. It treats only 202 as success and reports an error code, never the key or the recipient.
  - `consoleMailer` prints the message in development.
  - Production without `MAIL_CONNECTION_STRING`/`MAIL_SENDER` has no mailer, and a reset request answers 503.
- **Tokens:**
  - 32 random bytes in base64url go in the link `APP_URL/?reset=<token>`;
  - the database keeps only their SHA-256 (`password_resets`, `ON DELETE CASCADE` with the player);
  - a token works for 30 minutes and once: one `UPDATE … WHERE used_at IS NULL AND expires_at > now()` marks it used, then the player's other tokens are dropped.
- **No enumeration:**
  - `POST /auth/forgot-password` gives the same answer whether the address has an account or not;
  - the email is sent without being awaited, so the response time does not tell either;
  - at most one email per account every 2 minutes, on top of the per-address rate limit;
  - an account that signs in with Google gets an email that says so, instead of a link.
- **The link's address comes from configuration** (`APP_URL`; in production `https://${CANONICAL_HOST}`), never from the request's `Host` header. A forged header would otherwise send reset links to another site (host header injection).
- **Client:**
  - the page reads `?reset=` once and removes it from the address bar and the history, then shows the new-password form;
  - "Hai dimenticato la password?" asks for the email;
  - registration no longer asks for a security question;
  - old accounts can still use theirs through "Hai un account con la domanda segreta?", until the team removes that flow.
- **Privacy:** the notice (version `2026-11-13`) says that the email is also used to send the reset link, through ACS (Microsoft, data in Europe).

## Consequences

- Recovery depends on access to the mailbox, which is what players expect, and the security question disappears from new accounts.
- The Azure-managed sender (`DoNotReply@…azurecomm.net`) looks less trustworthy than `@artdexapp.tech`, and may land in spam. The custom domain is the next step, and needs the team to add DNS records at Name.com.
- Sessions open on other devices stay valid after a reset until their refresh token expires: revoking refresh tokens is still the open item of ADR 0008.
- The email of new accounts is still not verified at registration. The same mailer makes that the natural next step, and it closes the squat of ADR 0011.
- Tests:
  - `auth.service.test.ts`: unknown and known address, the hash stored instead of the token, a token used once, an expired token, one email every 2 minutes, the Google-only account, no mailer → 503;
  - `mailer.test.ts`: the HMAC signature recomputed independently, a refused message, a missing key, HTML escaping;
  - one real email was sent through ACS during development.
- Patterns: **ports and adapters** (`Mailer`); **token hashing** (like passwords, a stored secret is useless if the database leaks); **uniform response** against account enumeration.

## Amendment 2026-11-23: no security question for any new account

The registration ignores a security question even when an old client still sends one, so no account created from now on has one: email is the only way to recover a password. Accounts created before 2026-11-13 keep their question and the old flow, behind its own strict rate limit (5 attempts every 15 minutes, ADR 0008). Those accounts all have an email, so they can use the email reset as well. Once nobody uses the old flow, it can be removed.

## Amendment 2026-11-23: the emails come from noreply@artdexapp.tech

**Context.** In the field test, the reset email arrived but landed in spam. It came from the Azure-managed domain (`DoNotReply@…azurecomm.net`), which mail providers do not associate with any site.

**Decision.**
- `artdexapp.tech` is a customer-managed domain of `sapd-artdex-email`, linked to `sapd-artdex-comm` next to the managed one.
- The DNS records at Name.com are TXT domain verification, SPF (`include:spf.protection.outlook.com`), the two DKIM CNAMEs and a DMARC record (`p=none`). Azure verified the domain, SPF and both DKIM keys.
- The sender is `noreply@artdexapp.tech`, shown as "ArtDex" (`MAIL_SENDER` in `.env.prod`). A test email through ACS was accepted.

**Consequences.**
- The messages are signed by the domain players see in the link, which is what spam filters check.
- DMARC starts at `p=none` (monitor only). It can be tightened to `quarantine` once the reports show only ACS sends for the domain.

## Amendment 2026-11-24: the security question is removed

Every account has an email, and the reset by email works in production, so the old flow had no remaining use:
- `security-question`, `verify-security-answer` and `reset-password-question` are gone, with their rate limit and the "Hai un account con la domanda segreta?" link;
- the columns `security_question` and `security_answer_hash` are dropped at the API's start. They held the questions and answer hashes of 6 early accounts: data the game no longer needs (data minimisation). The nightly backups keep them for their 14 days.

The privacy notice (version `2026-11-24`) no longer lists the security question. A password reset also ends every session (ADR 0008, amendment of 2026-11-24).
