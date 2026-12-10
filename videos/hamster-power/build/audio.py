"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Cooled Your House With an Open Fridge?" (44.58 s, loops).

The ending (the whip back to the kitchen at 44.3; loop time c = -0.28 .. 0) and the hook (the open fridge, "Genius.";
c = 0 .. 4.46) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme (new for this episode): a breezy, smug G - Em - C - D at 100 BPM on a soft felt piano, over the low hum
of the fridge in every kitchen scene. A colour per beat:
- the kitchen: the theme, pedalled;
- the fridge-cam: a cold shimmer and the door seal;
- the x-ray: a low pad and the heat whooshing round;
- the top-down loop: rippling sixteenths, heat going in circles;
- the compressor: a hum and two clanks;
- the thermometer: a rising glide, then the "oh no";
- the water vision: bubbles;
- the frost (slow-mo): a swell, crackles and chattering teeth;
- "Wait.": near silence and one idea ding;
- the air-conditioner: the theme with a soft kick, a cool whoosh and a hum;
- 1902: a slow music box, the presses thudding in time, and a paper snap.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz, and chimes sit an octave lower.
Clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted:
the takes are placed at events.json times and only levelled (the opening line sits 1.5 dB above the rest).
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
DUR = float(EVENTS["scene_end"])              # the whole video
N = int(round(SR * DUR))
V = EVENTS["vo"]
rng = np.random.default_rng(10)
t = np.arange(N) / SR
IN, FC, TOP, CMP, TH, UP, FZ, WT, OUT, P, K2, LP = 4.46, 10.24, 18.0, 21.7, 24.46, 26.2, 29.49, 31.93, 34.47, 37.47, 42.78, 44.3   # joins, mirror lib/world.js J
J1 = IN   # the first whip: the end of the loop cue
LOUD = {"n0": 1.5}   # dB: the hook is the loudest line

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


# ----------------------------------------------------------------- music: our own breezy theme on a soft piano
BPM = 100
B = 60 / BPM
CH = [[55, 59, 62, 67], [52, 55, 59, 64], [52, 55, 60, 64], [54, 57, 62, 66]]   # G, Em, C, D
ROOT = [43, 52, 48, 50]
MOTIF = [74, None, 79, None, 78, 76, None, 74, 76, None, None, 71, 74, None, None, None]  # 16 eighths: a smug little hop
_PIANO = {}
FM = [41, 53, 60, 65, 69]
AMm = [45, 57, 60, 64, 69]
BBM = [46, 58, 62, 65, 70]
CM = [48, 55, 60, 64, 67]
DMm = [38, 50, 57, 62, 65]
GMm = [43, 55, 58, 62, 67]
FLOW = [29, 41, 48, 53, 57]
GM = [43, 55, 59, 62, 67]
EMm = [40, 52, 55, 59, 64]
CMj = [48, 55, 60, 64, 67]
DM = [38, 50, 54, 57, 62]
GLOW = [31, 43, 50, 55, 59]
ELOWm = [28, 40, 47, 52, 55]
FLAT7 = [41, 53, 57, 60, 65]
DLOWm = [26, 38, 45, 50, 53]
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


# ================================================================= sound helpers for the storm
def thunder(at, buf, d=2.5, g=0.2, near=False):
    """a rolling rumble (far), or a crack and a boom (near); all below 5 kHz"""
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=28, hi=900 if near else 260)
    am = fft_filter(rng.normal(0, 1, n), hi=7)
    am = 0.45 + 0.55 * np.abs(am) / max(1e-9, np.abs(am).max())
    e = env(n, 0.015 if near else 0.25, d * 0.6) * np.exp(-np.linspace(0, 2.4, n))
    y = x * am * e
    y /= max(1e-9, np.abs(y).max())
    if near:
        y = S(y, noiseband(0.2, 600, 4200, 0.001, 0.17) * 0.7, thump(48, 60, 7) * 0.9)
    place(buf, y, at, g)


def click(at, buf, g=0.08):
    """the plug seats: a small, dry click"""
    place(buf, S(tick(2400, 0.015) * 0.8, thump(220, 90, 60) * 0.5), at, g)


