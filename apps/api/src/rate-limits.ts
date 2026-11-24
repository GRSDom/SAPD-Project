import { minutes, type ThrottlerModuleOptions } from "@nestjs/throttler";

/**
 * Request limits per client address (ADR 0008). The API is public, so guessing a password or the
 * answer to a security question must be slow: the tight limits are on those routes; everything else
 * shares a loose one that a normal player never reaches (a sync every few seconds at most).
 */
export const RATE_LIMITS: ThrottlerModuleOptions = {
  // 600 a minute per address: a school class shares one address, and in the load test of 2026-11-24
  // 30 phones on one Wi-Fi went over the old 120 with their syncs alone (159 of 282 refused). The
  // routes that guess passwords keep their own tight limits below.
  throttlers: [{ name: "default", ttl: minutes(1), limit: 600 }],
  errorMessage: "Troppe richieste: riprova tra qualche minuto.",
};

/**
 * Login, registration, Google sign-in and token refresh: 40 a minute per address. A school class on
 * one Wi-Fi shares one address, and 10 locked out the second half of the class at the open beta's
 * group sessions; bcrypt (cost 12) still makes each attempt slow.
 */
export const CREDENTIALS_LIMIT = { default: { ttl: minutes(1), limit: 40 } };

/**
 * Password reset by email and its link, password change, account deletion, progress reset: 20 every
 * 15 minutes per address. The reset email has its own limit of one every 2 minutes per account.
 */
export const SENSITIVE_LIMIT = { default: { ttl: minutes(15), limit: 20 } };

/**
 * The old security question (accounts created before the email reset, ADR 0012): 5 every 15 minutes,
 * because an answer is far easier to guess than a password. Each route has its own counter, so the
 * real budget of guesses is twice this.
 */
export const SECURITY_QUESTION_LIMIT = { default: { ttl: minutes(15), limit: 5 } };
