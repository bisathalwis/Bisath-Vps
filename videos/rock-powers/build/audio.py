"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Could Move Rock With Your Mind?" (48.81 s, loops).

The ending (the whip back to frame 1 at 48.5; loop time c = -0.31 .. 0) and the hook (the stomp, the boulder cracking
free, the punches that build the house, "Genius."; c = 0 .. 6.71) are ONE continuous cue split across the end and the
start of the video, so the loop is seamless. Story cues are in video time.

Our own theme: the light, hopping C - Am - F - G at 100 BPM on a soft felt piano. A colour per place (all synthesised):
- the plot: STOMPS (a deep thud), rock cracking free, stone grinding as it rises, punch whooshes and stone-block clacks,
  the roof slab slam, the door clunk; the seesaw creak and the cube's thud; the palm push and the hedge crash;
  slabs ripping out (crack + grind), the house's long creak; the pillar's rising rumble;
- the pyramid and the castle: warm wind; space: a soft high pad, no wind; the ruler: a slow low swell;
- the quarry: a far digger drone, clanks and dumped gravel; the river: a soft water wash.
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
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
rng = np.random.default_rng(10)
t = np.arange(N) / SR
WL, G, CA, BK, P1, PU, P2, P3, SP, RU, QU, END, LP = 6.71, 9.19, 10.02, 11.47, 14.37, 18.52, 20.55, 26.28, 32.65, 35.51, 40.68, 46.34, 48.5   # joins, mirror lib/world.js J
J1 = WL   # the first whip: the end of the loop cue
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


# ----------------------------------------------------------------- music: our own hopping theme on a soft piano
BPM = 100
B = 60 / BPM
CH = [[52, 55, 60, 64], [52, 57, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67]]   # C, Am, F, G
ROOT = [48, 45, 41, 43]
MOTIF = [72, None, 74, 76, None, 79, None, 76, 74, None, 72, None, 74, None, None, None]  # 16 eighths: a hopping little tune
DBM = [37, 49, 53, 56, 61]   # D-flat: the flat six, the "oh no"
_PIANO = {}
FM = [41, 53, 60, 65, 69]
AMm = [45, 57, 60, 64, 69]
BBM = [46, 58, 62, 65, 70]
CM = [48, 55, 60, 64, 67]
DMm = [38, 50, 57, 62, 65]
GMm = [43, 55, 58, 62, 67]
FLOW = [29, 41, 48, 53, 57]
GM = [43, 55, 59, 62, 67]
EMm = [40, 52, 55, 59, 64]
CMj = [48, 55, 60, 64, 67]
DM = [38, 50, 54, 57, 62]
GLOW = [31, 43, 50, 55, 59]
ELOWm = [28, 40, 47, 52, 55]
FLAT7 = [41, 53, 57, 60, 65]
DLOWm = [26, 38, 45, 50, 53]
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


# ================================================================= sound helpers for the storm
def thunder(at, buf, d=2.5, g=0.2, near=False):
    """a rolling rumble (far), or a crack and a boom (near); all below 5 kHz"""
    n = int(d * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=28, hi=900 if near else 260)
    am = fft_filter(rng.normal(0, 1, n), hi=7)
    am = 0.45 + 0.55 * np.abs(am) / max(1e-9, np.abs(am).max())
    e = env(n, 0.015 if near else 0.25, d * 0.6) * np.exp(-np.linspace(0, 2.4, n))
    y = x * am * e
    y /= max(1e-9, np.abs(y).max())
    if near:
        y = S(y, noiseband(0.2, 600, 4200, 0.001, 0.17) * 0.7, thump(48, 60, 7) * 0.9)
    place(buf, y, at, g)


def click(at, buf, g=0.08):
    """the plug seats: a small, dry click"""
    place(buf, S(tick(2400, 0.015) * 0.8, thump(220, 90, 60) * 0.5), at, g)


def tagpop(at, buf, m=79, g=0.05):
    """a tag pops on: a soft blip and a tiny thump"""
    place(buf, S(blip(m, 0.06), thump(240, 80, 40) * 0.25), at, g)



# ================================================================= sound helpers for the kitchen
def seal(at, buf, g=0.1):
    """the fridge door unsticks: a soft rubbery pop and a breath of cold air"""
    place(buf, S(thump(95, 40, 30) * 0.7, noiseband(0.08, 200, 900, 0.002, 0.07) * 0.4), at, g)
    place(buf, noiseband(0.9, 300, 2200, 0.15, 0.6) * 0.5, at + 0.04, g)


