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
  /** Raised when the password changes: refresh tokens of an older version are refused (ADR 0008). */
  session_version: number;
  /** When the player proved the email is theirs (link in the email, or Google); null until then (ADR 0011). */
  email_verified_at: Date | null;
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
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE players
ADD COLUMN IF NOT EXISTS avatar_id text NOT NULL DEFAULT 'esploratore';

ALTER TABLE players
ADD COLUMN IF NOT EXISTS intro_seen boolean NOT NULL DEFAULT false;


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
${FACTS_BELONG_TO_PLAYERS}

-- Password reset by email (ADR 0012): only the SHA-256 of each token is kept, so a copy of the
-- database cannot reset anyone's password; a token is used once and expires (expires_at).
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash  text        PRIMARY KEY,
  player_id   text        NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

CREATE INDEX IF NOT EXISTS password_resets_player ON password_resets (player_id, created_at);

-- The security question is gone (ADR 0012, amendment 2026-11-24): passwords are recovered by email
-- only, and the old questions and answer hashes are deleted, as data the game no longer needs.
ALTER TABLE players DROP COLUMN IF EXISTS security_question;
ALTER TABLE players DROP COLUMN IF EXISTS security_answer_hash;

-- Sessions end when the password changes (ADR 0008, amendment 2026-11-24): the tokens carry this
-- number, and a refresh token with an older one is refused.
ALTER TABLE players ADD COLUMN IF NOT EXISTS session_version integer NOT NULL DEFAULT 0;

-- Email verification (ADR 0011, amendment 2026-11-24): when the player proved the address is theirs.
-- Accounts that sign in with Google proved it to Google, so they count as verified from the start.
ALTER TABLE players ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
UPDATE players SET email_verified_at = created_at WHERE email_verified_at IS NULL AND google_sub IS NOT NULL;

CREATE TABLE IF NOT EXISTS email_verifications (
  token_hash  text        PRIMARY KEY,
  player_id   text        NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  email       text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz
);

