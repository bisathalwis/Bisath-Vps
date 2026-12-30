#!/usr/bin/env bash
# One-command local render for salute-test-15 (Linux / macOS / WSL).
# Usage: bash render-local.sh [workers]   (default: 4)
set -euo pipefail
WORKERS="${1:-4}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
BUILD="$ROOT/build"
OUT="$ROOT/salute-test-15.mp4"
FRAMES="$ROOT/frames"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1 — $2"; exit 1; }; }
need node "install Node 18+ (https://nodejs.org)"
need npm "comes with Node"
need python3 "install Python 3.10+"
need ffmpeg "install ffmpeg (apt install ffmpeg / brew install ffmpeg)"

cd "$BUILD"

# Remove any stale symlink before installing locally
if [ -L node_modules ]; then rm -f node_modules; fi
if [ ! -d node_modules/three ] || [ ! -d node_modules/playwright ]; then
  echo "== Installing Node dependencies (three, playwright)"
  npm install --no-audit --no-fund --no-package-lock
fi

echo "== Ensuring Playwright Chromium is installed"
npx playwright install chromium || npx playwright install --with-deps chromium

python3 -c "import numpy, soundfile" >/dev/null 2>&1 || {
  echo "== Installing Python audio deps (numpy, soundfile)"
  python3 -m pip install --user --quiet numpy soundfile || python3 -m pip install --quiet --break-system-packages numpy soundfile
}

echo "== Mixing audio (pre-generated Kokoro narration included)"
python3 audio.py "$ROOT/mix.wav"

echo "== Rendering all 450 frames (15s @ 30fps) with $WORKERS workers"
mkdir -p "$FRAMES"
node render.js render "$FRAMES" all "$WORKERS"

echo "== Encoding MP4 -> $OUT"
ffmpeg -y -loglevel error -framerate 30 -i "$FRAMES/f%04d.jpg" -i "$ROOT/mix.wav" \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"

ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact "$OUT"
echo "Done: $OUT"
