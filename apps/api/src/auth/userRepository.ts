import { Injectable } from "@nestjs/common";
import pg from "pg";
import { FACTS_BELONG_TO_PLAYERS } from "../db/factsBelongToPlayers.js";
import { watchPool } from "../db/watchPool.js";

export interface PlayerRow {
  id: string;
  nickname: string;
  email: string;
  /** Null for accounts that sign in with Google only (ADR 0011). */
  password_hash: string | null;
  avatar_id: string;
  intro_seen: boolean;
  security_question: string | null;
  security_answer_hash: string | null;
  /** Google's stable account id, when the player signs in with Google (ADR 0011). */
  google_sub: string | null;
  created_at: Date;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS players (
  id text PRIMARY KEY,
  nickname text NOT NULL,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  avatar_id text NOT NULL DEFAULT 'esploratore',
  intro_seen boolean NOT NULL DEFAULT false,
  security_question text,
  security_answer_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE players
ADD COLUMN IF NOT EXISTS avatar_id text NOT NULL DEFAULT 'esploratore';

ALTER TABLE players
ADD COLUMN IF NOT EXISTS intro_seen boolean NOT NULL DEFAULT false;

ALTER TABLE players
ADD COLUMN IF NOT EXISTS security_question text;

ALTER TABLE players
ADD COLUMN IF NOT EXISTS security_answer_hash text;

-- Which privacy notice the player accepted at registration, and when (GDPR art. 7(1): the consent
-- must be demonstrable). Accounts created before the notice existed have NULL.
ALTER TABLE players
ADD COLUMN IF NOT EXISTS privacy_version text;

ALTER TABLE players
ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamptz;

-- Sign in with Google (ADR 0011): the Google account id, unique, and no password for those accounts.
ALTER TABLE players
ADD COLUMN IF NOT EXISTS google_sub text;

CREATE UNIQUE INDEX IF NOT EXISTS players_google_sub_key ON players (google_sub) WHERE google_sub IS NOT NULL;

ALTER TABLE players
ALTER COLUMN password_hash DROP NOT NULL;

-- One nickname per player, whatever the case: the check before the INSERT alone let two
-- registrations at the same moment take the same name. Skipped while duplicates exist (a development
-- database), so the API still starts; production had none when it was added (2026-11-12).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM players GROUP BY LOWER(nickname) HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS players_nickname_lower_key ON players (LOWER(nickname));
  END IF;
END $$;
${FACTS_BELONG_TO_PLAYERS}`;

@Injectable()
export class UserRepository {
  private readonly pool: pg.Pool;
  private ready: Promise<unknown> | undefined;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
    watchPool(this.pool, "players");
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
      `SELECT id, nickname, email, password_hash,
              avatar_id, intro_seen, security_question,
              security_answer_hash, google_sub, created_at
       FROM players
       WHERE email = $1`,
      [email],
    );

    return rows[0] ?? null;
  }

  async findById(id: string): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `SELECT id, nickname, email, password_hash,
              avatar_id, intro_seen, security_question,
              security_answer_hash, google_sub, created_at
       FROM players
       WHERE id = $1`,
      [id],
    );

    return rows[0] ?? null;
  }

  async emailExists(email: string): Promise<boolean> {
    await this.init();

    const { rows } = await this.pool.query<{ exists: boolean }>("SELECT EXISTS(SELECT 1 FROM players WHERE email = $1) AS exists", [email]);

    return rows[0]?.exists ?? false;
  }

  /** Whether another player already uses the nickname (case-insensitive). */
  async nicknameTaken(nickname: string, exceptId?: string): Promise<boolean> {
    await this.init();

    const { rows } = await this.pool.query<{ exists: boolean }>(
      "SELECT EXISTS(SELECT 1 FROM players WHERE LOWER(nickname) = LOWER($1) AND ($2::text IS NULL OR id <> $2)) AS exists",
      [nickname, exceptId ?? null],
    );

    return rows[0]?.exists ?? false;
  }

  async create(
    id: string,
    nickname: string,
    email: string,
    passwordHash: string,
    securityQuestion: string,
    securityAnswerHash: string,
    privacyVersion: string,
  ): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `INSERT INTO players (
        id, nickname, email, password_hash,
        security_question, security_answer_hash,
        privacy_version, privacy_accepted_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, now())
      RETURNING id, nickname, email, password_hash,
                avatar_id, intro_seen, security_question,
                security_answer_hash, google_sub, created_at`,
      [id, nickname, email, passwordHash, securityQuestion, securityAnswerHash, privacyVersion],
    );

    return rows[0]!;
  }

  /** The updated player, or null when the account no longer exists. */
  async updateProfile(id: string, nickname: string, email: string, avatarId: string, introSeen?: boolean): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players
       SET nickname = $2,
           email = $3,
           avatar_id = $4,
           intro_seen = COALESCE($5, intro_seen)
       WHERE id = $1
       RETURNING id, nickname, email, password_hash,
                 avatar_id, intro_seen, security_question,
                 security_answer_hash, google_sub, created_at`,
      [id, nickname, email, avatarId, introSeen ?? null],
    );

    return rows[0] ?? null;
  }

  async findByGoogleSub(sub: string): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `SELECT id, nickname, email, password_hash,
              avatar_id, intro_seen, security_question,
              security_answer_hash, google_sub, created_at
       FROM players
       WHERE google_sub = $1`,
      [sub],
    );

    return rows[0] ?? null;
  }

  /** Links a Google account to an existing player, who confirmed with the password and accepted the notice. */
  async linkGoogle(id: string, sub: string, privacyVersion: string): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players SET google_sub = $2, privacy_version = $3, privacy_accepted_at = now() WHERE id = $1
       RETURNING id, nickname, email, password_hash,
              avatar_id, intro_seen, security_question,
              security_answer_hash, google_sub, created_at`,
      [id, sub, privacyVersion],
    );

    if (!rows[0]) throw new Error("Utente non trovato");
    return rows[0];
  }

  /** A new player who signs in with Google: no password and no security question. */
  async createWithGoogle(id: string, nickname: string, email: string, sub: string, privacyVersion: string): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `INSERT INTO players (id, nickname, email, google_sub, privacy_version, privacy_accepted_at)
       VALUES ($1, $2, $3, $4, $5, now())
       RETURNING id, nickname, email, password_hash,
              avatar_id, intro_seen, security_question,
              security_answer_hash, google_sub, created_at`,
      [id, nickname, email, sub, privacyVersion],
    );

    return rows[0]!;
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
