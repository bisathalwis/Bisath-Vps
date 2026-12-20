#!/usr/bin/env bash
# Start a new episode from the template.
#   bash studio/new-episode.sh <slug> "<Title>"
#   bash studio/new-episode.sh ants-carry-you "What If Ants Carried You To Work?"
#
# It creates videos/<slug>/ (or studio/episodes/<slug>/ if there is no videos/ folder) with:
#   build/        the engine, sharing the studio's node_modules and texture pack (no 60 MB copy)
#   STAGES.md     the four-stage approval tracker
#   script.md     an empty script, ready for Stage 1
# build/lib/world.js and build/audio.py still hold the EXAMPLE episode's story. That is deliberate:
# you rewrite them for the new one. Never start a world.js from an empty file.
set -euo pipefail
cd "$(dirname "$0")"
STUDIO=$(pwd)

SLUG=${1:-}; TITLE=${2:-}
[ -n "$SLUG" ] && [ -n "$TITLE" ] || { echo "Usage: bash studio/new-episode.sh <slug> \"<Title>\""; exit 1; }
case "$SLUG" in *[!a-z0-9-]*) echo "The slug must be lower-case letters, numbers and hyphens only."; exit 1;; esac

if [ -d ../videos ]; then BASE=$(cd ../videos && pwd); else BASE="$STUDIO/episodes"; mkdir -p "$BASE"; fi
EP="$BASE/$SLUG"
[ -e "$EP" ] && { echo "$EP already exists."; exit 1; }

mkdir -p "$EP/build" "$EP/voice"
(cd template && tar cf - --exclude=node_modules --exclude=_work --exclude=__pycache__ --exclude=assets .) \
  | (cd "$EP/build" && tar xf -)
# share the heavy things instead of copying them. Relative links, so moving the repo does not break them.
REL=$(python3 -c 'import os,sys; print(os.path.relpath(sys.argv[1], sys.argv[2]))' "$STUDIO" "$EP/build")
ln -sfn "$REL/template/node_modules" "$EP/build/node_modules"
ln -sfn "$REL/assets"                "$EP/build/assets"
# The example episode's voice cuts, world.js and audio.py come along on purpose: the new episode renders
# immediately, which proves the engine works, and you replace them stage by stage. EXAMPLE.md says so.
cat > "$EP/build/EXAMPLE.md" <<'EOM'
Everything in this build folder is still the EXAMPLE episode (mosquito-rewire) until you replace it:
  audio/vo/, events.json   <- replaced at Stage 2, by running split_voice.py on your own recording
  lib/world.js             <- rewritten at Stage 3 for this episode's story
  audio.py                 <- rewritten at Stage 3: its cue times must match the new world.js joins
  make_thumbnail.py        <- rewritten at Stage 4 for this episode's covers
It renders as-is so you can check the engine works. Do NOT deliver it before replacing all four.
EOM

DATE=$(date +"%d %b %Y")
cat > "$EP/STAGES.md" <<EOF
# $TITLE (\`$SLUG\`)

Staged approval: nothing moves to the next stage until the creator approves the one before it.

| # | Stage | Deliverable | Status |
|---|---|---|---|
| 1 | Script | \`script.md\` + the voice text to paste into Google AI Studio | ⏳ in progress ($DATE) |
| 2 | Voice | The creator's own take, cleaned (silence cut, gains, 6 ms fades), \`voice.md\` + \`voice/full.mp3\` | — |
| 3 | Storyboard | World, camera path, \`storyboard.jpg\` + \`camera-path.md\`, contact check 0 pass-throughs | — |
| 4 | Video | \`$SLUG.mp4\` + \`publish.md\` + 3 test covers | — |

**For the channel or personal?** Ask at Stage 1. If personal: skip all SEO work and never chase it for upload.
EOF

cat > "$EP/script.md" <<EOF
# $TITLE

**Slug:** \`$SLUG\` · **Target:** 40–50 s · **Format:** vertical 9:16, loops, captions on top

## The question

<one line: the "what if" being asked>

## Beat sheet

| Time | Beat | On screen |
|---|---|---|
| 0–2 s | Cold open, already mid-action. No title text. | |
| 2–6 s | The confident claim | |
| 6–36 s | The consequence chain, one cause and its visible effect per line | |
| 36–44 s | The true twist | |
| 44–50 s | The shrug, then straight back into frame 1 | |

## Lines

Lines of 9 words or fewer, present tense, first person. Every number true; label anything speculative.

| # | Line | Fact check |
|---|---|---|
| 1 | | |

## Voice text to paste into Google AI Studio

\`\`\`

\`\`\`

## Sources

-
EOF

cat <<EOF

  Created $EP

    $EP/STAGES.md    the four-stage tracker
    $EP/script.md    Stage 1 starts here
    $EP/build/       the engine (node_modules and textures are shared, not copied)

  Next:
    1. Write script.md and get it approved.          <- STOP after this
    2. Record the voice in Google AI Studio, drop the WAV in, then:
         cd $EP/build && mkdir -p _work && python3 split_voice.py <the.wav>
    3. Rewrite build/lib/world.js and build/audio.py for this episode.
    4. bash $STUDIO/make.sh $SLUG
EOF
