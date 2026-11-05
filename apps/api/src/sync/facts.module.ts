import { Module } from "@nestjs/common";
import { FACT_REPOSITORY, InMemoryFactRepository } from "./factRepository.js";
import { PostgresFactRepository } from "./postgresFactRepository.js";

/** One fact repository for the whole API: sync, the leaderboard and account deletion share it. */
@Module({
  providers: [
    {
      // PostgreSQL when DATABASE_URL is set (docker compose), otherwise memory (quick local runs).
      provide: FACT_REPOSITORY,
      useFactory: () => (process.env.DATABASE_URL ? new PostgresFactRepository(process.env.DATABASE_URL) : new InMemoryFactRepository()),
    },
  ],
  exports: [FACT_REPOSITORY],
})
export class FactsModule {}
