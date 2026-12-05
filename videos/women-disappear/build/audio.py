"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If Every Woman Disappeared?" (45.96 s, loops).

The ending (back on your street, you text Mum, loop time c = -2.41 .. 0) and the hook (coffee, POOF, pizza, WRONG,
c = 0 .. 8.86) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme: a cheeky, bouncy major-key tune (F - Dm - Bb - C) on a soft felt piano, a new colour per beat:
the street = light staccato, the empty street = a lonely music box, the pizza = a sly little run,
the hospital = tense low staccato, crickets, the nursery = a slow music box, the lab = a curious tiptoe,
the clouds = a wide pad, 1975 = a stomping march with the crowd, the office = a scrambling run,
the sausages = a sad falling "wah-wah" on the piano, the law and the president = a big warm finish.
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
rng = np.random.default_rng(44)
t = np.arange(N) / SR
J1, J2, J3 = 8.86, 24.62, 43.55               # joins (all white), mirror lib/world.js
T_POOF, T_PIZZA, T_DROP, T_LAND = 1.32, 6.95, 8.3, 8.72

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
BPM = 116
B = 60 / BPM
CH = [[65, 69, 72, 77], [62, 65, 69, 74], [62, 65, 70, 74], [64, 67, 72, 76]]   # F, Dm, Bb, C
ROOT = [41, 38, 46, 36]
MOTIF = [72, None, 69, 72, None, 74, 72, None, 70, None, 69, 67, 65, None, None, None]  # 16 eighths: a cheeky skip
_PIANO = {}
FM = [41, 53, 60, 65, 69]
DMm = [38, 50, 57, 62, 65]
BB = [46, 58, 62, 65, 70]
CM = [36, 48, 55, 60, 64]
AM = [45, 57, 60, 64, 69]
FLOW = [29, 41, 48, 53, 57]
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


# ================================================================= the story (video time J1 .. J3)
music = np.zeros(N)
sfx = np.zeros(N)
hum = fft_filter(rng.normal(0, 1, N), lo=90, hi=500)
hum /= np.abs(hum).max()
air = fft_filter(rng.normal(0, 1, N), lo=150, hi=900)
air /= np.abs(air).max()
street = fft_filter(rng.normal(0, 1, N), lo=100, hi=600)
street /= np.abs(street).max()

# ---- H. the hospital: tense low staccato; the nurse runs; the family chat; crickets
music += groove(J1 + 0.1, 11.85, "stacc", 0.85, mel=False, transpose=-12, k0=8) * win(J1, 11.9, 0.08)
place(music, chord(DLOW + [62], 1.5, 0.6), 9.26, 0.3)                              # hospitals
place(music, chord(BB, 1.2, 0.56), 10.26, 0.26)                                     # nine in ten
place(music, chord(CM + [67], 1.2, 0.56), 11.16, 0.26)                              # nurses
music += groove(11.9, 13.2, "music_box", 0.8, drums=False, step=1.0) * win(11.85, 13.22, 0.08)   # the family chat
run([77, 74, 70], 12.68, 0.18, 0.4, 0.14, music)                                    # Mum left, Sis left, Gran left
place(music, piano(50, 1.4, 0.5), 13.26, 0.26)                                      # dead.
sfx += hum * 0.03 * win(J1, J2, 0.3)
for i in range(6):
    beep(9.1 + i * 0.43, sfx, 79, 0.03)                                             # call lights
for i in range(10):
    step(9.35 + i * 0.22, sfx, 0.05)                                                # the nurse sprints
flap(10.4, sfx, 0.03)
beep(11.95, sfx, 84, 0.06)                                                          # your phone
for k, at in enumerate([12.7, 12.85, 13.0]):
    beep(at, sfx, 76 - 3 * k, 0.05)                                                 # "... left"
for at in [13.82, 14.05, 14.28]:
    cricket(at, sfx)                                                                # *crickets*
# ---- no more babies: a slow music box; the counter rolls down to zero
for i in range(3):
    step(14.4 + i * 0.22, sfx, 0.04)                                                # you walk to the window
music += pad(14.6, 17.4, 0.85) * win(14.6, 17.42, 0.3)
music += groove(14.7, 17.35, "music_box", 0.8, drums=False, step=1.0, k0=4) * win(14.65, 17.4, 0.08)
place(music, chord(DMm, 1.5, 0.52), 14.68, 0.26)                                    # babies
place(music, chord(BB, 1.4, 0.5), 15.4, 0.22)                                       # 360,000
for i in range(16):
    place(sfx, tick(2200, 0.012), 16.75 + i * 0.042, 0.05)                         # the counter rolls
