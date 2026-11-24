import { useCallback, useEffect, useRef, useState } from "react";
import { restoreProgress, retryDelayMs, syncOutbox, type ApiClient, type LocalStore, type RejectReason } from "@sapd/game-core";

export type SyncStatus = "idle" | "syncing" | "offline";

export interface SyncState {
  readonly status: SyncStatus;
  /** Facts recorded on this device that the server has not confirmed yet. */
  readonly pending: number;
  /** Ids of those facts, so the interface can tell a confirmed stamp from one still waiting. */
  readonly pendingIds: ReadonlySet<string>;
  /** Facts the server refused and the player has not dismissed yet; they were removed from the progress. */
  readonly refused: number;
  /** The player has read the refusal notice. */
  readonly dismissRefused: () => void;
  /** Asks for a sync now (after a new fact); safe to call at any time. */
  readonly request: () => void;
  /** Runs `work` when no sync round is running, and keeps rounds out until it ends (the reset). */
  readonly exclusive: <T>(work: () => Promise<T>) => Promise<T>;
  /** Starts a round now, to count the outbox again. */
  readonly wake: () => void;
}

const PERIOD_MS = 60_000;
/** How often the facts recorded on other devices are fetched again while the app stays open. */
const RESTORE_EVERY_MS = 10 * 60_000;

/**
 * Drives the game-core sync use cases: restores the facts the server holds (on start, then every
 * few minutes) and sends the outbox on start, after each new fact, when the browser comes back
 * online or the page becomes visible, and periodically; after a failure it waits longer each time
 * (ADR 0005). Timers and browser events are platform code, so they live here
 * and not in game-core.
 */
export function useSync(
  store: LocalStore | undefined,
  api: ApiClient,
  playerId: string | undefined,
  ready: boolean,
  onRejected: (reasons: readonly RejectReason[]) => void,
  /** Facts recorded elsewhere arrived on this device. */
  onRestored: () => void,
): SyncState {
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [pending, setPending] = useState(0);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [refused, setRefused] = useState(0);
  const failures = useRef(0);
  const running = useRef(false);
  const again = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onRejectedRef = useRef(onRejected);
  onRejectedRef.current = onRejected;
  const onRestoredRef = useRef(onRestored);
  onRestoredRef.current = onRestored;
  const restoredAt = useRef<number | undefined>(undefined);

  const run = useRef<() => Promise<void>>(() => Promise.resolve());
  // One sync round or one reset at a time: a reset that ran while a restore was in flight was undone
  // by the restore's answer, read before the reset, which wrote every fact back.
  const lock = useRef<Promise<unknown>>(Promise.resolve());
  // Across the tabs of the same browser too (Web Locks, when available): two tabs share one IndexedDB,
  // and a restore read in one tab before the other confirmed a fact deleted that fact for a while.
  const exclusive = useCallback(
    <T>(work: () => Promise<T>): Promise<T> => {
      const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
      const run = () => (locks && playerId ? locks.request(`sapd-sync-${playerId}`, work) : work());
      const result = lock.current.then(run);
      lock.current = result.catch(() => undefined);
      return result;
    },
    [playerId],
  );

  useEffect(() => {
    if (!store || !playerId || !ready) return;
    let stopped = false;
    restoredAt.current = undefined;

    const schedule = (ms: number) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void run.current(), ms);
    };

    run.current = async () => {
      if (stopped) return;
      if (running.current) {
        again.current = true;
        return;
      }
      running.current = true;
      try {
        await exclusive(round);
      } catch {
        // The device's storage failed (IndexedDB closed or blocked): show it as offline and try again.
        failures.current++;
        setStatus("offline");
        schedule(retryDelayMs(failures.current));
      } finally {
        running.current = false;
        if (stopped) clearTimeout(timer.current);
      }
    };

    const round = async () => {
      const refreshPending = async () => {
        const entries = await store.loadPending();
        setPending(entries.length);
        setPendingIds(new Set(entries.map((e) => e.fact.id)));
        return entries.length;
      };
      await refreshPending();
      if (restoredAt.current === undefined || Date.now() - restoredAt.current > RESTORE_EVERY_MS) {
        setStatus("syncing");
        try {
          const added = await restoreProgress(store, api, playerId);
          restoredAt.current = Date.now();
          if (added > 0) onRestoredRef.current();
        } catch {
          failures.current++;
          setStatus("offline");
          schedule(retryDelayMs(failures.current));
          return;
        }
      }
      for (;;) {
        again.current = false;
        await refreshPending();
        setStatus("syncing");
        let outcome;
        try {
          outcome = await syncOutbox(store, api, playerId);
        } catch {
          failures.current++;
          setStatus("offline");
          schedule(retryDelayMs(failures.current));
          return;
        }
        failures.current = 0;
        if (outcome && outcome.rejected.length > 0) {
          setRefused((n) => n + outcome.rejected.length);
          onRejectedRef.current(outcome.rejected.map((r) => r.reason));
        }
        const left = await refreshPending();
        setStatus("idle");
        if (outcome && outcome.deferred === outcome.sent) {
          // The server answered but took nothing (every fact refused for now, for example a phone
          // clock ahead): do not spin, try again later like after a failure. Counting what was
          // confirmed, not the outbox size, so facts recorded during the request do not look like
          // a failure.
          failures.current++;
          schedule(retryDelayMs(failures.current));
          return;
        }
        if (left === 0 && !again.current) break;
      }
      schedule(PERIOD_MS);
    };

    const wake = () => void run.current();
    const onVisible = () => document.visibilityState === "visible" && wake();
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", onVisible);
    wake();
    return () => {
      stopped = true;
      clearTimeout(timer.current);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [store, api, playerId, ready]);

  const request = useCallback(() => {
    setPending((n) => n + 1);
    void run.current();
  }, []);

  const dismissRefused = useCallback(() => setRefused(0), []);

  // After a reset: count the outbox again (empty now) without waiting for the next round.
  const wake = useCallback(() => void run.current(), []);

  return { status, pending, pendingIds, refused, dismissRefused, request, exclusive, wake };
}
