"""Music + SFX (numpy) mixed with the Kokoro narration, for "Exploding Rats" (55 s, loops).

Cue times mirror lib/world.js (the dark dip into the crate, the furnace, the boiler blast, the white flash).
The mix follows the comfort rules: levelled voices, gentle compressor, no saturation, -2 dBFS limiter, soft highs.
Usage: python3 audio.py <out.wav>
"""
import json
import sys
import wave
from math import sqrt
from pathlib import Path

import numpy as np

SR = 44100
EVENTS = json.loads((Path(__file__).parent / "events.json").read_text())
DUR = float(EVENTS["scene_end"])
N = int(SR * DUR)
G = 9.81
rng = np.random.default_rng(7)
HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
VO2 = HERE / "audio" / "vo2"  # expressive Kokoro voices (tts_kokoro.py); falls back to the Piper takes
t = np.arange(N) / SR


# ----------------------------------------------------------------- helpers
def load(name, rate=1.0):
    path = VO2 / f"{name}.wav" if (VO2 / f"{name}.wav").exists() else VO / f"{name}.wav"
    if path.parent == VO2:
        rate = 1.0  # Kokoro takes are already fitted to the caption timing
    with wave.open(str(path)) as wf:
        sr = wf.getframerate()
        x = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    n_out = int(len(x) * SR / sr / rate)
    return np.interp(np.arange(n_out) * rate * sr / SR, np.arange(len(x)), x)


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i < 0:
        return
    x = x[: len(buf) - i]
    buf[i : i + len(x)] += x * gain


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
    """0..1 window that is 1 between a and b with linear fades."""
    return np.clip((t - a) / fade + 1, 0, 1) * np.clip((b - t) / fade + 1, 0, 1) if fade else ((t >= a) & (t < b)).astype(float)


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
        prev = out[i - p : i - p + k]
        prev2 = out[i - p - 1 : i - p - 1 + k] if i - p - 1 >= 0 else np.concatenate([[0], out[: k - 1]])
        out[i : i + k] = decay * 0.5 * (prev + prev2)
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
        return np.sign(np.sin(ph))
    raise ValueError(kind)


def kick(f0=55, amt=90):
    n = int(0.25 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 30)) / SR) * np.exp(-tt * 14)


def tom(f0=110):
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-tt * 25))) / SR) * np.exp(-tt * 11)
    return body + 0.15 * fft_filter(rng.normal(0, 1, n), lo=300, hi=3000) * np.exp(-tt * 40)


def hat(d=0.05):
    return fft_filter(rng.uniform(-1, 1, int(d * SR)), lo=5000, hi=9000) * np.exp(-np.arange(int(d * SR)) / SR * 70)




def whoosh(dur, peak=0.5, lo=200, hi=1800):
    n = int(dur * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)
    tt = np.linspace(0, 1, n)
    e = np.exp(-((tt - peak) ** 2) / 0.04)
    bright = fft_filter(rng.normal(0, 1, n), lo=1500, hi=4000) * e ** 2
    return (x * e + 0.12 * bright) / max(1e-9, np.abs(x * e).max()) * 0.6



def thump(f0=70, amt=60, dec=16):
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 25)) / SR) * np.exp(-tt * dec)



def squeak(f0=2200, d=0.09, up=1.4):
    """a cartoon bat squeak, pitched low enough to stay comfortable."""
    n = int(d * SR)
    f = np.linspace(f0, f0 * up, n) * (1 + 0.04 * np.sin(np.arange(n) / SR * 2 * np.pi * 40))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.008, 0.05)


def flutter(d, rate=22, lo=300, hi=2600, amt=1.0):
    """many wings: noise chopped at wingbeat rate."""
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)
    am = 0.55 + 0.45 * np.sin(2 * np.pi * rate * np.arange(n) / SR + rng.uniform(0, 6)) ** 2
    return x / (np.abs(x).max() + 1e-9) * am * amt