def chatter(t0, t1, buf, g=0.03, per=0.075):
    """chattering teeth: quick little double clicks, below 2.6 kHz"""
    k = 0
    q = np.random.default_rng(7)
    while t0 + k * per < t1:
        place(buf, tick(2200 if k % 2 else 1600, 0.012), t0 + k * per + q.uniform(0, 0.012), g)
        k += 1


def glide(at, buf, f0, f1, d, g=0.03):
    """a soft sine glide (the thermometer rising, a bar growing)"""
    n = int(d * SR)
    place(buf, (tone(np.geomspace(f0, f1, 40), d) + 0.3 * tone(np.geomspace(f0, f1, 40) * 2, d)) * env(n, 0.05, d * 0.3), at, g)


def motor(t0, t1, buf, g=0.05):
    """the compressor hums: a low 100 Hz buzz with a slow wobble, fading in and out"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * 100 * h * tt) / h ** 1.5 for h in range(1, 6)) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * tt))
    x = fft_filter(x + 0.4 * rumble((t1 - t0), 50, 400), hi=700)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.25, 0.3), t0, g)


def snap(at, buf, g=0.12):
    """a paper sheet snaps flat: a dry flick and a tiny thump"""
    place(buf, S(noiseband(0.06, 400, 3600, 0.001, 0.055), thump(200, 60, 40) * 0.3), at, g)


def press(at, buf, g=0.05):
    """an old print press stamps: a soft wooden thud and a faint clack"""
    place(buf, S(thump(75, 30, 14), noiseband(0.04, 500, 2000, 0.002, 0.035) * 0.25), at, g)


def drip(at, buf, g=0.03):
    place(buf, tone(np.linspace(1100, 520, 8), 0.06) * env(int(0.06 * SR), 0.003, 0.04), at, g)


def sizzle(at, buf, d=1.0, g=0.025):
    """warm air shimmering off the coils: a quiet airy hiss"""
    hiss(at, buf, d, g, 700, 3200)

# ----------------------------------------------------------------- floppy-episode sounds (our own, all synthesised)
def pop_in(at, buf, g=0.04, m=79):
    """something pops into place: a soft bubbly bloop"""
    d = 0.09
    place(buf, tone(np.geomspace(midi(m - 12), midi(m), 10), d) * env(int(d * SR), 0.003, 0.06), at, g)


def insert(at, buf, g=0.08):
    """a floppy goes into the drive: a plastic slide, then the shutter clunk as it seats"""
    place(buf, noiseband(0.22, 500, 2600, 0.03, 0.12) * 0.4, at - 0.25, g)
    place(buf, S(thump(150, 70, 45) * 0.6, noiseband(0.03, 700, 2600, 0.001, 0.025) * 0.6), at, g)
    place(buf, S(tick(2000, 0.02) * 0.7, thump(220, 60, 60) * 0.3), at + 0.09, g * 0.8)


def seek(t0, t1, buf, g=0.02, rate=9.0, f=310):
    """the drive reads: a soft stepper-motor buzz in little bursts, the head clicking track to track"""
    q = np.random.default_rng(int(t0 * 100) + 11)
    at = t0
    while at < t1:
        d = q.uniform(0.08, 0.2)
        n = int(d * SR)
        tt = np.arange(n) / SR
        ff = f * q.choice([1.0, 1.12, 1.26])
        x = (np.sign(np.sin(2 * np.pi * ff * tt)) * 0.25 + np.sin(2 * np.pi * ff * tt)) * env(n, 0.005, 0.02)
        place(buf, fft_filter(x, hi=1600), at, g)
        place(buf, tick(1500, 0.012), at, g * 0.6)
        at += d + q.uniform(0.02, 1.0 / rate)


def spin(t0, t1, buf, g=0.008, f=300):
    """the disk spinning: a quiet steady hum (300 rpm motor) with a soft rub"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * tt) / h ** 1.6 for h in range(1, 4)) * (0.85 + 0.15 * np.sin(2 * np.pi * 5 * tt))
    x = x + 0.5 * fft_filter(rng.normal(0, 1, n), lo=200, hi=900)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.08, 0.12), t0, g)


