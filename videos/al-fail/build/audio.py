"""Music + SFX (numpy) mixed with your AI Studio narration, for "What If I Failed My A/L Exam?" (49.47 s, loops).

Our own theme: a cheeky, tip-toe soft felt piano (Am - F - C - G, 112 BPM), staccato for the family chaos, a slow pad
for the night and the exam hall, and a lighter groove for the relief ("anyway").
Story SFX: the slow-motion slipper, the whooshes, two BONKs, the wall clock, the aunty's pop-up, the car, the pillow and
bag, the night crickets, the dog's snore, the hall counter, tag pops.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
Clean limiter; no fade at the end (it loops into frame 1). The voice is never stretched or pitch-shifted.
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
V = EVENTS["vo"]
rng = np.random.default_rng(2020)
t = np.arange(N) / SR
J = dict(T=6.42, C=11.78, W=12.58, D=20.22, N=21.4, B=23.84, X=26.35, N2=44.08, LP=48.95)   # joins, mirror lib/world.js J
LOUD = {"n0": 1.0}   # dB: as in split_voice.py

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


# ----------------------------------------------------------------- music: our own garden theme on a soft piano
BPM = 112
B = 60 / BPM
CH = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]   # Am, F, C, G
ROOT = [45, 41, 48, 43]
MOTIF = [76, None, 77, 76, None, 72, None, None, 74, None, 76, 74, None, 71, None, None]  # 16 eighths: a cheeky tip-toe tune
_PIANO = {}
GM = [43, 55, 59, 62, 67]
EMm = [40, 52, 55, 59, 64]
CMj = [48, 55, 60, 64, 67]
DM = [50, 57, 62, 66, 69]
AMm = [45, 57, 60, 64, 69]
BMm = [47, 54, 59, 62, 66]
GLOW = [31, 43, 50, 55, 59]
ELOWm = [28, 40, 47, 52, 55]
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


def run(ms, at, step=0.09, vel=0.5, g=1.0, buf=None):
    for i, m in enumerate(ms):
        place(buf, piano(m, 0.9, vel), at + i * step, g)


def soft_kick():
    return fft_filter(kick(48, 50), hi=400)


def groove(t0, t1, voice, gain=1.0, drums=True, mel=True, bass=True, step=0.5, k0=0, transpose=0):
    """the theme as eighth notes from t0 to t1. voices: "piano" (pedalled arpeggio), "stacc" (light
    staccato piano), "music_box" (soft high piano, no hammer), "flow" (quiet rippling sixteenths)."""
    out = np.zeros(N)
    k = k0
    while t0 + (k - k0) * B * step < t1:
        at = t0 + (k - k0) * B * step
        c = (k // 8) % 4
        ar = CH[c][k % 4] + 12 + transpose
        if voice == "piano":
            place(out, piano(ar, 1.3, 0.45), at, 0.22 * gain)
        elif voice == "stacc":
            place(out, piano(ar, 0.28, 0.5), at, 0.22 * gain)
        elif voice == "music_box":
            place(out, piano(ar + 12, 0.8, 0.35), at, 0.14 * gain)
        elif voice == "flow":
            place(out, piano(ar, 0.7, 0.35), at, 0.16 * gain)
        if bass and k % 4 == 0:
            place(out, piano(ROOT[c] - 12 + transpose, 2.2, 0.55), at, 0.34 * gain)
        if mel and MOTIF[k % 16] is not None:
            place(out, piano(MOTIF[k % 16] + transpose, 1.2, 0.55), at, 0.26 * gain)
        if drums and k % 4 == 0:
            place(out, soft_kick(), at, 0.22 * gain)
        k += 1
    return out


def pad(t0, t1, gain=1.0, transpose=0):
    """a warm felt pad (sine + a little triangle, low-passed at 1 kHz)."""
    out = np.zeros(N)
    at, k = t0, 0
    while at < t1:
        d = min(4 * B, t1 - at) + 0.8
        c = CH[k % 4]
        x = sum(tone(midi(m + transpose) * np.array([1, 1.002]), d, "sine") + 0.25 * tone(midi(m + transpose), d, "tri") for m in c)
        x = fft_filter(x, hi=1000)
        place(out, x * env(len(x), 0.6, 0.8) * 0.02 * gain, at)
        at += 4 * B
        k += 1
    return out


def swell(t0, t1, ms, g=1.0):
    d = t1 - t0
    n = int(d * SR)
    x = fft_filter(sum(tone(midi(m) * np.array([1, 1.003]), d, "sine") + 0.3 * tone(midi(m), d, "tri") for m in ms), hi=1100)
    out = np.zeros(N)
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


def crowd(t0, t1, g=1.0):
    """a big outdoor crowd: a soft murmur with swells (no voices, just a warm roar)"""
    out = fft_filter(rng.normal(0, 1, N), lo=250, hi=1800)
    out /= np.abs(out).max()
    m = 0.75 + 0.25 * np.sin(2 * np.pi * 0.37 * t) * np.sin(2 * np.pi * 0.11 * t + 2)
    return out * m * win(t0, t1, 0.5) * g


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


def beep(at, buf, m=81, g=0.04):
    place(buf, blip(m, 0.09), at, g)


def flap(at, buf, g=0.05):
    """a sheet of paper flutters"""
    place(buf, noiseband(0.18, 600, 3500, 0.01, 0.15), at, g)


def chime(at, buf, g=0.12):
    """the soft two-note NOW SERVING chime (low, warm)"""
    place(buf, ding(76, 0.9, 1.0), at, g)
    place(buf, ding(72, 1.2, 1.0), at + 0.22, g)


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


def powerdown(at, buf, d=1.4, g=0.18):
    """the city powers down: a low hum sinking away"""
    n = int(d * SR)
    f = np.geomspace(120, 38, n)
    x = fft_filter(tone(f, d, "sine") + 0.3 * tone(f * 2, d, "sine"), hi=600) * np.linspace(1, 0, n) ** 1.5
    place(buf, x, at, g)


def zap(at, buf, g=0.05):
    """a small electric fizz, kept soft and below 5 kHz"""
    place(buf, noiseband(0.12, 1200, 4200, 0.002, 0.1) * (0.6 + 0.4 * np.sign(np.sin(np.linspace(0, 60, int(0.12 * SR))))), at, g)



def heartbeat(t0, t1, buf, bpm=78, g=0.12):
    """lub-dub, low and soft"""
    k = 0
    while t0 + k * 60 / bpm < t1:
        at = t0 + k * 60 / bpm
        place(buf, thump(55, 25, 18), at, g)
        place(buf, thump(48, 20, 20), at + 0.2, g * 0.7)
        k += 1


def clock(t0, t1, buf, g=0.035, per=0.5):
    """the soft tick-tock of the 15-second timer (two pitches, below 2.6 kHz)"""
    k = 0
    while t0 + k * per < t1:
        place(buf, tick(2400 if k % 2 == 0 else 1500, 0.02), t0 + k * per, g)
        k += 1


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
def roar(d, g=1.0, lo=60, hi=900, seed=2, grit=0.25):
    """a rocket motor, muffled: low filtered noise with a slow flutter (no harsh top)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    x = fft_filter(q.normal(0, 1, n), lo=lo, hi=hi)
    x += grit * fft_filter(q.normal(0, 1, n), lo=hi, hi=hi * 2.4)
    x *= 0.8 + 0.2 * np.abs(fft_filter(q.normal(0, 1, n), hi=9))
    return x / max(1e-9, np.abs(x).max()) * env(n, 0.08, min(0.4, d * 0.4)) * g


