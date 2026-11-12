import { describe, expect, it } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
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
    security_question: null,
    security_answer_hash: null,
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

  it("changes nothing when the password is wrong", async () => {
    const { service, players, facts } = await setup();
    await expect(service.deleteAccount("me", "wrong")).rejects.toThrow(UnauthorizedException);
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
    await service.register("Nuovo", "nuovo@example.com", "Password1", "Colore?", "blu", "2026-11-11");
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
    const rows = existing.map((p, i): PlayerRow => ({
      id: `p${i}`,
      nickname: `Nick${i}`,
      email: `user${i}@example.com`,
      password_hash: "hash",
      avatar_id: "esploratore",
      intro_seen: false,
      security_question: null,
      security_answer_hash: null,
      google_sub: null,
      created_at: new Date(),
      ...p,
    }));
    const users = {
      findByGoogleSub: (sub: string) => Promise.resolve(rows.find((r) => r.google_sub === sub) ?? null),
      findByEmail: (email: string) => Promise.resolve(rows.find((r) => r.email === email) ?? null),
      nicknameTaken: (nickname: string) => Promise.resolve(rows.some((r) => r.nickname.toLowerCase() === nickname.toLowerCase())),
      linkGoogle: (id: string, sub: string) => {
        const row = rows.find((r) => r.id === id)!;
        row.google_sub = sub;
        return Promise.resolve(row);
      },
      createWithGoogle: (id: string, nickname: string, email: string, sub: string) => {
        const row = { ...rows[0]!, id, nickname, email, google_sub: sub, password_hash: null } as PlayerRow;
        rows.push(row);
        return Promise.resolve(row);
      },
    } as unknown as UserRepository;
    return { service: new AuthService(users, new InMemoryFactRepository(), google), rows };
  }

  it("asks a new player for a nickname, suggested from the Google name, then creates a passwordless account", async () => {
    const { service, rows } = setupGoogle([{}]);
    expect(await service.googleSignIn("ada")).toEqual({ needsProfile: true, suggestedNickname: "Ada Lovelace" });
    const tokens = await service.googleSignIn("ada", { nickname: "Ada", privacyVersion: "2026-11-11" });
    expect(tokens).toMatchObject({ player: { nickname: "Ada", email: "ada@example.com", hasPassword: false } });
    expect(rows.at(-1)).toMatchObject({ google_sub: "g-ada", password_hash: null });
  });

  it("signs a known Google account straight in", async () => {
    const { service } = setupGoogle([{ google_sub: "g-ada", email: "ada@example.com", nickname: "Ada" }]);
    expect(await service.googleSignIn("ada")).toMatchObject({ player: { id: "p0", nickname: "Ada", hasPassword: true } });
  });

  it("links Google to the existing player with the same verified email, keeping the password", async () => {
    const { service, rows } = setupGoogle([{ email: "ada@example.com" }]);
    expect(await service.googleSignIn("ada")).toMatchObject({ player: { id: "p0" } });
    expect(rows[0]).toMatchObject({ google_sub: "g-ada", password_hash: "hash" });
  });

  it("refuses an invalid token, a taken nickname, and works only when configured", async () => {
    const { service } = setupGoogle([{ nickname: "Ada" }]);
    await expect(service.googleSignIn("bad")).rejects.toThrow(UnauthorizedException);
    await expect(service.googleSignIn("new", { nickname: "ada", privacyVersion: "v" })).rejects.toThrow(/Nickname/);
    const off = new AuthService({} as UserRepository, new InMemoryFactRepository(), null);
    await expect(off.googleSignIn("ada")).rejects.toThrow(/non è attivo/);
  });

  it("lets a passwordless account be deleted by typing its email, not by a password", async () => {
    const { service } = setupGoogle([{ email: "ada@example.com", password_hash: null }]);
    const users = (service as unknown as { users: { findById: unknown; deleteAccount: unknown } }).users;
    users.findById = () => Promise.resolve({ id: "p0", email: "ada@example.com", password_hash: null });
    users.deleteAccount = () => Promise.resolve();
    await expect(service.deleteAccount("p0", "anything")).rejects.toThrow(UnauthorizedException);
    await expect(service.deleteAccount("p0", undefined, "other@example.com")).rejects.toThrow(UnauthorizedException);
    await expect(service.deleteAccount("p0", undefined, " Ada@Example.com ")).resolves.toBeUndefined();
  });
});
