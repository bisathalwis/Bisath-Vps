#!/usr/bin/env bash
# Stage 4 in one command: render every frame -> mix -> encode -> fix loudness on the MP4 -> frame QA.
#   bash studio/make.sh <slug> [workers]
#   bash studio/make.sh mosquito-rewire 4
#
# Options passed straight through to tools/make_video.py:
#   --resume        render only the frames that are missing (after a crash)
#   --skip-render   re-mix and re-encode from frames already on disk
#
# A 50 s episode is ~1500 frames. On 4 cores that is roughly 2–3 hours, so run it and leave it.
set -euo pipefail
cd "$(dirname "$0")"
STUDIO=$(pwd)

SLUG=${1:-}; [ -n "$SLUG" ] || { echo "Usage: bash studio/make.sh <slug> [workers] [--resume]"; exit 1; }
shift
WORKERS=""
case "${1:-}" in ''|-*) ;; *) WORKERS="--workers $1"; shift;; esac

if   [ -d "../videos/$SLUG" ];   then EP=$(cd "../videos/$SLUG" && pwd)
elif [ -d "episodes/$SLUG" ];    then EP=$(cd "episodes/$SLUG" && pwd)
else echo "No episode called '$SLUG'. Make one with: bash studio/new-episode.sh $SLUG \"<Title>\""; exit 1; fi

echo "Episode: $EP"
python3 "$STUDIO/tools/make_video.py" "$EP" $WORKERS "$@"

echo
echo "== frame QA (every frame of the render)"
SHOTS="$EP/build/_work/shots.json"
if [ -s "$SHOTS" ]; then
  python3 "$STUDIO/tools/frame_qa.py" "$EP/build/_work/frames" "$SHOTS" --out "$EP/build/_work/frame_qa.json" || true
else
  echo "   skipped: $SHOTS is missing."
  echo "   Write it as [[start, end, set, \"\", -1, join_kind], ...] — one row per shot, matching the joins in world.js."
fi

MP4="$EP/$(basename "$EP").mp4"
echo
echo "Done."
echo "  Video       $MP4   ($(du -h "$MP4" 2>/dev/null | cut -f1))"
echo "  Look at     $EP/build/_work/final_sheet.jpg   <- frames pulled from the MP4 itself"
echo "  Then write  $EP/publish.md"
