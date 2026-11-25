import { BadRequestException, Controller, Get, Inject, Injectable, Query, UseGuards } from "@nestjs/common";
import { luceraContentById, NO_SCORE, periodScore, periodStart, RANKING_PERIODS, rankPlayers, type RankedPlayer, type RankingPeriod } from "@sapd/game-core";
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

/**
 * How long a computed ranking is shared by every request. A ranking reads every fact of every
 * player in it: computed for each request, 400 players opening it together saturated the
 * API in the load test of 2026-11-24 (timeouts after 30 s). A ranking up to 10 s old is fine; a
 * player's own numbers on the phone come from the phone.
 */
export const RANKING_CACHE_MS = 10_000;

interface Ranking {
  readonly rows: readonly RankedPlayer[];
  /** Nickname and avatar of every player. */
  readonly names: ReadonlyMap<string, { nickname: string; avatarId: string }>;
}

@Injectable()
export class LeaderboardService {
  /** One shared computation per ranking; `since` tells whether it is still this week's. */
  private readonly cached = new Map<RankingPeriod, { since: number; at: number; ranking: Promise<Ranking> }>();

  constructor(
    @Inject(FACT_REPOSITORY) private readonly factRepository: FactRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  /**
   * The ranking of a period, computed with game-core's rules (ADR 0010, amendment 2026-11-25): this
   * week's or the global one, the same points the players see on their phones. Every player is
   * listed and has a position: more points first, then whoever reached them first; players with no
   * points follow in the order they joined.
   */
  async getLeaderboard(currentPlayerId: string, period: RankingPeriod, now: Date = new Date()): Promise<LeaderboardEntry[]> {
    const { rows, names } = await this.ranking(period, now);
    return Promise.all(
      rows.map(async (r) => {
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

  /** A period's ranking, computed once and shared for RANKING_CACHE_MS; concurrent requests wait for the same computation. */
  private ranking(period: RankingPeriod, now: Date): Promise<Ranking> {
    // The weekly ranking reads the players with a fact this week; the global one reads everyone.
    const since = periodStart(period, now.getTime());
    const at = Date.now();
    const cached = this.cached.get(period);
    if (cached && cached.since === since && at - cached.at < RANKING_CACHE_MS) return cached.ranking;
    const ranking = this.compute(period, new Date(since), now);
    this.cached.set(period, { since, at, ranking });
    // A failed computation is not kept: the next request tries again.
    ranking.catch(() => {
      if (this.cached.get(period)?.ranking === ranking) this.cached.delete(period);
    });
    return ranking;
  }

  private async compute(period: RankingPeriod, since: Date, now: Date): Promise<Ranking> {
    const [facts, profiles] = await Promise.all([this.factRepository.loadActiveSince(since), this.userRepository.listPublicProfiles()]);
    // Every account is ranked, with or without points in the period (game-core decides the order).
    const joinedAt = new Map(profiles.map((p) => [p.id, new Date(p.created_at).getTime()] as const));
    const ids = new Set([...joinedAt.keys(), ...facts.keys()]);
    const rows = rankPlayers(
      [...ids].map((playerId) => {
        const own = facts.get(playerId);
        return { playerId, score: own ? periodScore(period, own, luceraContentById, now.getTime()) : NO_SCORE, joinedAt: joinedAt.get(playerId) ?? 0 };
      }),
    );
    const names = new Map(profiles.map((p) => [p.id, { nickname: p.nickname || "Giocatore", avatarId: p.avatar_id || "esploratore" }] as const));
    return { rows, names };
  }

  /** What the ranking shows of a player; a player that cannot be read keeps the default name. */
  private async publicName(playerId: string): Promise<{ nickname: string; avatarId: string }> {
    try {
      const player = await this.userRepository.findById(playerId);
      return { nickname: player?.nickname || "Giocatore", avatarId: player?.avatar_id || "esploratore" };
    } catch {
      // One unreadable player must not fail the ranking.
      return { nickname: "Giocatore", avatarId: "esploratore" };
    }
  }
}

/** `?period=weekly|global`; without it, this week's ranking (what versions of the app before the switch get). */
export function parsePeriod(value: unknown): RankingPeriod {
  if (value === undefined) return "weekly";
  const period = RANKING_PERIODS.find((p) => p === value);
  if (!period) throw new BadRequestException("period must be weekly or global");
  return period;
}

@Controller("leaderboard")
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getLeaderboard(@CurrentPlayer() player: AuthenticatedPlayer, @Query("period") period?: unknown) {
    return this.leaderboardService.getLeaderboard(player.id, parsePeriod(period));
  }
}
