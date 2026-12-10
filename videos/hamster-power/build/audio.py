"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Powered Your House With a Hamster Wheel?" (50.85 s, loops).

The ending (the whip back to frame 1 at 50.57; loop time c = -0.28 .. 0) and the hook (the wheel, "Genius.";
c = 0 .. 5.30) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme (new for this episode): a busy, scurrying F - Dm - Bb - C at 112 BPM on a soft felt piano, over the
patter of tiny paws on the wheel's rungs and a little generator whir. A colour per beat:
- the wheel: the theme staccato, the paws, a soft axle squeak;
- the x-ray: a low pad and small electric fizzes, the LED flickering on "watt";
- the panel: the appliances click on one by one and the HOUSE bar climbs;
- the crane: a wave of wheels popping up, hundreds of paws;
- problem two: the wheel creaks to a stop, a tiny yawn, the time-lapse swell, snores;
- outside: the roof creaks and thumps, wheels bounce out, the chimney pops;
- the cheeks: nibbling; the truck: seeds pouring twice; the reaction on a flat-six chord;
- the scale: FOOD slams down, the POWER bulb flies up;
- "Wait.": the fire crackling and one idea ding, then a push into the flames;
- the 1700s: a slow music box, the fire, the dog's paws on the big wooden wheel, then a clockwork jack ticking.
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
IN, XR, PM, CR, P2, X, FD, TR, RX, RO, SC, W, K, L2, LP = 5.30, 10.74, 14.62, 17.86, 20.72, 26.52, 28.86, 31.20, 32.36, 33.05, 34.50, 36.62, 39.72, 47.92, 50.57   # joins, mirror lib/world.js J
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
BPM = 112
B = 60 / BPM
CH = [[53, 57, 60, 65], [50, 53, 57, 62], [50, 53, 58, 62], [52, 55, 60, 64]]   # F, Dm, Bb, C
ROOT = [41, 50, 46, 48]
MOTIF = [72, None, 77, 76, None, 72, None, 69, 72, None, 74, None, 72, None, None, None]  # 16 eighths: busy little paws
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

# ----------------------------------------------------------------- hamster-episode sounds (our own, all synthesised)
def patter(t0, t1, buf, rate=11.0, g=0.03, f=900, spd=None):
    """tiny paws on wheel rungs: soft, quick taps (rate = taps a second; spd(t) scales the rate)"""
    q = np.random.default_rng(int(t0 * 100) + 7)
    at = t0
    while at < t1:
        s = 1.0 if spd is None else spd(at)
        if s < 0.05:
            at += 0.05
            continue
        x = S(noiseband(0.022, f * 0.5, f * 2.2, 0.001, 0.02), tone(np.linspace(f * 0.42, f * 0.3, 4), 0.02) * env(int(0.02 * SR), 0.001, 0.015) * 0.5)
        place(buf, x, at + q.uniform(-0.008, 0.008), g * s * q.uniform(0.6, 1.0))
        at += 1.0 / (rate * max(s, 0.2))


def squeak(at, buf, g=0.012, f=760):
    """the wheel axle: a small, soft rubbery squeak (well below 5 kHz)"""
    d = 0.14
    place(buf, tone(f * (1 + 0.08 * np.sin(np.linspace(0, np.pi, 20))), d) * env(int(d * SR), 0.02, 0.07), at, g)


