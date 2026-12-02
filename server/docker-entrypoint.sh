#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ] && [ -n "$DB_HOST" ]; then
  DB_PASS_ENC=$(node -e "process.stdout.write(encodeURIComponent(process.env.DB_PASSWORD || ''))")
  export DATABASE_URL="postgresql://${DB_USER:-postgres}:${DB_PASS_ENC}@${DB_HOST}:${DB_PORT:-5432}/${DB_NAME:-banana_game}?schema=public"
fi

MAX_RETRIES="${DB_WAIT_RETRIES:-30}"
RETRY_DELAY="${DB_WAIT_DELAY:-2}"
COUNT=0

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

echo "Prisma schema synced. Starting Banana Rush API server..."
exec node src/index.js
