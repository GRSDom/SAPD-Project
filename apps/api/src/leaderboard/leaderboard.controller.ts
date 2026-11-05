import { Controller, Get, Inject, Injectable, UseGuards } from "@nestjs/common";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "../auth/jwt-auth.guard.js";
import { FACT_REPOSITORY, type FactRepository } from "../sync/factRepository.js";
import { USER_REPOSITORY } from "../auth/auth.tokens.js";
import type { UserRepository } from "../auth/userRepository.js";

export interface StatRow {
    player_id: string;
    stamped_count: number;
    quiz_count: number;
}

/** One row of the ranking. The player id is never published: `isMe` tells the client which row is its own. */
export interface LeaderboardEntry {
    isMe: boolean;
    points: number;
    stampedCount: number;
    quizCount: number;
    nickname: string;
    avatarId: string;
}

@Injectable()
export class LeaderboardService {
    constructor(
        @Inject(FACT_REPOSITORY) private readonly factRepository: FactRepository,
        @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository
    ) { }

    async getMonthlyLeaderboard(currentPlayerId: string) {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const stats: StatRow[] = await this.factRepository.getMonthlyStats(startOfMonth);

        const leaderboard: LeaderboardEntry[] = await Promise.all(
            stats.map(async (row: StatRow) => {
                const points = (row.stamped_count * 100) + (row.quiz_count * 50);

                let nickname = "Esploratore";
                let avatarId = "esploratore";

                try {
                    const player = await this.userRepository.findById(row.player_id);
                    if (player) {
                        nickname = player.nickname || nickname;
                        avatarId = player.avatar_id || avatarId;
                    }
                } catch (error) {
                    // The row keeps its default nickname: one unreadable player must not fail the ranking.
                    void error;
                }

                return {
                    isMe: row.player_id === currentPlayerId,
                    points,
                    stampedCount: row.stamped_count,
                    quizCount: row.quiz_count,
                    nickname,
                    avatarId,
                };
            })
        );

        // Ordina per punti decrescenti
        leaderboard.sort((a: LeaderboardEntry, b: LeaderboardEntry) => b.points - a.points);

        // Assegna la posizione reale (rank) a TUTTI i giocatori
        return leaderboard.map((entry: LeaderboardEntry, index: number) => ({
            rank: index + 1,
            ...entry,
            badge: index === 0 ? "👑 Leader" : undefined
        }));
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