place(music, chord(DLOW, 1.8, 0.62), 17.42, 0.34)                                   # zero.
place(sfx, S(thump(60, 30, 9) * 0.7), 17.42, 0.3)
place(sfx, whoosh(0.8, 0.5, 200, 1800), 17.6, 0.3)                                  # whip down the corridor
place(sfx, noiseband(0.5, 300, 1600, 0.1, 0.3), 18.05, 0.05)                        # the doors slide
# ---- the lab: a curious tiptoe; the heart monitor; the bag
music += groove(18.2, 23.35, "stacc", 0.75, mel=True, bass=True, drums=False, step=1.0) * win(18.15, 23.4, 0.1)
place(music, chord(DMm + [69], 1.4, 0.55), 18.12, 0.26)                             # science's plan
place(music, chord(BB + [74], 1.4, 0.55), 19.96, 0.26)                              # a lamb
place(music, chord(CM + [72], 1.4, 0.55), 21.15, 0.24)                              # plastic bag
place(sfx, ding(79, 0.9, 0.22), 22.5, 1.0)                                          # four weeks
place(music, chord(FM + [72, 77], 1.6, 0.58), 23.44, 0.3)                           # impossible
run([65, 69, 72, 77], 24.2, 0.08, 0.42, 0.14, music)                                # right?
for i in range(int((23.3 - 18.8) / 0.42)):
    place(sfx, blip(76, 0.05), 18.8 + i * 0.42, 0.025)                              # the heart monitor
for i in range(8):
    place(sfx, tone(np.linspace(500, 850, 6), 0.05) * env(int(0.05 * SR), 0.005, 0.03), 19.4 + i * 0.47 + 0.1 * np.sin(i), 0.012)   # bubbles
place(sfx, whoosh(0.8, 0.8, 400, 3000), J2 - 0.7, 0.35)                            # into the white flash

# ---- I. through the clouds; the island; the dive
sfx += air * 0.05 * win(J2, 29.6, 0.3) * (0.7 + 0.3 * np.clip((t - 27.6) / 2, 0, 1))
music += pad(J2 + 0.05, 28.1, 1.0) * win(J2, 28.1, 0.4)
place(music, chord(FM + [72], 1.8, 0.58), 25.35, 0.3)                               # the twist
place(sfx, sparkle(0.6, 81), 25.87, 0.1)                                            # Iceland
place(music, chord(BB + [74], 1.6, 0.56), 26.73, 0.28)                              # tried it
place(music, chord(CM + [76], 1.4, 0.56), 27.47, 0.28)                              # for one day
place(sfx, whoosh(1.6, 0.7, 150, 1400), 27.5, 0.32)                                 # the dive
music += swell(27.5, 28.08, [53, 60, 65, 69], 0.035)
# ---- 1975: a stomping march with the crowd
music += groove(28.1, 34.45, "piano", 1.0, drums=True, mel=True, step=0.5) * win(28.05, 34.5, 0.08)
place(music, chord(FM + [72, 77], 1.6, 0.62), 28.09, 0.34)                          # October 1975
place(music, chord(DMm + [74], 1.4, 0.58), 29.85, 0.3)                              # 90 %
place(music, chord(BB + [77], 1.4, 0.6), 31.15, 0.32)                               # stopped
sfx += crowd(28.3, 34.6, 0.09)
for a in [32.19, 33.07, 33.81]:
    place(sfx, S(blip(81, 0.06), thump(200, 80, 40) * 0.25), a, 0.14)               # the checklist ticks
place(sfx, whoosh(0.8, 0.6, 200, 1700), 34.1, 0.3)                                  # into the office
# ---- the office: a scrambling run; typewriters, a lollipop, crayons
music += groove(34.55, 37.15, "stacc", 0.95, mel=True, drums=False, step=0.25, k0=16) * win(34.5, 37.2, 0.08)
place(music, chord(CM + [67], 1.2, 0.56), 34.57, 0.28)                              # dads
q = np.random.default_rng(7)
for i in range(22):
    place(sfx, tick(2000, 0.018), 34.7 + i * 0.075 + q.uniform(0, 0.03), 0.06)      # typewriters clack
place(sfx, ding(84, 0.5, 0.18), 34.7 + 22 * 0.075, 1.0)                             # the carriage bell
place(sfx, blip(84, 0.06), 36.11, 0.08)                                             # sweets
for i in range(5):
    place(sfx, noiseband(0.12, 900, 3200, 0.01, 0.08), 36.55 + i * 0.09, 0.03)      # crayons scribble
place(sfx, whoosh(0.6, 0.5, 250, 2000), 36.95, 0.3)                                 # whip into the shop
# ---- the shop: a sad falling wah-wah
for i, m in enumerate([67, 66, 65, 64]):
    place(music, piano(m, 0.9 if i < 3 else 1.6, 0.5), 37.96 + i * 0.22, 0.24)
place(music, piano(40, 1.6, 0.5), 37.96 + 3 * 0.22, 0.2)
# ---- the law, the president: a rising build, the stamp, the ballots, the cheer
music += groove(38.7, 43.4, "piano", 0.95, drums=True, mel=True, step=0.5, k0=0) * win(38.65, 43.45, 0.1)
music += swell(39.2, 40.66, [53, 60, 65, 69], 0.035)
place(music, chord(FM + [72, 77], 1.8, 0.64), 40.68, 0.38)                          # law
place(sfx, S(thump(55, 45, 8), noiseband(0.15, 200, 1500, 0.003, 0.12) * 0.5), 40.68, 0.42)   # the stamp
for i in range(6):
    flap(41.35 + i * 0.22 + 0.45, sfx, 0.04)                                        # ballots drop in
