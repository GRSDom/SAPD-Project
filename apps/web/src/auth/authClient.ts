import { progressStoreName } from "../game/storeName";
const API = "/api";
const ACCESS_KEY = "sapd_access";
const REFRESH_KEY = "sapd_refresh";
const PLAYER_INFO_KEY = "sapd_player_info";
/** Earlier builds kept a second, never-read copy of the profile per account under this prefix. */
const LEGACY_PROFILE_PREFIX = "sapd_profile_";

export interface Player {
  id: string;
  nickname: string;
  email: string;
  avatarId?: string;
  introSeen?: boolean;
  /** False for accounts that sign in with Google only (ADR 0011): no password to change or confirm. */
  hasPassword?: boolean;
  /** Whether the email is confirmed; absent in tokens issued before email verification existed. */
  emailVerified?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  player: Player;
}

function saveTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);

  if (tokens.player) {
    try {
      let cached: Partial<Player> = {};
      const raw = localStorage.getItem(PLAYER_INFO_KEY);

      if (raw) {
        cached = JSON.parse(raw) as Partial<Player>;
      }

      const player = {
        ...cached,
        ...tokens.player,
      } as Player;

      localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(player));
    } catch {
      // storage blocked: the session still works, it is just not restored offline
    }
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(PLAYER_INFO_KEY);
}

/** Keeps the profile the app shows after a change, so an offline restart shows it too (ADR 0008). */
export function cachePlayer(player: Player): void {
  try {
    localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(player));
  } catch {
    // storage blocked: the next sign-in brings the profile back from the server
  }
}

/**
 * Removes what this device keeps about a player once the account is deleted, as the privacy notice
 * promises: the session, the per-account flags (tutorial seen, last tab and the like, all keyed by
 * the id), the old profile copies and the progress database with the visits. An open connection to
 * that database (the game screen that just closed) is closed by Dexie when the deletion asks.
 */
export function forgetPlayerOnDevice(playerId: string): void {
  clearTokens();
  try {
    indexedDB.deleteDatabase(progressStoreName(playerId));
  } catch {
    // no IndexedDB: nothing was stored
  }
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("sapd_") && (key.endsWith(playerId) || key.startsWith(LEGACY_PROFILE_PREFIX))) localStorage.removeItem(key);
    }
  } catch {
    // storage blocked: nothing was kept
  }
}

/** Drops the profile copies of earlier builds: they were written at every login and never read. */
export function dropLegacyProfileCopies(): void {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(LEGACY_PROFILE_PREFIX)) localStorage.removeItem(key);
  } catch {
    // storage blocked: nothing to drop
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];

    if (!base64) return null;

    // The payload is UTF-8 JSON: atob alone reads it as Latin-1 and turns "Niccolò" into "NiccolÃ²".
    const bytes = Uint8Array.from(atob(base64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isExpired(token: string): boolean {
  const payload = decodePayload(token);

  if (!payload || typeof payload["exp"] !== "number") {
    return true;
  }

  return payload["exp"] < Math.floor(Date.now() / 1000) + 30;
}

/** A request the server refused; `status` lets the caller tell an expired session (401) from other errors. */
/**
 * A failed call. `status` is the HTTP status, or 0 when the server could not be reached at all
 * (offline, or the network dropped): the caller can then tell "try later" from "refused".
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const OFFLINE_MESSAGE = "Sei offline: per questa operazione serve la connessione.";

/** Longest wait for an answer from the API; then the request counts as offline. */
export const REQUEST_TIMEOUT_MS = 20_000;

/** Whether the error means the server could not be reached (as opposed to an answer that refused the call). */
export function isOfflineError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 0;
}

/** Fired on `window` when the server refuses the refresh token: the player must log in again. */
export const SESSION_EXPIRED_EVENT = "sapd:session-expired";

/** The refresh token was refused (expired after 7 days, or the account no longer exists). */
const refused = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);

type Method = "GET" | "POST" | "DELETE";

