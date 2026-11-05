import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
import jwt from "jsonwebtoken";
import { verifyAccessToken } from "./jwt-auth.guard.js";

const sign = (secret: string, options: jwt.SignOptions = { expiresIn: "15m" }, payload: object = { sub: "player-1" }) => jwt.sign(payload, secret, options);

describe("verifyAccessToken", () => {
  const saved = { access: process.env["JWT_ACCESS_SECRET"], refresh: process.env["JWT_REFRESH_SECRET"] };
  beforeEach(() => {
    process.env["JWT_ACCESS_SECRET"] = "access-secret";
    process.env["JWT_REFRESH_SECRET"] = "refresh-secret";
  });
  afterEach(() => {
    process.env["JWT_ACCESS_SECRET"] = saved.access;
    process.env["JWT_REFRESH_SECRET"] = saved.refresh;
  });

  it("returns the player named by a valid access token", () => {
    expect(verifyAccessToken(`Bearer ${sign("access-secret")}`)).toEqual({ id: "player-1" });
  });

  it("refuses a missing, malformed or empty header", () => {
    for (const header of [undefined, "", "Bearer", "Bearer ", "Basic abc", sign("access-secret")]) {
      expect(() => verifyAccessToken(header)).toThrow(UnauthorizedException);
    }
  });

  it("refuses a token signed with another secret, a refresh token, an expired one and one without a subject", () => {
    expect(() => verifyAccessToken(`Bearer ${sign("not-the-secret")}`)).toThrow(UnauthorizedException);
    expect(() => verifyAccessToken(`Bearer ${sign("refresh-secret")}`)).toThrow(UnauthorizedException);
    expect(() => verifyAccessToken(`Bearer ${sign("access-secret", { expiresIn: -10 })}`)).toThrow(UnauthorizedException);
    expect(() => verifyAccessToken(`Bearer ${sign("access-secret", { expiresIn: "15m" }, { nickname: "x" })}`)).toThrow(UnauthorizedException);
  });

  it("refuses an unsigned token (algorithm none)", () => {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify({ sub: "player-1" })).toString("base64url");
    expect(() => verifyAccessToken(`Bearer ${header}.${body}.`)).toThrow(UnauthorizedException);
  });

  it("refuses everything when the secret is not configured", () => {
    delete process.env["JWT_ACCESS_SECRET"];
    expect(() => verifyAccessToken(`Bearer ${sign("access-secret")}`)).toThrow(UnauthorizedException);
  });
});
