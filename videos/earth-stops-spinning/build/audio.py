"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If the Earth Stopped Spinning?" (43.37 s, loops).

The ending (you're back by the button, loop time c = -2.47 .. 0) and the hook (the press and your flight east,
c = 0 .. 7.15) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme: a bright, spinning minor-key tune (Em - C - G - D) on a soft felt piano, a new colour per beat:
the hook = driving rippling sixteenths, standing still = light staccato, space = slow music box over a pad,
the stop and the wind = low chords and a driving staccato, the twist = the music box again, the ancient sea =
a soft flowing arpeggio over underwater ambience.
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
rng = np.random.default_rng(43)
t = np.arange(N) / SR
JW, J1, JE = 7.15, 33.0, 40.9                 # joins (white, dark, white), mirror lib/world.js
T_PRESS, T_FLY, T_STOP, T_LAND = 1.40, 1.55, 14.68, 26.95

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


# ----------------------------------------------------------------- music: our own "spin" theme on a soft piano
BPM = 112
B = 60 / BPM
CH = [[64, 67, 71, 76], [60, 64, 67, 72], [62, 67, 71, 74], [62, 66, 69, 74]]   # Em, C, G, D
ROOT = [40, 36, 43, 38]
MOTIF = [76, None, 79, 78, None, 76, 71, None, 74, None, 76, 78, 79, None, None, None]  # 16 eighths: round and round
_PIANO = {}
EM = [40, 52, 59, 64, 67]
CM = [36, 48, 55, 60, 64]
GM = [43, 55, 62, 67, 71]
DM = [38, 50, 57, 62, 66]
ELOW = [28, 40, 47, 52, 55]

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


# ================================================================= the story (video time JW .. JE)
music = np.zeros(N)
# you're standing still... right? Light staccato, a little question run
music += groove(JW + 0.1, 8.8, "stacc", 0.7, drums=False, mel=False) * win(JW, 8.85, 0.1)
place(music, chord(GM, 1.4, 0.5), 7.75, 0.22)                                     # standing still?
run([71, 74, 76, 79], 8.4, 0.1, 0.4, 0.13, music)                                 # ...right?
# n1: WRONG. A stab, then space: a slow music box over a pad while the planet turns
place(music, chord(ELOW + [64], 1.6, 0.62), 8.9, 0.34)                           # wrong
music += pad(9.4, 12.6, 0.9) * win(9.4, 12.65, 0.4)
music += groove(9.6, 12.5, "music_box", 0.85, drums=False, step=1.0) * win(9.55, 12.55, 0.1)
place(music, chord(CM + [72], 1.6, 0.55), 11.11, 0.26)                            # spinning
music += groove(12.6, 14.6, "piano", 0.8, drums=False, mel=False) * win(12.55, 14.62, 0.08)   # back in the yard
music += swell(13.8, 14.66, [52, 59, 64, 67], 0.04)
# n2: STOP. A heavy low chord, then a tense, driving staccato as everything flies away
place(music, chord([28, 40, 47, 52, 55, 59], 2.0, 0.66), T_STOP, 0.38)
music += pad(15.0, 20.7, 0.8, transpose=-12) * win(15.0, 20.75, 0.4)
music += groove(15.4, 20.6, "stacc", 0.85, mel=False, step=0.5, transpose=-12) * win(15.35, 20.65, 0.08)
place(music, chord(DM, 1.2, 0.55), 18.29, 0.24)                                   # you
place(music, chord(CM, 1.2, 0.55), 18.9, 0.24)                                    # cars
place(music, chord([36, 48, 55, 60, 64, 67, 72], 2.0, 0.62), 19.96, 0.34)         # even the oceans
# n3: the wind. The theme drives on, low; a chord on x3 and on the tornado
music += groove(20.9, 25.6, "piano", 0.8, mel=True, transpose=-12) * win(20.85, 25.65, 0.1)
place(music, chord(EM + [71], 1.5, 0.58), 21.96, 0.28)                            # three times
place(music, chord(GM + [74], 1.5, 0.58), 23.84, 0.28)                            # the strongest tornado
# n4: could that happen? Single notes. NO: a bump. The twist: a rising swell
run([76, 74, 71], 25.8, 0.22, 0.4, 0.16, music)
place(music, piano(64, 1.6, 0.5), 26.88, 0.26)                                    # no.
place(music, chord(CM + [76], 1.4, 0.56), 27.41, 0.26)                            # but here's the twist
music += swell(27.6, 28.4, [55, 60, 64, 67], 0.035)
# n5: space again. The music box comes back, slower; the Moon; the brake
music += pad(28.4, J1, 0.9) * win(28.4, J1, 0.4)
music += groove(28.5, 32.5, "music_box", 0.9, drums=False, step=1.0, k0=8) * win(28.45, 32.55, 0.1)
place(music, chord(EM, 1.6, 0.56), 29.36, 0.26)                                   # slowing down
place(music, chord(CM + [76], 1.8, 0.58), 30.86, 0.3)                             # the Moon
place(music, chord(ELOW, 1.8, 0.6), 32.62, 0.32)                                  # like a brake
# n6: 70 million years ago, under a warm sea: a soft flowing arpeggio
music += pad(J1 + 0.05, JE, 0.8) * win(J1, JE, 0.4)
place(music, chord(GM + [74], 1.8, 0.6), 33.11, 0.32)                             # 70 million years ago
music += groove(33.4, 40.5, "flow", 0.85, drums=False, step=0.5) * win(33.35, 40.55, 0.1)
place(music, chord(DM + [74], 1.6, 0.56), 35.83, 0.28)                            # 23 and a half hours
place(music, chord(CM + [72], 1.5, 0.55), 38.73, 0.26)                            # a fossil clam
place(music, chord(EM + [71, 76], 1.8, 0.6), 40.44, 0.32)                         # every day

