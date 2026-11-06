import { minutes, type ThrottlerModuleOptions } from "@nestjs/throttler";

/**
 * Request limits per client address (ADR 0008). The API is public, so guessing a password or the
 * answer to a security question must be slow: the tight limits are on those routes; everything else
 * shares a loose one that a normal player never reaches (a sync every few seconds at most).
 */
export const RATE_LIMITS: ThrottlerModuleOptions = {
  throttlers: [{ name: "default", ttl: minutes(1), limit: 120 }],
  errorMessage: "Troppe richieste: riprova tra qualche minuto.",
};

/** Login, registration and token refresh: 10 a minute per address. */
export const CREDENTIALS_LIMIT = { default: { ttl: minutes(1), limit: 10 } };

/** Security question, password reset, password change and account deletion: 5 every 15 minutes. */
export const SENSITIVE_LIMIT = { default: { ttl: minutes(15), limit: 5 } };
