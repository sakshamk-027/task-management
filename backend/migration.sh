#!/usr/bin/env bash
# Bring the DB up to the head revision. Safe to call repeatedly:
# if the DB is already at head, this is a no-op (and exits 0 fast).
#
# Mirrors vm-api/migration.sh — prints the before/after revision IDs.
set -euo pipefail
cd "$(dirname "$0")"

green() { printf "\033[0;32m%s\033[0m\n" "$1"; }
red()   { printf "\033[0;31m%s\033[0m\n" "$1"; }
blue()  { printf "\033[0;34m%s\033[0m\n" "$1"; }
yellow(){ printf "\033[0;33m%s\033[0m\n" "$1"; }

# Pull the 12-char hex revision ID out of `alembic current` / `alembic heads`.
# Alembic's INFO lines go to stderr; we drop those and grep the actual revision.
get_rev() {
  poetry run alembic "$1" 2>/dev/null | grep -oE '^[a-f0-9]{12}' | head -1 || true
}

START=$(date +%s)
CURRENT=$(get_rev current)
HEAD=$(get_rev heads)

echo "  current : ${CURRENT:-(none — empty database)}"
echo "  head    : ${HEAD:-(none — no migrations defined)}"

if [ -z "${HEAD}" ]; then
  red "No head revision found. Are migrations defined under alembic/versions/?"
  exit 1
fi

if [ "${CURRENT}" = "${HEAD}" ]; then
  green "Already at head (${CURRENT}). Skipping."
  exit 0
fi

blue "==> alembic upgrade head"
poetry run alembic upgrade head

NEW=$(get_rev current)
DURATION=$(( $(date +%s) - START ))
green "Migration complete in ${DURATION}s. Now at: ${NEW}"
