#!/usr/bin/env bash
# Souline — run the site locally in your browser.
# Usage:  ./start-local.sh            (serves on port 8000)
#         ./start-local.sh 3000       (custom port)

cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
URL="http://localhost:$PORT"

echo ""
echo "  Souline is starting at  $URL"
echo "  (leave this window open; press Ctrl+C to stop)"
echo ""

# Open the browser a moment after the server boots.
( sleep 1
  if command -v open       >/dev/null 2>&1; then open "$URL"
  elif command -v xdg-open  >/dev/null 2>&1; then xdg-open "$URL"
  fi ) >/dev/null 2>&1 &

# Serve the current folder with whatever is installed.
if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
  exec python -m http.server "$PORT"
elif command -v npx >/dev/null 2>&1; then
  exec npx --yes serve -l "$PORT" .
else
  echo "Couldn't find Python or Node. Install either one, then run this again."
  exit 1
fi
