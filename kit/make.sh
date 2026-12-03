#!/usr/bin/env bash
# Full pipeline for a project folder: verify -> render -> audio -> encode.
# Usage: bash make.sh <project_dir> <out.mp4> [workers]
set -euo pipefail
PROJ=$(cd "$1" && pwd); OUT=$(realpath -m "$2"); W=${3:-4}
WORK=$(mktemp -d)
cd "$PROJ"
[ -d node_modules ] || npm install --no-audit --no-fund

echo "== 1/4 check (every 3rd frame)"
node render.js check "$WORK/check.json" 0-1799:3 "$W" | tail -25
echo "   -> review the list above: only intentional entries (fly-throughs under flashes) may remain."

echo "== 2/4 render all frames"
node render.js render "$WORK/frames" all "$W" | grep -v '^\[page\]' | awk 'NR%30==0'

echo "== 3/4 audio"
python3 audio.py "$WORK/mix.wav"

echo "== 4/4 encode"
ffmpeg -y -loglevel error -framerate 30 -i "$WORK/frames/f%04d.jpg" -i "$WORK/mix.wav" \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of compact "$OUT"
echo "Done: $OUT   (frames kept in $WORK/frames for spot checks)"
