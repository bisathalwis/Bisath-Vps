"""Music + SFX (numpy) mixed with the creator's narration, for "Someone Is Cutting My Elevator Ropes" (44.49 s, loops).

A NEW tune for this episode: "Going Up", a sleepy felt-piano waltz in E flat major, the kind an old elevator would hum.
It has a voice for each rope, and every cut takes one away: at the last rope only the bass is left, then it stops dead.
It falls with you, winds up with the governor, turns into a music hall in 1854, and gets its voices back with the new ropes.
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
rng = np.random.default_rng(2525)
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


# ================================================================= the tune: "Giggle", hands that won't stop
BPM = 132
B = 60 / BPM
#      F           Dm          Gm7         C7
CH = [[57, 60, 65], [57, 62, 65], [58, 62, 65], [58, 60, 64]]
ROOT = [41, 38, 43, 36]
# staccato eighths that trip over themselves: up a third, back, up again (a laugh)
MOTIF = [77, 81, 77, 81, 84, None, 81, None,   77, 81, 77, 81, 86, None, 84, None,
         82, 79, 82, 79, 74, None, 77, 79,     76, 79, 82, 79, 76, None, 72, None]
def pads(at, buf, g=0.05, m=0):
    """a foam hand lands: a round, dry pat"""
    place(buf, S(thump(150 + 10 * m, 70, 34) * 0.7, noiseband(0.05, 300, 1700, 0.002, 0.045) * 0.4), at, g)


def ratchet(t0, t1, n, buf, g=0.10):
    for k in range(n):
        place(buf, S(tick(1700, 0.018), thump(210, 60, 60) * 0.3), t0 + (t1 - t0) * k / (n - 1), g)


# ----------------------------------------------------------------- the tune: "Going Up", a sleepy waltz, five voices, one per rope
BAR = DUR / 24; B = BAR / 3
music, sfx = np.zeros(NL), np.zeros(NL)
#        bass, two middle notes, the top note, a high echo (E flat major)
PROG = [(39, 58, 63, 67, 75), (36, 58, 63, 67, 74), (41, 56, 60, 65, 72), (34, 56, 62, 65, 74), (39, 58, 63, 70, 75), (43, 58, 62, 70, 79), (44, 60, 63, 68, 77), (34, 56, 62, 68, 74)]
TUNE = [(0, 79, 1.4), (2, 77, 0.7), (3, 75, 2.2), (6, 77, 1.4), (8, 75, 0.7), (9, 74, 2.2), (12, 75, 1.4), (14, 77, 0.7), (15, 79, 1.4), (17, 82, 0.7), (18, 80, 1.4), (20, 77, 0.7), (21, 74, 2.2)]


def waltz(t0, t1, voices, gain=1.0, off=0.0, wob=0.0):
    """voices: which of 'b', 'm', 'n', 'o', 'e', the bass, the two middles, the tune and the echo still hang on"""
    k0 = int(np.ceil((t0 - off) / B - 1e-6))
    for k in range(k0, int(np.ceil((t1 - off) / B))):
        at = off + k * B
        if at >= t1:
            break
        p, beat, w = PROG[(k // 3) % 8], k % 3, wob * np.sin(k * 2.1)
        if beat == 0 and "b" in voices:
            place(music, piano(p[0], 1.9, 0.6), at, 0.34 * gain)
        if beat and "m" in voices:
            place(music, piano(p[1], 0.8, 0.42), at + 0.010 + w, 0.17 * gain)
        if beat and "n" in voices:
            place(music, piano(p[2], 0.8, 0.42), at + 0.022 + w, 0.17 * gain)
        for b0, m, d in TUNE:
            if b0 == k % 24:
                if "o" in voices:
                    place(music, piano(m - 12, max(0.9, d), 0.55), at + 0.006 + w, 0.30 * gain)
                if "e" in voices:
                    place(music, piano(m, 0.9, 0.4), at + B * 0.5, 0.075 * gain)


def twang(at, m=38, g=0.34):
    """a steel rope lets go: a crack, a long wobbling note that sags, the loose end whipping"""
    n = int(1.5 * SR); q = np.arange(n) / SR; out = np.zeros(n)
    for h, a in ((1, 1.0), (2.02, 0.6), (3.05, 0.42), (4.13, 0.28), (5.3, 0.16)):
        f = midi(m) * h * (1 + 0.10 * np.exp(-q * 9) - 0.03 * q)
        out += a * np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * np.sin(2 * np.pi * 11 * q) * np.exp(-q * 3)) * np.exp(-q * (2.6 + 1.5 * h))
    place(sfx, out * env(n, 0.004, 0.2) / np.abs(out).max(), at, g)
    place(sfx, noiseband(0.05, 500, 4200, 0.001, 0.04), at - 0.004, 0.26 * g / 0.34)
    place(sfx, S(thump(95, 80, 20)), at, 0.34 * g / 0.34)
    place(sfx, whoosh(0.4, 0.3, 300, 2200), at + 0.04, 0.11)


def creakm(at, d=0.5, g=0.03, f=170):
    n = int(d * SR); q = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(f + 40 * np.sin(2 * np.pi * 1.3 * q) + 18 * np.sin(2 * np.pi * 23 * q)) / SR)
    place(sfx, fft_filter(np.tanh(2.0 * x), hi=1300) * env(n, 0.10, 0.18) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * q)), at, g)


def bonk(at, m=62, g=0.12):
    place(sfx, S(thump(210, 90, 30), note(m, 0.12, "sine", 1500, 0.002, 0.09) * 0.5), at, g)


J = dict(B=7.22, C=13.55, D=15.78, E=21.66, F=23.15, V=25.20, J=27.86, I=29.92, K=32.20, H=33.47, M=38.50, N=43.38)          # mirror lib/world.js
SN = [-0.07, 7.67, 8.57, 12.62, 22.60, DUR - 0.07]
for k, q in J.items():
    if k != "H":
        whip(q, sfx)

# ---- the ropes: five voices, and every cut takes one away
waltz(0.0, 7.60, "bmno", 1.0)
twang(0.0, 38, 0.36)
for k, at in enumerate((0.27, 0.36, 0.47, 0.60)):
    bonk(at, 60 + 2 * k, 0.040)                                                                      # the groceries land
creakm(1.0, 0.6, 0.026); creakm(2.2, 0.5, 0.020, 150)
place(sfx, noiseband(0.10, 300, 1800, 0.004, 0.06), 3.50, 0.10); twang(3.54, 45, 0.10)
for k in range(3):
    pads(4.50 + 0.28 * k, sfx, 0.045, 0)                                                             # you straighten your shirt
tagpop(5.80, sfx, 79, 0.05)
place(sfx, S(whoosh(0.35, 0.7, 300, 2000) * 0.5, noiseband(0.35, 1200, 4200, 0.12, 0.15) * 0.10), 6.42, 0.20)
for k in range(2):
    place(sfx, ding(74, 0.30, 0.5), 6.86 + 0.39 * k, 0.050)                                          # the axe taps the rope
twang(7.67, 41, 0.34); waltz(7.75, 8.50, "bmo", 0.95, 0.0, 0.01)
twang(8.57, 36, 0.38); waltz(8.70, 12.55, "bo", 0.85, 0.0, 0.02)
for at in (8.10, 9.00, 9.06):
    bonk(at, 58, 0.05)
slap(9.20, sfx, 0.12)                                                                                # you catch the bit of rope
place(sfx, ding(79, 0.8, 0.5), 9.98, 0.050); tagpop(9.99, sfx, 76, 0.05)
for k, at in enumerate((11.55, 11.95, 12.32)):
    place(sfx, S(thump(62, 45, 13), noiseband(0.09, 150, 900, 0.004, 0.08) * 0.35), at, 0.26 + 0.03 * k); creakm(at + 0.03, 0.22, 0.022, 130)
twang(12.62, 33, 0.40); creakm(12.95, 0.55, 0.040, 120)

# ---- one rope left: only the bass still hangs on
for k, at in enumerate(np.arange(13.65, 15.75, 0.52)):
    place(music, piano(39 if k % 2 == 0 else 34, 1.1, 0.5), at, 0.34)
n_ = int(2.1 * SR); q_ = np.arange(n_) / SR; place(sfx, (np.sin(2 * np.pi * np.cumsum(np.linspace(88, 118, n_)) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(np.linspace(176, 236, n_)) / SR)) * env(n_, 0.2, 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * q_)), 13.62, 0.055)
place(sfx, whoosh(1.3, 0.6, 200, 1400), 13.60, 0.12)
place(music, piano(46, 0.9, 0.5), 15.86, 0.26); place(music, piano(45, 1.0, 0.5), 16.30, 0.26); bonk(16.80, 50, 0.05); bonk(16.94, 48, 0.05)
for k in range(8):                                                                                   # going UP: the tune turns round and climbs
    place(music, piano(51 + [0, 2, 4, 5, 7, 9, 11, 12][k], 0.8, 0.5), 17.40 + k * 0.22, 0.26)
tagpop(17.42, sfx, 79, 0.05)
waltz(18.6, 21.6, "bo", 0.7)
rumb = rumble(4.2); place(sfx, rumb * env(len(rumb), 0.6, 0.3), 17.45, 0.10); creakm(18.3, 0.8, 0.030, 100); creakm(19.9, 0.7, 0.026, 92)
place(sfx, S(thump(55, 40, 10)), 19.25, 0.14); tagpop(19.18, sfx, 72, 0.05)

# ---- the last one: the music stops dead
place(music, piano(39, 0.7, 0.5), 21.80, 0.34); place(music, piano(39, 0.5, 0.5), 22.20, 0.30)
place(sfx, whoosh(0.35, 0.8, 250, 1700), 22.26, 0.15); twang(22.60, 30, 0.46); boom(22.61, sfx, 0.20)
bonk(23.66, 70, 0.012)                                                                                # one blink
for k, m in enumerate((75, 74, 72, 70, 68, 67)):                                                      # and down
    place(music, piano(m, 1.4, 0.5), 24.12 + k * 0.18, 0.22 - 0.012 * k)
w_ = whoosh(1.4, 0.75, 180, 1300); place(sfx, w_, 23.95, 0.15)

# ---- the wheel feels it
at, k = 25.35, 0
while at < 27.38:
    place(sfx, S(tick(1700, 0.03), note(57 + k * 0.5, 0.05, "sine", 1800, 0.002, 0.04) * 0.4), at, 0.10 + 0.05 * (at - 25.3) / 2); at += 0.17 * np.exp(-(at - 25.35) * 0.62); k += 1
n_ = int(2.15 * SR); q_ = np.linspace(0, 1, n_); place(sfx, fft_filter(rng.normal(0, 1, n_), lo=120, hi=900) * q_ ** 1.6 * env(n_, 0.05, 0.03), 25.24, 0.14)
for k in range(9):
    place(music, piano(43 + k, 0.4, 0.5), 25.30 + 2.0 * (1 - (1 - k / 9) ** 1.4), 0.20 + 0.012 * k)
tagpop(26.95, sfx, 70, 0.06); click(27.40, sfx, 0.34); place(sfx, S(thump(150, 90, 24), ding(60, 0.3, 0.4)), 27.40, 0.22)
n_ = int(1.05 * SR); place(sfx, fft_filter(rng.normal(0, 1, n_), lo=100, hi=800) * env(n_, 0.03, 0.02), 27.90, 0.13)
boom(28.95, sfx, 0.34)                                                                               # the bite
n_ = int(0.36 * SR); q_ = np.arange(n_) / SR; scr = fft_filter(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(np.linspace(760, 420, n_) + 60 * np.sin(2 * np.pi * 31 * q_)) / SR)) * 0.5 + rng.normal(0, 0.5, n_), lo=300, hi=2600); place(sfx, scr / np.abs(scr).max() * env(n_, 0.01, 0.12), 28.95, 0.17)
place(sfx, S(thump(60, 60, 9), ding(48, 0.7, 0.4)), 29.26, 0.40); creakm(29.45, 0.4, 0.03, 140)

# ---- that is how far you fell
stamp(29.98, sfx, 0.16)
for k, a in enumerate((30.10, 30.36, 30.62)):
    bonk(a, 60 + 3 * k, 0.17); place(music, piano(63 + [0, 4, 7][k], 0.7, 0.5), a, 0.24); bonk(a + 0.62, 52, 0.05)
tagpop(31.05, sfx, 74, 0.05); place(music, chord([51, 58, 63, 67], 1.1, 0.42), 31.10, 0.22)

# ---- the hatch
creakm(32.42, 0.36, 0.060, 210); place(sfx, S(thump(100, 60, 18), noiseband(0.06, 200, 1200, 0.002, 0.05) * 0.5), 32.76, 0.24)
place(music, piano(39, 1.2, 0.5), 32.30, 0.30); place(music, piano(45, 1.2, 0.5), 32.62, 0.28); place(music, chord([51, 57, 63, 66], 0.8, 0.6), 32.98, 0.34)

# ---- 1854: a music-hall waltz, quicker, and a big murmuring room
place(sfx, whoosh(0.5, 0.35, 300, 2400), 33.36, 0.16)
hall = fft_filter(np.random.default_rng(54).normal(0, 1, NL), lo=180, hi=900) * (1 + 0.5 * fft_filter(np.random.default_rng(55).normal(0, 60, NL), hi=5)) * 0.012
sfx += hall * win(33.6, 36.35, 0.2); b8 = 0.30
for k in range(10):
    p = [(39, 58, 63), (34, 56, 62), (39, 58, 63), (41, 57, 60)][(k // 3) % 4]
    place(music, piano(p[0], 0.7, 0.55) if k % 3 == 0 else chord([p[1], p[2]], 0.35, 0.42), 33.55 + k * b8, 0.32 if k % 3 == 0 else 0.24)
for k, m in enumerate((75, None, 74, 75, None, 79, 77, 75, 74, 70)):
    if m:
        place(music, piano(m, 0.5, 0.5), 33.55 + k * b8, 0.24)
tagpop(33.76, sfx, 79, 0.05)
place(sfx, whoosh(0.3, 0.85, 250, 1700), 36.27, 0.16); place(sfx, S(thump(120, 90, 18), noiseband(0.05, 300, 2600, 0.001, 0.04) * 0.7), 36.55, 0.40)
place(sfx, S(thump(58, 60, 9), ding(50, 0.5, 0.3)), 36.71, 0.42); ratchet(36.58, 36.72, 3, sfx, 0.12)
n_ = int(0.62 * SR); gs = fft_filter(rng.normal(0, 1, n_), lo=700, hi=2600) + 0.8 * fft_filter(rng.normal(0, 1, n_), lo=350, hi=900); place(sfx, gs / np.abs(gs).max() * env(n_, 0.16, 0.36), 36.76, 0.15)                                      # the whole hall breathes in
place(music, chord([51, 58, 63, 67, 75], 1.6, 0.55, 0.05), 37.36, 0.34); place(sfx, ding(75, 0.8, 0.5), 37.45, 0.04); tagpop(36.86, sfx, 74, 0.04)
n_ = int(1.0 * SR); ch = fft_filter(rng.normal(0, 1, n_), lo=300, hi=1500); place(sfx, ch / np.abs(ch).max() * env(n_, 0.30, 0.4), 37.45, 0.07)

# ---- on the roof: the tune comes back, one voice short, till he hangs the new ropes
waltz(38.65, 41.25, "bmo", 0.8)
place(sfx, S(noiseband(0.16, 500, 3000, 0.02, 0.12)), 39.20, 0.05); slap(39.95, sfx, 0.07); place(sfx, ding(76, 0.9, 0.6), 40.36, 0.075); place(sfx, ding(81, 0.9, 0.5), 40.44, 0.055)
for k in range(5):                                                                                    # five new ropes, five notes
    place(sfx, S(thump(170, 80, 26), noiseband(0.04, 400, 2500, 0.002, 0.03) * 0.4), 41.32 + 0.09 * k, 0.12); place(music, piano([63, 67, 70, 75, 79][k], 0.9, 0.5), 41.32 + 0.09 * k, 0.28)
tagpop(42.15, sfx, 81, 0.05); place(sfx, ding(82, 0.5, 0.5), 42.95, 0.045); place(sfx, whoosh(0.35, 0.6, 300, 1800), 42.78, 0.09)
waltz(43.35, DUR - 0.02, "bmnoe", 0.85); place(sfx, whoosh(0.4, 0.85, 250, 1700), 44.08, 0.15)

# ---- the shaft hums quietly under everything but the hall
sfx += fft_filter(np.random.default_rng(41).normal(0, 1, NL), lo=50, hi=260) * 0.008 * np.clip(win(-1, 33.3, 0.2) + win(38.6, DUR, 0.0001), 0, 1)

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
