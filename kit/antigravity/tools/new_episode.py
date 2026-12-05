"""Start a new episode by copying the latest finished one (episode 3 by default).

    python tools/new_episode.py <slug> "<Title>" [--from earth-stops-spinning]

It copies build/ (engine, lib/, fonts, scripts) without the old voice cuts, renders or thumbnail base,
writes a fresh STAGES.md, and makes node_modules available. lib/world.js, audio.py, split_voice.py,
make_storyboard.py and make_thumbnail.py still hold episode 3's story: rewrite them for the new one.
"""
import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"node_modules", "_work", "__pycache__", "thumb_base.jpg", "warp.json"}

STAGES = """# {title}: stages

Each stage waits for your OK before the next one starts.

| # | Stage | Deliverable | Status |
|---|---|---|---|
| 1 | Script | `script.md` + copy-paste voice script (plain and Eleven v3) | In progress |
| 2 | Voice-over | `voice.md`, `voice/full.mp3` (your ElevenLabs recording, cut for pace) | — |
| 3 | Storyboard | `storyboard.jpg` + `camera-path.md` | — |
| 4 | Video | `{slug}.mp4` + `thumbnail.jpg` + `publish.md` | — |
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("title")
    ap.add_argument("--from", dest="src", default="earth-stops-spinning")
    a = ap.parse_args()
    src = ROOT / "videos" / a.src / "build"
    dst_ep = ROOT / "videos" / a.slug
    dst = dst_ep / "build"
    if dst_ep.exists():
        sys.exit(f"{dst_ep} already exists; pick another slug.")
    if not src.exists():
        sys.exit(f"No such template: {src}")

    def ignore(d, names):
        out = {n for n in names if n in SKIP}
        if Path(d).name == "vo":                     # the old episode's voice cuts
            out |= {n for n in names if n.endswith((".wav", ".json"))}
        return out

    shutil.copytree(src, dst, ignore=ignore)
    (dst / "audio" / "vo").mkdir(parents=True, exist_ok=True)
    (dst_ep / "voice").mkdir(exist_ok=True)
    (dst_ep / "STAGES.md").write_text(STAGES.format(title=a.title, slug=a.slug), encoding="utf-8")

    nm = src / "node_modules"
    if (nm / "three").exists():
        print("copying node_modules from the template (offline)...")
        shutil.copytree(nm.resolve(), dst / "node_modules", symlinks=False)
    else:
        subprocess.run(["npm", "install", "--no-audit", "--no-fund"], cwd=dst, check=True, shell=os.name == "nt")

    print(f"""Created {dst_ep}
Next:
  1. write {dst_ep / 'script.md'}  (model: videos/{a.src}/script.md)
  2. after the creator's recording arrives: voice/elevenlabs-original.wav -> /voice workflow
     (the build can't render until split_voice.py has written audio/vo/lines.json and events.json)
  3. rewrite build/lib/world.js (hero = makeHuman('host', ...)), build/audio.py cues,
     build/split_voice.py LINES/STARTS, build/make_storyboard.py beats, build/make_thumbnail.py text""")


if __name__ == "__main__":
    main()
