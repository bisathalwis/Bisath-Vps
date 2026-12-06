"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Stood on the Moon Without a Suit?" (52.08 s, loops).

The ending (safe in the lander doorway, "check your suit", you walk out again; loop time c = -3.68 .. 0) and the hook
(you step onto the Moon, the timer, the coffee boils and freezes; c = 0 .. 9.40) are ONE continuous cue split across
the end and the start of the video, so the loop is seamless. Story cues are in video time.

Our own theme (new for this episode): a wide, floaty D - A/C# - Bm - G at 96 BPM on a soft felt piano, with a soft
ticking clock under every Moon scene (the 15-second timer). A new colour per world: the Moon = floaty pedalled
arpeggio, inside you = a heartbeat and a rippling flow, the night side = a sparse cold music box, the countdown =
the clock alone and three falling chords, the 1960s lab = a warm tiptoe staccato, the rescue = the theme, warm.
House sound rules (user): soft piano only, no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music low-passed at 4.5 kHz and ducked 70 % under the voice; SFX low-passed at 5 kHz; chimes an octave lower;
clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted:
the takes are placed at events.json and only levelled (the opening line sits 1.5 dB above the rest).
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
rng = np.random.default_rng(66)
t = np.arange(N) / SR
J1, J2, J3, J4, J5, J6, J7, J8 = 9.40, 12.70, 15.30, 17.75, 23.85, 30.65, 34.35, 48.40   # joins, mirror lib/world.js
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


# ----------------------------------------------------------------- music: our own cheeky theme on a soft piano
BPM = 96
B = 60 / BPM
CH = [[62, 66, 69, 74], [61, 64, 69, 73], [59, 62, 66, 71], [59, 62, 67, 71]]   # D, A/C#, Bm, G
ROOT = [38, 37, 35, 31]
MOTIF = [78, None, None, 76, 74, None, 69, None, 71, None, 74, None, 73, None, None, None]  # 16 eighths: a wide, floaty fall
_PIANO = {}
DM = [38, 50, 57, 62, 66]
AM = [45, 57, 61, 64, 69]
BM = [35, 47, 54, 59, 62]
GM = [43, 55, 62, 67, 71]
EM = [40, 52, 59, 64, 67]
FSM = [42, 54, 61, 66, 69]
DLOW = [26, 38, 45, 50, 54]
BLOW = [23, 35, 42, 47, 50]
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


# ================================================================= the story (video time J1 .. J8)
music = np.zeros(N)
sfx = np.zeros(N)
hum = fft_filter(rng.normal(0, 1, N), lo=90, hi=500)
hum /= np.abs(hum).max()
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
flowN = fft_filter(rng.normal(0, 1, N), lo=60, hi=400)
flowN /= np.abs(flowN).max()
space = fft_filter(rng.normal(0, 1, N), lo=60, hi=250)
space /= np.abs(space).max()

# ---- X. your blood vessel: a heartbeat and a rippling flow
sfx += flowN * 0.05 * win(J1, J2, 0.3)
heartbeat(J1 + 0.1, J2 - 0.1, sfx)
music += groove(J1 + 0.05, J2 - 0.05, "flow", 0.9, drums=False, mel=True, step=0.5, k0=0) * win(J1, J2, 0.1)
place(music, chord(BM + [71], 1.6, 0.56), 9.68, 0.3)                                 # blood?
place(sfx, whoosh(0.3, 0.5, 600, 3000), 10.62, 0.12)                                 # BOIL? crossed out
place(music, chord(GM + [74], 1.5, 0.56), 10.39, 0.28)                               # it won't boil
place(sfx, S(thump(60, 30, 9) * 0.5, whoosh(0.5, 0.4, 150, 900) * 0.6), 12.0, 0.2)  # the arrows squeeze
place(music, chord(AM + [73], 1.4, 0.58), 12.07, 0.3)                                # pressure
place(sfx, whoosh(0.7, 0.8, 400, 3000), J2 - 0.6, 0.32)                              # into the white flash