def wind(t0, t1, g=0.02, seed=4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, N), lo=120, hi=900)
    x /= np.abs(x).max()
    m = 0.6 + 0.4 * np.abs(fft_filter(q.normal(0, 1, N), hi=0.4)) / 0.02
    return x * np.clip(m, 0.3, 1.4) * win(t0, t1, 0.3) * g


def bell(at, buf, n=4, g=0.05):
    """an old police bell, low and soft (a few strikes)"""
    for k in range(n):
        place(buf, ding(79, 0.5, 1.0), at + k * 0.16, g * (1 - 0.12 * k))


def stamp(at, buf, g=0.2):
    place(buf, S(thump(70, 50, 14), noiseband(0.05, 300, 1600, 0.001, 0.04) * 0.5), at, g)


def boom(at, buf, g=0.3):
    """a big low BOOM, rounded (no crack)"""
    place(buf, S(thump(45, 40, 6) * 1.0, rumble(1.6, 30, 180) * env(int(1.6 * SR), 0.005, 1.2) * 0.6), at, g)



def pop_(at, buf, m=72, g=0.04):
    """a soft cell pop: a tiny rounded bubble"""
    place(buf, S(tone(np.geomspace(midi(m - 12), midi(m), int(0.07 * SR)), 0.07) * env(int(0.07 * SR), 0.004, 0.05), thump(200, 80, 50) * 0.2), at, g)



