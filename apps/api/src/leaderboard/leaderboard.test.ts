import { describe, expect, it } from "vitest";
import type { OutboxEntry } from "@sapd/game-core";
import { InMemoryFactRepository } from "../sync/factRepository.js";
import type { UserRepository } from "../auth/userRepository.js";
import { BadRequestException } from "@nestjs/common";
import { LeaderboardService, parsePeriod, RANKING_CACHE_MS } from "./leaderboard.controller.js";

const now = new Date("2026-11-20T12:00:00Z");
const visit = (id: string, poiId: string, at: string): OutboxEntry => ({ seq: 1, fact: { type: "poi:visited", id, poiId, at, rulesVersion: 1 } });
const answer = (id: string, poiId: string, questionId: string, choice: number, at: string): OutboxEntry => ({
  seq: 2,
  fact: { type: "quiz:answered", id, poiId, questionId, choice, at, rulesVersion: 1 },
});
const users = {
  findById: (id: string) => Promise.resolve(id === "p2" ? { nickname: "Due", avatar_id: "storico" } : null),
  listPublicProfiles: () => Promise.resolve([{ id: "p2", nickname: "Due", avatar_id: "storico", created_at: new Date("2026-11-01T00:00:00Z") }]),
} as unknown as UserRepository;

describe("LeaderboardService", () => {
  it("uses the game-core rule: a wrong answer scores nothing, a stamp from last week does not count this week", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("p1", [visit("a", "fasani", "2026-11-16T10:00:00Z"), answer("b", "fasani", "fasani-1", 0, "2026-11-16T10:01:00Z")]);
    await facts.save("p2", [
      visit("c", "fasani", "2026-11-13T10:00:00Z"),
      visit("d", "cattedrale", "2026-11-17T10:00:00Z"),
      answer("e", "fasani", "fasani-1", 1, "2026-11-17T10:05:00Z"),
    ]);
    const board = await new LeaderboardService(facts, users).getLeaderboard("p1", "weekly", now);
    expect(board.map((e) => [e.rank, e.nickname, e.points, e.stampedCount, e.quizCount, e.isMe])).toEqual([
      [1, "Due", 150, 1, 1, false],
      [2, "Giocatore", 100, 1, 0, true],
    ]);
  });

  it("global: sums every week, each place and question once; this week: a question right again counts again", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("veteran", [
      visit("v1", "fasani", "2026-10-05T10:00:00Z"),
      visit("v2", "cattedrale", "2026-10-05T11:00:00Z"),
      answer("v3", "fasani", "fasani-1", 1, "2026-10-05T10:05:00Z"),
      answer("v4", "fasani", "fasani-1", 1, "2026-11-18T10:05:00Z"),
    ]);
    await facts.save("p2", [visit("n1", "fasani", "2026-11-18T10:00:00Z")]);
    const service = new LeaderboardService(facts, users);
    const all = await service.getLeaderboard("p2", "global", now);
    expect(all.map((e) => [e.rank, e.points, e.stampedCount, e.quizCount, e.isMe])).toEqual([
      [1, 250, 2, 1, false],
      [2, 100, 1, 0, true],
    ]);
    const week = await service.getLeaderboard("p2", "weekly", now);
    expect(week.map((e) => [e.rank, e.points, e.stampedCount, e.quizCount, e.isMe])).toEqual([
      [1, 100, 1, 0, true],
      [2, 50, 0, 1, false],
    ]);
  });

  it("lists every player with a position: those with points, then those without in the order they joined", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("scored", [visit("v1", "fasani", "2026-11-17T10:00:00Z")]);
    await facts.save("last-month", [visit("v2", "fasani", "2026-10-05T10:00:00Z")]);
    const everyone = {
      findById: () => Promise.resolve(null),
      listPublicProfiles: () =>
        Promise.resolve([
          { id: "never", nickname: "Anna", avatar_id: "storico", created_at: new Date("2026-11-15T00:00:00Z") },
          { id: "last-month", nickname: "Bruno", avatar_id: "esploratore", created_at: new Date("2026-10-01T00:00:00Z") },
          { id: "scored", nickname: "Carla", avatar_id: "esploratore", created_at: new Date("2026-11-10T00:00:00Z") },
          { id: "me", nickname: "Dario", avatar_id: "esploratore", created_at: new Date("2026-11-02T00:00:00Z") },
        ]),
    } as unknown as UserRepository;
    const board = await new LeaderboardService(facts, everyone).getLeaderboard("me", "weekly", now);
    expect(board.map((e) => [e.rank, e.nickname, e.points, e.isMe])).toEqual([
      [1, "Carla", 100, false],
      [2, "Bruno", 0, false],
      [3, "Dario", 0, true],
      [4, "Anna", 0, false],
    ]);
    expect(JSON.stringify(board)).not.toMatch(/"(never|last-month|scored|me)"|playerId|player_id/);
  });
});

