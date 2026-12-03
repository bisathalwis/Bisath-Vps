#!/usr/bin/env bash
# One-time setup for the Flow Shorts Kit. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing: $1 — $2"; exit 1; }; }
need node "install Node 18+ (https://nodejs.org)"
need npm "comes with Node"
need python3 "install Python 3.10+"
need ffmpeg "install ffmpeg (apt install ffmpeg / brew install ffmpeg)"

echo "== Node deps (three, playwright)"
(cd template && npm install --no-audit --no-fund)

echo "== Chromium for Playwright"
(cd template && npx playwright install chromium) || (cd template && npx playwright install --with-deps chromium)

echo "== Python deps (kokoro-onnx, faster-whisper for the voice check, piper-tts fallback, numpy, pillow)"
python3 -m pip install --user --quiet piper-tts kokoro-onnx faster-whisper soundfile numpy pillow 2>/dev/null || python3 -m pip install --quiet --break-system-packages piper-tts kokoro-onnx faster-whisper soundfile numpy pillow

echo "== Expressive voices (Kokoro v1.0, preferred)"
mkdir -p voices
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "voices/$f" ] || curl -L --fail -o "voices/$f" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f"
done

echo "== Speech-to-text model for voice_qa.py (faster-whisper base.en, ~140 MB)"
python3 -c "from faster_whisper import WhisperModel; WhisperModel('base.en', device='cpu', compute_type='int8')"

echo "== Fallback voice (Piper en_US-ryan-high)"
mkdir -p voices
for f in en_US-ryan-high.onnx en_US-ryan-high.onnx.json; do
  [ -s "voices/$f" ] || curl -L --fail -o "voices/$f" "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high/$f"
done

echo "== Smoke test: render one frame"
(cd template && node render.js render ../test-frame 300 1)
echo "OK. Look at test-frame/f0300.jpg — you should see the ship's hold with a caption."
