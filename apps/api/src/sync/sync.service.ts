import { Inject, Injectable, Optional, UnauthorizedException } from "@nestjs/common";
import { luceraContentById, reconcile, snapshotOf, type Clock, type ProgressFact, type SyncRequest, type SyncResponse } from "@sapd/game-core";
import { FACT_REPOSITORY, type FactRepository } from "./factRepository.js";
import { FOREIGN_KEY_VIOLATION } from "../db/factsBelongToPlayers.js";

/** Injection token of the server clock (optional: the system clock by default). */
export const SYNC_CLOCK = "SYNC_CLOCK";

/** Applies a sync request with the same game-core rules the client runs (ADR 0005, 0007). */
@Injectable()
export class SyncService {
  constructor(
    @Inject(FACT_REPOSITORY) private readonly repository: FactRepository,
    /** The server's clock, the reference for the dates of the facts; tests pass their own. */
    @Optional() @Inject(SYNC_CLOCK) private readonly clock: Clock = { now: () => new Date() },
  ) {}

  async sync(request: SyncRequest): Promise<SyncResponse> {
    // Read, judge and write as one step per player (FactRepository.exclusive).
    return this.repository.exclusive(request.playerId, async () => {
      const held = await this.repository.load(request.playerId);
      // The server's clock is the reference for the dates of the facts (ADR 0010, amended 2026-11-12).
      const { results, accepted } = reconcile(request.playerId, held, request.events, luceraContentById, this.clock.now().getTime());
      try {
        await this.repository.save(request.playerId, accepted);
      } catch (error) {
        // The account was deleted while this device still had a valid token: nothing is stored, and
        // 401 sends the device back to the login (its refresh is refused too).
        if ((error as { code?: string }).code === FOREIGN_KEY_VIOLATION) throw new UnauthorizedException("Account non trovato");
        throw error;
      }
      return { results, snapshot: snapshotOf([...held, ...accepted.map((e) => e.fact)], luceraContentById) };
    });
  }

  /** Every fact accepted for the player, oldest first: what a device needs to restore the progress. */
  facts(playerId: string): Promise<readonly ProgressFact[]> {
    return this.repository.load(playerId);
  }

  /** The player's reset: the facts are erased, so the ranking forgets them too. */
  clear(playerId: string): Promise<void> {
    // Not in the middle of a sync of the same player, which would write its batch back after the erase.
    return this.repository.exclusive(playerId, () => this.repository.deleteAll(playerId));
  }
}
