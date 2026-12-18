"""Cut the vertical Short "Every human disappeared" from the finished v2 long video (no re-render).

The opening minute: the hook, the remote, +1 hour (planes, cars, the grid), ending on
"Within hours, whole cities start going dark." Every join inside it is the long video's own flash or whip.

Layout (1080x1920): the middle 1080x1080 of the 16:9 frame, 1:1 pixels (no upscaling), captions burned in at
its bottom edge. Above and below: the same shot, blurred and darkened. In the last 30 s a small
"FULL VIDEO ON THE CHANNEL" tag fades in below the picture (no title text on frame 1).
Loudness is set to -16 LUFS / true peak <= -2 dBTP, measured on the MP4.
    python3 make_short_v2.py   -> ../shorts/short-v2-everyone-gone.mp4
"""
import json, re, subprocess
from pathlib import Path
H = Path(__file__).resolve().parent
OUT = H.parent / "shorts"; OUT.mkdir(exist_ok=True)
E = json.loads((H / "events.json").read_text())["vo"]
L = json.loads((H / "audio" / "vo" / "lines.json").read_text())
FR = H / "_work" / "v2full"
MIX = H / "_work" / "mix_v3_ln.wav"
FONT = H / "fonts" / "Inter-Black.otf"
A, B = "n0", "n12"


def meter(mp4):
    o = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])


t0 = max(0.0, E[A] - 0.2); t1 = E[B] + L[B]["duration"] + 0.8
f0, n, dur = int(round(t0 * 30)), int(round((t1 - t0) * 30)), t1 - t0
ts = dur - 30.0   # house rule: the tag shows for the last 30 s
tag = (f"drawtext=fontfile={FONT}:text='FULL VIDEO ON THE CHANNEL':fontsize=46:fontcolor=white:"
       f"box=1:boxcolor=0xE53935@0.95:boxborderw=22:x=(w-text_w)/2:y=1590:"
       f"alpha='if(lt(t,{ts:.2f}),0,min(1,(t-{ts:.2f})/0.4))'")
vf = ("[0]split[a][b];[a]crop=1080:1080:420:0[fg];"
      "[b]scale=3413:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.18:saturation=0.8[bg];"
      f"[bg][fg]overlay=0:420,{tag},format=yuv420p")
out = OUT / "short-v2-everyone-gone.mp4"


def enc(gain):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "30", "-start_number", str(f0),
                    "-i", str(FR / "f%04d.jpg"), "-ss", f"{t0:.3f}", "-t", f"{dur:.3f}", "-i", str(MIX),
                    "-frames:v", str(n), "-filter_complex", vf,
                    "-af", f"volume={gain:.2f}dB,afade=t=in:d=0.12,afade=t=out:st={dur - 0.6:.3f}:d=0.6",
                    "-c:v", "libx264", "-crf", "20", "-preset", "slow", "-c:a", "aac", "-b:a", "256k", "-ar", "48000",
                    "-movflags", "+faststart", "-shortest", str(out)], check=True)


g = 0.0
enc(g); i, p = meter(out)
if abs(i + 16) > 0.4 or p > -2:
    g += min(-16 - i, -2.3 - p); enc(g); i, p = meter(out)
print(f"{out.name}: {dur:.1f} s, {i} LUFS, true peak {p} dBTP, {out.stat().st_size / 1e6:.1f} MB")