async function request<T>(method: Method, path: string, body?: unknown, accessToken?: string | null): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

  // A request with no answer in REQUEST_TIMEOUT_MS is given up: on weak signal or behind a captive
  // portal fetch can hang for minutes, and the sync loop waited for it with "invio in corso" on screen.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  let data: { message?: string };
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers,
      signal: controller.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    data = (await res.json().catch(() => ({}))) as { message?: string };
  } catch {
    // fetch rejects only when no answer arrived: no network, the connection dropped, or the timeout.
    throw new ApiError(OFFLINE_MESSAGE, 0);
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    throw new ApiError(data.message || "Errore del server. Riprova più tardi.", res.status);
  }

  return data as T;
}

async function apiCall<T = unknown>(path: string, body: unknown): Promise<T> {
  return request<T>("POST", path, body);
}

/**
 * Calls a route that needs a signed-in player: sends the access token and, if the server answers
 * 401 (the 15-minute token expired), exchanges the refresh token once and tries again.
 */
async function authed<T>(method: Method, path: string, body?: unknown): Promise<T> {
  try {
    return await request<T>(method, path, body, getAccessToken());
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !getRefreshToken()) throw error;
    try {
      await apiRefresh();
    } catch (refreshError) {
      if (refused(refreshError)) endSession();
      throw refreshError;
    }
    return request<T>(method, path, body, getAccessToken());
  }
}

export function authedPost<T>(path: string, body: unknown): Promise<T> {
  return authed<T>("POST", path, body);
}

export function authedGet<T>(path: string): Promise<T> {
  return authed<T>("GET", path);
}

export function authedDelete(path: string): Promise<void> {
  return authed<void>("DELETE", path);
}

export async function apiRegister(nickname: string, email: string, password: string, privacyVersion: string): Promise<AuthTokens> {
  const t = (await apiCall("/auth/register", { nickname, email, password, privacyVersion })) as AuthTokens;
  saveTokens(t);
  return t;
}

export async function apiLogin(email: string, password: string): Promise<AuthTokens> {
  const t = (await apiCall("/auth/login", {
    email,
    password,
  })) as AuthTokens;

  saveTokens(t);
  return t;
}

/** The link of a verification email (ADR 0011): confirms the address, signed in or not. */
export async function apiVerifyEmail(token: string): Promise<void> {
  await apiCall("/auth/verify-email", { token });
}

/** "Invia di nuovo": a new verification email for the signed-in player. */
export async function apiResendVerification(): Promise<void> {
  await authedPost("/auth/resend-verification", {});
}

/** Asks for a reset link by email (ADR 0012). The answer is the same whether the address has an account or not. */
export async function apiForgotPassword(email: string): Promise<void> {
  await apiCall("/auth/forgot-password", { email });
}

/** Sets a new password with the token of the reset link. */
export async function apiResetPassword(token: string, newPass: string): Promise<void> {
  await apiCall("/auth/reset-password", { token, newPass });
}

/** What a profile save changes; fields left out keep the value the server has. */
export interface ProfileChanges {
  readonly nickname?: string;
  readonly email?: string;
  readonly avatarId?: string;
  readonly introSeen?: boolean;
  /** Only to change the email of an account with a password (the server asks for it, ADR 0011). */
  readonly currentPassword?: string;
}

/**
 * Updates the signed-in player's profile: the server knows who from the token, so no id is sent.
 * Only the fields that change are sent: sending the whole profile from this device's copy (up to 15
 * minutes old, or from the offline cache) undid a nickname changed meanwhile on another device.
 */
export async function apiUpdateProfile(changes: ProfileChanges): Promise<AuthTokens> {
  const t = await authedPost<AuthTokens>("/auth/update-profile", changes);
  saveTokens(t);
  return t;
}

/** Changes the password; the other devices are signed out, this one gets new tokens (ADR 0008). */
export async function apiChangePassword(oldPass: string, newPass: string): Promise<AuthTokens> {
  const t = await authedPost<AuthTokens>("/auth/change-password", { oldPass, newPass });
  saveTokens(t);
  return t;
}

/**
 * Deletes the account and all its data. An account with a password confirms with it; one that signs
 * in with Google only confirms by typing its email (ADR 0011).
 */
