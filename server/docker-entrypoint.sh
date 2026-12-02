#!/bin/sh
# Exit immediately if any unexpected command fails outside guarded retry blocks
set -e

# Build a URI-encoded PostgreSQL DATABASE_URL from split DB_* variables when DATABASE_URL is unset
if [ -z "$DATABASE_URL" ] && [ -n "$DB_HOST" ]; then
  # Percent-encode DB_PASSWORD via Node.js so special characters do not break connection URI parsing
  DB_PASS_ENC=$(node -e "process.stdout.write(encodeURIComponent(process.env.DB_PASSWORD || ''))")
  export DATABASE_URL="postgresql://${DB_USER:-postgres}:${DB_PASS_ENC}@${DB_HOST}:${DB_PORT:-5432}/${DB_NAME:-banana_game}?schema=public"
fi

# Retry configuration while waiting for PostgreSQL container readiness
MAX_RETRIES="${DB_WAIT_RETRIES:-30}"
RETRY_DELAY="${DB_WAIT_DELAY:-2}"
COUNT=0

# Synchronize Prisma schema against PostgreSQL at startup (--skip-generate reuses build-time client)
echo "Waiting for PostgreSQL and syncing Prisma schema..."
until npx prisma db push --skip-generate; do
  COUNT=$((COUNT + 1))
  if [ "$COUNT" -ge "$MAX_RETRIES" ]; then
    echo "ERROR: Failed to sync Prisma schema after $MAX_RETRIES attempts." >&2
    exit 1
  fi
  echo "PostgreSQL not ready yet (attempt $COUNT/$MAX_RETRIES). Retrying in ${RETRY_DELAY}s..."
  sleep "$RETRY_DELAY"
done

# Replace shell process (PID 1) with Node.js so SIGTERM/SIGINT signals reach Express gracefully
echo "Prisma schema synced. Starting Banana Rush API server..."
exec node src/index.js
