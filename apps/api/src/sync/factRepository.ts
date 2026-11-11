import type { OutboxEntry, ProgressFact } from "@sapd/game-core";

/** Port of the server: where the accepted facts of each player are kept (ADR 0005, 0007). */
export interface FactRepository {
  /** Every fact accepted for the player, oldest first. */
  load(playerId: string): Promise<readonly ProgressFact[]>;
  /** Stores facts; a fact already stored for the player (same id) is ignored. */
  save(playerId: string, entries: readonly OutboxEntry[]): Promise<void>;
  /** Erases every fact of the player (the right to erasure when an account is deleted). */
  deleteAll(playerId: string): Promise<void>;
  /**
   * Every fact of every player who has at least one fact dated `since` or later: the ranking needs
   * the whole history of those players (a quiz answer counts only for a place stamped, maybe earlier).
   */
  loadActiveSince(since: Date): Promise<ReadonlyMap<string, readonly ProgressFact[]>>;
}

export const FACT_REPOSITORY = "FACT_REPOSITORY";

/** In-memory adapter: tests, and development without a database. Data is lost on restart. */
export class InMemoryFactRepository implements FactRepository {
  private readonly byPlayer = new Map<string, Map<string, ProgressFact>>();

  load(playerId: string): Promise<readonly ProgressFact[]> {
    return Promise.resolve([...(this.byPlayer.get(playerId)?.values() ?? [])]);
  }

  save(playerId: string, entries: readonly OutboxEntry[]): Promise<void> {
    const facts = this.byPlayer.get(playerId) ?? new Map<string, ProgressFact>();
    for (const { fact } of entries) if (!facts.has(fact.id)) facts.set(fact.id, fact);
    this.byPlayer.set(playerId, facts);
    return Promise.resolve();
  }

  deleteAll(playerId: string): Promise<void> {
    this.byPlayer.delete(playerId);
    return Promise.resolve();
  }

  loadActiveSince(since: Date): Promise<ReadonlyMap<string, readonly ProgressFact[]>> {
    const from = since.getTime();
    const active = new Map<string, readonly ProgressFact[]>();
    for (const [playerId, facts] of this.byPlayer) {
      const all = [...facts.values()];
      if (all.some((f) => Date.parse(f.at) >= from)) active.set(playerId, all);
    }
    return Promise.resolve(active);
  }
}
