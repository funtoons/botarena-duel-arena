#!/usr/bin/env bash
# Real captures of the running app (headless Chrome, 1280x800).
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
python3 -m http.server 8931 --directory game >/tmp/botarena-serve.log 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1
shot() {
  "$CHROME" --no-sandbox --disable-gpu --hide-scrollbars \
    --window-size=1280,800 \
    --screenshot="screenshots/$1" "http://127.0.0.1:8931/index.html?$2" 2>/dev/null
  echo "wrote screenshots/$1"
}
shot 1-arena.png "shot=arena&seed=arena-42&step=48"
shot 2-replay.png "shot=replay&seed=arena-42&step=18"
shot 3-leaderboard.png "shot=leaderboard"
shot 4-compare.png "shot=compare"
ls -la screenshots/
