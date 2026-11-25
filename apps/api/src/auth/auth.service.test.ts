import { describe, expect, it } from "vitest";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import bcrypt from "bcrypt";
import { InMemoryFactRepository } from "../sync/factRepository.js";
import { AuthService } from "./auth.service.js";
import type { PlayerRow, UserRepository } from "./userRepository.js";

async function setup() {
  const player: PlayerRow = {
    google_sub: null,
    id: "me",
    nickname: "Me",
    email: "me@example.com",
    password_hash: await bcrypt.hash("Password1", 4),
    avatar_id: "esploratore",
    intro_seen: false,
    session_version: 0,
    created_at: new Date(),
  };
  const players = new Map<string, PlayerRow>([[player.id, player]]);
  const users = {
    findById: (id: string) => Promise.resolve(players.get(id) ?? null),
    deleteAccount: (id: string) => {
      players.delete(id);
      return Promise.resolve();
    },
  } as unknown as UserRepository;
  const facts = new InMemoryFactRepository();
  const entry = (id: string) => ({ seq: 1, fact: { type: "poi:visited" as const, id, poiId: "fasani", at: "2026-11-05T10:00:00.000Z", rulesVersion: 1 } });
  await facts.save("me", [entry("a")]);
  await facts.save("other", [entry("b")]);
  return { service: new AuthService(users, facts), players, facts };
}

describe("AuthService.deleteAccount", () => {
  it("deletes the account and every fact of that player, and only theirs", async () => {
    const { service, players, facts } = await setup();
    await service.deleteAccount("me", "Password1");
    expect(players.has("me")).toBe(false);
    expect(await facts.load("me")).toEqual([]);
    expect(await facts.load("other")).toHaveLength(1);
  });

  it("changes nothing when the password is wrong, and says so with 403 (401 would make the client refresh and retry)", async () => {
    const { service, players, facts } = await setup();
    await expect(service.deleteAccount("me", "wrong")).rejects.toThrow(ForbiddenException);
    expect(players.has("me")).toBe(true);
    expect(await facts.load("me")).toHaveLength(1);
  });

  it("changes nothing for an unknown player", async () => {
    const { service, facts } = await setup();
    await expect(service.deleteAccount("nobody", "Password1")).rejects.toThrow(UnauthorizedException);
    expect(await facts.load("me")).toHaveLength(1);
  });
});

describe("AuthService.register", () => {
  it("stores the version of the privacy notice the player accepted", async () => {
    process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
    process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
    const created: unknown[][] = [];
    const users = {
      emailExists: () => Promise.resolve(false),
      nicknameTaken: () => Promise.resolve(false),
      create: (...args: unknown[]) => {
        created.push(args);
        const [id, nickname, email] = args as string[];
        return Promise.resolve({ id, nickname, email, avatar_id: "esploratore", intro_seen: false });
      },
    } as unknown as UserRepository;
    const service = new AuthService(users, new InMemoryFactRepository());
    await service.register("Nuovo", "nuovo@example.com", "Password1", "2026-11-11");
    expect(created[0]?.at(-1)).toBe("2026-11-11");
  });
});

