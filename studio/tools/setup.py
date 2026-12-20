"""One-time setup for the What-if Shorts studio. Safe to re-run. Works on Windows, macOS and Linux.

    python tools/setup.py                 # everything
    python tools/setup.py --skip-browser  # don't download Chromium (already installed)
    python tools/setup.py --skip-whisper  # don't pre-download the speech-to-text model

Needs: Node 18+, Python 3.10+, ffmpeg on PATH.
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "videos" / "earth-stops-spinning" / "build"
WIN = os.name == "nt"


def run(cmd, cwd=None):
    print("  $", " ".join(str(c) for c in cmd))
    subprocess.run(cmd, cwd=cwd, check=True, shell=WIN)


def need(tool, hint):
    if not shutil.which(tool):
        sys.exit(f"Missing: {tool}. {hint}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-browser", action="store_true")
    ap.add_argument("--skip-whisper", action="store_true")
    ap.add_argument("--skip-smoke", action="store_true")
    a = ap.parse_args()

    print("== 1/5 checking tools")
    need("node", "Install Node 18 or newer: https://nodejs.org")
    need("npm", "It comes with Node.")
    need("ffmpeg", "Windows: winget install ffmpeg | macOS: brew install ffmpeg | Linux: apt install ffmpeg")
    need("ffprobe", "It comes with ffmpeg.")
    if sys.version_info < (3, 10):
        sys.exit("Python 3.10 or newer is needed.")

    print("== 2/5 Python packages")
    run([sys.executable, "-m", "pip", "install", "-q", "-r", str(ROOT / "tools" / "requirements.txt")])

    print("== 3/5 Node packages for every episode build")
    for b in sorted((ROOT / "videos").glob("*/build")):
        if (b / "package.json").exists() and not (b / "node_modules" / "three").exists():
            run(["npm", "install", "--no-audit", "--no-fund"], cwd=b)

    if not a.skip_browser:
        print("== 4/5 Chromium for Playwright (one shared copy)")
        run(["npx", "playwright", "install", "chromium"], cwd=TEMPLATE)
    else:
        print("== 4/5 skipped Chromium download")

    if not a.skip_whisper:
        print("== 5/5 speech-to-text model (faster-whisper base.en, about 140 MB)")
        run([sys.executable, "-c", "from faster_whisper import WhisperModel; WhisperModel('base.en', device='cpu', compute_type='int8')"])

    if not a.skip_smoke:
        print("== smoke test: render frame 38 of episode 3")
        out = TEMPLATE / "_work" / "smoke"
        run(["node", "render.js", "render", str(out), "38", "1"], cwd=TEMPLATE)
        f = out / "f0038.jpg"
        if not f.exists() or f.stat().st_size < 50_000:
            sys.exit("Smoke test failed: no frame was written. Read the [page] / [pageerror] lines above.")
        print(f"OK. Open {f} : you should see the backyard, the red STOP button, the title and a caption.")


if __name__ == "__main__":
    main()