describe("LeaderboardService with no points yet", () => {
  it("fills the podium on a Monday morning, when nobody has points this week: the first to join come first", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("veteran", [visit("v1", "fasani", "2026-11-10T10:00:00Z")]);
    const profiles = {
      findById: () => Promise.resolve(null),
      listPublicProfiles: () =>
        Promise.resolve([
          { id: "veteran", nickname: "Vera", avatar_id: "storico", created_at: new Date("2026-11-01T00:00:00Z") },
          { id: "second", nickname: "Sara", avatar_id: "storico", created_at: new Date("2026-11-05T00:00:00Z") },
          { id: "third", nickname: "Tea", avatar_id: "storico", created_at: new Date("2026-11-09T00:00:00Z") },
        ]),
    } as unknown as UserRepository;
    const monday = new Date("2026-11-23T08:00:00Z");
    const board = await new LeaderboardService(facts, profiles).getLeaderboard("third", "weekly", monday);
    expect(board.map((e) => [e.rank, e.nickname, e.points])).toEqual([
      [1, "Vera", 0],
      [2, "Sara", 0],
      [3, "Tea", 0],
    ]);
  });
});

describe("LeaderboardService cache", () => {
  it("computes a ranking once for requests that come together, and again after RANKING_CACHE_MS", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("p1", [visit("a", "fasani", "2026-11-16T10:00:00Z")]);
    let loads = 0;
    const load = facts.loadActiveSince.bind(facts);
    facts.loadActiveSince = (since) => {
      loads++;
      return load(since);
    };
    const service = new LeaderboardService(facts, users);
    const boards = await Promise.all([
      service.getLeaderboard("p1", "weekly", now),
      service.getLeaderboard("p2", "weekly", now),
      service.getLeaderboard("p1", "weekly", now),
    ]);
    expect(loads).toBe(1);
    // The rows are shared; whose row is "mine" is decided per request.
    expect(boards[0][0]?.isMe).toBe(true);
    expect(boards[1][0]?.isMe).toBe(false);

    const realNow = Date.now;
    Date.now = () => realNow() + RANKING_CACHE_MS + 1;
    try {
      await service.getLeaderboard("p1", "weekly", now);
    } finally {
      Date.now = realNow;
    }
    expect(loads).toBe(2);
  });

  it("keeps the weekly and the global ranking apart", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("p1", [visit("a", "fasani", "2026-10-05T10:00:00Z")]);
    const service = new LeaderboardService(facts, users);
    expect((await service.getLeaderboard("p1", "weekly", now)).find((e) => e.isMe)).toBeUndefined();
    expect((await service.getLeaderboard("p1", "global", now))[0]).toMatchObject({ isMe: true, points: 100 });
  });
});

describe("parsePeriod", () => {
  it("reads weekly and global, and is the weekly ranking without the parameter", () => {
    expect(parsePeriod("weekly")).toBe("weekly");
    expect(parsePeriod("global")).toBe("global");
    expect(parsePeriod(undefined)).toBe("weekly");
  });

  it("refuses anything else", () => {
    for (const bad of ["month", "week", "", ["weekly", "global"]]) expect(() => parsePeriod(bad)).toThrow(BadRequestException);
  });
});
