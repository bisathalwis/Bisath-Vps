"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Saved All Your Photos on Floppy Disks?" (44.45 s, loops).

The ending (the whip back to frame 1 at 44.17; loop time c = -0.28 .. 0) and the hook (the first floppy goes in,
"Genius."; c = 0 .. 4.71) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme (new for this episode): a bright, clicky C - Am - F - G at 104 BPM on a soft felt piano, over the
little sounds of an old floppy drive (the clunk of a disk going in, the stepper buzz of the head seeking).
A colour per beat:
- half right: the red X slams on, the bill tears, the padlock snaps;
- the x-ray: a low pad, the disk spinning, the head seeking;
- problem one: the photo pops out, grows, and SQUASHES against the slot; two snips; the drive sweats;
- the flood: the gallery scrolls, photos flutter out, floppies clatter down;
- the stack: a rising rattle, a thump on the ceiling, a burst through the roof, shingles;
- the reaction on a flat-six chord; problem two: the drive grinds;
- the time-lapse: disks swapped over and over, crickets at night, mugs clinking down; the bonk off the phone;
- "Wait.": one idea ding, into the save icon;
- the 1970s: a slow music box over a machine-room hum, relay clicks, the big 8-inch disk going in.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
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
IN, XR, PH, HF, GA, CR, X, RX, P2, TL, SL, WT, R, L2, LP = 4.71, 7.74, 11.27, 13.66, 16.45, 20.99, 22.20, 23.55, 24.45, 27.78, 30.39, 32.27, 34.48, 42.18, 44.17   # joins, mirror lib/world.js J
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


# ----------------------------------------------------------------- music: our own scurrying theme on a soft piano
BPM = 104
B = 60 / BPM
CH = [[52, 55, 60, 64], [52, 57, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67]]   # C, Am, F, G
ROOT = [48, 45, 41, 43]
MOTIF = [76, None, 79, None, 76, 74, None, 72, None, 74, 76, None, 79, None, None, None]  # 16 eighths: a clicky little tune
DBM = [37, 49, 53, 56, 61]   # D-flat: the flat six, the "oh no"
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

# ----------------------------------------------------------------- floppy-episode sounds (our own, all synthesised)
def pop_in(at, buf, g=0.04, m=79):
    """something pops into place: a soft bubbly bloop"""
    d = 0.09
    place(buf, tone(np.geomspace(midi(m - 12), midi(m), 10), d) * env(int(d * SR), 0.003, 0.06), at, g)


def insert(at, buf, g=0.08):
    """a floppy goes into the drive: a plastic slide, then the shutter clunk as it seats"""
    place(buf, noiseband(0.22, 500, 2600, 0.03, 0.12) * 0.4, at - 0.25, g)
    place(buf, S(thump(150, 70, 45) * 0.6, noiseband(0.03, 700, 2600, 0.001, 0.025) * 0.6), at, g)
    place(buf, S(tick(2000, 0.02) * 0.7, thump(220, 60, 60) * 0.3), at + 0.09, g * 0.8)


def seek(t0, t1, buf, g=0.02, rate=9.0, f=310):
    """the drive reads: a soft stepper-motor buzz in little bursts, the head clicking track to track"""
    q = np.random.default_rng(int(t0 * 100) + 11)
    at = t0
    while at < t1:
        d = q.uniform(0.08, 0.2)
        n = int(d * SR)
        tt = np.arange(n) / SR
        ff = f * q.choice([1.0, 1.12, 1.26])
        x = (np.sign(np.sin(2 * np.pi * ff * tt)) * 0.25 + np.sin(2 * np.pi * ff * tt)) * env(n, 0.005, 0.02)
        place(buf, fft_filter(x, hi=1600), at, g)
        place(buf, tick(1500, 0.012), at, g * 0.6)
        at += d + q.uniform(0.02, 1.0 / rate)