# ---- M. the hot ground: a sizzle, the thermometer climbs
sfx += space * 0.04 * win(J2, J3, 0.3)
clock(J2 + 0.1, J3 - 0.1, sfx)
music += groove(J2 + 0.05, J3 - 0.1, "stacc", 0.85, drums=True, mel=False, step=0.5, k0=8) * win(J2, J3, 0.08)
place(music, chord(GM + [71], 1.4, 0.56), 12.81, 0.28)                               # the ground?
sfx += noiseband(N / SR, 1800, 4800, 0.0, 0.0)[:N] * 0.012 * win(12.9, J3, 0.4)      # the dust sizzles
place(music, chord(AM + [76], 1.6, 0.6), 13.40, 0.32)                                # hotter!
place(sfx, tone(np.linspace(300, 900, 12), 0.9) * env(int(0.9 * SR), 0.05, 0.3), 13.4, 0.03)   # the thermometer climbs
run([62, 66, 69, 74, 78], 14.06, 0.09, 0.45, 0.14, music)                            # boiling water
place(sfx, whoosh(0.7, 0.75, 200, 1600), J3 - 0.6, 0.3)                              # into the dark dip

# ---- N. the night side: a sparse, cold music box; frost tinkles
sfx += air * 0.025 * win(J3, J4, 0.3)
music += groove(J3 + 0.05, J4 - 0.1, "music_box", 0.8, drums=False, mel=False, step=1.0, k0=16) * win(J3, J4, 0.1)
music += pad(J3 + 0.05, J4, 0.7, transpose=-12) * win(J3, J4, 0.3)
place(music, chord(BM, 1.6, 0.54), 15.42, 0.28)                                      # at night?
q = np.random.default_rng(7)
for i in range(10):
    tinkle(15.4 + i * 0.13 + q.uniform(0, 0.05), sfx, 0.03)                         # frost spreads
place(sfx, tone(np.linspace(700, 250, 12), 1.0) * env(int(1.0 * SR), 0.05, 0.4), 15.6, 0.03)   # the thermometer falls
place(music, chord(BLOW + [59], 1.8, 0.62), 16.06, 0.32)                             # minus
place(music, chord(EM + [67], 1.6, 0.58), 16.60, 0.32)                               # 130
place(sfx, whoosh(0.8, 0.8, 400, 3000), J4 - 0.7, 0.32)                              # into the white flash

