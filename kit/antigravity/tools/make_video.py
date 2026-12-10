"""Stage 4 in one command: render every frame -> mix audio -> encode -> fix loudness on the MP4 -> probe -> contact sheet.

    python tools/make_video.py videos/<slug> [--workers 4] [--resume] [--gain G] [--skip-render]

- Frames go to videos/<slug>/build/_work/frames (kept, so you can re-render single frames and re-encode).
- --resume renders only the frames that are missing (after a crash).
- Loudness is measured on the FINAL MP4 (AAC adds peak): target -16 +/-0.5 LUFS integrated and true peak <= -2.1 dBFS (as ffmpeg prints it).
  If it misses, the mix gain is adjusted and the audio is remuxed with -c:v copy (the picture is never re-encoded).
- Writes _work/final_sheet.jpg: ~33 frames pulled from the MP4 itself. LOOK at it before delivering.
Run it in the background and poll the log; a full render takes 30-45 min.
"""
import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

FPS = 30
WIN = os.name == "nt"


def sh(cmd, cwd=None, capture=False):
    print("$", " ".join(str(c) for c in cmd), flush=True)
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, text=True, capture_output=capture)
    if r.returncode:
        if capture:
            print(r.stdout[-3000:], r.stderr[-3000:])
        sys.exit(f"command failed ({r.returncode})")
    return (r.stdout or "") + (r.stderr or "") if capture else ""


def ranges(nums):
    out, i = [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        out.append(f"{nums[i]}-{nums[j]}" if j > i else str(nums[i]))
        i = j + 1
    return out


def loudness(mp4):
    o = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"], capture=True)
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1])
    p = float(re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", o)[-1])
    return i, p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("episode")
    ap.add_argument("--workers", type=int, default=max(1, min(6, os.cpu_count() or 4)))  # one worker per core: each browser draws on one core
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--skip-render", action="store_true")
    ap.add_argument("--gain", type=float)
    a = ap.parse_args()

    ep = Path(a.episode).resolve()
    b = ep / "build"
    work = b / "_work"
    frames = work / "frames"
    frames.mkdir(parents=True, exist_ok=True)
    ev = json.loads((b / "events.json").read_text())
    total = round(float(ev["scene_end"]) * FPS)
    out = ep / f"{ep.name}.mp4"
    node = shutil.which("node") or "node"

    # 1. render
    if not a.skip_render:
        have = {int(p.stem[1:]) for p in frames.glob("f*.jpg") if p.stat().st_size > 10_000} if a.resume else set()
        todo = [f for f in range(total) if f not in have]
        print(f"== 1/5 render {len(todo)} of {total} frames on {a.workers} workers", flush=True)
        if todo:
            chunks = ranges(todo)
            for k in range(0, len(chunks), 200):                 # keep the command line short
                sh([node, "render.js", "render", frames, ",".join(chunks[k:k + 200]), a.workers], cwd=b)
    missing = [f for f in range(total) if not (frames / f"f{f:04d}.jpg").exists()]
    if missing:
        sys.exit(f"{len(missing)} frames missing, e.g. {missing[:10]}. Re-run with --resume.")

    # 2. audio
    print("== 2/5 audio mix", flush=True)
    mix = work / "mix.wav"
    gain = a.gain
    if gain is None:
        o = sh([sys.executable, "audio.py", mix], cwd=b, capture=True)
        m = re.search(r"vo rms ([\d.]+)", o)
        gain = 0.185 / float(m.group(1)) if m else None
        print(o.strip().splitlines()[-1] if o.strip() else "", f"(start gain {gain})", flush=True)
    if gain is not None:
        sh([sys.executable, "audio.py", mix, f"{gain:.4f}"], cwd=b, capture=True)

    # 3. encode
    print("== 3/5 encode", flush=True)
    sh(["ffmpeg", "-y", "-loglevel", "error", "-framerate", FPS, "-i", frames / "f%04d.jpg", "-i", mix,
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow",
        "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out])

    # 4. loudness on the MP4, corrected by remux only
    print("== 4/5 loudness (measured on the MP4)", flush=True)
    for it in range(5):
        i, p = loudness(out)
        print(f"   pass {it}: {i:.1f} LUFS, true peak {p:.1f} dBFS, gain {gain}", flush=True)
        if abs(i + 16) <= 0.5 and p <= -2.1:          # ffmpeg prints 1 decimal: -2.1 is safely under -2
            break
        if gain is None:
            sys.exit("pass --gain: audio.py did not report its voice level")
        step = -16 - i
        if p + step > -2.2:
            step = min(step, -2.35 - p)
        gain *= 10 ** (step / 20)
        sh([sys.executable, "audio.py", mix, f"{gain:.4f}"], cwd=b, capture=True)
        tmp = work / "remux.mp4"
        sh(["ffmpeg", "-y", "-loglevel", "error", "-i", out, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", tmp])
        shutil.move(str(tmp), str(out))
    else:
        print("   WARNING: loudness still off target; report it.")

    # 5. probe + contact sheet from the MP4 itself
    print("== 5/5 probe and contact sheet", flush=True)
    pr = sh(["ffprobe", "-v", "error", "-count_frames", "-show_entries",
             "stream=codec_name,width,height,r_frame_rate,nb_read_frames:format=duration,size", "-of", "json", out], capture=True)
    info = json.loads(pr[pr.index("{"):])
    v = [s for s in info["streams"] if s.get("width")][0]
    size = int(info["format"]["size"])
    print(f"   {out.name}: {v['width']}x{v['height']} {v['r_frame_rate']} fps, {v.get('nb_read_frames')} frames, "
          f"{float(info['format']['duration']):.2f} s, {size / 1e6:.1f} MB")
    if size > 95e6:
        print("   WARNING: over ~95 MB; GitHub refuses files over 100 MB. Raise -crf to 22-23 and re-encode.")
    picks = sorted({round(k * (total - 1) / 32) for k in range(33)})
    sheet_dir = work / "final"
    shutil.rmtree(sheet_dir, ignore_errors=True)
    sheet_dir.mkdir()
    sel = "+".join(f"eq(n\\,{n})" for n in picks)
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", out, "-vf", f"select={sel}", "-vsync", "0", sheet_dir / "x%03d.jpg"])
    for k, n in enumerate(picks, 1):
        src = sheet_dir / f"x{k:03d}.jpg"
        if src.exists():
            src.rename(sheet_dir / f"f{n:04d}.jpg")
    sh([sys.executable, Path(__file__).with_name("sheet.py"), sheet_dir, work / "final_sheet.jpg", 11])
    print(f"DONE: {out}\nNow open {work / 'final_sheet.jpg'} and look at every frame (frame 0 vs the last = the loop).")


if __name__ == "__main__":
    main()