describe("AuthService.googleSignIn (ADR 0011)", () => {
  const google = {
    verify: (token: string) =>
      token === "bad" ? Promise.reject(new Error("bad")) : Promise.resolve({ sub: `g-${token}`, email: `${token}@example.com`, name: "Ada Lovelace" }),
  };

  function setupGoogle(existing: Partial<PlayerRow>[] = []) {
    process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
    process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
    const linked: { id: string; privacyVersion: string }[] = [];
    const rows = existing.map((p, i): PlayerRow => ({
      id: `p${i}`,
      nickname: `Nick${i}`,
      email: `user${i}@example.com`,
      password_hash: "hash",
      avatar_id: "esploratore",
      intro_seen: false,
      session_version: 0,
      google_sub: null,
      email_verified_at: null,
      created_at: new Date(),
      ...p,
    }));
    const users = {
      findByGoogleSub: (sub: string) => Promise.resolve(rows.find((r) => r.google_sub === sub) ?? null),
      findByEmail: (email: string) => Promise.resolve(rows.find((r) => r.email === email) ?? null),
      nicknameTaken: (nickname: string) => Promise.resolve(rows.some((r) => r.nickname.toLowerCase() === nickname.toLowerCase())),
      linkGoogle: (id: string, sub: string, privacyVersion: string, takeOver: boolean) => {
        const row = rows.find((r) => r.id === id)!;
        Object.assign(row, { google_sub: sub, email_verified_at: new Date() });
        if (takeOver) Object.assign(row, { password_hash: null, session_version: row.session_version + 1 });
        linked.push({ id, privacyVersion });
        return Promise.resolve(row);
      },
      createWithGoogle: (id: string, nickname: string, email: string, sub: string) => {
        const row = { ...rows[0]!, id, nickname, email, google_sub: sub, password_hash: null } as PlayerRow;
        rows.push(row);
        return Promise.resolve(row);
      },
    } as unknown as UserRepository;
    return { service: new AuthService(users, new InMemoryFactRepository(), google), rows, linked };
  }

  it("asks a new player for a nickname, suggested from the Google name, then creates a passwordless account", async () => {
    const { service, rows } = setupGoogle([{}]);
    expect(await service.googleSignIn("ada")).toEqual({ needsProfile: true, suggestedNickname: "Ada Lovelace" });
    const tokens = await service.googleSignIn("ada", { profile: { nickname: "Ada", privacyVersion: "2026-11-11" } });
    expect(tokens).toMatchObject({ player: { nickname: "Ada", email: "ada@example.com", hasPassword: false } });
    expect(rows.at(-1)).toMatchObject({ google_sub: "g-ada", password_hash: null });
  });

  it("signs a known Google account straight in", async () => {
    const { service } = setupGoogle([{ google_sub: "g-ada", email: "ada@example.com", nickname: "Ada" }]);
    expect(await service.googleSignIn("ada")).toMatchObject({ player: { id: "p0", nickname: "Ada", hasPassword: true } });
  });

  it("links Google to an account with a verified email after the notice, keeping its password", async () => {
    // Google proves the player owns the address, and so did the verified account: the same person.
    const { service, rows, linked } = setupGoogle([{ email: "ada@example.com", password_hash: "hash", email_verified_at: new Date() }]);
    expect(await service.googleSignIn("ada")).toEqual({ needsConsent: true, email: "ada@example.com", unverified: false });
    expect(rows[0]?.google_sub).toBeNull();
    expect(await service.googleSignIn("ada", { link: { privacyVersion: "v2" } })).toMatchObject({
      player: { id: "p0", hasPassword: true, emailVerified: true },
    });
    expect(rows[0]).toMatchObject({ google_sub: "g-ada", password_hash: "hash", session_version: 0 });
    // Google is a new way in: the notice accepted while linking is recorded.
    expect(linked).toEqual([{ id: "p0", privacyVersion: "v2" }]);
  });

  it("gives an account with an unverified email back to the owner of the address", async () => {
    // Whoever set the password never proved the address was theirs (it may be someone else's):
    // Google proves it now, so the old password stops working and its sessions end.
    const { service, rows } = setupGoogle([{ email: "ada@example.com", password_hash: "squatter-hash" }]);
    expect(await service.googleSignIn("ada")).toEqual({ needsConsent: true, email: "ada@example.com", unverified: true });
    expect(await service.googleSignIn("ada", { link: { privacyVersion: "v2" } })).toMatchObject({
      player: { id: "p0", hasPassword: false, emailVerified: true },
    });
    expect(rows[0]).toMatchObject({ google_sub: "g-ada", password_hash: null, session_version: 1 });
  });

  it("refuses an invalid token, a taken nickname, and works only when configured", async () => {
    const { service } = setupGoogle([{ nickname: "Ada" }]);
    await expect(service.googleSignIn("bad")).rejects.toThrow(UnauthorizedException);
    await expect(service.googleSignIn("new", { profile: { nickname: "ada", privacyVersion: "v" } })).rejects.toThrow(/Nickname/);
    const off = new AuthService({} as UserRepository, new InMemoryFactRepository(), null);
    await expect(off.googleSignIn("ada")).rejects.toThrow(/non è attivo/);
  });

  it("lets a passwordless account be deleted by typing its email, not by a password", async () => {
    const { service } = setupGoogle([{ email: "ada@example.com", password_hash: null }]);
    const users = (service as unknown as { users: { findById: unknown; deleteAccount: unknown } }).users;
    users.findById = () => Promise.resolve({ id: "p0", email: "ada@example.com", password_hash: null });
    users.deleteAccount = () => Promise.resolve();
    await expect(service.deleteAccount("p0", "anything")).rejects.toThrow(ForbiddenException);
    await expect(service.deleteAccount("p0", undefined, "other@example.com")).rejects.toThrow(ForbiddenException);
    await expect(service.deleteAccount("p0", undefined, " Ada@Example.com ")).resolves.toBeUndefined();
  });
});

