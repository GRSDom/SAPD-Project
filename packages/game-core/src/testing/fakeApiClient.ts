import type { PoiContent } from "../domain/content.js";
import type { ProgressFact } from "../domain/progress.js";
import { reconcile, snapshotOf, type SyncRequest, type SyncResponse } from "../domain/sync.js";
import type { ApiClient, Clock } from "../ports/index.js";

/** What goes wrong on the next calls. */
export interface NetworkFaults {
  /** The request never reaches the server. */
  failBeforeServer: number;
  /** The server processes the request but the answer is lost: the classic retry hazard. */
  failAfterServer: number;
}

/**
 * Fake ApiClient for tests (ADR 0002, 0005): an in-memory server that runs the same
 * `reconcile` as the real one, plus switches to lose requests or answers. Its clock is `clock`
 * when given; otherwise it agrees with the device (the latest date in the request).
 */
export function fakeApiClient(
  content: ReadonlyMap<string, PoiContent>,
  clock?: Clock,
): ApiClient & {
  readonly faults: NetworkFaults;
  readonly held: (playerId: string) => readonly ProgressFact[];
  readonly calls: () => number;
} {
  const heldByPlayer = new Map<string, ProgressFact[]>();
  const faults: NetworkFaults = { failBeforeServer: 0, failAfterServer: 0 };
  let calls = 0;
  return {
    faults,
    held: (playerId) => heldByPlayer.get(playerId) ?? [],
    calls: () => calls,
    sync(request: SyncRequest): Promise<SyncResponse> {
      calls++;
      if (faults.failBeforeServer > 0) {
        faults.failBeforeServer--;
        return Promise.reject(new Error("offline"));
      }
      const held = heldByPlayer.get(request.playerId) ?? [];
      const nowMs = clock ? clock.now().getTime() : Math.max(0, ...request.events.map((e) => Date.parse(e.fact.at)).filter((t) => !Number.isNaN(t)));
      const { results, accepted } = reconcile(request.playerId, held, request.events, content, nowMs);
      const all = [...held, ...accepted.map((e) => e.fact)];
      heldByPlayer.set(request.playerId, all);
      if (faults.failAfterServer > 0) {
        faults.failAfterServer--;
        return Promise.reject(new Error("response lost"));
      }
      return Promise.resolve({ results, snapshot: snapshotOf(all, content) });
    },
    facts(playerId) {
      calls++;
      if (faults.failBeforeServer > 0) {
        faults.failBeforeServer--;
        return Promise.reject(new Error("offline"));
      }
      return Promise.resolve([...(heldByPlayer.get(playerId) ?? [])]);
    },
    clearFacts(playerId) {
      calls++;
      if (faults.failBeforeServer > 0) {
        faults.failBeforeServer--;
        return Promise.reject(new Error("offline"));
      }
      heldByPlayer.delete(playerId);
      return Promise.resolve();
    },
  };
}
