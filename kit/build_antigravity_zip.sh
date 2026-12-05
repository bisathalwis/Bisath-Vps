#!/usr/bin/env bash
# Assemble kit/whatif-studio-antigravity.zip: the Antigravity rulebook + tools (kit/antigravity),
# episode 3 as the working template, the host character, the series bible, the style guide and the reference analysis.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
S="$TMP/whatif-studio"
mkdir -p "$S/docs" "$S/videos"
cp -r "$ROOT/kit/antigravity/." "$S/"
{ echo "> **Older, long-form style guide, kept for detail.** It mixes in past styles (2D puppets, synthetic voices, Higgsfield prompts)."
  echo "> Where it disagrees with \`AGENTS.md\` or \`.agents/rules/\`, those win. Paths under \`videos/_voice\`, \`videos/ships-cat-60\` and so on are in the GitHub repo, not in this kit."
  echo; sed '1,/^---$/{/^---$/!d};1,/^---$/d' "$ROOT/.claude/skills/flow-explainer-shorts/SKILL.md" | sed '1{/^---$/d}'; } > "$S/docs/STYLE-GUIDE.md"
cp -r "$ROOT/reference/analysis" "$S/docs/reference-analysis"
cp "$ROOT/videos/WHAT-IF.md" "$S/videos/"
cp -r "$ROOT/videos/host-character" "$S/videos/"
mkdir -p "$S/videos/_thumbs" && cp "$ROOT/videos/_thumbs/whatif_thumb.py" "$ROOT/videos/_thumbs/whatif_grid_preview.jpg" "$S/videos/_thumbs/"
(cd "$ROOT/videos" && tar cf - --exclude=node_modules --exclude=_work --exclude=__pycache__ --exclude='*.mp4' earth-stops-spinning) | (cd "$S/videos" && tar xf -)
find "$S" -name '__pycache__' -prune -exec rm -r {} +
chmod -R u+rwX,go+rX "$S"
OUT="$ROOT/kit/whatif-studio-antigravity.zip"
rm -f "$OUT"
(cd "$TMP" && zip -qr -X "$OUT" whatif-studio)
rm -r "$TMP"
ls -la "$OUT"