CREATE INDEX IF NOT EXISTS email_verifications_player ON email_verifications (player_id, created_at);
`;

/** What the ranking needs of a player. `created_at` orders the players without points, and is never published. */
export interface PublicProfile {
  id: string;
  nickname: string;
  avatar_id: string;
  created_at: Date;
}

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
              avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at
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
              avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at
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

  async create(id: string, nickname: string, email: string, passwordHash: string, privacyVersion: string): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `INSERT INTO players (
        id, nickname, email, password_hash,
        privacy_version, privacy_accepted_at
      )
      VALUES ($1, $2, $3, $4, $5, now())
      RETURNING id, nickname, email, password_hash,
                avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at`,
      [id, nickname, email, passwordHash, privacyVersion],
    );

    return rows[0]!;
  }

  /** The updated player, or null when the account no longer exists. */
  async updateProfile(id: string, nickname: string, email: string, avatarId: string, introSeen?: boolean): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players
       SET nickname = $2,
           email_verified_at = CASE WHEN email = $3 THEN email_verified_at ELSE NULL END,
           email = $3,
           avatar_id = $4,
           intro_seen = COALESCE($5, intro_seen)
       WHERE id = $1
       RETURNING id, nickname, email, password_hash,
                 avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at`,
      [id, nickname, email, avatarId, introSeen ?? null],
    );

    return rows[0] ?? null;
  }

  async findByGoogleSub(sub: string): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `SELECT id, nickname, email, password_hash,
              avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at
       FROM players
       WHERE google_sub = $1`,
      [sub],
    );

    return rows[0] ?? null;
  }

  /**
   * Links a Google account to an existing player, who accepted the notice. Google proved the email,
   * so it is verified now. `takeOver`: the email was not verified, so whoever set the password did
   * not prove the address is theirs; the password stops working and every session ends (ADR 0011).
   */
  async linkGoogle(id: string, sub: string, privacyVersion: string, takeOver: boolean): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players
       SET google_sub = $2, privacy_version = $3, privacy_accepted_at = now(), email_verified_at = now(),
           password_hash = CASE WHEN $4 THEN NULL ELSE password_hash END,
           session_version = session_version + CASE WHEN $4 THEN 1 ELSE 0 END
       WHERE id = $1
       RETURNING id, nickname, email, password_hash,
              avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at`,
      [id, sub, privacyVersion, takeOver],
    );

    if (!rows[0]) throw new Error("Account non trovato");
    return rows[0];
  }

  /** A new player who signs in with Google: no password. */
  async createWithGoogle(id: string, nickname: string, email: string, sub: string, privacyVersion: string): Promise<PlayerRow> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `INSERT INTO players (id, nickname, email, google_sub, privacy_version, privacy_accepted_at, email_verified_at)
       VALUES ($1, $2, $3, $4, $5, now(), now())
       RETURNING id, nickname, email, password_hash,
              avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at`,
      [id, nickname, email, sub, privacyVersion],
    );

    return rows[0]!;
  }

  /** Keeps the hash of a new reset token for the player. */
  async createPasswordReset(playerId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.init();
    await this.pool.query("INSERT INTO password_resets (token_hash, player_id, expires_at) VALUES ($1, $2, $3)", [tokenHash, playerId, expiresAt]);
  }

  /** When the player last asked for a reset email, to send at most one every few minutes. */
  async lastPasswordResetAt(playerId: string): Promise<Date | null> {
    await this.init();
    const { rows } = await this.pool.query<{ at: Date | null }>("SELECT max(created_at) AS at FROM password_resets WHERE player_id = $1", [playerId]);
    return rows[0]?.at ?? null;
  }

  /**
   * Uses a reset token: the player it belongs to when it is unused and not expired, otherwise null.
   * One statement marks it used, so the same link cannot change the password twice; then every
   * other token of the player is dropped (an older email must not work any more either).
   */
  async consumePasswordReset(tokenHash: string): Promise<string | null> {
    await this.init();
    const { rows } = await this.pool.query<{ player_id: string }>(
      "UPDATE password_resets SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING player_id",
      [tokenHash],
    );
    const playerId = rows[0]?.player_id ?? null;
    if (playerId) await this.pool.query("DELETE FROM password_resets WHERE player_id = $1 AND token_hash <> $2", [playerId, tokenHash]);
    return playerId;
  }

  /** What the ranking needs of every player: id, nickname, avatar and when they joined, oldest first. */
  async listPublicProfiles(): Promise<PublicProfile[]> {
    await this.init();
    const { rows } = await this.pool.query<PublicProfile>("SELECT id, nickname, avatar_id, created_at FROM players ORDER BY created_at, id");
    return rows;
  }

  /** Keeps the hash of a new email verification token, for the address it was sent to. */
  async createEmailVerification(playerId: string, email: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await this.init();
    await this.pool.query("INSERT INTO email_verifications (token_hash, player_id, email, expires_at) VALUES ($1, $2, $3, $4)", [
      tokenHash,
      playerId,
      email,
      expiresAt,
    ]);
  }

  /** When the player was last sent a verification email, to send at most one every few minutes. */
  async lastEmailVerificationAt(playerId: string): Promise<Date | null> {
    await this.init();
    const { rows } = await this.pool.query<{ at: Date | null }>("SELECT max(created_at) AS at FROM email_verifications WHERE player_id = $1", [playerId]);
    return rows[0]?.at ?? null;
  }

  /**
   * Uses a verification token once: the player's email is verified when the token is unused, not
   * expired, and was sent to the address the account still has. Returns whether it was.
   */
  async consumeEmailVerification(tokenHash: string): Promise<boolean> {
    await this.init();
    const { rows } = await this.pool.query<{ player_id: string; email: string }>(
      "UPDATE email_verifications SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING player_id, email",
      [tokenHash],
    );
    const used = rows[0];
    if (!used) return false;
    const verified = await this.pool.query("UPDATE players SET email_verified_at = now() WHERE id = $1 AND email = $2", [used.player_id, used.email]);
    return (verified.rowCount ?? 0) > 0;
  }

  /** The player proved the email another way (the link of a password reset). */
  async markEmailVerified(id: string): Promise<void> {
    await this.init();
    await this.pool.query("UPDATE players SET email_verified_at = now() WHERE id = $1 AND email_verified_at IS NULL", [id]);
  }

  /**
   * Sets a new password and ends every session: the session version goes up, so the refresh tokens
   * issued before are refused. Returns the player with the new version, or null when it is gone.
   */
  async updatePassword(id: string, newHash: string): Promise<PlayerRow | null> {
    await this.init();

    const { rows } = await this.pool.query<PlayerRow>(
      `UPDATE players SET password_hash = $2, session_version = session_version + 1 WHERE id = $1
       RETURNING id, nickname, email, password_hash,
                 avatar_id, intro_seen, session_version, google_sub, email_verified_at, created_at`,
      [id, newHash],
    );
    return rows[0] ?? null;
  }

  async deleteAccount(id: string): Promise<void> {
    await this.init();

    await this.pool.query("DELETE FROM players WHERE id = $1", [id]);
  }
}
