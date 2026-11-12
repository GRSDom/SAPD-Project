export interface JwtPayload {
  sub: string;
  nickname: string;
  email: string;
  avatarId: string;
  introSeen: boolean;
  /** False for accounts that sign in with Google only: the profile then hides the password forms. */
  hasPassword?: boolean;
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
