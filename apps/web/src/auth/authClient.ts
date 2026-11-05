
const API = "/api";
const ACCESS_KEY = "sapd_access";
const REFRESH_KEY = "sapd_refresh";
const PLAYER_INFO_KEY = "sapd_player_info";
const PROFILE_PREFIX = "sapd_profile_";

export interface Player {
  id: string;
  nickname: string;
  email: string;
  avatarId?: string;
  introSeen?: boolean;
  securityQuestion?: string;
  securityAnswer?: string;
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
        ...tokens.player
      } as Player;

      localStorage.setItem(PLAYER_INFO_KEY, JSON.stringify(player));
      localStorage.setItem(
        `${PROFILE_PREFIX}${player.id}`,
        JSON.stringify(player)
      );
    } catch {
      // Ignora errori di localStorage
    }
  }
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(PLAYER_INFO_KEY);
}

export function getCustomProfile(id: string): Partial<Player> | null {
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFIX}${id}`);
    return raw ? JSON.parse(raw) as Partial<Player> : null;
  } catch {
    return null;
  }
}

export function saveCustomProfile(player: Player): void {
  try {
    localStorage.setItem(
      `${PROFILE_PREFIX}${player.id}`,
      JSON.stringify(player)
    );
  } catch {
    // Ignora errori di localStorage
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

    return JSON.parse(
      atob(base64.replace(/-/g, "+").replace(/_/g, "/"))
    ) as Record<string, unknown>;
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

async function apiCall<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = (await res.json()) as { message?: string };

  if (!res.ok) {
    throw new Error(data.message || "Errore del server");
  }

  return data as T;
}

export async function apiRegister(
  nickname: string,
  email: string,
  password: string,
  securityQuestion?: string,
  securityAnswer?: string
): Promise<AuthTokens> {
  const t = await apiCall("/auth/register", {
    nickname,
    email,
    password,
    securityQuestion,
    securityAnswer
  }) as AuthTokens;

  saveTokens(t);
  return t;
}

export async function apiLogin(
  email: string,
  password: string
): Promise<AuthTokens> {
  const t = await apiCall("/auth/login", {
    email,
    password
  }) as AuthTokens;

  saveTokens(t);
  return t;
}

export async function apiGetSecurityQuestion(
  email: string
): Promise<{ securityQuestion: string }> {
  return apiCall("/auth/security-question", { email });
}

export async function apiVerifySecurityAnswer(
  email: string,
  securityAnswer: string
): Promise<{ success: boolean }> {
  return apiCall("/auth/verify-security-answer", {
    email,
    securityAnswer
  });
}

export async function apiResetPasswordWithQuestion(
  email: string,
  securityAnswer: string,
  newPass: string
): Promise<{ success: boolean }> {
  return apiCall("/auth/reset-password-question", {
    email,
    securityAnswer,
    newPass
  });
}

export async function apiUpdateProfile(
  id: string,
  nickname: string,
  email: string,
  avatarId: string,
  introSeen?: boolean
): Promise<AuthTokens> {
  const t = await apiCall("/auth/update-profile", {
    id,
    nickname,
    email,
    avatarId,
    introSeen
  }) as AuthTokens;

  if (t?.player) {
    t.player = {
      ...t.player,
      id: t.player.id || id,
      nickname: t.player.nickname || nickname,
      email: t.player.email || email,
      avatarId: t.player.avatarId ?? avatarId,
      introSeen: t.player.introSeen ?? introSeen
    };
  }

  saveTokens(t);
  return t;
}

export async function apiChangePassword(
  id: string,
  oldPass: string,
  newPass: string
): Promise<{ success: boolean }> {
  return apiCall("/auth/change-password", {
    id,
    oldPass,
    newPass
  });
}

export async function apiDeleteAccount(
  email: string,
  password: string
): Promise<{ success: boolean }> {
  return apiCall("/auth/delete-account", {
    email,
    password
  });
}

async function apiRefresh(): Promise<AuthTokens> {
  const t = await apiCall("/auth/refresh", {
    refreshToken: getRefreshToken()
  }) as AuthTokens;

  saveTokens(t);
  return t;
}

export async function restoreSession(): Promise<Player | null> {
  const access = getAccessToken();

  if (!access) return null;

  let cached: Partial<Player> | null = null;

  try {
    const raw = localStorage.getItem(PLAYER_INFO_KEY);

    if (raw) {
      cached = JSON.parse(raw) as Partial<Player>;
    }
  } catch {
    // Ignora errori di lettura
  }

  if (!isExpired(access)) {
    const payload = decodePayload(access);

    if (!payload) return null;

    return {
      id: (payload["sub"] as string) || cached?.id || "player-1",
      nickname: (payload["nickname"] as string) || cached?.nickname || "Esploratore",
      email: (payload["email"] as string) || cached?.email || "esploratore@lucera.it",
      avatarId: payload["avatarId"]
        ? payload["avatarId"] as string
        : cached?.avatarId,
      introSeen: typeof payload["introSeen"] === "boolean"
        ? payload["introSeen"] as boolean
        : cached?.introSeen,
      securityQuestion: cached?.securityQuestion,
      securityAnswer: cached?.securityAnswer
    };
  }

  try {
    return (await apiRefresh()).player;
  } catch {
    clearTokens();
    return null;
  }
}