describe("AuthService.updateProfile", () => {
  async function setupProfile(passwordHash: string | null) {
    process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
    process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
    const row: PlayerRow = {
      id: "me",
      nickname: "Me",
      email: "me@example.com",
      password_hash: passwordHash,
      avatar_id: "esploratore",
      intro_seen: true,
      session_version: 0,
      google_sub: passwordHash === null ? "g-me" : null,
      created_at: new Date(),
    };
    const users = {
      findById: (id: string) => Promise.resolve(id === "me" ? row : null),
      findByEmail: () => Promise.resolve(null),
      nicknameTaken: () => Promise.resolve(false),
      updateProfile: (id: string, nickname: string, email: string, avatarId: string) =>
        Promise.resolve(id === "me" ? Object.assign(row, { nickname, email, avatar_id: avatarId }) : null),
    } as unknown as UserRepository;
    return { service: new AuthService(users, new InMemoryFactRepository()), row };
  }

  it("changes nickname and avatar without the password", async () => {
    const { service, row } = await setupProfile(await bcrypt.hash("Password1", 4));
    await service.updateProfile("me", { nickname: "Nuovo", avatarId: "storico" });
    expect(row).toMatchObject({ nickname: "Nuovo", avatar_id: "storico" });
  });

  it("changes the email only with the current password, so a stolen session cannot move the account", async () => {
    const { service, row } = await setupProfile(await bcrypt.hash("Password1", 4));
    await expect(service.updateProfile("me", { email: "attacker@gmail.com" })).rejects.toThrow(ForbiddenException);
    await expect(service.updateProfile("me", { email: "attacker@gmail.com", currentPassword: "wrong" })).rejects.toThrow(ForbiddenException);
    expect(row.email).toBe("me@example.com");
    await service.updateProfile("me", { email: "new@example.com", currentPassword: "Password1" });
    expect(row.email).toBe("new@example.com");
  });

  it("keeps Google's email on an account that signs in with Google only", async () => {
    const { service, row } = await setupProfile(null);
    await expect(service.updateProfile("me", { email: "other@example.com" })).rejects.toThrow(/Google/);
    expect(row.email).toBe("me@example.com");
  });

  it("answers 401 for an account that no longer exists, not a server error", async () => {
    const { service } = await setupProfile(null);
    await expect(service.updateProfile("gone", { avatarId: "storico" })).rejects.toThrow(UnauthorizedException);
  });

  it("keeps what the device did not send: an avatar saved on one phone does not undo a nickname changed on another", async () => {
    const { service, row } = await setupProfile(await bcrypt.hash("Password1", 4));
    row.nickname = "CambiatoAltrove";
    await service.updateProfile("me", { avatarId: "storico" });
    expect(row).toMatchObject({ nickname: "CambiatoAltrove", email: "me@example.com", avatar_id: "storico" });
  });
});

