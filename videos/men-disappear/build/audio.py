"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If Every Man Disappeared?" (47.19 s, loops).

The ending (your number comes up in the waiting room, you POOF, the men pop back onto your street; loop time
c = -2.64 .. 0) and the hook (coffee, POOF x3, "including me!", c = 0 .. 5.40) are ONE continuous cue split across
the end and the start of the video, so the loop is seamless. Story cues are in video time.

Our own theme (new for this episode): a hopeful G - D - Em - C at 104 BPM on a soft felt piano, a new colour per world:
the street = bright staccato, the empty street = a lonely music box, the waiting room = a polite lobby waltz-feel
arpeggio with a soft "now serving" chime, down there = tense low staccato (the board flips, cell doors, the city
powers down), your seat = a sly tiptoe and a big "WRONG" chord, the aquarium = rippling flow, the desert = a dry
sparse walk, the lab = a curious music box that grows, the Komodo island = a low stomping twist.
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
rng = np.random.default_rng(55)
t = np.arange(N) / SR
J1, J2, J3, J4, J5, J6, J7, J8, J9 = 5.40, 8.90, 20.85, 24.95, 29.55, 33.88, 40.17, 44.55, 46.45   # joins, mirror lib/world.js
T_VAN, T_ME = [1.46, 1.56, 1.66], 5.0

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
BPM = 104
B = 60 / BPM
CH = [[67, 71, 74, 79], [66, 69, 74, 78], [64, 67, 71, 76], [64, 67, 72, 76]]   # G, D/F#, Em, C
ROOT = [43, 42, 40, 36]
MOTIF = [74, None, 76, 74, 71, None, 67, None, 69, 71, None, 74, 72, None, None, None]  # 16 eighths: a hopeful lift
_PIANO = {}
GM = [43, 55, 62, 67, 71]
DM = [38, 50, 57, 62, 66]
EM = [40, 52, 59, 64, 67]
CM = [36, 48, 55, 60, 64]
AM = [45, 57, 60, 64, 69]
GLOW = [31, 43, 50, 55, 59]
ELOW = [28, 40, 47, 52, 55]
BM7 = [35, 47, 54, 59, 62]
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


# ================================================================= the story (video time J1 .. J8)
music = np.zeros(N)
sfx = np.zeros(N)
hum = fft_filter(rng.normal(0, 1, N), lo=90, hi=500)
hum /= np.abs(hum).max()
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
street = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
street /= np.abs(street).max()
water = fft_filter(rng.normal(0, 1, N), lo=60, hi=400)
water /= np.abs(water).max()

# ---- W. the waiting room: a polite lobby arpeggio; the ticket ding; endless rows
sfx += air * 0.02 * win(J1, J2, 0.3)
music += groove(J1 + 0.05, J2 - 0.05, "piano", 0.75, drums=False, mel=False, step=1.0) * win(J1, J2, 0.1)
place(music, chord(GM + [74], 1.6, 0.56), 5.51, 0.3)                                 # relax
place(music, chord(CM + [72], 1.4, 0.54), 6.47, 0.26)                                # we're fine
chime(5.95, sfx, 0.1)                                                                # your ticket
place(music, chord(EM + [71], 1.6, 0.54), 7.45, 0.28)                                # waiting room
run([67, 71, 74, 79], 7.7, 0.1, 0.42, 0.14, music)                                   # the camera rises
place(music, chord(DM, 1.2, 0.54), 8.61, 0.26)                                       # down there?
place(sfx, whoosh(0.7, 0.75, 200, 1600), J2 - 0.6, 0.3)                              # into the dark dip

# ---- E. down there at dusk: tense low staccato
music += groove(J2 + 0.05, 16.0, "stacc", 0.8, mel=False, transpose=-12, k0=16) * win(J2, 16.05, 0.08)
sfx += hum * 0.025 * win(J2, J3, 0.3)
place(music, chord(ELOW + [64], 1.5, 0.6), 9.19, 0.3)                                # planes
place(music, chord(CM, 1.2, 0.56), 9.73, 0.26)                                       # stop
place(sfx, S(thump(55, 30, 7) * 0.6, rumble(0.9) * env(int(0.9 * SR), 0.1, 0.6) * 0.3), 9.73, 0.2)   # the engines wind down
place(music, chord(DM + [69], 1.3, 0.56), 10.53, 0.28)                               # 19 out of 20
for i in range(19):
    place(sfx, blip(79 - (i % 3) * 3, 0.04), 10.55 + i * 0.026, 0.02)                # the pilots on the card blink out
