import type { OutboxEntry, ProgressFact } from "@sapd/game-core";

/**
 * The facts of one player, read and written while that player's lock is held (`exclusive`). In
 * PostgreSQL every call runs on the connection that holds the lock, inside one transaction.
 */
export interface PlayerFacts {
  load(): Promise<readonly ProgressFact[]>;
  save(entries: readonly OutboxEntry[]): Promise<void>;
  deleteAll(): Promise<void>;
}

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
  /**
   * Runs `work` while no other `exclusive` of the same player runs. A sync reads the player's facts,
   * judges the new ones against them and writes the accepted ones: two syncs at once (two devices,
   * two tabs) both judged against the same old facts, so a question could be answered twice in a
   * week, and a reset between the read and the write was undone. `work` reads and writes through
   * the `PlayerFacts` it receives, never through the repository: in PostgreSQL that keeps the whole
   * step on one connection, so concurrent syncs cannot exhaust the pool waiting for a second one.
   */
  exclusive<T>(playerId: string, work: (facts: PlayerFacts) => Promise<T>): Promise<T>;
}

export const FACT_REPOSITORY = "FACT_REPOSITORY";

/** In-memory adapter: tests, and development without a database. Data is lost on restart. */
export class InMemoryFactRepository implements FactRepository {
  private readonly byPlayer = new Map<string, Map<string, ProgressFact>>();
  private readonly queues = new Map<string, Promise<unknown>>();

  exclusive<T>(playerId: string, work: (facts: PlayerFacts) => Promise<T>): Promise<T> {
    const facts: PlayerFacts = {
      load: () => this.load(playerId),
      save: (entries) => this.save(playerId, entries),
      deleteAll: () => this.deleteAll(playerId),
    };
    const result = (this.queues.get(playerId) ?? Promise.resolve()).then(() => work(facts));
    this.queues.set(
      playerId,
      result.catch(() => undefined),
    );
    return result;
  }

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
