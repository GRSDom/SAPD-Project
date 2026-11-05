import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { HealthController } from "./health.controller.js";
import { FactsModule } from "./sync/facts.module.js";
import { SyncController } from "./sync/sync.controller.js";
import { SyncService } from "./sync/sync.service.js";
import { LeaderboardController, LeaderboardService } from "./leaderboard/leaderboard.controller.js";

@Module({
  imports: [AuthModule, FactsModule],
  controllers: [
    HealthController,
    SyncController,
    LeaderboardController // AGGIUNTO QUI
  ],
  providers: [
    SyncService,
    LeaderboardService, // AGGIUNTO QUI
  ],
})
export class AppModule { }