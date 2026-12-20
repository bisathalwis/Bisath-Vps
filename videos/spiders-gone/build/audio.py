"""Music + SFX (numpy) mixed with your AI Studio narration, for "What If Every Spider Disappeared?" (55.71 s, loops).

The ending (the white flash into frame 1) and the hook (0 .. 7.66) are ONE continuous cue split across the end and the
start of the video, so the loop is seamless. Story cues are in video time.

Our own theme, carried over from episodes 18 and 21: a curious, slightly mischievous soft felt piano tune,
Am - F - C - G at 100 BPM. A colour per place: the evening hallway (a quiet house tone, the shoe, the empty board);
the garden path (crickets, a breeze, the web that is not there); the explainer studio (ticks, gold dings, pan pours,
a brass beam); the dew web (one high shimmer, the fly, the whole web ringing); the crop field (a sky of wings that
swells and never stops); the sunlit wall (warm air, small feet, the pounce); the buttons (a hover, no press).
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
rng = np.random.default_rng(1818)
t = np.arange(N) / SR
J = dict(A=7.66, B=10.93, C=16.41, D=20.33, E2=24.48, F=32.47, G=40.24, H=46.98, LP=55.54)   # joins, mirror lib/world.js J
LP = J["LP"]
J1 = J["A"]   # the first whip: the end of the loop cue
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
BPM = 100
B = 60 / BPM
CH = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]   # Am, F, C, G
ROOT = [45, 41, 48, 43]
MOTIF = [76, None, 72, None, 74, 76, None, 79, 77, None, 76, None, 72, None, 74, None]  # 16 eighths: a curious, tip-toe tune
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

# ================================================================= 7.66 .. 55.54 (0 .. 7.66 lives in the loop cue below)
# ---- G: down the garden path, past the corner where a web used to hang (7.66 .. 10.93)
whip(J["A"], sfx)
for i in range(5):
    cricket(7.9 + i * 0.62, sfx, 0.013)
music += pad(J["A"] + 0.1, J["B"] - 0.25, 0.6) * win(J["A"], J["B"], 0.18)
unpoof(9.25, sfx, 0.10)                                                                     # you walk through where it hung
place(music, piano(69, 1.2, 0.4), 9.3, 0.14)
place(sfx, whoosh(0.7, 0.8, 400, 3000), J["B"] - 0.6, 0.28)                                 # into the white flash

# ---- S: the grid of ~53,000 species, about 25 of them red (10.93 .. 16.41)
place(sfx, fft_filter(tone(41 * np.array([1, 1.004]), 2.4), hi=300) * env(int(2.4 * SR), 0.4, 0.5), J["B"], 0.04)
for i in range(16):
    tick(2200 - i * 40, 0.02)
    place(sfx, tick(2200 - i * 40, 0.02), 11.55 + i * 0.045, 0.012)                         # the grid settles into place
place(sfx, ding(86, 0.9, 1.0), 12.70, 0.055)                                                # one cell lights red
place(sfx, ding(90, 0.7, 1.0), 12.86, 0.030)
tagpop(13.60, sfx, 79)                                                                      # ABOUT 25 OF ~53,000
place(music, chord([48, 60, 64, 67, 72], 1.8, 0.5), 12.70, 0.24)
music += swell(14.2, J["C"] - 0.15, [45, 57, 60, 64], 0.024)

# ---- G: back at the porch, you shrug (16.41 .. 20.33)
whip(J["C"], sfx)
for i in range(4):
    cricket(16.9 + i * 0.75, sfx, 0.012)
place(music, chord([45, 57, 60, 64], 1.6, 0.45), 17.20, 0.20)                               # the shrug
tagpop(18.30, sfx, 76)                                                                      # SCARED OF NOTHING
place(sfx, noiseband(0.22, 180, 900, 0.02, 0.18), 19.30, 0.022)                             # your hands drop to your sides
music += pad(17.4, J["D"] - 0.2, 0.55) * win(17.3, J["D"], 0.15)

# ---- W: macro, the dew-beaded web (20.33 .. 24.48)   [a dark dip, so the sound drops with it]
place(sfx, S(thump(48, 30, 8)), J["D"], 0.09)                                               # into the dark dip
place(sfx, sparkle(1.2, 92), 20.95, 0.045)                                                  # the dew catches the light
place(sfx, sparkle(0.8, 88), 21.45, 0.028)
place(music, chord([50, 62, 66, 69], 2.0, 0.45), 20.80, 0.20)
place(sfx, buzz(0.9, 240, 1.0, seed=11, glide=300), 21.30, 0.030)                           # the fly comes in
place(sfx, S(noiseband(0.05, 700, 3000, 0.002, 0.04), thump(190, 60, 44) * 0.3), 22.00, 0.07)   # it hits the silk
bell(22.03, sfx, 5, 0.035)                                                                  # the whole web rings
place(sfx, buzz(1.4, 230, 1.0, seed=12, wob=14.0), 22.10, 0.022)                            # it struggles, then stops
tagpop(23.30, sfx, 72)                                                                      # 400-800 MILLION TONNES
place(music, chord([45, 57, 64, 69], 1.8, 0.5), 22.40, 0.24)

# ---- S: the weighing scales (24.48 .. 32.47)
whip(J["E2"], sfx)
tinypops(25.30, 27.30, 26, sfx, 0.016, seed=21)                                             # insects pour into the left pan
place(sfx, rustle(1.9, 1.0, 1.2, seed=22) * 0.0, 0)                                         # (rustle kept out: too hissy here)
for i in range(10):
    pop_(26.40 + i * 0.16, sfx, 67 + (i % 6) * 2, 0.013)                                    # people fill the right pan
tagpop(27.60, sfx, 76)                                                                      # EVERY HUMAN ALIVE: ~300 MT
music += groove(25.4, 28.6, "stacc", 0.7, drums=True, mel=True, step=0.5, k0=0) * win(25.3, 28.7, 0.1)
creak(28.80, sfx, 0.55, 0.06)                                                               # the beam gives
place(sfx, thump(58, 36, 10), 28.89, 0.14)                                                  # and tips
place(music, chord([45, 57, 60, 64, 69], 2.0, 0.6), 28.89, 0.28)
place(sfx, S(noiseband(0.22, 160, 900, 0.01, 0.18)), 29.80, 0.05)                           # the insect pan lands
tagpop(31.00, sfx, 79)                                                                      # MORE THAN ALL OF US
music += swell(29.6, J["F"] - 0.15, [45, 52, 57, 60], 0.030)

# ---- F: the crop field at dusk, and the sky fills (32.47 .. 40.24)
whip(J["F"], sfx)
sfx += wind(32.6, J["G"], 0.016, seed=31)                                                   # open air over the crop
place(sfx, buzz(2.6, 160, 1.0, seed=32, wob=3.0) * np.linspace(0.15, 1.0, int(2.6 * SR)), 33.20, 0.030)   # the first of them
place(sfx, buzz(4.2, 185, 1.0, seed=33, wob=2.2), 34.30, 0.055)                             # the sky fills and stays full
tagpop(35.40, sfx, 76)                                                                      # NOTHING ELSE EATS THEM
music += groove(33.0, 36.2, "stacc", 0.75, drums=True, mel=True, step=0.5, k0=4) * win(32.9, 36.3, 0.1)
place(sfx, whine(2.2, 300, 1.0, seed=34, glide=250), 37.10, 0.035)                          # down to the one on the leaf
place(sfx, noiseband(0.16, 240, 1100, 0.01, 0.13), 38.40, 0.022)                            # it turns its head
tagpop(39.30, sfx, 79)                                                                      # THE ONE YOU HATE MOST
place(music, chord([45, 53, 57, 60], 1.8, 0.5), 37.30, 0.22)
place(sfx, whoosh(0.7, 0.8, 400, 3000), J["G"] - 0.6, 0.28)                                 # into the white flash

# ---- A: the sunlit wall by the lake (40.24 .. 46.98)
sfx += fft_filter(rng.normal(0, 1, N), lo=70, hi=380) * 0.010 * win(J["G"], J["H"], 0.14)   # warm still air off the water
for i in range(6):
    place(sfx, tick(900 + i * 60, 0.016), 41.05 + i * 0.085, 0.009)                         # eight small feet
music += pad(J["G"] + 0.1, 43.6, 0.6) * win(J["G"], 43.8, 0.14)
place(sfx, sparkle(0.7, 92), 42.35, 0.030)                                                  # the light finds its eyes
tagpop(43.20, sfx, 79)                                                                      # EVARCHA CULICIVORA
place(music, chord([48, 60, 64, 67, 72], 1.8, 0.5), 42.30, 0.22)
place(sfx, blip(76, 0.08), 44.70, 0.020)                                                    # the flat one
place(sfx, blip(81, 0.08), 45.40, 0.024)                                                    # the angled one
tagpop(44.90, sfx, 76)                                                                      # IT PICKS THE ANGLED ONES
place(sfx, whoosh(0.28, 0.5, 220, 1300), 45.72, 0.10)                                       # the crouch winds up
place(sfx, S(whoosh(0.16, 0.7, 500, 3200), thump(150, 70, 50) * 0.35), 46.00, 0.13)         # the pounce
music += swell(45.6, J["H"] - 0.1, [45, 57, 60, 64], 0.026)
place(sfx, whoosh(0.6, 0.85, 400, 3000), J["H"] - 0.5, 0.26)                                # into the white flash

# ---- H: the hallway again, the shoe goes down, the button (46.98 .. 55.54)
sfx += fft_filter(rng.normal(0, 1, N), lo=60, hi=300) * 0.008 * win(J["H"], DUR + 1, 0.2)   # the quiet house
place(sfx, noiseband(0.35, 150, 800, 0.03, 0.26), 47.80, 0.024)                             # your arm comes down
place(sfx, S(noiseband(0.07, 200, 1200, 0.003, 0.06), thump(90, 50, 30) * 0.3), 48.60, 0.075)   # the shoe on the runner
place(music, chord([50, 57, 62, 66], 1.6, 0.45), 48.60, 0.20)
place(sfx, noiseband(0.3, 120, 700, 0.02, 0.24), 49.45, 0.016)                              # you look at the empty board
poof(50.18, sfx, 0.16)                                                                      # the button arrives
place(sfx, ding(79, 0.8, 1.0), 50.22, 0.045)
music += groove(50.4, 53.6, "stacc", 0.75, drums=True, mel=True, step=0.5, k0=8) * win(50.3, 53.7, 0.1)
place(sfx, noiseband(0.4, 180, 900, 0.04, 0.3), 51.40, 0.020)                               # your thumb comes in
clock(52.60, 54.10, sfx, 0.024, 0.28)                                                       # it hovers, and waits
tagpop(53.60, sfx, 79)                                                                      # LIKE = STILL PRESS IT
tagpop(54.00, sfx, 72)                                                                      # COMMENT NO = LEAVE THEM
place(sfx, S(tone(np.geomspace(120, 300, int(1.1 * SR)), 1.1) * env(int(1.1 * SR), 0.5, 0.5)), 54.10, 0.028)   # the dome warms up
place(music, chord([45, 57, 60, 64, 69], 1.8, 0.55), 54.20, 0.26)
place(sfx, whoosh(0.6, 0.85, 400, 3000), J["LP"] - 0.5, 0.26)                               # into the white flash

# ================================================================= the loop cue: the flash + the hook (frame 1 .. the first whip)
C0 = J["LP"] - DUR
U = lambda c: c - C0
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
lsfx += fft_filter(np.random.default_rng(41).normal(0, 1, N), lo=60, hi=300) * 0.008        # the same quiet house through the seam
place(lmus, chord([45, 57, 60, 64], 1.6, 0.5), U(0.02), 0.22)                               # frame 1
place(lsfx, whoosh(0.5, 0.7, 350, 2600), U(0.72), 0.16)                                     # the shoe swings
place(lsfx, blip(67, 0.07), U(1.05), 0.016)                                                 # it is already gone
place(lsfx, S(noiseband(0.06, 500, 2600, 0.002, 0.05), thump(120, 70, 46) * 0.4), U(1.28), 0.17)   # the shoe on bare board
place(lsfx, whoosh(0.35, 0.5, 300, 2000), U(1.92), 0.10)                                    # it lifts away
place(lsfx, sparkle(0.9, 90), U(2.90), 0.030)                                               # the three window webs dissolve
place(lmus, piano(72, 1.2, 0.42), U(3.60), 0.16)                                            # you turn to camera
tagpop(U(4.40), lsfx, 76)                                                                   # NO MORE WEBS
place(lmus, piano(68, 1.4, 0.40), U(5.40), 0.15)                                            # the grin dies
place(lmus, chord([45, 52, 57, 60], 1.8, 0.45), U(6.60), 0.20)                              # you look at the shoe
lmus += pad(U(2.2), U(7.5), 0.55) * win(U(2.1), U(7.6), 0.3)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = min(int(0.15 * SR), iU); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0
    buf[N - iU:] += loop[: iU]
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)

# ---- room tone: a soft breeze over the garden path only
garden = np.clip(win(J["A"], J["B"], 0.2) + win(J["C"], J["D"], 0.2), 0, 1)
sfx += wind(-1, DUR + 1, 0.012, seed=13) * garden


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