place(music, chord(CM + [72, 76], 1.6, 0.6), 42.32, 0.3)                            # first
place(music, chord(FM + [72, 77, 81], 2.2, 0.66), 42.9, 0.4)                        # president
sfx += crowd(42.6, 43.6, 0.16) * np.clip((t - 42.85) / 0.25, 0, 1)                  # the cheer
q = np.random.default_rng(9)
for i in range(10):
    place(sfx, blip(int(q.choice([79, 81, 84])), 0.05), 42.95 + q.uniform(0, 0.5), 0.03)   # confetti
place(sfx, whoosh(0.8, 0.8, 400, 3000), J3 - 0.7, 0.35)                            # into the white flash

# ================================================================= the loop cue: back home today + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = J3 - DUR                                  # -2.41: the ending starts at the white flash
U = lambda c: c - C0
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
uu = t
# the end: a warm, gentle version of the theme; the women sparkle back; the loop lifts into frame 1
lmus += groove(U(C0) + 0.05, U(0.0), "piano", 0.85, drums=False, k0=8) * win(U(C0), U(0.0), 0.08)
lmus += pad(U(C0) + 0.05, U(0.0), 0.7) * win(U(C0), U(0.0), 0.3)
place(lmus, chord(FM + [72], 1.6, 0.56), U(43.63 - DUR), 0.28)                     # so text your mum
place(lmus, chord(BB + [74, 77], 1.6, 0.58), U(44.52 - DUR), 0.3)                  # thank you
lmus += swell(U(-0.8), U(-0.02), [53, 60, 65, 69, 72], 0.035)
lsfx += street * 0.025 * win(U(C0), U(J1), 0.3)
for c in [-2.0, -0.9, 0.5, 3.0, 5.5]:
    bird(U(c), lsfx)
for i in range(5):
    place(lsfx, tick(2000, 0.012), U(43.95 - DUR) + i * 0.1, 0.035)               # typing
place(lsfx, S(whoosh(0.25, 0.4, 600, 3000) * 0.5, blip(81, 0.06)), U(44.7 - DUR), 0.12)   # sent
for i in range(3):
    place(lsfx, blip(76, 0.05), U(44.97 - DUR) + i * 0.14, 0.03)                   # Mum is typing...
for tb in [44.05, 44.3, 44.55, 44.8]:
    unpoof(U(tb - DUR + 0.3), lsfx, 0.14)                                          # the women come back
# the hook: a bright morning staccato; POOF; the empty street; the pizza; WRONG
lmus += groove(U(0.0), U(T_POOF - 0.02), "stacc", 1.0, drums=False, k0=0) * win(U(0.0), U(T_POOF), 0.05)
place(lmus, chord(FM + [72, 77], 1.6, 0.6), U(0.0), 0.3)                            # every woman
for c in [0.12, 0.4]:
    step(U(c), lsfx, 0.04)                                                          # the jogger
for tv in [0.62, 0.80, 0.95, 1.15]:
    poof(U(tv), lsfx, 0.16)                                                         # POOF x4
place(lsfx, S(thump(150, 60, 25) * 0.4, noiseband(0.1, 600, 2500, 0.002, 0.08) * 0.3), U(1.25), 0.12)   # the watering can lands
flap(U(1.45), lsfx, 0.05)                                                           # the newspaper
place(lmus, chord(DLOW + [62], 1.8, 0.6), U(T_POOF), 0.34)                          # vanished!
lmus += pad(U(1.6), U(6.5), 0.85) * win(U(1.6), U(6.55), 0.4)
lmus += groove(U(1.7), U(6.45), "music_box", 0.8, drums=False, step=1.0, k0=4) * win(U(1.65), U(6.5), 0.08)
place(lmus, chord(BB, 1.4, 0.56), U(2.24), 0.28)                                    # four billion
place(lmus, piano(46, 1.6, 0.5), U(3.52), 0.24)                                     # gone
place(lmus, chord(DMm, 1.6, 0.55), U(5.13), 0.28)                                   # one lifetime
lsfx += street * 0.02 * win(U(1.6), U(6.5), 0.3) * 0.0                              # (the street goes quiet)
run([60, 64, 67, 72], U(6.55), 0.09, 0.45, 0.16, lmus)                              # ...more pizza
lmus += groove(U(6.8), U(8.2), "stacc", 0.9, drums=False, mel=True, k0=0) * win(U(6.75), U(8.22), 0.06)
place(lsfx, S(blip(84, 0.05), thump(260, 80, 40) * 0.3), U(T_PIZZA), 0.14)          # the pizza pops in
place(lmus, chord(DLOW, 1.6, 0.64), U(8.25), 0.36)                                  # WRONG
place(lsfx, whoosh(0.35, 0.5, 300, 2000), U(T_DROP), 0.12)                          # the pizza falls
place(lsfx, thump(90, 50, 18), U(T_LAND), 0.22)                                     # and lands
place(lsfx, whoosh(0.8, 0.8, 400, 3000), U(J1 - 0.7), 0.35)                        # into the white flash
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
