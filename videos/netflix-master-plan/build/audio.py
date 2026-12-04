"""Music + SFX (numpy) mixed with the Storyteller E narration, for "Netflix's Master Plan" v2 (81.0 s, loops).

v2: a 5.22 s cold open in the 2000 boardroom. Story cues below stay in STORY time (buffers of the story length) and are
placed CO s later; the boardroom cold open + ending is ONE continuous cue (loop time c = -3.14 .. CO) split across the
end and the start of the video, so the loop is seamless.

One theme (A minor rising to C major) on a soft felt piano, a new colour per world: plaza = pedalled arpeggio,
1997 town = playful staccato, 1998 office = bright arpeggio, video store = grumpy staccato then relief,
Dallas = quiet tension, 2001 = sparse music box, tunnel = rippling sixteenths, 2007 = bright piano up a fourth,
dusk = slow felt pad, film set = building staccato, night city = full piano + pad, Oregon = gentle music box.
House sound rules (user): soft piano only, no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music low-passed at 4.5 kHz and ducked 70 % under the voice; SFX low-passed at 5 kHz; chimes an octave lower;
clean -2 dBFS limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted:
the takes are placed at events.json and only levelled.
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
CO = float(EVENTS.get("cold", 0.0))           # the cold open (scene time 0..CO)
DUR_F = float(EVENTS["scene_end"])            # the whole video
NF = int(round(SR * DUR_F))
DUR = DUR_F - CO                              # the story (story time 0..DUR)
N = int(SR * DUR)
V = EVENTS["vo"]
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
# A. the hook: pedalled piano arpeggio, a warm chord on "giant"
music += groove(0.0, J[0], "piano", 0.9) * win(-1, J[0] + 0.05, 0.05)
place(music, chord([45, 57, 64, 69, 72], 1.6, 0.6), 4.44, 0.3)                    # "giant."
# B. 1997 town: playful staccato; a run up into the mailbox, music box for the flight, the "one piece" chord
music += groove(J[0] + 0.05, 10.2, "stacc", 0.9) * win(J[0], 10.25, 0.08)
run([60, 64, 67, 72], 10.1, 0.08, 0.45, 0.2, music)                                # into the chute
music += groove(10.35, 12.1, "music_box", 0.9, drums=False, k0=8) * win(10.3, 12.15, 0.1)
place(music, piano(48, 1.2, 0.45), 12.1, 0.25)                                     # it lands
music += swell(12.4, 13.05, [60, 64, 67], 0.03)
place(music, chord([48, 60, 64, 67, 72], 1.6, 0.6), 13.1, 0.32)                    # "in one piece!"
music += groove(13.4, J[1], "stacc", 1.0, k0=16) * win(13.35, J[1], 0.08)
# C. 1998: bright arpeggio, up a minor third; a little flourish as the envelopes fly
music += groove(J[1] + 0.05, J[2], "piano", 1.0, transpose=3) * win(J[1], J[2], 0.1)
run([72, 76, 79, 84, 79, 84], 17.3, 0.09, 0.4, 0.16, music)
# D. the video store: hold back under "Late fees?! Again?!", grumpy staccato, the stamp, relief
place(music, piano(40, 1.6, 0.5), 19.3, 0.28)
music += groove(21.1, 23.1, "stacc", 0.8, drums=False, transpose=-1) * win(21.05, 23.1, 0.1)
place(music, chord([45, 52, 57, 60], 1.0, 0.55), 23.15, 0.3)                        # SMASH
place(music, chord([48, 60, 64, 67, 72], 1.6, 0.6), 23.9, 0.3)                      # one monthly price
music += groove(24.2, J[3], "stacc", 1.0) * win(24.15, J[3], 0.1)
# E. Dallas: high-floor pad, quiet staccato, tension at the offer, low plunk at the laugh, run down for "no", the crash
music += pad(J[3] + 0.05, 30.4, 1.0, transpose=12) * win(J[3], 30.4, 0.3)
music += groove(27.0, 30.4, "stacc", 0.7, drums=False) * win(27.0, 30.45, 0.1)
music += swell(30.5, 32.85, [57, 60, 64], 0.03)
place(music, piano(40, 1.6, 0.5), 32.9, 0.3)                                        # the boss tries not to laugh
music += groove(33.2, 35.2, "stacc", 0.55, drums=False, mel=False, transpose=-1) * win(33.2, 35.25, 0.1)
run([64, 62, 60, 57], 35.35, 0.15, 0.4, 0.2, music)                                  # "no."
music += swell(36.5, 37.25, [57, 64, 69], 0.03)                                      # the chart climbs...
run([69, 67, 64, 62, 60, 57, 55, 52, 48], 37.3, 0.1, 0.4, 0.2, music)                 # ...and crashes
place(music, piano(33, 2.0, 0.5), 38.15, 0.3)
# C. 2001: a sparse, grey music box over a low pad
music += pad(J[4] + 0.05, J[5], 0.9, transpose=-12) * win(J[4], J[5], 0.3)
music += groove(J[4] + 0.2, 41.2, "music_box", 0.8, drums=False, mel=False, step=1.0, transpose=-3) * win(J[4], 41.25, 0.1)
place(music, chord([45, 57, 60, 64], 1.4, 0.5), 41.0, 0.25)                           # "But you spotted something"
# F. the tunnel: rippling sixteenths, faster and brighter
music += groove(J[5] + 0.05, J[6], "flow", 1.0, drums=True, step=0.25) * win(J[5], J[6], 0.1)
music += swell(43.0, J[6], [57, 64, 69, 72], 0.04)
# G. 2007 living room: bright, up a fourth; a chord on play
music += groove(J[6] + 0.05, J[7], "piano", 1.0, transpose=5) * win(J[6], J[7], 0.1)
place(music, chord([41, 53, 60, 65, 69], 1.6, 0.6), 46.7, 0.3)                        # streaming
# A. dusk: a slow minor pad, a sad run down on "bankrupt"
music += pad(J[7] + 0.05, J[8], 1.1) * win(J[7], J[8], 0.3)
music += groove(J[7] + 0.1, 52.3, "music_box", 0.7, drums=False, mel=False, step=1.0) * win(J[7], 52.35, 0.1)
run([69, 67, 64, 60, 57], 52.4, 0.14, 0.4, 0.2, music)
place(music, piano(33, 2.0, 0.5), 53.1, 0.3)
# H. film set: staccato building, a big chord as the clapper snaps
music += groove(J[8] + 0.05, 58.0, "stacc", 0.85, drums=False) * win(J[8], 58.05, 0.1)
place(music, chord([48, 60, 64, 67, 72], 1.4, 0.55), 56.75, 0.22)                    # the other shows go dark
music += swell(57.3, 58.05, [55, 59, 62], 0.03)
place(music, chord([45, 57, 64, 69, 72, 76], 1.8, 0.62), 58.06, 0.32)               # "start making your own"
music += groove(58.2, J[9], "piano", 1.0) * win(58.15, J[9], 0.1)
# I. night city: full piano + pad, the counter, the "$50 million?" hush, the billions chord
music += groove(J[9] + 0.05, 63.9, "piano", 1.0, transpose=3) * win(J[9], 63.95, 0.1)
music += pad(J[9] + 0.05, J[10], 0.8) * win(J[9], J[10], 0.3)
place(music, chord([48, 60, 64, 67, 72], 1.6, 0.6), 62.7, 0.3)                       # 325,000,000+
music += groove(64.0, 66.4, "stacc", 0.55, drums=False, mel=False) * win(63.95, 66.45, 0.1)
music += swell(66.4, 67.5, [57, 64, 69], 0.04)
place(music, chord([33, 45, 57, 64, 69, 72, 76], 2.2, 0.66), 67.54, 0.34)          # "billions."
# J. Oregon: gentle music box over a warm pad
music += pad(J[10] + 0.05, J[11], 0.9) * win(J[10], J[11], 0.3)
music += groove(J[10] + 0.1, J[11], "music_box", 0.9, drums=False) * win(J[10], J[11], 0.1)

# ----------------------------------------------------------------- SFX (cues mirror lib/world.js); no claps, nothing harsh
sfx = np.zeros(N)
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
room = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
room /= np.abs(room).max()


def chirp(at, g=0.015, f0=2200):
    n = int(0.12 * SR)
    place(sfx, tone(np.linspace(f0, f0 * 1.3, 8), 0.12) * env(n, 0.01, 0.08), at, g)


def flutter(t0, t1, g=0.06, rate=16):
    fl = fft_filter(rng.normal(0, 1, N), lo=500, hi=2800) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t)))
    return fl / np.abs(fl).max() * g * win(t0, t1, 0.2)


def pop(at, g=0.25):
    place(sfx, S(thump(300, 200, 40) * 0.5, blip(84, 0.06)), at, g)


def soft_hit(at, g=0.3):       # a soft, low "no" thud (instead of a buzzer)
    place(sfx, S(thump(80, 40, 14), tone(np.linspace(220, 160, 10), 0.3) * env(int(0.3 * SR), 0.01, 0.2) * 0.3), at, g)


# A. the plaza (hook + ending): air, the envelope's glint, the whip up, pins popping
sfx += air * 0.05 * win(-1, J[0], 0.1)
place(sfx, sparkle(0.7, 86), 0.05, 0.3)
place(sfx, whoosh(0.9, 0.55, 250, 1800), 3.0, 0.35)                            # whip up to the sign
for i in range(22):
    place(sfx, blip(79 + (i % 5) * 2, 0.04), 3.6 + i * 0.065, 0.03)           # the pins pop in
place(sfx, whoosh(0.7, 0.7, 300, 2500), J[0] - 0.5, 0.35)
# B. 1997 town: breeze, gulls far off, the mailbox, the flight, the landing, the tear, the shine, the high-five
sfx += air * 0.06 * win(J[0], J[1], 0.2)
for at in [6.0, 7.7, 9.0, 12.8]:
    chirp(at, 0.012, 1900)
place(sfx, sparkle(0.5, 86), 5.4, 0.18)                                          # the CD
place(sfx, noiseband(0.25, 900, 2500, 0.02, 0.15), 8.6, 0.05)                    # CD into the envelope
place(sfx, S(thump(160, 40, 25), tick(2200, 0.03)), 10.2, 0.3)                   # into the chute: metal flap
place(sfx, whoosh(1.8, 0.5, 200, 1500), 10.3, 0.45)                              # the flight
sfx += flutter(10.4, 11.9, 0.035, 12)
place(sfx, thump(120, 30, 30), 12.05, 0.25)                                      # it lands on the mat
place(sfx, noiseband(0.35, 1000, 3000, 0.02, 0.2), 12.6, 0.06)                   # paper tear
place(sfx, sparkle(0.7, 88), 13.1, 0.3)                                          # the CD shines
place(sfx, thump(150, 50, 30), 13.85, 0.35)                                      # high-five (a soft slap, no clap)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[1] - 0.7, 0.35)
# C. 1998 office: room tone, CRT hum, typing, the envelope flock out of the window
sfx += room * 0.03 * win(J[1], J[2], 0.2) + tone(60, DUR) * 0.006 * win(J[1], 16.6, 0.2)
for i in range(16):
    place(sfx, tick(2600, 0.02), 14.6 + i * 0.1 + rng.uniform(0, 0.03), 0.1)    # typing
sfx += flutter(17.25, 19.0, 0.09, 18)
place(sfx, whoosh(1.4, 0.4, 300, 2000), 17.3, 0.35)
place(sfx, whoosh(1.0, 0.8, 100, 800), J[2] - 0.8, 0.4)
# D. the video store: murmur, the receipt unrolling, the stamp, the shatter, the pop, the due dates
murmur = fft_filter(rng.normal(0, 1, N), lo=200, hi=1300)
murmur /= np.abs(murmur).max()
sfx += murmur * 0.025 * win(J[2], J[3], 0.3)
place(sfx, noiseband(1.2, 700, 2200, 0.05, 0.3), 19.25, 0.07)                    # receipt unrolls
place(sfx, whoosh(0.5, 0.7, 300, 1800), 22.7, 0.25)                              # stamp up
place(sfx, S(thump(60, 50, 10), thump(140, 40, 30) * 0.5), 23.15, 0.5)           # STAMP
for i in range(24):
    place(sfx, tick(4200, 0.02), 23.17 + rng.uniform(0, 0.7), 0.09)              # pieces scatter (soft, low-passed)
for i in range(10):
    place(sfx, thump(260, 40, 45), 23.6 + rng.uniform(0, 0.9), 0.05)             # pieces land
pop(23.9, 0.3)                                                                    # ONE MONTHLY PRICE
place(sfx, ding(84, 0.8, 0.3), 24.0, 1.0)
sfx += flutter(25.35, 26.1, 0.07, 14)                                             # due dates fly off
place(sfx, whoosh(1.0, 0.8, 100, 800), J[3] - 0.8, 0.4)
# E. Dallas: high wind on the fly-in, quiet boardroom, the folder, the crash
sfx += air * 0.09 * win(J[3], 29.3, 0.3) + room * 0.025 * win(29.2, 36.4, 0.3)
place(sfx, whoosh(2.4, 0.5, 150, 1200), 26.5, 0.45)
place(sfx, noiseband(1.0, 600, 2000, 0.1, 0.4), 30.6, 0.06)                     # folder slides over
place(sfx, S(tick(2000, 0.02), tick(2000, 0.02)), 33.0, 0.08)                    # a chair creaks
place(sfx, noiseband(0.7, 600, 2000, 0.1, 0.3), 35.45, 0.06)                    # ...and slides back
soft_hit(35.64, 0.25)                                                             # "no"
place(sfx, whoosh(1.0, 0.5, 200, 1600), 36.2, 0.35)                              # out through the glass
nn = int(0.55 * SR)
place(sfx, tone(np.linspace(300, 520, 20), 0.55) * env(nn, 0.2, 0.1) * 0.12, 36.75)   # the line climbs
nn = int(0.9 * SR)
place(sfx, tone(np.linspace(520, 120, 30), 0.9) * env(nn, 0.02, 0.3) * 0.14, 37.3)    # ...and crashes
place(sfx, thump(50, 40, 6), 38.15, 0.4)
place(sfx, whoosh(0.9, 0.8, 100, 800), J[4] - 0.8, 0.4)
# C. 2001: quiet room, boxes lifted, footsteps out, monitors switched off, the slow loading
sfx += room * 0.03 * win(J[4], J[5], 0.2)
for at in [39.0, 39.15]:
    place(sfx, thump(110, 30, 30), at, 0.2)                                     # boxes lifted
for i in range(12):
    place(sfx, S(thump(120, 30, 38) * 0.5, tick(1500, 0.03) * 0.3), 39.3 + i * 0.15, 0.08)   # steps
for at in [39.45, 39.55]:
    place(sfx, S(tick(1800, 0.02), blip(60, 0.05)), at, 0.12)                    # monitors off
for i in range(6):
    place(sfx, blip(72, 0.05), 40.9 + i * 0.16, 0.02)                            # loading...
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[5] - 0.7, 0.35)
# F. the tunnel: rushing air, hum, a chime as each year gate passes
sfx += (fft_filter(rng.normal(0, 1, N), lo=200, hi=2500) * 0.5 / 3 + tone(55, DUR) * 0.02) * win(J[5], J[6], 0.15) * np.clip((t - J[5]) / 2.5, 0.3, 1)
for at in [42.84, 43.75, 44.55]:
    place(sfx, S(whoosh(0.5, 0.5, 400, 2500), ding(84, 0.5, 0.3)), at - 0.2, 0.3)
# G. 2007: cosy room, the remote, the play chime, the movie's soft sound, icons pop and get crossed out
sfx += room * 0.02 * win(J[6], J[7], 0.2)
place(sfx, whoosh(1.0, 0.3, 300, 2000), J[6] + 0.02, 0.3)                        # out of the TV
place(sfx, tick(1800, 0.03), 46.4, 0.2)                                          # remote click
place(sfx, ding(79, 0.8, 0.3), 46.5, 1.0)                                        # play
place(sfx, fft_filter(rng.normal(0, 1, int(3.4 * SR)), lo=200, hi=900) * env(int(3.4 * SR), 0.5, 0.5) * 0.02, 46.75)
for k, tt in enumerate([47.75, 48.6, 49.45]):
    pop(tt - 0.35, 0.2)
    soft_hit(tt, 0.2)
place(sfx, whoosh(1.0, 0.8, 100, 800), J[7] - 0.8, 0.4)
# A. dusk: evening crickets, the windows switch off, the sign flickers, the banner drops, the pins go out
crick = np.zeros(N)
for i in range(16):
    at = J[7] + rng.uniform(0, 3.2)
    n = int(0.25 * SR)
    place(crick, tone(2400, 0.25) * (np.sin(2 * np.pi * 30 * np.arange(n) / SR) > 0.3) * env(n, 0.01, 0.05), at, 0.6)
sfx += crick * 0.006 + air * 0.04 * win(J[7], J[8], 0.2)
for i in range(6):
    place(sfx, S(thump(90, 30, 30), tick(1500, 0.03) * 0.4), 50.6 + i * 0.22, 0.18)   # big lights clunk off
sfx += tone(120, DUR) * 0.01 * win(52.55, 52.8, 0.03) * (np.sin(2 * np.pi * 15 * t) > 0)
place(sfx, whoosh(0.6, 0.6, 200, 1500), 51.85, 0.3)                              # the banner drops
place(sfx, thump(100, 40, 20), 52.3, 0.3)
for i in range(30):
    place(sfx, blip(76 - (i % 5) * 2, 0.04), 52.3 + i * 0.03, 0.02)             # pins blink out
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[8] - 0.7, 0.35)
# H. the film set: studio hush, the show wall switches off, the clapper, the cameras roll
sfx += room * 0.03 * win(J[8], J[9], 0.2)
for k in range(12):
    place(sfx, S(thump(100, 30, 40), tick(1200, 0.02) * 0.3), 56.6 + k * 0.05, 0.08)
place(sfx, S(thump(420, 80, 60), tick(2600, 0.02)), 58.05, 0.45)                  # the clapper's clack (wood, not a hand clap)
sfx += fft_filter(tone(140, DUR, "tri"), hi=600) * 0.008 * win(58.3, J[9], 0.2)  # camera motor
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[9] - 0.7, 0.35)
# I. night city: traffic far below, the counter, the flip, the roll to billions
traffic = fft_filter(rng.normal(0, 1, N), lo=80, hi=700)
traffic /= np.abs(traffic).max()
sfx += traffic * 0.05 * win(J[9], J[10], 0.3) + air * 0.04 * win(61.5, J[10], 0.4)
place(sfx, whoosh(1.6, 0.5, 150, 1400), 61.0, 0.35)                              # rise over the city
for i in range(50):
    place(sfx, tick(3200, 0.015), 60.6 + i * 0.042, 0.06)                        # counter rolls
place(sfx, ding(84, 1.0, 0.3), 62.72, 1.0)                                       # 325,000,000+
place(sfx, whoosh(0.6, 0.6, 300, 2000), 63.7, 0.25)                              # flips to $50,000,000
for i in range(24):
    place(sfx, tick(3200, 0.015), 66.45 + i * 0.04, 0.06)
place(sfx, S(ding(84, 1.2, 0.35), sparkle(0.6, 86)), 67.45, 1.0)                 # HUNDREDS OF BILLIONS
place(sfx, whoosh(1.0, 0.8, 100, 800), J[10] - 0.8, 0.4)
# J. Oregon: forest wind, a bird, the neon OPEN buzz
sfx += air * 0.06 * win(J[10], J[11], 0.3)
for at in [69.2, 70.4, 71.6]:
    chirp(at, 0.01, 1700)
sfx += tone(120, DUR) * 0.006 * win(70.4, J[11], 0.3)
place(sfx, whoosh(0.8, 0.8, 400, 3000), J[11] - 0.7, 0.35)

# ----------------------------------------------------------------- the boardroom loop cue (cold open + ending)
# loop time c = u - C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = J[11] + CO - DUR_F                       # -3.14: the ending starts at the OPEN-sign flash
LU = CO - C0                                  # cue length
U = lambda c: c - C0
lmus = groove(U(C0) + 0.05, U(1.85), "piano", 0.85) * win(U(C0), U(1.9), 0.08)       # the hook's arpeggio, across the wrap
place(lmus, chord([45, 57, 64, 69, 72], 1.4, 0.55), U(1.84), 0.26)                   # "$50 million"
lmus += swell(U(2.0), U(3.5), [57, 60, 64], 0.03)                                    # the pause...
place(lmus, piano(40, 1.6, 0.5), U(3.54), 0.3)                                       # ...he tries not to laugh
lmus += groove(U(3.7), U(CO), "stacc", 0.55, drums=False, mel=False, transpose=-1) * win(U(3.65), U(CO), 0.08)
lsfx = np.zeros(N)
lsfx += room * 0.025 * win(U(C0), U(CO), 0.25)                                       # quiet boardroom, high up
place(lsfx, sparkle(0.7, 86), U(C0 + 0.15), 0.25)                                   # the CD envelope glints
place(lsfx, noiseband(2.2, 600, 2000, 0.15, 0.6), U(-0.8), 0.06)                     # the folder slides across the table
place(lsfx, S(tick(2000, 0.02), tick(2000, 0.02)), U(3.5), 0.08)                     # a chair creaks as he holds it in
place(lsfx, whoosh(0.8, 0.8, 400, 3000), U(CO - 0.7), 0.35)                          # into the white flash
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
music_f = np.zeros(NF); sfx_f = np.zeros(NF)
for buf, story, loop in ((music_f, music, lmus), (sfx_f, sfx, lsfx)):
    place(buf, story, CO)                                                            # the story, CO s later
    fo = int(0.25 * SR); buf[NF - iU: NF - iU + fo] *= np.linspace(1, 0, fo); buf[NF - iU + fo:] = 0   # story tails fade in the flash
    buf[NF - iU:] += loop[: iU]                                                      # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                     # c >= 0 (+ its ringing tails): the start
music, sfx = music_f, sfx_f
N = NF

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
print("wrote", sys.argv[1], f"{N / SR:.2f}s (cold open {CO:.2f}s)", "music rms", f"{np.sqrt(np.mean((music * 0.5) ** 2)):.4f}", "sfx rms", f"{np.sqrt(np.mean((sfx * 0.45) ** 2)):.4f}", "vo rms", f"{rms_vo:.4f}")
