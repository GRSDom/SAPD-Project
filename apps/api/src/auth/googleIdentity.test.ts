import { describe, expect, it } from "vitest";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose";
import { googleTokenVerifier } from "./googleIdentity.js";

const CLIENT_ID = "test-client.apps.googleusercontent.com";

async function setup() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
  const verifier = googleTokenVerifier(CLIENT_ID, createLocalJWKSet({ keys: [jwk] }));
  const sign = (claims: JWTPayload, opts: { aud?: string; iss?: string; exp?: string | number } = {}) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setIssuer(opts.iss ?? "https://accounts.google.com")
      .setAudience(opts.aud ?? CLIENT_ID)
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? "1h")
      .sign(privateKey);
  return { verifier, sign };
}

const person = { sub: "1234567890", email: "Ada@Example.com", email_verified: true, name: "Ada Lovelace" };

describe("googleTokenVerifier", () => {
  it("accepts a valid token for this app and gives the account id and the email in lower case", async () => {
    const { verifier, sign } = await setup();
    expect(await verifier.verify(await sign(person))).toEqual({ sub: "1234567890", email: "ada@example.com", name: "Ada Lovelace" });
  });

  it("refuses a token for another app, from another issuer, or expired", async () => {
    const { verifier, sign } = await setup();
    await expect(verifier.verify(await sign(person, { aud: "another-app" }))).rejects.toThrow();
    await expect(verifier.verify(await sign(person, { iss: "https://evil.example" }))).rejects.toThrow();
    await expect(verifier.verify(await sign(person, { exp: Math.floor(Date.now() / 1000) - 60 }))).rejects.toThrow();
  });

  it("refuses an account whose email Google has not verified", async () => {
    const { verifier, sign } = await setup();
    await expect(verifier.verify(await sign({ ...person, email_verified: false }))).rejects.toThrow(/verified email/);
  });

  it("refuses a token signed with another key", async () => {
    const { verifier } = await setup();
    const other = await setup();
    await expect(verifier.verify(await other.sign(person))).rejects.toThrow();
  });
});