# ---- M. you won't freeze; space is empty; heat leaks out slowly; rule one
sfx += space * 0.04 * win(J4, J5, 0.3)
clock(J4 + 0.1, J5 - 0.1, sfx)
music += groove(J4 + 0.05, 19.5, "stacc", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(J4, 19.55, 0.08)
place(music, chord(DM + [74], 1.4, 0.56), 17.87, 0.28)                               # but
place(sfx, whoosh(0.3, 0.5, 600, 3000), 18.64, 0.12)                                 # FREEZE? crossed out
place(music, chord(GM + [71], 1.4, 0.56), 18.61, 0.28)                               # freeze
music += swell(19.0, 19.6, [50, 57, 62, 66, 69], 0.03)
place(music, chord(DLOW + [57, 62, 66, 69], 2.4, 0.56), 19.59, 0.34)                 # space is empty (wide)
music += pad(19.6, 22.3, 0.8) * win(19.6, 22.3, 0.4)
for i, m in enumerate([81, 78, 76, 74, 71, 69]):
    place(music, piano(m, 1.4, 0.4), 20.66 + i * 0.3, 0.13)                          # heat leaks out... slowly
place(music, chord(AM + [76], 1.4, 0.6), 22.33, 0.32)                                # rule one
place(sfx, S(blip(76, 0.05), thump(260, 80, 40) * 0.2), 22.35, 0.06)
puff(23.17, sfx, 0.65, 0.1)                                                          # breathe out
place(music, chord(DM + [78], 1.2, 0.56), 23.17, 0.28)
place(sfx, whoosh(0.7, 0.8, 400, 3000), J5 - 0.6, 0.3)                               # into the white flash

# ---- X. your lungs: they swell, they tear, no air, O2 bubbles away
sfx += flowN * 0.04 * win(J5, J6, 0.3)
heartbeat(J5 + 0.1, 27.0, sfx, 84, 0.12)
heartbeat(27.0, J6 - 0.1, sfx, 64, 0.1)
music += swell(23.92, 25.55, [50, 57, 62, 66, 69, 74], 0.045)                        # hold your breath... (swelling)
sfx += swell(23.92, 25.55, [38, 45], 0.04)
place(sfx, noiseband(1.6, 200, 900, 0.3, 0.2), 23.95, 0.05)                          # the lungs fill
place(music, chord(BLOW + [59, 62], 1.6, 0.66), 25.60, 0.4)                          # tear!
place(sfx, S(thump(60, 50, 10) * 0.7, noiseband(0.25, 500, 3500, 0.002, 0.2) * 0.5), 25.6, 0.25)
place(sfx, noiseband(0.9, 200, 1200, 0.02, 0.8), 26.0, 0.06)                         # they empty
place(music, piano(35, 1.8, 0.55), 26.31, 0.26)                                      # the real problem?
place(music, chord(BLOW, 2.0, 0.6), 27.11, 0.32)                                     # no air.
music += groove(28.0, J6 - 0.1, "flow", 0.8, drums=False, mel=False, step=0.5, k0=16, transpose=-12) * win(27.95, J6, 0.1)
place(music, chord(GM + [74], 1.4, 0.56), 28.97, 0.28)                               # oxygen
q = np.random.default_rng(9)
for i in range(26):
    bubble(28.0 + i * 0.09 + q.uniform(0, 0.04), sfx, 0.014)                         # O2 bubbles away
place(music, chord(EM + [71], 1.4, 0.56), 30.27, 0.26)                               # blood
place(sfx, whoosh(0.7, 0.8, 400, 3000), J6 - 0.6, 0.3)                               # into the white flash

# ---- M. the countdown: the clock alone, three falling chords, lights out
sfx += space * 0.05 * win(J6, J7, 0.3)
clock(J6 + 0.1, 33.9, sfx, 0.06)
place(music, chord(DM + [74], 1.4, 0.56), 30.76, 0.3)                                # five
place(music, chord(AM + [69], 1.4, 0.54), 31.98, 0.27)                               # ten
place(music, chord(BM + [66], 1.6, 0.52), 32.85, 0.24)                               # fifteen
place(music, chord(BLOW, 2.0, 0.5), 33.74, 0.22)                                     # lights out
powerdown(33.8, sfx, 0.7, 0.18)
place(sfx, whoosh(0.6, 0.85, 150, 900), J7 - 0.55, 0.2)                              # into the dark

# ---- L. the 1960s lab: a warm tiptoe staccato; the leak; the air back in; he was fine
sfx += hum * 0.018 * win(J7, J8, 0.3)
music += groove(J7 + 0.05, 38.3, "stacc", 0.85, drums=False, mel=True, step=1.0, k0=0) * win(J7, 38.35, 0.08)
place(music, chord(DM + [69], 1.4, 0.56), 34.5, 0.26)                                # and we know
place(music, chord(GM + [74, 79], 1.6, 0.6), 35.62, 0.32)                            # it happened!
place(music, chord(EM + [71], 1.3, 0.54), 36.48, 0.26)                               # in the 60s
place(music, chord(AM + [73], 1.3, 0.56), 37.58, 0.26)                               # a spacesuit
place(sfx, S(thump(80, 40, 18) * 0.5, noiseband(0.08, 600, 3000, 0.002, 0.06) * 0.4), 38.34, 0.18)   # the hose pops
hiss(38.36, sfx, 2.6, 0.07)                                                          # the air hisses out
place(music, chord(BLOW + [59, 62], 1.8, 0.64), 38.34, 0.36)                         # leak
music += pad(38.6, 43.3, 0.7, transpose=-12) * win(38.6, 43.3, 0.3)
place(music, chord(BM + [66], 1.6, 0.56), 40.14, 0.28)                               # vacuum chamber
clock(40.94, 43.3, sfx, 0.03, 0.5)                                                   # he stays awake...
place(music, chord(GM + [71], 1.4, 0.56), 42.06, 0.28)                               # 15 seconds
music += groove(43.3, 46.45, "music_box", 0.8, drums=False, mel=True, step=1.0, k0=8) * win(43.3, 46.5, 0.1)
place(music, chord(EM + [67], 1.4, 0.54), 43.49, 0.26)                               # his last memory
q = np.random.default_rng(13)
for i in range(16):
    bubble(45.87 + i * 0.05 + q.uniform(0, 0.03), sfx, 0.016)                        # bubbling
clank(46.55, sfx, 0.12)                                                              # the lever
place(sfx, whoosh(1.0, 0.3, 200, 2000), 46.6, 0.22)                                  # the air rushes back in
music += swell(46.54, 47.2, [50, 57, 62, 66], 0.03)
place(music, chord(AM + [73, 76], 1.4, 0.58), 46.88, 0.3)                            # air back in
music += groove(47.2, J8 - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(47.15, J8, 0.08)
place(music, chord(DM + [74, 78], 1.8, 0.64), 48.0, 0.36)                            # he was fine!
place(sfx, whoosh(0.7, 0.8, 400, 3000), J8 - 0.6, 0.3)                               # into the white flash

# ================================================================= the loop cue: the doorway + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = J8 - DUR                                  # -3.68: the ending starts at the white flash
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
# the end: safe in the doorway; check your suit; you walk out again
lsfx += space * 0.04 * win(U(C0), U(J1), 0.3)
lmus += groove(E(J8) + 0.05, E(51.4), "piano", 0.85, drums=True, mel=True, step=0.5, k0=8) * win(E(J8), E(51.45), 0.1)
place(lmus, chord(GM + [74], 1.4, 0.58), E(48.47), 0.3)                              # so...
place(lmus, chord(EM + [71], 1.4, 0.56), E(49.17), 0.26)                             # step outside
place(lmus, chord(AM + [73], 1.3, 0.56), E(50.12), 0.28)                             # check
place(lmus, chord(FSM + [73], 1.3, 0.56), E(50.52), 0.28)                            # your suit
for c in [-1.45, -0.95, -0.45]:
    place(lsfx, S(thump(180, 40, 45) * 0.5, noiseband(0.05, 400, 1600, 0.002, 0.04) * 0.3), U(c), 0.045)   # steps on the porch
lmus += swell(E(51.53), U(0.0), [50, 57, 62, 66, 69], 0.035)                         # because...
# the hook: down the steps onto the Moon; the timer; the coffee
place(lmus, chord(DLOW + [57, 62, 66, 69, 74], 2.6, 0.66), U(0.0), 0.36)            # You just stepped onto the Moon!
lmus += pad(U(0.0), U(5.2), 0.9) * win(U(0.0), U(5.25), 0.3)
lmus += groove(U(0.05), U(J1 - 0.05), "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(U(0.0), U(J1), 0.08)
for c, g in [(0.15, 0.05), (0.55, 0.05), (0.95, 0.05)]:
    place(lsfx, S(thump(180, 40, 45) * 0.5, noiseband(0.05, 400, 1600, 0.002, 0.04) * 0.3), U(c), g)   # metal steps
place(lsfx, S(thump(70, 30, 20) * 0.6, noiseband(0.25, 150, 900, 0.01, 0.2) * 0.5), U(1.32), 0.12)    # your foot in the dust
place(lmus, chord(GM + [71, 74], 1.4, 0.6), U(1.32), 0.3)                            # Moon
place(lmus, chord(BLOW + [59, 62], 1.6, 0.62), U(2.08), 0.34)                        # NO spacesuit!
place(lmus, chord(AM + [73, 76], 1.6, 0.62), U(3.89), 0.36)                          # FIFTEEN seconds!
place(lsfx, S(thump(70, 40, 14) * 0.6), U(3.89), 0.18)                               # the timer pops
place(lsfx, ding(76, 0.8, 1.0), U(3.92), 0.1)
clock(U(4.1), U(J1 - 0.1), lsfx)                                                     # tick-tock
place(lsfx, whoosh(1.0, 0.5, 200, 1500), U(5.0), 0.22)                               # the swing across you
for i, c in enumerate([5.62, 5.85, 6.05]):
    place(lsfx, S(blip(76 + 3 * i, 0.05), thump(260, 80, 40) * 0.2), U(c), 0.06)     # BOIL? FREEZE? ???
place(lmus, chord(EM + [71], 1.3, 0.56), U(5.99), 0.28)                              # first?
place(lmus, chord(GM + [74], 1.3, 0.56), U(6.83), 0.26)                              # your coffee
q = np.random.default_rng(15)
for i in range(30):
    bubble(U(7.39 + i * 0.045 + q.uniform(0, 0.02)), lsfx, 0.016)                    # it boils
place(lmus, chord(AM + [76], 1.4, 0.58), U(7.39), 0.3)                               # boils
place(lsfx, sparkle(0.6, 86), U(8.77), 0.1)                                          # it freezes
for i in range(6):
    place(lsfx, noiseband(0.04, 1500, 4500, 0.002, 0.03), U(8.8 + i * 0.06), 0.04)   # tiny ice crackles
place(lmus, chord(BM + [74, 78], 1.6, 0.6), U(8.77), 0.32)                           # freezes!
place(lsfx, whoosh(0.7, 0.8, 400, 3000), U(J1 - 0.6), 0.3)                           # into the white flash
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.25 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the flash
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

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
