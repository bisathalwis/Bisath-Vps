#!/usr/bin/env bash
# Health check. Run it when something is broken, or before a long render.
#   bash studio/doctor.sh
cd "$(dirname "$0")"
STUDIO=$(pwd)
FAIL=0
ok()   { printf '  \033[32mOK\033[0m    %s\n' "$*"; }
bad()  { printf '  \033[31mFAIL\033[0m  %s\n' "$*"; FAIL=1; }
warn() { printf '  \033[33mWARN\033[0m  %s\n' "$*"; }

echo
echo "Studio: $STUDIO"
echo
echo "Programs"
for p in node npm python3 ffmpeg ffprobe; do
  if command -v $p >/dev/null 2>&1; then ok "$p  $($p --version 2>&1 | head -1 | cut -c1-60)"; else bad "$p is missing"; fi
done

echo
echo "Python packages"
for m in numpy soundfile PIL; do
  if python3 -c "import $m" 2>/dev/null; then ok "$m"; else bad "$m is missing — re-run setup.sh"; fi
done
python3 -c "import faster_whisper" 2>/dev/null && ok "faster_whisper (voice transcript check)" \
  || warn "faster_whisper missing — the voice transcript check will be skipped"

echo
echo "Engine"
(cd template && node -e "require.resolve('three')")      >/dev/null 2>&1 && ok "three.js resolves"   || bad "three.js missing — run setup.sh"
(cd template && node -e "require.resolve('playwright')") >/dev/null 2>&1 && ok "playwright resolves" || bad "playwright missing — run setup.sh"
[ -s template/fonts/Inter-Black.otf ]  && ok "caption font"              || bad "template/fonts/Inter-Black.otf missing"
N=$(ls -L assets/ph 2>/dev/null | wc -l | tr -d ' ')
[ "$N" -ge 40 ] && ok "photo texture pack ($N files)" || bad "assets/ph has $N files, expected ~50 — run fetch-assets.sh"

echo
echo "Machine"
CORES=$( (nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null) || echo "?")
ok "$CORES CPU cores  ->  a 50 s video (~1500 frames) takes roughly $(( 1500 * 25 / (CORES > 0 ? CORES : 1) / 60 )) min to render"
FREE=$(df -h . | awk 'NR==2{print $4}')
ok "$FREE free disk  (one episode needs about 2 GB of frames)"

echo
echo "Test render"
rm -rf _smoke
if (cd template && node render.js render ../_smoke 930 1) >/tmp/doctor_render.log 2>&1 && [ -s _smoke/f0930.jpg ]; then
  ok "rendered _smoke/f0930.jpg ($(( $(wc -c < _smoke/f0930.jpg) / 1024 )) KB) — open it and look"
else
  bad "the test render failed. Last lines:"; tail -15 /tmp/doctor_render.log | sed 's/^/        /'
fi

echo
[ $FAIL -eq 0 ] && echo "All good." || echo "Something above needs fixing."
exit $FAIL
