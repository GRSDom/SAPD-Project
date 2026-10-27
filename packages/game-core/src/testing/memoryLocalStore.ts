import type { ProgressFact } from "../domain/progress.js";
import type { OutboxEntry } from "../domain/sync.js";
import type { LocalStore } from "../ports/index.js";

/**
 * In-memory LocalStore: the fake adapter for tests (ADR 0002). Facts passed in `initial`
 * are already confirmed by the server; the ones appended afterwards wait in the outbox.
 */
export function memoryLocalStore(initial: readonly ProgressFact[] = []): LocalStore {
  let rows: { seq: number; fact: ProgressFact; synced: boolean }[] = initial.map((fact, i) => ({ seq: i + 1, fact, synced: true }));
  let nextSeq = initial.length + 1;
  return {
    loadFacts: () => Promise.resolve(rows.map((r) => r.fact)),
    appendFact(fact) {
      if (!rows.some((r) => r.fact.id === fact.id)) rows.push({ seq: nextSeq++, fact, synced: false });
      return Promise.resolve();
    },
    clearFacts() {
      rows = [];
      return Promise.resolve();
    },
    loadPending: () => Promise.resolve(rows.filter((r) => !r.synced).map((r): OutboxEntry => ({ seq: r.seq, fact: r.fact }))),
    markSynced(ids) {
      for (const r of rows) if (ids.includes(r.fact.id)) r.synced = true;
      return Promise.resolve();
    },
    discard(ids) {
      rows = rows.filter((r) => !ids.includes(r.fact.id));
      return Promise.resolve();
    },
  };
}
