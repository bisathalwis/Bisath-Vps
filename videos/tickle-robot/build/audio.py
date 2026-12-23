"""Music + SFX (numpy) mixed with the creator's narration, for "I Dropped My Watermelon" (49.23 s, loops).

A NEW tune for this episode, not the Am-F-C-G garden theme: "Gary's walk", a tip-toe in D minor with swung
eighths at 96 BPM (Dm - Gm - A7 - Dm), short felt-piano notes, plenty of gaps. It turns to D major for the one
moment Gary thinks he has made it, and stops dead when the stadium lights come on.
The buffers run 6 s past the end and the tail is folded onto the start, so the falling slice lands on frame 1's smack
and nothing breaks at the loop.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
The voice is never stretched or pitch-shifted.
Usage: python3 audio.py <out.wav> [gain]
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
HERE = Path(__file__).parent
EVENTS = json.loads((HERE / "events.json").read_text())
DUR = float(EVENTS["scene_end"])
N = int(round(SR * DUR))
NL = N + 6 * SR                               # the working buffers: the last 6 s fold back onto the start
V = EVENTS["vo"]
rng = np.random.default_rng(2323)
t = np.arange(NL) / SR
J = dict(F=3.80, B=12.85, M=14.22, S=17.74, G=22.68, L=26.92, X=35.42, D=37.10, K2=38.66, K3=44.86)   # mirror lib/world.js J
LOUD = {}

# ----------------------------------------------------------------- helpers
def load_vo(name):
    x, sr = sf.read(str(HERE / "audio" / "vo" / f"{name}.wav"), always_2d=False)
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr == SR:
        return x
    k = SR // sr
    assert SR == sr * k, "only integer upsampling (keeps pitch and timing exact)"
    X = np.fft.rfft(x)
    Y = np.zeros(len(x) * k // 2 + 1, dtype=complex)
    Y[: len(X)] = X
    return np.fft.irfft(Y, len(x) * k) * k


def place(buf, x, at, gain=1.0):
    i = int(round(at * SR))
    if i < 0:
        x, i = x[-i:], 0
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i: i + len(x)] += x * gain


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


def win(a, b, fade=0.15):
    return np.clip((t - a) / fade + 1, 0, 1) * np.clip((b - t) / fade + 1, 0, 1)


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)




def tone(freqs, dur, kind="sine"):
    n = int(dur * SR)
    f = np.full(n, freqs) if np.isscalar(freqs) else np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(freqs)), freqs)
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine":
        return np.sin(ph)
    if kind == "saw":
        return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if kind == "square":
        return np.tanh(np.sin(ph) * 4)
    if kind == "tri":
        return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1
    raise ValueError(kind)


def note(m, dur, kind="sine", hi=3000, a=0.005, r=None, g=1.0):
    n = int(dur * SR)
    return fft_filter(tone(midi(m), dur, kind), hi=hi) * env(n, a, dur * 0.6 if r is None else r) * g


def kick(f0=52, amt=80):
    n = int(0.25 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 30)) / SR) * np.exp(-tt * 14)








def whoosh(dur, peak=0.5, lo=200, hi=1800):
    n = int(dur * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)
    tt = np.linspace(0, 1, n)
    e = np.exp(-((tt - peak) ** 2) / 0.04)
    return x * e / max(1e-9, np.abs(x * e).max()) * 0.6


def thump(f0=70, amt=60, dec=16):
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 25)) / SR) * np.exp(-tt * dec)


def tick(f=1800, d=0.025):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=700, hi=min(f, 2600)) * np.exp(-np.linspace(0, 10, n))


def noiseband(d, lo, hi, a=0.05, r=0.2):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi) * env(n, a, r)


def ding(m=84, d=0.9, g=1.0):
    m = m - 12 if m > 76 else m  # an octave lower: warm, not piercing
    n = int(d * SR)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * midi(m) * tt) + 0.4 * np.sin(2 * np.pi * midi(m) * 2.76 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 4.5) * g


def blip(m=81, d=0.07, kind="sine"):
    return note(min(m, 84) - 12, d, "sine", hi=2500, a=0.004, r=0.03)


def sparkle(d=0.6, base=88):
    out = np.zeros(int(d * SR))
    for k in range(7):
        x = ding(base + [0, 4, 7, 12, 7, 16, 12][k], 0.35, 0.25)
        i = int(k * d / 8 * SR)
        out[i: i + len(x)] += x[: len(out) - i]
    return out


def S(*xs):
    n = max(len(x) for x in xs)
    out = np.zeros(n)
    for x in xs:
        out[: len(x)] += x
    return out


_PIANO = {}
def piano(m, dur=1.4, vel=0.6):
    """a soft felt piano note: a few slightly inharmonic partials, two detuned strings, quick hammer,
    high partials die fast; soft velocity has almost no highs."""
    key = (m, round(dur, 2), round(vel, 2))
    if key in _PIANO:
        return _PIANO[key]
    n = int(dur * SR)
    tt = np.arange(n) / SR
    f0 = midi(m)
    out = np.zeros(n)
    for h in range(1, 9):
        fh = f0 * h * np.sqrt(1 + 0.0004 * h * h)
        if fh > 3800:
            break
        amp = vel ** (0.6 * (h - 1)) / h ** 1.3
        dec = 0.9 + 0.8 * h + f0 / 500
        ph = rng.uniform(0, 2 * np.pi)
        out += amp * (np.sin(2 * np.pi * fh * tt + ph) + 0.6 * np.sin(2 * np.pi * fh * 1.0007 * tt + ph)) * (0.75 * np.exp(-tt * dec) + 0.25 * np.exp(-tt * dec * 0.3))
    out *= env(n, 0.006, min(0.12, dur * 0.3))
    out = fft_filter(out, hi=3500) / max(1e-9, np.abs(out).max()) * vel
    _PIANO[key] = out
    return out


def chord(ms, dur=1.6, vel=0.6, roll=0.012):
    """a soft piano chord, lightly rolled (bottom to top) so it never slaps."""
    out = np.zeros(int((dur + roll * len(ms)) * SR))
    for i, m in enumerate(sorted(ms)):
        x = piano(m, dur, vel)
        j = int(i * roll * SR)
        out[j: j + len(x)] += x
    return out / np.sqrt(len(ms))


def soft_kick():
    return fft_filter(kick(48, 50), hi=400)


def swell(t0, t1, ms, g=1.0):
    d = t1 - t0
    n = int(d * SR)
    x = fft_filter(sum(tone(midi(m) * np.array([1, 1.003]), d, "sine") + 0.3 * tone(midi(m), d, "tri") for m in ms), hi=1100)
    out = np.zeros(NL)
    place(out, x * np.linspace(0, 1, n) ** 2 * g, t0)
    return out




def rumble(d, lo=35, hi=220):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)


def clank(at, buf, g=0.2):
    """a heavy, damped metal knock (low, no ring that bites)"""
    n = int(0.5 * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(140, 9), (377, 14), (611, 20)])
    place(buf, S(fft_filter(x, hi=1800) * 0.5, thump(70, 50, 14)), at, g)


# ================================================================= sound helpers for this story
def bird(at, buf, g=0.01):
    place(buf, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), at, g)


def step(at, buf, g=0.05):
    place(buf, S(thump(120, 40, 40) * 0.6, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.3), at, g)


def poof(at, buf, g=0.2):
    """a soft magic POOF: a puff of air and a little falling sparkle"""
    place(buf, S(noiseband(0.4, 200, 2400, 0.01, 0.35) * 0.5, thump(160, 80, 30) * 0.4), at, g)
    place(buf, sparkle(0.5, 88), at + 0.03, g * 0.45)


def unpoof(at, buf, g=0.16):
    """the same POOF backwards: the sparkle rises into a puff"""
    x = S(noiseband(0.4, 200, 2400, 0.01, 0.35) * 0.5, thump(160, 80, 30) * 0.4)[::-1]
    place(buf, sparkle(0.5, 81), at - 0.35, g * 0.45)
    place(buf, x, at - 0.4, g)


def cricket(at, buf, g=0.025):
    """three quick chirps, kept below 5 kHz"""
    for k in range(3):
        d = 0.035
        x = tone(3900, d) * np.sin(np.linspace(0, np.pi, int(d * SR))) * (0.6 + 0.4 * np.sin(2 * np.pi * 90 * np.arange(int(d * SR)) / SR))
        place(buf, x, at + k * 0.055, g)


def beep(at, buf, m=81, g=0.04):
    place(buf, blip(m, 0.09), at, g)


def flap(at, buf, g=0.05):
    """a sheet of paper flutters down"""
    place(buf, noiseband(0.18, 600, 3500, 0.01, 0.15), at, g)


def bird(at, buf, g=0.01):
    place(buf, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), at, g)


def step(at, buf, g=0.05):
    place(buf, S(thump(120, 40, 40) * 0.6, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.3), at, g)


def poof(at, buf, g=0.2):
    """a soft magic POOF: a puff of air and a little falling sparkle"""
    place(buf, S(noiseband(0.4, 200, 2400, 0.01, 0.35) * 0.5, thump(160, 80, 30) * 0.4), at, g)
    place(buf, sparkle(0.5, 88), at + 0.03, g * 0.45)


def unpoof(at, buf, g=0.16):
    """the same POOF backwards: the sparkle rises into a puff"""
    x = S(noiseband(0.4, 200, 2400, 0.01, 0.35) * 0.5, thump(160, 80, 30) * 0.4)[::-1]
    place(buf, sparkle(0.5, 81), at - 0.35, g * 0.45)
    place(buf, x, at - 0.4, g)


def beep(at, buf, m=81, g=0.04):
    place(buf, blip(m, 0.09), at, g)


def flap(at, buf, g=0.05):
    """a sheet of paper flutters"""
    place(buf, noiseband(0.18, 600, 3500, 0.01, 0.15), at, g)


def creak(at, buf, d=0.45, g=0.05):
    """a cell door swings: a low, soft hinge groan (no squeal)"""
    n = int(d * SR)
    f = np.linspace(180, 120, n) * (1 + 0.04 * np.sin(np.linspace(0, 40, n)))
    place(buf, fft_filter(tone(f, d, "tri"), hi=900) * env(n, 0.05, 0.2), at, g)


def bubble(at, buf, g=0.012):
    place(buf, tone(np.linspace(450, 900, 6), 0.05) * env(int(0.05 * SR), 0.005, 0.03), at, g)


def crack(at, buf, g=0.06):
    """an eggshell cracks: a dry little snap"""
    place(buf, S(noiseband(0.06, 900, 3500, 0.001, 0.05) * 0.8, thump(300, 100, 60) * 0.3), at, g)


def zap(at, buf, g=0.05):
    """a small electric fizz, kept soft and below 5 kHz"""
    place(buf, noiseband(0.12, 1200, 4200, 0.002, 0.1) * (0.6 + 0.4 * np.sign(np.sin(np.linspace(0, 60, int(0.12 * SR))))), at, g)



def hiss(at, buf, d=1.0, g=0.08, lo=900, hi=4500):
    n = int(d * SR)
    place(buf, fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi) * env(n, 0.01, d * 0.6), at, g)


def tinkle(at, buf, g=0.05):
    place(buf, ding(88 + int(rng.integers(0, 3)) * 2, 0.5, 1.0), at, g)


def puff(at, buf, d=0.6, g=0.08):
    """you blow out: a soft breath"""
    place(buf, noiseband(d, 250, 1800, 0.05, d * 0.7), at, g)



# ================================================================= sound helpers for the ants
def rustle(d, g=1.0, density=1.0, seed=3):
    """a swarm of tiny feet: grainy high noise in little bursts (kept between 1.4 and 4.4 kHz)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    x = fft_filter(q.normal(0, 1, n), lo=1400, hi=4400)
    am = np.abs(fft_filter(q.normal(0, 1, n), hi=38 * density))
    am = (am / max(1e-9, am.max())) ** 1.6
    return x * am * g / max(1e-9, np.abs(x * am).max())


