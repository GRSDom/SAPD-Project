import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { luceraContentById, reconcile, snapshotOf, type ProgressFact, type SyncRequest, type SyncResponse } from "@sapd/game-core";
import { FACT_REPOSITORY, type FactRepository } from "./factRepository.js";
import { FOREIGN_KEY_VIOLATION } from "../db/factsBelongToPlayers.js";

/** Applies a sync request with the same game-core rules the client runs (ADR 0005, 0007). */
@Injectable()
export class SyncService {
  constructor(@Inject(FACT_REPOSITORY) private readonly repository: FactRepository) {}

  async sync(request: SyncRequest): Promise<SyncResponse> {
    const held = await this.repository.load(request.playerId);
    const { results, accepted } = reconcile(request.playerId, held, request.events, luceraContentById);
    try {
      await this.repository.save(request.playerId, accepted);
    } catch (error) {
      // The account was deleted while this device still had a valid token: nothing is stored, and
      // 401 sends the device back to the login (its refresh is refused too).
      if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) throw new UnauthorizedException("Account non trovato");
      throw error;
    }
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
