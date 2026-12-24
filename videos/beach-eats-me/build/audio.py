"""Music + SFX (numpy) mixed with the creator's narration, for "The Beach Is Eating Me" (47.53 s, loops).

A NEW tune for this episode: "One Step Down", soft felt piano in D minor. Every bar sits one step lower than the last: it sinks with you.
When you stop fighting, the same tune is turned over into D major, and every bar climbs.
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
rng = np.random.default_rng(2727)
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


# ================================================================= the tune: "One Step Down", 4/4, D minor, then D major
def pads(at, buf, g=0.05, m=0):
    """a hand lands: a round, dry pat"""
    place(buf, S(thump(150 + 10 * m, 70, 34) * 0.7, noiseband(0.05, 300, 1700, 0.002, 0.045) * 0.4), at, g)


E8 = DUR / 144                                   # 18 bars of eight eighths fill the video exactly, so the loop never limps (91 bpm)
music, sfx, deep = np.zeros(NL), np.zeros(NL), np.zeros(NL)
#  Every bar of the minor tune sits one step lower than the bar before: it sinks. (bass, two inner notes, the tune in eighths; 0 = rest)
SINK = [(50, (57, 65), (74, 0, 77, 76, 74, 0, 69, 0)), (48, (57, 64), (72, 0, 76, 74, 72, 0, 69, 0)), (46, (53, 62), (70, 0, 74, 72, 70, 0, 65, 0)), (45, (52, 61), (69, 0, 73, 76, 73, 0, 69, 0))]
#  The same tune turned over: D major, and every bar climbs.
RISE = [(38, (57, 66), (69, 0, 74, 0, 78, 76, 74, 0)), (43, (59, 67), (71, 0, 74, 0, 79, 78, 76, 0)), (45, (61, 69), (73, 0, 76, 0, 81, 79, 76, 0)), (50, (62, 69), (74, 0, 78, 0, 81, 0, 78, 0))]


def song(t0, t1, prog, voices="bmt", gain=1.0, first=0, buf=None):
    buf = music if buf is None else buf
    k0 = int(np.ceil(t0 / E8 - 1e-6))
    for k in range(k0, int(np.ceil(t1 / E8 - 1e-6))):
        n = k - k0 + first * 8; bass, inn, tune = prog[(n // 8) % 4]; e = n % 8; at = k * E8
        if "b" in voices and e in (0, 4):
            place(buf, piano(bass if e == 0 else bass + 7, 1.7, 0.55), at, (0.36 if e == 0 else 0.20) * gain)
        if "m" in voices and e % 2 == 1:
            place(buf, piano(inn[(e // 2) % 2], 0.8, 0.40), at + 0.006, 0.17 * gain)
        if "t" in voices and tune[e]:
            place(buf, piano(tune[e], 1.3, 0.52), at + 0.004, 0.29 * gain)


def noise_bed(t0, t1, lo, hi, g, seed, sway=0.3, fade=0.4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, NL), lo=lo, hi=hi); x /= np.sqrt(np.mean(x ** 2))
    m = fft_filter(q.normal(0, 1, NL), hi=0.35); m = 1 + sway * m / np.abs(m).max()
    return x * m * win(t0 + fade, t1 - fade, fade) * g


def squelch(at, g=0.15, d=0.34, up=False, seed=1):
    """wet sand gives way: a thick, round slurp (low, no fizz)"""
    n = int(d * SR); q = np.random.default_rng(seed); x = np.linspace(0, 1, n)
    f = np.geomspace(150, 420, n) if up else np.geomspace(380, 120, n)
    f = f * (1 + 0.10 * np.sin(2 * np.pi * (17 + 6 * x) * x * d))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.55 + 0.45 * np.sin(2 * np.pi * 23 * x * d + 1)) * 0.6 + fft_filter(q.normal(0, 1, n), lo=160, hi=1300) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 14 * x * d))) * 0.55
    place(sfx, y / np.abs(y).max() * env(n, 0.02, d * 0.45), at, g)


def suck_pop(at, g=0.26):
    """a leg comes out: a rising slurp, a cork, falling drops"""
    squelch(at - 0.30, g * 0.55, 0.32, True, int(at * 7))
    place(sfx, S(tone(np.geomspace(190, 620, 24), 0.085) * env(int(0.085 * SR), 0.004, 0.05), thump(120, 90, 24) * 0.8), at, g)
    splash(at + 0.03, sfx, g * 0.45); drops(at + 0.18, at + 0.75, sfx, 12, 0.016, int(at * 3))


def blup(at, g=0.12, m=57):
    place(sfx, S(tone(np.geomspace(midi(m - 7), midi(m + 9), 20), 0.11) * env(int(0.11 * SR), 0.008, 0.05), thump(150, 60, 40) * 0.35), at, g)


def grains(t0, t1, n, g=0.03, seed=4, hi=1500, late=1.0):
    """big round stones knock together under water"""
    q = np.random.default_rng(seed)
    for a in t0 + (t1 - t0) * q.uniform(0, 1, n) ** late:
        f = q.uniform(280, 760); d = 0.06; tt = np.arange(int(d * SR)) / SR
        place(sfx, fft_filter((np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.83 * tt)) * np.exp(-tt * 75), hi=hi), a, g * q.uniform(0.35, 1))


def ropecreak(at, d=0.7, g=0.05, seed=2, f0=120):
    """a loaded rope: slow, low clicks run together"""
    n = int(d * SR); q = np.random.default_rng(seed); out = np.zeros(n + SR // 10); p = 0.0
    while p < d - 0.03:
        i = int(p * SR); y = noiseband(0.022, 220, 1200, 0.001, 0.019) + thump(f0 * 1.6, 40, 90)[: int(0.022 * SR)] * 0.8; out[i: i + len(y)] += y * (0.4 + 0.6 * np.sin(np.pi * p / d)) * q.uniform(0.6, 1); p += q.uniform(0.018, 0.034)
    place(sfx, out / np.abs(out).max(), at, g)


J = dict(M=2.50, B=5.66, S=8.58, F=12.02, P=16.16, Q=19.68, G=23.12, T=27.60, W=37.42, L=40.42, E=44.62)      # mirror lib/world.js
for k in "MBSFPQE":
    whip(J[k], sfx, 0.19)
for k in "GTWL":
    place(sfx, whoosh(0.7, 0.45, 220, 1600), J[k] - 0.32, 0.15)

# ---- the beach is eating me
song(0.0, 2.45, SINK, "bmt", 1.0)
squelch(0.42, 0.10, 0.30, False, 3); squelch(0.92, 0.09, 0.26, False, 5); squelch(1.20, 0.24, 0.45, False, 6); splash(1.24, sfx, 0.10); squelch(1.95, 0.09, 0.4, False, 8); drops(1.35, 2.0, sfx, 10, 0.012, 2)

# ---- the film version: a rolled, trembling, silent-film piano that walks down with you
for k in range(int((4.32 - 2.56) / 0.11)):
    a = 2.56 + 0.11 * k; root = (62, 61, 60, 59, 58, 57)[min(5, k // 3)]; place(music, piano(root - (12 if k % 2 else 0), 0.55, 0.55), a, 0.25 + 0.012 * k); place(music, piano(root + 3, 0.5, 0.45), a + 0.012, 0.13)
squelch(2.95, 0.08, 0.5, False, 11); squelch(3.45, 0.10, 0.5, False, 12); squelch(3.95, 0.15, 0.5, False, 13)
place(music, chord([38, 45, 50, 53], 1.1, 0.6), 4.40, 0.55); blup(4.78, 0.17, 60)

# ---- but it stops. at my waist.
bird(6.02, sfx, 0.009); bird(6.20, sfx, 0.007)
place(music, piano(62, 1.4, 0.5), 5.74, 0.26); place(music, piano(69, 1.2, 0.45), 6.76, 0.24); place(sfx, ding(69, 0.6, 0.4), 6.76, 0.03)
place(music, piano(65, 1.0, 0.45), 7.30, 0.22); place(music, piano(62, 1.6, 0.5), 7.62, 0.26); place(music, piano(50, 1.8, 0.5), 7.62, 0.26)

# ---- size for size: a tiptoe on the seesaw, and the slam
for k, (m, b) in enumerate(((62, 50), (65, 0), (69, 57), (65, 0), (62, 50))):
    a = J["S"] + 0.10 + k * E8 / 1.0 * 0.72; place(music, piano(m, 0.6, 0.5), a, 0.24)
    if b: place(music, piano(b - 12, 0.7, 0.5), a, 0.24)
place(sfx, S(thump(150, 80, 26), noiseband(0.05, 250, 1400, 0.002, 0.045) * 0.5), 9.00, 0.18); creak(9.05, sfx, 0.4, 0.035); place(sfx, thump(170, 60, 30), 9.33, 0.10)
place(sfx, tone(np.geomspace(520, 230, 20), 0.42) * env(int(0.42 * SR), 0.05, 0.10), 9.42, 0.018)
place(sfx, S(thump(70, 70, 11), noiseband(0.16, 120, 1100, 0.003, 0.14) * 0.6), 9.86, 0.40); creak(9.98, sfx, 0.5, 0.045); place(sfx, S(thump(150, 60, 30)), 10.42, 0.12); boing(10.0, sfx, 0.030, True)
place(music, chord([38, 45, 50, 57], 1.2, 0.6), 9.88, 0.52); tagpop(10.35, sfx, 72, 0.05); tagpop(10.75, sfx, 67, 0.055)
place(music, piano(65, 0.7, 0.45), 10.38, 0.22); place(music, piano(58, 0.9, 0.5), 10.78, 0.26)
# so I float
squelch(12.14, 0.12, 0.26, False, 21)
for k, m in enumerate((62, 66, 69, 74, 78)):
    place(music, piano(m, 1.4, 0.5), 12.36 + 0.055 * k, 0.24)
blup(12.52, 0.20, 62); drops(12.6, 13.0, sfx, 10, 0.014, 9)

# ---- great, pull me out: running feet, a tug in time
for k, a in enumerate((12.98, 13.21, 13.44, 13.66, 13.95)):
    place(sfx, S(thump(115, 50, 30), noiseband(0.07, 250, 1500, 0.002, 0.06) * 0.6), a, 0.05 + 0.028 * k)
song(13.2, 15.62, RISE, "bmt", 0.85)
pads(14.16, sfx, 0.12, 1); ropecreak(14.62, 0.5, 0.030, 31, 150); squelch(14.70, 0.10, 0.5, False, 22); squelch(15.25, 0.09, 0.4, False, 23)
place(music, chord([44, 50, 53, 59], 1.0, 0.6, 0.004), 15.72, 0.55); place(sfx, thump(80, 50, 14), 15.72, 0.14)          # WAIT

# ---- the test: a low note that will not resolve, a rope, a car
for k, (a, m) in enumerate(((16.40, 38), (17.06, 38), (17.72, 37), (18.38, 37), (19.04, 36))):
    place(music, piano(m, 1.8, 0.6), a, 0.40); place(music, piano(m + 19, 1.2, 0.42), a + E8, 0.16)
ropecreak(16.30, 0.85, 0.085, 41); ropecreak(17.25, 0.6, 0.060, 42, 100); ropecreak(18.25, 0.9, 0.065, 43, 90); creak(18.15, sfx, 0.9, 0.055); creak(19.05, sfx, 0.5, 0.035); place(sfx, whoosh(0.7, 0.5, 200, 1400), 17.35, 0.08)
place(sfx, thump(58, 30, 8), 18.12, 0.18); tagpop(18.75, sfx, 74, 0.055)

# ---- only half of me
place(music, piano(62, 1.2, 0.45), 19.92, 0.22); place(music, piano(61, 1.2, 0.45), 20.36, 0.22); place(music, chord([49, 55, 58], 1.4, 0.45), 20.92, 0.30)
for k in range(4):
    pads(20.88 + 0.10 * k, sfx, 0.030, k)
place(music, piano(57, 1.2, 0.5), 21.72, 0.24); place(music, piano(58, 1.2, 0.5), 22.05, 0.24); place(music, piano(61, 1.6, 0.5), 22.38, 0.24)
place(sfx, whoosh(0.9, 0.7, 120, 900), 22.45, 0.13)

# ---- under the sand
sfx += noise_bed(23.0, 27.7, 50, 380, 0.034, 51, 0.4, 0.25) + noise_bed(37.3, 40.5, 50, 380, 0.030, 52, 0.4, 0.25)
for k, (a, m, v) in enumerate(((23.24, 38, 0.62), (23.24, 45, 0.30), (24.00, 57, 0.34), (24.36, 62, 0.34), (24.72, 65, 0.32), (25.08, 69, 0.30), (25.90, 58, 0.34), (26.22, 53, 0.34), (26.50, 50, 0.36))):
    place(deep, piano(m, 2.6, 0.55), a, v * 1.25)
for k, a in enumerate((23.56, 23.74, 23.94)):
    place(sfx, S(thump(95, 60, 12), rumble(0.3, 60, 500) * env(int(0.3 * SR), 0.01, 0.25) * 0.6), a, 0.26 - 0.05 * k)
grains(23.58, 24.9, 46, 0.060, 53, 1500, 1.8); squelch(23.7, 0.09, 1.1, True, 54); squelch(24.5, 0.07, 1.0, False, 55)
for k in range(26):
    bubble(23.7 + 0.07 * k + 0.02 * (k % 3), sfx, 0.016)
grains(25.80, 26.80, 120, 0.085, 56, 1700, 0.8); place(sfx, S(thump(62, 50, 8), thump(180, 60, 40) * 0.5), 26.80, 0.36); place(music, chord([38, 45, 50], 1.6, 0.6, 0.004), 26.80, 0.50)

# ---- it just won't let go: three pats, a hat, a shrug
for k, a in enumerate((27.93, 28.29, 28.65)):
    place(sfx, S(thump(135, 60, 26) * 0.8, noiseband(0.09, 180, 1200, 0.002, 0.08) * 0.5), a, 0.15)
song(27.72, 30.3, SINK, "bm", 0.75, 1)
place(sfx, noiseband(0.22, 250, 1600, 0.06, 0.14), 29.42, 0.028); place(sfx, S(thump(150, 40, 36), noiseband(0.10, 250, 1400, 0.004, 0.09) * 0.5), 30.58, 0.075); place(music, chord([45, 52, 57], 1.4, 0.45), 30.62, 0.32)
place(music, piano(61, 1.6, 0.45), 31.44, 0.24); place(music, piano(57, 1.8, 0.45), 31.44, 0.18)

# ---- until the sea comes back
sfx += noise_bed(31.7, 35.6, 140, 2400, 0.040, 61, 0.2, 1.05)
n_ = int(2.4 * SR); hush = fft_filter(rng.normal(0, 1, n_), lo=300, hi=3600) * np.sin(np.linspace(0, np.pi, n_)) ** 1.5; place(sfx, hush / np.abs(hush).max(), 32.15, 0.11)
for a, m in ((32.42, 46), (33.08, 45), (33.74, 43)):
    place(music, piano(m, 2.0, 0.55), a, 0.36); place(music, piano(m + 12, 1.6, 0.4), a + 0.02, 0.18)
drops(33.4, 35.2, sfx, 6, 0.012, 62)

# ---- so I stop fighting: the tune turns over
place(music, chord([45, 52, 57, 61], 2.0, 0.45, 0.03), 34.55, 0.40)
song(35.31, 37.42, RISE, "bmt", 0.75)
splash(36.62, sfx, 0.075); squelch(36.2, 0.05, 0.7, True, 63); tagpop(35.35, sfx, 76, 0.05)

# ---- slowly
for k, m in enumerate((50, 57, 62, 66, 69, 74, 78, 81)):
    place(deep, piano(m, 2.6, 0.5), 37.62 + k * E8 * 1.05, 0.44)
for k in range(7):
    place(sfx, rumble(0.22, 80, 500) * env(int(0.22 * SR), 0.05, 0.12), 37.66 + 0.36 * k, 0.050)
q_ = np.random.default_rng(64)
for a in np.sort(q_.uniform(37.9, 40.3, 46)):
    bubble(a, sfx, 0.020 * q_.uniform(0.4, 1))
grains(38.5, 40.3, 40, 0.036, 65, 1400, 0.8)

# ---- one leg. two legs.
suck_pop(40.96, 0.27); suck_pop(41.98, 0.30)
place(music, chord([50, 57, 62, 66], 1.4, 0.55, 0.01), 40.97, 0.50); place(music, chord([55, 62, 67, 71, 74], 1.6, 0.6, 0.01), 41.99, 0.56)
sfx += noise_bed(40.3, 44.2, 140, 1800, 0.018, 66, 0.5, 0.4)
song(42.5, 43.30, RISE, "bmt", 0.8, 2)
# one shoe
for k, m in enumerate((74, 73)):
    place(music, piano(m, 1.0, 0.45), 43.40 + 0.30 * k, 0.24)
place(sfx, ding(67, 0.6, 0.5), 43.44, 0.035); place(music, piano(38, 1.8, 0.5), 43.72, 0.30)

# ---- should I go back for it? you know you will
for k, m in enumerate((50, 0, 53, 52, 50, 0, 45, 0)):
    if m: place(music, piano(m, 0.7, 0.5), J["E"] + 0.10 + k * E8 * 0.62, 0.30)
squelch(45.55, 0.075, 0.5, False, 71); blup(46.30, 0.13, 57); squelch(46.60, 0.22, 0.42, False, 72); splash(46.63, sfx, 0.08)
place(music, chord([45, 52, 55, 61], 1.0, 0.6), 46.66, 0.50); squelch(47.1, 0.08, 0.3, False, 73)

# ---- the sea and the wind, far away, in every beach scene
sfx += noise_bed(-1, 23.1, 90, 900, 0.0125, 81, 0.6, 0.3) + noise_bed(27.5, 37.5, 90, 900, 0.0125, 82, 0.6, 0.3) + noise_bed(40.3, DUR + 1.5, 90, 900, 0.0125, 83, 0.6, 0.3)
for a in (0.35, 9.10, 13.05, 28.4, 31.6, 45.0):
    bird(a, sfx, 0.006); bird(a + 0.17, sfx, 0.005)
music += fft_filter(deep, hi=1100)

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