sfx = np.zeros(N)
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
yard = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
yard /= np.abs(yard).max()
low = fft_filter(rng.normal(0, 1, N), lo=35, hi=200)
low /= np.abs(low).max()
gust = fft_filter(rng.normal(0, 1, N), lo=250, hi=2600)
gust /= np.abs(gust).max()


def bird(at, buf, g=0.01):
    place(buf, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), at, g)


def boom(at, buf, g=0.3):
    """a soft, low sonic boom: a deep thump and a rumble (no crack)"""
    place(buf, S(thump(45, 40, 5), noiseband(0.8, 40, 350, 0.004, 0.7) * 0.6), at, g)


def bubbles(t0, t1, buf, n, g=0.03):
    q = np.random.default_rng(int(t0 * 100))
    for _ in range(n):
        at, f = q.uniform(t0, t1), q.uniform(380, 900)
        d = 0.06
        place(buf, tone(np.linspace(f, f * 1.6, 6), d) * env(int(d * SR), 0.005, 0.04), at, g)


sfx += yard * 0.025 * win(JW, 9.4, 0.3)
bird(7.6, sfx); bird(8.2, sfx)
# n1: pull out to space (a whoosh, then a soft space hush); swoop back in
place(sfx, whoosh(1.2, 0.6, 150, 1400), 9.2, 0.32)
sfx += air * 0.03 * win(10.3, 12.5, 0.4)
place(sfx, sparkle(0.6, 79), 10.75, 0.08)                                          # 1,670 km/h tag
place(sfx, whoosh(1.0, 0.7, 200, 1600), 12.4, 0.3)
sfx += yard * 0.025 * win(13.2, 14.7, 0.3)
bird(13.6, sfx)
# n2: STOP. A deep thud and shake; then the wind rises and loose things fly
place(sfx, S(thump(55, 50, 6), rumble(0.9) * env(int(0.9 * SR), 0.005, 0.8) * 0.5), T_STOP, 0.4)
wind = np.clip((t - 15.0) / 0.6, 0, 1) * (0.45 + 0.55 * np.clip((t - 20.3) / 0.9, 0, 1)) * np.clip((27.05 - t) / 0.15, 0, 1) * (t < 27.05)
wind *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.7 * t) * np.sin(2 * np.pi * 0.23 * t + 1)
sfx += (gust * 0.07 + low * 0.08) * wind
for at in [15.2, 15.3, 15.4]:
    place(sfx, whoosh(0.6, 0.4, 300, 2200), at - 0.15, 0.18)                          # chairs, table, pots
place(sfx, whoosh(0.8, 0.4, 250, 2000), 18.2, 0.3)                                  # you
place(sfx, whoosh(0.9, 0.5, 150, 1300), 18.8, 0.32)                                 # the car
clank(18.92, sfx, 0.16)
ocean = fft_filter(rng.normal(0, 1, N), lo=60, hi=1400)
ocean /= np.abs(ocean).max()
sfx += ocean * 0.13 * np.clip((t - 19.4) / 1.0, 0, 1) * np.clip((21.25 - t) / 0.35, 0, 1) * (t < 21.25)   # the wave's roar
place(sfx, whoosh(0.7, 0.5, 200, 1800), 20.75, 0.3)                                 # whip round to the wind
# n3: the chart pops
place(sfx, S(blip(76, 0.06), thump(220, 60, 40) * 0.3), 21.9, 0.12)
place(sfx, S(thump(300, 200, 40) * 0.5, blip(84, 0.06)), 22.4, 0.2)                 # x3
place(sfx, ding(79, 0.8, 0.22), 23.84, 1.0)
# n4: ?, NO: everything drops back with a bump; the whip out to space
place(sfx, S(blip(79, 0.06), blip(83, 0.06)), 25.85, 0.1)
for at, g in [(26.93, 0.3), (26.97, 0.25), (27.0, 0.3), (27.04, 0.2)]:
    place(sfx, thump(90, 60, 18), at, g)                                            # chairs, car and you land
