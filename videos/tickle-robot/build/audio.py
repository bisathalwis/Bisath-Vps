"""Music + SFX (numpy) mixed with the creator's narration, for "Tickled By My Own Hand" (44.74 s, loops).

A NEW tune for this episode: "Giggle", staccato felt-piano eighths in F major at 132 BPM that trip over themselves like
a laugh. It thins out to nothing when your own hand does nothing, goes half speed and an octave down for the sleeping
guard, hangs in slow motion, and climbs the scale one note per hand when the robot opens its eight arms.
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
rng = np.random.default_rng(2424)
t = np.arange(NL) / SR
J = dict(A=3.86, G=13.80, L1=21.80, G2=27.18, L2=29.10, G3=32.22, R=35.82, F=40.56)   # mirror lib/world.js J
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


# ================================================================= the tune: "Giggle", hands that won't stop
BPM = 132
B = 60 / BPM
#      F           Dm          Gm7         C7
CH = [[57, 60, 65], [57, 62, 65], [58, 62, 65], [58, 60, 64]]
ROOT = [41, 38, 43, 36]
# staccato eighths that trip over themselves: up a third, back, up again (a laugh)
MOTIF = [77, 81, 77, 81, 84, None, 81, None,   77, 81, 77, 81, 86, None, 84, None,
         82, 79, 82, 79, 74, None, 77, 79,     76, 79, 82, 79, 76, None, 72, None]


def giggle(t0, t1, gain=1.0, mel=True, bass=True, comp=True, bar0=0, vel=0.5, stretch=1.0):
    out = np.zeros(NL)
    k = 0
    while True:
        at = t0 + k * B * stretch / 2
        if at >= t1:
            return out
        q = k + bar0 * 8
        bar, pos = (q // 8) % 4, q % 8
        if bass and pos in (0, 3, 4):
            place(out, piano(ROOT[bar] + (12 if pos == 3 else 7 if pos == 4 else 0), 0.30, 0.55), at, 0.32 * gain)
        if comp and pos in (2, 6):
            place(out, chord(CH[bar], 0.20, 0.40, 0.006), at, 0.17 * gain)
        m = MOTIF[q % 32]
        if mel and m is not None:
            place(out, piano(m - 12 if stretch > 1.5 else m, 0.24 * max(1, stretch), vel), at, 0.23 * gain)
        k += 1


def warm(t0, t1, ms, g=1.0):
    """a felt pad under a moment"""
    d = t1 - t0
    x = fft_filter(sum(tone(midi(m) * np.array([1, 1.002]), d) + 0.25 * tone(midi(m), d, "tri") for m in ms), hi=1000)
    out = np.zeros(NL)
    place(out, x * env(len(x), min(0.5, d * 0.3), min(0.7, d * 0.4)) * 0.02 * g, t0)
    return out


def pads(at, buf, g=0.05, m=0):
    """a foam hand lands: a round, dry pat"""
    place(buf, S(thump(150 + 10 * m, 70, 34) * 0.7, noiseband(0.05, 300, 1700, 0.002, 0.045) * 0.4), at, g)


def scrub(t0, t1, buf, g=0.03, rate=9.0, seed=4):
    """foam fingers scrabbling on a shirt"""
    q = np.random.default_rng(seed)
    at = t0
    while at < t1:
        place(buf, noiseband(0.06, 450, 2400, 0.012, 0.04), at, g * q.uniform(0.5, 1.0))
        at += q.uniform(0.7, 1.3) / rate


def slide(at, buf, d=0.6, g=0.05):
    """the handle runs along its rail"""
    place(buf, noiseband(d, 180, 1100, d * 0.4, d * 0.4), at, g)


def servo(at, buf, d=0.6, g=0.03, up=True):
    f = np.linspace(150, 235, 12) if up else np.linspace(235, 150, 12)
    x = tone(f, d) + 0.35 * tone(f * 2.01, d)
    place(buf, fft_filter(x, hi=900) * env(len(x), 0.05, 0.12), at, g)


def snore(at, buf, g=0.05):
    n = int(0.75 * SR)
    tt = np.arange(n) / SR
    x = fft_filter(rng.normal(0, 1, n), lo=90, hi=520) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * tt)) * np.sin(np.linspace(0, np.pi, n)) ** 1.5
    place(buf, x / np.abs(x).max(), at, g)
    place(buf, tone(np.linspace(620, 540, 6), 0.45) * env(int(0.45 * SR), 0.12, 0.25), at + 0.95, g * 0.16)


def bell(at, buf, g=0.09):
    """a desk bell, an octave lower than a real one"""
    for k in range(4):
        place(buf, ding(76, 0.9 if k == 3 else 0.14, 1.0), at + k * 0.075, g * (1.0 if k in (0, 3) else 0.7))


def ratchet(t0, t1, n, buf, g=0.10):
    for k in range(n):
        place(buf, S(tick(1700, 0.018), thump(210, 60, 60) * 0.3), t0 + (t1 - t0) * k / (n - 1), g)


def lamp(at, buf, g=0.24):
    place(buf, S(thump(75, 45, 14), noiseband(0.04, 300, 1500, 0.001, 0.035) * 0.5), at, g)
    place(buf, fft_filter(tone(110, 0.8, "tri"), hi=500) * env(int(0.8 * SR), 0.01, 0.7), at + 0.02, g * 0.10)


music = np.zeros(NL)
sfx = np.zeros(NL)

# ---- W: frame 1, already laughing (0 .. 3.86)
music += giggle(0.0, 3.62, 1.0)
scrub(0.0, 3.55, sfx, 0.050, 10, seed=11)
for k in range(8):                                                                                    # the free hand bangs the rug, in time with the picture
    place(sfx, S(thump(92, 45, 24), noiseband(0.04, 250, 1100, 0.002, 0.035) * 0.3), k / 3.8 + 0.004, 0.10)
place(sfx, whoosh(0.35, 0.6, 300, 1700), 0.50, 0.08); pads(0.84, sfx, 0.12)                           # the fourth hand dives in
place(sfx, whoosh(0.5, 0.6, 250, 1500), 1.42, 0.09)                                                   # the big one rises
for k in range(3):
    place(sfx, whoosh(0.22, 0.5, 350, 1500), 2.18 + k * 0.285, 0.05)                                  # it waves
place(sfx, whoosh(0.4, 0.5, 300, 1500), 3.05, 0.06); pads(3.48, sfx, 0.10, 2)

# ---- W: the test on your own palm (3.86 .. 13.80): the tune thins out to almost nothing
whip(J["A"], sfx)
place(music, chord([53, 57, 60, 65], 0.9, 0.45), 4.00, 0.26)
music += giggle(4.55, 6.10, 0.75, mel=False)
place(sfx, S(thump(130, 60, 34) * 0.6, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.4), 5.12, 0.07)    # the point
place(sfx, whoosh(0.5, 0.6, 200, 1200), 5.95, 0.07)                                                   # down to the palm
for k in range(4):
    place(sfx, noiseband(0.36, 500, 2300, 0.16, 0.18), 6.62 + k * 0.42, 0.050)                        # a finger, going round
    place(music, piano([65, 64, 62, 60][k], 0.5, 0.36), 6.64 + k * 0.42, 0.20)
place(sfx, whoosh(0.4, 0.5, 200, 1100), 8.12, 0.05)
place(music, piano(53, 1.2, 0.45), 8.42, 0.26)                                                        # nothing
tagpop(8.75, sfx, 74, 0.06)
music += giggle(9.92, 13.30, 0.70, mel=False, bar0=2)
for k in range(3):
    place(sfx, whoosh(0.2, 0.5, 300, 1300), 10.90 + k * 0.26, 0.030)
for k in range(2):
    pads(12.78 + k * 0.17, sfx, 0.09, 3)                                                              # tap tap: your brain
place(sfx, whoosh(0.7, 0.85, 250, 2200), J["G"] - 0.62, 0.22)

# ---- G: the guard, asleep (13.80 .. 21.80): the same tune, half speed and an octave down
music += giggle(14.0, 16.2, 0.95, bass=True, comp=False, stretch=2.0, vel=0.38)
snore(14.05, sfx, 0.085); snore(15.35, sfx, 0.085)
bell(16.34, sfx, 0.095)
place(sfx, S(thump(100, 60, 22), noiseband(0.10, 250, 1500, 0.004, 0.09) * 0.4), 16.42, 0.12)         # he jumps
place(sfx, whoosh(0.34, 0.8, 250, 1600), 16.70, 0.13); pop_(17.00, sfx, 65, 0.13); flap(17.05, sfx, 0.07)     # the tube coughs up a memo
music += giggle(17.28, 21.4, 0.72, mel=False, comp=True, bar0=0, stretch=1.25)
flap(18.30, sfx, 0.075); flap(18.48, sfx, 0.045)
for k in range(2):
    place(sfx, whoosh(0.22, 0.5, 250, 1200), 18.98 + k * 0.30, 0.035)                                 # yes, yes
puff(19.55, sfx, 0.80, 0.075)                                                                         # a yawn
pads(20.66, sfx, 0.08)
ratchet(20.76, 21.32, 9, sfx, 0.17)
drain(20.95, sfx, 0.55, 0.045)                                                                        # the needle drops

# ---- L: the experiment (21.80 .. 27.18)
whip(J["L1"], sfx)
music += giggle(21.98, 26.95, 0.80, mel=False, bar0=0)
for i, m in enumerate((65, 69, 72, 77)):
    place(music, piano(m, 0.7, 0.42), 22.02 + i * 0.113, 0.22)
servo(22.60, sfx, 1.15, 0.032, False); pads(23.88, sfx, 0.07)
tagpop(22.55, sfx, 76, 0.05)
place(sfx, S(tick(2000, 0.02), thump(170, 50, 50) * 0.4), 24.18, 0.12)                                # the grip
for k in range(3):
    slide(24.76 + k * 0.806, sfx, 0.72, 0.075); servo(24.80 + k * 0.806, sfx, 0.62, 0.020, k % 2 == 0)     # handle and foam together

# ---- G: he does not even look up (27.18 .. 29.10)
whip(J["G2"], sfx)
place(sfx, noiseband(0.42, 500, 2200, 0.25, 0.12), 27.46, 0.070); gulp(27.98, sfx, 0.08)              # a sip
for i, m in enumerate((60, 57, 53)):
    place(music, piano(m, 0.35 if i < 2 else 1.0, 0.45), 28.42 + i * 0.16, 0.27)                      # a shrug

# ---- L: slow motion (29.10 .. 32.22)
whip(J["L2"], sfx)
music += warm(29.3, 32.1, [41, 53, 60, 64], 2.2)
for i, m in enumerate((53, 60, 64, 67)):
    place(music, piano(m, 1.8, 0.40), 29.75 + i * 0.55, 0.22)
tagpop(29.36, sfx, 69, 0.045)
beep(29.86, sfx, 79, 0.055); beep(29.98, sfx, 84, 0.055)
for k in range(2):
    slide(29.55 + k * 1.25, sfx, 1.10, 0.090)                                                         # the handle ...
    servo(29.75 + k * 1.25, sfx, 1.05, 0.026, k % 2 == 0)                                             # ... and the foam, a fifth of a second behind
music += swell(31.2, J["G3"], [48, 55, 58, 64], 0.035)
place(sfx, whoosh(0.5, 0.85, 300, 2200), J["G3"] - 0.44, 0.16)

# ---- G: "who is that?" (32.22 .. 35.82)
pop_(32.26, sfx, 65, 0.12); flap(32.32, sfx, 0.07)
place(music, piano(60, 0.6, 0.45), 32.62, 0.26); place(music, piano(61, 0.8, 0.45), 32.98, 0.26)
place(sfx, S(noiseband(0.42, 500, 3300, 0.01, 0.38) * 0.8, thump(150, 80, 26) * 0.4), 33.67, 0.24)    # the tea
drops(33.90, 34.55, sfx, 16, 0.030, seed=21)
boing(34.12, sfx, 0.075, True); clunk_at = 34.34
place(sfx, S(thump(80, 60, 16), noiseband(0.05, 250, 1500, 0.001, 0.045) * 0.5), clunk_at, 0.24)      # HIGH
for k in range(4):
    place(sfx, ding(74 if k % 2 == 0 else 70, 0.30, 1.0), 34.46 + k * 0.29, 0.055)                    # the red light, a soft two-note alarm
music += giggle(34.38, 35.62, 0.85, bar0=2, vel=0.6)
place(sfx, whoosh(0.45, 0.85, 200, 1300), J["R"] - 0.42, 0.16)

# ---- W: the robot wakes up (35.82 .. 40.56)
for i, m in enumerate((72, 77)):
    beep(35.98 + i * 0.11, sfx, m + 7, 0.070)                                                         # two eyes
servo(36.05, sfx, 0.45, 0.026, True)
lamp(36.60, sfx, 0.26)
place(music, chord([41, 53, 57, 60, 65], 1.0, 0.55), 36.62, 0.30)
for i in range(8):                                                                                    # pop pop pop: eight hands, up the scale of F
    pop_(37.44 + i * 0.105, sfx, [65, 67, 69, 72, 74, 77, 79, 81][i], 0.085)
    place(music, piano([53, 55, 57, 60, 62, 65, 67, 69][i], 0.3, 0.5), 37.44 + i * 0.105, 0.24)
place(sfx, sparkle(0.5, 84), 38.26, 0.022)
tagpop(38.25, sfx, 72, 0.045)
music += giggle(38.32, 39.62, 0.75, mel=False)
for k in range(4):
    pads(38.85 + 0.27 * (k + 1), sfx, 0.13, k)                                                        # pat, pat: where is the switch?
servo(39.55, sfx, 0.55, 0.036, False)                                                                 # all the hands turn to you
place(music, piano(61, 1.2, 0.5), 39.72, 0.27); place(music, piano(55, 1.2, 0.5), 39.76, 0.22)
place(sfx, whoosh(0.35, 0.8, 250, 1500), 40.05, 0.08)

# ---- W: and round again (40.56 .. frame 1)
whip(J["F"], sfx)
for k in range(6):
    step(40.76 + k * 0.333, sfx, 0.085)                                                               # you scoot back
patter(40.8, 43.4, sfx, 0.060, 13, seed=31)                                                           # foam fingertips on the rug
scrub(40.9, 43.4, sfx, 0.026, 7, seed=32)
for k in range(9):                                                                                    # two low notes, creeping closer and faster
    at = 40.80 + 2.62 * (1 - (1 - k / 9) ** 1.35) if k else 40.80
    place(music, piano(41 if k % 2 == 0 else 42, 0.35, 0.5), at, 0.30)
tagpop(42.35, sfx, 77, 0.055)
place(sfx, S(thump(130, 60, 34) * 0.6, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.4), 42.30, 0.05)
pads(43.48, sfx, 0.20, 4); squeak(43.50, sfx, True, 0.040)                                            # got your foot
scrub(43.55, DUR + 0.05, sfx, 0.050, 10, seed=33)
place(sfx, whoosh(0.45, 0.7, 250, 1500), 43.72, 0.10)
place(sfx, S(thump(72, 45, 14), noiseband(0.10, 200, 1200, 0.004, 0.09) * 0.4), 44.22, 0.20)          # flat on your back
for k in range(6):                                                                                    # the pick-up into bar one
    place(music, piano([72, 74, 76, 77, 79, 76][k], 0.22, 0.5), DUR - (6 - k) * B / 2, 0.25)

# ---- a quiet workshop under the host's scenes, unbroken across the loop
hum = fft_filter(np.random.default_rng(41).normal(0, 1, NL), lo=60, hi=300) * 0.007
sfx += hum * np.clip(win(-1, J["G"] - 0.1, 0.2) + win(J["R"] + 0.1, DUR + 0.0, 0.0001), 0, 1)
sfx += fft_filter(np.random.default_rng(42).normal(0, 1, NL), lo=80, hi=420) * 0.005 * np.clip(win(J["L1"], J["G2"], 0.15) + win(J["L2"], J["G3"], 0.15), 0, 1)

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
