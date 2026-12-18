import pg from "pg";
import type { OutboxEntry, ProgressFact } from "@sapd/game-core";
import type { FactRepository, PlayerFacts } from "./factRepository.js";
import { FACTS_BELONG_TO_PLAYERS } from "../db/factsBelongToPlayers.js";
import { watchPool } from "../db/watchPool.js";

/** First key of the per-player advisory locks (any constant, the same everywhere). */
const PLAYER_LOCK_SPACE = 5_005;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS facts (
  player_id     text        NOT NULL,
  id            text        NOT NULL,
  seq           integer     NOT NULL,
  type          text        NOT NULL,
  poi_id        text        NOT NULL,
  question_id   text,
  choice        integer,
  at            timestamptz NOT NULL,
  rules_version integer     NOT NULL,
  received_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, id)
);
${FACTS_BELONG_TO_PLAYERS}`;

interface Row {
  id: string;
  type: ProgressFact["type"];
  poi_id: string;
  question_id: string | null;
  choice: number | null;
  at: Date;
  rules_version: number;
}

const toFact = (r: Row): ProgressFact => {
  const base = { id: r.id, poiId: r.poi_id, at: r.at.toISOString(), rulesVersion: r.rules_version };
  return r.type === "poi:visited"
    ? { type: "poi:visited", ...base }
    : { type: "quiz:answered", ...base, questionId: r.question_id ?? "", choice: r.choice ?? -1 };
};

/**
 * PostgreSQL adapter. No position is ever stored: a fact only says that a player visited a
 * place or answered a question (ADR 0005). \`ON CONFLICT DO NOTHING\` on (player, id) makes
 * a retry or two concurrent requests harmless.
 */
export class PostgresFactRepository implements FactRepository {
  private readonly pool: pg.Pool;
  private ready: Promise<unknown> | undefined;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
    watchPool(this.pool, "facts");
  }

  /**
   * A per-player advisory lock, taken inside a transaction on one connection and released by its
   * COMMIT or ROLLBACK (or when the connection drops). The key space keeps these locks apart from any
   * other use of advisory locks. Everything `work` reads and writes goes through that same connection:
   * when it asked the pool for a second one, ten syncs at once (the pool's size) each held a
   * connection and waited for another that never came, and the API hung until it was restarted.
   * The transaction also makes a sync all or nothing.
   */
  async exclusive<T>(playerId: string, work: (facts: PlayerFacts) => Promise<T>): Promise<T> {
    await this.init();
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1, hashtext($2))", [PLAYER_LOCK_SPACE, playerId]);
      const result = await work({
        load: () => loadFacts(client, playerId),
        save: (entries) => insertFacts(client, playerId, entries),
        deleteAll: () => deleteFacts(client, playerId),
      });
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** Creates the table on first use; a real migration tool comes when the schema has to change (ADR 0007). */
  private init(): Promise<unknown> {
    this.ready ??= this.pool.query(SCHEMA).catch((error: unknown) => {
      this.ready = undefined; // the database may come up later: try again on the next request
      throw error;
    });
    return this.ready;
  }

  async load(playerId: string): Promise<readonly ProgressFact[]> {
    await this.init();
    return loadFacts(this.pool, playerId);
  }

  async save(playerId: string, entries: readonly OutboxEntry[]): Promise<void> {
    if (entries.length === 0) return;
    await this.exclusive(playerId, (facts) => facts.save(entries));
  }

  async loadActiveSince(since: Date): Promise<ReadonlyMap<string, readonly ProgressFact[]>> {
    await this.init();
    const { rows } = await this.pool.query<Row & { player_id: string }>(
      `SELECT player_id, id, type, poi_id, question_id, choice, at, rules_version FROM facts
       WHERE player_id IN (SELECT DISTINCT player_id FROM facts WHERE at >= $1)
       ORDER BY player_id, received_at, seq`,
      [since],
    );
    const byPlayer = new Map<string, ProgressFact[]>();
    for (const r of rows) (byPlayer.get(r.player_id) ?? byPlayer.set(r.player_id, []).get(r.player_id)!).push(toFact(r));
    return byPlayer;
  }

  async deleteAll(playerId: string): Promise<void> {
    await this.init();
    await deleteFacts(this.pool, playerId);
  }
}

/** A pool or one of its connections: both answer `query`. */
type Queryable = Pick<pg.Pool, "query">;

async function loadFacts(db: Queryable, playerId: string): Promise<readonly ProgressFact[]> {
  const { rows } = await db.query<Row>(
    "SELECT id, type, poi_id, question_id, choice, at, rules_version FROM facts WHERE player_id = $1 ORDER BY received_at, seq",
    [playerId],
  );
  return rows.map(toFact);
}

/** Inserts on the caller's connection, inside the caller's transaction. */
async function insertFacts(db: Queryable, playerId: string, entries: readonly OutboxEntry[]): Promise<void> {
  for (const { seq, fact } of entries) {
    await db.query(
      `INSERT INTO facts (player_id, id, seq, type, poi_id, question_id, choice, at, rules_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (player_id, id) DO NOTHING`,
      [
        playerId,
        fact.id,
        seq,
        fact.type,
        fact.poiId,
        fact.type === "quiz:answered" ? fact.questionId : null,
        fact.type === "quiz:answered" ? fact.choice : null,
        fact.at,
        fact.rulesVersion,
      ],
    );
  }
}

async function deleteFacts(db: Queryable, playerId: string): Promise<void> {
  await db.query("DELETE FROM facts WHERE player_id = $1", [playerId]);
}
