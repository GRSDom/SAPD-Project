import { Controller, Get, Inject, Injectable, UseGuards } from "@nestjs/common";
import { luceraContentById, monthStartUtc, rankPlayers } from "@sapd/game-core";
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
}

/** Rows published by the ranking (the caller's own row is added when it is further down). */
export const LEADERBOARD_SIZE = 20;

@Injectable()
export class LeaderboardService {
    constructor(
        @Inject(FACT_REPOSITORY) private readonly factRepository: FactRepository,
        @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository
    ) { }

    /**
     * The ranking of the current calendar month (UTC), computed with the game-core scoring rule
     * (ADR 0010): the same points the players see on their phones. Only the best
     * LEADERBOARD_SIZE rows are published, plus the caller's own row if it is further down.
     */
    async getMonthlyLeaderboard(currentPlayerId: string, now: Date = new Date()) {
        const facts = await this.factRepository.loadActiveSince(monthStartUtc(now));
        const ranking = rankPlayers(facts, luceraContentById, monthStartUtc(now));
        const shown = ranking.filter((r, i) => i < LEADERBOARD_SIZE || r.playerId === currentPlayerId);

        const leaderboard: LeaderboardEntry[] = await Promise.all(
            shown.map(async (r) => {
                let nickname = "Esploratore";
                let avatarId = "esploratore";
                try {
                    const player = await this.userRepository.findById(r.playerId);
                    if (player) {
                        nickname = player.nickname || nickname;
                        avatarId = player.avatar_id || avatarId;
                    }
                } catch (error) {
                    // The row keeps its default nickname: one unreadable player must not fail the ranking.
                    void error;
                }
                return {
                    rank: r.rank,
                    isMe: r.playerId === currentPlayerId,
                    points: r.points,
                    stampedCount: r.stamps,
                    quizCount: r.correctAnswers,
                    nickname,
                    avatarId,
                };
            })
        );

        return leaderboard.map((entry) => ({ ...entry, badge: entry.rank === 1 ? "👑 Leader" : undefined }));
    }
}

@Controller("leaderboard")
export class LeaderboardController {
    constructor(private readonly leaderboardService: LeaderboardService) { }

    @Get()
    @UseGuards(JwtAuthGuard)
    getLeaderboard(@CurrentPlayer() player: AuthenticatedPlayer) {
        return this.leaderboardService.getMonthlyLeaderboard(player.id);
    }
}