"""The two brand sounds, made with our own soft synth (felt piano and low thumps only; everything low-passed under 5 kHz).

    python3 videos/_brand/make_sounds.py   -> videos/_brand/v2/sound_press.wav, sound_gone.wav

sound_press  "ka-chunk" + two rising felt notes (E4, A4): every time the button goes down
sound_gone   a small soft pop, then the same two notes falling (A4, E4): the moment a thing vanishes
Lay them UNDER the voice at the episode's mix stage; the final mix still has to reach -16 LUFS and a true peak of -2 dBFS or lower.
"""
import wave
from pathlib import Path

import numpy as np

SR, OUT = 48000, Path(__file__).parent / "v2"
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(4)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)  # noqa: E731


def lp(x, hi, lo=0):
    X, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR)
    m = 1 / (1 + (f / hi) ** 4)
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X * m, len(x))


def piano(m, dur, vel=0.6):
    tt, f0 = np.arange(int(dur * SR)) / SR, midi(m)
    out = np.zeros(len(tt))
    for h in range(1, 9):
        fh = f0 * h * np.sqrt(1 + 0.0004 * h * h)
        if fh > 3800:
            break
        dec, ph = 0.9 + 0.8 * h + f0 / 500, rng.uniform(0, 2 * np.pi)
        out += vel ** (0.6 * (h - 1)) / h ** 1.3 * (np.sin(2 * np.pi * fh * tt + ph) + 0.6 * np.sin(2 * np.pi * fh * 1.0007 * tt + ph)) * (0.75 * np.exp(-tt * dec) + 0.25 * np.exp(-tt * dec * 0.3))
    a, r = int(0.006 * SR), int(0.15 * SR)
    out[:a] *= np.linspace(0, 1, a)
    out[-r:] *= np.linspace(1, 0, r)
    return lp(out, 3500) / np.abs(out).max() * vel


def thunk(f0, amt, dec, d=0.3):
    tt = np.arange(int(d * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 28)) / SR) * np.exp(-tt * dec)
    a, r = int(0.002 * SR), int(0.02 * SR)
    x[:a] *= np.linspace(0, 1, a)
    x[-r:] *= np.linspace(1, 0, r)
    return x


def click(d=0.05, hi=2400):
    x = lp(rng.normal(0, 1, int(d * SR)), hi, 500) * np.exp(-np.linspace(0, 9, int(d * SR)))
    x[:48] *= np.linspace(0, 1, 48)
    return x / np.abs(x).max()


def mix(parts, d):
    b = np.zeros(int(d * SR))
    for x, at, g in parts:
        i = int(at * SR)
        n = min(len(x), len(b) - i)
        b[i:i + n] += x[:n] * g
    b = lp(b, 4800)
    b[-960:] *= np.linspace(1, 0, 960)
    return b / np.abs(b).max() * 10 ** (-6 / 20)


press = mix([(click(), 0, .28), (thunk(62, 70, 15), .004, .9), (click(0.04, 1800), .085, .16), (thunk(92, 40, 24, .2), .085, .4), (piano(64, 1.0), .17, .55), (piano(69, 1.25), .30, .75)], 1.6)
gone = mix([(thunk(190, 260, 26, .18), 0, .7), (click(0.06, 1500), .0, .12), (piano(69, 0.9, .5), .12, .6), (piano(64, 1.2, .5), .26, .65)], 1.5)
for n, x in (("sound_press", press), ("sound_gone", gone)):
    with wave.open(str(OUT / f"{n}.wav"), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    X, f = np.abs(np.fft.rfft(x)) ** 2, np.fft.rfftfreq(len(x), 1 / SR)
    print(n, f"{len(x)/SR:.2f}s peak {20*np.log10(np.abs(x).max()):.1f} dBFS, energy above 5 kHz {X[f>5000].sum()/X.sum()*100:.3f}%, max step {np.abs(np.diff(x)).max():.3f}")
