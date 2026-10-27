import type { ProgressFact } from "../domain/progress.js";
import type { LocalStore } from "../ports/index.js";

/** In-memory LocalStore: the fake adapter for tests (ADR 0002). */
export function memoryLocalStore(initial: readonly ProgressFact[] = []): LocalStore {
  let facts: ProgressFact[] = [...initial];
  return {
    loadFacts: () => Promise.resolve([...facts]),
    appendFact(fact) {
      if (!facts.some((f) => f.id === fact.id)) facts.push(fact);
      return Promise.resolve();
    },
    clearFacts() {
      facts = [];
      return Promise.resolve();
    },
  };
}
