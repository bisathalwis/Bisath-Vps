"""Synthesise music + SFX with numpy and mix with the Piper narration.

Usage: python3 audio.py <out.wav>
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
DUR = 15.6
N = int(SR * DUR)
rng = np.random.default_rng(4)
VO = Path(__file__).parent / "audio" / "vo"


# ----------------------------------------------------------------- helpers
def load(name, rate=1.0):
    with wave.open(str(VO / f"{name}.wav")) as wf:
        sr = wf.getframerate()
        x = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    n_out = int(len(x) * SR / sr / rate)
    return np.interp(np.arange(n_out) * rate * sr / SR, np.arange(len(x)), x)


def place(buf, x, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i : i + len(x)] += x * gain


def fft_filter(x, lo=0.0, hi=SR / 2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo > 0:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi < SR / 2:
        m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x))


def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


def pluck(freq, dur, bright=0.5, decay=0.996):
    n = int(dur * SR)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    buf = buf * bright + np.convolve(buf, [0.5, 0.5], "same") * (1 - bright)
    out = np.empty(n + p)
    out[:p] = buf
    i = p
    while i < n + p:
        k = min(p, n + p - i)
        prev = out[i - p : i - p + k]
        prev2 = out[i - p - 1 : i - p - 1 + k] if i - p - 1 >= 0 else np.concatenate([[0], out[: k - 1]])
        out[i : i + k] = decay * 0.5 * (prev + prev2)
        i += k
    return out[p:] * env(n, 0.002, 0.03)


def tone(freqs, dur, kind="sine"):
    """freqs: array of instantaneous frequency (len = samples) or scalar."""
    n = int(dur * SR)
    f = np.full(n, freqs) if np.isscalar(freqs) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(freqs)), freqs)
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine":
        return np.sin(ph)
    if kind == "saw":
        return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == "square":
        return np.sign(np.sin(ph))
    raise ValueError(kind)


# ----------------------------------------------------------------- music: a jig in D minor, 6/8, bar = 1.0 s
music = np.zeros(N)
E8 = 1 / 6  # eighth note
REST = None
MEL = [
    [74, 77, 81, 79, 77, 76], [77, 76, 74, 73, 76, 69],
    [74, 81, 77, 79, 76, 72], [74, 77, 76, 74, 73, 74],
    [81, 79, 77, 79, 77, 76], [77, 76, 74, 76, 73, 69],
    [74, 81, 77, 79, 76, 72], [74, 76, 77, 76, 73, 74],
]
CHORDS = [50, 45, 50, 48, 46, 45, 50, 45]  # D A D C Bb A D A roots (low)
QUAL = {50: [0, 3, 7], 45: [0, 4, 7], 48: [0, 4, 7], 46: [0, 4, 7]}


def kick():
    n = int(0.25 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t * 30)) / SR) * np.exp(-t * 14)


def hat(d=0.05):
    return fft_filter(rng.uniform(-1, 1, int(d * SR)), lo=6000) * np.exp(-np.arange(int(d * SR)) / SR * 70)


for bar in range(16):
    t0 = bar * 1.0
    mel = MEL[bar % 8]
    root = CHORDS[bar % 8]
    for k, m in enumerate(mel):
        place(music, pluck(midi(m), 0.32, 0.7, 0.995), t0 + k * E8, 0.32)
    for k in (0, 3):  # oom-pah
        place(music, pluck(midi(root - 12 + (0 if k == 0 else 7)), 0.45, 0.3, 0.997), t0 + k * E8, 0.45)
        for iv in QUAL[root]:
            place(music, pluck(midi(root + 12 + iv), 0.2, 0.4, 0.99), t0 + (k + 1) * E8, 0.11)
            place(music, pluck(midi(root + 12 + iv), 0.2, 0.4, 0.99), t0 + (k + 2) * E8, 0.08)
    place(music, kick(), t0, 0.5)
    place(music, kick(), t0 + 3 * E8, 0.3)
    for k in range(6):
        place(music, hat(), t0 + k * E8, 0.10 if k % 3 else 0.18)

# below deck: muffled. "had no cat...": drop out. Button chord at the end.
t = np.arange(N) / SR
muff = fft_filter(music, hi=900) * 1.3
w_hold = np.clip((t - 5.2) / 0.25, 0, 1) * np.clip((11.6 - t) / 0.25, 0, 1)
music = music * (1 - w_hold) + muff * w_hold
gate = np.ones(N)
gate *= np.clip((13.3 - t) / 0.08, 0, 1) + np.clip((t - 13.75) / 0.02, 0, 1)
gate = np.clip(gate, 0, 1)
gate *= np.where(t > 11.85, np.clip(1 - (t - 11.85) / 1.4 * 0.6, 0.4, 1), 1)  # thin out during "rival ship had no cat"
gate *= np.where(t > 13.75, 1, 1)
gate *= np.clip((15.0 - t) / 0.05, 0, 1)  # stop the loop before the button
music *= gate
for iv in [0, 7, 12, 15, 19]:
    place(music, pluck(midi(50 + iv), 0.6, 0.6, 0.998), 15.0, 0.25)
place(music, kick(), 15.0, 0.7)

# ----------------------------------------------------------------- SFX
sfx = np.zeros(N)


def whoosh(dur, peak=0.5, lo=300, hi=3000):
    n = int(dur * SR)
    x = rng.normal(0, 1, n)
    x = fft_filter(x, lo=lo, hi=hi)
    tt = np.linspace(0, 1, n)
    e = np.exp(-((tt - peak) ** 2) / 0.04)
    # rising-then-falling brightness: mix with a brighter copy
    bright = fft_filter(rng.normal(0, 1, n), lo=2000, hi=8000) * e ** 2
    return (x * e + 0.5 * bright) / max(1e-9, np.abs(x * e).max())


for tt, d, g in [(2.35, 0.7, 0.55), (4.75, 0.8, 0.6), (9.3, 0.6, 0.5), (11.2, 0.9, 0.65), (13.25, 0.5, 0.45), (14.2, 0.9, 0.4)]:
    place(sfx, whoosh(d), tt, g)

# sea ambience outdoors, hull creaks below
sea = fft_filter(rng.normal(0, 1, N), lo=80, hi=900)
sea /= np.abs(sea).max()
sea *= 0.6 + 0.4 * np.sin(2 * np.pi * t * 0.4)
out_w = np.clip((5.1 - t) / 0.2, 0, 1) + np.clip((t - 11.5) / 0.3, 0, 1)
sfx += sea * 0.12 * np.clip(out_w, 0, 1)


def creak(dur, f0=90):
    n = int(dur * SR)
    f = f0 * (1 + 0.15 * np.sin(np.linspace(0, 9, n))) + rng.normal(0, 8, n)
    x = tone(f, dur, "saw")
    x *= (rng.uniform(0, 1, n) > 0.55)  # stick-slip grain
    return fft_filter(x, lo=150, hi=1400) * env(n, 0.1, 0.2)


for tt in (5.5, 7.6, 10.2):
    place(sfx, creak(0.8, 80 + 20 * tt % 30), tt, 0.35)


def gull():
    d = 0.35
    n = int(d * SR)
    f = np.concatenate([np.linspace(1500, 2300, n // 3), np.linspace(2300, 1300, n - n // 3)])
    f *= 1 + 0.03 * np.sin(np.linspace(0, 60, n))
    x = tone(f, d, "saw") * 0.4 + tone(f * 2, d) * 0.3
    return fft_filter(x, hi=4500) * env(n, 0.02, 0.12)


for tt in (0.4, 1.1, 1.35, 2.2, 3.9):
    place(sfx, gull(), tt, 0.09)


def squeak(f=3600, d=0.09):
    n = int(d * SR)
    ff = np.linspace(f, f * 1.35, n) * (1 + 0.05 * np.sin(np.linspace(0, 40, n)))
    return tone(ff, d) * np.sin(np.linspace(0, np.pi, n)) ** 2


def crunch(d=0.06):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=1200, hi=6000) * np.exp(-np.linspace(0, 6, n)) * (rng.uniform(0, 1, n) > 0.4)


for k in range(26):  # chewing in the hold
    tt = 5.5 + k * 0.15 + rng.uniform(0, 0.06)
    if tt < 9.4:
        place(sfx, crunch(), tt, 0.25)
for tt in (5.9, 6.6, 7.3, 8.1, 8.9):
    place(sfx, squeak(rng.uniform(3200, 4200)), tt, 0.12)
for k in range(12):  # panic when the cat lands
    place(sfx, squeak(rng.uniform(3500, 5200), 0.07), 9.6 + k * 0.08 + rng.uniform(0, 0.03), 0.16)
for k in range(22):  # rival deck swarm + cheering
    place(sfx, squeak(rng.uniform(2800, 5000), rng.uniform(0.06, 0.14)), 13.35 + k * 0.06 + rng.uniform(0, 0.05), 0.14)
for k in range(10):
    place(sfx, squeak(rng.uniform(3000, 4600), 0.16), 14.35 + k * 0.05, 0.08)


def meow():
    d = 0.55
    n = int(d * SR)
    f0 = np.interp(np.linspace(0, 1, n), [0, 0.3, 1], [480, 760, 420])
    x = sum(tone(f0 * h, d) / h for h in range(1, 9))
    tt = np.linspace(0, 1, n)
    vowel = fft_filter(x, lo=500, hi=2600) * (0.4 + 0.6 * np.sin(np.pi * tt))
    return vowel / np.abs(vowel).max() * env(n, 0.03, 0.15)


place(sfx, meow(), 9.42, 0.32)


def thump():
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-tt * 25)) / SR) * np.exp(-tt * 16)


place(sfx, thump(), 9.85, 0.6)
place(sfx, thump(), 5.2, 0.35)  # through the grate
# porthole splash (escaping rat)
place(sfx, fft_filter(rng.normal(0, 1, int(0.4 * SR)), lo=400, hi=5000) * np.exp(-np.linspace(0, 7, int(0.4 * SR))), 11.15, 0.25)
# hat "pop" + wheel spin
place(sfx, tone(np.linspace(600, 1400, 100), 0.07) * env(int(0.07 * SR), 0.005, 0.03), 13.93, 0.3)
place(sfx, fft_filter(rng.normal(0, 1, int(0.9 * SR)), lo=1500, hi=4000) * (np.sin(np.linspace(0, 70, int(0.9 * SR))) > 0.6) * env(int(0.9 * SR), 0.02, 0.3), 13.95, 0.12)
# slide whistle: up then down
sw_d = 0.75
sw = np.concatenate([np.linspace(700, 2200, int(0.35 * SR)), np.linspace(2200, 500, int(0.4 * SR))])
sw = tone(sw * (1 + 0.012 * np.sin(np.linspace(0, 120, len(sw)))), sw_d) + 0.15 * tone(sw * 2, sw_d)
place(sfx, sw * env(len(sw), 0.03, 0.12), 14.3, 0.22)

# ----------------------------------------------------------------- narration
vo = np.zeros(N)
START = {"n1": 0.25, "n2": 5.35, "n3": 9.75, "n4": 11.85, "n5": 13.75}
for k, s in START.items():
    place(vo, load(k), s, 1.0)
cap = load("cap", rate=0.88)  # deeper captain
place(vo, cap, 3.0, 1.0)
laugh = load("laugh", rate=0.84)
li = int(4.72 * SR)
lt = np.arange(len(laugh)) / SR + 4.72
laugh *= np.clip((5.45 - lt) / 0.35, 0, 1)  # fades away as we drop below deck
place(vo, fft_filter(laugh, hi=3000), 4.72, 0.7)
scream = load("scream", rate=0.72)  # higher, panicky
place(vo, scream * env(len(scream), 0.01, 0.2), 13.38, 0.35)

# ----------------------------------------------------------------- mix with ducking
vo_env = np.convolve(np.abs(vo), np.ones(int(0.12 * SR)) / int(0.12 * SR), "same")
duck = 1 - 0.55 * np.clip(vo_env / 0.05, 0, 1)
mix = vo * 1.0 + music * 0.30 * duck + sfx * 0.9
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= 0.89 / np.abs(mix).max()
mix *= env(N, 0.0, 0.25)
out = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(out.tobytes())
print("wrote", sys.argv[1], f"{N / SR:.2f}s")
