#!/bin/sh
# Creates the read-only database account `sapd_lettura` for browsing the data (DBCode, psql), once.
# Run on the VM as root: sudo sh /opt/sapd/deploy/create-readonly-db-user.sh
# The password is generated here and written to /etc/sapd/readonly-db.env (root only, mode 600);
# it is never printed. Running it again does nothing if the file already exists.
set -eu

ENV_FILE=${ENV_FILE:-/etc/sapd/readonly-db.env}
DB_CONTAINER=${DB_CONTAINER:-sapd-db-1}
DB_NAME=${DB_NAME:-sapd}

if [ -f "$ENV_FILE" ]; then
  echo "$ENV_FILE already exists: the account is there. Delete the file and the role to start again."
  exit 0
fi

PASSWORD=$(openssl rand -hex 24)

# The file first: if it cannot be written, no account is left behind with a password nobody knows.
umask 077
mkdir -p "$(dirname "$ENV_FILE")"
printf 'DB_READONLY_USER=sapd_lettura\nDB_READONLY_PASSWORD=%s\n' "$PASSWORD" > "$ENV_FILE"
trap 'rm -f "$ENV_FILE"; echo "failed: nothing kept" >&2' EXIT

docker exec -i "$DB_CONTAINER" sh -c 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d '"$DB_NAME"' -v pw="$1"' sh "$PASSWORD" <<'SQL'
CREATE ROLE sapd_lettura LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'pw';
ALTER ROLE sapd_lettura SET default_transaction_read_only = on;
GRANT CONNECT ON DATABASE sapd TO sapd_lettura;
GRANT USAGE ON SCHEMA public TO sapd_lettura;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO sapd_lettura;
-- Tables the API creates later (new columns are already covered) can be read too.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO sapd_lettura;
SQL

trap - EXIT
echo "sapd_lettura created; password in $ENV_FILE"
