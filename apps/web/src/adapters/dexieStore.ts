import Dexie, { type EntityTable } from "dexie";
import type { LocalStore, ProgressFact } from "@sapd/game-core";

type Row = ProgressFact & { seq: number };

class ProgressDb extends Dexie {
  facts!: EntityTable<Row, "seq">;

  constructor(name: string) {
    super(name);
    // `seq` keeps the order in which facts were appended; `id` is unique so a retry cannot duplicate a fact.
    this.version(1).stores({ facts: "++seq, &id" });
  }
}

/** IndexedDB adapter for the LocalStore port (ADR 0001, 0002, 0005). One database per name. */
export function dexieLocalStore(name: string): LocalStore {
  const db = new ProgressDb(name);
  return {
    async loadFacts() {
      const rows = await db.facts.orderBy("seq").toArray();
      return rows.map((row) => {
        const { seq, ...fact } = row;
        void seq;
        return fact as ProgressFact;
      });
    },
    async appendFact(fact) {
      try {
        await db.facts.add({ ...fact } as Row);
      } catch (error) {
        if (error instanceof Dexie.ConstraintError) return; // already stored
        throw error;
      }
    },
    async clearFacts() {
      await db.facts.clear();
    },
  };
}

/**
 * Asks the browser not to evict the stored facts under storage pressure. Best effort: the
 * answer depends on the browser and is not shown to the player.
 */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (await navigator.storage?.persisted?.()) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
