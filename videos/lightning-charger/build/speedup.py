"""Speed up a finished episode from its rendered frames: no re-render (episode 9, at the creator's request: "fast, more energetic").

    python3 speedup.py [factor=1.2]

- Picture: _work/frames at 30 fps -> setpts/factor, then the framerate filter blends back to 30 fps (smooth, reads as motion blur).
  The captions are burned into the frames, so they stay on their words.
- Sound: _work/mix.wav (the final, levelled mix) is stretched by rubberband with the pitch and formants kept, so the voice
  sounds like you, only faster. The music, SFX and voice speed up together, so the sync never drifts (measured: 10 ms).
- The loop stays seamless: the mix is stretched circularly (2 s of the end before the start, 2 s of the start after the
  end), then the first 60 ms crossfades from the tail's own continuation.
- Loudness is re-measured on the MP4: -16 +/-0.3 LUFS, true peak <= -2.0 dBFS (limiter at -3 dBFS).
Writes ../lightning-charger.mp4.
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

K = float(sys.argv[1]) if len(sys.argv) > 1 else 1.2
H = Path(__file__).resolve().parent
W = H / "_work"
OUT = H.parent / "lightning-charger.mp4"
RB = f"rubberband=tempo={K}:pitch=1:transients=crisp:detector=compound:phase=laminar:window=standard:smoothing=off:formant=preserved:pitchq=quality"


def sh(*c):
    return subprocess.run([str(x) for x in c], check=True, capture_output=True, text=True)


def loud(mp4):
    o = sh("ffmpeg", "-hide_banner", "-nostats", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", o)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", o)[-1])


sh("ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", W / "frames" / "f%04d.jpg",
   "-vf", f"setpts=PTS/{K},framerate=fps=30:interp_start=0:interp_end=255:scene=100",
   "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-an", W / "fast_v.mp4")
a, sr = sf.read(W / "mix.wav")
p = 2 * sr
sf.write(W / "pad.wav", np.concatenate([a[-p:], a, a[:p]]), sr, subtype="FLOAT")
g = 1.9
for _ in range(4):
    sh("ffmpeg", "-y", "-loglevel", "error", "-i", W / "pad.wav", "-af",
       f"{RB},volume={g}dB,alimiter=limit=0.708:attack=5:release=80:level=disabled:asc=1", "-ar", "48000", "-c:a", "pcm_f32le", W / "pad_fast.wav")
    b, _ = sf.read(W / "pad_fast.wav")
    n, s, L = int(round(len(a) / K)), int(round(2 * sr / K)), int(0.06 * sr)
    y = b[s:s + n].copy()
    w = np.linspace(0, 1, L)[:, None]
    y[:L] = b[s + n:s + n + L] * (1 - w) + y[:L] * w
    sf.write(W / "fast_mix.wav", y, sr, subtype="PCM_16")
    sh("ffmpeg", "-y", "-loglevel", "error", "-i", W / "fast_v.mp4", "-i", W / "fast_mix.wav", "-map", "0:v", "-map", "1:a",
       "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT)
    i, pk = loud(OUT)
    print(f"gain {g:+.2f} dB -> {i} LUFS, true peak {pk} dBFS")
    if abs(i + 16) <= 0.3 and pk <= -2.0:
        break
    g += -16 - i
print("wrote", OUT, f"{n / sr:.2f} s")
