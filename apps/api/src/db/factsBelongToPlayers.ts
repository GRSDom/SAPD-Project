/**
 * The facts of a player belong to the player's account: deleting the account deletes them in the
 * same statement (ON DELETE CASCADE), and a fact for an account that no longer exists is refused
 * (foreign-key violation 23503) instead of being written back by a late sync from another device.
 *
 * The two tables are created by two repositories that start lazily, in any order, so both run this
 * block: whichever finds both tables adds the constraint once. NOT VALID skips checking rows already
 * there (a development database may hold facts of accounts deleted before this rule); every new or
 * deleted row is checked. Production had no orphan facts when the rule was added (2026-11-12).
 */
export const FACTS_BELONG_TO_PLAYERS = `
DO $$
BEGIN
  IF to_regclass('facts') IS NOT NULL AND to_regclass('players') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'facts_player_fk') THEN
    ALTER TABLE facts ADD CONSTRAINT facts_player_fk
      FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;
`;

/** PostgreSQL error code of a foreign-key violation. */
export const FOREIGN_KEY_VIOLATION = "23503";
