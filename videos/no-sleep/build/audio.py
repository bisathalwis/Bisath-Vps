"""Music + SFX (numpy) mixed with your AI Studio narration, for "What If I Stopped Sleeping to Get More Done?" (43.16 s, loops).

The ending (the whip into frame 1) and the hook (0 .. 7.45) are ONE continuous cue split across the end and the
start of the video, so the loop is seamless. Story cues are in video time.

Our own theme (new for this episode): a wide-awake lullaby, F - Dm - Bb - C at 96 BPM on a soft felt piano.
A colour per world: your room at night (crickets, the lamp click, the bed slide); the morning ruler drop in slow-mo;
the brain office (switchboard beeps, the worker nodding off); the microsleep blinks; day two (steps, a puzzled phrase);
the cabinet, the grey SAVE click and the papers in the gust; day three (a slightly-off music box, THE reaction);
the science fair (ribbon, trophy pop); the cleaning crew (brooms, lights dim); back at the desk, smug.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
Clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted.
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
rng = np.random.default_rng(1010)
t = np.arange(N) / SR
R, B1, M, DR, B2, W, F, B3, E, LP = 11.68, 16.59, 19.0, 21.24, 24.07, 28.13, 32.99, 38.17, 41.06, 42.95   # joins, mirror lib/world.js J
J1 = 7.45   # the first whip: the end of the loop cue
LOUD = {"n0": 1.5, "n10": 1.0}   # dB: the hook is the loudest line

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
BPM = 96
B = 60 / BPM
CH = [[53, 57, 60, 65], [50, 53, 57, 62], [46, 50, 53, 58], [48, 52, 55, 60]]   # F, Dm, Bb, C
ROOT = [41, 38, 46, 48]
MOTIF = [72, None, 69, None, 72, 74, None, 72, 70, None, None, 69, 67, None, 69, None]  # 16 eighths: a wide-awake lullaby, a bit too quick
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


# ================================================================= the story (video time J1 .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
FM = [41, 53, 57, 60, 65]
CM = [48, 55, 60, 64, 67]
GMj = [43, 55, 59, 62, 67, 71]


def clink(at, buf, g=0.03):
    """a sugar cube lands: a tiny dry tap"""
    place(buf, S(noiseband(0.03, 900, 3200, 0.001, 0.025), thump(420, 120, 70) * 0.3), at, g)


def candrop(at, buf, g=0.16):
    """a big can lands: an aluminium thud + a small bounce"""
    place(buf, S(thump(80, 60, 14), noiseband(0.06, 400, 2200, 0.001, 0.05) * 0.4), at, g)
    place(buf, thump(110, 40, 30), at + 0.12, g * 0.35)


def fizz(at, buf, d=1.0, g=0.05):
    """carbonation: lots of tiny soft pops (kept below 4.5 kHz)"""
    q = np.random.default_rng(int(at * 100))
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 90)):
        i = q.integers(0, len(x) - 300)
        x[i: i + 300] += tone(q.uniform(1800, 3800), 300 / SR) * np.exp(-np.linspace(0, 8, 300)) * q.uniform(0.3, 1)
    place(buf, fft_filter(x, hi=4500) * env(len(x), 0.05, d * 0.5), at, g)


# ---- J1 .. R. night one: the window, the moon, the list, the fist
whip(J1, sfx)
music += groove(J1 + 0.05, R - 0.05, "stacc", 0.8, drums=True, mel=True, step=0.5, k0=0) * win(J1, R, 0.08)
place(music, chord([41, 53, 57, 60, 65], 1.4, 0.5), 7.51, 0.26)                      # Night one (+ chip)
tagpop(7.53, sfx, 76)
for at in (8.0, 8.35, 8.7):
    cricket(at, sfx, 0.02)                                                           # night outside
whip(9.0, sfx, 0.2)
place(sfx, S(thump(260, 90, 45) * 0.3, noiseband(0.04, 600, 2400, 0.001, 0.03) * 0.5), 8.96, 0.05)   # coffee: a mug clunk
place(sfx, noiseband(0.35, 700, 3000, 0.02, 0.25), 9.49, 0.03)                       # the list: a pen scribble
whip(10.05, sfx, 0.2)
place(music, chord([46, 58, 62, 65, 70], 1.6, 0.6), 10.56, 0.32)                     # unstoppable (fist up)
place(sfx, thump(85, 45, 16), 10.56, 0.08)

# ---- R. next morning: the ruler drop in slow-mo
whip(R, sfx)
for i in range(3):
    bird(11.75 + i * 0.22, sfx, 0.012)                                               # morning birds
tagpop(11.72, sfx, 79)                                                               # NEXT MORNING chip
place(music, chord([48, 60, 64, 67], 1.2, 0.45), 11.7, 0.2)
place(sfx, noiseband(1.3, 150, 900, 0.3, 0.4), 12.55, 0.04)                          # slow-mo air
place(sfx, tone(np.geomspace(500, 160, int(1.3 * SR)), 1.3) * env(int(1.3 * SR), 0.05, 0.4), 12.6, 0.03)   # the world slows down
place(sfx, S(thump(160, 70, 26), noiseband(0.05, 500, 2400, 0.001, 0.04) * 0.5), 13.91, 0.16)   # the ruler hits the floor
place(sfx, thump(130, 40, 34), 14.12, 0.05)                                          # ...and tips over
whip(14.25, sfx, 0.18)
place(sfx, noiseband(0.08, 300, 1500, 0.002, 0.06), 14.2, 0.05)                      # the hand closes on air
place(music, chord([45, 57, 60, 64], 1.4, 0.5), 14.39, 0.26)                         # Like I'm...
tagpop(14.41, sfx, 72)                                                               # REACTIONS meter
place(sfx, tone(np.geomspace(700, 230, int(1.0 * SR)), 1.0) * env(int(1.0 * SR), 0.03, 0.4), 14.6, 0.035)   # the meter drops
place(music, chord([41, 53, 56, 60, 65], 1.6, 0.55), 15.99, 0.3)                     # ...the limit (+ 0.10 % tag)
tagpop(16.0, sfx, 70)

# ---- B1. inside your head: the switchboard worker nods off
whip(B1, sfx)
music += pad(B1 + 0.05, M - 0.2, 0.8, transpose=-12) * win(B1, M - 0.2, 0.15)
place(sfx, noiseband(M - B1, 80, 400, 0.2, 0.3), B1, 0.02)                           # the brain office hum
for i in range(5):
    beep(16.8 + i * 0.37, sfx, [81, 76, 79, 74, 77][i], 0.025)                       # switchboard LEDs
place(sfx, tone(np.geomspace(520, 200, int(0.7 * SR)), 0.7) * env(int(0.7 * SR), 0.05, 0.4), 17.66, 0.04)   # the worker's head nods
place(music, chord([43, 55, 58, 62], 1.2, 0.45), 18.0, 0.22)                         # without asking (ZZZ)

# ---- M. the microsleep: a dark blink, then back at the desk
place(sfx, whoosh(0.35, 0.7, 150, 900), M - 0.3, 0.12)                              # the lids drop
place(music, chord([38, 50, 53, 57], 2.0, 0.5), M + 0.02, 0.28)                      # Microsleeps. (+ tag)
tagpop(19.04, sfx, 70)
clock(19.68, 20.4, sfx, 0.028, 0.25)                                                 # a few seconds
place(sfx, whoosh(0.3, 0.6, 150, 900), 20.4, 0.09)                                   # the second blink
place(sfx, S(blip(84, 0.06), thump(240, 80, 40) * 0.2), 20.78, 0.05)                 # eyes open (ping)

# ---- DR. day two: the doorway
whip(DR, sfx)
music += groove(DR + 0.05, B2 - 0.05, "stacc", 0.7, drums=False, mel=True, step=0.5, k0=16) * win(DR, B2, 0.08)
tagpop(21.28, sfx, 76)                                                               # DAY 2 chip
for i in range(3):
    step(21.5 + i * 0.35, sfx, 0.05)
for i, m in enumerate([72, 74, 71]):
    place(music, piano(m, 0.6, 0.45), 22.42 + i * 0.36, 0.2)                         # why did I walk in here? (puzzled)

# ---- B2. the TODAY cabinet, the SAVE button, the papers
whip(B2, sfx)
music += pad(B2 + 0.05, W - 0.05, 0.7) * win(B2, W, 0.15)
place(sfx, noiseband(0.4, 120, 700, 0.05, 0.3), 24.2, 0.04)                          # the drawer slides
tagpop(25.17, sfx, 77)                                                               # memories tag
whip(26.2, sfx, 0.2)
click(26.47, sfx, 0.12)                                                              # No sleep: SAVE goes grey
drain(26.5, sfx, 0.5, 0.05)
place(music, chord([41, 53, 56, 60], 1.2, 0.5), 26.47, 0.24)
whip(27.45, sfx, 0.2)
for i in range(6):
    flap(27.45 + i * 0.09, sfx, 0.045)                                               # no saving: the papers blow away
place(sfx, noiseband(0.7, 300, 2400, 0.05, 0.5), 27.43, 0.05)                        # the gust

# ---- W. day three: the waving wallpaper, THE reaction
whip(W, sfx)
tagpop(28.17, sfx, 76)                                                               # DAY 3 chip
music += groove(28.3, 31.7, "music_box", 0.9, drums=False, mel=True, bass=False, step=0.5, k0=0, transpose=1) * win(28.3, 31.7, 0.1)   # a slightly-off music box
place(sfx, tone(np.geomspace(300, 600, int(0.5 * SR)), 0.5) * (0.6 + 0.4 * np.sin(np.linspace(0, 30, int(0.5 * SR)))) * env(int(0.5 * SR), 0.02, 0.3), 30.14, 0.03)   # waving (wobble)
tagpop(30.8, sfx, 72)                                                                # hallucinations tag
for i, m in enumerate([77, 74, 71, 67, 62]):
    place(music, piano(m, 0.7, 0.55), 31.6 + i * 0.07, 0.22)                         # THE reaction
place(sfx, thump(85, 45, 16), 31.6, 0.08)
place(music, chord([43, 55, 59, 62, 67], 1.8, 0.6), 31.87, 0.32)                     # ...Genius. (unsure)
place(sfx, whoosh(0.7, 0.8, 400, 3000), F - 0.6, 0.3)                                # into the white flash

# ---- F. the science fair: 264 hours, the ribbon, the trophy
music += swell(F, 33.8, [48, 60, 64, 67], 0.035)
place(music, chord([41, 53, 57, 60, 65, 72], 1.4, 0.5), 33.01, 0.26)                 # Twist:
tagpop(34.8, sfx, 79)                                                                # 264 h tag
music += groove(33.9, B3 - 0.05, "stacc", 0.75, drums=True, mel=False, step=0.5, k0=8) * win(33.9, B3, 0.08)
place(music, chord([48, 60, 64, 67, 72], 1.4, 0.55), 36.6, 0.28)                     # a teenager (the ribbon spins)
place(sfx, tone(np.geomspace(400, 900, int(0.4 * SR)), 0.4) * env(int(0.4 * SR), 0.02, 0.2), 36.6, 0.03)
whip(37.45, sfx, 0.2)
poof(37.51, sfx, 0.14)                                                               # the trophy pops
place(music, chord([43, 55, 59, 62, 67, 71], 1.2, 0.55), 37.51, 0.26)                # science fair

# ---- B3. the cleaning crew: sleep is maintenance
whip(B3, sfx)
music += pad(B3 + 0.05, E - 0.05, 0.75) * win(B3, E, 0.15)
for i in range(8):
    place(sfx, noiseband(0.22, 500, 2600, 0.04, 0.15), 38.4 + i * 0.32, 0.03)        # brooms sweeping
tagpop(38.56, sfx, 76)                                                               # brain waste tag (mice)
place(sfx, tone(np.geomspace(1100, 300, int(0.8 * SR)), 0.8) * env(int(0.8 * SR), 0.05, 0.5), 39.95, 0.025)  # the lights dim
place(music, chord([48, 55, 60, 64, 67], 1.8, 0.55), 40.44, 0.3)                     # maintenance

# ---- E. back at the desk at night: still genius
whip(E, sfx)
music += groove(E + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=8) * win(E, LP, 0.08)
place(music, chord([46, 58, 62, 65, 70], 1.6, 0.6), 41.51, 0.32)                     # Still genius.
place(sfx, ding(79, 0.8, 1.0), 41.55, 0.05)
place(music, piano(72, 0.5, 0.45), 42.32, 0.18)                                      # So tonight... (sly)
place(music, piano(77, 0.6, 0.45), 42.45, 0.18)

# ================================================================= the loop cue: the whip + the hook
C0 = LP - DUR
U = lambda c: c - C0
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # the whip into frame 1
lmus += swell(U(C0), U(0.0), [41, 53, 57, 60], 0.03)
lmus += np.roll(groove(0.0, J1 - 0.05, "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(0.0, J1, 0.06), int(round(U(0.0) * SR)))
place(lmus, chord([41, 53, 57, 60, 65, 69], 2.0, 0.62), U(0.0), 0.34)              # I'm never sleeping again
place(lsfx, S(noiseband(0.04, 800, 3000, 0.001, 0.03), thump(300, 100, 60) * 0.3), U(0.4), 0.08)   # the lamp clicks off
place(lsfx, noiseband(0.8, 120, 900, 0.1, 0.4), U(0.7), 0.06)                       # the bed slides away
place(lsfx, thump(70, 35, 12), U(1.5), 0.06)
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(2.85), 0.15)                            # snap zoom
place(lmus, chord([46, 58, 62, 65, 70, 74], 1.6, 0.62), U(3.0), 0.36)              # Genius.
place(lsfx, ding(79, 0.8, 1.0), U(3.02), 0.06)
tagpop(U(4.09), lsfx, 76)                                                            # the AWAKE dial
place(lsfx, tone(np.geomspace(300, 1000, int(2.6 * SR)), 2.6) * env(int(2.6 * SR), 0.05, 0.3), U(4.5), 0.025)   # 16 -> 24 hours
place(lmus, chord([48, 60, 64, 67, 72], 1.2, 0.58), U(6.31), 0.3)                  # productive!
place(lsfx, blip(84, 0.08), U(7.1), 0.04)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.15 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0
    buf[N - iU:] += loop[: iU]
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)

# ---- the room bed at night (runs through the seam): a soft low room tone
room = np.clip(win(-1, R, 0.1) + win(E, DUR + 1, 0.1), 0, 1)
sfx += fft_filter(rng.normal(0, 1, N), lo=50, hi=180) * 0.018 * room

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
