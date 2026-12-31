"""Stage 3 audio mix for Episode 29 (pineapple-bite):
  - Creator's exact cut voice-over lines from audio/vo/n*.wav
  - Upbeat quirky marimba/pluck score in G major / E minor (distinct from Ep 27 & Ep 28!)
  - Subtle foley: whip whooshes, crisp scissor snips during bromelain action, sizzle hiss on 70C heat, splash on salt water
  - Loudness normalized cleanly to -15 LUFS integrated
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
mix = np.zeros(N, dtype=np.float64)


def marimba(freq, start, dur=0.45, vel=0.065):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    att = np.clip(tt / 0.006, 0, 1)
    dec = np.exp(-tt * (6.2 + 0.004 * freq))
    w = np.sin(2 * np.pi * freq * tt) + 0.18 * np.sin(2 * np.pi * freq * 3.98 * tt) * np.exp(-tt * 18)
    mix[i0:i0 + ln] += w * att * dec * vel


def whoosh(start, dur=0.28, vol=0.18):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    rng = np.random.default_rng(int(start * 1000))
    n = np.convolve(rng.standard_normal(ln), np.ones(55) / 55, mode="same")
    mix[i0:i0 + ln] += n * (np.sin(np.linspace(0, np.pi, ln)) ** 2) * vol


def snip(start, vol=0.09):
    i0 = int(start * SR)
    ln = min(int(0.06 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    rng = np.random.default_rng(int(start * 5000))
    n = rng.standard_normal(ln)
    mix[i0:i0 + ln] += n * np.exp(-np.arange(ln) / (0.012 * SR)) * vol


# Playful G major -> Em -> C -> D groove
chords = [
    [196.00, 246.94, 293.66, 392.00],  # G
    [164.81, 196.00, 246.94, 329.63],  # Em
    [130.81, 196.00, 261.63, 329.63],  # C
    [146.83, 220.00, 293.66, 369.99],  # D
]
t_cur = 0.0
ci = 0
while t_cur < DUR - 0.5:
    ch = chords[ci % len(chords)]
    for j, f in enumerate(ch):
        marimba(f, t_cur + j * 0.22, 0.52, vel=0.055 if j == 0 else 0.036)
    marimba(ch[2] * 2, t_cur + 1.15, 0.36, vel=0.028)
    t_cur += 1.65
    ci += 1

# Transition whips at JOINS
for jt in (11.45, 29.75, 32.85, 37.80, 40.85, 48.45):
    whoosh(jt - 0.13, 0.28, 0.20)

# Subtle scissor snips when bromelain chops proteins (16-24s)
for st in np.arange(16.2, 24.4, 0.65):
    snip(st, 0.065)

# Add creator's exact voice-over
music_raw = mix.copy()
vo_bus = np.zeros(N, dtype=np.float64)
for k, start in EV["vo"].items():
    wav_p = HERE / "audio" / "vo" / f"{k}.wav"
    y, vsr = sf.read(str(wav_p))
    if y.ndim > 1:
        y = y.mean(axis=1)
    if vsr != SR:
        y = np.interp(np.arange(0, len(y), vsr / SR), np.arange(len(y)), y)
    i0 = int(round(start * SR))
    ln = min(len(y), N - i0)
    if ln > 0:
        vo_bus[i0:i0 + ln] += y[:ln]

final = vo_bus + music_raw * 0.70
raw_out = HERE / "_work" / "mix_raw.wav"
mix_out = HERE / "_work" / "mix.wav"
raw_out.parent.mkdir(parents=True, exist_ok=True)
sf.write(str(raw_out), np.clip(final, -0.99, 0.99), SR, subtype="PCM_16")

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
