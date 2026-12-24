"""Music + SFX (numpy) mixed with the creator's narration, for "This Dolphin Is Robbing Me" (49.14 s, loops).

A NEW tune for this episode: "One Fish, Please", a rolling 6/8 sea song on soft felt piano, in G major.
It bounces while she robs you, goes dull and slow under the water, and dies in the storm: one low note, no jokes there.
Then one long whistle over the empty sea. Every fin that comes up gives a note back, and with all eight the whole tune returns.
The buffers run 6 s past the end and the tail is folded onto the start, so nothing breaks at the loop.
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
rng = np.random.default_rng(2626)
t = np.arange(NL) / SR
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




def drops(t0, t1, buf, rate=9, g=0.02, seed=8):
    q = np.random.default_rng(seed)
    at = t0
    while at < t1:
        f = q.uniform(500, 1100)
        place(buf, tone(np.geomspace(f, f * 1.7, 5), 0.05) * env(int(0.05 * SR), 0.004, 0.035), at, g * q.uniform(0.4, 1))
        at += q.exponential(1 / rate)


def squeak(at, buf, up=True, g=0.03):
    d = 0.11
    f = np.geomspace(620, 980, 8) if up else np.geomspace(980, 620, 8)
    place(buf, tone(f, d) * env(int(d * SR), 0.01, 0.06), at, g)


# ================================================================= the tune: "One Fish, Please", 6/8, G major
def pads(at, buf, g=0.05, m=0):
    """a hand lands: a round, dry pat"""
    place(buf, S(thump(150 + 10 * m, 70, 34) * 0.7, noiseband(0.05, 300, 1700, 0.002, 0.045) * 0.4), at, g)


E8 = DUR / 240                                   # 40 bars of six eighths fill the video exactly, so the loop never limps
music, sfx, deep = np.zeros(NL), np.zeros(NL), np.zeros(NL)
#        bass, fifth-ish answer, two inner notes  (G  D/F#  Em  C  |  G/B  Am  D  G)
PROG = [(43, 50, 59, 62), (42, 50, 57, 62), (40, 47, 55, 59), (36, 48, 55, 64), (47, 50, 55, 62), (45, 52, 57, 60), (38, 50, 54, 60), (43, 50, 55, 59)]
#        (eighth within the 48-eighth phrase, note, length in eighths)
TUNE = [(0, 74, 2), (2, 71, 1), (3, 67, 2), (5, 69, 1), (6, 71, 1), (7, 72, 1), (8, 71, 1), (9, 69, 3), (12, 71, 2), (14, 67, 1), (15, 64, 2), (17, 67, 1), (18, 72, 1), (19, 71, 1), (20, 69, 1), (21, 67, 3),
        (24, 74, 2), (26, 76, 1), (27, 74, 2), (29, 71, 1), (30, 72, 2), (32, 69, 1), (33, 64, 3), (36, 66, 1), (37, 69, 1), (38, 72, 1), (39, 74, 2), (41, 72, 1), (42, 71, 1), (43, 69, 1), (44, 71, 1), (45, 67, 3)]


def song(t0, t1, voices="bmt", gain=1.0, buf=None, up=0):
    """b = the rocking bass, m = the inner notes, t = the tune, e = its echo an octave up"""
    buf = music if buf is None else buf
    gain *= 0.80
    for k in range(int(np.ceil(t0 / E8 - 1e-6)), int(np.ceil(t1 / E8 - 1e-6))):
        at, p, e = k * E8, PROG[(k // 6) % 8], k % 6
        if "b" in voices and e in (0, 3):
            place(buf, piano(p[0] if e == 0 else p[1], 1.3, 0.55), at, (0.36 if e == 0 else 0.22) * gain)
        if "m" in voices and e in (2, 5):
            place(buf, chord([p[2], p[3]], 0.55, 0.40), at + 0.008, 0.21 * gain)
        for b0, m, d in TUNE:
            if b0 == k % 48:
                if "t" in voices:
                    place(buf, piano(m - 12 + up, max(0.7, d * 0.42), 0.55), at + 0.005, 0.33 * gain)
                if "e" in voices:
                    place(buf, piano(m + up, 0.8, 0.4), at + E8 / 2, 0.07 * gain)


def burst(at, g=0.17, d=0.8):
    """she comes up: a round body of water, then the drops"""
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=180, hi=2400) * np.minimum(1, np.arange(n) / (0.05 * SR)) * np.exp(-np.linspace(0, 5.5, n))
    place(sfx, x / np.abs(x).max(), at - 0.04, g * 1.5)
    place(sfx, thump(85, 60, 12), at, g * 1.1)
    drops(at + 0.25, at + 1.05, sfx, 13, 0.022, int(at * 10))


def snap(at, g=0.20):
    """her mouth shuts on the fish: a soft double knock and a wet bit"""
    g *= 1.4
    place(sfx, S(thump(260, 110, 42), noiseband(0.05, 500, 2600, 0.002, 0.045) * 0.6), at, g)
    place(sfx, thump(200, 80, 44), at + 0.055, g * 0.6)
    gulp(at + 0.28, sfx, 0.07)


def paper(at, g=0.07, d=0.22):
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=900, hi=4300) * (0.45 + 0.55 * np.abs(np.sin(np.linspace(0, 19, n)))) * env(n, 0.012, d * 0.6)
    place(sfx, x / np.abs(x).max(), at, g)


def tear(at, d=0.34, g=0.12):
    n = int(d * SR); q = np.random.default_rng(7)
    x = fft_filter(q.normal(0, 1, n), lo=700, hi=4200) * (0.3 + 0.7 * (q.random(n // 240 + 1).repeat(240)[:n])) * np.linspace(0.5, 1, n) * env(n, 0.01, 0.05)
    place(sfx, x / np.abs(x).max(), at, g)


def chirp(at, g=0.030, up=True, n=3):
    """a dolphin says something: short soft sine sweeps, kept low and sweet"""
    for k in range(n):
        f = np.geomspace(900, 1700, 12) if up else np.geomspace(1500, 850, 12)
        d = 0.075 + 0.02 * k
        place(sfx, tone(f * (1 + 0.06 * k), d) * env(int(d * SR), 0.012, 0.045), at + k * 0.105, g)


def clicks(at, n=9, g=0.02):
    for k in range(n):
        place(sfx, S(tick(1500, 0.014), thump(420, 90, 90) * 0.3), at + 0.05 * k * (1 - 0.03 * k), g)


def noise_bed(t0, t1, lo, hi, g, seed, sway=0.3, fade=0.4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, NL), lo=lo, hi=hi); x /= np.sqrt(np.mean(x ** 2))
    m = fft_filter(q.normal(0, 1, NL), hi=0.5); m = 1 + sway * m / np.abs(m).max()
    return x * m * win(t0 + fade, t1 - fade, fade) * g


J = dict(B=5.66, C=7.55, D=9.32, E=12.20, U=14.05, G=19.98, H=22.16, S=25.98, A=30.92, W=33.56, L=40.26, M=43.28, N=47.98)      # mirror lib/world.js
for k in "BCDEHMN":
    whip(J[k], sfx, 0.20)
for k in "UGWL":
    place(sfx, whoosh(0.7, 0.45, 250, 2000), J[k] - 0.32, 0.17)

# ---- she is robbing you
song(0.0, 9.35, "bmt", 1.0)
burst(-0.04 + DUR, 0.12, 0.7); snap(0.02, 0.20); chirp(1.42, 0.026); paper(1.30, 0.05); chirp(2.55, 0.022, True, 2)
bonk = lambda at, m=62, g=0.12: place(sfx, S(thump(210, 90, 30), note(m, 0.12, "sine", 1500, 0.002, 0.09) * 0.5), at, g)
paper(3.95, 0.05); place(sfx, whoosh(0.3, 0.5, 300, 1800), 4.75, 0.05); tagpop(5.02, sfx, 74, 0.03)
burst(5.70, 0.17); paper(6.52, 0.085); place(sfx, whoosh(0.28, 0.5, 300, 2000), 6.70, 0.07); snap(6.98, 0.20)
burst(7.60, 0.17); paper(8.12, 0.085); place(sfx, whoosh(0.28, 0.5, 300, 2000), 8.26, 0.07); snap(8.52, 0.20); chirp(8.95, 0.024, True, 2)

# ---- the empty bin: the tune tiptoes
song(9.4, 12.1, "b", 0.8)
for k, m in enumerate((71, 69, 67, 66)):
    place(music, piano(m, 0.8, 0.45), 9.62 + k * 2 * E8, 0.20)
bird(9.75, sfx, 0.010); bird(9.95, sfx, 0.008); bird(11.70, sfx, 0.009)
place(sfx, S(thump(130, 40, 20), ding(55, 0.5, 0.4)), 11.18, 0.14); place(sfx, ding(55, 0.7, 0.35), 11.42, 0.04)

# ---- where is she getting it? a wink, a dive
for k, m in enumerate((43, 46, 47, 50, 47, 46)):
    place(music, piano(m, 0.6, 0.5), 12.30 + k * E8 * 1.5, 0.30)
place(sfx, ding(79, 0.5, 0.5), 12.96, 0.05); chirp(13.12, 0.020, True, 2)
burst(13.86, 0.24, 1.0); place(sfx, thump(60, 50, 7), 13.88, 0.24)

# ---- under the water: the same tune, slow and dull, as if you had water in your ears
for k, (m, l) in enumerate(((62, 2), (59, 1), (55, 2), (57, 1), (59, 2), (60, 1), (59, 3), (57, 3), (55, 2), (52, 1), (55, 3))):
    pass
at = 14.35
for m, l, b in ((67, 3, 43), (71, 3, 0), (69, 3, 42), (66, 3, 0), (67, 3, 40), (71, 3, 0), (72, 3, 36), (67, 3, 0), (64, 3, 45)):
    place(deep, piano(m - 12, 2.4, 0.55), at, 0.52)
    if b:
        place(deep, piano(b, 2.6, 0.5), at, 0.55); place(deep, piano(b + 19, 2.2, 0.4), at + 2 * E8, 0.26)
    at += l * E8
deep = fft_filter(deep, hi=850)
sfx += noise_bed(14.0, 20.0, 60, 420, 0.030, 11, 0.4, 0.25)
q_ = np.random.default_rng(12)
for a in np.sort(q_.uniform(14.1, 19.6, 34)):
    bubble(a, sfx, 0.020 * q_.uniform(0.4, 1))
for k in range(10):
    bubble(14.12 + 0.05 * k, sfx, 0.030)
clicks(15.20, 11, 0.030); clicks(16.75, 9, 0.026)
place(sfx, ding(67, 1.1, 0.5), 15.92, 0.06); place(sfx, ding(71, 1.1, 0.5), 16.02, 0.05); place(sfx, ding(74, 1.2, 0.5), 16.12, 0.045)      # the secret
paper(17.90, 0.045, 0.3); tear(18.72, 0.34, 0.13); chirp(19.36, 0.020, True, 2)

# ---- a crumb of paper, the same whole fish
place(music, piano(79, 0.5, 0.45), 20.16, 0.20); place(music, piano(78, 0.5, 0.45), 20.48, 0.18); tagpop(20.18, sfx, 81, 0.022)
place(music, piano(43, 0.9, 0.55), 21.12, 0.34); place(music, piano(38, 0.9, 0.55), 21.34, 0.32); place(sfx, whoosh(0.26, 0.5, 300, 2000), 21.14, 0.06); snap(21.40, 0.22)

# ---- her name was Kelly
song(22.2, 25.9, "bmt", 0.85)
tagpop(23.54, sfx, 79, 0.05); chirp(23.72, 0.030); drops(22.4, 23.6, sfx, 5, 0.012, 3); chirp(25.05, 0.018, False, 2)
for a in (24.86, 25.10):
    pads(a, sfx, 0.055, 0)

# ---- the storm: one low note. no jokes.
n_ = int(8.2 * SR); q_ = np.arange(n_) / SR
low = sum(a * np.sin(2 * np.pi * midi(31) * h * q_ * (1 + d)) for h, a, d in ((1, 1.0, 0), (1, 0.6, 0.0012), (2, 0.42, 0), (3, 0.14, 0.0008))) * env(n_, 0.9, 1.6)
place(music, low / np.abs(low).max(), 25.92, 0.17)
for a in (26.05, 28.35, 30.95):
    place(music, piano(31, 2.6, 0.7), a, 0.42)
sfx += noise_bed(25.95, 31.2, 500, 4200, 0.036, 21, 0.35, 0.35)                                       # rain
sfx += noise_bed(26.0, 33.6, 90, 700, 0.040, 22, 0.9, 0.5)                                            # wind
sfx += noise_bed(30.8, 33.7, 60, 500, 0.045, 23, 0.9, 0.5)                                            # the big sea
boom(26.75, sfx, 0.26); boom(28.62, sfx, 0.30)
for k, a in enumerate((28.60, 28.92, 29.22, 29.50, 29.86, 30.18)):
    place(sfx, S(thump(120 - 6 * k, 70, 20), noiseband(0.09, 250, 2000, 0.002, 0.08) * 0.6), a, 0.15)
place(sfx, S(thump(60, 50, 7), rumble(0.9, 40, 300) * env(int(0.9 * SR), 0.03, 0.7) * 0.5), 29.62, 0.26)

# ---- twelve days later: almost nothing. Then the whistle.
sfx += noise_bed(33.5, 40.4, 120, 900, 0.017, 31, 0.8, 0.4)
for a in (33.80, 34.70, 36.55, 37.45):
    n_ = int(0.5 * SR); place(sfx, fft_filter(rng.normal(0, 1, n_), lo=150, hi=900) * env(n_, 0.2, 0.28), a, 0.045)      # water against the boat
place(music, piano(55, 2.0, 0.42), 33.72, 0.22); place(music, piano(50, 2.0, 0.42), 34.60, 0.20)
n_ = int(1.42 * SR); q_ = np.arange(n_) / SR
f_ = 1960 * (1 + 0.012 * np.sin(2 * np.pi * 27 * q_)) * (1 - 0.05 * np.exp(-q_ * 26)); wv = np.sin(2 * np.pi * np.cumsum(f_) / SR) * (0.74 + 0.26 * np.sin(2 * np.pi * 27 * q_)) + 0.06 * fft_filter(rng.normal(0, 1, n_), lo=1500, hi=3600)
wv *= env(n_, 0.03, 0.25); place(sfx, wv, 35.86, 0.15)
for k in range(1, 5):
    place(sfx, fft_filter(wv, hi=2600 - 350 * k), 35.86 + 0.31 * k, 0.034 * 0.55 ** k)                # far away it comes back
for k, (a, m) in enumerate(((37.95, 67), (38.35, 71), (38.60, 74), (38.85, 76), (38.98, 79), (39.10, 78), (39.22, 81), (39.32, 83), (39.42, 86))):
    place(music, piano(m - 12, 1.8, 0.55), a, 0.30)
    if k:
        n_ = int(0.45 * SR); place(sfx, fft_filter(rng.normal(0, 1, n_), lo=250, hi=2200) * env(n_, 0.015, 0.4), a - 0.05, 0.075)
place(music, chord([43, 50, 59, 62, 67, 74], 2.4, 0.6, 0.04), 39.44, 0.62); tagpop(39.27, sfx, 79, 0.045)
for a in (39.05, 39.62, 39.95):
    chirp(a, 0.022, a != 39.62)

# ---- did she miss him? or the fish?
song(40.35, 41.55, "bt", 0.75); place(music, chord([48, 55, 60, 64], 1.3, 0.45), 41.64, 0.30); place(music, piano(62, 1.2, 0.45), 42.26, 0.24); place(music, piano(66, 1.2, 0.45), 42.62, 0.22)
chirp(42.72, 0.026, True, 2); place(sfx, ding(74, 0.4, 0.4), 41.70, 0.02)

# ---- a present
burst(43.32, 0.15); song(43.4, 46.6, "bmt", 0.85); paper(45.02, 0.085); chirp(45.50, 0.022, True, 2)
place(music, piano(45, 1.0, 0.5), 46.68, 0.30); place(music, piano(44, 1.2, 0.5), 47.04, 0.30)          # "wait"
paper(46.9, 0.035, 0.3)
place(music, chord([42, 49, 57, 60], 0.9, 0.6), 47.46, 0.46)                                           # MY SCRIPT
song(48.25, DUR - 0.01, "bmt", 0.8); chirp(48.52, 0.028)

# ---- the pool laps quietly in every pool scene
sfx += noise_bed(-1, 14.0, 180, 1000, 0.0075, 41, 0.6, 0.3) + noise_bed(20.0, 26.0, 180, 1000, 0.0075, 42, 0.6, 0.3) + noise_bed(40.3, DUR + 1, 180, 1000, 0.0075, 43, 0.6, 0.3)
music += deep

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
mix = vo + music * 0.5 * duck + sfx * 0.52 * (1 - 0.35 * (1 - duck))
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
