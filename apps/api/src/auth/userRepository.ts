import { Injectable } from "@nestjs/common";
import pg from "pg";

/** Minimal player record stored for authentication. The game progress lives in `facts`. */
export interface PlayerRow {
  id: string;
  nickname: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS players (
  id            text        PRIMARY KEY,
  nickname      text        NOT NULL,
  email         text        NOT NULL UNIQUE,
  password_hash text        NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
)`;

@Injectable()
export class UserRepository {
  private readonly pool: pg.Pool;
  private ready: Promise<unknown> | undefined;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
  }

  private init(): Promise<unknown> {
    this.ready ??= this.pool.query(SCHEMA).catch((error: unknown) => {
      this.ready = undefined;
      throw error;
    });
    return this.ready;
  }

  async findByEmail(email: string): Promise<PlayerRow | null> {
    await this.init();
    const { rows } = await this.pool.query<PlayerRow>(
      "SELECT id, nickname, email, password_hash, created_at FROM players WHERE email = $1",
      [email],
    );
    return rows[0] ?? null;
  }

  async emailExists(email: string): Promise<boolean> {
    await this.init();
    const { rows } = await this.pool.query<{ exists: boolean }>(
      "SELECT EXISTS(SELECT 1 FROM players WHERE email = $1) AS exists",
      [email],
    );
    return rows[0]?.exists ?? false;
  }

  async create(id: string, nickname: string, email: string, passwordHash: string): Promise<PlayerRow> {
    await this.init();
    const { rows } = await this.pool.query<PlayerRow>(
      `INSERT INTO players (id, nickname, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nickname, email, password_hash, created_at`,
      [id, nickname, email, passwordHash],
    );
    // biome-ignore lint: row guaranteed by INSERT RETURNING
    return rows[0]!;
  }
}
