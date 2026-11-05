import type { OutboxEntry, ProgressFact } from "@sapd/game-core";

/** Port of the server: where the accepted facts of each player are kept (ADR 0005, 0007). */
export interface FactRepository {
  /** Every fact accepted for the player, oldest first. */
  load(playerId: string): Promise<readonly ProgressFact[]>;
  /** Stores facts; a fact already stored for the player (same id) is ignored. */
  save(playerId: string, entries: readonly OutboxEntry[]): Promise<void>;
  /** Erases every fact of the player (the right to erasure when an account is deleted). */
  deleteAll(playerId: string): Promise<void>;
  /** Recupera le statistiche mensili per la classifica */
  getMonthlyStats(startOfMonth: Date): Promise<{ player_id: string, stamped_count: number, quiz_count: number }[]>;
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

  getMonthlyStats(startOfMonth: Date): Promise<{ player_id: string, stamped_count: number, quiz_count: number }[]> {
    const stats: { player_id: string, stamped_count: number, quiz_count: number }[] = [];

    for (const [playerId, factsMap] of this.byPlayer.entries()) {
      let stamped_count = 0;
      let quiz_count = 0;
      for (const fact of factsMap.values()) {
        const factDate = new Date(fact.at);
        if (factDate >= startOfMonth) {
          if (fact.type === "poi:visited") stamped_count++;
          if (fact.type === "quiz:answered") quiz_count++;
        }
      }
      if (stamped_count > 0 || quiz_count > 0) {
        stats.push({ player_id: playerId, stamped_count, quiz_count });
      }
    }

    return Promise.resolve(stats);
  }
}