def patter(t0, t1, buf, g=0.02, rate=14, seed=5):
    """single ant footsteps: tiny soft ticks at an uneven rate"""
    q = np.random.default_rng(seed)
    at = t0
    while at < t1:
        place(buf, tick(2400 if q.uniform() < 0.5 else 1900, 0.012), at, g * q.uniform(0.5, 1.0))
        at += q.exponential(1 / rate)


def tagpop(at, buf, m=79, g=0.05):
    """a tag pops on: a soft blip and a tiny thump"""
    place(buf, S(blip(m, 0.06), thump(240, 80, 40) * 0.25), at, g)


def boing(at, buf, g=0.05, up=True):
    """a soft rising (or falling) slide on a sine: the scale needle, a wobble"""
    d = 0.35
    f = np.geomspace(220, 520, int(d * SR)) if up else np.geomspace(520, 200, int(d * SR))
    place(buf, tone(f, d, "sine") * env(int(d * SR), 0.01, 0.2), at, g)


def whip(at, buf, g=0.24):
    place(buf, whoosh(0.5, 0.55, 300, 2600), at - 0.3, g)


# ================================================================= sound helpers for the bees
def buzz(d, f=190, g=1.0, seed=1, glide=None, wob=6.0):
    """a soft cartoon buzz: a rounded wing hum with a little wobble, low-passed (no harsh edge)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    ff = np.full(n, float(f)) if glide is None else np.geomspace(f, glide, n)
    ff = ff * (1 + 0.03 * np.sin(2 * np.pi * wob * np.arange(n) / SR + q.uniform(0, 6)))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.tanh(1.6 * np.sin(ph)) + 0.3 * np.sin(2 * ph)
    x = fft_filter(x, lo=90, hi=1400) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * np.arange(n) / SR))
    return x / max(1e-9, np.abs(x).max()) * env(n, 0.06, min(0.25, d * 0.4)) * g


def crunch(at, buf, g=0.08):
    """a bite of dry toast"""
    for k in range(4):
        place(buf, noiseband(0.05, 700, 3600, 0.002, 0.045), at + k * 0.035, g * (1 - k * 0.2))


def click(at, buf, g=0.16):
    """the big button goes down: a chunky plastic clunk"""
    place(buf, S(thump(95, 50, 22), noiseband(0.03, 500, 2500, 0.001, 0.025) * 0.5), at, g)


def drain(at, buf, d=0.5, g=0.05):
    """the colour drains away: a soft falling slide"""
    n = int(d * SR)
    place(buf, tone(np.geomspace(620, 180, n), d) * env(n, 0.02, 0.3), at, g)



# ================================================================= sound helpers for the rocket
def wind(t0, t1, g=0.02, seed=4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, NL), lo=120, hi=900)
    x /= np.abs(x).max()
    m = 0.6 + 0.4 * np.abs(fft_filter(q.normal(0, 1, NL), hi=0.4)) / 0.02
    return x * np.clip(m, 0.3, 1.4) * win(t0, t1, 0.3) * g


def stamp(at, buf, g=0.2):
    place(buf, S(thump(70, 50, 14), noiseband(0.05, 300, 1600, 0.001, 0.04) * 0.5), at, g)


def boom(at, buf, g=0.3):
    """a big low BOOM, rounded (no crack)"""
    place(buf, S(thump(45, 40, 6) * 1.0, rumble(1.6, 30, 180) * env(int(1.6 * SR), 0.005, 1.2) * 0.6), at, g)



def pop_(at, buf, m=72, g=0.04):
    """a soft cell pop: a tiny rounded bubble"""
    place(buf, S(tone(np.geomspace(midi(m - 12), midi(m), int(0.07 * SR)), 0.07) * env(int(0.07 * SR), 0.004, 0.05), thump(200, 80, 50) * 0.2), at, g)



# ================================================================= sound helpers for the mosquitoes
def slap(at, buf, g=0.2):
    """a hand slap on skin: a short soft smack and a body thump"""
    place(buf, S(noiseband(0.07, 500, 3200, 0.001, 0.06) * 0.8, thump(110, 60, 28) * 0.6), at, g)


def tinypops(t0, t1, n, buf, g=0.02, seed=3):
    q = np.random.default_rng(seed)
    for k in range(n):
        at = t0 + (t1 - t0) * q.uniform() ** 0.8
        place(buf, ding(84 + int(q.integers(0, 6)), 0.25, 1.0), at, g * q.uniform(0.4, 1.0))


def splash(at, buf, g=0.12):
    place(buf, S(noiseband(0.5, 250, 3000, 0.005, 0.45) * 0.7, thump(90, 40, 18) * 0.4), at, g)


def gulp(at, buf, g=0.12):
    place(buf, S(thump(140, 120, 26) * 0.8, tone(np.geomspace(300, 120, int(0.12 * SR)), 0.12) * env(int(0.12 * SR), 0.005, 0.08) * 0.5), at, g)
    for k in range(4):
        bubble(at + 0.1 + k * 0.07, buf, 0.03)




# ================================================================= the tune: Gary's walk
BPM = 96
B = 60 / BPM
SWING = 0.64                                  # where the off-beat eighth falls inside the beat
CH = [[50, 57, 62, 65], [55, 58, 62, 67], [49, 55, 61, 64], [50, 57, 62, 65]]       # Dm, Gm, A7/C#, Dm
ROOT = [38, 43, 45, 38]
MOTIF = [74, None, 77, 76, 74, None, None, 69,   70, None, 74, 72, 70, None, None, None,
         73, None, 76, 74, 73, None, 69, None,   74, None, None, 69, 62, None, None, None]   # four bars of swung eighths


def walk(t0, t1, gain=1.0, mel=True, comp=True, bar0=0, transpose=0, vel=0.5):
    """tip-toe: a low note on 1 and 3, a short chord on 2 and 4, the tune in short swung notes"""
    out = np.zeros(NL)
    k = bar0 * 8
    while True:
        beat = (k - bar0 * 8) // 2
        at = t0 + beat * B + (SWING * B if k % 2 else 0)
        if at >= t1:
            return out
        bar = (k // 8) % 4
        pos = k % 8
        if pos in (0, 4):
            place(out, piano((ROOT[bar] if pos == 0 else ROOT[bar] + 7) + transpose, 0.5, 0.55), at, 0.34 * gain)
        if comp and pos in (2, 6):
            place(out, chord([m + transpose for m in CH[bar][1:]], 0.26, 0.42), at, 0.17 * gain)
        m = MOTIF[k % 32]
        if mel and m is not None:
            place(out, piano(m + transpose, 0.42, vel), at, 0.27 * gain)
        k += 1


def warm(t0, t1, ms, g=1.0):
    """a felt pad under a moment"""
    d = t1 - t0
    x = fft_filter(sum(tone(midi(m) * np.array([1, 1.002]), d) + 0.25 * tone(midi(m), d, "tri") for m in ms), hi=1000)
    out = np.zeros(NL)
    place(out, x * env(len(x), min(0.5, d * 0.3), min(0.7, d * 0.4)) * 0.02 * g, t0)
    return out


def splat(at, buf, g=0.3):
    """a wet slice on tile: a round smack, then juice"""
    place(buf, S(noiseband(0.09, 350, 2600, 0.001, 0.08) * 0.8, thump(85, 70, 22)), at, g)
    place(buf, noiseband(0.35, 700, 3800, 0.01, 0.3) * 0.35, at + 0.03, g * 0.6)
    q = np.random.default_rng(int(at * 100) + 5)
    for _ in range(9):
        place(buf, tone(np.geomspace(500, 1000, 5) * q.uniform(0.7, 1.4), 0.04) * env(int(0.04 * SR), 0.003, 0.03), at + 0.12 + q.uniform(0, 0.5), g * 0.10 * q.uniform(0.4, 1))


def balloon(at, buf, g=0.16):
    """a germ pops like a balloon: round, not a bang"""
    place(buf, S(noiseband(0.05, 400, 3000, 0.001, 0.045) * 0.7, thump(260, 160, 45) * 0.9), at, g)
    place(buf, sparkle(0.35, 86), at + 0.02, g * 0.22)


def drops(t0, t1, buf, rate=9, g=0.02, seed=8):
    q = np.random.default_rng(seed)
    at = t0
    while at < t1:
        f = q.uniform(500, 1100)
        place(buf, tone(np.geomspace(f, f * 1.7, 5), 0.05) * env(int(0.05 * SR), 0.004, 0.035), at, g * q.uniform(0.4, 1))
        at += q.exponential(1 / rate)


def water(t0, t1, g=0.05, lo=150, hi=1500, seed=6):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, NL), lo=lo, hi=hi)
    x /= np.abs(x).max()
    m = 0.7 + 0.3 * np.sin(2 * np.pi * 1.7 * t) * np.sin(2 * np.pi * 0.6 * t + 1)
    return x * m * win(t0, t1, 0.12) * g


def murmur(t0, t1, g=0.05, seed=9):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, NL), lo=180, hi=900)
    x /= np.abs(x).max()
    return x * (0.75 + 0.25 * np.sin(2 * np.pi * 0.9 * t)) * win(t0, t1, 0.25) * g


def gurgle(at, buf, g=0.12):
    """a stomach that has bad news"""
    d = 0.95
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = 95 + 45 * np.sin(2 * np.pi * 2.3 * tt) + 22 * np.sin(2 * np.pi * 9 * tt)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * tt)) + 0.35 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    place(buf, fft_filter(x, hi=900) * env(n, 0.06, 0.35), at, g)
    for k in range(6):
        bubble(at + 0.1 + k * 0.13, buf, g * 0.14)


def squeak(at, buf, up=True, g=0.03):
    d = 0.11
    f = np.geomspace(620, 980, 8) if up else np.geomspace(980, 620, 8)
    place(buf, tone(f, d) * env(int(d * SR), 0.01, 0.06), at, g)


def clunk(at, buf, g=0.26):
    """a bank of stadium lights"""
    place(buf, S(thump(62, 45, 11), noiseband(0.05, 250, 1500, 0.001, 0.045) * 0.5), at, g)
    place(buf, fft_filter(tone(98, 0.9, "tri"), hi=500) * env(int(0.9 * SR), 0.01, 0.8), at + 0.02, g * 0.12)


music = np.zeros(NL)
sfx = np.zeros(NL)

# ---- K: the drop (0 .. 3.80). The room, the smack, silence, guilt.
splat(0.0, sfx, 0.34)
place(sfx, S(noiseband(0.10, 200, 1300, 0.003, 0.09), thump(80, 30, 26) * 0.5), 0.42, 0.10)          # it flops flat
place(sfx, whoosh(0.32, 0.5, 250, 1300), 1.22, 0.06)                                                  # look left
place(sfx, whoosh(0.32, 0.5, 250, 1300), 1.96, 0.06)                                                  # look right
for at, m in ((1.36, 62), (2.10, 61), (2.75, 57)):                                                    # three guilty notes
    place(music, piano(m, 0.7, 0.45), at, 0.24)
place(sfx, whoosh(0.6, 0.85, 350, 2800), J["F"] - 0.55, 0.26)                                         # the dive

# ---- F: the floor at germ size (3.80 .. 12.85)
music += walk(3.96, 8.35, 0.95)
patter(4.3, 6.2, sfx, 0.030, 9, seed=5)                                                               # hands and feet on the ropes
squeak(4.75, sfx, True, 0.016); squeak(5.35, sfx, False, 0.014)
place(sfx, blip(79, 0.08), 5.62, 0.030)                                                               # one looks back
place(sfx, S(thump(150, 60, 34) * 0.7, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.4), 6.20, 0.08)
for k in range(9):
    place(sfx, tick(2400 if k % 2 == 0 else 1600, 0.02), 6.35 + k * 0.1, 0.26)                       # the stopwatch
place(sfx, ding(79, 0.9), 7.15, 0.085)                                                                # it stops
tagpop(7.90, sfx, 76)
splash(8.42, sfx, 0.15)
sfx += water(8.45, 10.0, 0.085, seed=61)                                                              # the wave
drops(8.6, 10.1, sfx, 12, 0.018, seed=62)
music += walk(8.95, 11.35, 0.85, bar0=2)
boing(10.20, sfx, 0.045, False)                                                                       # the gummy: nothing sticks
tagpop(10.45, sfx, 79)
place(sfx, whoosh(0.35, 0.5, 250, 1400), 11.50, 0.06)                                                 # Gary turns round
for i, m in enumerate((50, 53, 57, 62)):                                                              # his four notes
    place(music, piano(m, 0.9 if i == 3 else 0.35, 0.6), 11.92 + i * 0.13, 0.36)
tagpop(12.02, sfx, 72)

# ---- K: the bite (12.85 .. 14.22)
whip(J["B"], sfx)
place(music, chord([50, 57, 62, 65], 0.8, 0.45), 12.98, 0.24)
place(sfx, S(noiseband(0.16, 450, 3200, 0.004, 0.14) * 0.8, thump(180, 60, 34) * 0.4), 13.53, 0.17)   # a wet crunch
for k in range(3):
    place(sfx, noiseband(0.08, 300, 1700, 0.01, 0.06), 13.74 + k * 0.17, 0.045)
place(sfx, whoosh(0.5, 0.9, 200, 1300), J["M"] - 0.46, 0.20)
place(sfx, thump(48, 30, 8), J["M"], 0.12)

# ---- M: the mouth (14.22 .. 17.74)
sfx += water(14.4, 17.7, 0.028, 120, 900, seed=63)
music += walk(14.42, 16.95, 0.85, mel=False, bar0=0)
drops(14.75, 17.4, sfx, 16, 0.024, seed=64)
for at in (15.35, 15.75, 16.10, 16.22, 16.62, 16.95):
    balloon(at, sfx, 0.17)
place(sfx, S(whoosh(0.28, 0.6, 250, 1600), thump(120, 60, 26) * 0.35), 16.36, 0.15)                   # the umbrella
place(music, piano(74, 0.5, 0.5), 16.48, 0.22)
place(sfx, noiseband(0.8, 180, 2200, 0.35, 0.2), 16.98, 0.16)                                         # the flood

# ---- S: the stomach (17.74 .. 22.68)
whip(J["S"], sfx)
place(sfx, tone(np.geomspace(520, 210, 40), 0.55) * env(int(0.55 * SR), 0.05, 0.3), 17.88, 0.022)     # down the slide
for at, g in ((18.45, 0.13), (18.97, 0.13), (19.69, 0.20)):
    splash(at, sfx, g)
    hiss(at + 0.05, sfx, 0.7, 0.035, 900, 3600)
drops(18.4, 22.5, sfx, 6, 0.022, seed=65)
sfx += water(17.8, 22.6, 0.022, 90, 500, seed=66)
place(music, chord([38, 50, 53, 57], 2.4, 0.5), 19.72, 0.32)                                          # nobody moves
place(music, piano(61, 1.6, 0.4), 20.55, 0.16)
for at in (21.60, 21.95):
    place(sfx, S(noiseband(0.05, 300, 1700, 0.002, 0.045), thump(130, 60, 34) * 0.6), at, 0.15)       # a hand; the other
for i, m in enumerate((50, 53, 57, 62)):
    place(music, piano(m, 0.9 if i == 3 else 0.32, 0.55), 22.02 + i * 0.12, 0.32)                     # he is back

# ---- G: heaven (22.68 .. 26.92), the only D major in the video
creak(23.0, sfx, 0.8, 0.045)
music += warm(23.0, 26.70, [50, 57, 62, 66], 1.5)
for i, m in enumerate((62, 66, 69, 74, 78)):
    place(music, piano(m, 1.6, 0.42), 23.25 + i * 0.13, 0.20)
for k in range(5):
    step(23.62 + k * 0.31, sfx, 0.050)
place(sfx, S(thump(95, 50, 24), noiseband(0.05, 250, 1300, 0.002, 0.04) * 0.4), 25.13, 0.16)          # the suitcase
place(music, chord([50, 57, 62, 66, 69], 1.5, 0.5), 25.78, 0.30)
place(sfx, sparkle(0.8, 86), 25.80, 0.030)

# ---- G: the stadium (26.92 .. 35.42)
clunk(26.98, sfx, 0.30)
clunk(27.50, sfx, 0.30)
sfx += murmur(27.1, 35.3, 0.050)
place(music, piano(62, 0.8, 0.45), 28.30, 0.22)                                                       # his arms sink
place(music, piano(61, 1.3, 0.45), 28.62, 0.22)
place(sfx, S(blip(62, 0.16), thump(110, 40, 24) * 0.4), 28.78, 0.08)
music += walk(29.38, 32.35, 0.75, bar0=1)
for k in range(4):
    step(29.55 + k * 0.2, sfx, 0.040)
tagpop(30.40, sfx, 74)
for at in (30.30, 30.62):
    place(sfx, whoosh(0.22, 0.5, 300, 1300), at, 0.035)                                               # heads shake
for k in range(3):
    step(31.05 + k * 0.2, sfx, 0.040)
place(sfx, S(noiseband(0.08, 200, 1200, 0.002, 0.07), thump(100, 50, 28) * 0.8), 31.95, 0.16)         # another bag
place(sfx, S(thump(90, 40, 26), noiseband(0.05, 250, 1100, 0.002, 0.04) * 0.4), 32.92, 0.12)          # he sits
music += walk(32.98, 35.15, 0.70, mel=False, bar0=3)
crunch(33.52, sfx, 0.12)
gulp(33.72, sfx, 0.08)
drops(34.0, 35.2, sfx, 13, 0.020, seed=67)                                                            # the cup fizzes
gulp(34.72, sfx, 0.12)
drain(34.97, sfx, 0.5, 0.050)                                                                         # he turns purple

# ---- X: the way out (35.42 .. 38.66)
whip(J["X"], sfx)
sfx += water(35.42, 37.05, 0.110, 160, 1700, seed=68)
place(sfx, tone(200 + 60 * np.sin(np.linspace(0, 13, 300)) + np.linspace(240, 0, 300), 1.4) * env(int(1.4 * SR), 0.1, 0.4), 35.60, 0.026)
music += walk(35.62, 36.95, 0.70, bar0=3)
place(sfx, whoosh(0.5, 0.85, 350, 2600), J["D"] - 0.45, 0.22)
creak(37.35, sfx, 0.62, 0.050)
patter(37.75, 38.35, sfx, 0.018, 18, seed=15)                                                         # the roll makes a run for it
place(sfx, S(thump(70, 60, 14), noiseband(0.07, 200, 1500, 0.001, 0.06) * 0.6), 38.05, 0.30)          # slam
fl = int(1.7 * SR)
place(sfx, fft_filter(rng.normal(0, 1, fl), lo=160, hi=1500) * 0.33 * np.interp(np.linspace(0, 1, fl), [0, 0.12, 0.45, 1], [0, 1, 0.7, 0]), 38.16, 0.40)   # flush, still going through the dark dip

# ---- K: the belly window (38.66 .. 44.86)
music += warm(39.0, 42.35, [50, 57, 62, 65], 1.1)
unpoof(39.62, sfx, 0.11)
place(music, chord([46, 58, 62, 65], 1.6, 0.45), 39.60, 0.24)                                         # Bb: something kinder
tinypops(40.35, 41.35, 14, sfx, 0.016, seed=71)                                                       # they cheer
for i, m in enumerate((65, 69, 70, 74)):
    place(music, piano(m, 0.9, 0.45), 40.40 + i * 0.16, 0.20)
place(music, chord([53, 60, 65, 69], 1.6, 0.45), 41.45, 0.24)
pop_(42.41, sfx, 67, 0.090)                                                                           # Gary
place(music, piano(50, 1.4, 0.6), 42.45, 0.34)
gurgle(43.0, sfx, 0.16)
tagpop(43.30, sfx, 67)
place(music, chord([45, 49, 55, 61], 1.5, 0.45), 43.65, 0.26)                                         # A7, left hanging

# ---- K: the second slice, and round again (44.86 .. the smack)
whip(J["K3"], sfx)
music += walk(44.98, 47.65, 0.75, bar0=0)
tagpop(46.90, sfx, 79)
for i, at in enumerate((47.86, 48.00, 48.13, 48.27, 48.40)):                                          # wet hands
    squeak(at, sfx, i % 2 == 0, 0.032)
place(sfx, S(tone(np.geomspace(300, 1100, 40), 0.16) * env(int(0.16 * SR), 0.01, 0.08) * 0.4, noiseband(0.12, 500, 3000, 0.003, 0.1) * 0.5), 48.62, 0.20)   # fwip
place(sfx, tone(np.geomspace(900, 330, 60), 0.44) * env(int(0.44 * SR), 0.05, 0.06), 48.78, 0.055)    # it falls ... onto frame 1

# ---- a quiet kitchen under the host's scenes, unbroken across the loop
hum = fft_filter(np.random.default_rng(41).normal(0, 1, NL), lo=60, hi=300) * 0.007
sfx += hum * np.clip(win(-1, J["F"] - 0.1, 0.2) + win(J["B"], J["M"], 0.15) + win(J["K2"] + 0.1, DUR + 0.0, 0.0001), 0, 1)

# ---- fold the 6 s tail back onto the start
for k, b in enumerate((music, sfx)):
    b[: NL - N] += b[N:]
music, sfx, t = music[:N], sfx[:N], t[:N]


def box_same(x, n):
    """np.convolve(x, np.ones(n) / n, "same"), computed with a running sum (same numbers, much faster)"""
    a = (n - 1) // 2
    xp = np.concatenate([np.zeros(n - 1 - a + 1), x, np.zeros(a)])
    c = np.cumsum(xp)
    return (c[n:] - c[:-n])[: len(x)] / n


def box_valid(x, n):
    """np.convolve(x, np.ones(n) / n, "valid") with a running sum"""
    c = np.concatenate([[0.0], np.cumsum(x)])
    return (c[n:] - c[:-n]) / n


# ----------------------------------------------------------------- narration: placed exactly at events.json, never retimed
vo = np.zeros(N)
for key, start in V.items():
    x = load_vo(key)
    voiced = x[np.abs(x) > 0.02]
    place(vo, x * 0.11 / max(1e-9, np.sqrt(np.mean(voiced ** 2))) * 10 ** (LOUD.get(key, 0.0) / 20), start, 1.0)

vo = fft_filter(vo, lo=70)
cw = int(0.01 * SR)
lvl = np.sqrt(box_same(vo ** 2, cw)) + 1e-9
thr = 10 ** (-24 / 20)
gain = np.where(lvl > thr, (thr * (lvl / thr) ** (1 / 3)) / lvl, 1.0)
rw = int(0.15 * SR)
gain = -box_valid(np.pad(-gain, (rw, 0), mode="edge"), rw)[: len(vo)]
gain = np.minimum(gain, box_same(gain, cw))
vo = vo * gain
vo = 0.85 * vo + 0.15 * fft_filter(vo, hi=6000)

# ----------------------------------------------------------------- mix with smooth ducking
win_n = int(0.25 * SR)
vo_env = box_same(np.concatenate([np.abs(vo[-win_n:]), np.abs(vo), np.abs(vo[:win_n])]), win_n)[win_n:-win_n]   # circular: the duck is the same on both sides of the loop seam
duck = 1 - 0.7 * np.clip(vo_env / 0.04, 0, 1)
music = fft_filter(music, lo=40, hi=4500)
sfx = fft_filter(sfx, lo=40, hi=5000)
mix = vo + music * 0.5 * duck + sfx * 0.45 * (1 - 0.35 * (1 - duck))
mix = 0.8 * mix + 0.2 * fft_filter(mix, hi=6500)


def limiter(x, ceiling=10 ** (-2.8 / 20), look=int(0.005 * SR), rel=int(0.08 * SR)):
    from numpy.lib.stride_tricks import sliding_window_view
    need = np.minimum(1.0, ceiling / np.maximum(np.abs(x), 1e-9))
    g = sliding_window_view(np.pad(need, (look, look), constant_values=1), 2 * look + 1).min(axis=1)
    out = np.empty_like(g)
    a = np.exp(-1 / rel)
    cur = 1.0
    for i in range(0, len(g), 64):
        blk = g[i:i + 64]
        m = blk.min()
        cur = m if m < cur else cur * a ** 64 + m * (1 - a ** 64)
        out[i:i + 64] = np.minimum(cur, blk)
    return x * out


rms_vo = np.sqrt(np.mean(vo[np.abs(vo) > 0.02] ** 2))
mix *= float(sys.argv[2]) if len(sys.argv) > 2 else 0.185 / max(1e-9, rms_vo)
mix = limiter(mix)
sf.write(sys.argv[1], np.stack([mix, mix], axis=1), SR, subtype="PCM_16")
print("wrote", sys.argv[1], f"{N / SR:.2f}s", "music rms", f"{np.sqrt(np.mean((music * 0.5) ** 2)):.4f}", "sfx rms", f"{np.sqrt(np.mean((sfx * 0.45) ** 2)):.4f}", "vo rms", f"{rms_vo:.4f}")
