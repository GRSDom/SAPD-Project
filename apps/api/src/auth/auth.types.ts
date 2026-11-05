/** Shape of the JWT payload we sign and verify. */
export interface JwtPayload {
  sub: string;       // player id
  nickname: string;
  email: string;
  iat?: number;
  exp?: number;
}

/** Response body returned to the client on login/register. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  player: {
    id: string;
    nickname: string;
    email: string;
  };
}
