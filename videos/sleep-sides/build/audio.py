"""Stage 3 audio mix for Episode 28 (sleep-sides):
  - Creator's exact cut voice-over lines from audio/vo/n*.wav (placed at events.json times)
  - New soft felt piano score in F major / D minor (gentle rocking lullaby -> tense right-side -> calm left-side)
  - Subtle foley: soft cloth flip/whip whooshes, gentle liquid slosh & bubble pops on right-side leak, soft bell chime on safe valve
  - Normalized to ~ -15 LUFS integrated with limiter
Usage: python audio.py
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
EV = json.loads((HERE / "events.json").read_text())
DUR = float(EV["scene_end"])
SR = 48000
N = int(round(DUR * SR))
t = np.arange(N) / SR

mix = np.zeros(N, dtype=np.float64)


def felt_note(freq, start, dur, vel=0.14):
    """Warm soft felt piano tone (fundamental + gentle harmonics + muffled woody attack)."""
    i0 = int(start * SR)
    ln = int(dur * SR)
    if i0 >= N or ln <= 0:
        return
    ln = min(ln, N - i0)
    tt = np.arange(ln) / SR
    att = np.clip(tt / 0.018, 0, 1)
    dec = np.exp(-tt * (1.8 + 0.002 * freq))
    w = (
        1.00 * np.sin(2 * np.pi * freq * tt)
        + 0.24 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 3.8)
        + 0.06 * np.sin(6 * np.pi * freq * tt) * np.exp(-tt * 6.0)
    )
    mix[i0:i0 + ln] += w * att * dec * vel


def whoosh(start, dur=0.32, vol=0.12):
    """Soft filtered noise whip/cloth roll."""
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    rng = np.random.default_rng(int(start * 1000))
    n = rng.standard_normal(ln)
    # Smooth moving-average lowpass for cozy cloth whoosh
    k = 65
    n = np.convolve(n, np.ones(k) / k, mode="same")
    env = np.sin(np.linspace(0, np.pi, ln)) ** 2
    mix[i0:i0 + ln] += n * env * vol


def chime(freq, start, dur=1.2, vol=0.07):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    env = np.clip(tt / 0.008, 0, 1) * np.exp(-tt * 3.2)
    mix[i0:i0 + ln] += (np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(4 * np.pi * freq * tt)) * env * vol


# ---- Soft felt piano progression (F major -> Dm -> Bb -> C; tense Dm/A on right-side slosh 14.6-19.0)
prog = [
    (0.0,   [174.61, 220.00, 261.63, 349.23]),  # F
    (3.2,   [146.83, 174.61, 220.00, 293.66]),  # Dm
    (6.4,   [116.54, 174.61, 233.08, 293.66]),  # Bb
    (9.6,   [130.81, 196.00, 261.63, 329.63]),  # C
    (12.4,  [146.83, 174.61, 220.00, 293.66]),  # Dm
    (14.8,  [146.83, 185.00, 220.00, 277.18]),  # tense dim/A-flavor on right side
    (17.2,  [130.81, 164.81, 196.00, 246.94]),  # tense Em/C
    (19.2,  [146.83, 174.61, 220.00, 293.66]),  # Dm
    (22.0,  [116.54, 174.61, 233.08, 293.66]),  # Bb (flip left)
    (24.8,  [174.61, 220.00, 261.63, 349.23]),  # F (relief!)
    (28.0,  [174.61, 220.00, 261.63, 392.00]),  # Fadd9
    (30.4,  [146.83, 174.61, 220.00, 293.66]),  # Dm
    (33.4,  [116.54, 174.61, 233.08, 293.66]),  # Bb
    (36.6,  [130.81, 196.00, 261.63, 329.63]),  # C
    (39.6,  [174.61, 220.00, 261.63, 349.23]),  # F
    (43.0,  [146.83, 174.61, 220.00, 261.63]),  # Dm7 -> loops smoothly into F
]
for idx, (s0, notes) in enumerate(prog):
    s1 = prog[idx + 1][0] if idx + 1 < len(prog) else DUR
    span = s1 - s0
    for j, f in enumerate(notes):
        felt_note(f, s0 + j * 0.24, min(span + 1.0, 3.6), vel=0.055 if j == 0 else 0.038)

# Gentle transition whooshes at JOINS
for jt in (3.10, 12.35, 14.65, 19.00, 24.55, 29.95):
    whoosh(jt - 0.14, 0.30, 0.22)

# Subtle bubble pops on right-side leak & soft green-gold chime on safe left-side valve
for bt in (16.4, 17.0, 17.6, 18.2):
    chime(340 + (bt % 1) * 90, bt, 0.18, 0.045)
chime(523.25, 26.2, 1.4, 0.065)
chime(659.25, 26.35, 1.4, 0.05)

# Keep music & foley cozy behind the voice
music_raw = mix.copy()

# ---- Add creator's exact voice-over lines
vo_bus = np.zeros(N, dtype=np.float64)
for k, start in EV["vo"].items():
    wav_p = HERE / "audio" / "vo" / f"{k}.wav"
    y, vsr = sf.read(str(wav_p))
    if y.ndim > 1:
        y = y.mean(axis=1)
    if vsr != SR:
        # Linear resample from 24 kHz to 48 kHz (exact pitch/speed preserved!)
        idx_new = np.arange(0, len(y), vsr / SR)
        y = np.interp(idx_new, np.arange(len(y)), y)
    i0 = int(round(start * SR))
    ln = min(len(y), N - i0)
    if ln > 0:
        vo_bus[i0:i0 + ln] += y[:ln]

final = vo_bus + music_raw * 0.65
raw_out = HERE / "_work" / "mix_raw.wav"
mix_out = HERE / "_work" / "mix.wav"
raw_out.parent.mkdir(parents=True, exist_ok=True)
sf.write(str(raw_out), np.clip(final, -0.99, 0.99), SR, subtype="PCM_16")

# Loudness normalize cleanly to -15 LUFS / -1.5 dBTP (no speed/pitch change)
subprocess.run(
    [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(raw_out),
        "-af", "loudnorm=I=-15:TP=-1.5:LRA=9",
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(mix_out),
    ],
    check=True,
)
raw_out.unlink(missing_ok=True)
print(f"Wrote {mix_out} ({DUR:.2f} s)")
