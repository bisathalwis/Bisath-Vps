"""Stage 3 audio mix for Episode 30 (shower-knob):
  - Creator's exact clean re-recorded voice-over (audio/vo/n*.wav)
  - Moody spa synth-pad / Rhodes pulse in D minor / Bb (distinct from Ep 27, 28 & 29!)
  - Close-mic foley: mechanical metallic knob clicks at 0.3s, 16.5s, 49.5s;
    rushing shower hiss; icy cold shock whoosh + heart thumps during n5;
    BRIEF QUIET SILENCE DROP right before the n9 twist!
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


def rhodes(freq, start, dur=2.2, vel=0.042):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    att = np.clip(tt / 0.035, 0, 1)
    dec = np.exp(-tt * 1.45)
    w = np.sin(2 * np.pi * freq * tt) + 0.16 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 3.5)
    mix[i0:i0 + ln] += w * att * dec * vel


def knob_click(start, vol=0.22):
    i0 = int(start * SR)
    ln = min(int(0.05 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    rng = np.random.default_rng(int(start * 9000))
    tick = np.sin(2 * np.pi * 1650 * tt) * np.exp(-tt * 120) + rng.standard_normal(ln) * np.exp(-tt * 180) * 0.4
    mix[i0:i0 + ln] += tick * vol


def heart_thump(start, vol=0.26):
    for dt, pitch in [(0.0, 62), (0.16, 52)]:
        i0 = int((start + dt) * SR)
        ln = min(int(0.18 * SR), N - i0)
        if i0 >= N or ln <= 0:
            continue
        tt = np.arange(ln) / SR
        mix[i0:i0 + ln] += np.sin(2 * np.pi * pitch * tt * (1 - tt * 0.8)) * np.exp(-tt * 18) * vol


def shower_bed(s0, s1, vol=0.035):
    i0, i1 = int(s0 * SR), min(N, int(s1 * SR))
    ln = i1 - i0
    if ln <= 0:
        return
    rng = np.random.default_rng(int(s0 * 100))
    n = np.convolve(rng.standard_normal(ln), np.ones(18) / 18, mode="same")
    env = np.ones(ln)
    f = min(ln // 4, int(0.35 * SR))
    env[:f] = np.linspace(0, 1, f)
    env[-f:] = np.linspace(1, 0, f)
    mix[i0:i1] += n * env * vol


# Warm D minor -> Bb -> C -> Am progression with BRIEF QUIET BEAT before n9 twist (38.0-38.7 s)!
prog = [
    (0.0,  [146.83, 174.61, 220.00, 261.63]),
    (5.9,  [116.54, 174.61, 233.08, 293.66]),
    (11.0, [130.81, 196.00, 261.63, 329.63]),
    (16.0, [110.00, 164.81, 220.00, 261.63]),
    (18.4, [146.83, 174.61, 220.00, 293.66]),
    (23.2, [116.54, 174.61, 233.08, 293.66]),
    (28.0, [130.81, 196.00, 261.63, 329.63]),
    (32.3, [146.83, 174.61, 220.00, 261.63]),
    # brief quiet drop at 37.9-38.65 s right before the twist!
    (38.7, [116.54, 174.61, 233.08, 293.66]),
    (43.2, [130.81, 196.00, 261.63, 329.63]),
    (48.3, [146.83, 174.61, 220.00, 261.63]),
]
for idx, (s0, notes) in enumerate(prog):
    s1 = prog[idx + 1][0] if idx + 1 < len(prog) else DUR
    span = min(s1 - s0, 3.8)
    for j, f in enumerate(notes):
        rhodes(f, s0 + j * 0.14, span, vel=0.042 if j == 0 else 0.028)

# Soft shower water hiss bed during bathroom shots
shower_bed(0.0, 5.8, 0.032)
shower_bed(16.0, 18.3, 0.034)
shower_bed(27.9, 37.8, 0.026)
shower_bed(43.2, DUR - 0.5, 0.028)

# Close-mic foley: mechanical knob clicks + cold-shock heart thumps!
for kt in (0.35, 16.45, 52.85):
    knob_click(kt, 0.24)
for ht in (23.3, 24.1, 24.9, 25.7):
    heart_thump(ht, 0.24)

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

final = vo_bus + music_raw * 0.65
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
