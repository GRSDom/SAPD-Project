import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { HealthController } from "./health.controller.js";
import { FACT_REPOSITORY, InMemoryFactRepository } from "./sync/factRepository.js";
import { PostgresFactRepository } from "./sync/postgresFactRepository.js";
import { SyncController } from "./sync/sync.controller.js";
import { SyncService } from "./sync/sync.service.js";
import { LeaderboardController, LeaderboardService } from "./leaderboard/leaderboard.controller.js";

@Module({
  imports: [AuthModule],
  controllers: [
    HealthController,
    SyncController,
    LeaderboardController // AGGIUNTO QUI
  ],
  providers: [
    SyncService,
    LeaderboardService, // AGGIUNTO QUI
    {
      provide: FACT_REPOSITORY,
      useFactory: () => (process.env.DATABASE_URL ? new PostgresFactRepository(process.env.DATABASE_URL) : new InMemoryFactRepository()),
    },
  ],
})
export class AppModule { }