for i in range(int((12.4 - 9.8) / 0.11)):
    place(sfx, tick(2000, 0.014), 9.8 + i * 0.11, 0.045)                             # the board flaps flip
place(music, chord(ELOW + [67], 1.6, 0.6), 12.65, 0.3)                               # men.
place(sfx, whoosh(0.7, 0.6, 200, 1700), 12.55, 0.28)                                 # glide to the prison
place(music, chord(CM + [67], 1.3, 0.58), 13.12, 0.28)                               # prisons?
place(music, chord(BM7, 1.4, 0.58), 14.0, 0.3)                                       # 94 %
for i in range(8):
    creak(14.5 + i * 0.07, sfx, 0.45, 0.025)                                         # the cell doors swing open
    clank(14.95 + i * 0.07, sfx, 0.03)
place(music, piano(40, 1.6, 0.5), 14.82, 0.26)                                       # empty.
for i in range(int((16.1 - 14.95) / 0.16)):
    place(sfx, S(thump(140, 30, 50) * 0.4, noiseband(0.06, 300, 1400, 0.002, 0.05) * 0.4), 14.95 + i * 0.16, 0.035)   # the bucket rolls
place(music, chord(ELOW, 1.5, 0.58), 15.57, 0.28)                                    # overnight
# the city: the lights go out, a sinking low pad
music += pad(16.05, 20.8, 0.8, transpose=-12) * win(16.0, 20.85, 0.3)
place(music, chord(CM + [64], 1.4, 0.58), 16.06, 0.28)                               # power cut?
powerdown(16.25, sfx, 1.5, 0.2)
for i in range(7):
    place(sfx, thump(60, 25, 22), 16.3 + i * 0.19, 0.05)                             # block by block, clunk
place(music, chord(EM, 1.3, 0.54), 17.18, 0.24)                                      # America
place(music, chord(DM + [69], 1.4, 0.56), 18.02, 0.28)                               # 97
place(sfx, whoosh(1.0, 0.5, 150, 1400), 18.3, 0.22)                                  # down to the pole
for k in range(6):
    zap(17.85 + k * 0.45 + 0.07 * np.sin(k), sfx, 0.035)                             # the loose wire fizzes
place(music, chord(CM + [67, 72], 1.4, 0.56), 19.36, 0.26)                           # electricians
place(music, piano(36, 1.8, 0.55), 20.56, 0.3)                                       # gone.
zap(20.5, sfx, 0.07)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J3 - 0.7, 0.32)                              # into the white flash

# ---- W. your seat: babies? a sly tiptoe, WRONG, nature's plan B
sfx += air * 0.02 * win(J3, J4, 0.3)
music += groove(J3 + 0.05, 22.7, "stacc", 0.8, mel=True, drums=False, step=1.0, k0=8) * win(J3, 22.75, 0.08)
place(music, chord(EM + [71], 1.4, 0.56), 21.12, 0.28)                               # babies?
run([79, 76, 72], 22.0, 0.12, 0.42, 0.14, music)                                      # impossible, right? (a shrug)
place(music, chord(GLOW + [62, 67], 1.6, 0.66), 22.8, 0.4)                            # WRONG.
place(sfx, S(thump(60, 40, 10) * 0.6), 22.8, 0.25)
place(sfx, whoosh(1.1, 0.5, 200, 1500), 23.1, 0.22)                                  # the orbit to the screen
chime(23.55, sfx, 0.13)                                                              # PLAN B lights up
music += swell(23.0, 23.58, [55, 62, 67, 71], 0.03)
place(music, chord(GM + [74, 79], 1.8, 0.62), 23.59, 0.34)                           # nature
place(music, chord(CM + [72, 76], 1.4, 0.6), 24.53, 0.3)                              # plan B
place(sfx, whoosh(0.7, 0.75, 200, 1600), J4 - 0.6, 0.3)                              # into the dark dip

# ---- A. the aquarium: rippling flow, bubbles
sfx += water * 0.04 * win(J4, J5, 0.3)
music += groove(J4 + 0.05, J5 - 0.1, "flow", 0.95, drums=False, mel=True, step=0.5, k0=0) * win(J4, J5, 0.1)
music += pad(J4 + 0.05, J5, 0.6) * win(J4, J5, 0.4)
place(music, chord(GM + [74], 1.6, 0.56), 25.51, 0.28)                               # 2016
place(music, chord(EM + [71], 1.4, 0.54), 26.59, 0.24)                               # a shark
place(sfx, sparkle(0.5, 81), 27.15, 0.08)                                            # Leonie
for i in range(3):
    place(sfx, S(blip(81 + i * 2, 0.05), thump(260, 80, 40) * 0.25), 27.75 + i * 0.12, 0.09)   # +3 pups pop in
