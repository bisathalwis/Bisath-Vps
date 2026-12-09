"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "How Many Ants Would It Take to Carry You?" (40.93 s, loops).

The ending (you lie back down, the whip into frame 1; loop time c = -0.48 .. 0) and the hook ("I'm getting ants to carry me to
work. Genius."; c = 0 .. 3.7) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme (new for this episode): a cheeky tiptoe march, G - Em - C - D at 112 BPM on a soft felt piano.
A colour per world:
- the street: the pedalled theme, birds far away, the ant carpet rustling;
- ant size: high tiptoe staccato and tiny footsteps;
- the scales: the theme, a counter that rolls;
- the weightlifter: low staccato and a strain;
- lift-off (slow-mo): a rising swell and a big hopeful chord;
- the tug of war: a dizzy staccato and a whoosh for every spin;
- smell vision: a low pad and a faint shimmer;
- the nest: a dark, earthy pad;
- the march: the theme as a march, with soft kicks;
- the planet: a soft music box;
- the flooded street: the theme with a big swarm rustle;
- outside the anthill: the theme, warm and smug.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz, and chimes sit an octave lower.
Clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted:
the takes are placed at events.json times and only levelled (the opening line sits 1.5 dB above the rest).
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
M1, W1, M2, L1, WT, X1, X2, PL, CR, SI, LP = 3.7, 7.4, 12.75, 15.4, 27.5, 28.0, 29.7, 32.15, 34.55, 37.05, 40.45   # joins, mirror lib/world.js J
J1 = M1   # the first whip: the end of the loop cue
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
BPM = 112
B = 60 / BPM
CH = [[55, 59, 62, 67], [52, 55, 59, 64], [52, 55, 60, 64], [54, 57, 62, 66]]   # G, Em, C, D
ROOT = [43, 40, 48, 50]
MOTIF = [74, None, 71, None, 74, 76, 74, None, 71, None, 67, None, 69, None, None, None]  # 16 eighths: a tiptoe march
_PIANO = {}
GM = [43, 55, 59, 62, 67]
EMm = [40, 52, 55, 59, 64]
CMj = [48, 55, 60, 64, 67]
DM = [50, 57, 62, 66, 69]
AMm = [45, 57, 60, 64, 69]
BMm = [47, 54, 59, 62, 66]
GLOW = [31, 43, 50, 55, 59]
ELOWm = [28, 40, 47, 52, 55]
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



# ================================================================= sound helpers for the ants
def rustle(d, g=1.0, density=1.0, seed=3):
    """a swarm of tiny feet: grainy high noise in little bursts (kept between 1.4 and 4.4 kHz)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    x = fft_filter(q.normal(0, 1, n), lo=1400, hi=4400)
    am = np.abs(fft_filter(q.normal(0, 1, n), hi=38 * density))
    am = (am / max(1e-9, am.max())) ** 1.6
    return x * am * g / max(1e-9, np.abs(x * am).max())


def patter(t0, t1, buf, g=0.02, rate=14, seed=5):
    """single ant footsteps: tiny soft ticks at an uneven rate"""
    q = np.random.default_rng(seed)
    at = t0
    while at < t1:
        place(buf, tick(2400 if q.uniform() < 0.5 else 1900, 0.012), at, g * q.uniform(0.5, 1.0))
        at += q.exponential(1 / rate)


def tagpop(at, buf, m=79, g=0.05):
    """a tag pops on: a soft blip and a tiny thump"""
    place(buf, S(blip(m, 0.06), thump(240, 80, 40) * 0.25), at, g)


def boing(at, buf, g=0.05, up=True):
    """a soft rising (or falling) slide on a sine: the scale needle, a wobble"""
    d = 0.35
    f = np.geomspace(220, 520, int(d * SR)) if up else np.geomspace(520, 200, int(d * SR))
    place(buf, tone(f, d, "sine") * env(int(d * SR), 0.01, 0.2), at, g)


def whip(at, buf, g=0.24):
    place(buf, whoosh(0.5, 0.55, 300, 2600), at - 0.3, g)


# ================================================================= the story (video time J1 .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
swarm = rustle(DUR, 1.0, 1.0, 11)          # one long swarm bed (an FFT filter is circular: seamless at the loop)

# ---- M1. ant size: one ant lifts a leaf; the jeweller's scale
whip(M1, sfx)
music += groove(M1 + 0.05, W1 - 0.05, "stacc", 0.75, drums=False, mel=True, step=0.5, k0=0, transpose=12) * win(M1, W1, 0.08)
patter(3.8, 7.3, sfx, 0.022, 9, 7)                                                   # tiny footsteps on the concrete
place(sfx, noiseband(0.4, 300, 1500, 0.1, 0.25), 4.41, 0.05)                         # the leaf lifts (a papery swish)
place(music, chord(GM + [74, 79], 1.6, 0.6), 4.72, 0.3)                              # 50 times!
tagpop(4.72, sfx, 79)                                                                # UP TO 50x
place(sfx, whoosh(0.35, 0.45, 400, 3000), 6.1, 0.15)                                 # over to the jeweller's scale
for i in range(3):
    place(sfx, tick(2000, 0.015), 6.45 + i * 0.09, 0.03)                             # the display flickers
place(sfx, blip(84, 0.07), 6.73, 0.05)                                               # 0.003 g
tagpop(6.75, sfx, 76)                                                                # 1 ANT = 3 mg
place(music, chord(EMm + [71], 1.2, 0.5), 6.73, 0.24)

# ---- W1. the bathroom scale and the sum
whip(W1, sfx)
music += groove(W1 + 0.05, M2 - 0.05, "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(W1, M2, 0.1)
place(sfx, S(thump(90, 40, 20), noiseband(0.05, 200, 900, 0.002, 0.04) * 0.3), 7.6, 0.1)   # you step on
boing(7.75, sfx, 0.04)                                                               # the needle swings
place(sfx, blip(79, 0.07), 8.14, 0.04)                                               # 70.0 kg
tagpop(8.3, sfx, 76)                                                                 # ME = 70 kg
place(music, chord(CMj + [72], 1.4, 0.56), 8.14, 0.28)
place(sfx, tick(2000, 0.02), 9.6, 0.05)                                              # the sum card
place(sfx, tick(1800, 0.02), 9.9, 0.04)
for i in range(16):
    place(sfx, tick(2400 if i % 2 else 1700, 0.015), 10.2 + i * 0.055, 0.025)        # the counter rolls
place(music, chord(DM + [74, 78], 1.4, 0.6), 10.77, 0.3)                             # half a million
place(music, chord(GM + [71, 74, 79], 1.8, 0.62), 11.72, 0.34)                       # Easy.
place(sfx, ding(79, 0.8, 1.0), 11.74, 0.06)

# ---- M2. the weightlifter
place(music, piano(64, 0.6, 0.45), 12.21, 0.16)                                      # okay...
whip(M2, sfx)
music += groove(M2 + 0.05, L1 - 0.05, "stacc", 0.7, drums=False, mel=False, step=1.0, k0=8, transpose=-12) * win(M2, L1, 0.08)
place(music, chord(EMm + [67], 1.4, 0.56), 13.0, 0.28)                               # two million
tagpop(13.24, sfx, 72)                                                               # AT 10x
music += swell(13.6, 14.8, [40, 47, 52, 55], 0.035)                                  # the strain
place(sfx, tone(np.geomspace(140, 90, int(1.1 * SR)), 1.1) * env(int(1.1 * SR), 0.2, 0.3), 13.7, 0.02)   # a groaning bar
place(sfx, S(thump(60, 30, 12), noiseband(0.08, 400, 2000, 0.002, 0.07) * 0.4), 14.95, 0.12)     # the wobble
boing(14.85, sfx, 0.04, up=False)

# ---- L1. lift-off (slow-mo), the tug of war, the spinning, the phone
whip(L1, sfx)
music += swell(15.42, 15.58, [43, 55, 62, 67], 0.05)
place(music, chord(GLOW + [62, 67, 71, 74], 2.6, 0.7), 15.58, 0.42)                  # LIFT-OFF!
place(sfx, rustle(0.9, 1.0, 0.5, 21) * env(int(0.9 * SR), 0.05, 0.5), 15.55, 0.05)  # every ant heaves (slowed)
place(sfx, thump(55, 30, 9), 15.6, 0.12)
tagpop(15.9, sfx, 81)                                                                # +1 cm
place(sfx, thump(110, 40, 30), 16.55, 0.06)                                          # ...and down again
place(music, piano(67, 0.5, 0.45), 16.45, 0.16)                                      # a deflated note
place(music, piano(62, 0.9, 0.4), 16.62, 0.16)
music += groove(16.9, 20.5, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=16) * win(16.9, 20.5, 0.08)
place(music, chord(AMm + [72], 1.4, 0.54), 16.95, 0.26)                              # problem one
tagpop(17.25, sfx, 72)                                                               # TUG OF WAR
for i, c in enumerate([18.0, 18.5, 19.0, 19.5, 20.0]):
    place(sfx, whoosh(0.45, 0.5, 250 + 40 * i, 1500 + 150 * i), c, 0.11)             # a whoosh for every spin
    place(sfx, blip(76 + i, 0.05), c + 0.2, 0.025)                                   # SPINS: n
run([79, 76, 72, 69, 67, 64], 20.01, 0.06, 0.45, 0.13, music)                        # spinning (dizzy)
place(sfx, whoosh(0.3, 0.45, 400, 3000), 20.4, 0.14)                                 # snap to the phone
place(music, chord(DM + [69], 1.2, 0.5), 20.57, 0.24)                                # problem two
place(sfx, blip(84, 0.05), 20.95, 0.03)                                              # the phone lights
place(sfx, blip(79, 0.05), 21.5, 0.025)                                              # the map pin drops

# ---- smell vision: the trail to the nest
music += pad(22.5, 26.4, 0.9, transpose=-12) * win(22.5, 26.5, 0.3)
place(sfx, tone(np.linspace(60, 120, 40), 1.0) * env(int(1.0 * SR), 0.2, 0.5), 22.54, 0.035)   # smell vision switches on
place(sfx, sparkle(0.6, 84), 22.91, 0.05)                                            # smells
tagpop(22.95, sfx, 79)                                                               # ANTS FOLLOW SCENT TRAILS
music += groove(23.4, 26.0, "music_box", 0.75, drums=False, mel=True, step=1.0, k0=0) * win(23.4, 26.05, 0.15)
place(sfx, whoosh(1.4, 0.5, 300, 1400), 24.0, 0.09)                                  # gliding along the trail
place(music, chord(CMj + [72, 76], 1.8, 0.6), 26.14, 0.32)                           # ...to their nest
tagpop(26.16, sfx, 76)                                                               # THEIR NEST

# ---- WT. wait; the nest cross-section
place(sfx, whoosh(0.3, 0.45, 400, 3000), WT - 0.2, 0.18)
place(music, chord(BMm, 1.0, 0.5), 27.57, 0.26)                                      # Wait.
place(sfx, thump(80, 30, 20), 27.57, 0.08)
whip(X1, sfx)
music += pad(X1 + 0.05, X2 - 0.05, 0.9, transpose=-24) * win(X1, X2, 0.1)
place(sfx, rumble(1.6, 30, 140) * env(int(1.6 * SR), 0.2, 0.5), X1, 0.05)           # underground
place(music, chord(ELOWm + [59, 64], 1.6, 0.6), 28.51, 0.3)                          # food
tagpop(28.53, sfx, 76)                                                               # ANTS CARRY FOOD HOME
patter(28.2, 29.6, sfx, 0.018, 10, 9)

# ---- X2. the march; the lunch
whip(X2, sfx)
music += groove(X2 + 0.05, 30.95, "stacc", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(X2, 30.95, 0.06)
place(music, chord(GM + [74], 1.2, 0.54), 30.36, 0.26)                               # passenger
place(sfx, whoosh(0.3, 0.45, 400, 3000), 30.8, 0.16)                                 # snap to your face
for i, m in enumerate([74, 71, 67, 62]):
    place(music, piano(m, 0.8, 0.5), 30.97 + i * 0.07, 0.2)                          # oh no (falling)
place(sfx, thump(85, 45, 16), 30.97, 0.1)
place(music, chord(ELOWm + [52, 58], 2.0, 0.66), 31.27, 0.38)                        # LUNCH (a sour flat fifth)
tagpop(31.29, sfx, 70)                                                               # YOU = FOOD?
place(sfx, whoosh(0.7, 0.8, 400, 3000), PL - 0.6, 0.3)                               # into the white flash

# ---- PL. the planet
music += groove(PL + 0.05, CR - 0.1, "music_box", 0.85, drums=False, mel=True, step=1.0, k0=8) * win(PL, CR, 0.1)
place(music, chord(GLOW + [62, 67, 71], 2.4, 0.6), 32.2, 0.32)                       # good news
place(music, chord(CMj + [72, 76, 79], 1.8, 0.6), 33.01, 0.3)                        # 20 quadrillion
tagpop(33.03, sfx, 79)
place(sfx, sparkle(0.9, 86), 33.62, 0.05)                                            # the glitter wave
place(sfx, whoosh(0.7, 0.8, 400, 3000), CR - 0.6, 0.3)                               # into the white flash

# ---- CR. the flooded street
music += groove(CR + 0.05, SI - 0.05, "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(CR, SI, 0.08)
patter(34.6, 35.2, sfx, 0.03, 22, 13)                                                # ants over your shoes
place(sfx, whoosh(1.0, 0.5, 250, 1500), 35.0, 0.1)                                   # the crane up
place(music, chord(DM + [74, 78], 1.6, 0.6), 35.59, 0.3)                             # half a million... per person
tagpop(35.61, sfx, 79)
place(music, chord(GM + [74, 79], 1.6, 0.6), 36.58, 0.3)                             # human
place(sfx, whoosh(0.5, 0.55, 300, 2600), SI - 0.3, 0.24)

# ---- SI. outside the anthill: smug
music += groove(SI + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=8) * win(SI, LP, 0.08)
for i in range(6):
    place(sfx, noiseband(0.07, 600, 2600, 0.005, 0.06), 37.2 + i * 0.2, 0.03)       # dusting the briefcase
place(music, chord(CMj + [72, 76], 1.4, 0.58), 38.31, 0.3)                           # exist
tagpop(38.42, sfx, 70)                                                               # (THEY'RE NOT YOURS)
place(music, chord(GM + [71, 74, 79], 1.6, 0.62), 39.26, 0.34)                       # Still genius.
place(sfx, ding(79, 0.8, 1.0), 39.28, 0.05)
place(music, piano(74, 0.5, 0.45), 40.13, 0.18)                                      # so tomorrow... (sly)
place(music, piano(76, 0.6, 0.45), 40.27, 0.18)
place(sfx, S(thump(70, 30, 12) * 0.5, noiseband(0.2, 200, 900, 0.02, 0.15) * 0.3), 40.4, 0.07)   # you lie back down

# ================================================================= the loop cue: the whip + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = LP - DUR                                  # -0.48: the ending starts at the whip into frame 1
U = lambda c: c - C0
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # the whip into frame 1
lmus += swell(U(C0), U(0.0), [43, 55, 62, 67], 0.03)
# the hook: lying on the ant carpet, "Genius."
lmus += np.roll(groove(0.0, J1 - 0.05, "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(0.0, J1, 0.08), int(round(U(0.0) * SR)))
place(lmus, chord(GM + [74, 79], 2.0, 0.64), U(0.0), 0.34)                          # I'm getting ants...
place(lsfx, rustle(0.8, 1.0, 0.8, 31) * env(int(0.8 * SR), 0.02, 0.5), U(0.5), 0.05)   # ants (the carpet stirs)
place(lmus, chord(DM + [74], 1.4, 0.56), U(2.25), 0.26)                             # ...to work (the point)
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(2.85), 0.15)                            # snap zoom
place(lmus, chord(CMj + [76, 79], 1.6, 0.62), U(3.02), 0.34)                        # Genius.
place(lsfx, ding(79, 0.8, 1.0), U(3.04), 0.06)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.15 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the street bed (after the loop merge: it runs straight through the seam): the ant carpet, birds far away
street = np.clip(win(-1, M1, 0.1) + win(W1, M2, 0.1) + win(L1, WT, 0.1) + win(X2, PL, 0.1) + win(CR, DUR + 1, 0.1), 0, 1)
carpet = np.clip(win(-1, M1, 0.1) + win(L1, 22.54, 0.1) + win(X2, PL, 0.1) + 1.8 * win(CR, SI, 0.15) + 0.5 * win(SI, LP, 0.2) + win(LP, DUR + 1, 0.05), 0, 2)
sfx += swarm * 0.014 * carpet * (1 - 0.6 * win(15.45, 16.3, 0.1))
for c in [1.2, 5.0, 9.0, 19.0, 25.0, 35.9, 38.6]:
    if street[min(N - 1, int(c * SR))] > 0.5:
        place(sfx, S(note(93, 0.08, "sine", hi=4000) * 0.6, np.pad(note(96, 0.07, "sine", hi=4000), (int(0.1 * SR), 0)) * 0.5), c, 0.006)   # a bird, far off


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
