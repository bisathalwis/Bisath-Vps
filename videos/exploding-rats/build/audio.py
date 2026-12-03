"""Music + SFX (numpy) mixed with the Kokoro narration, for "Bat Bombs" (49 s, loops).

Cue times mirror lib/world.js (the glint join, the drop, the chute, the boom, the flash).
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


# ----------------------------------------------------------------- timeline (mirrors lib/world.js)
JOIN = 8.3
RELEASE, CHUTE, OPEN = 21.5, 22.9, 23.9
BOOM = 40.05
FLASH = 45.75
TRAY_DOWN = 33.0
ESCAPE = 34.5

# ----------------------------------------------------------------- music
B = 0.5  # one beat
DM = {"Dm": [50, 53, 57], "A7": [45, 49, 52, 55], "Gm": [43, 46, 50], "Bb": [46, 50, 53]}
SNEAK = ["Dm", "Dm", "Gm", "A7"]
SNEAK_BASS = [38, 45, 41, 45, 43, 50, 45, 49]
SNEAK_MEL = [74, None, 77, 76, 74, None, 69, None, 70, None, 74, 73, 69, None, 73, None]


def sneaky(t0, t1, gain=1.0):
    """tiptoeing pizzicato in D minor (the 'mischief' theme)."""
    out = np.zeros(N)
    k = 0
    while t0 + k * B / 2 < t1:
        at = t0 + k * B / 2
        if k % 2 == 0:
            place(out, pluck(midi(SNEAK_BASS[(k // 2) % 8]), 0.35, 0.35, 0.995), at, 0.42 * gain)
        else:
            for m in DM[SNEAK[(k // 8) % 4]][1:]:
                place(out, pluck(midi(m), 0.16, 0.5, 0.985), at, 0.13 * gain)
        m = SNEAK_MEL[k % 16]
        if m:
            place(out, pluck(midi(m), 0.22, 0.55, 0.992), at, 0.22 * gain)
        k += 1
    return out


music = np.zeros(N)
music += sneaky(0.0, 5.9) * win(-1, 5.95, 0.05)
# "Bats?!" stab
stab = sum(fft_filter(tone(midi(m) * np.ones(2), 0.5, "saw"), hi=2200) for m in [50, 57, 62, 65]) * env(int(0.5 * SR), 0.005, 0.35)
place(music, stab, 3.62, 0.09)
# "A dentist's. Seriously." - music stops dead, one ding, then a rising shimmer into the glint
place(music, tone(midi(81), 1.2) * env(int(1.2 * SR), 0.003, 1.0), 6.05, 0.08)
shim = np.zeros(int(1.3 * SR))
for i, m in enumerate([74, 78, 81, 86, 90]):
    seg = tone(midi(m), 0.9) * env(int(0.9 * SR), 0.01, 0.6)
    place(shim, seg, i * 0.09, 0.05)
place(music, shim * np.linspace(0.4, 1, len(shim)), 7.2, 1.0)
# the cave: wonder pad + rising arpeggio
pad = np.zeros(N)
for ch, at in [("Dm", JOIN), ("Bb", JOIN + 2.0), ("Gm", JOIN + 4.0)]:
    for m in DM[ch]:
        place(pad, fft_filter(tone(midi(m + 12) * np.ones(2), 2.4, "saw"), hi=1400) * env(int(2.4 * SR), 0.4, 0.8), at, 0.05)
music += pad * win(JOIN, 12.6, 0.3)
for i in range(16):
    place(music, pluck(midi([62, 65, 69, 74][i % 4] + 12 * (i // 8)), 0.3, 0.6, 0.994), JOIN + 0.2 + i * 0.25, 0.12)
# the village: koto-like pentatonic plucks
PENT = [62, 64, 67, 69, 71, 74, 76]
for i, at in enumerate(np.arange(12.3, 17.1, 0.3)):
    m = PENT[[0, 2, 4, 3, 5, 4, 2, 1, 3, 2, 0, 1, 4, 6, 5, 3][i % 16]]
    place(music, pluck(midi(m), 0.6, 0.75, 0.996), at, 0.16)
# the bomber: engine drone + snare march building to the drop
eng = np.zeros(N)
nseg = int(7.6 * SR)
tt = np.arange(nseg) / SR
drone = (np.sin(2 * np.pi * 74 * tt) + 0.6 * np.sin(2 * np.pi * 77 * tt) + 0.4 * np.sin(2 * np.pi * 148 * tt)) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * tt))
place(eng, fft_filter(drone, hi=600) * env(nseg, 1.0, 1.5), 16.8, 0.12)
music += eng
k = 0
while 18.0 + k * 0.125 < RELEASE:
    at = 18.0 + k * 0.125
    place(music, fft_filter(rng.normal(0, 1, int(0.05 * SR)), lo=900, hi=4500) * np.exp(-np.linspace(0, 7, int(0.05 * SR))), at, 0.04 + 0.1 * (at - 18) / 3.5 * (1 if k % 2 == 0 else 0.6))
    k += 1
# the drop: falling whistle
nn = int(1.3 * SR)
place(music, np.sin(2 * np.pi * np.cumsum(np.linspace(1300, 420, nn)) / SR) * env(nn, 0.05, 0.3), RELEASE + 0.05, 0.05)
# wake-up + fly: bright march in D major
for i in range(12):
    at = 24.6 + i * 0.25
    place(music, pluck(midi([62, 66, 69, 74, 69, 66][i % 6]), 0.3, 0.6, 0.994), at, 0.15)
    if i % 2 == 0:
        place(music, kick(60, 70), at, 0.25)
# the timer: sneaky theme returns under the tick-tock
music += sneaky(27.3, 30.0, 0.7) * win(27.2, 30.05, 0.1)
# "Ha! Prove it!": comic bassoon-ish laugh hits
for i, m in enumerate([50, 53, 50]):
    place(music, fft_filter(tone(midi(m) * np.ones(2), 0.14, "saw"), hi=900) * env(int(0.14 * SR), 0.005, 0.08), 30.3 + i * 0.16, 0.08)
# the test: tense pizzicato, faster
music += sneaky(31.4, 38.4, 0.85) * win(31.3, 38.45, 0.1)
# the run: tremolo strings rising
nn = int(1.6 * SR)
trem = sum(fft_filter(tone(np.linspace(midi(m), midi(m + 5), 50) * np.ones(1), 1.6, "saw"), hi=2000) for m in [57, 62, 65]) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * np.arange(nn) / SR))
place(music, trem * env(nn, 0.2, 0.05), 38.35, 0.04)
# after the boom: a slow sad trombone, then an ominous low drone into the "bigger bomb"
for i, m in enumerate([50, 49, 48]):
    d = 0.5 if i < 2 else 1.1
    seg = fft_filter(tone(midi(m) * np.linspace(1, 0.97, 50), d, "saw"), hi=900) * env(int(d * SR), 0.03, 0.2)
    place(music, seg, 40.9 + i * 0.5, 0.11)
nn = int(4.0 * SR)
place(music, fft_filter(tone(np.array([midi(38), midi(38.1)]), 4.0, "saw"), hi=400) * env(nn, 1.5, 0.6), 42.6, 0.12)
# the loop: the sneaky theme is back, running into the start
music += sneaky(47.0, DUR + 1) * win(46.9, DUR + 1, 0.15)

# ----------------------------------------------------------------- SFX
sfx = np.zeros(N)
# hangar room tone + cold hum of the ice chest (0 - JOIN)
room = fft_filter(rng.normal(0, 1, N), lo=60, hi=400); room /= np.abs(room).max()
sfx += room * 0.03 * win(-1, JOIN, 0.1)
# whips / camera moves
for at, d, g in [(1.6, 0.8, 0.25), (3.3, 0.8, 0.3), (5.3, 0.9, 0.45), (10.6, 1.4, 0.3), (12.3, 1.0, 0.35), (14.6, 0.9, 0.3), (17.2, 0.9, 0.3),
                 (18.4, 0.9, 0.35), (25.0, 0.9, 0.3), (29.9, 0.8, 0.45), (31.4, 0.8, 0.4), (35.0, 0.9, 0.3), (36.5, 0.8, 0.3), (38.2, 0.8, 0.4),
                 (41.0, 1.4, 0.3), (44.0, 1.5, 0.25), (46.6, 1.2, 0.4)]:
    place(sfx, whoosh(d), at, g)
# the glint join
place(sfx, whoosh(0.7, 0.85, 400, 3000) * np.linspace(0.3, 1, int(0.7 * SR)), JOIN - 0.55, 0.35)
# the cave swarm: a rising roar of wings
fl = flutter(5.5, 24, 300, 2400)
place(sfx, fl * env(len(fl), 0.8, 1.6), JOIN + 0.1, 0.22)
for i in range(18):
    q = rng.uniform(0, 1)
    place(sfx, squeak(1800 + 900 * q, 0.07 + 0.05 * q), JOIN + 0.4 + i * 0.22 + 0.1 * q, 0.05)
# attic: little snores and settling
for i, at in enumerate([15.6, 16.1, 16.7]):
    place(sfx, squeak(1500 + 200 * i, 0.12, 0.8), at, 0.05)
# bomb bay: wind through the open doors
wind = fft_filter(rng.normal(0, 1, N), lo=150, hi=1600); wind /= np.abs(wind).max()
sfx += wind * 0.06 * win(18.6, 26.0, 0.5)
# the bat in the case snores (Zzz)
for at in [19.4, 20.5]:
    nn = int(0.6 * SR)
    place(sfx, fft_filter(rng.normal(0, 1, nn), lo=200, hi=900) * env(nn, 0.25, 0.25) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * np.arange(nn) / SR)), at, 0.05)
# lid clunk, release clunk, chute pop, case opening clank
place(sfx, thump(110, 40, 30), 21.12, 0.35)
place(sfx, thump(90, 40, 26) + noiseband(0.12, 500, 2500, 0.002, 0.1)[: int(0.25 * SR)] if False else thump(90, 40, 26), RELEASE, 0.4)
place(sfx, noiseband(0.25, 150, 1200, 0.003, 0.2) + 0, CHUTE, 0.55)
place(sfx, thump(70, 30, 20), CHUTE + 0.03, 0.35)
place(sfx, noiseband(0.15, 600, 3000, 0.002, 0.12), OPEN, 0.3)
place(sfx, thump(140, 50, 30), OPEN, 0.3)
# the bats wake: a burst of squeaks, then a flutter that rushes past
for i in range(14):
    q = rng.uniform(0, 1)
    place(sfx, squeak(1900 + 900 * q, 0.06 + 0.05 * q), 24.6 + i * 0.07 + 0.05 * q, 0.07)
fl = flutter(2.6, 26)
place(sfx, fl * env(len(fl), 0.3, 0.8), 24.9, 0.25)
# the timer: tick-tock (27.3-30.0), then again faster under the tank (36.9-39.95)
for at in np.arange(27.4, 30.0, 0.25):
    place(sfx, tick(2200 if int(at * 4) % 2 else 1500), at, 0.18)
k = 0
at = 36.9
while at < BOOM - 0.05:
    place(sfx, tick(2200 if k % 2 else 1500), at, 0.2)
    at += max(0.09, 0.3 - 0.07 * k)
    k += 1
# the general's "Ha!" and the airman's footsteps + the tray going down
for i in range(6):
    place(sfx, thump(120, 30, 40) * 0.5, 31.05 + i * 0.29, 0.25)
place(sfx, thump(100, 40, 28) + 0, TRAY_DOWN, 0.4)
place(sfx, noiseband(0.1, 300, 1800, 0.002, 0.08), TRAY_DOWN, 0.2)
# waking in the sun: one squeak each, then the escape
for i, at in enumerate([33.3, 33.45, 33.6, 33.75, 33.95, 34.1]):
    place(sfx, squeak(2000 + 150 * i, 0.08), at, 0.07)
fl = flutter(2.2, 24)
place(sfx, fl * env(len(fl), 0.1, 0.8), ESCAPE, 0.3)
place(sfx, squeak(2600, 0.12, 0.7), ESCAPE + 0.05, 0.08)  # the airman's yelp-ish squeak
# the general's run: footsteps
for i in range(9):
    place(sfx, thump(110, 30, 38) * 0.6, 37.65 + i * 0.26, 0.28)
# BOOM: sub drop + blast + debris + crackling fire
nn = int(3.0 * SR)
tt = np.arange(nn) / SR
boom = np.sin(2 * np.pi * np.cumsum(38 + 50 * np.exp(-tt * 3)) / SR) * np.exp(-tt * 1.3)
blast = fft_filter(rng.normal(0, 1, nn), lo=40, hi=1800) * np.exp(-tt * 2.2)
place(sfx, boom * 0.9 + blast * 0.6, BOOM, 0.9)
for i in range(10):
    place(sfx, tick(1200, 0.04), BOOM + 0.6 + rng.uniform(0, 1.6), 0.12)
crack = fft_filter(rng.normal(0, 1, N), lo=300, hi=3500)
crack *= (rng.uniform(0, 1, N) > 0.9993) * 0 + 1
pops = np.zeros(N)
for at in np.sort(rng.uniform(BOOM + 0.3, DUR, 90)):
    place(pops, tick(2600, 0.02), at, rng.uniform(0.05, 0.2))
fire_bed = fft_filter(rng.normal(0, 1, N), lo=80, hi=900); fire_bed /= np.abs(fire_bed).max()
sfx += (fire_bed * 0.09 + pops) * win(BOOM + 0.2, DUR + 1, 0.6) * (1 - 0.5 * win(42.6, 46.8, 0.6))
# the far flash: a deep, slow rumble
nn = int(2.8 * SR)
rum = fft_filter(rng.normal(0, 1, nn), lo=25, hi=160) * env(nn, 0.5, 1.6)
place(sfx, rum, FLASH + 0.1, 0.5)
# end: the hero bat's little smug squeak
place(sfx, squeak(1700, 0.14, 1.3), 48.2, 0.06)

# ----------------------------------------------------------------- narration (start times from events.json)
vo = np.zeros(N)
for key, start in EVENTS["vo"].items():
    x = load(key)
    voiced = x[np.abs(x) > 0.02]
    level = {"gen": 0.105, "gen2": 0.1, "gen3": 0.1}.get(key, 0.11)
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
print(f"cues: boom {BOOM}, flash {FLASH}")
