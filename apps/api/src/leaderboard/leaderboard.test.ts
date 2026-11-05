import { describe, expect, it } from "vitest";
import type { FactRepository } from "../sync/factRepository.js";
import type { UserRepository } from "../auth/userRepository.js";
import { LeaderboardService } from "./leaderboard.controller.js";

describe("LeaderboardService", () => {
  const stats = [
    { player_id: "p1", stamped_count: 1, quiz_count: 0 },
    { player_id: "p2", stamped_count: 3, quiz_count: 2 },
  ];
  const facts = { getMonthlyStats: () => Promise.resolve(stats) } as unknown as FactRepository;
  const users = {
    findById: (id: string) => Promise.resolve(id === "p2" ? { nickname: "Due", avatar_id: "storico" } : null),
  } as unknown as UserRepository;

  it("ranks by points and marks only the caller's own row", async () => {
    const board = await new LeaderboardService(facts, users).getMonthlyLeaderboard("p1");
    expect(board.map((e) => [e.rank, e.nickname, e.isMe])).toEqual([[1, "Due", false], [2, "Esploratore", true]]);
  });

  it("never publishes a player id", async () => {
    const board = await new LeaderboardService(facts, users).getMonthlyLeaderboard("p1");
    expect(JSON.stringify(board)).not.toMatch(/p1|p2|playerId|player_id/);
  });
});
