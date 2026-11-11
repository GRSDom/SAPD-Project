import { Inject, Injectable } from "@nestjs/common";
import { luceraContentById, reconcile, snapshotOf, type ProgressFact, type SyncRequest, type SyncResponse } from "@sapd/game-core";
import { FACT_REPOSITORY, type FactRepository } from "./factRepository.js";

/** Applies a sync request with the same game-core rules the client runs (ADR 0005, 0007). */
@Injectable()
export class SyncService {
  constructor(@Inject(FACT_REPOSITORY) private readonly repository: FactRepository) {}

  async sync(request: SyncRequest): Promise<SyncResponse> {
    const held = await this.repository.load(request.playerId);
    const { results, accepted } = reconcile(request.playerId, held, request.events, luceraContentById);
    await this.repository.save(request.playerId, accepted);
    return { results, snapshot: snapshotOf([...held, ...accepted.map((e) => e.fact)], luceraContentById) };
  }

  /** Every fact accepted for the player, oldest first: what a device needs to restore the progress. */
  facts(playerId: string): Promise<readonly ProgressFact[]> {
    return this.repository.load(playerId);
  }

  /** The player's reset: the facts are erased, so the ranking forgets them too. */
  clear(playerId: string): Promise<void> {
    return this.repository.deleteAll(playerId);
  }
}
