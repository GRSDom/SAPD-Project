import { describe, expect, it } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
import bcrypt from "bcrypt";
import { InMemoryFactRepository } from "../sync/factRepository.js";
import { AuthService } from "./auth.service.js";
import type { PlayerRow, UserRepository } from "./userRepository.js";

async function setup() {
  const player: PlayerRow = {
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