def tagpop(at, buf, m=79, g=0.05):
    """a tag pops on: a soft blip and a tiny thump"""
    place(buf, S(blip(m, 0.06), thump(240, 80, 40) * 0.25), at, g)



# ================================================================= sound helpers for the kitchen
def seal(at, buf, g=0.1):
    """the fridge door unsticks: a soft rubbery pop and a breath of cold air"""
    place(buf, S(thump(95, 40, 30) * 0.7, noiseband(0.08, 200, 900, 0.002, 0.07) * 0.4), at, g)
    place(buf, noiseband(0.9, 300, 2200, 0.15, 0.6) * 0.5, at + 0.04, g)


def chatter(t0, t1, buf, g=0.03, per=0.075):
    """chattering teeth: quick little double clicks, below 2.6 kHz"""
    k = 0
    q = np.random.default_rng(7)
    while t0 + k * per < t1:
        place(buf, tick(2200 if k % 2 else 1600, 0.012), t0 + k * per + q.uniform(0, 0.012), g)
        k += 1


def glide(at, buf, f0, f1, d, g=0.03):
    """a soft sine glide (the thermometer rising, a bar growing)"""
    n = int(d * SR)
    place(buf, (tone(np.geomspace(f0, f1, 40), d) + 0.3 * tone(np.geomspace(f0, f1, 40) * 2, d)) * env(n, 0.05, d * 0.3), at, g)