def grind(t0, t1, buf, g=0.03):
    """the drive struggling: a coarse buzzy grind with a wobble, the motor straining"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    f = 140 * (1 + 0.06 * np.sin(2 * np.pi * 3.3 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(np.sin(ph) * 2.5) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * tt)))
    x = fft_filter(x + 0.4 * fft_filter(rng.normal(0, 1, n), lo=300, hi=1500), hi=1800)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.1, 0.15), t0, g)


def tear(at, buf, g=0.07):
    """paper tears: a rough rip that speeds up"""
    d = 0.32
    n = int(d * SR)
    am = (np.abs(fft_filter(rng.normal(0, 1, n), hi=60)) * 4) ** 1.5
    place(buf, fft_filter(rng.normal(0, 1, n), lo=700, hi=4200) * np.clip(am, 0, 2) * env(n, 0.01, 0.08), at, g)


def lock_snap(at, buf, g=0.08):
    """a padlock snaps shut: a bright little metal clack"""
    nn = int(0.25 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(1180, 30), (1870, 40), (2650, 55)])
    place(buf, S(fft_filter(x, hi=3600) * 0.4, tick(2600, 0.015)), at, g)


def squash(at, buf, g=0.1):
    """the photo squashes against the slot: a soft rubbery splat and a wobble"""
    place(buf, S(thump(90, 70, 20) * 0.8, noiseband(0.1, 250, 1600, 0.003, 0.09) * 0.5), at, g)
    d = 0.45
    nn = int(d * SR)
    f = 260 * (1 + 0.25 * np.sin(np.linspace(0, 26, nn)) * np.exp(-np.linspace(0, 4, nn)))
    place(buf, tone(f, d) * env(nn, 0.01, 0.3) * 0.4, at + 0.03, g * 0.5)


def snip(at, buf, g=0.06):
    """scissors cut the photo in half: two quick dry snips"""
    for k in range(2):
        place(buf, S(noiseband(0.03, 1500, 4200, 0.001, 0.025), tick(3000, 0.01)), at + k * 0.08, g)


def clatter(t0, t1, buf, dens=30, g=0.025, lo=600, hi=3000):
    """floppies landing: lots of light plastic taps"""
    q = np.random.default_rng(int(t0 * 10) + 5)
    for c in np.sort(q.uniform(t0, t1, int((t1 - t0) * dens))):
        place(buf, S(noiseband(0.02, lo, hi, 0.001, 0.018), thump(300, 80, 80) * 0.2), c, g * q.uniform(0.4, 1.0))


def flutter(t0, t1, buf, g=0.03):
    """hundreds of photos streaming out: a papery flutter that swells"""
    n = int((t1 - t0) * SR)
    am = 0.5 + 0.5 * np.abs(fft_filter(rng.normal(0, 1, n), hi=40)) / 0.05
    x = fft_filter(rng.normal(0, 1, n), lo=900, hi=3800) * np.clip(am, 0, 3)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.4), t0, g)


def stackup(t0, d, buf, g=0.05):
    """the column builds: a rapid rising rattle of disks landing on disks"""
    q = np.random.default_rng(int(t0 * 10) + 9)
    nk = int(d * 70)
    for k in range(nk):
        u = k / nk
        place(buf, S(noiseband(0.012, 800 + 1200 * u, 2600 + 1200 * u, 0.0005, 0.011)), t0 + d * (u ** 0.8), g * q.uniform(0.5, 1.0))
    glide(t0, buf, 180, 720, d, g * 0.5)


def bonk(at, buf, g=0.1):
    """a floppy bonks off the phone: a hollow plastic knock and a little wobble"""
    nn = int(0.3 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(520, 25), (1340, 45)])
    place(buf, S(fft_filter(x, hi=2500) * 0.6, thump(200, 80, 40) * 0.4), at, g)
    place(buf, S(thump(260, 60, 50) * 0.3, noiseband(0.03, 700, 2400, 0.001, 0.025) * 0.4), at + 0.24, g * 0.6)   # it lands flat


def clink(at, buf, g=0.03, f=1500):
    """a coffee mug set down: a soft ceramic clink"""
    nn = int(0.3 * SR)
    tt = np.arange(nn) / SR
    x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * 18 * k) for k in (1, 1.63, 2.4))
    place(buf, S(fft_filter(x, hi=4000) * 0.5, thump(160, 40, 50) * 0.4), at, g)


def relay(t0, t1, buf, g=0.02, per=0.23):
    """an old computer room: soft relay clicks and tape-reel rustle"""
    q = np.random.default_rng(int(t0 * 10) + 13)
    at = t0
    while at < t1:
        place(buf, S(tick(1800, 0.01), thump(400, 60, 90) * 0.2), at, g * q.uniform(0.4, 1.0))
        at += per * q.uniform(0.5, 1.5)


def hum70(t0, t1, buf, g=0.02):
    """a 1970s machine room: a low mains hum (60 Hz) and fan air"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * 60 * h * tt) / h ** 1.2 for h in (1, 2, 3, 5)) * 0.4 + fft_filter(rng.normal(0, 1, n), lo=150, hi=1200)
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.3), t0, g)