def whir(t0, t1, buf, g=0.012, f=180, spd=None):
    """the tiny generator: a light electric whine that follows the wheel's speed"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    s = np.ones(n) if spd is None else np.array([spd(t0 + x) for x in tt[::480]]).repeat(480)[:n]
    s = np.pad(s, (0, n - len(s)), mode="edge")
    ph = 2 * np.pi * np.cumsum(f * (0.6 + 0.4 * s)) / SR
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * s
    place(buf, x * env(n, 0.15, 0.2), t0, g)


def switch_on(at, buf, g=0.05, m=72):
    """an appliance clicks on: a dry click and a little hum that swells in"""
    click(at, buf, g)
    place(buf, S(tone(midi(m - 24) * np.array([1, 2.0]), 0.35) * env(int(0.35 * SR), 0.08, 0.2)), at + 0.02, g * 0.25)


def yawn(at, buf, d=0.8, g=0.035):
    """a tiny yawn (no voice): a soft rising-then-falling breathy glide"""
    n = int(d * SR)
    f = np.concatenate([np.linspace(420, 620, n // 2), np.linspace(620, 300, n - n // 2)])
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + fft_filter(rng.normal(0, 1, n), lo=300, hi=1500) * 0.25
    place(buf, x * env(n, 0.2, 0.35), at, g)


def zzz(at, buf, g=0.018):
    """a sleepy little snore: a low buzzy breath"""
    d = 0.7
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=120, hi=700) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * np.arange(n) / SR))
    place(buf, x * env(n, 0.25, 0.35), at, g)


def crackle(t0, t1, buf, g=0.03, dens=14):
    """a wood fire: a low breathy roar and soft random pops"""
    n = int((t1 - t0) * SR)
    place(buf, fft_filter(rng.normal(0, 1, n), lo=60, hi=500) * 0.35 * env(n, 0.3, 0.3), t0, g)
    q = np.random.default_rng(int(t0 * 10) + 3)
    for c in np.sort(q.uniform(t0, t1, int((t1 - t0) * dens))):
        place(buf, noiseband(0.012, 500, 3200, 0.0005, 0.011), c, g * q.uniform(0.4, 1.2))


def pour(t0, d, buf, g=0.05):
    """seeds pour out: a dry rushing hiss full of tiny grains"""
    n = int(d * SR)
    place(buf, fft_filter(rng.normal(0, 1, n), lo=500, hi=4200) * env(n, 0.08, d * 0.4) * 0.5, t0, g)
    q = np.random.default_rng(int(t0 * 10))
    for c in q.uniform(t0, t0 + d * 0.85, int(d * 120)):
        place(buf, noiseband(0.006, 1500, 4500, 0.0005, 0.005), c, g * q.uniform(0.2, 0.7))


def pop_in(at, buf, g=0.04, m=79):
    """a wheel pops into place: a soft bubbly bloop"""
    d = 0.09
    place(buf, tone(np.geomspace(midi(m - 12), midi(m), 10), d) * env(int(d * SR), 0.003, 0.06), at, g)


def gear_tick(t0, t1, buf, per=0.18, g=0.03):
    """the clockwork roasting jack: a soft, dry wooden tick-tock"""
    k, at = 0, t0
    while at < t1:
        place(buf, S(noiseband(0.018, 900 if k % 2 else 700, 2600, 0.001, 0.016), thump(160, 40, 60) * 0.15), at, g)
        at += per
        k += 1


# ================================================================= the story (video time IN .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
roomN = fft_filter(rng.normal(0, 1, N), lo=120, hi=1400)       # circular: a seamless quiet room tone at the loop
roomN /= np.abs(roomN).max()

# the wheel runs: frame 1 (and the loop) to the slow-down, then again from "Still genius." until the side-eye
def ham_speed(tt):
    if tt < 21.6:
        return 1.0
    if tt < 23.2:
        x = (tt - 21.6) / 1.6
        return 1 - x * x * (3 - 2 * x)
    if 47.92 <= tt < 49.9:
        return 1.0
    if 49.9 <= tt < 50.15:
        x = (tt - 49.9) / 0.25
        return 1 - x * x * (3 - 2 * x)
    return 0.0

# the wheel is heard close up in the living room and the x-ray; under the crane it thins out into the crowd
patter(IN, 10.74, sfx, 11, 0.03, 900, ham_speed)
patter(10.74, 14.62, sfx, 11, 0.018, 900, ham_speed)                      # inside the generator: muffled
patter(14.62, 23.3, sfx, 11, 0.02, 900, ham_speed)
for c in np.arange(IN + 0.3, 21.6, 0.85):
    squeak(c, sfx, 0.008)
whir(IN, 23.3, sfx, 0.006, 180, ham_speed)
patter(47.92, 50.2, sfx, 11, 0.028, 900, ham_speed)
for c in np.arange(48.1, 49.9, 0.85):
    squeak(c, sfx, 0.008)
whir(47.92, 50.3, sfx, 0.006, 180, ham_speed)

# ---- IN. the wheel up close: hamsters run all night; free electricity; it works, the light's on
music += groove(IN + 0.05, XR - 0.1, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(IN, XR, 0.08)
place(sfx, whoosh(0.5, 0.5, 300, 2600), IN - 0.3, 0.24)                              # whip to the wheel
place(music, chord(DMm + [74], 1.2, 0.5), 6.16, 0.24)                                 # all night
tagpop(6.3, sfx, 77)                                                                  # UP TO ~9 KM A NIGHT
place(music, chord(BBM + [77], 1.4, 0.56), 7.08, 0.28)                                # free electricity
zap(7.1, sfx, 0.04)
place(music, chord(CM + [76, 79], 1.6, 0.6), 8.79, 0.32)                              # it works!
place(sfx, ding(84, 0.7, 1.0), 8.8, 0.05)                                             # the LED lights
place(sfx, blip(84, 0.06), 10.05, 0.035)                                              # the light's on (one tiny light)
place(sfx, whoosh(0.5, 0.55, 300, 2600), XR - 0.3, 0.26)                              # whip to the x-ray

# ---- XR. problem one: less than one watt (the x-ray: magnet spinning between coils)
place(music, chord(DMm, 1.6, 0.5), 10.98, 0.26)                                       # problem one (deadpan)
music += pad(11.2, PM - 0.1, 0.9, transpose=-12) * win(11.2, PM, 0.3)
place(sfx, whoosh(0.5, 0.5, 300, 2200), 11.3, 0.12)                                   # the case turns see-through
zap(11.6, sfx, 0.03)
place(sfx, S(thump(70, 40, 14) * 0.6), 12.41, 0.1)                                    # LESS
tagpop(12.6, sfx, 72)
place(sfx, S(thump(60, 30, 12) * 0.7), 13.87, 0.12)                                   # watt (the LED flickers)
for c in np.arange(13.9, 14.4, 0.07):
    zap(c, sfx, 0.012)
place(music, chord(GMm + [70], 1.4, 0.5), 13.87, 0.26)
tagpop(14.0, sfx, 74)                                                                 # 1 HAMSTER = 0.5 W
place(sfx, whoosh(0.5, 0.55, 300, 2600), PM - 0.3, 0.26)                              # whip to the panel

# ---- PM. my house uses twelve hundred: the appliances switch on, the HOUSE bar climbs
for c, m in [(15.45, 67), (15.75, 69), (16.05, 72), (16.2, 64), (16.55, 60)]:
    switch_on(c, sfx, 0.05, m)                                                        # TV, lamp, pendant, fridge, oven
glide(15.8, sfx, 220, 880, 1.6, 0.03)                                                 # the HOUSE bar climbs
run([65, 69, 72, 77], 15.88, 0.3, 0.45, 0.13, music)                                  # twelve hundred
tagpop(16.2, sfx, 79)                                                                 # AVERAGE HOME = 1,200 W
place(music, chord(BBM + [74, 77], 1.6, 0.6), 17.42, 0.32)                            # nonstop
place(sfx, S(thump(80, 40, 18) * 0.7), 17.42, 0.1)
place(sfx, whoosh(0.5, 0.55, 300, 2600), CR - 0.3, 0.26)                              # whip to my face

# ---- CR. so I just need... a few thousand hamsters (the crane, the crowd pops up in a wave)
place(music, piano(77, 1.0, 0.45), 18.6, 0.16)                                        # need...
q = np.random.default_rng(5)
for i in range(26):
    pop_in(19.45 + i * 0.045 + q.uniform(0, 0.02), sfx, 0.022, 79 + (i % 5) * 2)      # the wave of wheels
patter(19.5, 21.4, sfx, 40, 0.008, 1100)                                              # hundreds of tiny paws
place(music, chord(FM + [77, 81], 1.8, 0.64), 19.66, 0.34)                            # a few thousand!
tagpop(20.2, sfx, 81)                                                                 # ~2,400 HAMSTERS
place(sfx, whoosh(0.5, 0.55, 300, 2600), P2 - 0.3, 0.26)                              # whip down into the hamster

# ---- P2. problem two: don't run nonstop; the yawn; the time-lapse; everyone asleep
place(music, chord(DMm, 1.6, 0.5), 20.78, 0.26)                                       # problem two
place(sfx, S(thump(70, 40, 14) * 0.5), 21.14, 0.08)
squeak(21.9, sfx, 0.012, 700)
squeak(22.6, sfx, 0.012, 620)                                                         # the wheel creaks to a stop
yawn(22.38, sfx, 0.8, 0.04)                                                           # the yawn
place(music, chord(GMm + [70], 1.4, 0.5), 23.01, 0.24)                                # nonstop (no)
music += swell(24.4, 26.1, [53, 60, 65, 69, 72], 0.04)                                # the time-lapse: night to day
place(sfx, whoosh(1.4, 0.6, 200, 1500), 24.5, 0.08)
place(sfx, sparkle(0.6, 84), 25.2, 0.03)                                              # sunrise
for c, m in [(25.6, 64), (25.7, 67), (25.8, 60)]:
    place(sfx, S(tone(np.geomspace(midi(m - 12), midi(m - 24), 10), 0.3) * env(int(0.3 * SR), 0.01, 0.2)), c, 0.02)   # everything powers down
for c in [25.65, 26.0, 26.3]:
    zzz(c, sfx, 0.016)                                                                # Zzz
place(music, chord(BBM + [74], 1.6, 0.5), 25.61, 0.26)                                # sleep all day
tagpop(25.9, sfx, 74)
place(sfx, whoosh(0.5, 0.55, 300, 2600), X - 0.3, 0.26)                               # whip outside

# ---- X. outside: make that fifteen thousand (the roof bulges, wheels spill, the chimney pops)
music += groove(X + 0.05, FD - 0.1, "stacc", 0.85, drums=True, mel=False, step=0.5, k0=8) * win(X, FD, 0.08)
creak(27.2, sfx, 0.55, 0.06)                                                          # the roof bulges
place(sfx, S(thump(55, 30, 10) * 0.8), 27.23, 0.12)
place(music, chord(DMm + [74, 77], 1.6, 0.6), 27.23, 0.32)                            # fifteen
tagpop(27.5, sfx, 77)                                                                 # ~15,000 (ROUGH ESTIMATE)
for i, c in enumerate([27.6, 27.75, 27.9, 28.05]):
    place(sfx, S(thump(140, 60, 30) * 0.4, noiseband(0.05, 300, 1500, 0.002, 0.04) * 0.3), c, 0.04)   # wheels bounce out of the door
poof(28.29, sfx, 0.12)                                                                # the chimney pops
place(sfx, thump(100, 60, 20), 28.29, 0.1)
place(sfx, whoosh(0.5, 0.55, 300, 2600), FD - 0.3, 0.26)                              # whip to the eating hamster

# ---- FD. each one eats a spoonful a day (the cheeks)
for i, c in enumerate(np.arange(29.0, 30.7, 0.16)):
    place(sfx, noiseband(0.03, 800, 3000, 0.002, 0.025), c, 0.02 + 0.004 * (i % 2))   # nibble nibble
place(sfx, S(tone(np.geomspace(300, 700, 12), 0.6) * env(int(0.6 * SR), 0.05, 0.25)), 29.7, 0.03)   # the cheeks swell
place(music, chord(FM + [77], 1.4, 0.5), 29.92, 0.26)                                 # spoonful
tagpop(30.1, sfx, 79)                                                                 # ~10 g A DAY
place(sfx, blip(81, 0.06), 30.8, 0.03)
place(sfx, whoosh(0.5, 0.55, 300, 2600), TR - 0.3, 0.26)                              # whip to the driveway

# ---- TR / RX / RO. a hundred and fifty kilos, every day
clank(31.3, sfx, 0.05)                                                                # the truck bed tips
pour(31.45, 1.0, sfx, 0.06)                                                           # the seeds pour
place(sfx, rumble(0.9, 40, 200) * env(int(0.9 * SR), 0.1, 0.4), 31.55, 0.06)
place(music, chord(BBM + [74, 77], 1.6, 0.6), 32.15, 0.32)                            # fifty kilos
tagpop(32.2, sfx, 79)                                                                 # 150 kg
place(sfx, whoosh(0.3, 0.45, 400, 3000), RX - 0.2, 0.18)                              # whip to my face
place(music, chord(DBM, 1.8, 0.66), 32.4, 0.36)                                       # THE reaction (the flat six: oh no)
place(sfx, S(thump(90, 50, 18) * 0.8), 32.4, 0.1)
for c in [32.6, 32.8]:
    drip(c, sfx, 0.025)                                                               # sweat drops
place(sfx, whoosh(0.4, 0.5, 300, 2600), RO - 0.25, 0.2)                               # whip wide
clank(33.1, sfx, 0.05)                                                                # it tips again
pour(33.2, 1.1, sfx, 0.06)
place(music, chord(DMm + [74], 1.4, 0.56), 33.75, 0.28)                               # every day
place(sfx, S(thump(55, 30, 10) * 0.6), 33.75, 0.1)
place(sfx, whoosh(0.5, 0.55, 300, 2600), SC - 0.3, 0.26)                              # whip to the scale

# ---- SC. the food costs more than the electricity (the scale slams down)
creak(34.9, sfx, 0.35, 0.04)
place(sfx, S(thump(48, 30, 8), noiseband(0.08, 200, 1200, 0.003, 0.07) * 0.4), 35.3, 0.2)   # FOOD slams down
clank(35.32, sfx, 0.06)
glide(35.35, sfx, 500, 1400, 0.45, 0.03)                                              # the POWER bulb flies up
place(music, chord(CM + [76, 79], 1.6, 0.6), 35.45, 0.32)                             # more
tagpop(35.7, sfx, 79)                                                                 # FOOD BILL >> POWER BILL (estimates)
place(sfx, whoosh(0.5, 0.55, 300, 2600), W - 0.3, 0.26)                               # whip to the fireplace

# ---- W. "Wait." what if the animal was bigger? (into the fire)
crackle(W, K + 0.1, sfx, 0.025)
place(sfx, ding(84, 1.1, 1.0), 36.68, 0.08)                                           # wait (the idea)
place(music, piano(77, 1.4, 0.45), 36.68, 0.18)
place(music, chord(BBM + [74], 1.4, 0.5), 37.63, 0.26)                                # the animal...
place(music, chord(CM + [76, 79], 1.6, 0.56), 38.35, 0.3)                             # ...bigger? (hanging)
place(sfx, whoosh(1.2, 0.7, 150, 1500) * 1.0, K - 0.9, 0.16)                          # push into the flames
place(sfx, rumble(1.0, 40, 220) * env(int(SR), 0.6, 0.3), K - 0.8, 0.05)

# ---- K. the 1700s: turnspit dogs (sepia, a slow music box, the fire, the dog in the wall wheel)
music += groove(K + 0.15, L2 - 0.15, "music_box", 0.9, drums=False, mel=True, step=1.0, k0=8) * win(K, L2, 0.1)
crackle(K - 0.1, L2, sfx, 0.03)
sfx += roomN * 0.005 * win(K, L2, 0.2)                                                # a quiet old room
def dog_speed(tt):
    return 1.0 if tt < 46.62 else 0.0
patter(K + 0.2, 46.62, sfx, 6.5, 0.04, 380, dog_speed)                                # the dog's paws on the slats
for c in np.arange(K + 0.5, 46.6, 1.3):
    creak(c, sfx, 0.3, 0.015)                                                         # the big wooden wheel turns
place(music, chord(DMm + [74, 77], 1.6, 0.56), 39.13, 0.3)                            # plot twist
place(sfx, S(thump(70, 40, 14) * 0.5), 39.13, 0.08)
place(music, chord(BBM + [74], 1.4, 0.5), 41.76, 0.26)                                # dogs
tagpop(42.0, sfx, 77)                                                                 # TURNSPIT DOG, 1500s-1800s
place(sfx, ding(77, 0.9, 1.0), 43.06, 0.04)
place(music, chord(FM + [77], 1.4, 0.5), 44.96, 0.26)                                 # turning the roast
pop_in(46.29, sfx, 0.06, 74)                                                          # the jack pops in
place(sfx, thump(110, 50, 24), 46.29, 0.07)
gear_tick(46.4, L2 - 0.1, sfx, 0.18, 0.03)                                            # clockwork takes the job
place(music, chord(GMm + [70, 74], 1.4, 0.5), 46.29, 0.26)                            # a gadget
place(sfx, S(thump(160, 60, 30) * 0.4), 46.75, 0.05)                                  # the dog hops out
place(sfx, S(thump(140, 60, 30) * 0.3), 47.05, 0.04)
place(music, chord(BBM + [77, 81], 1.6, 0.56), 47.57, 0.3)                            # relatable
zzz(47.5, sfx, 0.012)
place(sfx, whoosh(0.7, 0.8, 400, 3000), L2 - 0.6, 0.3)                                # into the white flash

# ---- L2. back home at night: still genius; so tomorrow... (the side-eye)
music += groove(L2 + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(L2, LP, 0.08)
crackle(L2, LP + 0.3, sfx, 0.012)
place(music, chord(FM + [77, 81], 1.6, 0.62), 48.34, 0.34)                            # still genius
place(sfx, ding(84, 0.8, 1.0), 48.36, 0.06)
place(sfx, blip(79, 0.06), 49.54, 0.03)                                               # so tomorrow...
squeak(49.95, sfx, 0.016, 620)                                                        # the wheel stops; the side-eye
place(sfx, blip(72, 0.05), 50.2, 0.03)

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
lmus += swell(E(LP), U(0.0), [53, 60, 65, 69], 0.03)                                # the push into frame 1
# the hook: the whole house wired to one hamster, "Genius."
patter(U(0.0), U(J1), lsfx, 11, 0.026, 900)
for c in np.arange(0.3, J1, 0.85):
    squeak(U(c), lsfx, 0.008)
whir(U(0.0), U(J1), lsfx, 0.006, 180)
place(lmus, chord(FM + [77, 81], 2.0, 0.64), U(0.0), 0.34)                          # I'm powering my whole house...
place(lmus, chord(BBM + [77], 1.4, 0.56), U(3.06), 0.28)                            # ...with a hamster wheel
tagpop(U(3.2), lsfx, 79)
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(4.6), 0.15)                             # snap zoom
place(lmus, chord(CM + [76, 79], 1.6, 0.62), U(4.82), 0.34)                         # Genius.
place(lsfx, ding(84, 0.8, 1.0), U(4.84), 0.06)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.2 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the room tone (after the loop merge: it runs straight through the seam), only in the living room
living = 1 - win(X, FD, 0.15) - win(TR, W, 0.15) - win(K, L2, 0.2)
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