place(sfx, whoosh(1.1, 0.6, 150, 1500), 27.4, 0.35)
# n5: space, the Moon, the brake
sfx += air * 0.03 * win(28.3, J1, 0.4)
place(sfx, sparkle(0.6, 79), 29.36, 0.08)
place(sfx, ding(76, 1.0, 0.25), 30.86, 1.0)
place(sfx, S(thump(70, 40, 10) * 0.6, rumble(0.6) * env(int(0.6 * SR), 0.01, 0.5) * 0.3), 32.62, 0.3)   # the brake
place(sfx, whoosh(1.0, 0.8, 100, 800), J1 - 0.8, 0.4)                               # the dark dip
# C. under the sea: a soft underwater hush, bubbles; the shell splits; the layers count up
sea = fft_filter(rng.normal(0, 1, N), lo=40, hi=420)
sea /= np.abs(sea).max()
sfx += sea * 0.07 * win(J1, JE, 0.3) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.2 * t))
place(sfx, whoosh(1.0, 0.3, 100, 700), J1, 0.3)                                     # out of the dark, into the water
bubbles(J1 + 0.2, JE - 0.2, sfx, 26)
place(sfx, ding(76, 0.9, 0.2), 33.11, 1.0)
place(sfx, ding(79, 0.9, 0.2), 35.83, 1.0)
place(sfx, S(noiseband(0.55, 120, 900, 0.05, 0.3) * 0.6, thump(90, 30, 12) * 0.5), 38.8, 0.22)   # the shell splits
place(sfx, sparkle(0.6, 79), 39.84, 0.09)
for i in range(10):
    place(sfx, tick(2400, 0.015), 39.8 + i * 0.09, 0.05)                            # counting the layers
place(sfx, whoosh(0.8, 0.8, 400, 3000), JE - 0.7, 0.35)                            # into the white flash

# ================================================================= the loop cue: back by the button + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = JE - DUR                                  # -2.47: the ending starts at the white flash
U = lambda c: c - C0
LU = U(JW)
lmus = np.zeros(N)
uu = t - 0.0
lift = 0.55 + 0.45 * np.clip((uu - U(-0.8)) / 0.8, 0, 1)
lmus += groove(U(C0) + 0.05, U(0.0), "piano", 1.0, drums=False, k0=8) * win(U(C0), U(0.0), 0.08) * lift
lmus += pad(U(C0) + 0.05, U(0.0), 0.7) * win(U(C0), U(0.0), 0.3)
lmus += swell(U(-0.8), U(-0.02), [52, 59, 64, 67, 71], 0.04)                      # the fist rises...
place(lmus, chord(EM + [71, 76], 1.6, 0.62), U(0.0), 0.34)                         # "STOP the Earth"
place(lmus, chord([36, 48, 55, 60, 64, 67, 72], 1.2, 0.64), U(T_PRESS), 0.34)     # the press
lmus += groove(U(T_FLY + 0.05), U(JW - 0.05), "flow", 1.0, step=0.25, k0=0) * win(U(T_FLY), U(JW - 0.02), 0.06)
place(lmus, chord(GM + [74], 1.5, 0.6), U(3.65), 0.3)                              # 1,600 km an hour
place(lmus, chord(DM + [74, 78], 1.7, 0.62), U(6.0), 0.34)                         # faster than sound
lsfx = np.zeros(N)
lsfx += yard * 0.03 * win(U(C0), U(T_PRESS + 0.2), 0.3)
for c in [-2.0, -0.9, 0.6]:
    bird(U(c), lsfx)
place(lsfx, S(thump(60, 60, 8), noiseband(0.12, 300, 1800, 0.003, 0.1) * 0.5), U(T_PRESS), 0.42)   # the press
place(lsfx, rumble(0.7) * env(int(0.7 * SR), 0.005, 0.6), U(T_PRESS + 0.05), 0.2)
place(lsfx, whoosh(0.9, 0.3, 250, 2200), U(T_FLY - 0.1), 0.4)                       # you shoot east
fly = np.clip((uu - U(T_FLY)) / 0.3, 0, 1) * np.clip((U(JW) - uu) / 0.15, 0, 1) * (uu < U(JW))
lsfx += (gust * 0.08 + low * 0.06) * fly
place(lsfx, sparkle(0.6, 79), U(3.65), 0.08)                                       # the speed tag
boom(U(6.0), lsfx, 0.4)
place(lsfx, whoosh(0.8, 0.8, 400, 3000), U(JW - 0.7), 0.35)                        # into the white flash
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
