/**
 * useAuth – manages JWT tokens and the current player session.
 *
 * Tokens are stored in localStorage so they survive page reloads.
 * The API base URL comes from the Vite proxy: in dev, `/api/` is proxied
 * to http://localhost:3000; in production it hits the same origin (nginx).
 */

const API = "/api";
const ACCESS_KEY = "sapd_access";
const REFRESH_KEY = "sapd_refresh";

export interface Player {
  id: string;
  nickname: string;
  email: string;
  avatarId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  player: Player;
}

// ── helpers ───────────────────────────────────────────────────────────────────

const PLAYER_INFO_KEY = "sapd_player_info";

function saveTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  if (tokens.player && (tokens.player.nickname || tokens.player.email)) {
    try {
      localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(tokens.player));
    } catch {
      // ignore
    }
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(PLAYER_INFO_KEY);
}

const PROFILE_PREFIX = "sapd_profile_";

export function getCustomProfile(id: string): Partial<Player> | null {
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFIX}${id}`);
    return raw ? (JSON.parse(raw) as Partial<Player>) : null;
  } catch {
    return null;
  }
}

export function saveCustomProfile(player: Player): void {
  try {
    localStorage.setItem(`${PROFILE_PREFIX}${player.id}`, JSON.stringify(player));
  } catch {
    // Ignore localStorage errors
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

/** Decodes the JWT payload without verifying the signature (verification is the server's job). */
function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    return JSON.parse(atob(base64.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function isExpired(token: string): boolean {
  const payload = decodePayload(token);
  if (!payload || typeof payload["exp"] !== "number") return true;
  // 30s leeway
  return payload["exp"] < Math.floor(Date.now() / 1000) + 30;
}

// ── API calls ─────────────────────────────────────────────────────────────────

async function apiCall(path: string, body: unknown): Promise<AuthTokens> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json() as Record<string, unknown>;

  if (!res.ok) {
    // NestJS puts the human-readable message in `data.message`
    const msg = typeof data["message"] === "string" ? data["message"] : "Errore del server";
    throw new Error(msg);
  }

  return data as unknown as AuthTokens;
}

export async function apiRegister(nickname: string, email: string, password: string): Promise<AuthTokens> {
  const tokens = await apiCall("/auth/register", { nickname, email, password });
  saveTokens(tokens);
  return tokens;
}

export async function apiLogin(email: string, password: string): Promise<AuthTokens> {
  const tokens = await apiCall("/auth/login", { email, password });
  saveTokens(tokens);
  return tokens;
}

async function apiRefresh(): Promise<AuthTokens> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error("Nessun refresh token");
  const tokens = await apiCall("/auth/refresh", { refreshToken });
  saveTokens(tokens);
  return tokens;
}

// ── session restore ───────────────────────────────────────────────────────────

/**
 * Called on app start. Returns the current player if a valid (or refreshable) session exists,
 * otherwise null.
 */
export async function restoreSession(): Promise<Player | null> {
  const access = getAccessToken();
  if (!access) return null;

  let cached: Partial<Player> | null = null;
  try {
    const raw = localStorage.getItem(PLAYER_INFO_KEY);
    if (raw) cached = JSON.parse(raw) as Partial<Player>;
  } catch {
    // ignore
  }

  if (!isExpired(access)) {
    const payload = decodePayload(access);
    if (!payload) return null;
    const base: Player = {
      id: (payload["sub"] as string) || cached?.id || "player-1",
      nickname: (payload["nickname"] as string) || cached?.nickname || "Esploratore",
      email: (payload["email"] as string) || cached?.email || "esploratore@lucera.it",
    };
    const custom = getCustomProfile(base.id);
    return { ...base, ...custom };
  }

  // Access token expired – try refresh
  try {
    const tokens = await apiRefresh();
    const resolved: Player = {
      id: tokens.player.id || cached?.id || "player-1",
      nickname: tokens.player.nickname || cached?.nickname || "Esploratore",
      email: tokens.player.email || cached?.email || "esploratore@lucera.it",
    };
    const custom = getCustomProfile(resolved.id);
    return { ...resolved, ...custom };
  } catch {
    clearTokens();
    return null;
  }
}
