#!/usr/bin/env bash
# Assemble flow-shorts-kit.zip from the repo (template = videos/ships-cat-60/build).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
STAGE=$(mktemp -d)/flow-shorts-kit
mkdir -p "$STAGE/example" "$STAGE/reference"
cp "$ROOT"/kit/{AGENT_INSTRUCTIONS.md,README.md,setup.sh,make.sh} "$STAGE/"
cp "$ROOT/.claude/skills/flow-explainer-shorts/SKILL.md" "$STAGE/"
cp -r "$ROOT/reference/analysis" "$STAGE/reference/"
cp "$ROOT"/videos/ships-cat-60/{concept.md,script.md,camera-path.md,publish.md} "$STAGE/example/"
mkdir -p "$STAGE/template" && (cd "$ROOT/videos/ships-cat-60/build" && tar cf - --exclude=node_modules --exclude='*.jpg' --exclude=package-lock.json .) | (cd "$STAGE/template" && tar xf -)
chmod +x "$STAGE"/*.sh
(cd "$(dirname "$STAGE")" && rm -f "$ROOT/kit/flow-shorts-kit.zip" && zip -qr "$ROOT/kit/flow-shorts-kit.zip" flow-shorts-kit)
echo "wrote $ROOT/kit/flow-shorts-kit.zip"
