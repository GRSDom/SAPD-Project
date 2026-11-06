import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module.js";
import { HealthController } from "./health.controller.js";
import { FactsModule } from "./sync/facts.module.js";
import { SyncController } from "./sync/sync.controller.js";
import { SyncService } from "./sync/sync.service.js";
import { LeaderboardController, LeaderboardService } from "./leaderboard/leaderboard.controller.js";
import { RATE_LIMITS } from "./rate-limits.js";

@Module({
  imports: [ThrottlerModule.forRoot(RATE_LIMITS), AuthModule, FactsModule],
  controllers: [
    HealthController,
    SyncController,
    LeaderboardController
  ],
  providers: [
    SyncService,
    LeaderboardService,
    // Every route is rate-limited per client address; auth routes have tighter limits (rate-limits.ts).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule { }