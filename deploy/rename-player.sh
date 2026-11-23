#!/bin/sh
# Renames a player whose nickname should not be in the public ranking (open beta moderation).
# Run on the VM: sudo sh /opt/sapd/deploy/rename-player.sh "<current nickname>" "<new nickname>"
# The match ignores case. The new name shows in the ranking at once; the player's own device shows it
# after its next token refresh (at most 15 minutes). Nothing else of the account changes.
set -eu

OLD="${1:?usage: rename-player.sh <current nickname> <new nickname>}"
NEW="${2:?usage: rename-player.sh <current nickname> <new nickname>}"
DB_CONTAINER=${DB_CONTAINER:-sapd-db-1}
DB_NAME=${DB_NAME:-sapd}

docker exec -i "$DB_CONTAINER" sh -c 'psql -v ON_ERROR_STOP=1 -q -At -U "$POSTGRES_USER" -d '"$DB_NAME"' -v old="$1" -v new="$2"' sh "$OLD" "$NEW" <<'SQL'
SELECT CASE WHEN EXISTS (SELECT 1 FROM players WHERE LOWER(nickname) = LOWER(:'new') AND LOWER(nickname) <> LOWER(:'old'))
  THEN 'the new nickname is already taken: nothing changed' END;
UPDATE players SET nickname = :'new'
 WHERE LOWER(nickname) = LOWER(:'old')
   AND NOT EXISTS (SELECT 1 FROM players WHERE LOWER(nickname) = LOWER(:'new') AND LOWER(nickname) <> LOWER(:'old'))
RETURNING 'renamed: ' || :'old' || ' -> ' || nickname;
SQL
