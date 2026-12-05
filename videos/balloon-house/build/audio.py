"""Music + SFX (numpy) mixed with the Storyteller E narration, for "How Many Balloons to Lift a House?" (51.2 s, loops).

The party ending (loop time c = -5.09 .. 0) and the hook (c = 0 .. 6.38) are ONE continuous cue split across the end
and the start of the video, so the loop is seamless. Story cues are in video time.

Our own theme: a bright, floating major-key tune (C - G/B - Am - F) on a soft felt piano, a new colour per beat:
party + hook = pedalled arpeggio, one balloon = playful staccato, x-ray weigh-in = tiptoe staccato then the slam,
the cloud = rippling sixteenths, porch years = slow music box, lift-off = full piano up a tone, 2011 airfield = warm
pad + music box building to the rise.
House sound rules (user): soft piano only, no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music low-passed at 4.5 kHz and ducked 70 % under the voice; SFX low-passed at 5 kHz; chimes an octave lower;
clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted:
the takes are placed at events.json and only levelled.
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
rng = np.random.default_rng(23)
t = np.arange(N) / SR
JH, J5, J7, J9 = 6.38, 24.62, 34.64, 46.1     # joins, mirror lib/world.js
HITS = [8.4, 11.4, 12.32, 12.58, 13.04, 14.08, 17.29, 20.67, 23.31, 26.18, 27.7, 29.97, 31.77, 33.51, 34.91, 36.13, 38.63, 41.27, 43.91, 45.41]

rng = np.random.default_rng(11)
t = np.arange(N) / SR
J = [5.17, 14.38, 19.11, 26.28, 38.3, 41.9, 44.66, 50.19, 53.42, 59.98, 68.32, 72.68]   # joins, mirror lib/world.js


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



# ----------------------------------------------------------------- music: our own "floating" theme on a soft piano
BPM = 116
B = 60 / BPM
CH = [[60, 64, 67, 72], [59, 62, 67, 71], [57, 60, 64, 69], [53, 57, 60, 65]]   # C, G/B, Am, F
ROOT = [48, 47, 45, 41]
MOTIF = [72, None, 76, 79, None, 77, 76, None, 74, None, 72, 74, 76, None, None, None]  # 16 eighths: up, up, and away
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



def creak(d=0.9, f0=95, g=1.0):
    """a soft wooden creak: a slow, wobbling low tone through a gentle band, no bite"""
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 3.1 * tt) + 0.1 * np.sin(2 * np.pi * 7.3 * tt))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * (np.sin(2 * np.pi * 23 * tt) > 0))
    return fft_filter(x, lo=60, hi=900) * env(n, 0.15, 0.35) * g


def breath(d=0.6, g=1.0):
    """a soft puff of breath into a balloon"""
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=250, hi=1400) * env(n, 0.08, 0.3) * g


def squeak(at, buf, m=67, g=0.02):
    """a gentle rubber squeak: a short sine glide, low-passed"""
    n = int(0.18 * SR)
    place(buf, fft_filter(tone(np.linspace(midi(m), midi(m + 4), 10), 0.18), hi=2000) * env(n, 0.02, 0.1), at, g)


def boom(at, buf, g=0.5):
    """the scale slam: a deep soft thud with a short low tail (no crack)"""
    place(buf, S(thump(48, 40, 7), thump(90, 40, 18) * 0.5, fft_filter(rng.normal(0, 1, int(0.6 * SR)), hi=300) * env(int(0.6 * SR), 0.005, 0.5) * 0.4), at, g)


# ================================================================= the story (video time JH .. J9)
music = np.zeros(N)
# n1: one balloon. Playful staccato; a warm chord on "ten grams"; a little run as the paper floats up
music += groove(JH + 0.05, 10.3, "stacc", 0.85) * win(JH, 10.35, 0.08)
place(music, chord([48, 60, 64, 67, 72], 1.5, 0.55), 8.4, 0.26)                  # "10 g"
run([67, 72, 76, 79], 9.3, 0.1, 0.4, 0.16, music)                                 # the paper floats up
# n2: the whip to the house, a tiptoe staccato under the x-ray, a note per part, the hop, the SLAM
music += swell(10.0, 10.55, [55, 59, 62], 0.03)
music += groove(10.6, 13.45, "stacc", 0.6, drums=False, mel=False, transpose=-3) * win(10.55, 13.5, 0.08)
for at, m in [(11.4, 64), (12.32, 67), (12.58, 71), (13.04, 74)]:
    place(music, piano(m, 0.9, 0.5), at, 0.2)                                     # bricks, roof, fridge, bathtub
music += swell(13.5, 14.06, [55, 62, 67], 0.035)                                  # the hop up...
place(music, chord([36, 48, 55, 60, 64], 2.0, 0.62), 14.08, 0.34)                 # ...SLAM: ~100 TONNES
# n3 + n4: the cloud. Rippling sixteenths, brighter and fuller; chords on 10,000,000 / 75 m / 20 storeys
music += groove(14.9, 19.0, "flow", 0.9, step=0.25) * win(14.85, 19.05, 0.1)
place(music, chord([48, 60, 64, 67, 72, 76], 1.8, 0.6), 17.29, 0.3)              # 10,000,000
music += groove(19.0, J5, "piano", 1.0, transpose=2) * win(18.95, J5, 0.1)
music += pad(19.0, J5, 0.8, transpose=2) * win(19.0, J5, 0.3)
place(music, chord([50, 62, 66, 69], 1.5, 0.55), 20.67, 0.26)                     # 75 m
place(music, chord([43, 55, 62, 67, 71], 1.8, 0.6), 23.31, 0.3)                   # taller than 20 storeys
# n5: the porch years. A slow music box over a soft pad; the calendar years tick by as a tiny run
music += pad(J5 + 0.05, 29.0, 0.9) * win(J5, 29.0, 0.3)
music += groove(J5 + 0.1, 29.0, "music_box", 0.9, drums=False, mel=False, step=1.0) * win(J5, 29.05, 0.1)
run([72, 74, 76, 77, 79, 81, 83, 84], 25.6, 0.27, 0.32, 0.1, music)              # the pages fly
place(music, chord([41, 53, 60, 65, 69], 1.8, 0.58), 27.7, 0.3)                   # "19 YEARS"
# n6: lift-off. Full piano up a tone, a big chord as the house tears free; "you can't steer" stumbles; the gust
music += swell(29.2, 29.95, [55, 62, 67], 0.035)
place(music, chord([38, 50, 57, 62, 66, 69], 2.0, 0.62), 29.97, 0.34)             # lift-off
music += groove(30.3, 31.7, "piano", 0.95, transpose=2) * win(30.25, 31.75, 0.08)
run([74, 72, 71, 69], 31.77, 0.13, 0.4, 0.18, music)                              # can't steer...
music += groove(32.4, J7, "stacc", 0.8, transpose=2) * win(32.35, J7 - 0.1, 0.1)
place(music, chord([43, 55, 62, 67, 71], 1.4, 0.55), 33.51, 0.26)                 # wherever the wind wants
# B. the 2011 airfield: warm dawn pad, a music box that builds into the full theme as the house rises
music += pad(J7 + 0.1, J9, 0.9, transpose=-5) * win(J7, J9, 0.3)
place(music, chord([43, 55, 59, 62, 67], 1.8, 0.58), 34.91, 0.3)                  # "2011"
music += groove(35.2, 38.5, "music_box", 0.9, drums=False, transpose=-5) * win(35.15, 38.55, 0.1)
music += groove(38.5, 43.7, "stacc", 0.9, transpose=-5) * win(38.45, 43.75, 0.1)
place(music, chord([40, 52, 59, 64, 67], 1.6, 0.56), 41.27, 0.28)                 # ~300 weather balloons
music += swell(43.0, 43.9, [55, 62, 67, 71], 0.04)
music += groove(43.9, J9, "piano", 1.0, transpose=2) * win(43.85, J9, 0.08)
place(music, chord([38, 50, 57, 62, 66, 69, 74], 2.2, 0.64), 45.41, 0.34)         # 10,000 FEET

sfx = np.zeros(N)
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
yard = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
yard /= np.abs(yard).max()


def chirp(at, g=0.012, f0=1900):
    n = int(0.12 * SR)
    place(sfx, tone(np.linspace(f0, f0 * 1.3, 8), 0.12) * env(n, 0.01, 0.08), at, g)


def flutter(t0, t1, g=0.06, rate=16):
    fl = fft_filter(rng.normal(0, 1, N), lo=500, hi=2800) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t)))
    return fl / np.abs(fl).max() * g * win(t0, t1, 0.2)


def pop(at, g=0.25):
    place(sfx, S(thump(300, 200, 40) * 0.5, blip(84, 0.06)), at, g)


# n1: a sunny lawn, birds far off, the string creaks, the "10 g" tag, the paper flutters up
sfx += yard * 0.035 * win(JH, 10.5, 0.2)
for at in [6.9, 8.0, 9.6]:
    chirp(at)
squeak(7.0, sfx, 69, 0.025)
pop(8.4, 0.22)
sfx += flutter(8.6, 10.3, 0.04, 11)
# n2: whip to the house, the x-ray shimmer, a soft blip per part, the hop, the slam, the readout ticks
place(sfx, whoosh(0.8, 0.6, 250, 1800), 10.0, 0.35)
place(sfx, sparkle(0.7, 84), 10.85, 0.18)                                             # walls go see-through
for at in [11.4, 12.32, 12.58, 13.04]:
    place(sfx, S(blip(76, 0.06), thump(220, 60, 40) * 0.3), at, 0.12)
place(sfx, creak(0.7, 85), 13.4, 0.12)
place(sfx, whoosh(0.6, 0.5, 150, 1000), 13.5, 0.3)                                    # the house hops
boom(14.08, sfx, 0.5)
for i in range(14):
    place(sfx, tick(2600, 0.015), 14.12 + i * 0.05, 0.05)                              # the readout rolls
place(sfx, sparkle(0.6, 84), 15.0, 0.12)                                              # the x-ray switches off
# n3: balloons stream out of every window (soft rubber squeaks), the counter rolls
sfx += air * 0.04 * win(15.5, J5, 0.3)
for i in range(30):
    squeak(15.8 + i * 0.09 + rng.uniform(0, 0.05), sfx, 64 + (i % 6) * 2, 0.012)
for i in range(70):
    place(sfx, tick(3000, 0.012), 15.95 + i * 0.044, 0.04)                             # 10,000,000
place(sfx, ding(84, 1.0, 0.3), 17.29, 1.0)
# n4: up beside the cloud: wind, the tape drops, the tower appears
place(sfx, whoosh(1.6, 0.5, 150, 1200), 18.3, 0.35)
place(sfx, S(whoosh(0.5, 0.6, 300, 2000), tick(1800, 0.03)), 20.2, 0.3)               # the tape drops
place(sfx, thump(140, 40, 30), 20.67, 0.2)
place(sfx, whoosh(1.0, 0.6, 200, 1500), 22.5, 0.3)
place(sfx, ding(79, 0.9, 0.28), 23.31, 1.0)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J5 - 0.7, 0.35)
# n5: the porch: a quiet street, breath puffs into balloon after balloon, the pages flap, a soft ding for 19 YEARS
sfx += yard * 0.03 * win(J5, 29.4, 0.2)
k = 0
while 24.7 + k * 0.8 < 29.1:
    at = 24.7 + k * 0.8
    place(sfx, breath(0.55, 1.0), at + 0.05, 0.04)
    squeak(at + 0.6, sfx, 62 + (k % 4) * 2, 0.008)
    k += 1
sfx += flutter(25.6, 28.4, 0.05, 13)                                                   # calendar pages
chirp(25.2)
place(sfx, ding(84, 1.0, 0.28), 27.7, 1.0)
# n6: lift-off. A long creak and rumble as the house tears free, wind, the wheel cranks, the gust, the birds
place(sfx, creak(1.4, 75), 29.4, 0.2)
place(sfx, S(thump(45, 30, 5), fft_filter(rng.normal(0, 1, int(1.5 * SR)), hi=250) * env(int(1.5 * SR), 0.05, 1.0) * 0.5), 29.95, 0.4)
place(sfx, whoosh(1.4, 0.4, 150, 1200), 30.0, 0.4)
sfx += air * 0.07 * win(30.0, J7, 0.4)
for i in range(10):
    place(sfx, S(tick(1400, 0.03), thump(160, 30, 40) * 0.3), 30.7 + i * 0.26, 0.07)   # the useless wheel
place(sfx, whoosh(1.6, 0.5, 120, 1100), 32.6, 0.45)                                    # the gust
sfx += flutter(33.25, 34.4, 0.07, 18)                                                  # birds scatter
for at in [33.3, 33.5, 33.8]:
    chirp(at, 0.014, 2000)
place(sfx, whoosh(1.0, 0.8, 100, 800), J7 - 0.8, 0.4)
# B. 2011 desert airfield at dawn: wide air, the helium truck's soft hiss, ropes creak, the rise, the altimeter
sfx += air * 0.05 * win(J7, J9, 0.3)
place(sfx, whoosh(1.2, 0.4, 150, 1200), J7 + 0.1, 0.3)                                 # down from the sky
pop(34.91, 0.2)
place(sfx, noiseband(2.8, 300, 1500, 0.4, 0.8), 36.0, 0.02)                            # helium hiss (soft)
for at in [36.4, 37.3, 39.4, 40.2]:
    place(sfx, creak(0.5, 110), at, 0.07)                                              # ropes pull tight
pop(41.27, 0.2)
for at in [41.6, 42.3, 42.9]:
    squeak(at, sfx, 60, 0.012)                                                          # big balloons bump
place(sfx, creak(1.0, 70), 43.6, 0.14)                                                  # the house lifts
place(sfx, whoosh(2.4, 0.6, 120, 1100), 43.8, 0.45)                                     # up through the clouds
for i in range(36):
    place(sfx, tick(2400, 0.014), 44.2 + i * 0.033, 0.045)                              # the altimeter spins
place(sfx, ding(84, 1.1, 0.32), 45.41, 1.0)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J9 - 0.7, 0.35)

# ================================================================= the loop cue: the party ending + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = J9 - DUR                                  # -5.09: the ending starts at the white flash
U = lambda c: c - C0
LU = U(JH)
lmus = np.zeros(N)
lmus += groove(U(C0) + 0.05, U(JH), "piano", 0.95) * win(U(C0), U(JH), 0.08)           # one pedalled arpeggio, across the wrap
lmus += pad(U(C0) + 0.05, U(JH), 0.7) * win(U(C0), U(JH), 0.3)
for c in [-3.55, -0.81]:
    place(lmus, chord([48, 60, 64, 67, 72], 1.4, 0.55), U(c), 0.24)                   # the poppers
place(lmus, chord([48, 60, 64, 67, 72, 76], 1.8, 0.6), U(0.2), 0.3)                   # "Ten million balloons."
place(lmus, chord([41, 53, 60, 65, 69], 1.6, 0.56), U(2.06), 0.26)                    # "lift your house"
lmus += swell(U(4.8), U(JH), [55, 62, 67, 71], 0.04)                                  # up into the cloud...
lsfx = np.zeros(N)
lsfx += yard * 0.03 * win(U(C0), U(1.0), 0.3) + air * 0.05 * win(U(0.5), U(JH), 0.4)
party = fft_filter(rng.normal(0, 1, N), lo=200, hi=1200)
party /= np.abs(party).max()
lsfx += party * 0.02 * win(U(C0), U(0.3), 0.4)                                        # a happy murmur (no claps)
for c in [-3.55, -0.81]:
    place(lsfx, S(thump(260, 120, 35), noiseband(0.25, 600, 2500, 0.005, 0.2) * 0.5), U(c), 0.22)   # popper (soft)
    place(lsfx, sparkle(0.7, 84), U(c + 0.05), 0.15)                                  # confetti
for c in [-4.6, -2.2, 0.6]:
    place(lsfx, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), U(c), 0.01)   # birds
place(lsfx, creak(1.6, 80), U(0.1), 0.16)                                             # the house tears loose
place(lsfx, S(thump(45, 30, 6), noiseband(1.2, 80, 300, 0.05, 0.8)), U(0.15), 0.3)    # ground rumble
for i in range(12):
    place(lsfx, thump(240, 40, 45), U(0.3 + rng.uniform(0, 1.6)), 0.04)               # dirt clumps fall
place(lsfx, whoosh(2.2, 0.6, 150, 1300), U(2.8), 0.35)                                # rushing up the strings
for i in range(8):
    squeak(U(4.0 + i * 0.25), lsfx, 64 + (i % 4) * 3, 0.01)
place(lsfx, whoosh(0.8, 0.8, 400, 3000), U(JH - 0.7), 0.35)                          # into the white flash
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.25 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the flash
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                                               # c >= 0 (+ its ringing tails): the start

# ----------------------------------------------------------------- narration: placed exactly at events.json, never retimed
vo = np.zeros(N)
for key, start in V.items():
    x = load_vo(key)
    voiced = x[np.abs(x) > 0.02]
    place(vo, x * 0.11 / max(1e-9, np.sqrt(np.mean(voiced ** 2))), start, 1.0)

vo = fft_filter(vo, lo=70)
cw = int(0.01 * SR)
lvl = np.sqrt(np.convolve(vo ** 2, np.ones(cw) / cw, "same")) + 1e-9
thr = 10 ** (-24 / 20)
gain = np.where(lvl > thr, (thr * (lvl / thr) ** (1 / 3)) / lvl, 1.0)
rw = int(0.15 * SR)
gain = -np.convolve(np.pad(-gain, (rw, 0), mode="edge"), np.ones(rw) / rw, "valid")[: len(vo)]
gain = np.minimum(gain, np.convolve(gain, np.ones(cw) / cw, "same"))
vo = vo * gain
vo = 0.85 * vo + 0.15 * fft_filter(vo, hi=6000)

# ----------------------------------------------------------------- mix with smooth ducking
win_n = int(0.25 * SR)
vo_env = np.convolve(np.abs(vo), np.ones(win_n) / win_n, "same")
duck = 1 - 0.7 * np.clip(vo_env / 0.04, 0, 1)
music = fft_filter(music, lo=40, hi=4500)
sfx = fft_filter(sfx, lo=40, hi=5000)
mix = vo + music * 0.5 * duck + sfx * 0.45 * (1 - 0.35 * (1 - duck))
mix = 0.8 * mix + 0.2 * fft_filter(mix, hi=6500)


def limiter(x, ceiling=10 ** (-2 / 20), look=int(0.005 * SR), rel=int(0.08 * SR)):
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
