"""Stage 4 audio mix for Episode 31 (knuckle-crack):
  - Creator's exact cleaned voice-over (audio/vo/n*.wav, -16.1 LUFS, 0 pitch/speed edit)
  - Crisp modern study Rhodes pulse (F major -> Dm -> Bb -> C) with quiet silence drop
    right before the 60-year result reveal!
  - Bespoke close-mic foley: realistic knuckle-crack snaps, deep synovial cavitation pop,
    soft MRI rhythmic scanner pulses (2015), Ig Nobel chime, and clean -16 LUFS master.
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


def rhodes(freq, start, dur=2.6, vel=0.036):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    att = np.clip(tt / 0.032, 0, 1)
    dec = np.exp(-tt * 1.28)
    w = np.sin(2 * np.pi * freq * tt) + 0.14 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 3.2)
    mix[i0:i0 + ln] += w * att * dec * vel


def knuckle_crack(start, vol=0.34, pitch=1.0):
    """Crisp organic cavitation pop: short hollow bone transient + bright snap."""
    i0 = int(start * SR)
    ln = min(int(0.085 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    rng = np.random.default_rng(int(start * 1337))
    # Sharp impulse burst (cavitation nucleation)
    snap = rng.standard_normal(ln) * np.exp(-tt * 290)
    # Hollow woody resonance inside joint capsule
    body = np.sin(2 * np.pi * (920 * pitch) * tt * (1 - tt * 3.5)) * np.exp(-tt * 95)
    high = np.sin(2 * np.pi * (2450 * pitch) * tt) * np.exp(-tt * 240)
    mix[i0:i0 + ln] += (snap * 0.55 + body * 0.65 + high * 0.35) * vol


def bubble_boom(start, vol=0.38):
    """Slow-mo micro cavitation snap with sub-bass bloom."""
    i0 = int(start * SR)
    ln = min(int(0.45 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    sub = np.sin(2 * np.pi * 115 * tt * np.exp(-tt * 2.8)) * np.exp(-tt * 8.5)
    knuckle_crack(start, vol=vol * 0.85, pitch=1.22)
    mix[i0:i0 + ln] += sub * vol


def mri_pulse(s0, s1, vol=0.055):
    """Subtle clinical MRI gradient pulse."""
    t = s0
    while t < s1 - 0.12:
        i0 = int(t * SR)
        ln = min(int(0.11 * SR), N - i0)
        if i0 >= N or ln <= 0:
            break
        tt = np.arange(ln) / SR
        w = (np.sin(2 * np.pi * 440 * tt) + 0.35 * np.sin(2 * np.pi * 880 * tt)) * np.exp(-tt * 22)
        mix[i0:i0 + ln] += w * vol
        t += 0.38


def prize_chime(start, vol=0.095):
    for j, f in enumerate([523.25, 659.25, 783.99, 1046.50]):
        i0 = int((start + j * 0.08) * SR)
        ln = min(int(0.9 * SR), N - i0)
        if i0 >= N or ln <= 0:
            continue
        tt = np.arange(ln) / SR
        mix[i0:i0 + ln] += np.sin(2 * np.pi * f * tt) * np.clip(tt / 0.015, 0, 1) * np.exp(-tt * 3.8) * vol


def whoosh(start, dur=0.35, vol=0.075):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    rng = np.random.default_rng(int(start * 777))
    n = np.convolve(rng.standard_normal(ln), np.ones(14) / 14, mode="same")
    env = np.sin(np.linspace(0, np.pi, ln)) ** 1.6
    mix[i0:i0 + ln] += n * env * vol


# Warm F major / Dm / Bb / C progression — silent pause drop at 34.0-35.0s before 60-year reveal!
prog = [
    (0.0,  [174.61, 220.00, 261.63, 329.63]),
    (4.0,  [146.83, 174.61, 220.00, 261.63]),
    (9.5,  [116.54, 174.61, 233.08, 293.66]),
    (14.8, [130.81, 196.00, 261.63, 329.63]),
    (19.2, [146.83, 174.61, 220.00, 293.66]),
    (24.1, [116.54, 174.61, 233.08, 293.66]),
    (29.0, [130.81, 196.00, 261.63, 329.63]),
    # Quiet suspense drop at 33.9 - 35.0 s!
    (35.0, [174.61, 220.00, 261.63, 329.63]),
    (39.0, [146.83, 220.00, 261.63, 349.23]),
    (43.5, [116.54, 174.61, 233.08, 293.66]),
    (49.1, [130.81, 196.00, 261.63, 329.63]),
    (53.5, [174.61, 220.00, 261.63, 329.63]),
]
for idx, (s0, notes) in enumerate(prog):
    s1 = prog[idx + 1][0] if idx + 1 < len(prog) else DUR
    span = min(s1 - s0, 3.9)
    for j, f in enumerate(notes):
        rhodes(f, s0 + j * 0.13, span, vel=0.036 if j == 0 else 0.023)

sfx = EV["sfx"]
knuckle_crack(sfx["crack_hook"], vol=0.32, pitch=1.02)
knuckle_crack(sfx["crack_unger1"], vol=0.28, pitch=0.96)
knuckle_crack(sfx["crack_unger2"], vol=0.28, pitch=1.08)
knuckle_crack(sfx["pop_question"], vol=0.36, pitch=1.00)
whoosh(22.0, dur=0.45, vol=0.085)
bubble_boom(sfx["bubble_snap"], vol=0.36)
mri_pulse(sfx["mri_start"], sfx["mri_end"], vol=0.05)
prize_chime(sfx["prize_chime"], vol=0.085)
knuckle_crack(sfx["crack_outro"], vol=0.30, pitch=1.04)

# Layer exact cleaned voice lines at their shared non-overlapping borders
for key, t0 in EV["vo"].items():
    vp = HERE / "audio" / "vo" / f"{key}.wav"
    if not vp.exists():
        continue
    vx, vsr = sf.read(str(vp))
    if vx.ndim > 1:
        vx = vx.mean(axis=1)
    if vsr != SR:
        # Shouldn't happen since full.wav is already 48 kHz
        idx_r = np.linspace(0, len(vx) - 1, int(round(len(vx) * SR / vsr)))
        vx = np.interp(idx_r, np.arange(len(vx)), vx)
    i0 = int(round(t0 * SR))
    ln = min(len(vx), N - i0)
    if ln > 0:
        mix[i0:i0 + ln] += vx[:ln] * 0.96

out_dir = HERE / "_work"
out_dir.mkdir(exist_ok=True)
raw_out = out_dir / "mix_raw.wav"
mix_out = out_dir / "mix.wav"
sf.write(str(raw_out), np.clip(mix, -0.99, 0.99), SR)
subprocess.run(
    [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-i", str(raw_out),
        "-af", "loudnorm=I=-15.8:TP=-2.2:LRA=7",
        "-ar", str(SR), "-ac", "2", str(mix_out),
    ],
    check=True,
)
raw_out.unlink(missing_ok=True)
print(f"MIX OK -> {mix_out} ({DUR:.2f}s)")