def tick(f=1800, d=0.025):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=900, hi=f) * np.exp(-np.linspace(0, 10, n))


def noiseband(d, lo, hi, a=0.05, r=0.2):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi) * env(n, a, r)




def S(*xs):
    """sum sounds of different lengths."""
    n = max(len(x) for x in xs)
    out = np.zeros(n)
    for x in xs:
        out[: len(x)] += x
    return out

# ----------------------------------------------------------------- timeline (mirrors lib/world.js)
J1, J2, BOOM = 12.7, 22.2, 21.7
V = EVENTS["vo"]

# ----------------------------------------------------------------- music
B = 0.5  # one beat
DM = {"Dm": [50, 53, 57], "A7": [45, 49, 52, 55], "Gm": [43, 46, 50], "Bb": [46, 50, 53]}
SNEAK = ["Dm", "Dm", "Gm", "A7"]
SNEAK_BASS = [38, 45, 41, 45, 43, 50, 45, 49]
SNEAK_MEL = [74, None, 77, 76, 74, None, 69, None, 70, None, 74, 73, 69, None, 73, None]


def sneaky(t0, t1, gain=1.0, mel=True, k0=0):
    """tiptoeing pizzicato in D minor (the 'mischief' theme)."""
    out = np.zeros(N)
    k = k0
    while t0 + (k - k0) * B / 2 < t1:
        at = t0 + (k - k0) * B / 2
        if k % 2 == 0:
            place(out, pluck(midi(SNEAK_BASS[(k // 2) % 8]), 0.35, 0.35, 0.995), at, 0.42 * gain)
        else:
            for m in DM[SNEAK[(k // 8) % 4]][1:]:
                place(out, pluck(midi(m), 0.16, 0.5, 0.985), at, 0.13 * gain)
        m = SNEAK_MEL[k % 16]
        if m and mel:
            place(out, pluck(midi(m), 0.22, 0.55, 0.992), at, 0.22 * gain)
        k += 1
    return out


def tense(t0, t1, gain=1.0, step=0.25):
    """low ostinato (D - Eb) with a heartbeat kick: something is about to go wrong."""
    out = np.zeros(N)
    k = 0
    while t0 + k * step < t1:
        at = t0 + k * step
        place(out, pluck(midi([38, 38, 39, 38][k % 4]), 0.3, 0.3, 0.994), at, 0.4 * gain)
        if k % 4 == 0:
            place(out, kick(50, 50), at, 0.35 * gain)
        k += 1
    return out


def march(t0, t1, gain=1.0, bpm=120, key=46):
    """a pompous little military march (Bb major): snare rolls, oom-pah bass, a brassy tune."""
    out = np.zeros(N)
    b = 60 / bpm
    tune = [0, None, 4, 7, 12, None, 7, None, 9, 7, 5, 4, 2, None, 7, None]
    k = 0
    while t0 + k * b / 2 < t1:
        at = t0 + k * b / 2
        if k % 2 == 0:
            place(out, pluck(midi(key - 12 + (0 if (k // 2) % 2 == 0 else 7)), 0.3, 0.3, 0.995), at, 0.45 * gain)
        else:
            for m in (key + 4, key + 7):
                place(out, pluck(midi(m), 0.12, 0.5, 0.98), at, 0.1 * gain)
        place(out, hat(0.04), at, 0.12 * gain)
        if k % 8 in (2, 6):
            sn = fft_filter(rng.normal(0, 1, int(0.12 * SR)), lo=800, hi=5000) * np.exp(-np.arange(int(0.12 * SR)) / SR * 30)
            place(out, sn, at, 0.22 * gain)
        m = tune[k % 16]
        if m is not None:
            nn = int(0.24 * SR)
            br = fft_filter(tone(midi(key + 12 + m), 0.24, "saw"), hi=1800) * env(nn, 0.015, 0.08)
            place(out, br, at, 0.09 * gain)
        k += 1
    return out


def stab(ms, dur=0.6, g=1.0):
    n = int(dur * SR)
    return sum(fft_filter(tone(midi(m) * np.ones(2), dur, "saw"), hi=2200) for m in ms) * env(n, 0.005, dur * 0.7) * g


music = np.zeros(N)
# A. the workshop: the mischief theme
music += sneaky(0.0, 12.5) * win(-1, 12.55, 0.15)
place(music, stab([50, 57, 62, 65], 0.7, 0.08), 3.0)              # "...out of a dead rat."
for i, m in enumerate([74, 78, 81]):                                # boffin's proud glint
    place(music, pluck(midi(m), 0.5, 0.6, 0.997), 4.42 + i * 0.07, 0.2)
# B. the plan: a low, tense ostinato
music += tense(J1 + 0.1, 16.85) * win(J1, 16.9, 0.1)
place(music, pluck(midi(62), 0.8, 0.5, 0.997), 16.95, 0.25)        # "What does he do?" - everything stops
place(music, pluck(midi(63), 0.8, 0.5, 0.997), 17.45, 0.2)
music += sneaky(17.95, 19.4, 0.9, k0=8) * win(17.9, 19.45, 0.05)  # "He shovels it into the fire."
n = int((BOOM - 19.45) * SR)                                       # pressure: a rising tremolo cluster
cl = sum(fft_filter(tone(np.linspace(midi(m), midi(m + 7), 4), BOOM - 19.45, "saw"), hi=2500) for m in [50, 53, 56])
cl *= (0.6 + 0.4 * np.sin(2 * np.pi * 14 * np.arange(n) / SR)) * np.linspace(0.1, 1, n) ** 2
place(music, cl * 0.12, 19.45)
# C. what really happened: a pompous march...
music += march(J2 + 0.3, 29.35) * win(J2 + 0.2, 29.4, 0.3)
place(music, stab([46, 53, 58, 61], 0.9, 0.1), V["off1"] + 1.1)     # "...full of EXPLOSIVES!"
pad = sum(tone(midi(m), 2.0) for m in [50, 53, 57]) * env(int(2.0 * SR), 0.6, 0.8)
place(music, pad * 0.06, 31.7)                                     # "The plan had failed..."
place(music, stab([50, 54, 57, 61], 0.8, 0.06), 33.15)            # "...or had it?"
music += march(34.25, 43.75, 1.0, bpm=168, key=45) * win(34.2, 43.8, 0.2)   # panic: the march, double-time
music += tense(43.85, 47.0, 0.8, step=0.3) * win(43.8, 47.05, 0.2)          # hunting rats that don't exist
music += sneaky(47.0, DUR + 1, 1.0) * win(46.9, DUR + 2, 0.4)              # the mischief theme returns: loops to the start
place(music, pluck(midi(81), 0.6, 0.6, 0.997), 53.05, 0.22)                 # the wink
place(music, pluck(midi(86), 0.6, 0.6, 0.997), 53.12, 0.16)

# ----------------------------------------------------------------- SFX
sfx = np.zeros(N)
# A. workshop room tone, a slow clock, the desk lamp's hum
sfx += fft_filter(rng.normal(0, 1, N), lo=80, hi=500) * 0.02 * win(-1, J1, 0.2)
sfx += tone(100, DUR) * 0.004 * win(-1, J1, 0.2)
for i in range(13):
    place(sfx, tick(2400, 0.03), 0.25 + i * 1.0, 0.1)
place(sfx, whoosh(0.6, 0.6, 300, 1600), 3.0, 0.35)                 # whip to the boffin
place(sfx, whoosh(0.6, 0.6, 300, 1600), 6.65, 0.3)                 # back to the rat
nn = int(0.9 * SR)                                                  # putty squished into the belly
sq = fft_filter(rng.normal(0, 1, nn), lo=150, hi=900) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * np.arange(nn) / SR)) * env(nn, 0.1, 0.3)
place(sfx, sq, 8.0, 0.25)
for i in range(7):                                                  # stitches: needle pricks + thread pulls
    at = 9.65 + i * 0.18
    place(sfx, tick(3000, 0.015), at, 0.12)
    place(sfx, noiseband(0.12, 1500, 4500, 0.03, 0.08), at + 0.06, 0.05)
place(sfx, whoosh(0.7, 0.5, 300, 2000), 11.05, 0.35)               # flicked into the crate
place(sfx, S(thump(90, 40, 22), noiseband(0.25, 600, 3000, 0.005, 0.2) * 0.4), 11.75, 0.35)
place(sfx, whoosh(1.0, 0.75, 120, 900), J1 - 0.75, 0.4)             # push into the dark crate
# B. the boiler room: furnace roar + hiss
roar = fft_filter(rng.normal(0, 1, N), lo=40, hi=400); roar /= np.abs(roar).max()
sfx += roar * 0.12 * win(J1, J2, 0.25) + roar * 0.07 * win(40.4, 47.2, 0.3)
place(sfx, whoosh(0.5, 0.85, 1200, 4000) * 0.5, 13.35, 0.3)        # the rat drops...
place(sfx, S(thump(80, 40, 20), noiseband(0.3, 300, 2500, 0.005, 0.25) * 0.5), 13.72, 0.45)  # ...onto the coal
for i in range(4):
    place(sfx, S(thump(120, 30, 40) * 0.7, tick(1500, 0.03)), 14.95 + i * 0.25, 0.3)  # stoker's boots
place(sfx, noiseband(0.45, 400, 3500, 0.03, 0.2), 17.95, 0.35)     # shovel into the coal
place(sfx, tone(np.linspace(520, 380, 20), 0.35) * env(int(0.35 * SR), 0.02, 0.2), 18.15, 0.05)  # door creak
place(sfx, whoosh(0.5, 0.6, 400, 2500), 18.6, 0.4)                 # toss
nn = int(1.2 * SR)
place(sfx, fft_filter(rng.normal(0, 1, nn), lo=80, hi=1400) * env(nn, 0.02, 1.0), 18.95, 0.5)  # WHOOMPH: the fire flares
place(sfx, S(thump(150, 60, 18), tick(2200, 0.06)), 19.35, 0.4)      # door clangs shut
nn = int((BOOM - 19.6) * SR)                                       # steam hiss rising
place(sfx, fft_filter(rng.normal(0, 1, nn), lo=2500, hi=6500) * np.linspace(0, 1, nn) ** 2, 19.6, 0.22)
nn = int((BOOM - 20.2) * SR)                                       # the boiler groans and rattles
gr = fft_filter(rng.normal(0, 1, nn), lo=40, hi=300) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * np.arange(nn) / SR)) * np.linspace(0.2, 1, nn)
place(sfx, gr, 20.2, 0.35)
for i in range(24):                                                # rivets ping off
    place(sfx, tone(np.linspace(2600, 1800, 5), 0.08) * np.exp(-np.arange(int(0.08 * SR)) / SR * 50), 20.7 + i * 0.04, 0.08)
nn = int(2.4 * SR); tt = np.arange(nn) / SR                         # BOOM (cut by the white flash at J2)
boom = np.sin(2 * np.pi * np.cumsum(38 + 50 * np.exp(-tt * 3)) / SR) * np.exp(-tt * 1.3)
blast = fft_filter(rng.normal(0, 1, nn), lo=40, hi=1800) * np.exp(-tt * 2.2)
place(sfx, (boom * 0.9 + blast * 0.6) * np.clip(1 - (tt - 1.0) / 1.2, 0.15, 1), BOOM, 0.9)
nn = int(1.6 * SR)
place(sfx, sum(tone(f, 1.6) for f in [880, 1320]) * env(nn, 0.3, 1.2) * 0.4, J2, 0.03)  # soft white-out shimmer
# C. courtyard: wind + far birds
wind = fft_filter(rng.normal(0, 1, N), lo=150, hi=900); wind /= np.abs(wind).max()
sfx += wind * 0.05 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.15 * t)) * win(J2, 36.4, 0.4)
for at in [23.5, 24.6, 27.0, 32.4]:
    place(sfx, tone(np.linspace(2600, 3100, 8), 0.12) * env(int(0.12 * SR), 0.02, 0.06), at, 0.025)
cart = fft_filter(rng.normal(0, 1, N), lo=200, hi=1400) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7 * t)))
sfx += cart * 0.035 * win(J2 + 0.2, 25.7, 0.4)                       # cart wheels on cobbles
for i in range(8):
    place(sfx, S(thump(110, 30, 38) * 0.6, tick(1600, 0.03) * 0.5), 25.45 + i * 0.25, 0.25)  # officer's boots
place(sfx, tone(np.linspace(300, 220, 30), 0.5) * env(int(0.5 * SR), 0.05, 0.3) * fft_filter(rng.normal(0, 1, int(0.5 * SR)), lo=200, hi=2000), 27.7, 0.15)  # crowbar strain
place(sfx, S(noiseband(0.3, 300, 3500, 0.002, 0.25), thump(140, 50, 25) * 0.5), 28.25, 0.45)  # CRACK: lid off
place(sfx, whoosh(0.9, 0.6, 200, 1500), 32.3, 0.3)                 # rise over the roof
for i in range(14):
    place(sfx, S(thump(120, 30, 40) * 0.6, tick(1600, 0.03) * 0.5), 34.35 + i * 0.15, 0.22)  # running boots
bell = np.zeros(N)                                                  # the alarm bell
for i in range(int((41.2 - 34.6) / 0.12)):
    place(bell, tone(1250, 0.1) * np.exp(-np.arange(int(0.1 * SR)) / SR * 25) + 0.5 * tone(1890, 0.1) * np.exp(-np.arange(int(0.1 * SR)) / SR * 35), 34.6 + i * 0.12, 1.0)
sfx += bell * 0.045 * win(34.6, 43.7, 0.3) * (1 - 0.6 * win(36.4, 39.2, 0.3))
place(sfx, whoosh(0.8, 0.5, 250, 1800), 35.9, 0.3)                 # in through the window
hall = fft_filter(rng.normal(0, 1, N), lo=150, hi=1100); hall /= np.abs(hall).max()
sfx += hall * 0.03 * (win(36.4, 39.2, 0.3) + win(48.5, DUR + 1, 0.4))  # murmuring cadets
place(sfx, whoosh(1.3, 0.5, 200, 1500), 39.1, 0.35)                # down the corridor
for i in range(5):
    place(sfx, tick(2800, 0.02), 40.7 + i * 0.6, 0.08)             # torch switches / shuffling
for i in range(16):                                                # scurrying rats + squeaks
    at = 41.0 + rng.uniform(0, 6)
    place(sfx, noiseband(0.25, 2000, 5000, 0.02, 0.15) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 30 * np.arange(int(0.25 * SR)) / SR))), at, 0.03)
place(sfx, squeak(1900, 0.12, 1.3), 42.7, 0.05)
place(sfx, squeak(2100, 0.1, 0.8), 44.3, 0.05)                      # the live rat: "...?"
place(sfx, whoosh(1.4, 0.5, 200, 1500), 47.05, 0.35)               # back to the display
place(sfx, S(tick(3500, 0.03), squeak(1600, 0.1, 1.5) * 0.4), 53.1, 0.12)   # wink!

# ----------------------------------------------------------------- narration (start times from events.json)
vo = np.zeros(N)
for key, start in EVENTS["vo"].items():
    x = load(key)
    voiced = x[np.abs(x) > 0.02]
    level = {"off1": 0.1, "off2": 0.1}.get(key, 0.11)
    place(vo, x * level / max(1e-9, np.sqrt(np.mean(voiced ** 2))), start, 1.0)


# ----------------------------------------------------------------- voice polish: even, warm, close, a touch of room
vo = fft_filter(vo, lo=70)
# gentle compressor (3:1 above -24 dBFS RMS, 10 ms attack / 150 ms release) so shouts don't jump out
cw = int(0.01 * SR)
lvl = np.sqrt(np.convolve(vo ** 2, np.ones(cw) / cw, "same")) + 1e-9
thr = 10 ** (-24 / 20)
gain = np.where(lvl > thr, (thr * (lvl / thr) ** (1 / 3)) / lvl, 1.0)
rw = int(0.15 * SR)
gain = -np.convolve(np.pad(-gain, (rw, 0), mode="edge"), np.ones(rw) / rw, "valid")[: len(vo)]  # smoothed release
gain = np.minimum(gain, np.convolve(gain, np.ones(cw) / cw, "same"))
vo = vo * gain
vo = 0.82 * vo + 0.18 * fft_filter(vo, hi=5500)          # soften sibilance a little
ir_n = int(0.35 * SR)
ir = rng.normal(0, 1, ir_n) * np.exp(-np.arange(ir_n) / SR * 14)
ir = fft_filter(ir, lo=300, hi=4000)
room = np.fft.irfft(np.fft.rfft(vo, 2 * N) * np.fft.rfft(ir / np.abs(ir).sum() * 60, 2 * N), 2 * N)[:N]
vo = vo + 0.07 * room / max(1e-9, np.abs(room).max()) * np.abs(vo).max()

# ----------------------------------------------------------------- mix with smooth ducking
win_n = int(0.25 * SR)
vo_env = np.convolve(np.abs(vo), np.ones(win_n) / win_n, "same")
duck = 1 - 0.6 * np.clip(vo_env / 0.04, 0, 1)
music = fft_filter(music, lo=40, hi=8000)
sfx = fft_filter(sfx, lo=40, hi=7000)
mix = vo * 1.0 + music * 0.2 * duck + sfx * 0.5 * (1 - 0.35 * (1 - duck))
mix = 0.75 * mix + 0.25 * fft_filter(mix, hi=6000)         # gentle high shelf: no ear-fatiguing fizz


# loudness: about -16 LUFS for phones (measured with ffmpeg after this), clean peak limiter at -2 dBFS, no distortion
def limiter(x, ceiling=10 ** (-2 / 20), look=int(0.005 * SR), rel=int(0.08 * SR)):
    need = np.minimum(1.0, ceiling / np.maximum(np.abs(x), 1e-9))
    from numpy.lib.stride_tricks import sliding_window_view
    g = sliding_window_view(np.pad(need, (look, look), constant_values=1), 2 * look + 1).min(axis=1)
    out = np.empty_like(g)
    a = np.exp(-1 / rel)
    cur = 1.0
    for i in range(0, len(g), 64):  # block-wise release smoothing
        blk = g[i:i + 64]
        m = blk.min()
        cur = m if m < cur else cur * a ** 64 + m * (1 - a ** 64)
        out[i:i + 64] = np.minimum(cur, blk)
    return x * out


rms_vo = np.sqrt(np.mean(vo[np.abs(vo) > 0.02] ** 2))
mix *= 0.185 / max(1e-9, rms_vo)   # narration sits at a comfortable, consistent level
mix = limiter(mix)
mix *= env(N, 0.0, 0.02)  # no fade: the end loops into the start
stereo = np.stack([mix, mix], axis=1)
out = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(out.tobytes())
print("wrote", sys.argv[1], f"{N / SR:.2f}s")
print(f"cues: dark {J1}, boom {BOOM}, white {J2}")