# ----------------------------------------------------------------- pigeon-episode sounds (our own, all synthesised)
def coo(at, buf, g=0.05):
    """a soft pigeon coo: "croo-oo", a low throaty glide with a flutter, low-passed"""
    for k, (d, f0, f1) in enumerate([(0.22, 270, 320), (0.38, 310, 250)]):
        n = int(d * SR)
        tt = np.arange(n) / SR
        f = np.geomspace(f0, f1, n)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * (0.75 + 0.25 * np.sin(2 * np.pi * 22 * tt))
        place(buf, fft_filter(x, hi=1400) * env(n, 0.03, d * 0.5), at + k * 0.24, g)


def wings(t0, t1, buf, g=0.04, rate=7.0):
    """wing beats: soft feathery whumps"""
    q = np.random.default_rng(int(t0 * 100) + 5)
    at = t0
    while at < t1:
        place(buf, S(noiseband(0.07, 250, 1800, 0.008, 0.055), thump(110, 30, 30) * 0.25), at, g * q.uniform(0.7, 1.0))
        at += 1 / rate * q.uniform(0.9, 1.1)


def wind(t0, t1, buf, g=0.03):
    """wind up high: low airy noise, slowly swelling"""
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    x = fft_filter(rng.normal(0, 1, n), lo=120, hi=900) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * tt + t0))
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.3), t0, g)


def hawk(at, buf, g=0.012):
    """a soft, distant hawk cry: a falling "kee-ahh" with a little vibrato (well under 5 kHz)"""
    d = 0.7
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = np.geomspace(1900, 1250, n) * (1 + 0.012 * np.sin(2 * np.pi * 9 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    place(buf, fft_filter(np.sin(ph) + 0.3 * np.sin(2 * ph), hi=3500) * env(n, 0.04, 0.4), at, g)


# ----------------------------------------------------------------- mail-episode sounds (our own, all synthesised)
def chuff(t0, t1, buf, g=0.02, per=0.36):
    """a steam train far off: soft breathy chuffs in pairs, low-passed"""
    k = 0
    while t0 + k * per < t1:
        place(buf, noiseband(0.16, 200, 1400, 0.01, 0.13) * (1.0 if k % 2 == 0 else 0.6), t0 + k * per, g)
        k += 1


def whistle(at, buf, d=1.1, g=0.012):
    """a far steam whistle: a soft two-tone chord (sines, well under 5 kHz)"""
    n = int(d * SR)
    place(buf, (tone(np.full(4, 560.0), d) + tone(np.full(4, 700.0), d) * 0.8) * env(n, 0.08, 0.4), at, g)


def jet(t0, t1, buf, g=0.05):
    """a plane high overhead: a low airy rumble that swells and fades"""
    n = int((t1 - t0) * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=60, hi=700)
    x = x / max(1e-9, np.abs(x).max()) * np.sin(np.linspace(0, np.pi, n)) ** 1.5
    place(buf, x, t0, g)


def crinkle(t0, t1, buf, g=0.015):
    """snack wrappers: little crackly rustles"""
    q = np.random.default_rng(int(t0 * 10) + 3)
    for c in np.sort(q.uniform(t0, t1, int((t1 - t0) * 18))):
        place(buf, noiseband(0.03, 1500, 4200, 0.001, 0.025), c, g * q.uniform(0.4, 1.0))


# ----------------------------------------------------------------- rock-episode sounds (our own, all synthesised)
def stomp(at, buf, g=0.2):
    """a foot stamps the ground: a deep body thud and a little grit"""
    place(buf, S(thump(48, 50, 9) * 1.0, rumble(0.5, 30, 160) * 0.5, noiseband(0.08, 200, 1200, 0.002, 0.07) * 0.25), at, g)


def rockcrack(at, buf, g=0.12):
    """rock splitting free: a sharp crack, a thud and pebbles"""
    crack(at, buf, g * 0.8)
    place(buf, S(thump(70, 40, 12) * 0.6, rumble(0.7, 40, 300) * 0.5), at, g)
    q = np.random.default_rng(int(at * 100))
    for c in at + 0.12 + np.sort(q.uniform(0, 0.7, 9)):
        place(buf, S(noiseband(0.02, 900, 3200, 0.001, 0.016), thump(500, 80, 80) * 0.2), c, g * 0.18 * q.uniform(0.4, 1.0))


def scrape(t0, t1, buf, g=0.03):
    """stone grinding against stone as it rises: a low, gritty rumble"""
    n = int((t1 - t0) * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=60, hi=700) * (0.6 + 0.4 * np.abs(np.sin(np.linspace(0, 23, n))))
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.15, 0.25), t0, g)