def motor(t0, t1, buf, g=0.05):
    """the compressor hums: a low 100 Hz buzz with a slow wobble, fading in and out"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * 100 * h * tt) / h ** 1.5 for h in range(1, 6)) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * tt))
    x = fft_filter(x + 0.4 * rumble((t1 - t0), 50, 400), hi=700)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.25, 0.3), t0, g)


def snap(at, buf, g=0.12):
    """a paper sheet snaps flat: a dry flick and a tiny thump"""
    place(buf, S(noiseband(0.06, 400, 3600, 0.001, 0.055), thump(200, 60, 40) * 0.3), at, g)


def press(at, buf, g=0.05):
    """an old print press stamps: a soft wooden thud and a faint clack"""
    place(buf, S(thump(75, 30, 14), noiseband(0.04, 500, 2000, 0.002, 0.035) * 0.25), at, g)


def drip(at, buf, g=0.03):
    place(buf, tone(np.linspace(1100, 520, 8), 0.06) * env(int(0.06 * SR), 0.003, 0.04), at, g)


def sizzle(at, buf, d=1.0, g=0.025):
    """warm air shimmering off the coils: a quiet airy hiss"""
    hiss(at, buf, d, g, 700, 3200)


# ================================================================= the story (video time IN .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
fridgeN = fft_filter(rng.normal(0, 1, N), lo=45, hi=260)         # an FFT filter is circular: the hum is seamless at the loop
fridgeN /= np.abs(fridgeN).max()
hum60 = sum(np.sin(2 * np.pi * 60 * h * t) / h ** 2 for h in (1, 2, 3))
roomN = fft_filter(rng.normal(0, 1, N), lo=120, hi=1400)
roomN /= np.abs(roomN).max()

# ---- IN. the fridge-cam: door open, free air-con, my face is freezing
music += groove(IN + 0.05, FC - 0.1, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(IN, FC, 0.08)
place(sfx, whoosh(0.5, 0.5, 300, 2600), IN - 0.3, 0.24)                              # whip into the fridge
place(sfx, sparkle(0.6, 84), 4.86, 0.05)                                              # fridges make cold
place(music, chord(GM + [74], 1.3, 0.56), 4.86, 0.26)
place(sfx, ding(84, 0.6, 1.0), 5.0, 0.04)                                             # INSIDE ~ 4 C
seal(5.37, sfx, 0.1)                                                                  # door open...
place(music, chord(CMj + [76, 79], 1.6, 0.6), 6.44, 0.3)                              # free air-con
tagpop(6.7, sfx, 79)
place(sfx, whoosh(0.35, 0.45, 400, 3000), 7.24, 0.15)                                 # snap back to my face
place(music, chord(DM + [78], 1.2, 0.6), 7.87, 0.32)                                  # it works!
place(sfx, ding(81, 0.7, 1.0), 7.89, 0.05)
tagpop(7.87, sfx, 81)                                                                 # HALF RIGHT
place(sfx, noiseband(1.4, 250, 1600, 0.3, 0.8), 8.6, 0.05)                            # cold air pours out
chatter(9.4, 10.1, sfx, 0.018)                                                        # my face is freezing
place(sfx, whoosh(0.5, 0.55, 300, 2600), FC - 0.3, 0.26)                              # whip to the side

# ---- FC. problem one: it moves heat; the x-ray
place(music, chord(EMm, 1.6, 0.5), 10.3, 0.26)                                        # problem one (deadpan)
place(sfx, S(thump(70, 40, 14) * 0.6), 12.16, 0.12)                                   # doesn't make cold
tagpop(12.16, sfx, 72)
place(music, chord(ELOWm + [55, 59], 1.6, 0.56), 12.16, 0.28)
music += pad(12.8, 17.9, 0.9, transpose=-12) * win(12.8, 17.95, 0.3)                  # the x-ray: a low pad
place(sfx, whoosh(0.5, 0.5, 300, 2200), 13.2, 0.14)                                   # thermal vision on
place(sfx, rumble(2.6, 40, 200) * env(int(2.6 * SR), 0.4, 0.8), 13.35, 0.04)
for c in [13.5, 14.31, 15.2]:
    place(sfx, whoosh(0.7, 0.5, 250, 1600), c - 0.35, 0.1)                            # heat whooshes round the pipes
tagpop(14.31, sfx, 76)                                                                # A FRIDGE = A HEAT PUMP
place(sfx, thump(90, 40, 20), 15.21, 0.06)                                            # out the back
place(music, chord(CMj + [72], 1.3, 0.5), 15.54, 0.24)                                # so the back...
sizzle(16.2, sfx, 1.6, 0.03)
place(music, chord(DM + [74, 78], 1.6, 0.6), 17.57, 0.32)                             # ...is a heater
tagpop(17.57, sfx, 79)
place(sfx, whoosh(0.5, 0.55, 300, 2600), TOP - 0.3, 0.26)                             # whip up overhead

# ---- TOP. door open: heat going in circles
music += groove(TOP + 0.05, CMP - 0.1, "flow", 0.9, drums=False, mel=False, step=0.25, k0=0) * win(TOP, CMP, 0.08)
for i, c in enumerate([18.4, 19.2, 20.0, 20.8]):
    place(sfx, whoosh(0.8, 0.5, 250, 1800), c, 0.1 + 0.02 * i)                       # the ring of arrows turns
tagpop(19.62, sfx, 76)                                                                # HEAT GOING IN CIRCLES
place(music, chord(GM + [79], 1.4, 0.56), 20.41, 0.28)                                # into...
place(music, chord(EMm + [76], 1.6, 0.5), 21.19, 0.26)                                # ...my kitchen
place(sfx, whoosh(0.5, 0.55, 300, 2600), CMP - 0.3, 0.26)                             # whip down to the compressor

# ---- CMP. the motor runs nonstop
motor(21.75, 24.5, sfx, 0.06)
place(sfx, S(thump(80, 40, 18), noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.3), 21.9, 0.08)   # it kicks on
clank(22.55, sfx, 0.07)                                                               # plus its motor...
place(music, chord(DM + [74], 1.3, 0.56), 22.55, 0.28)
clank(23.15, sfx, 0.06)                                                               # ...runs nonstop
place(music, chord(CMj + [76, 79], 1.4, 0.6), 23.93, 0.3)                             # more heat
tagpop(23.93, sfx, 79)                                                                # MOTOR WORK -> HEAT
place(sfx, whoosh(0.5, 0.55, 300, 2600), TH - 0.3, 0.26)                              # whip to the thermometer

# ---- TH. warming, not cooling; the big "oh no"
glide(24.7, sfx, 300, 900, 1.7, 0.03)                                                 # the column climbs
run([67, 71, 74, 79], 24.75, 0.4, 0.45, 0.13, music)                                  # tick tick tick upward
place(sfx, thump(110, 40, 26), 25.58, 0.05)                                           # cooling down (no)
tagpop(25.58, sfx, 79)                                                                # WARMER, NOT COOLER
place(sfx, whoosh(0.4, 0.5, 300, 2600), UP - 0.3, 0.22)                               # whip up to my face
place(music, chord(FLAT7 + [69, 72], 1.8, 0.64), 26.3, 0.36)                          # warming up! (the flat seven: oh no)
place(sfx, S(thump(90, 50, 18) * 0.8), 26.3, 0.1)
for c in [26.7, 26.95, 27.2]:
    drip(c, sfx, 0.025)                                                               # sweat drops
place(music, chord(EMm, 1.6, 0.5), 27.11, 0.24)                                       # problem two
# the water vision: bubbles drifting in the air
q = np.random.default_rng(23)
for i in range(18):
    bubble(27.75 + i * 0.095 + q.uniform(0, 0.04), sfx, 0.014)
place(sfx, noiseband(1.8, 180, 900, 0.4, 0.8), 27.7, 0.03)                             # a soft underwater wash
tagpop(28.32, sfx, 76)                                                                # AIR IS FULL OF WATER VAPOUR
place(music, chord(CMj + [72, 76], 1.4, 0.56), 28.95, 0.28)                           # water
place(sfx, whoosh(0.5, 0.55, 300, 2600), FZ - 0.3, 0.26)                              # whip into the freezer

# ---- FZ. slow-mo: the frost grows into a glacier
music += swell(29.5, 31.25, [40, 52, 59, 64, 67, 71], 0.045)
place(sfx, rumble(1.7, 30, 160) * env(int(1.7 * SR), 0.5, 0.3), 29.5, 0.06)
q = np.random.default_rng(31)
for i in range(12):
    crack(29.6 + i * 0.13 + q.uniform(0, 0.05), sfx, 0.025)                           # ice crystals crackle, slowed
place(sfx, sparkle(0.8, 84), 30.95, 0.06)                                             # FROST BUILD-UP
tagpop(30.95, sfx, 76)
chatter(30.3, 31.85, sfx, 0.02, 0.085)                                                # the fridge's teeth chatter
place(music, chord(ELOWm + [59, 64], 2.0, 0.6), 31.34, 0.32)                          # a glacier
place(sfx, S(thump(55, 30, 10) * 0.7), 31.34, 0.12)

# ---- WT. "Wait." one idea
place(sfx, whoosh(0.3, 0.45, 400, 3000), WT - 0.2, 0.15)
place(sfx, ding(84, 1.1, 1.0), 31.97, 0.08)                                           # wait (the idea)
place(music, piano(79, 1.4, 0.45), 31.97, 0.18)
place(music, chord(CMj + [76], 1.4, 0.5), 32.65, 0.26)                                # the hot side...
place(music, chord(DM + [78, 81], 1.6, 0.56), 33.65, 0.28)                            # ...outside? (hanging)
place(sfx, whoosh(0.5, 0.55, 300, 2600), OUT - 0.3, 0.26)                             # whip to the window

# ---- OUT. I just invented the air-conditioner
music += groove(OUT + 0.05, P - 0.15, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(OUT, P - 0.1, 0.08)
place(sfx, S(thump(120, 60, 22), noiseband(0.12, 300, 2000, 0.005, 0.1) * 0.5), 34.95, 0.12)   # the AC pops in
clank(35.05, sfx, 0.04)
motor(35.1, 37.4, sfx, 0.025)                                                         # its quiet hum
for c in [35.3, 35.9, 36.5, 37.1]:
    place(sfx, noiseband(0.6, 250, 1400, 0.15, 0.4), c, 0.04)                         # cold puffs blow in
place(sfx, rumble(1.6, 60, 400) * env(int(1.6 * SR), 0.3, 0.6), 35.3, 0.03)          # the back glows (heat outside)
place(music, chord(CMj + [76], 1.3, 0.56), 35.64, 0.28)                               # invented
tagpop(35.64, sfx, 79)                                                                # MY INVENTION!
place(music, chord(GM + [74, 79], 1.8, 0.66), 36.39, 0.36)                            # the air-conditioner!
place(sfx, ding(83, 0.9, 1.0), 36.41, 0.07)
run([67, 71, 74, 79, 83], 36.39, 0.07, 0.5, 0.13, music)
place(sfx, whoosh(0.7, 0.8, 400, 3000), P - 0.6, 0.3)                                 # into the white flash

# ---- P. 1902: a Brooklyn print shop (a slower music box and the presses)
music += groove(P + 0.1, K2 - 0.15, "music_box", 0.9, drums=False, mel=True, step=1.0, k0=8) * win(P, K2, 0.1)
for i in range(int((K2 - P - 0.3) / (2 * B))):
    press(P + 0.3 + i * 2 * B, sfx, 0.04)                                             # the presses thud in time
sfx += roomN * 0.006 * win(P, K2, 0.2)                                                # a quiet old room
place(music, chord(EMm + [71, 76], 1.6, 0.56), 37.97, 0.3)                            # plot twist
tagpop(37.97, sfx, 76)
place(music, chord(DM + [74], 1.4, 0.5), 39.49, 0.24)                                 # people
tagpop(40.05, sfx, 79)                                                                # 1902
place(sfx, ding(79, 0.9, 1.0), 40.07, 0.05)
place(sfx, noiseband(1.0, 300, 2400, 0.2, 0.6), 41.0, 0.03)                           # the sheets ripple
place(sfx, noiseband(0.6, 300, 2400, 0.1, 0.4), 41.6, 0.025)
snap(42.19, sfx, 0.13)                                                                # ...flat!
place(music, chord(GM + [74, 79], 1.6, 0.6), 42.19, 0.3)
place(sfx, whoosh(0.7, 0.8, 400, 3000), K2 - 0.6, 0.3)                                # into the white flash

# ---- K2. back home: still genius
music += groove(K2 + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(K2, LP, 0.08)
place(music, chord(GM + [74, 79], 1.6, 0.62), 43.03, 0.34)                            # still genius
place(sfx, ding(83, 0.8, 1.0), 43.05, 0.06)
place(sfx, blip(79, 0.06), 43.71, 0.03)                                               # so tomorrow...

# ================================================================= the loop cue: back to the kitchen + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = LP - DUR                                  # -0.28: the ending starts at the whip back to the kitchen
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # whip back to the kitchen
lmus += groove(U(0.0) + 0.05, U(J1 - 0.05), "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(U(0.0), U(J1), 0.08)
lmus += swell(E(LP), U(0.0), [55, 62, 67, 71], 0.03)                                # the push into frame 1
# the hook: the open fridge, the mist, "Genius."
place(lmus, chord(GM + [74, 79], 2.0, 0.64), U(0.0), 0.34)                          # I'm cooling my whole house...
place(lsfx, noiseband(2.4, 300, 2200, 0.4, 1.2), U(0.05), 0.04)                     # cold mist rolls out
place(lsfx, sparkle(0.5, 84), U(1.0), 0.03)
place(lmus, chord(CMj + [76], 1.4, 0.56), U(2.88), 0.28)                            # ...with the fridge
tagpop(U(3.08), lsfx, 79)
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(3.45), 0.15)                            # snap zoom
place(lmus, chord(DM + [74, 78], 1.6, 0.62), U(3.61), 0.34)                         # Genius.
place(lsfx, ding(83, 0.8, 1.0), U(3.63), 0.06)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.2 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the fridge hum (after the loop merge: it runs straight through the seam), quieter in the print shop and the freezer
kitchen = 1 - win(P, K2, 0.2)
sfx += (fridgeN * 0.016 + hum60 * 0.004) * kitchen * (1 - 0.5 * win(FZ, 31.2, 0.1))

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
