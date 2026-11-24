import { describe, expect, it } from "vitest";
import type { OutboxEntry } from "@sapd/game-core";
import { InMemoryFactRepository } from "../sync/factRepository.js";
import type { UserRepository } from "../auth/userRepository.js";
import { LEADERBOARD_SIZE, LeaderboardService, RANKING_CACHE_MS } from "./leaderboard.controller.js";

const now = new Date("2026-11-20T12:00:00Z");
const visit = (id: string, poiId: string, at: string): OutboxEntry => ({ seq: 1, fact: { type: "poi:visited", id, poiId, at, rulesVersion: 1 } });
const answer = (id: string, poiId: string, questionId: string, choice: number, at: string): OutboxEntry => ({
  seq: 2,
  fact: { type: "quiz:answered", id, poiId, questionId, choice, at, rulesVersion: 1 },
});
const users = {
  findById: (id: string) => Promise.resolve(id === "p2" ? { nickname: "Due", avatar_id: "storico" } : null),
} as unknown as UserRepository;

describe("LeaderboardService", () => {
  it("uses the game-core rule: a wrong answer scores nothing, a stamp from last month does not count this month", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("p1", [visit("a", "fasani", "2026-11-02T10:00:00Z"), answer("b", "fasani", "fasani-1", 0, "2026-11-02T10:01:00Z")]);
    await facts.save("p2", [
      visit("c", "fasani", "2026-10-30T10:00:00Z"),
      visit("d", "cattedrale", "2026-11-03T10:00:00Z"),
      answer("e", "fasani", "fasani-1", 1, "2026-11-03T10:05:00Z"),
    ]);
    const board = await new LeaderboardService(facts, users).getMonthlyLeaderboard("p1", now);
    expect(board.map((e) => [e.rank, e.nickname, e.points, e.stampedCount, e.quizCount, e.isMe])).toEqual([
      [1, "Due", 150, 1, 1, false],
      [2, "Esploratore", 100, 1, 0, true],
    ]);
  });

  it("never publishes a player id and publishes at most LEADERBOARD_SIZE rows plus the caller's", async () => {
    const facts = new InMemoryFactRepository();
    for (let i = 0; i < LEADERBOARD_SIZE + 5; i++) {
      const pois = i < LEADERBOARD_SIZE + 4 ? ["fasani", "cattedrale"] : ["fasani"];
      await facts.save(
        `player-${i}`,
        pois.map((p, k) => visit(`v${i}-${k}`, p, "2026-11-05T10:00:00Z")),
      );
    }
    const board = await new LeaderboardService(facts, users).getMonthlyLeaderboard(`player-${LEADERBOARD_SIZE + 4}`, now);
    expect(board).toHaveLength(LEADERBOARD_SIZE + 1);
    expect(board.at(-1)).toMatchObject({ isMe: true, points: 100 });
    expect(JSON.stringify(board)).not.toMatch(/player-|playerId|player_id/);
  });
});

describe("LeaderboardService cache", () => {
  it("computes the month's ranking once for requests that come together, and again after RANKING_CACHE_MS", async () => {
    const facts = new InMemoryFactRepository();
    await facts.save("p1", [visit("a", "fasani", "2026-11-02T10:00:00Z")]);
    let loads = 0;
    const load = facts.loadActiveSince.bind(facts);
    facts.loadActiveSince = (since) => {
      loads++;
      return load(since);
    };
    const service = new LeaderboardService(facts, users);
    const boards = await Promise.all([
      service.getMonthlyLeaderboard("p1", now),
      service.getMonthlyLeaderboard("p2", now),
      service.getMonthlyLeaderboard("p1", now),
    ]);
    expect(loads).toBe(1);
    // The rows are shared; whose row is "mine" is decided per request.
    expect(boards[0][0]?.isMe).toBe(true);
    expect(boards[1][0]?.isMe).toBe(false);

    const realNow = Date.now;
    Date.now = () => realNow() + RANKING_CACHE_MS + 1;
    try {
      await service.getMonthlyLeaderboard("p1", now);
    } finally {
      Date.now = realNow;
    }
    expect(loads).toBe(2);
  });
});