export async function apiDeleteAccount(confirmation: { password: string } | { confirmEmail: string }): Promise<{ success: boolean }> {
  return authedPost("/auth/delete-account", confirmation);
}

/** Public settings of the login page: the Google client id, or null when sign-in with Google is off. */
export interface AppConfig {
  readonly googleClientId: string | null;
  /** The beta questionnaire, when the team has published it (FEEDBACK_URL on the server). */
  readonly feedbackUrl?: string | null;
}

export async function apiAuthConfig(): Promise<AppConfig> {
  return request<AppConfig>("GET", "/auth/config");
}

/** A first Google sign-in: the player chooses a nickname and accepts the privacy notice, then signs in again. */
export interface GoogleProfileNeeded {
  readonly needsProfile: true;
  readonly suggestedNickname: string;
}

/**
 * Google's email belongs to an existing account: Google is linked after the notice is accepted, with
 * no password (ADR 0011, amendment 2026-11-24). `unverified`: that account's email was never
 * confirmed, so linking also ends its password and its sessions.
 */
export interface GoogleLinkNeeded {
  readonly needsConsent: true;
  readonly email: string;
  readonly unverified: boolean;
}

type GoogleAnswer = AuthTokens | GoogleProfileNeeded | GoogleLinkNeeded;

/**
 * Signs in with the ID token from Google Identity Services (ADR 0011). On the first sign-in the
 * server answers with `needsProfile`; the same token is then sent again with the nickname and the
 * accepted privacy notice version.
 */
export async function apiGoogleSignIn(
  credential: string,
  extra?: { nickname: string; privacyVersion: string } | { link: true; privacyVersion: string },
): Promise<GoogleAnswer> {
  const answer = await apiCall<GoogleAnswer>("/auth/google", { credential, ...extra });
  if ("needsProfile" in answer || "needsConsent" in answer) return answer;
  saveTokens(answer);
  return answer;
}

async function apiRefresh(): Promise<AuthTokens> {
  const t = (await apiCall("/auth/refresh", {
    refreshToken: getRefreshToken(),
  })) as AuthTokens;

  saveTokens(t);
  return t;
}

/**
 * The tokens are no longer accepted: they are removed and the app goes back to the login screen.
 * The facts recorded on this device stay in its store and are sent after the next login (ADR 0008).
 */
function endSession(): void {
  clearTokens();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

/**
 * The player of the stored session, or null when there is none. Offline-first (ADR 0008): when the
 * access token has expired and the server cannot be reached, the cached profile keeps the player in
 * the game; when the server answers and refuses the refresh token, the session is over.
 */
export async function restoreSession(): Promise<Player | null> {
  const access = getAccessToken();
  if (!access) return null;

  let cached: Partial<Player> | null = null;
  try {
    const raw = localStorage.getItem(PLAYER_INFO_KEY);
    if (raw) cached = JSON.parse(raw) as Partial<Player>;
  } catch {
    // unreadable cache: decided from the token alone
  }

  if (!isExpired(access)) {
    const payload = decodePayload(access);
    const id = payload?.["sub"];
    if (typeof id !== "string" || !id) return null;
    return {
      ...cached,
      id,
      nickname: typeof payload?.["nickname"] === "string" ? payload["nickname"] : (cached?.nickname ?? ""),
      email: typeof payload?.["email"] === "string" ? payload["email"] : (cached?.email ?? ""),
      avatarId: typeof payload?.["avatarId"] === "string" ? payload["avatarId"] : cached?.avatarId,
      introSeen: typeof payload?.["introSeen"] === "boolean" ? payload["introSeen"] : cached?.introSeen,
      hasPassword: typeof payload?.["hasPassword"] === "boolean" ? payload["hasPassword"] : cached?.hasPassword,
    } as Player;
  }

  try {
    return (await apiRefresh()).player;
  } catch (error) {
    // Offline (or the server is down): keep playing with the cached profile; sync retries later.
    if (!refused(error) && cached?.id && cached.nickname) return cached as Player;
    if (refused(error)) endSession();
    else clearTokens();
    return null;
  }
}