place(music, chord(CM + [72, 76], 1.5, 0.58), 28.03, 0.28)                           # babies
place(music, chord(DM + [69, 74], 1.5, 0.58), 28.76, 0.28)                           # no male at all
q = np.random.default_rng(3)
for i in range(12):
    bubble(25.2 + i * 0.35 + q.uniform(0, 0.1), sfx)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J5 - 0.7, 0.32)                              # into the white flash

# ---- D. the desert: a dry sparse walk, then the push-ups
sfx += air * 0.03 * win(J5, J6, 0.3)
music += groove(J5 + 0.05, 33.45, "stacc", 0.85, mel=True, drums=True, step=1.0, k0=4, transpose=-12) * win(J5, 33.5, 0.08)
place(music, chord(EM + [71], 1.5, 0.56), 30.06, 0.28)                               # New Mexico
q = np.random.default_rng(5)
for i in range(10):
    step(30.4 + i * 0.13 + q.uniform(0, 0.04), sfx, 0.02)                            # tiny lizard feet scurry
place(music, chord(CM + [67], 1.4, 0.56), 31.62, 0.26)                               # lizard
place(music, chord(DM + [66], 1.4, 0.56), 32.72, 0.28)                               # no males
for k in range(2):
    place(sfx, S(blip(72, 0.05), thump(200, 60, 45) * 0.3), 33.58 + k * 0.7, 0.09)   # push-up!
place(music, piano(40, 1.4, 0.55), 33.56, 0.3)                                       # none.
place(sfx, whoosh(0.6, 0.75, 200, 1600), J6 - 0.5, 0.28)                             # into the dark dip

# ---- L. the lab: a curious music box that grows
sfx += hum * 0.015 * win(J6, J7, 0.3)
music += groove(J6 + 0.05, 38.2, "music_box", 0.85, drums=False, step=1.0, k0=0) * win(J6, 38.25, 0.08)
place(music, chord(GM + [71], 1.5, 0.56), 34.38, 0.28)                               # 2022
place(music, chord(EM + [67], 1.4, 0.54), 35.58, 0.24)                               # scientists
beep(36.0, sfx, 81, 0.035)
place(music, chord(CM + [72], 1.3, 0.54), 36.34, 0.24)                               # a mouse
place(sfx, ding(79, 0.8, 1.0), 37.28, 0.12)                                          # one egg on the screen
music += swell(37.6, 38.24, [55, 62, 67, 71], 0.03)
music += groove(38.25, J7 - 0.1, "stacc", 0.95, drums=True, mel=True, step=0.5, k0=0) * win(38.2, J7, 0.08)
place(music, chord(GM + [74, 79], 1.6, 0.6), 38.25, 0.32)                            # she grew up
place(sfx, tone(np.linspace(300, 700, 10), 0.7) * env(int(0.7 * SR), 0.05, 0.3), 38.25, 0.03)   # the grow
for i in range(5):
    place(sfx, S(blip(79 + i, 0.05), thump(260, 80, 40) * 0.25), 39.65 + i * 0.08, 0.08)   # the pups pop in
place(music, chord(CM + [72, 76], 1.6, 0.6), 39.65, 0.3)                             # babies
place(sfx, whoosh(0.8, 0.8, 400, 3000), J7 - 0.7, 0.32)                              # into the white flash

# ---- K. the Komodo island: a low stomping twist; the eggs crack; the boys hatch
sfx += air * 0.03 * win(J7, J8, 0.3)
for c in [40.6, 41.9, 43.4]:
    bird(c, sfx, 0.008)
music += groove(J7 + 0.05, 42.6, "piano", 0.9, drums=True, mel=False, step=0.5, k0=16, transpose=-12) * win(J7, 42.65, 0.08)
place(music, chord(ELOW + [64, 67], 1.7, 0.62), 40.68, 0.34)                         # the twist
place(sfx, S(thump(50, 30, 8) * 0.7), 40.68, 0.2)
place(music, chord(CM + [64], 1.4, 0.58), 41.86, 0.28)                               # Komodo
for k in range(3):
    place(sfx, noiseband(0.1, 400, 1800, 0.01, 0.08), 40.25 + k * 0.62, 0.02)        # the tongue flicks
for i in range(6):
    crack(42.72 + i * 0.09, sfx, 0.05)
    crack(42.95 + i * 0.09, sfx, 0.06)
