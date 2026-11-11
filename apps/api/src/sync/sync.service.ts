import { Inject, Injectable } from "@nestjs/common";
import { luceraContentById, reconcile, snapshotOf, type SyncRequest, type SyncResponse } from "@sapd/game-core";
import { FACT_REPOSITORY, type FactRepository } from "./factRepository.js";

/** Applies a sync request with the same game-core rules the client runs (ADR 0005, 0007). */
@Injectable()
export class SyncService {
  constructor(@Inject(FACT_REPOSITORY) private readonly facts: FactRepository) {}

  async sync(request: SyncRequest): Promise<SyncResponse> {
    const held = await this.facts.load(request.playerId);
    const { results, accepted } = reconcile(request.playerId, held, request.events, luceraContentById);
    await this.facts.save(request.playerId, accepted);
    return { results, snapshot: snapshotOf([...held, ...accepted.map((e) => e.fact)], luceraContentById) };
  }
}
