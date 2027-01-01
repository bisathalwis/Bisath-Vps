"""Stage 4 audio mix for Episode 32 (swallowed-gum):
  - Creator's exact clean voice-over (audio/vo/n*.wav, 0 pitch/speed edit)
  - Playful curious Rhodes + bass pluck in G minor / Eb / F / D
  - Foley: swallow gulp, 7-year buzzer sting, dive whoosh, acid fizz/splash,
    rubber shield ping, peristalsis rhythmic squeeze pulses, blockage thud, safe chime!
  - Loudness normalized cleanly to -15.8 LUFS / -2.2 dBTP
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


def rhodes(freq, start, dur=2.2, vel=0.036):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    att = np.clip(tt / 0.03, 0, 1)
    dec = np.exp(-tt * 1.35)
    w = np.sin(2 * np.pi * freq * tt) + 0.16 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 3.4)
    mix[i0:i0 + ln] += w * att * dec * vel


def gulp(start, vol=0.28):
    i0 = int(start * SR)
    ln = min(int(0.22 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    f = 340 * np.exp(-tt * 7.5) + 120
    mix[i0:i0 + ln] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.linspace(0, np.pi, ln)) * vol


def fizz_bed(s0, s1, vol=0.045):
    i0, i1 = int(s0 * SR), min(N, int(s1 * SR))
    ln = i1 - i0
    if ln <= 0:
        return
    rng = np.random.default_rng(321)
    n = rng.standard_normal(ln)
    n = n - np.convolve(n, np.ones(6) / 6, mode="same")
    env = np.ones(ln)
    f = min(ln // 4, int(0.35 * SR))
    env[:f] = np.linspace(0, 1, f)
    env[-f:] = np.linspace(1, 0, f)
    mix[i0:i1] += n * env * vol


def ping(start, freq=880, vol=0.14):
    i0 = int(start * SR)
    ln = min(int(0.42 * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    tt = np.arange(ln) / SR
    mix[i0:i0 + ln] += (np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * freq * 1.5 * tt)) * np.exp(-tt * 9.5) * vol


def squeeze_pulses(s0, s1, vol=0.16):
    t = s0
    while t < s1 - 0.25:
        i0 = int(t * SR)
        ln = min(int(0.24 * SR), N - i0)
        if i0 >= N or ln <= 0:
            break
        tt = np.arange(ln) / SR
        mix[i0:i0 + ln] += np.sin(2 * np.pi * 92 * tt * (1 - tt * 0.9)) * np.sin(np.linspace(0, np.pi, ln)) * vol
        t += 0.72


def whoosh(start, dur=0.48, vol=0.09):
    i0 = int(start * SR)
    ln = min(int(dur * SR), N - i0)
    if i0 >= N or ln <= 0:
        return
    rng = np.random.default_rng(77)
    n = np.convolve(rng.standard_normal(ln), np.ones(14) / 14, mode="same")
    mix[i0:i0 + ln] += n * (np.sin(np.linspace(0, np.pi, ln)) ** 1.5) * vol


prog = [
    (0.0,  [196.00, 233.08, 293.66, 349.23]),
    (4.8,  [155.56, 196.00, 233.08, 293.66]),
    (9.5,  [174.61, 220.00, 261.63, 329.63]),
    (14.0, [146.83, 174.61, 220.00, 293.66]),
    (18.6, [196.00, 233.08, 293.66, 349.23]),
    (22.3, [155.56, 196.00, 233.08, 293.66]),
    # Brief tension silence drop before peristalsis answer (25.5-26.2s)!
    (26.2, [174.61, 220.00, 261.63, 349.23]),
    (31.2, [196.00, 246.94, 293.66, 349.23]),
    (38.0, [155.56, 196.00, 233.08, 293.66]),
    (43.8, [174.61, 220.00, 261.63, 349.23]),
    (49.5, [196.00, 246.94, 293.66, 392.00]),
]
for idx, (s0, notes) in enumerate(prog):
    s1 = prog[idx + 1][0] if idx + 1 < len(prog) else DUR
    for j, f in enumerate(notes):
        rhodes(f, s0 + j * 0.12, min(s1 - s0, 3.6), vel=0.036 if j == 0 else 0.022)

sfx = EV["sfx"]
gulp(sfx["gulp"])
ping(sfx["alarm_7yr"], freq=520, vol=0.10)
whoosh(sfx["whoosh_dive"])
fizz_bed(14.5, 22.0, vol=0.042)
ping(sfx["shield_ping"], freq=1180, vol=0.12)
squeeze_pulses(sfx["wave_start"], sfx["wave_end"])
ping(sfx["blockage_thud"], freq=160, vol=0.18)
for j, f in enumerate([523.25, 659.25, 783.99]):
    ping(sfx["safe_chime"] + j * 0.09, freq=f, vol=0.075)

# Layer exact cleaned voice lines (slight +1.2 dB lift since raw was -17.1 LUFS)
for key, t0 in EV["vo"].items():
    vp = HERE / "audio" / "vo" / f"{key}.wav"
    if not vp.exists():
        continue
    vx, vsr = sf.read(str(vp))
    if vx.ndim > 1:
        vx = vx.mean(axis=1)
    if vsr != SR:
        idx_r = np.linspace(0, len(vx) - 1, int(round(len(vx) * SR / vsr)))
        vx = np.interp(idx_r, np.arange(len(vx)), vx)
    i0 = int(round(t0 * SR))
    ln = min(len(vx), N - i0)
    if ln > 0:
        mix[i0:i0 + ln] += vx[:ln] * 1.12

out_dir = HERE / "_work"
out_dir.mkdir(exist_ok=True)
raw_out = out_dir / "mix_raw.wav"
mix_out = out_dir / "mix.wav"
sf.write(str(raw_out), np.clip(mix, -0.99, 0.99), SR)
subprocess.run(
    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(raw_out),
     "-af", "loudnorm=I=-15.8:TP=-2.2:LRA=7", "-ar", str(SR), "-ac", "2", str(mix_out)],
    check=True,
)
raw_out.unlink(missing_ok=True)
print(f"MIX OK -> {mix_out} ({DUR:.2f}s)")
