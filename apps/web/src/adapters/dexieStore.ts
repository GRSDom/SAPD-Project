import Dexie, { type EntityTable } from "dexie";
import type { LocalStore, OutboxEntry, ProgressFact } from "@sapd/game-core";

/** `sent` is 0 while the server has not confirmed the fact and 1 afterwards (IndexedDB cannot index booleans). */
type Row = ProgressFact & { seq: number; sent: 0 | 1 };

class ProgressDb extends Dexie {
  facts!: EntityTable<Row, "seq">;

  constructor(name: string) {
    super(name);
    // `seq` keeps the order in which facts were appended; `id` is unique so a retry cannot duplicate a fact.
    this.version(1).stores({ facts: "++seq, &id" });
    // Version 2 adds the outbox flag. Facts stored by version 1 were never sent, and were recorded under rules version 1.
    this.version(2)
      .stores({ facts: "++seq, &id, sent" })
      .upgrade((tx) =>
        tx
          .table("facts")
          .toCollection()
          .modify((row: { sent?: number; rulesVersion?: number }) => {
            row.sent = 0;
            row.rulesVersion ??= 1;
          }),
      );
  }
}

const toFact = ({ seq, sent, ...fact }: Row): ProgressFact => {
  void seq;
  void sent;
  return fact as ProgressFact;
};

/** IndexedDB adapter for the LocalStore port (ADR 0001, 0002, 0005). One database per name. */
export function dexieLocalStore(name: string): LocalStore {
  const db = new ProgressDb(name);
  return {
    async loadFacts() {
      return (await db.facts.orderBy("seq").toArray()).map(toFact);
    },
    async appendFact(fact) {
      try {
        await db.facts.add({ ...fact, sent: 0 } as Row);
      } catch (error) {
        if (error instanceof Dexie.ConstraintError) return; // already stored
        throw error;
      }
    },
    async clearFacts() {
      await db.facts.clear();
    },
    async loadPending() {
      const rows = await db.facts.where("sent").equals(0).sortBy("seq");
      return rows.map((row): OutboxEntry => ({ seq: row.seq, fact: toFact(row) }));
    },
    async markSynced(ids) {
      await db.facts
        .where("id")
        .anyOf(ids as string[])
        .modify({ sent: 1 });
    },
    async discard(ids) {
      await db.facts
        .where("id")
        .anyOf(ids as string[])
        .delete();
    },
    async replaceConfirmed(facts) {
      await db.transaction("rw", db.facts, async () => {
        const onServer = new Map(facts.map((f) => [f.id, f]));
        const rows = await db.facts.toArray();
        const gone = rows.filter((row) => row.sent === 1 && !onServer.has(row.id)).map((row) => row.seq);
        const nowConfirmed = rows.filter((row) => row.sent === 0 && onServer.has(row.id)).map((row) => row.seq);
        const stored = new Set(rows.map((row) => row.id));
        await db.facts.bulkDelete(gone);
        await db.facts.where("seq").anyOf(nowConfirmed).modify({ sent: 1 });
        await db.facts.bulkAdd([...onServer.values()].filter((f) => !stored.has(f.id)).map((f) => ({ ...f, sent: 1 }) as Row));
      });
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