def clack(at, buf, g=0.05):
    """one stone block landing on another"""
    place(buf, S(thump(130, 60, 30) * 0.7, noiseband(0.03, 500, 2600, 0.001, 0.025) * 0.5), at, g)


def punch(at, buf, g=0.08):
    """a fast fist through the air"""
    place(buf, whoosh(0.18, 0.4, 400, 2400), at - 0.05, g)


def creak_long(t0, d, buf, g=0.05):
    """a house creaking as it leans: a slow, low, wobbling groan"""
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = np.geomspace(140, 95, n) * (1 + 0.04 * np.sin(2 * np.pi * 7 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.3 * np.sin(3.1 * ph)) * (0.7 + 0.3 * rng.normal(0, 1, n).clip(-1, 1))
    place(buf, fft_filter(x, hi=1500) * env(n, 0.2, 0.4), t0, g)


def gravel(at, buf, d=0.8, g=0.04):
    """gravel tipped out of a truck: a sliding hiss"""
    place(buf, noiseband(d, 300, 2500, 0.05, d * 0.6), at, g)


def wash(t0, t1, buf, g=0.02):
    """a river: a soft, steady water wash"""
    n = int((t1 - t0) * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=250, hi=2200) * (0.8 + 0.2 * np.sin(np.linspace(0, 9, n)))
    place(buf, x / max(1e-9, np.abs(x).max()) * env(n, 0.3, 0.3), t0, g)


music = np.zeros(N)
sfx = np.zeros(N)
roomN = fft_filter(rng.normal(0, 1, N), lo=120, hi=1400)       # circular: a seamless quiet room tone at the loop
roomN /= np.abs(roomN).max()

# ---- WL. stacked stone is super strong.
music += groove(WL + 0.05, G - 0.1, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(WL, G, 0.08)
for c in [6.85, 7.25, 7.74, 8.45]:
    place(sfx, whoosh(0.25, 0.4, 300, 1800), c - 0.2, 0.05)
    clack(c, sfx, 0.09)                                                               # one block per word
place(music, chord(FM + [77], 1.2, 0.5), 6.85, 0.26)                                  # stacked
place(music, chord(CMj + [76, 79], 1.4, 0.56), 8.03, 0.3)                             # super strong
tagpop(8.03, sfx, 79)                                                                 # HALF RIGHT
place(sfx, S(thump(80, 40, 14) * 0.5), 8.1, 0.06)                                     # the arrows press down
place(sfx, whoosh(0.5, 0.55, 300, 2600), G - 0.3, 0.26)                               # whip to the pyramid

# ---- G. pyramids, castles... still standing.
wind(G, BK - 0.05, sfx, 0.035)
music += pad(G + 0.05, BK - 0.1, 0.8) * win(G, BK, 0.2)
place(music, chord(AMm + [76], 1.4, 0.52), 9.32, 0.28)                                # pyramids
place(sfx, whoosh(0.4, 0.5, 300, 2600), CA - 0.25, 0.22)                              # whip-pan to the castle
place(music, chord(FM + [77], 1.4, 0.52), 10.1, 0.28)                                 # castles
bird(10.5, sfx, 0.008)
place(music, chord(CMj + [76, 79], 1.6, 0.58), 10.78, 0.3)                            # still standing
tagpop(10.78, sfx, 79)
place(sfx, whoosh(0.5, 0.55, 300, 2600), BK - 0.3, 0.26)                              # whip back to you

# ---- BK. no bricks. no builders. no bill.
music += groove(BK + 0.05, P1 - 0.1, "stacc", 0.85, drums=True, mel=True, step=0.5, k0=8) * win(BK, P1, 0.08)
for pop_t, x_t, m in [(11.49, 11.85, 76), (12.5, 12.86, 79), (13.62, 13.86, 81)]:
    pop_in(pop_t, sfx, 0.04, m)                                                       # the prop pops up
    place(sfx, S(thump(90, 50, 16) * 0.6, noiseband(0.04, 500, 2200, 0.001, 0.035) * 0.4), x_t, 0.09)   # red cross: THUNK
place(music, chord(GM + [74, 79], 1.4, 0.56), 13.86, 0.3)                             # no bill
place(sfx, whoosh(0.5, 0.55, 300, 2600), P1 - 0.3, 0.26)                              # whip to the seesaw

# ---- P1. problem one: a block this big weighs as much as two cars.
place(music, chord(DMm, 1.6, 0.5), 14.45, 0.26)                                       # problem one
place(sfx, S(thump(70, 40, 14) * 0.5), 14.45, 0.08)
tagpop(14.45, sfx, 72)
stomp(14.75, sfx, 0.12)                                                               # into the low stance
pop_in(14.85, sfx, 0.035, 72)                                                         # the cube appears
place(sfx, whoosh(0.3, 0.5, 300, 1600), 15.15, 0.1)                                   # it drops
place(sfx, S(thump(55, 40, 9) * 1.0, rumble(0.6, 30, 200) * 0.4), 15.41, 0.2)         # THUD on the plank
creak(15.5, sfx, 0.5, 0.05)                                                           # the seesaw swings
creak(16.0, sfx, 0.4, 0.035)
place(music, chord(DBM, 1.4, 0.5), 15.93, 0.26)                                       # big (oh no)
tagpop(16.35, sfx, 79)                                                                # 2.7 TONNES
place(music, chord(GMm + [70], 1.4, 0.52), 17.48, 0.28)                               # two cars
bonk(17.5, sfx, 0.04)                                                                 # the cars bounce
place(sfx, whoosh(0.5, 0.55, 300, 2600), PU - 0.3, 0.26)                              # whip

# ---- PU. and every push... pushes me back.
stomp(18.62, sfx, 0.08)                                                               # front stance
place(sfx, whoosh(0.3, 0.6, 300, 2000), 18.82, 0.14)                                  # the palm push
place(music, chord(FM + [72], 1.2, 0.5), 18.9, 0.26)
place(sfx, whoosh(0.7, 0.7, 250, 1800), 19.3, 0.18)                                   # YOU fly backwards
place(music, chord(DBM, 1.6, 0.58), 19.3, 0.3)
tagpop(19.3, sfx, 79)                                                                 # NEWTON
place(sfx, S(noiseband(0.5, 300, 2400, 0.005, 0.4) * 0.8, thump(90, 40, 14) * 0.6), 19.97, 0.12)   # into the hedge: leaves
place(sfx, whoosh(0.5, 0.55, 300, 2600), P2 - 0.3, 0.26)                              # whip down

# ---- P2. problem two: rock comes from somewhere. I dug a hole next to my house. my house noticed.
music += pad(P2 + 0.1, P3 - 0.1, 0.7, transpose=-12) * win(P2, P3, 0.3)
place(music, chord(DMm, 1.6, 0.5), 20.6, 0.26)                                        # problem two
tagpop(20.6, sfx, 72)
stomp(20.7, sfx, 0.1)
for c in [20.9, 21.3, 21.8, 22.15]:
    rockcrack(c, sfx, 0.08)                                                           # a slab rips out
    scrape(c, c + 0.6, sfx, 0.025)
place(music, chord(GMm + [70], 1.6, 0.52), 22.47, 0.28)                               # somewhere
tagpop(22.47, sfx, 76)
place(sfx, S(thump(60, 30, 10) * 0.5), 22.7, 0.05)                                    # the boulder flops into the hole
place(music, chord(FM + [72], 1.4, 0.5), 23.47, 0.26)                                 # hole
creak_long(24.85, 1.3, sfx, 0.06)                                                     # the house leans in
place(sfx, S(thump(50, 30, 9) * 0.8, rumble(0.6, 30, 180) * 0.4), 25.6, 0.14)          # it settles: noticed
place(music, chord(DBM, 1.8, 0.6), 25.6, 0.3)
place(sfx, whoosh(0.5, 0.55, 300, 2600), P3 - 0.3, 0.26)                              # whip

# ---- P3. problem three: I lifted the ground I was standing on. wait...
music += groove(P3 + 0.05, 29.3, "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(P3, 29.35, 0.08)
place(music, chord(DMm, 1.6, 0.5), 26.35, 0.26)                                       # problem three
tagpop(26.35, sfx, 72)
stomp(27.2, sfx, 0.22)                                                                # STOMP
rockcrack(27.33, sfx, 0.07)
scrape(27.33, 28.85, sfx, 0.05)                                                       # the pillar rises
glide(27.35, sfx, 110, 330, 1.45, 0.02)
place(music, chord(GM + [74, 79], 1.4, 0.54), 27.85, 0.28)                            # ground
place(sfx, S(thump(60, 30, 10) * 0.6), 28.85, 0.08)                                   # it stops
place(sfx, ding(84, 1.1, 1.0), 29.37, 0.08)                                           # wait (the idea)
place(music, piano(76, 1.4, 0.45), 29.37, 0.18)
music += swell(30.3, SP, [48, 55, 60, 64, 67], 0.035)                                 # crane up into the sky
place(music, chord(GM + [74, 79], 1.6, 0.52), 31.44, 0.26)                            # solid ground? (hanging)
wind(30.2, SP, sfx, 0.035)
place(sfx, whoosh(0.8, 0.8, 400, 3000), SP - 0.6, 0.3)                                # into the white flash

# ---- SP. plot twist: the Moon. twice a day.
music += groove(SP + 0.15, RU - 0.15, "music_box", 0.9, drums=False, mel=True, step=1.0, k0=8) * win(SP, RU, 0.1)
place(music, chord(DMm + [74, 77], 1.6, 0.56), 32.73, 0.3)                            # plot twist
place(sfx, S(thump(70, 40, 14) * 0.5), 32.73, 0.08)
tagpop(32.73, sfx, 72)
place(sfx, whoosh(0.6, 0.4, 300, 1800), 33.6, 0.08)                                   # the Moon slides in
place(music, chord(CMj + [76, 79], 1.6, 0.58), 33.89, 0.3)                            # the Moon
place(sfx, ding(84, 0.9, 1.0), 33.9, 0.05)
music += swell(34.0, 34.9, [43, 50, 55, 59], 0.03)                                    # the bulge rises
tagpop(34.0, sfx, 79)
place(music, chord(FM + [77], 1.4, 0.52), 34.75, 0.28)                                # twice a day
place(sfx, whoosh(0.6, 0.7, 300, 2600), RU - 0.5, 0.24)                               # dive into the dark

# ---- RU. it lifts the ground under your feet by up to a ruler's length. you can't even feel it.
music += pad(RU + 0.1, QU - 0.1, 0.8) * win(RU, QU, 0.3)
wind(RU, QU, sfx, 0.018)
scrape(36.2, 38.4, sfx, 0.018)                                                        # the ground rises (very softly)
glide(36.3, sfx, 160, 260, 2.0, 0.012)
place(music, chord(GM + [74, 79], 1.6, 0.56), 38.41, 0.3)                             # ruler's length
tagpop(38.41, sfx, 79)
glide(38.5, sfx, 260, 160, 1.1, 0.01)                                                 # and back down
place(sfx, blip(76, 0.07), 39.74, 0.03)                                               # can't feel it: shrug
place(music, chord(AMm + [76], 1.2, 0.48), 40.04, 0.24)
place(sfx, whoosh(0.5, 0.55, 300, 2600), QU - 0.3, 0.26)                              # whip to the quarry

# ---- QU. and humans? with diggers, we move more earth every year than all the rivers on Earth.
music += groove(QU + 0.05, END - 0.1, "piano", 0.85, drums=True, mel=True, step=0.5, k0=8) * win(QU, END, 0.08)
motor(QU, END - 0.05, sfx, 0.025)                                                     # the diggers' far drone
for c in [41.4, 42.4, 43.6, 44.6]:
    clank(c, sfx, 0.06)                                                               # buckets
gravel(42.9, sfx, 0.9, 0.04)
gravel(44.3, sfx, 0.9, 0.035)
place(music, chord(FM + [77], 1.2, 0.5), 41.85, 0.26)                                 # diggers
tagpop(43.47, sfx, 79)                                                                # BILLIONS OF TONNES
place(music, chord(GM + [74], 1.4, 0.52), 43.89, 0.28)                                # every year
wash(44.6, END - 0.05, sfx, 0.03)                                                     # the river
place(music, chord(CMj + [76, 79], 1.6, 0.58), 45.05, 0.3)                            # rivers
tagpop(45.05, sfx, 79)
place(sfx, whoosh(0.5, 0.55, 300, 2600), END - 0.3, 0.26)                             # whip home

# ---- END. still genius. okay... watch this.
music += groove(END + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(END, LP, 0.08)
place(music, chord(CMj + [76, 79], 1.6, 0.62), 46.62, 0.34)                           # still genius
place(sfx, ding(84, 0.8, 1.0), 46.64, 0.06)
place(sfx, blip(79, 0.06), 47.35, 0.03)                                               # okay...
place(sfx, whoosh(0.3, 0.4, 300, 1800), 47.35, 0.06)                                  # fists to the hips
pop_in(47.6, sfx, 0.03, 84)                                                           # the boulder panics
place(sfx, whoosh(0.3, 0.45, 400, 2400), 48.0, 0.08)                                  # knee up

# ================================================================= the loop cue: back to frame 1 + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = LP - DUR                                  # -0.31: the ending starts at the whip back to frame 1
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.4, 0.3, 300, 2600), U(C0), 0.26)                               # whip back to frame 1
lmus += groove(U(0.0) + 0.05, U(J1 - 0.05), "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(U(0.0), U(J1), 0.08)
lmus += swell(E(LP), U(0.0), [48, 55, 60, 64], 0.03)                                # the push into frame 1
# the hook: STOMP, the boulder cracks free and rises, punches build the house, the roof slams, "Genius."
stomp(U(0.4), lsfx, 0.24)                                                           # STOMP
rockcrack(U(0.48), lsfx, 0.12)                                                      # the boulder cracks free
place(lmus, chord(CMj + [72, 76], 2.0, 0.62), U(0.48), 0.32)                        # I can move rock
scrape(U(0.6), U(2.3), lsfx, 0.04)                                                  # it rises with your fists
place(lmus, chord(FM + [77], 1.4, 0.54), U(2.1), 0.28)                              # mind
q = np.random.default_rng(5)
for k, c in enumerate([3.45, 3.8, 4.15, 4.5, 4.85]):
    punch(U(c), lsfx, 0.1)                                                          # punch, punch, punch...
for c in np.arange(3.9, 5.3, 0.085):
    clack(U(c), lsfx, 0.035 * q.uniform(0.6, 1.0))                                  # blocks land, course by course
place(lmus, chord(AMm + [76], 1.4, 0.52), U(4.06), 0.28)                            # house
tagpop(U(4.96), lsfx, 79)                                                           # BUILD TIME: 5 SECONDS
place(lmus, chord(GM + [74], 1.2, 0.52), U(4.96), 0.28)                             # five seconds
place(lsfx, S(thump(55, 40, 9) * 1.0, rumble(0.5, 30, 200) * 0.4), U(5.35), 0.18)    # the roof slab slams
place(lsfx, S(thump(160, 60, 30) * 0.6), U(5.55), 0.07)                             # the door clunks down... on the roof
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(5.75), 0.12)                            # push in to my face
place(lmus, chord(GM + [74, 79], 1.6, 0.62), U(6.06), 0.34)                         # Genius.
place(lsfx, ding(84, 0.8, 1.0), U(6.08), 0.06)
place(lsfx, whoosh(0.5, 0.55, 300, 2600), U(J1 - 0.3), 0.26)                        # whip to the stack
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.15 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the room tone (after the loop merge: it runs straight through the seam): outdoors everywhere but space
sfx += roomN * 0.004 * np.clip(1 - win(SP, RU, 0.15), 0, 1)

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
