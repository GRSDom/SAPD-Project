import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { HealthController } from "./health.controller.js";
import { FACT_REPOSITORY, InMemoryFactRepository } from "./sync/factRepository.js";
import { PostgresFactRepository } from "./sync/postgresFactRepository.js";
import { SyncController } from "./sync/sync.controller.js";
import { SyncService } from "./sync/sync.service.js";

@Module({
  imports: [AuthModule],
  controllers: [HealthController, SyncController],
  providers: [
    SyncService,
    {
      // PostgreSQL when DATABASE_URL is set (docker compose), otherwise memory (quick local runs).
      provide: FACT_REPOSITORY,
      useFactory: () => (process.env.DATABASE_URL ? new PostgresFactRepository(process.env.DATABASE_URL) : new InMemoryFactRepository()),
    },
  ],
})
export class AppModule {}