# ================================================================= sound helpers for the mosquitoes
def whine(d, f=560, g=1.0, seed=1, glide=None):
    """a mosquito near the ear: a thin wavering hum (kept under 1.4 kHz, soft)"""
    return buzz(d, f, g, seed, glide, wob=7.5)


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


def wings(t0, t1, buf, f=32, g=0.03, seed=7):
    """dragonfly / moth wings: a soft papery flutter"""
    q = np.random.default_rng(seed)
    n = int((t1 - t0) * SR)
    x = fft_filter(q.normal(0, 1, n), lo=200, hi=1600) * (0.5 + 0.5 * np.sin(2 * np.pi * f * np.arange(n) / SR)) ** 2
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.2, 0.3), t0, g)


music = np.zeros(N)
sfx = np.zeros(N)



# ================================================================= sound helpers for this story
def bonk(at, buf, g=0.3):
    """a rubber slipper on a head: a hollow, comic 'tok' with a little wobble (no crack, no bite)"""
    n = int(0.35 * SR)
    tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(330 + 160 * np.exp(-tt * 40)) / SR) * np.exp(-tt * 22)
    place(buf, S(x * 0.8, thump(110, 70, 26) * 0.7, noiseband(0.04, 600, 3000, 0.001, 0.035) * 0.35), at, g)
    boing(at + 0.04, buf, g * 0.2, up=False)
    place(buf, sparkle(0.4, 86), at + 0.05, g * 0.12)


