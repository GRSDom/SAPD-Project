import { Controller, Get, Inject, Injectable, UseGuards } from "@nestjs/common";
import { luceraContentById, monthStartUtc, rankPlayers, type RankedPlayer } from "@sapd/game-core";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "../auth/jwt-auth.guard.js";
import { FACT_REPOSITORY, type FactRepository } from "../sync/factRepository.js";
import { USER_REPOSITORY } from "../auth/auth.tokens.js";
import type { UserRepository } from "../auth/userRepository.js";

/** One row of the ranking. The player id is never published: `isMe` tells the client which row is its own. */
export interface LeaderboardEntry {
  rank: number;
  isMe: boolean;
  points: number;
  stampedCount: number;
  quizCount: number;
  nickname: string;
  avatarId: string;
  badge?: string;
}

/** Rows published by the ranking (the caller's own row is added when it is further down). */
export const LEADERBOARD_SIZE = 20;

/**
 * How long a computed ranking is shared by every request. The ranking reads every fact of every
 * player of the month: computed for each request, 400 players opening it together saturated the
 * API in the load test of 2026-11-24 (timeouts after 30 s). A ranking up to 10 s old is fine; a
 * player's own numbers on the phone come from the phone.
 */
export const RANKING_CACHE_MS = 10_000;

interface Ranking {
  readonly rows: readonly RankedPlayer[];
  /** Nickname and avatar of the players in the top LEADERBOARD_SIZE. */
  readonly names: ReadonlyMap<string, { nickname: string; avatarId: string }>;
}

@Injectable()
export class LeaderboardService {
  private cached: { monthStart: number; at: number; ranking: Promise<Ranking> } | undefined;

  constructor(
    @Inject(FACT_REPOSITORY) private readonly factRepository: FactRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  /**
   * The ranking of the current calendar month (UTC), computed with the game-core scoring rule
   * (ADR 0010): the same points the players see on their phones. Only the best
   * LEADERBOARD_SIZE rows are published, plus the caller's own row if it is further down.
   */
  async getMonthlyLeaderboard(currentPlayerId: string, now: Date = new Date()): Promise<LeaderboardEntry[]> {
    const { rows, names } = await this.ranking(now);
    const shown = rows.filter((r, i) => i < LEADERBOARD_SIZE || r.playerId === currentPlayerId);
    return Promise.all(
      shown.map(async (r) => {
        const name = names.get(r.playerId) ?? (await this.publicName(r.playerId));
        return {
          rank: r.rank,
          isMe: r.playerId === currentPlayerId,
          points: r.points,
          stampedCount: r.stamps,
          quizCount: r.correctAnswers,
          ...name,
          ...(r.rank === 1 ? { badge: "👑 Leader" } : {}),
        };
      }),
    );
  }

  /** The month's ranking, computed once and shared for RANKING_CACHE_MS; concurrent requests wait for the same computation. */
  private ranking(now: Date): Promise<Ranking> {
    const monthStart = monthStartUtc(now).getTime();
    const at = Date.now();
    if (this.cached && this.cached.monthStart === monthStart && at - this.cached.at < RANKING_CACHE_MS) return this.cached.ranking;
    const ranking = this.compute(new Date(monthStart));
    this.cached = { monthStart, at, ranking };
    // A failed computation is not kept: the next request tries again.
    ranking.catch(() => {
      if (this.cached?.ranking === ranking) this.cached = undefined;
    });
    return ranking;
  }

  private async compute(monthStart: Date): Promise<Ranking> {
    const facts = await this.factRepository.loadActiveSince(monthStart);
    const rows = rankPlayers(facts, luceraContentById, monthStart);
    const top = rows.slice(0, LEADERBOARD_SIZE);
    const names = new Map(await Promise.all(top.map(async (r) => [r.playerId, await this.publicName(r.playerId)] as const)));
    return { rows, names };
  }

  /** What the ranking shows of a player; a player that cannot be read keeps the default name. */
  private async publicName(playerId: string): Promise<{ nickname: string; avatarId: string }> {
    try {
      const player = await this.userRepository.findById(playerId);
      return { nickname: player?.nickname || "Esploratore", avatarId: player?.avatar_id || "esploratore" };
    } catch {
      // One unreadable player must not fail the ranking.
      return { nickname: "Esploratore", avatarId: "esploratore" };
    }
  }
}

@Controller("leaderboard")
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getLeaderboard(@CurrentPlayer() player: AuthenticatedPlayer) {
    return this.leaderboardService.getMonthlyLeaderboard(player.id);
  }
}
