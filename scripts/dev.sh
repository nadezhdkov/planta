#!/usr/bin/env bash
# Starts the dev server, unless one is already running for this folder (Vite refuses a second one).
set -euo pipefail
cd "$(dirname "$0")/.."
here=$(pwd -P)
for pid in $(pgrep -f 'node_modules/.bin/vite' || true); do
  [ "$(readlink "/proc/$pid/cwd" 2>/dev/null)" = "$here" ] || continue
  args=$(tr '\0' ' ' < "/proc/$pid/cmdline")
  case "$args" in *preview*) continue ;; esac
  port=$(sed -n 's/.*--port \([0-9]*\).*/\1/p' <<< "$args")
  echo "O planta já está rodando em http://localhost:${port:-5173}/ (processo $pid)."
  echo "Abra esse endereço, ou pare o servidor com: kill $pid"
  exit 1
done
exec node_modules/.bin/vite --port "${PORT:-5173}"
