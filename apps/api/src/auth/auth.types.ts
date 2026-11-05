
export interface JwtPayload {
  sub: string;
  nickname: string;
  email: string;
  avatarId: string;
  introSeen: boolean;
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
  };
}
