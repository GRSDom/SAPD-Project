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
  };
}

/** A first Google sign-in: the player must choose a nickname and accept the privacy notice (ADR 0011). */
export interface GoogleProfileNeeded {
  needsProfile: true;
  suggestedNickname: string;
}

/**
 * A Google sign-in whose verified email belongs to an account created with a password: Google is
 * linked only after that account's password is given (ADR 0011, amendment 2026-11-12). The email
 * of a password account was never verified, so it proves nothing about who owns the account.
 */
export interface GoogleLinkNeeded {
  needsPassword: true;
  email: string;
}
