import { Injectable } from "@nestjs/common";
import pg from "pg";

export interface PlayerRow {
  id: string;
  nickname: string;
  email: string;
  password_hash: string;
  avatar_id: string;
  created_at: Date;
}

// Aggiunto l'ALTER TABLE per forzare la creazione della colonna se la tabella esiste già
const SCHEMA = `
CREATE TABLE IF NOT EXISTS players (
  id            text        PRIMARY KEY,
  nickname      text        NOT NULL,
  email         text        NOT NULL UNIQUE,
  password_hash text        NOT NULL,
  avatar_id     text        NOT NULL DEFAULT 'esploratore',
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE players ADD COLUMN IF NOT EXISTS avatar_id text NOT NULL DEFAULT 'esploratore';
`;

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
      "SELECT id, nickname, email, password_hash, avatar_id, created_at FROM players WHERE email = $1",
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
       RETURNING id, nickname, email, password_hash, avatar_id, created_at`,
      [id, nickname, email, passwordHash],
    );
    return rows[0]!;
  }

  async updateProfile(id: string, nickname: string, email: string, avatarId: string): Promise<PlayerRow> {
    await this.init();
    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players 
       SET nickname = $2, email = $3, avatar_id = $4 
       WHERE id = $1 
       RETURNING id, nickname, email, password_hash, avatar_id, created_at`,
      [id, nickname, email, avatarId],
    );
    if (!rows[0]) throw new Error("Utente non trovato");
    return rows[0];
  }

  async updatePassword(id: string, newHash: string): Promise<void> {
    await this.init();
    await this.pool.query("UPDATE players SET password_hash = $2 WHERE id = $1", [id, newHash]);
  }

  async deleteAccount(id: string): Promise<void> {
    await this.init();
    await this.pool.query("DELETE FROM players WHERE id = $1", [id]);
  }
}