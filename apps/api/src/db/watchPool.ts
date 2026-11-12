import type pg from "pg";

/**
 * pg emits 'error' on the pool when an idle connection drops (PostgreSQL restarted, a network blip).
 * With no listener Node treats it as an uncaught exception and the whole API exits: every request
 * in flight failed and the container restarted. The pool replaces the connection by itself, so the
 * error is only logged, without anything from the players.
 */
export function watchPool(pool: pg.Pool, name: string): void {
  pool.on("error", (error: Error & { code?: string }) => {
    console.error(`[db:${name}] idle connection lost${error.code ? ` (${error.code})` : ""}: the pool will reconnect`);
  });
}