def paper(at, d, buf, g=0.05, seed=3):
    """newspaper handling: dry crinkle bursts (1-4 kHz)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    x = fft_filter(q.normal(0, 1, n), lo=900, hi=4200)
    am = np.abs(fft_filter(q.normal(0, 1, n), hi=14)) ** 2
    x = x * am / max(1e-9, np.abs(x * am).max())
    place(buf, x * env(n, 0.05, 0.15), at, g)


def snore(t0, t1, buf, g=0.03, per=2.2):
    k = 0
    while t0 + k * per < t1 - 1.0:
        d = 1.1
        n = int(d * SR)
        x = fft_filter(rng.normal(0, 1, n), lo=70, hi=420) * np.sin(np.linspace(0, np.pi, n)) ** 2
        x *= 1 + 0.5 * np.sin(2 * np.pi * 28 * np.arange(n) / SR)
        place(buf, x / max(1e-9, np.abs(x).max()), t0 + k * per, g)
        k += 1


def engine(t0, t1, buf, g=0.05):
    d = t1 - t0
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = 38 + 14 * np.clip(tt / d, 0, 1) ** 0.5
    x = 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    x = S(fft_filter(x, hi=400), fft_filter(rng.normal(0, 1, n), lo=150, hi=900) * 0.25)
    place(buf, x * env(n, 0.5, 0.4), t0, g)


def scrape(at, d, buf, g=0.04):
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=500, hi=2600) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * np.arange(n) / SR))
    place(buf, x * env(n, 0.05, 0.2) / max(1e-9, np.abs(x).max()), at, g)


music = np.zeros(N)
sfx = np.zeros(N)

# ---- 0 .. 6.42: frame 1, the slow-motion slipper, Amma, the throw, BONK
place(sfx, whoosh(2.6, 0.82, 120, 900), -0.1, 0.32)                                        # the slipper tumbles in slow motion
place(sfx, whoosh(0.5, 0.5, 250, 2200), 2.05, 0.3)                                         # it whooshes past the lens
paper(0.9, 0.6, sfx, 0.035, seed=1)                                                        # the F F F sheet over your head
place(music, chord([45, 57, 60, 64], 2.2, 0.5), 0.0, 0.24)                                 # I just failed ...
place(music, piano(52, 1.6, 0.5), 2.0, 0.2)
music += groove(2.95, J["T"] - 0.15, "stacc", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(2.95, J["T"], 0.06)
place(sfx, whoosh(0.3, 0.6, 400, 2000), 3.55, 0.08)                                        # the other slipper raised
place(sfx, whoosh(0.7, 0.4, 250, 2000), 4.7, 0.22)                                         # the throw
place(sfx, whoosh(0.9, 0.5, 200, 1600), 5.05, 0.18)                                        # round the pillar
bonk(5.95, sfx, 0.34)
place(music, chord([41, 53, 57, 60], 1.0, 0.5), 5.97, 0.16)
whip(J["T"], sfx)

# ---- 6.42 .. 11.78: Thaththa and the newspaper (the wall clock, birds, the slow fold)
clock(6.5, 11.7, sfx, 0.028, 0.5)
for i in range(5):
    bird(6.8 + i * 0.9, sfx, 0.008)
paper(7.0, 0.5, sfx, 0.03, seed=2)
paper(8.65, 2.15, sfx, 0.045, seed=3)                                                      # he folds it. slowly.
music += groove(J["T"] + 0.1, 9.4, "music_box", 0.7, drums=False, mel=True, step=0.5, k0=0) * win(J["T"], 9.5, 0.1)
place(music, piano(64, 1.8, 0.45), 9.65, 0.2)                                              # "Slowly."
place(music, piano(63, 1.8, 0.42), 10.6, 0.18)                                             # his face
whip(J["C"], sfx)
# ---- 11.78: you, "That's worse."
place(music, chord([40, 52, 55, 58], 1.4, 0.45), 11.84, 0.22)
whip(J["W"], sfx)

# ---- 12.58 .. 20.22: the wall, the aunty, the frame, the car
tagpop(13.0, sfx, 77)                                                                      # 10 MINUTES LATER
music += groove(12.7, J["D"] - 0.15, "stacc", 0.85, drums=True, mel=True, step=0.5, k0=8) * win(12.7, J["D"], 0.08)
for i in range(4):
    bird(13.3 + i * 1.3, sfx, 0.008)
boing(14.12, sfx, 0.06, up=True)                                                           # she pops up
place(sfx, whoosh(0.35, 0.5, 300, 2000), 15.8, 0.08)                                       # you turn
place(sfx, whoosh(0.5, 0.6, 300, 2000), 16.4, 0.1)                                         # the frame rises
place(sfx, sparkle(0.6, 88), 16.9, 0.05)                                                   # A A A
engine(18.2, 19.4, sfx, 0.07)                                                              # a car rolls in
place(sfx, sparkle(0.7, 86), 19.3, 0.06)                                                   # it sparkles
tagpop(19.3, sfx, 79)                                                                      # + A CAR
whip(J["D"], sfx)

# ---- 20.22 .. 21.4: banished
place(sfx, whoosh(0.5, 0.5, 250, 1800), 20.25, 0.16)                                       # the pillow flies
place(sfx, thump(90, 40, 22), 20.75, 0.08)                                                 # it lands
place(sfx, whoosh(0.5, 0.5, 200, 1600), 20.5, 0.18)                                        # the bag flies
place(sfx, thump(70, 50, 16), 20.95, 0.16)                                                 # it lands
stamp(21.0, sfx, 0.12)                                                                     # BANISHED
place(music, chord([45, 57, 60, 64], 0.9, 0.5), 21.0, 0.2)

# ---- 21.4 .. 23.84: night, the kennel
for k in range(5):
    cricket(21.6 + k * 0.45, sfx, 0.012)
music += pad(J["N"] + 0.1, J["B"], 0.8) * win(J["N"], J["B"], 0.2)
run([69, 67, 64, 60], 21.7, 0.32, 0.4, 0.16, music)                                        # a sad little fall
whip(J["B"], sfx)
# ---- 23.84 .. 26.35: the dog got my room
snore(23.95, 26.2, sfx, 0.03)
place(music, piano(72, 1.2, 0.4), 24.0, 0.14)
place(sfx, blip(79, 0.08), 25.6, 0.05)                                                     # one eye opens
place(sfx, whoosh(0.6, 0.8, 400, 3000), J["X"] - 0.55, 0.26)                               # into the white flash

# ---- 26.35 .. 44.08: the twist, the exam hall
hall = fft_filter(rng.normal(0, 1, N), lo=90, hi=600) * 0.012 * win(J["X"], J["N2"], 0.3)
sfx += hall                                                                                # a big, quiet room
music += pad(J["X"] + 0.1, 39.4, 0.9) * win(J["X"], 39.5, 0.3)
music += swell(26.5, 28.8, [45, 57, 64, 69], 0.025)
for k in range(28):                                                                        # the counter climbs
    place(sfx, tick(2200, 0.02), 27.16 + k * 0.1, 0.03 * (0.6 + 0.4 * k / 27))
tagpop(29.95, sfx, 81)                                                                     # 269,613
place(music, chord([45, 57, 60, 64, 69], 1.6, 0.5), 29.95, 0.2)
place(sfx, thump(60, 30, 10), 31.66, 0.12)                                                 # the red desks
tagpop(32.3, sfx, 74)                                                                      # ≈ 96,000
tagpop(34.6, sfx, 74)                                                                      # ≈ 1 IN 3
place(music, chord([48, 60, 64, 67], 1.6, 0.45), 36.2, 0.18)                               # the rest glow green
place(sfx, sparkle(0.7, 84), 37.6, 0.05)                                                   # gold seats
tagpop(37.7, sfx, 79)                                                                      # ≈ 1 IN 4
music += groove(39.6, J["N2"] - 0.2, "piano", 0.8, drums=True, mel=True, step=0.5, k0=0) * win(39.6, J["N2"], 0.1)   # "anyway": relief
tagpop(41.2, sfx, 79)                                                                      # 👍 IF YOU'D SIT IT AGAIN
tagpop(43.18, sfx, 81)                                                                     # UP TO 3 TRIES
place(sfx, ding(79, 0.8, 0.5), 43.2, 0.06)

# ---- 44.08 .. 48.95: night again, the other slipper
for k in range(6):
    cricket(44.3 + k * 0.5, sfx, 0.012)
scrape(44.35, 0.55, sfx, 0.035)                                                            # dinner slides in
place(sfx, S(thump(150, 40, 40) * 0.5), 44.92, 0.05)
music += groove(44.2, 46.7, "stacc", 0.75, drums=False, mel=True, step=0.5, k0=0) * win(44.2, 46.75, 0.06)
place(sfx, whoosh(0.7, 0.4, 250, 2000), 45.7, 0.22)                                        # the throw
place(sfx, whoosh(0.8, 0.6, 200, 1600), 46.0, 0.16)
bonk(46.75, sfx, 0.34)
place(music, chord([41, 53, 57, 60], 1.2, 0.5), 46.77, 0.18)
tagpop(47.4, sfx, 77)                                                                      # 👇 TELL US
place(music, piano(69, 1.4, 0.4), 47.6, 0.14)
place(sfx, whoosh(0.6, 0.85, 400, 3000), J["LP"] - 0.5, 0.26)                              # into the white flash

# ---- the loop seam: the tail after the flash carries the start of frame 1 (the same slow whoosh and chord)
place(sfx, whoosh(2.6, 0.82, 120, 900)[: int(0.1 * SR)], DUR - 0.1, 0.32)                 # the whoosh's first 0.1 s, so it is continuous


def box_same(x, n):
    a = (n - 1) // 2
    xp = np.concatenate([np.zeros(n - 1 - a + 1), x, np.zeros(a)])
    c = np.cumsum(xp)
    return (c[n:] - c[:-n])[: len(x)] / n


def box_valid(x, n):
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
vo_env = box_same(np.concatenate([np.abs(vo[-win_n:]), np.abs(vo), np.abs(vo[:win_n])]), win_n)[win_n:-win_n]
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
