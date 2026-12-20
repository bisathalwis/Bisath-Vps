#!/usr/bin/env bash
# One-time setup for the studio. Safe to re-run — it skips whatever is already there.
#   bash studio/setup.sh
set -euo pipefail
cd "$(dirname "$0")"
STUDIO=$(pwd)

say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
die() { printf '\n\033[31mSTOP: %s\033[0m\n' "$*" >&2; exit 1; }

say "1/5  Checking what's installed"
need() {
  command -v "$1" >/dev/null 2>&1 || die "$1 is not installed. $2"
  printf '  %-8s %s\n' "$1" "$($1 --version 2>&1 | head -1)"
}
need node   "Install Node 18 or newer from https://nodejs.org"
need npm    "It comes with Node."
need python3 "Install Python 3.10 or newer from https://python.org"
need ffmpeg "Install ffmpeg:  macOS 'brew install ffmpeg'  ·  Ubuntu/WSL 'sudo apt install ffmpeg'"

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
[ "$NODE_MAJOR" -ge 18 ] || die "Node $NODE_MAJOR is too old. The renderer needs Node 18 or newer."

say "2/5  Node packages (three.js + Playwright)"
(cd template && npm install --no-audit --no-fund)

say "3/5  Chromium for the renderer (about 150 MB, once)"
(cd template && npx playwright install chromium) \
  || (cd template && npx playwright install --with-deps chromium) \
  || die "Chromium would not install. On Ubuntu/WSL try: sudo npx playwright install-deps chromium"

say "4/5  Python packages"
PIP="python3 -m pip install --quiet"
$PIP --user numpy soundfile pillow 2>/dev/null \
  || $PIP --break-system-packages numpy soundfile pillow \
  || die "pip could not install numpy, soundfile and pillow."
# faster-whisper is only needed for the voice transcript check. It is big, so it may fail; that is survivable.
$PIP --user faster-whisper 2>/dev/null || $PIP --break-system-packages faster-whisper 2>/dev/null \
  || echo "  (faster-whisper not installed — the voice transcript check will be skipped. Everything else works.)"

say "5/5  Smoke test: rendering one frame"
rm -rf _smoke && (cd template && node render.js render ../_smoke 930 1 >/dev/null 2>&1)
[ -s _smoke/f0930.jpg ] || die "The test render produced nothing. Run 'bash studio/doctor.sh' to see why."
SIZE=$(wc -c < _smoke/f0930.jpg)
[ "$SIZE" -gt 20000 ] || die "The test frame came out blank ($SIZE bytes)."

cat <<EOF

  Setup finished.

  Test frame:  $STUDIO/_smoke/f0930.jpg   ($((SIZE / 1024)) KB)
  Open it. You should see the host at the pond at dusk.

  Next:  read $STUDIO/README.md
         then paste $STUDIO/START-HERE.md into your coding assistant.
EOF