def spin(t0, t1, buf, g=0.008, f=300):
    """the disk spinning: a quiet steady hum (300 rpm motor) with a soft rub"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * tt) / h ** 1.6 for h in range(1, 4)) * (0.85 + 0.15 * np.sin(2 * np.pi * 5 * tt))
    x = x + 0.5 * fft_filter(rng.normal(0, 1, n), lo=200, hi=900)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.08, 0.12), t0, g)


def grind(t0, t1, buf, g=0.03):
    """the drive struggling: a coarse buzzy grind with a wobble, the motor straining"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    f = 140 * (1 + 0.06 * np.sin(2 * np.pi * 3.3 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(np.sin(ph) * 2.5) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * tt)))
    x = fft_filter(x + 0.4 * fft_filter(rng.normal(0, 1, n), lo=300, hi=1500), hi=1800)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.1, 0.15), t0, g)


def tear(at, buf, g=0.07):
    """paper tears: a rough rip that speeds up"""
    d = 0.32
    n = int(d * SR)
    am = (np.abs(fft_filter(rng.normal(0, 1, n), hi=60)) * 4) ** 1.5
    place(buf, fft_filter(rng.normal(0, 1, n), lo=700, hi=4200) * np.clip(am, 0, 2) * env(n, 0.01, 0.08), at, g)


def lock_snap(at, buf, g=0.08):
    """a padlock snaps shut: a bright little metal clack"""
    nn = int(0.25 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(1180, 30), (1870, 40), (2650, 55)])
    place(buf, S(fft_filter(x, hi=3600) * 0.4, tick(2600, 0.015)), at, g)


def squash(at, buf, g=0.1):
    """the photo squashes against the slot: a soft rubbery splat and a wobble"""
    place(buf, S(thump(90, 70, 20) * 0.8, noiseband(0.1, 250, 1600, 0.003, 0.09) * 0.5), at, g)
    d = 0.45
    nn = int(d * SR)
    f = 260 * (1 + 0.25 * np.sin(np.linspace(0, 26, nn)) * np.exp(-np.linspace(0, 4, nn)))
    place(buf, tone(f, d) * env(nn, 0.01, 0.3) * 0.4, at + 0.03, g * 0.5)


def snip(at, buf, g=0.06):
    """scissors cut the photo in half: two quick dry snips"""
    for k in range(2):
        place(buf, S(noiseband(0.03, 1500, 4200, 0.001, 0.025), tick(3000, 0.01)), at + k * 0.08, g)


def clatter(t0, t1, buf, dens=30, g=0.025, lo=600, hi=3000):
    """floppies landing: lots of light plastic taps"""
    q = np.random.default_rng(int(t0 * 10) + 5)
    for c in np.sort(q.uniform(t0, t1, int((t1 - t0) * dens))):
        place(buf, S(noiseband(0.02, lo, hi, 0.001, 0.018), thump(300, 80, 80) * 0.2), c, g * q.uniform(0.4, 1.0))


def flutter(t0, t1, buf, g=0.03):
    """hundreds of photos streaming out: a papery flutter that swells"""
    n = int((t1 - t0) * SR)
    am = 0.5 + 0.5 * np.abs(fft_filter(rng.normal(0, 1, n), hi=40)) / 0.05
    x = fft_filter(rng.normal(0, 1, n), lo=900, hi=3800) * np.clip(am, 0, 3)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.4), t0, g)


def stackup(t0, d, buf, g=0.05):
    """the column builds: a rapid rising rattle of disks landing on disks"""
    q = np.random.default_rng(int(t0 * 10) + 9)
    nk = int(d * 70)
    for k in range(nk):
        u = k / nk
        place(buf, S(noiseband(0.012, 800 + 1200 * u, 2600 + 1200 * u, 0.0005, 0.011)), t0 + d * (u ** 0.8), g * q.uniform(0.5, 1.0))
    glide(t0, buf, 180, 720, d, g * 0.5)


