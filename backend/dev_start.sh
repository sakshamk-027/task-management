#!/usr/bin/env bash
# One-command local dev startup for the Stride backend.
# Mirrors vm-api/dev_start.sh, adapted for local (non-Docker) Postgres.
#
# Steps:
#   1. Verify Postgres is reachable on $POSTGRES_PORT (default 5432).
#   2. poetry install (idempotent).
#   3. ./migration.sh — checks current vs head; only runs upgrade if behind.
#      Prints both revision IDs so you can see what was applied.
#   4. uvicorn with --reload on $PORT (default 8000).
set -euo pipefail
cd "$(dirname "$0")"

POSTGRES_PORT=${POSTGRES_PORT:-5432}
PORT=${PORT:-8000}

green() { printf "\033[0;32m%s\033[0m\n" "$1"; }
red()   { printf "\033[0;31m%s\033[0m\n" "$1"; }
blue()  { printf "\033[0;34m%s\033[0m\n" "$1"; }

blue "==> Checking Postgres on localhost:${POSTGRES_PORT}"
if ! lsof -nP -iTCP:"${POSTGRES_PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  red "Postgres is not listening on ${POSTGRES_PORT}."
  echo "Start it with:  brew services start postgresql@16"
  exit 1
fi
green "Postgres is up."

blue "==> poetry install"
poetry install --no-root --quiet

blue "==> Migrations"
./migration.sh

blue "==> uvicorn (port ${PORT})"
exec poetry run uvicorn app.main:app --reload --port "${PORT}"
