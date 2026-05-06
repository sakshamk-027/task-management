#!/usr/bin/env bash
# Stop the Stride dev backend (kills whatever is listening on $PORT).
set -euo pipefail

PORT=${PORT:-8000}
PIDS=$(lsof -nP -iTCP:"${PORT}" -sTCP:LISTEN -t 2>/dev/null || true)

if [ -z "${PIDS}" ]; then
  echo "Nothing listening on port ${PORT}."
  exit 0
fi

echo "Stopping process(es) on :${PORT} -> ${PIDS}"
kill ${PIDS} 2>/dev/null || true
sleep 1
# Force-kill anything still around.
PIDS=$(lsof -nP -iTCP:"${PORT}" -sTCP:LISTEN -t 2>/dev/null || true)
[ -n "${PIDS}" ] && kill -9 ${PIDS} 2>/dev/null || true
echo "Done."
