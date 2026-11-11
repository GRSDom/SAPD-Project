import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/** Who Google says the player is (ADR 0011). The email is always verified and in lower case. */
export interface GoogleIdentity {
  /** Google's stable account id: the email of a Google account can change, this does not. */
  readonly sub: string;
  readonly email: string;
  readonly name?: string;
}

/** Port: checks a Google ID token. Rejects when it is not a valid, verified token for this app. */
export interface GoogleTokenVerifier {
  verify(idToken: string): Promise<GoogleIdentity>;
}

/** Injection token for the verifier; its value is null when GOOGLE_CLIENT_ID is not set (feature off). */
export const GOOGLE_VERIFIER = "GOOGLE_VERIFIER";

const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";

/**
 * Adapter for the port: verifies the signature with Google's published keys (fetched and cached by
 * `jose`), the issuer, the audience (our client id) and the expiry, then requires a verified email.
 * `keys` can be replaced in tests by a local key set.
 */
export function googleTokenVerifier(clientId: string, keys: JWTVerifyGetKey = createRemoteJWKSet(new URL(GOOGLE_KEYS_URL))): GoogleTokenVerifier {
  return {
    async verify(idToken) {
      const { payload } = await jwtVerify(idToken, keys, { issuer: GOOGLE_ISSUERS, audience: clientId });
      if (typeof payload.sub !== "string" || !payload.sub) throw new Error("Google token without an account id");
      if (typeof payload["email"] !== "string" || payload["email_verified"] !== true) throw new Error("Google account without a verified email");
      const name = payload["name"];
      return { sub: payload.sub, email: payload["email"].toLowerCase(), ...(typeof name === "string" && name ? { name } : {}) };
    },
  };
}
