export interface JwtPayload {
  sub: string;
  nickname: string;
  email: string;
  avatarId: string;
  introSeen: boolean;
  /** False for accounts that sign in with Google only: the profile then hides the password forms. */
  hasPassword?: boolean;
  /** The player's session version when the token was made; a refresh token of an older one is refused. */
  sv?: number;
  /** Whether the player has proved the email is theirs (ADR 0011, amendment 2026-11-24). */
  ev?: boolean;
  iat?: number;
  exp?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  player: {
    id: string;
    nickname: string;
    email: string;
    avatarId: string;
    introSeen: boolean;
    hasPassword: boolean;
    emailVerified: boolean;
  };
}

/** A first Google sign-in: the player must choose a nickname and accept the privacy notice (ADR 0011). */
export interface GoogleProfileNeeded {
  needsProfile: true;
  suggestedNickname: string;
}

/**
 * A Google sign-in whose email belongs to an existing account: Google is linked after the player
 * accepts the notice, with no password (ADR 0011, amendment 2026-11-24). `unverified`: the account's
 * email was never confirmed, so linking also ends its password and its sessions.
 */
export interface GoogleLinkNeeded {
  needsConsent: true;
  email: string;
  unverified: boolean;
}
