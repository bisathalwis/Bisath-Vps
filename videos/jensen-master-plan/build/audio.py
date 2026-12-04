"""Music + SFX (numpy) mixed with the Storyteller E narration, for "Jensen's Master Plan" (74.3 s, loops).

One theme (the "master plan" motif: A minor rising to C major) on a soft felt piano, a new colour per world:
  valley = pedalled arpeggio, 1993 = playful staccato, the chip = rippling sixteenths, office = light staccato,
  2012 = felt pad + music box, coast = bright arpeggio up a fourth, server hall = deep pad + rising ripple,
  ending = full piano + pad. No guitar, no square/saw leads, no snare or hats (user: "dont disturb ears").
Cue times mirror lib/world.js. The voice is never stretched or pitch-shifted: the 24 kHz takes are only
upsampled 2x (FFT zero-padding: same pitch, same timing) and levelled.
Mix rules: levelled voice, gentle compressor, music ducked 60 % under the voice, music low-passed at 4.5 kHz, SFX at 5 kHz, chimes an octave lower,
clean -2 dBFS limiter, no fade (the end loops into the start).
Usage: python3 audio.py <out.wav>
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
N = int(SR * DUR)
V = EVENTS["vo"]
rng = np.random.default_rng(11)
t = np.arange(N) / SR
J = [6.18, 23.67, 28.2, 38.5, 46.16, 54.0, 60.37]   # joins (white, white, dark, dark, white, dark, white)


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


def pluck(freq, dur, bright=0.5, decay=0.996):
    n = int(dur * SR)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    buf = buf * bright + np.convolve(buf, [0.5, 0.5], "same") * (1 - bright)
    out = np.empty(n + p)
    out[:p] = buf
    i = p
    while i < n + p:
        k = min(p, n + p - i)
        prev = out[i - p: i - p + k]
        prev2 = out[i - p - 1: i - p - 1 + k] if i - p - 1 >= 0 else np.concatenate([[0], out[: k - 1]])
        out[i: i + k] = decay * 0.5 * (prev + prev2)
        i += k
    return out[p:] * env(n, 0.002, 0.03)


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


def hat(d=0.045):
    n = int(d * SR)
    return fft_filter(rng.uniform(-1, 1, n), lo=5000, hi=8500) * np.exp(-np.arange(n) / SR * 70)


def snare(d=0.14):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=700, hi=5000) * np.exp(-np.arange(n) / SR * 26) + 0.4 * tone(190, d) * np.exp(-np.arange(n) / SR * 30)


def clap(d=0.12):
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=500, hi=2500)
    e = np.exp(-np.arange(n) / SR * 30)
    for k in (0.008, 0.017):
        e[int(k * SR):] += 0.6 * np.exp(-np.arange(n - int(k * SR)) / SR * 30)
    return x * e * 0.5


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


# ----------------------------------------------------------------- music: the "master plan" motif on a soft piano
# User rule: no guitar, no square/saw leads, no snare/hats. A warm, soft piano carries the whole score;
# a felt pad and a deep soft kick add colour. Every music voice is band-limited (nothing above ~4 kHz).
# chords (A minor -> F -> C -> G), 4 beats each at 112 bpm; arpeggio notes per chord
BPM = 112
B = 60 / BPM
CH = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]
ROOT = [45, 41, 48, 43]
MOTIF = [69, None, 72, 76, 74, None, 72, 71, 72, None, 69, None, 67, None, 64, None]  # 16 eighths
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


music = np.zeros(N)
# A. the hook: pedalled piano arpeggio + soft kick, building to the race chord
music += groove(0.0, J[0], "piano", 0.9) * win(-1, J[0] + 0.05, 0.05)
place(music, chord([45, 57, 64, 69, 72], 1.6, 0.6), V["n1"] + 5.28, 0.3)    # "race."
# B. 1993: playful staccato piano
music += groove(J[0] + 0.05, 10.5, "stacc", 0.9, k0=0) * win(J[0], 10.55, 0.08)
run([76, 72, 69, 64, 60], 10.7, 0.11, 0.45, 0.22, music)                    # the flop: a sad little run down, the band stops
place(music, piano(33, 2.0, 0.5), 12.1, 0.3)                                 # "broke..." a low note
music += groove(13.95, 16.6, "stacc", 1.0, k0=16) * win(13.9, 16.65, 0.08)  # lifeline!
music += swell(16.7, 18.75, [57, 60, 64], 0.035)                             # betting everything: tension rises
place(music, chord([48, 60, 64, 67, 72], 1.6, 0.6), 18.8, 0.3)              # "...and it sells"
music += groove(18.85, 21.9, "stacc", 1.05, k0=0, transpose=3) * win(18.8, 21.95, 0.1)
run([72, 76, 79, 84], 21.97, 0.07, 0.4, 0.18, music)                         # the kid's "Whoa!": a little piano flourish
music += groove(22.4, J[1], "music_box", 0.6, drums=False, k0=8, transpose=3) * win(22.3, J[1], 0.1)
# C. inside the chip: soft rippling piano, twice as fast when the sums light up
music += groove(J[1] + 0.05, 25.3, "flow", 0.8, drums=False, mel=False) * win(J[1], 25.35, 0.1)
music += groove(25.3, J[2], "flow", 1.0, drums=True, mel=True, step=0.25) * win(25.25, J[2], 0.1)
# O. the office: light staccato, then quiet tension at the cost, near-silence under the investor
music += groove(J[2] + 0.05, 33.5, "stacc", 0.85) * win(J[2], 33.55, 0.1)
place(music, chord([48, 60, 64, 67, 72], 1.4, 0.55), 29.9, 0.28)            # CUDA lights up
music += groove(33.55, 36.5, "stacc", 0.65, drums=False, transpose=-1) * win(33.5, 36.5, 0.15)
run([64, 62, 60, 57, 55, 52], 34.85, 0.2, 0.4, 0.2, music)                   # the chart falls
place(music, piano(40, 1.6, 0.5), 37.6, 0.3)                                 # "...for science?" low plunk
# B. 2012: felt pad with a soft music-box arpeggio, the contest chord
music += pad(J[3] + 0.05, 46.2, 1.0) * win(J[3], 46.2, 0.3)
music += groove(39.8, 43.1, "music_box", 1.0, drums=False, mel=False) * win(39.8, 43.15, 0.1)
music += groove(43.15, J[4], "piano", 1.0, drums=True, mel=True) * win(43.1, J[4], 0.1)
place(music, chord([45, 57, 64, 69, 72, 76], 1.8, 0.62), 43.21, 0.3)        # "crushes"
# D. the coast: bright road-trip piano, up a fourth
music += groove(J[4] + 0.05, 53.2, "piano", 1.05, transpose=5) * win(J[4], 53.25, 0.1)
place(music, chord([41, 53, 60, 65, 69], 1.8, 0.6), 53.25, 0.3)             # "yourself."
# H. the server hall: deep pad and a rising piano ripple into a big, warm chord
music += pad(J[5] + 0.05, J[6], 1.3, transpose=-12) * win(J[5], J[6], 0.3)
music += groove(56.2, J[6], "flow", 0.9, drums=False, mel=False, step=0.25) * win(56.2, J[6], 0.2) * np.clip((t - 56.2) / 3.0, 0, 1)
music += swell(57.6, 59.55, [45, 52, 57, 60, 64], 0.04)
place(music, chord([33, 45, 57, 64, 69, 72, 76], 2.2, 0.66), 59.55, 0.32)
# A. the ending: full piano with pad in the valley, triumphant for $5T, then the hook's arpeggio again (loop)
music += groove(J[6] + 0.05, 61.8, "piano", 1.0, drums=True) * win(J[6], 61.85, 0.1)
music += groove(61.85, 64.5, "piano", 0.75, drums=False, mel=False) * win(61.8, 64.5, 0.1)        # "don't dig for gold..."
place(music, chord([36, 48, 55, 60, 64, 67], 1.6, 0.6), 64.56, 0.3)                                # "sell the shovels."
music += groove(64.6, 71.55, "piano", 1.1, drums=True) * win(64.55, 71.6, 0.1)
music += pad(64.6, 71.55, 0.9) * win(64.55, 71.6, 0.3) * np.clip((t - 66.0) / 2.0, 0, 1)
place(music, chord([33, 45, 57, 64, 69, 72, 76], 2.4, 0.68), 70.01, 0.34)                         # "$5 trillion."
music += groove(71.6, DUR + 1, "piano", 0.9) * win(71.55, DUR + 2, 0.05)                           # the hook's arpeggio again

# ----------------------------------------------------------------- SFX (cues mirror lib/world.js)
sfx = np.zeros(N)
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
# A. the valley (hook): breeze, the card's shimmer, robots running, the ribbon
sfx += air * 0.05 * (win(-1, J[0], 0.1) + win(J[6], DUR + 1, 0.2))
place(sfx, sparkle(0.7, 86), 0.05, 0.35)
place(sfx, sparkle(0.7, 86), DUR - 0.75, 0.25)                             # the loop: the same glint just before frame 1
for i in range(int((6.1 - 1.4) / 0.13)):                                    # metal feet on dirt
    at = 1.4 + i * 0.13 + rng.uniform(-0.02, 0.02)
    place(sfx, S(thump(160, 60, 40) * 0.5, tick(2600, 0.02) * 0.4), at, 0.12 * min(1, (at - 1.2) / 1.6))
for k in range(5):
    place(sfx, tone(np.linspace(600, 800, 6), 0.06, "sine") * env(int(0.06 * SR), 0.005, 0.03), 2.4 + k * 0.7, 0.012)  # robot beeps
place(sfx, whoosh(0.8, 0.5, 250, 1800), 2.6, 0.3)                           # swing to the race
place(sfx, S(noiseband(0.2, 600, 3500, 0.002, 0.15), thump(200, 60, 30) * 0.4), 5.22, 0.4)   # ribbon snaps
for k in range(8):
    place(sfx, 0.65 * clap(), 5.3 + rng.uniform(0, 0.6), 0.12)                    # a little cheer
place(sfx, whoosh(0.7, 0.7, 300, 2500), J[0] - 0.5, 0.35)
# B. the street at blue hour: crickets, a far car, neon buzz, diner murmur
crick = np.zeros(N)
for i in range(70):
    at = J[0] + rng.uniform(0, 17.3)
    n = int(0.25 * SR)
    place(crick, tone(2600, 0.25) * (np.sin(2 * np.pi * 30 * np.arange(n) / SR) > 0.3) * env(n, 0.01, 0.05), at, 0.6)
sfx += crick * 0.008 * win(J[0], J[1], 0.2)
sfx += tone(120, DUR) * 0.004 * win(J[0], 9.0, 0.3)                         # neon hum
murmur = fft_filter(rng.normal(0, 1, N), lo=200, hi=1300)
murmur /= np.abs(murmur).max()
sfx += murmur * 0.03 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.6 * t)) * win(7.6, 19.3, 0.5)
for i in range(10):
    place(sfx, noiseband(0.12, 1500, 3000, 0.01, 0.05), 7.9 + i * 0.16, 0.04)  # pen scribbles on the napkin
place(sfx, S(noiseband(0.25, 1200, 3000, 0.01, 0.2), tick(2500, 0.04)), 10.55, 0.25)   # the chip sparks...
place(sfx, S(thump(220, 40, 45) * 0.6, tick(3000, 0.03)), 10.95, 0.35)                   # ...and flops onto the table
nn = int(1.8 * SR)
place(sfx, fft_filter(rng.normal(0, 1, nn), lo=1200, hi=3000) * env(nn, 0.05, 1.2), 10.6, 0.04)  # smoke fizz
place(sfx, whoosh(1.0, 0.6, 250, 1600), 12.95, 0.4)                                      # lifebuoy flies in
nn = int(0.5 * SR)
place(sfx, S(thump(90, 40, 12), tone(np.linspace(220, 330, 10), 0.5) * np.exp(-np.arange(nn) / SR * 9) * 0.5), 13.95, 0.45)  # rubbery landing + boing
for i in range(5):                                                                        # poker chips slide and clack
    at = 16.75 + i * 0.12
    place(sfx, noiseband(0.6, 800, 3500, 0.05, 0.3), at, 0.05)
    for k in range(4):
        place(sfx, tick(5000, 0.02), at + 0.62 + k * 0.03, 0.12)
place(sfx, whoosh(1.1, 0.6, 200, 1500), 18.75, 0.35)                                       # out of the window
for i in range(40):                                                                        # counter rolls
    place(sfx, tick(3500, 0.015), 19.3 + i * 0.04, 0.07)
place(sfx, ding(88, 1.0, 0.25), 20.9, 1.0)                                                 # 1,000,000
for i in range(18):                                                                        # boxes stack
    place(sfx, thump(140 + (i % 3) * 20, 30, 35), 19.2 + i * 0.09 + 0.25, 0.1)
place(sfx, whoosh(1.0, 0.6, 250, 1800), 20.6, 0.35)                                        # across the street
game = np.zeros(N)                                                                         # the kid's racing game
for i in range(int((J[1] - 21.0) / 0.11)):
    place(game, blip([64, 67, 71, 67][i % 4] + 12, 0.06), 21.0 + i * 0.11, 1.0)
eng = tone(np.linspace(150, 260, 30), J[1] - 21.0, "tri")
place(game, fft_filter(eng, hi=1200) * 0.3, 21.0)
sfx += fft_filter(game, hi=2500) * 0.025 * win(21.0, J[1], 0.2)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[1] - 0.7, 0.35)
place(sfx, sum(tone(f, 1.4) for f in [440, 660]) * env(int(1.4 * SR), 0.2, 1.0) * 0.4, J[1], 0.02)
# C. inside the chip: electric hum and thousands of tiny sums popping
hum = tone(60, DUR) + 0.5 * tone(120, DUR) + 0.25 * tone(180, DUR)
sfx += hum * 0.02 * win(J[1], J[2], 0.2)
place(sfx, whoosh(1.0, 0.4, 200, 1500), J[1] + 0.05, 0.3)
for i in range(130):
    at = 25.3 + rng.uniform(0, J[2] - 25.4)
    place(sfx, blip(84 + int(rng.integers(0, 12)), 0.04, "sine"), at, 0.035)
place(sfx, sparkle(0.6, 84), 25.3, 0.25)
place(sfx, whoosh(1.0, 0.8, 120, 900), J[2] - 0.8, 0.4)
# O. the office: room tone, keys, the reveal, money flutter, the falling chart
room = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
room /= np.abs(room).max()
sfx += room * 0.03 * win(J[2], J[3], 0.2)
place(sfx, S(whoosh(0.6, 0.6, 600, 3000), ding(84, 0.8, 0.4)), 29.85, 0.3)              # CUDA lights up
for i in range(8):
    place(sfx, blip(90 + (i % 3) * 2, 0.04, "sine"), 31.3 + i * 0.22, 0.03)              # lab screens
flut = fft_filter(rng.normal(0, 1, N), lo=500, hi=3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * t)))
sfx += flut / np.abs(flut).max() * 0.08 * win(33.6, 35.2, 0.2)                           # banknotes flutter away
place(sfx, whoosh(1.0, 0.6, 200, 1600), 34.3, 0.3)                                      # through the glass
place(sfx, S(tick(2500, 0.02), tick(2500, 0.02)), 36.0, 0.1)                             # a chair creaks
place(sfx, whoosh(1.0, 0.8, 100, 800), J[3] - 0.8, 0.4)
# B. 2012 bedroom: PC fan, keys, ticks for each label, the leaderboard, the trophy
fan = fft_filter(rng.normal(0, 1, N), lo=200, hi=1600)
fan /= np.abs(fan).max()
sfx += fan * 0.035 * win(J[3], J[4], 0.3) * (1 + 0.6 * win(41.6, 42.8, 0.3))
for i in range(14):
    place(sfx, tick(3200, 0.02), 38.7 + i * 0.09 + rng.uniform(0, 0.03), 0.12)          # typing
for k in range(3):
    place(sfx, ding(88 + k * 3, 0.5, 0.3), 40.4 + k * 0.6, 1.0)                           # CAT, DOG, BOAT ticked
place(sfx, whoosh(0.9, 0.7, 500, 3000), 43.05, 0.3)                                       # the bar shoots up
place(sfx, sparkle(0.8, 88), 44.0, 0.35)                                                  # trophy
place(sfx, whoosh(0.7, 0.8, 400, 3000), J[4] - 0.6, 0.35)
# D. the coast: wind, waves, gulls, the little car, brakes, the cheer
wave = fft_filter(rng.normal(0, 1, N), lo=100, hi=1600)
wave /= np.abs(wave).max()
sfx += wave * 0.06 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.12 * t) ** 2) * win(J[4], J[5], 0.3)
for at in [47.0, 48.4, 51.3]:
    place(sfx, tone(np.linspace(1900, 1500, 10), 0.25) * env(int(0.25 * SR), 0.02, 0.15), at, 0.02)
spd = np.clip(1 - np.abs(t - 49.0) / 3.5, 0, 1) * win(J[4], 51.9, 0.2)
car = fft_filter(np.sin(2 * np.pi * np.cumsum(70 + 60 * spd) / SR * 3), hi=600) + 0.3 * fft_filter(rng.normal(0, 1, N), lo=80, hi=500)
sfx += car * 0.05 * win(J[4], 52.0, 0.3) * (0.4 + 0.6 * np.clip(1 - np.abs(t - 49.3) / 1.6, 0, 1))
place(sfx, whoosh(1.2, 0.5, 150, 1500), 48.6, 0.4)                                        # the car passes the camera
place(sfx, sparkle(0.6, 86), 49.9, 0.25)                                                  # the gold box glints
place(sfx, noiseband(0.5, 1500, 4000, 0.05, 0.3) * 0.5, 51.45, 0.08)                     # brakes
place(sfx, thump(110, 40, 22), 51.98, 0.3)                                                # car door
for k in range(10):
    place(sfx, 0.65 * clap(), 52.3 + rng.uniform(0, 0.9), 0.12)                                 # the lab team claps
place(sfx, whoosh(1.0, 0.8, 100, 800), J[5] - 0.8, 0.4)
# H. the server hall: fans and hum, the chat bubble, the rise, the gold power-up
srv = fft_filter(rng.normal(0, 1, N), lo=80, hi=900)
srv /= np.abs(srv).max()
sfx += (srv * 0.06 + hum * 0.012) * win(J[5], J[6], 0.3)
place(sfx, S(thump(300, 200, 40) * 0.5, blip(88, 0.06, "sine")), 55.25, 0.3)              # bubble pops
for k in range(6):
    place(sfx, blip(79, 0.05, "sine"), 55.35 + k * 0.13, 0.04)                             # typing dots
for k in range(13):
    place(sfx, tick(3500, 0.015), 56.15 + k / 22, 0.08)                                     # "Hello, world!" types
place(sfx, whoosh(1.8, 0.6, 150, 1400), 57.0, 0.4)                                         # rise over the racks
nn = int(0.6 * SR)
place(sfx, tone(np.linspace(200, 700, 20), 0.6, "sine") * env(nn, 0.4, 0.1) * 0.15, 59.0)  # power-up
place(sfx, sparkle(0.9, 88), 59.55, 0.3)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[6] - 0.7, 0.35)
# A. the ending: crowd murmur, digging, coins, the shovel, the board, fireworks, the march off
crowd = fft_filter(rng.normal(0, 1, N), lo=250, hi=1500)
crowd /= np.abs(crowd).max()
sfx += crowd * 0.05 * win(J[6], 66.5, 0.4)
for i in range(3):                                                                         # spades into dirt (match the dig cycle)
    tt0 = 60.4
    while tt0 < 66.0:
        ph = (5 * tt0 + i * 2) % (2 * np.pi)
        tt0 += 0.02
        if abs(ph) < 0.05:
            place(sfx, S(noiseband(0.22, 300, 2500, 0.005, 0.18), thump(120, 30, 30) * 0.4), tt0, 0.12 if 62.0 < tt0 < 64.5 else 0.05)
            tt0 += 0.5
place(sfx, whoosh(0.6, 0.6, 400, 2500), 64.45, 0.3)                                        # the shovel handed over
for k in range(6):
    place(sfx, ding(96 + (k % 3), 0.25, 0.15), 64.9 + k * 0.08, 1.0)                        # gold coins clink
for at in [67.3, 67.9, 68.4, 68.9]:
    place(sfx, S(tick(3000, 0.03), ding(84, 0.4, 0.25)), at, 1.0)                           # the board steps up
place(sfx, S(ding(91, 1.2, 0.35), sparkle(0.6, 91)), 69.5, 1.0)                            # $5 TRILLION
for tb in [69.95, 70.35, 70.8, 71.3, 71.9, 72.5]:                                          # fireworks: whistle up, bang, crackle
    place(sfx, tone(np.linspace(500, 1000, 20), 0.55) * env(int(0.55 * SR), 0.05, 0.1) * 0.25, tb - 0.55, 0.15)
    place(sfx, S(thump(50, 40, 6), fft_filter(rng.normal(0, 1, int(0.8 * SR)), lo=60, hi=1200) * np.exp(-np.arange(int(0.8 * SR)) / SR * 5) * 0.5), tb, 0.35)
    for k in range(12):
        place(sfx, tick(5000, 0.015), tb + 0.3 + rng.uniform(0, 1.0), 0.08)
for k in range(22):
    place(sfx, 0.65 * clap(), 70.0 + rng.uniform(0, 1.8), 0.13)                                    # miners cheer
for i in range(int((73.6 - 71.9) / 0.16)):
    place(sfx, S(thump(110, 30, 38) * 0.5, tick(1500, 0.03) * 0.4), 71.9 + i * 0.16, 0.12)  # boots marching off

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
