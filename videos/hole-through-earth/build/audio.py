"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Fell Through the Earth?" (39.64 s, loops).

The ending (you dig your own hole, loop time c = -2.79 .. 0) and the hook (the jump, c = 0 .. 5.79) are ONE continuous
cue split across the end and the start of the video, so the loop is seamless. Story cues are in video time.

Our own theme: a curious, adventurous minor-key tune (Dm - Bb - F - C) on a soft felt piano, a new colour per beat:
the jump = full pedalled arpeggio, the fall = rippling sixteenths that speed up to the centre, slowing down = staccato
that thins out, the core = low dark chords over a warm pad, the Arctic drill site = a slow night music box over the
drill's hum (which dies when they stop at 180 degrees), the ruins = a lone piano over the wind.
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
rng = np.random.default_rng(38)
t = np.arange(N) / SR
J1, J2, J3, JE = 22.6, 31.6, 34.38, 36.85     # joins (dark, white, dark, white), mirror lib/world.js
JH = 5.79                                     # the hook cue hands over to the story here (n1)
T0F, TC, TS = 0.75, 9.3, 14.0                 # the fall: into the hole, the centre, out on the other side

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


# ----------------------------------------------------------------- music: our own "down the hole" theme on a soft piano
BPM = 108
B = 60 / BPM
CH = [[62, 65, 69, 74], [58, 62, 65, 70], [60, 65, 69, 72], [60, 64, 67, 72]]   # Dm, Bb, F, C
ROOT = [38, 34, 41, 36]
MOTIF = [74, None, 77, 76, None, 74, 69, None, 72, None, 74, 76, 77, None, None, None]  # 16 eighths: a question, then a dive
_PIANO = {}
DM = [38, 50, 57, 62, 65]
BB = [34, 46, 53, 58, 62, 65]
FM = [41, 53, 60, 65, 69]
CM = [36, 48, 55, 60, 64, 67]
DLOW = [26, 38, 45, 50, 53]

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


def shovel(at, buf, g=0.2):
    """the shovel bites into soil: a short gritty crunch on a soft thud"""
    place(buf, S(noiseband(0.16, 300, 2200, 0.004, 0.12) * 0.6, thump(110, 50, 30) * 0.7), at, g)


def dirt(at, buf, g=0.1):
    """a shovelful of soil lands on the pile"""
    place(buf, S(noiseband(0.35, 150, 1200, 0.01, 0.3) * 0.7, thump(80, 30, 25) * 0.4), at, g)


# ================================================================= the story (video time 0 .. JE)
music = np.zeros(N)
# n1: falling faster. Rippling sixteenths, a chord on "8 km a second", a rising swell into the centre
music += groove(JH + 0.03, 9.2, "flow", 0.95, step=0.25, k0=0) * win(JH, 9.25, 0.06)
place(music, chord(FM + [72], 1.6, 0.58), 7.97, 0.3)                              # 8 km/s
music += swell(8.4, 9.28, [57, 62, 65, 69], 0.04)
place(music, chord(DM + [69, 74], 1.9, 0.62), 9.3, 0.34)                          # the centre
# n2: gravity pulls you back. Staccato that thins out as you slow; a soft stop; a bright pop-out on the island
place(music, chord(BB, 1.5, 0.55), 10.24, 0.26)                                   # gravity
music += groove(10.5, 12.1, "stacc", 0.8, drums=False) * win(10.45, 12.15, 0.08)
music += groove(12.1, 12.75, "stacc", 0.6, drums=False, mel=False, step=1.0) * win(12.05, 12.8, 0.08)
run([74, 72, 69, 65], 12.0, 0.18, 0.4, 0.16, music)                               # slowing...
place(music, piano(62, 1.4, 0.5), 12.78, 0.22)                                    # ...stop
music += swell(13.3, 13.98, [53, 60, 65, 69], 0.035)
place(music, chord([41, 53, 60, 65, 69, 72, 77], 2.0, 0.62), 14.0, 0.34)          # out on the other side
# n3: the catch. The music drops low and dark; a heavy chord for 6,000 degrees; the Sun
place(music, chord(DLOW, 1.8, 0.58), 15.41, 0.3)                                  # "the catch?"
music += pad(15.45, 20.4, 0.9, transpose=-12) * win(15.45, 20.45, 0.3)
music += groove(15.6, 16.7, "music_box", 0.8, drums=False, mel=False, step=1.0) * win(15.55, 16.72, 0.08)
place(music, chord([26, 38, 45, 50, 53, 57], 2.2, 0.64), 16.75, 0.36)              # ~6,000 degrees
music += groove(17.3, 19.4, "piano", 0.75, drums=False, transpose=-12) * win(17.25, 19.42, 0.1)
place(music, chord(BB + [70], 1.8, 0.6), 19.45, 0.32)                             # the Sun's surface
# n4: so how deep have we dug? A question run, the tiny rig, a swell into the dark dip
run([62, 65, 69, 72, 74], 20.6, 0.1, 0.4, 0.15, music)
place(music, chord(CM, 1.3, 0.52), 21.15, 0.24)
music += swell(21.6, J1 - 0.02, [50, 57, 62], 0.035)
# K. The Arctic, 1970, at night: a slow music box over a cold pad; the years roll; 12 km; 180 degrees; the stop
music += pad(J1 + 0.05, 31.0, 0.9, transpose=-12) * win(J1, 31.05, 0.3)
place(music, chord(DM, 1.8, 0.58), 22.73, 0.3)                                    # "In 1970"
music += groove(23.0, 29.3, "music_box", 0.9, drums=False, step=1.0) * win(22.95, 29.35, 0.1)
place(music, chord(FM, 1.4, 0.52), 24.59, 0.24)                                   # started drilling
run([62, 65, 67, 69, 70, 72, 74, 77], 25.63, 0.17, 0.32, 0.1, music)              # 19 years roll by
place(music, chord([34, 46, 53, 58, 62, 65, 70], 2.0, 0.62), 27.07, 0.34)         # 12 kilometres down
place(music, chord([28, 40, 47, 52, 55, 59], 1.8, 0.6), 29.41, 0.32)              # 180 degrees (a tense E half-dim)
place(music, piano(38, 2.2, 0.5), 31.03, 0.24)                                    # ...and they stopped
# n7: the white flash: 0.2 percent. A small, almost-funny staccato under it
place(music, chord([50, 62, 65, 69], 1.2, 0.5), 32.06, 0.24)                      # 0.2 %
music += groove(32.4, J3 - 0.1, "stacc", 0.55, drums=False, mel=False) * win(32.35, J3 - 0.05, 0.1)
# the ruins today: a lone piano over the wind, a low chord on the rusty cap
music += pad(J3 + 0.05, JE, 0.7, transpose=-12) * win(J3, JE, 0.3)
for at, m in [(34.5, 69), (35.1, 65), (35.6, 62)]:
    place(music, piano(m, 1.3, 0.45), at, 0.18)
