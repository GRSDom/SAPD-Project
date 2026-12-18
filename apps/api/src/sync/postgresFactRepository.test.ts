import { describe, expect, it } from "vitest";
import type { OutboxEntry } from "@sapd/game-core";
import { PostgresFactRepository } from "./postgresFactRepository.js";

/**
 * A pool with a single connection that fails, instead of waiting for ever, when a second one is
 * asked for while the first is out: the situation that hung the API when ten syncs arrived at once.
 */
function fakePool(failOn?: RegExp) {
  const log: string[] = [];
  let out = false;
  const client = {
    query(sql: string) {
      const text = sql.trim().split(/\s+/).slice(0, 2).join(" ");
      log.push(`client: ${text}`);
      if (failOn?.test(sql)) return Promise.reject(Object.assign(new Error("boom"), { code: "23503" }));
      return Promise.resolve({ rows: [] });
    },
    release() {
      out = false;
    },
  };
  const pool = {
    query(sql: string) {
      if (out) return Promise.reject(new Error("pool exhausted: a second connection was asked for"));
      log.push(`pool: ${sql.trim().split(/\s+/).slice(0, 2).join(" ")}`);
      return Promise.resolve({ rows: [] });
    },
    connect() {
      if (out) return Promise.reject(new Error("pool exhausted: a second connection was asked for"));
      out = true;
      return Promise.resolve(client);
    },
    on() {},
  };
  return { pool, log };
}

function repositoryWith(pool: ReturnType<typeof fakePool>["pool"]) {
  const repository = new PostgresFactRepository("postgres://unused");
  Object.assign(repository, { pool });
  return repository;
}

const entry: OutboxEntry = {
  seq: 1,
  fact: { type: "poi:visited", id: "f1", poiId: "fasani", at: "2026-11-16T10:00:00Z", rulesVersion: 1 },
};

describe("PostgresFactRepository.exclusive", () => {
  it("reads and writes on the connection that holds the lock, in one transaction", async () => {
    const { pool, log } = fakePool();
    const repository = repositoryWith(pool);
    await repository.exclusive("p1", async (facts) => {
      await facts.load();
      await facts.save([entry]);
    });
    expect(log.filter((l) => l.startsWith("client"))).toEqual([
      "client: BEGIN",
      "client: SELECT pg_advisory_xact_lock($1,",
      "client: SELECT id,",
      "client: INSERT INTO",
      "client: COMMIT",
    ]);
  });

  it("rolls back and lets the error through when a write fails", async () => {
    const { pool, log } = fakePool(/INSERT/);
    const repository = repositoryWith(pool);
    await expect(repository.exclusive("p1", (facts) => facts.save([entry]))).rejects.toMatchObject({ code: "23503" });
    expect(log.at(-1)).toBe("client: ROLLBACK");
  });

  it("releases the connection, so the next sync can run", async () => {
    const { pool } = fakePool();
    const repository = repositoryWith(pool);
    await repository.exclusive("p1", (facts) => facts.deleteAll());
    await expect(repository.exclusive("p2", (facts) => facts.load())).resolves.toEqual([]);
  });
});