describe("AuthService password reset by email (ADR 0012)", () => {
  async function setupReset(passwordHash: string | null = "hash") {
    const resets: { tokenHash: string; playerId: string; createdAt: Date; expiresAt: Date; usedAt?: Date }[] = [];
    const passwords = new Map<string, string>();
    const verified = new Set<string>();
    const row = { id: "me", email: "me@example.com", password_hash: passwordHash } as PlayerRow;
    const users = {
      findByEmail: (email: string) => Promise.resolve(email === row.email ? row : null),
      lastPasswordResetAt: (id: string) =>
        Promise.resolve(
          resets
            .filter((r) => r.playerId === id)
            .map((r) => r.createdAt)
            .sort((a, b) => b.getTime() - a.getTime())[0] ?? null,
        ),
      createPasswordReset: (playerId: string, tokenHash: string, expiresAt: Date) => {
        resets.push({ tokenHash, playerId, createdAt: new Date(), expiresAt });
        return Promise.resolve();
      },
      consumePasswordReset: (tokenHash: string) => {
        const r = resets.find((x) => x.tokenHash === tokenHash && !x.usedAt && x.expiresAt.getTime() > Date.now());
        if (!r) return Promise.resolve(null);
        r.usedAt = new Date();
        return Promise.resolve(r.playerId);
      },
      updatePassword: (id: string, hash: string) => {
        passwords.set(id, hash);
        return Promise.resolve({ ...row, id, password_hash: hash, session_version: 1 });
      },
      markEmailVerified: (id: string) => {
        verified.add(id);
        return Promise.resolve();
      },
    } as unknown as UserRepository;
    const sent: { to: string; subject: string; text: string }[] = [];
    const mailer = {
      send: (m: { to: string; subject: string; text: string }) => {
        sent.push(m);
        return Promise.resolve();
      },
    };
    const service = new AuthService(users, new InMemoryFactRepository(), null, mailer, "https://game.example");
    return { service, sent, resets, passwords, verified };
  }
  const linkToken = (text: string) => /\?reset=([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? "";

  it("sends a link to a known address and nothing to an unknown one, with the same answer", async () => {
    const { service, sent } = await setupReset();
    await expect(service.requestPasswordReset("nobody@example.com")).resolves.toBeUndefined();
    expect(sent).toEqual([]);
    await expect(service.requestPasswordReset("me@example.com")).resolves.toBeUndefined();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("me@example.com");
    expect(sent[0]?.text).toContain("https://game.example/?reset=");
  });

  it("keeps only the hash of the token, and the link sets the password once", async () => {
    const { service, sent, resets, passwords, verified } = await setupReset();
    await service.requestPasswordReset("me@example.com");
    const token = linkToken(sent[0]!.text);
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(resets[0]?.tokenHash).not.toContain(token);
    await service.resetPassword(token, "Nuova123");
    expect(await bcrypt.compare("Nuova123", passwords.get("me")!)).toBe(true);
    // The link reached the account's mailbox: the email is verified too.
    expect(verified.has("me")).toBe(true);
    await expect(service.resetPassword(token, "Altra1234")).rejects.toThrow(/non valido o scaduto/);
  });

  it("refuses an expired link", async () => {
    const { service, sent, resets } = await setupReset();
    await service.requestPasswordReset("me@example.com");
    resets[0]!.expiresAt = new Date(Date.now() - 1000);
    await expect(service.resetPassword(linkToken(sent[0]!.text), "Nuova123")).rejects.toThrow(/scaduto/);
  });

  it("sends at most one email every few minutes to the same account", async () => {
    const { service, sent } = await setupReset();
    await service.requestPasswordReset("me@example.com");
    await service.requestPasswordReset("me@example.com");
    expect(sent).toHaveLength(1);
  });

  it("tells a Google-only account how to sign in instead of sending a link", async () => {
    const { service, sent } = await setupReset(null);
    await service.requestPasswordReset("me@example.com");
    expect(sent[0]?.text).toContain("Continua con Google");
    expect(sent[0]?.text).not.toContain("?reset=");
  });

  it("answers 503 when no email service is configured", async () => {
    const service = new AuthService({} as UserRepository, new InMemoryFactRepository(), null, null);
    await expect(service.requestPasswordReset("me@example.com")).rejects.toThrow(/non è attivo/);
  });
});

describe("AuthService sessions end when the password changes (ADR 0008, amendment 2026-11-24)", () => {
  async function setupSessions() {
    process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
    process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
    const row: PlayerRow = {
      id: "me",
      nickname: "Me",
      email: "me@example.com",
      password_hash: await bcrypt.hash("Password1", 4),
      avatar_id: "esploratore",
      intro_seen: true,
      session_version: 0,
      google_sub: null,
      created_at: new Date(),
    };
    const users = {
      findById: (id: string) => Promise.resolve(id === "me" ? { ...row } : null),
      findByEmail: (email: string) => Promise.resolve(email === row.email ? { ...row } : null),
      updatePassword: (id: string, hash: string) => {
        Object.assign(row, { password_hash: hash, session_version: row.session_version + 1 });
        return Promise.resolve(id === "me" ? { ...row } : null);
      },
    } as unknown as UserRepository;
    return new AuthService(users, new InMemoryFactRepository());
  }

  it("refuses the refresh tokens issued before a password change, and keeps this device signed in", async () => {
    const service = await setupSessions();
    const phone = await service.login("me@example.com", "Password1");
    const laptop = await service.login("me@example.com", "Password1");
    await expect(service.refresh(laptop.refreshToken)).resolves.toMatchObject({ player: { id: "me" } });

    const changed = await service.changePassword("me", "Password1", "Nuova12345");
    await expect(service.refresh(laptop.refreshToken)).rejects.toThrow(/Accedi di nuovo/);
    await expect(service.refresh(phone.refreshToken)).rejects.toThrow(UnauthorizedException);
    // The device that changed the password got new tokens, which still work.
    await expect(service.refresh(changed.refreshToken)).resolves.toMatchObject({ player: { id: "me" } });
  });
});

describe("AuthService email verification (ADR 0011, amendment 2026-11-24)", () => {
  async function setupVerify() {
    process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
    process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
    const row: PlayerRow = {
      id: "me",
      nickname: "Me",
      email: "me@example.com",
      password_hash: "hash",
      avatar_id: "esploratore",
      intro_seen: true,
      session_version: 0,
      google_sub: null,
      email_verified_at: null,
      created_at: new Date(),
    };
    const tokens: { hash: string; email: string; createdAt: Date; usedAt?: Date }[] = [];
    const users = {
      findById: () => Promise.resolve({ ...row }),
      emailExists: () => Promise.resolve(false),
      nicknameTaken: () => Promise.resolve(false),
      create: () => Promise.resolve({ ...row }),
      createEmailVerification: (_id: string, email: string, hash: string) => {
        tokens.push({ hash, email, createdAt: new Date() });
        return Promise.resolve();
      },
      lastEmailVerificationAt: () => Promise.resolve(tokens.at(-1)?.createdAt ?? null),
      consumeEmailVerification: (hash: string) => {
        const t = tokens.find((x) => x.hash === hash && !x.usedAt);
        if (!t || t.email !== row.email) return Promise.resolve(false);
        t.usedAt = new Date();
        row.email_verified_at = new Date();
        return Promise.resolve(true);
      },
    } as unknown as UserRepository;
    const sent: { to: string; subject: string; text: string }[] = [];
    const mailer = {
      send: (m: { to: string; subject: string; text: string }) => {
        sent.push(m);
        return Promise.resolve();
      },
    };
    return { service: new AuthService(users, new InMemoryFactRepository(), null, mailer, "https://game.example"), row, sent };
  }
  const verifyToken = (text: string) => /\?verify=([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? "";

  it("sends a confirmation link at registration, and the link verifies the email once", async () => {
    const { service, row, sent } = await setupVerify();
    const tokens = await service.register("Me", "me@example.com", "Password1", "v");
    expect(tokens.player.emailVerified).toBe(false);
    expect(sent[0]).toMatchObject({ to: "me@example.com", subject: "Conferma il tuo indirizzo email su ArtDex" });
    const token = verifyToken(sent[0]!.text);
    await service.verifyEmail(token);
    expect(row.email_verified_at).not.toBeNull();
    await expect(service.verifyEmail(token)).rejects.toThrow(/non valido o scaduto/);
  });

  it("sends again from the profile at most every few minutes, and not to a verified email", async () => {
    const { service, row, sent } = await setupVerify();
    await service.resendVerification("me");
    await service.resendVerification("me");
    expect(sent).toHaveLength(1);
    row.email_verified_at = new Date();
    const { service: other, row: otherRow, sent: otherSent } = await setupVerify();
    otherRow.email_verified_at = new Date();
    await other.resendVerification("me");
    expect(otherSent).toEqual([]);
  });
});
