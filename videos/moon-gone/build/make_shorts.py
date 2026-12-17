"""Cut the 4 vertical Shorts from the finished long video's frames and mix (no re-render).

Layout (1080x1920): the middle 1080x1080 of the 16:9 frame, 1:1 pixels (no upscaling), with the burned-in
word-by-word captions at its bottom edge, i.e. below the picture. Above and below it: the same shot, blurred and
darkened. Each Short starts on a spoken line and ends on one; loudness is set to -16 LUFS on the MP4.
    python3 make_shorts.py          -> ../shorts/short1-lights.mp4 ... short4-moon.mp4
"""
import json, re, subprocess, sys
from pathlib import Path
H = Path(__file__).resolve().parent
OUT = H.parent / "shorts"; OUT.mkdir(exist_ok=True)
E = json.loads((H / "events.json").read_text())["vo"]
L = json.loads((H / "audio" / "vo" / "lines.json").read_text())
CUTS = [("short1-lights", "n10", "n16"), ("short2-subway", "n21", "n25"),
        ("short3-wolves", "n33", "n35"), ("short4-moon", "n68", "n73")]
FR = H / "_work" / "full"

def lufs(mp4):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])

for name, a, b in CUTS:
    t0 = E[a] - 0.2; t1 = E[b] + L[b]["duration"] + 0.7
    f0, n = int(round(t0 * 30)), int(round((t1 - t0) * 30))
    vf = ("[0]split[a][b];[a]crop=1080:1080:420:0[fg];"
          "[b]scale=3413:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.18:saturation=0.8[bg];"
          "[bg][fg]overlay=0:420,format=yuv420p")
    out = str(OUT / f"{name}.mp4")
    def enc(gain):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "30", "-start_number", str(f0),
                        "-i", str(FR / "f%04d.jpg"), "-ss", f"{t0:.3f}", "-t", f"{t1 - t0:.3f}", "-i", str(H / "_work" / "mix.wav"),
                        "-frames:v", str(n), "-filter_complex", vf,
                        "-af", f"volume={gain:.2f}dB,afade=t=in:d=0.15,afade=t=out:st={t1 - t0 - 0.45:.3f}:d=0.45",
                        "-c:v", "libx264", "-crf", "20", "-preset", "slow", "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart", "-shortest", out], check=True)
    g = -0.8
    enc(g); i, p = lufs(out)
    if abs(i + 16) > 0.4 or p > -2:
        g += min(-16 - i, -2.2 - p); enc(g); i, p = lufs(out)
    print(f"{name}: {t1 - t0:.1f} s, {i} LUFS, peak {p} dBFS, {Path(out).stat().st_size / 1e6:.1f} MB")