def bonk(at, buf, g=0.1):
    """a floppy bonks off the phone: a hollow plastic knock and a little wobble"""
    nn = int(0.3 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(520, 25), (1340, 45)])
    place(buf, S(fft_filter(x, hi=2500) * 0.6, thump(200, 80, 40) * 0.4), at, g)
    place(buf, S(thump(260, 60, 50) * 0.3, noiseband(0.03, 700, 2400, 0.001, 0.025) * 0.4), at + 0.24, g * 0.6)   # it lands flat


def clink(at, buf, g=0.03, f=1500):
    """a coffee mug set down: a soft ceramic clink"""
    nn = int(0.3 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * 18 * k) for k in (1, 1.63, 2.4))
    place(buf, S(fft_filter(x, hi=4000) * 0.5, thump(160, 40, 50) * 0.4), at, g)


def relay(t0, t1, buf, g=0.02, per=0.23):
    """an old computer room: soft relay clicks and tape-reel rustle"""
    q = np.random.default_rng(int(t0 * 10) + 13)
    at = t0
    while at < t1:
        place(buf, S(tick(1800, 0.01), thump(400, 60, 90) * 0.2), at, g * q.uniform(0.4, 1.0))
        at += per * q.uniform(0.5, 1.5)


def hum70(t0, t1, buf, g=0.02):
    """a 1970s machine room: a low mains hum (60 Hz) and fan air"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * 60 * h * tt) / h ** 1.2 for h in (1, 2, 3, 5)) * 0.4 + fft_filter(rng.normal(0, 1, n), lo=150, hi=1200)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.3), t0, g)


# ================================================================= the story (video time IN .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
roomN = fft_filter(rng.normal(0, 1, N), lo=120, hi=1400)       # circular: a seamless quiet room tone at the loop
roomN /= np.abs(roomN).max()

# ---- IN. no cloud, no monthly fee, nobody can hack it (half right)
music += groove(IN + 0.05, XR - 0.1, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(IN, XR, 0.08)
place(sfx, whoosh(0.5, 0.5, 300, 2600), IN - 0.3, 0.24)                              # whip to the cloud
place(sfx, S(thump(80, 40, 16) * 0.6, noiseband(0.08, 300, 1800, 0.002, 0.07) * 0.3), 4.97, 0.1)   # the red X slams on
place(music, chord(AMm + [72], 1.2, 0.5), 4.97, 0.24)                                 # no cloud
tear(6.04, sfx, 0.08)                                                                 # the bill tears
place(music, chord(FM + [77], 1.2, 0.52), 6.04, 0.26)                                 # no monthly fee
lock_snap(7.09, sfx, 0.08)                                                            # the padlock
place(music, chord(GM + [74, 79], 1.4, 0.58), 7.09, 0.3)                              # nobody can hack it
tagpop(7.2, sfx, 79)                                                                  # HALF RIGHT
place(sfx, whoosh(0.5, 0.55, 300, 2600), XR - 0.3, 0.26)                              # whip to the x-ray

# ---- XR. each disk holds 1.44 megabytes (the x-ray: the disk spinning)
spin(XR, PH, sfx, 0.012)
seek(8.6, 11.0, sfx, 0.012)
place(sfx, whoosh(0.5, 0.5, 300, 2200), 7.95, 0.1)                                    # the case turns see-through
music += pad(8.0, PH - 0.1, 0.9, transpose=-12) * win(8.0, PH, 0.3)
place(music, chord(CMj + [76], 1.4, 0.5), 9.03, 0.26)                                 # one point four
tagpop(9.0, sfx, 76)                                                                  # 1 FLOPPY = 1.44 MB
place(sfx, blip(84, 0.06), 10.43, 0.03)                                               # megabytes
place(sfx, whoosh(0.5, 0.55, 300, 2600), PH - 0.3, 0.26)                              # whip to the phone

# ---- PH. problem one: one phone photo is three megabytes (it squashes against the slot)
place(music, chord(DMm, 1.6, 0.5), 11.42, 0.26)                                       # problem one
place(sfx, S(thump(70, 40, 14) * 0.5), 11.42, 0.08)
tagpop(11.42, sfx, 72)
pop_in(11.98, sfx, 0.05, 79)                                                          # the photo pops out of the phone
glide(12.0, sfx, 300, 700, 0.5, 0.025)                                                # it grows
place(sfx, whoosh(0.45, 0.6, 400, 2600), 12.55, 0.12)                                 # it flies at the slot
squash(13.0, sfx, 0.12)                                                               # SQUASH
place(music, chord(BBM + [74], 1.4, 0.56), 13.24, 0.3)                                # three megabytes
tagpop(13.04, sfx, 74)
place(sfx, whoosh(0.5, 0.55, 300, 2600), HF - 0.3, 0.26)                              # whip to the drive

# ---- HF. one photo doesn't even fit on one disk (cut in half; the drive sweats)
snip(14.6, sfx, 0.06)
pop_in(15.05, sfx, 0.05, 76)
pop_in(15.15, sfx, 0.05, 79)                                                          # BEACH 1/2, BEACH 2/2
place(music, chord(GMm + [70], 1.4, 0.5), 15.41, 0.26)                                # fit
for c in [15.5, 15.8, 16.1]:
    drip(c, sfx, 0.022)                                                               # the drive sweats
tagpop(15.9, sfx, 70)
place(sfx, whoosh(0.5, 0.55, 300, 2600), GA - 0.3, 0.26)                              # whip to the gallery

# ---- GA. three thousand photos = six thousand floppies (the flood)
music += groove(GA + 0.05, CR - 0.1, "stacc", 0.85, drums=True, mel=False, step=0.5, k0=8) * win(GA, CR, 0.08)
for c in np.arange(16.5, 16.9, 0.08):
    place(sfx, tick(1800, 0.015), c, 0.02)                         # the gallery scrolls
flutter(16.9, 19.2, sfx, 0.05)                                                        # the photos stream out
place(music, chord(FM + [77, 81], 1.6, 0.6), 17.26, 0.3)                              # three thousand
tagpop(17.3, sfx, 79)
place(sfx, sparkle(0.6, 84), 18.95, 0.03)                                             # photos turn into floppies
clatter(19.0, 20.9, sfx, 60, 0.03)                                                    # floppies rain down
place(music, chord(DMm + [74, 77], 1.6, 0.6), 19.46, 0.32)                            # six thousand
place(sfx, S(thump(60, 30, 12) * 0.6), 19.46, 0.1)
tagpop(19.6, sfx, 77)
place(sfx, whoosh(0.5, 0.55, 300, 2600), CR - 0.3, 0.26)                              # whip low to the stack

# ---- CR / X. stacked up, it's as tall as a six-storey building
stackup(21.0, 0.75, sfx, 0.05)                                                        # every disk flies into one stack
place(sfx, S(thump(55, 40, 10) * 0.8), 21.7, 0.14)                                    # it hits the ceiling
music += swell(21.0, 22.2, [48, 55, 60, 64, 67], 0.035)
place(sfx, whoosh(0.5, 0.55, 300, 2600), X - 0.3, 0.26)                               # whip outside
place(sfx, S(thump(50, 35, 9), noiseband(0.25, 200, 1800, 0.003, 0.2) * 0.5), 22.25, 0.18)   # it bursts out of the roof
for c in np.arange(22.35, 22.9, 0.09):
    place(sfx, S(noiseband(0.03, 400, 2000, 0.001, 0.025), thump(180, 50, 50) * 0.2), c, 0.03)   # shingles clatter
glide(22.3, sfx, 160, 900, 1.2, 0.035)                                                # up, and up
place(music, chord(CMj + [72, 76], 1.6, 0.6), 22.78, 0.3)                             # six-storey
tagpop(22.7, sfx, 79)
place(music, chord(AMm + [76, 81], 1.4, 0.62), 23.62, 0.32)                           # building
creak(23.25, sfx, 0.4, 0.03)                                                          # the top wobbles

# ---- RX. the one big reaction
place(sfx, whoosh(0.3, 0.45, 400, 3000), RX - 0.2, 0.18)                              # whip to my face
place(music, chord(DBM, 1.8, 0.66), RX + 0.05, 0.34)                                  # THE reaction (the flat six: oh no)
place(sfx, S(thump(90, 50, 18) * 0.8), RX + 0.05, 0.1)
for c in [23.8, 24.05]:
    drip(c, sfx, 0.025)                                                               # sweat drops
place(sfx, whoosh(0.5, 0.55, 300, 2600), P2 - 0.3, 0.26)                              # whip to the drive

# ---- P2. problem two: each disk takes forty seconds to read (the drive grinds)
place(music, chord(DMm, 1.6, 0.5), 24.51, 0.26)                                       # problem two
tagpop(24.51, sfx, 72)
grind(25.2, TL + 0.05, sfx, 0.022)
seek(24.7, TL, sfx, 0.014)
place(music, chord(GMm + [70], 1.4, 0.5), 26.37, 0.26)                                # forty seconds
tagpop(26.37, sfx, 70)
place(sfx, whoosh(0.5, 0.55, 300, 2600), TL - 0.3, 0.26)                              # whip wide

# ---- TL. finding one selfie could take three days (the time-lapse)
music += swell(27.9, 30.3, [53, 60, 65, 69, 72], 0.03)
for k in range(8):
    insert(27.95 + k * 0.3, sfx, 0.045)                                               # you swap disks, over and over
seek(27.9, SL - 0.1, sfx, 0.012, rate=14)
for c in [28.65, 30.25]:
    place(sfx, sparkle(0.5, 84), c, 0.02)                                             # sunrise
for c in [28.3, 29.9]:
    cricket(c, sfx, 0.012)                                                            # night
for i in range(6):
    clink(28.15 + i * 0.36, sfx, 0.03, 1400 + 90 * i)                                 # the mugs pile up
place(music, chord(DMm + [74, 77], 1.6, 0.58), 29.47, 0.3)                            # three days
tagpop(29.3, sfx, 74)
place(sfx, whoosh(0.5, 0.55, 300, 2600), SL - 0.3, 0.26)                              # whip to the phone

# ---- SL. my phone doesn't even have a floppy slot (the bonk)
place(sfx, whoosh(0.6, 0.75, 400, 2600), 31.3, 0.08)                                  # a floppy flies in
bonk(31.86, sfx, 0.12)                                                                # BONK
place(music, chord(BBM + [70], 1.4, 0.52), 31.86, 0.26)                               # slot
place(sfx, whoosh(0.5, 0.55, 300, 2600), WT - 0.3, 0.26)                              # whip to my face

# ---- WT. "Wait." who still uses floppies anyway? (the save icon; into it)
place(sfx, ding(84, 1.1, 1.0), 32.34, 0.08)                                           # wait (the idea)
place(music, piano(76, 1.4, 0.45), 32.34, 0.18)
place(sfx, blip(79, 0.06), 33.5, 0.03)                                                # the save icon
place(music, chord(FM + [77], 1.4, 0.5), 33.49, 0.26)                                 # floppies
place(music, chord(GM + [74, 79], 1.6, 0.56), 34.05, 0.3)                             # anyway? (hanging)
place(sfx, whoosh(0.8, 0.8, 400, 3000), R - 0.6, 0.3)                                 # into the white flash

# ---- R. the 1970s: the nuclear command system, on 8-inch floppies until 2019 (a slow music box, the machine room)
music += groove(R + 0.15, L2 - 0.15, "music_box", 0.9, drums=False, mel=True, step=1.0, k0=8) * win(R, L2, 0.1)
hum70(R - 0.05, L2, sfx, 0.018)
relay(R + 0.3, L2 - 0.1, sfx, 0.014)
sfx += roomN * 0.004 * win(R, L2, 0.2)
place(music, chord(DMm + [74, 77], 1.6, 0.56), 34.67, 0.3)                            # plot twist
place(sfx, S(thump(70, 40, 14) * 0.5), 34.67, 0.08)
tagpop(34.67, sfx, 72)
place(music, chord(AMm + [76], 1.6, 0.56), 35.97, 0.3)                                # nuclear
tagpop(35.97, sfx, 76)
insert(38.75, sfx, 0.09)                                                              # the 8-inch floppy goes in
place(sfx, noiseband(0.5, 300, 1800, 0.05, 0.2) * 0.4, 38.2, 0.06)                    # the big slide
spin(38.8, 40.6, sfx, 0.012, 180)
place(music, chord(FM + [72, 77], 1.4, 0.52), 38.13, 0.28)                            # eight-inch
place(music, chord(CMj + [76], 1.4, 0.52), 39.68, 0.28)                               # 2019
tagpop(39.25, sfx, 79)
pop_in(41.45, sfx, 0.05, 74)                                                          # the plaque pops on
place(music, chord(GM + [74, 79], 1.6, 0.56), 41.57, 0.3)                             # it still works
for c in np.arange(41.6, 42.1, 0.125):
    place(sfx, blip(76 + (int(c * 8) % 2) * 3, 0.04), c, 0.012)                       # the lights blink proudly
place(sfx, whoosh(0.7, 0.8, 400, 3000), L2 - 0.6, 0.3)                                # into the white flash

# ---- L2. back home: still genius; so tomorrow... (the drive gulps)
music += groove(L2 + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(L2, LP, 0.08)
place(music, chord(CMj + [76, 79], 1.6, 0.62), 42.47, 0.34)                           # still genius
place(sfx, ding(84, 0.8, 1.0), 42.49, 0.06)
place(sfx, blip(79, 0.06), 43.41, 0.03)                                               # so tomorrow...
place(sfx, tone(np.linspace(520, 300, 10), 0.18) * env(int(0.18 * SR), 0.01, 0.1), 43.7, 0.03)   # the drive gulps

# ================================================================= the loop cue: back to frame 1 + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = LP - DUR                                  # -0.28: the ending starts at the whip back to frame 1
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # whip back to frame 1
lmus += groove(U(0.0) + 0.05, U(J1 - 0.05), "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(U(0.0), U(J1), 0.08)
lmus += swell(E(LP), U(0.0), [48, 55, 60, 64], 0.03)                                # the push into frame 1
# the hook: the first floppy goes in, "Genius."
place(lmus, chord(CMj + [72, 76], 2.0, 0.62), U(0.0), 0.32)                         # I'm saving all my photos...
place(lsfx, blip(84, 0.05), U(1.7), 0.02)                                           # the drive blinks
insert(U(2.95), lsfx, 0.09)                                                         # ...on floppy disks (it goes in)
place(lmus, chord(AMm + [76], 1.4, 0.56), U(2.66), 0.28)
spin(U(2.98), U(J1), lsfx, 0.01)
seek(U(3.1), U(4.1), lsfx, 0.012)
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(3.55), 0.15)                            # snap to my face
place(lmus, chord(GM + [74, 79], 1.6, 0.62), U(4.2), 0.34)                          # Genius.
place(lsfx, ding(84, 0.8, 1.0), U(4.22), 0.06)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.2 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the room tone (after the loop merge: it runs straight through the seam), only in the living room
living = 1 - win(X, RX, 0.15) - win(R, L2, 0.2)
sfx += roomN * 0.004 * np.clip(living, 0, 1)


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
