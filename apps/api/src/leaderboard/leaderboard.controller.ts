import { Controller, Get, Inject, Injectable } from "@nestjs/common";
import { FACT_REPOSITORY } from "../sync/factRepository.js";
import { USER_REPOSITORY } from "../auth/auth.tokens.js";

export interface StatRow {
    player_id: string;
    stamped_count: number;
    quiz_count: number;
}

export interface LeaderboardEntry {
    playerId: string;
    points: number;
    stampedCount: number;
    quizCount: number;
    nickname: string;
    avatarId: string;
}

@Injectable()
export class LeaderboardService {
    constructor(
        @Inject(FACT_REPOSITORY) private readonly factRepository: any,
        @Inject(USER_REPOSITORY) private readonly userRepository: any
    ) { }

    async getMonthlyLeaderboard() {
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
                    const pool = this.userRepository["pool"] || this.userRepository.pool;
                    if (pool) {
                        const res = await pool.query(
                            "SELECT nickname, avatar_id FROM players WHERE id = $1",
                            [row.player_id]
                        );
                        if (res.rows && res.rows.length > 0) {
                            nickname = res.rows[0].nickname || nickname;
                            avatarId = res.rows[0].avatar_id || avatarId;
                        }
                    }
                } catch (error) {
                    console.error(`Errore recupero utente per ID ${row.player_id}:`, error);
                }

                return {
                    playerId: row.player_id,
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
    getLeaderboard() {
        return this.leaderboardService.getMonthlyLeaderboard();
    }
}