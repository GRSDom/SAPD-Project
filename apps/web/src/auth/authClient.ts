const API = "/api";
const ACCESS_KEY = "sapd_access";
const REFRESH_KEY = "sapd_refresh";
const PLAYER_INFO_KEY = "sapd_player_info";
const PROFILE_PREFIX = "sapd_profile_"; // Reinserito

export interface Player { id: string; nickname: string; email: string; avatarId?: string; }
export interface AuthTokens { accessToken: string; refreshToken: string; player: Player; }

function saveTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  if (tokens.player) {
    try { localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(tokens.player)); } catch { }
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(PLAYER_INFO_KEY);
}

// Re-inserite per compatibilità con il resto dell'app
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

export function getAccessToken(): string | null { return localStorage.getItem(ACCESS_KEY); }
function getRefreshToken(): string | null { return localStorage.getItem(REFRESH_KEY); }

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
  return payload["exp"] < Math.floor(Date.now() / 1000) + 30;
}

async function apiCall(path: string, body: unknown): Promise<any> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Errore del server");
  return data;
}

export async function apiRegister(nickname: string, email: string, password: string): Promise<AuthTokens> {
  const t = await apiCall("/auth/register", { nickname, email, password }); saveTokens(t); return t;
}

export async function apiLogin(email: string, password: string): Promise<AuthTokens> {
  const t = await apiCall("/auth/login", { email, password }); saveTokens(t); return t;
}

export async function apiUpdateProfile(id: string, nickname: string, email: string, avatarId: string): Promise<AuthTokens> {
  const t = await apiCall("/auth/update-profile", { id, nickname, email, avatarId }); saveTokens(t); return t;
}

export async function apiChangePassword(id: string, oldPass: string, newPass: string): Promise<{ success: boolean }> {
  return apiCall("/auth/change-password", { id, oldPass, newPass });
}

export async function apiDeleteAccount(email: string, password: string): Promise<{ success: boolean }> {
  return apiCall("/auth/delete-account", { email, password });
}

async function apiRefresh(): Promise<AuthTokens> {
  const t = await apiCall("/auth/refresh", { refreshToken: getRefreshToken() }); saveTokens(t); return t;
}

export async function restoreSession(): Promise<Player | null> {
  const access = getAccessToken();
  if (!access) return null;

  let cached: Partial<Player> | null = null;
  try {
    const raw = localStorage.getItem(PLAYER_INFO_KEY);
    if (raw) cached = JSON.parse(raw) as Partial<Player>;
  } catch { }

  if (!isExpired(access)) {
    const payload = decodePayload(access);
    if (!payload) return null;
    return {
      id: (payload["sub"] as string) || cached?.id || "player-1",
      nickname: (payload["nickname"] as string) || cached?.nickname || "Esploratore",
      email: (payload["email"] as string) || cached?.email || "esploratore@lucera.it",
      avatarId: payload["avatarId"] ? (payload["avatarId"] as string) : cached?.avatarId
    };
  }

  try {
    return (await apiRefresh()).player;
  } catch {
    clearTokens();
    return null;
  }

}