place(music, chord(DLOW, 1.8, 0.56), 35.8, 0.3)                                   # sealed under a rusty cap
music += swell(36.2, JE, [50, 57, 62, 65], 0.035)

sfx = np.zeros(N)
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
yard = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
yard /= np.abs(yard).max()
# the fall: rushing air that follows your speed (zero at the jump, loudest at the centre, zero at the far surface)
spd = np.where((t > T0F) & (t < TS), np.sin(np.pi * np.clip((t - T0F) / (TS - T0F), 0, 1)) ** 1.5, 0)
rush = fft_filter(rng.normal(0, 1, N), lo=200, hi=2200)
rush /= np.abs(rush).max()
low = fft_filter(rng.normal(0, 1, N), lo=35, hi=200)
low /= np.abs(low).max()
sfx += rush * 0.06 * spd + low * 0.12 * spd                                        # wind + the tunnel's rumble
place(sfx, whoosh(0.9, 0.7, 250, 2000), 0.1, 0.35)                                 # the jump
place(sfx, whoosh(0.9, 0.5, 150, 1400), 3.0, 0.3)                                  # the pull-back reveal
place(sfx, whoosh(1.0, 0.6, 200, 1800), 8.8, 0.3)                                  # whip past the centre
place(sfx, sparkle(0.6, 84), 7.97, 0.1)                                            # 8 km/s tag
place(sfx, ding(84, 0.9, 0.25), 9.3, 1.0)
# the flip and slowing; the stop; you pop out onto the island (surf, a soft landing)
place(sfx, whoosh(0.8, 0.5, 150, 1100), 12.4, 0.2)
place(sfx, S(thump(160, 60, 30), noiseband(0.25, 400, 2000, 0.005, 0.2) * 0.4), 14.0, 0.25)
surf = fft_filter(rng.normal(0, 1, N), lo=120, hi=1600)
surf = surf / np.abs(surf).max() * (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t))
sfx += surf * 0.035 * win(13.9, 15.4, 0.3)
for at in [14.4, 14.9]:
    place(sfx, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), at, 0.012)   # a far-off bird