music += groove(42.9, J8 - 0.1, "stacc", 1.0, drums=True, mel=True, step=0.25, k0=0) * win(42.85, J8, 0.08)
place(music, chord(DM, 1.2, 0.56), 42.69, 0.26)                                      # does it
for i in range(6):
    place(sfx, S(blip(76 + 2 * i, 0.05), thump(260, 80, 40) * 0.2), 42.97 + i * 0.09, 0.06)   # the babies hatch
q = np.random.default_rng(11)
for i in range(14):
    step(43.15 + i * 0.09 + q.uniform(0, 0.03), sfx, 0.018)                          # they scurry
for i in range(6):
    place(sfx, blip(84, 0.04), 43.26 + i * 0.1, 0.03)                                # BOY, BOY, BOY ...
place(music, chord(GM + [71, 74, 79], 2.0, 0.66), 43.96, 0.38)                       # all boys!
place(sfx, whoosh(0.8, 0.8, 400, 3000), J8 - 0.7, 0.32)                              # into the white flash

# ================================================================= the loop cue: your number + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = J8 - DUR                                  # -2.64: the ending starts at the white flash
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
# the end: the screen dings your number; you jump up and wave; POOF; the street comes back
lsfx += air * 0.02 * win(U(C0), E(J9), 0.3)
chime(E(44.62), lsfx, 0.16)                                                          # 4,000,000,001!
lmus += groove(E(44.62), E(J9), "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(E(44.6), E(J9) + 0.05, 0.08)
place(lmus, chord(GM + [74, 79], 1.6, 0.6), E(44.62), 0.32)
step(E(44.95), lsfx, 0.06)                                                           # you jump up
place(lmus, chord(CM + [72, 76], 1.5, 0.58), E(45.13), 0.3)                          # hug your dad
place(lmus, chord(DM + [74, 78], 1.4, 0.58), E(45.5), 0.28)                          # dad
poof(E(46.15), lsfx, 0.2)                                                            # you POOF
place(lmus, chord(EM + [71], 1.2, 0.56), E(46.0), 0.26)                              # because
lmus += swell(E(46.0), E(J9), [55, 62, 67, 71, 74], 0.03)
place(lsfx, whoosh(0.6, 0.7, 400, 3000), E(J9) - 0.5, 0.28)                          # into the white flash
lsfx += street * 0.025 * win(E(J9), U(J1), 0.3)
for c in [-0.5, 0.5, 2.8, 4.6]:
    bird(U(c), lsfx)
unpoof(U(-0.72 + 0.3), lsfx, 0.14)                                                   # you come back
for tb in [-0.62, -0.56, -0.5]:
    unpoof(U(tb + 0.3), lsfx, 0.1)                                                   # the men come back
place(lmus, chord(GM + [74], 1.4, 0.6), U(-0.4), 0.3)                                # tomorrow... lands on frame 1
# the hook: a bright morning staccato; POOF x3; the empty street; including me!
lmus += groove(U(0.0), U(1.44), "stacc", 1.0, drums=False, k0=0) * win(U(0.0), U(1.46), 0.05)
place(lmus, chord(GM + [71, 74], 1.6, 0.6), U(0.0), 0.3)                             # every man
for c in [0.1, 0.38, 0.66, 0.94]:
    step(U(c), lsfx, 0.04)                                                           # the jogger
for tv in T_VAN:
    poof(U(tv), lsfx, 0.17)                                                          # POOF x3
flap(U(1.7), lsfx, 0.06)                                                             # the newspaper flies up
place(lmus, chord(ELOW + [64], 1.8, 0.6), U(1.46), 0.34)                             # vanished!
lmus += pad(U(1.7), U(J1 - 0.05), 0.85) * win(U(1.7), U(J1), 0.4)
lmus += groove(U(1.8), U(4.6), "music_box", 0.8, drums=False, step=1.0, k0=4) * win(U(1.75), U(4.65), 0.08)
place(lmus, chord(CM, 1.4, 0.56), U(2.92), 0.28)                                     # four billion
place(lmus, piano(40, 1.6, 0.5), U(4.21), 0.24)                                      # gone
place(lmus, chord(DM + [69, 74], 1.2, 0.58), U(4.70), 0.28)                          # including...
place(lmus, chord(GLOW + [67, 71], 1.4, 0.62), U(5.0), 0.34)                         # ME!
poof(U(T_ME), lsfx, 0.22)                                                            # you POOF
place(lsfx, whoosh(0.35, 0.5, 300, 2000), U(5.05), 0.1)                              # the mug drops
place(lsfx, whoosh(0.8, 0.8, 400, 3000), U(J1 - 0.7), 0.3)                           # into the white flash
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
    place(vo, x * 0.11 / max(1e-9, np.sqrt(np.mean(voiced ** 2))), start, 1.0)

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