# n3: down to the core: a deep heat roar that swells at 6,000 degrees; the Sun
place(sfx, whoosh(1.2, 0.6, 120, 1000), 15.0, 0.35)
sfx += low * 0.18 * win(15.6, 20.4, 0.6) * (0.5 + 0.5 * np.clip((t - 15.6) / 1.2, 0, 1))
sfx += fft_filter(rng.normal(0, 1, N), lo=80, hi=500) / 40 * win(16.6, 19.2, 0.5)   # the heat shimmer
place(sfx, ding(79, 1.0, 0.3), 16.75, 1.0)
place(sfx, whoosh(1.0, 0.6, 200, 1600), 18.6, 0.3)                                 # across to the Sun
place(sfx, sparkle(0.7, 84), 19.45, 0.12)
# n4: the tiny rig on the globe, then the dark dip
place(sfx, S(tick(1800, 0.03), thump(200, 40, 40) * 0.3), 21.15, 0.12)
place(sfx, whoosh(1.0, 0.8, 100, 800), J1 - 0.8, 0.4)
# K. The Arctic site: wind, the drill's low hum (it winds down at "stopped"), the years tick, the depth counter
f_hum = np.where(t < 31.03, 46.0, 15 + 31 * np.exp(-(t - 31.03) / 0.35))
ph = 2 * np.pi * np.cumsum(f_hum) / SR
hum = sum(np.sin(h * ph) / h for h in range(1, 7)) * (1 + 0.12 * np.sin(2 * np.pi * 5.5 * t))
hum = fft_filter(hum, hi=500)
hum /= np.abs(hum).max()
sfx += hum * 0.1 * win(J1 + 0.1, 31.9, 0.4) * np.where(t < 31.03, 1, np.exp(-(t - 31.03) / 0.5))
sfx += air * 0.07 * win(J1, J2, 0.4) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.31 * t))
place(sfx, whoosh(1.0, 0.3, 100, 900), J1, 0.35)                                   # out of the dark
clank(24.59, sfx, 0.18)                                                            # drilling starts
for i in range(19):
    place(sfx, tick(2600, 0.015), 25.65 + i * 0.07, 0.05)                           # 19 years
place(sfx, ding(79, 1.0, 0.28), 27.07, 1.0)                                        # 12 km
sfx += low * 0.12 * win(27.6, 31.1, 0.5)                                           # deep, hot rock
place(sfx, ding(76, 0.9, 0.25), 29.41, 1.0)                                        # 180 degrees
clank(31.03, sfx, 0.25)                                                            # they stop
place(sfx, whoosh(0.8, 0.8, 400, 3000), J2 - 0.7, 0.35)                            # into the white flash
# n7: zoom out to the globe: 0.2 %
place(sfx, whoosh(1.2, 0.4, 150, 1300), J2 + 0.05, 0.3)
place(sfx, S(blip(76, 0.06), thump(220, 60, 40) * 0.3), 32.06, 0.14)
place(sfx, whoosh(1.0, 0.8, 100, 800), J3 - 0.8, 0.4)                             # the dark dip
# today: the ruins, wind through broken walls, the rusty cap
sfx += air * 0.08 * win(J3, JE, 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * t))
clank(35.8, sfx, 0.22)
place(sfx, whoosh(0.8, 0.8, 400, 3000), JE - 0.7, 0.35)                            # into the white flash

# ================================================================= the loop cue: you dig your own hole + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = JE - DUR                                  # -2.79: the ending starts at the white flash
U = lambda c: c - C0
LU = U(JH)
lmus = np.zeros(N)
uu = t - 0.0                                    # cue clock in seconds
lift = 0.55 + 0.45 * np.clip((uu - U(-0.75)) / 0.75, 0, 1)                        # the digging is gentler; it lifts into the hook
lmus += groove(U(C0) + 0.05, U(JH), "piano", 1.0, k0=8) * win(U(C0), U(JH), 0.08) * lift
lmus += pad(U(C0) + 0.05, U(JH), 0.7) * win(U(C0), U(JH), 0.3)
lmus += swell(U(-0.75), U(-0.02), [50, 57, 62, 65, 69], 0.04)                     # the hole starts to glow...
place(lmus, chord(DM + [69, 74], 1.8, 0.62), U(0.0), 0.34)                         # "JUMP in here"
place(lmus, chord(BB + [70], 1.5, 0.58), U(1.12), 0.28)                            # 38 minutes
place(lmus, chord(FM + [72], 1.5, 0.58), U(2.58), 0.28)                            # you pop out...
place(lmus, chord(CM + [72], 1.7, 0.6), U(3.92), 0.3)                              # ...the other side of the Earth
lsfx = np.zeros(N)
lsfx += yard * 0.03 * win(U(C0), U(0.9), 0.3)
for c in [-2.4675, -1.5175]:
    shovel(U(c), lsfx, 0.22)                                                       # the shovel bites
for c in [-1.76, -0.81]:
    dirt(U(c), lsfx, 0.12)                                                         # soil on the pile
shovel(U(-0.45), lsfx, 0.18)                                                       # the shovel is planted
for c in [-2.0, 0.5]:
    place(lsfx, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), U(c), 0.01)   # birds
place(lsfx, sparkle(0.7, 79), U(-0.6), 0.08)                                       # the glow
place(lsfx, ding(79, 0.9, 0.25), U(1.12), 1.0)                                     # 38 MIN tag
place(lsfx, S(thump(300, 200, 40) * 0.5, blip(84, 0.06)), U(2.58), 0.22)            # pop!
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
vo_env = box_same(np.abs(vo), win_n)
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
