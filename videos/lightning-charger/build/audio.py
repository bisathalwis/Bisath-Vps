"""Music + SFX (numpy) mixed with your ElevenLabs narration, for "What If You Charged Your Phone With Lightning?" (49.99 s, loops).

The ending (the whip back to the hill and the push into frame 1; loop time c = -1.39 .. 0) and the hook (the plug clicks,
"Genius."; c = 0 .. 3.66) are ONE continuous cue split across the end and the start of the video, so the loop is seamless.
Story cues are in video time.

Our own theme (new for this episode): a confident, cheeky F - Am - Bb - C at 104 BPM on a soft felt piano, with rain and
thunder under every hill scene. A colour per world:
- the hill: pedalled arpeggio and rain;
- the slow-mo: a rising swell;
- frozen time: near silence and a faint ring;
- the charger lab: tiptoe staccato, then a roaring hose;
- the replay: a low pad;
- the Sun: a rising run;
- crispy: falling notes;
- the time-lapse: a fast clock;
- the planet: a soft music box;
- the living room: the theme, warm, with rain on the window.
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
ST, H2, SU, H3, PL, RM, LP = 18.08, 23.12, 29.05, 31.3, 40.65, 43.9, 48.6   # joins, mirror lib/world.js J
J1 = 3.66   # the first whip: the end of the loop cue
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
BPM = 104
B = 60 / BPM
CH = [[53, 57, 60, 65], [52, 57, 60, 64], [53, 58, 62, 65], [52, 55, 60, 64]]   # F, Am, Bb, C
ROOT = [41, 45, 46, 48]
MOTIF = [77, None, None, 76, 72, None, 74, None, 72, None, 69, None, 72, None, None, None]  # 16 eighths: a cocky little turn
_PIANO = {}
FM = [41, 53, 60, 65, 69]
AMm = [45, 57, 60, 64, 69]
BBM = [46, 58, 62, 65, 70]
CM = [48, 55, 60, 64, 67]
DMm = [38, 50, 57, 62, 65]
GMm = [43, 55, 58, 62, 67]
FLOW = [29, 41, 48, 53, 57]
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


# ================================================================= the story (video time J1 .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
hum = fft_filter(rng.normal(0, 1, N), lo=90, hi=500)
hum /= np.abs(hum).max()
rainN = fft_filter(rng.normal(0, 1, N), lo=500, hi=4200)   # an FFT filter is circular, so the rain is seamless at the loop
rainN /= np.abs(rainN).max()
hoseN = fft_filter(rng.normal(0, 1, N), lo=70, hi=1600)
hoseN /= np.abs(hoseN).max()

# ---- H. the hill: the bolt and the joules, the phone's x-ray, the sum, the boots
music += groove(J1 + 0.05, 14.6, "piano", 0.85, drums=True, mel=True, step=0.5, k0=16) * win(J1, 14.65, 0.1)
place(sfx, whoosh(0.5, 0.5, 300, 2600), J1 - 0.3, 0.24)                             # whip up to the cloud
place(music, chord(FM + [77], 1.4, 0.58), 3.66, 0.28)                                # one bolt
for c in [3.95, 4.5, 5.06, 5.7]:
    zap(c, sfx, 0.035)                                                               # the far bolt restrikes
thunder(4.2, sfx, 3.2, 0.13)
tagpop(5.06, sfx, 79)                                                                # 1 BOLT = 1,000,000,000 J
place(sfx, whoosh(0.35, 0.45, 400, 3000), 6.3, 0.18)                                 # snap down into the phone
place(music, chord(AMm + [76], 1.4, 0.56), 6.46, 0.28)                               # my phone holds...
place(sfx, hum[: int(1.6 * SR)] * env(int(1.6 * SR), 0.1, 0.5), 6.5, 0.03)            # the x-ray hum
tagpop(7.62, sfx, 76)                                                                # PHONE = 50,000 J
place(music, chord(BBM + [74], 1.4, 0.56), 8.83, 0.28)                               # that's...
place(sfx, tick(2000, 0.02), 9.6, 0.05)                                              # the divide line
for i in range(18):
    place(sfx, tick(2400 if i % 2 else 1700, 0.015), 10.41 + i * 0.055, 0.025)       # the counter rolls
place(music, chord(CM + [72, 76], 1.6, 0.62), 11.45, 0.34)                           # FIFTY YEARS!
run([72, 76, 79, 84], 11.45, 0.07, 0.5, 0.14, music)
place(sfx, ding(81, 0.8, 1.0), 11.47, 0.07)
place(sfx, thump(110, 40, 26), 11.82, 0.08)                                          # you land from the hop
place(sfx, whoosh(0.45, 0.5, 250, 2000), 12.85, 0.2)                                 # whip down to the boots
place(music, chord(FM + [72], 1.4, 0.56), 13.04, 0.26)                               # safety first
tagpop(13.6, sfx, 79)                                                                # MY SAFETY GEAR
place(sfx, S(thump(130, 50, 30), noiseband(0.05, 300, 1200, 0.002, 0.04) * 0.3), 14.15, 0.1)   # rubber heel tap
place(sfx, thump(120, 40, 30), 14.33, 0.05)

# ---- slow-mo: the leader steps down; contact; frozen time
music += swell(14.7, 15.36, [41, 53, 60, 65, 69], 0.05)
place(sfx, rumble(0.7, 30, 160) * env(int(0.7 * SR), 0.5, 0.1), 14.68, 0.08)
for c in [14.82, 15.0, 15.14, 15.26]:
    place(sfx, noiseband(0.09, 500, 2600, 0.003, 0.08), c, 0.04)                     # the leader crackles, slowed
thunder(15.36, sfx, 1.2, 0.34, near=True)                                            # CONTACT
place(music, chord(FLOW + [60, 65, 69], 2.2, 0.7), 15.36, 0.42)
place(sfx, (np.sin(2 * np.pi * 1050 * np.arange(int(1.8 * SR)) / SR) * env(int(1.8 * SR), 0.3, 0.6)), 15.45, 0.006)   # frozen: a faint ring
for i in range(6):
    place(sfx, tick(2400, 0.015), 16.6 + i * 0.1, 0.03)                              # the stopwatch
tagpop(17.02, sfx, 76)                                                               # tens of microseconds
place(sfx, whoosh(0.3, 0.45, 400, 3000), 17.12, 0.16)                                # snap back to full speed
thunder(17.3, sfx, 2.2, 0.2)                                                         # the thunder finally arrives
place(music, chord(DMm + [69], 1.6, 0.56), 17.3, 0.28)                               # microseconds (deadpan)
place(sfx, whoosh(0.5, 0.55, 300, 2600), ST - 0.3, 0.26)                             # whip into the charger lab

# ---- ST. the charger lab: a trickle vs a fire hose
music += groove(ST + 0.05, 20.2, "stacc", 0.8, drums=False, mel=False, step=1.0, k0=0) * win(ST, 20.25, 0.08)
place(music, chord(FM + [72], 1.3, 0.54), 18.17, 0.26)                               # my charger sips
q = np.random.default_rng(21)
for i in range(16):
    bubble(18.81 + i * 0.085 + q.uniform(0, 0.03), sfx, 0.012)                      # the trickle of dots
tagpop(19.19, sfx, 76)                                                               # 20 W
place(sfx, blip(84, 0.06), 19.73, 0.04)                                              # +1 %
place(sfx, whoosh(0.45, 0.5, 250, 2200), 20.0, 0.24)                                 # whip right to the hose
place(music, chord(FLOW + [60, 65], 1.8, 0.66), 20.31, 0.38)                         # lightning shoves in
sfx += hoseN * 0.1 * win(20.75, 22.95, 0.15) * np.clip((t - 20.6) / 0.5, 0, 1)        # the torrent roars
clank(21.49, sfx, 0.08)                                                              # the phone shakes
for i in range(4):
    zap(22.0 + i * 0.09, sfx, 0.04)                                                  # sparks
tagpop(22.43, sfx, 81)                                                               # up to a trillion W
place(music, chord(CM + [76], 1.4, 0.58), 22.43, 0.3)
place(sfx, whoosh(0.5, 0.55, 300, 2600), H2 - 0.3, 0.26)                             # whip to the frozen replay

# ---- H2. the frozen replay: heat, light, thunder; heat vision
music += pad(H2 + 0.05, SU - 0.05, 0.9, transpose=-12) * win(H2, SU, 0.3)
place(music, chord(DMm + [65], 1.6, 0.54), 23.16, 0.26)                              # problem two
tagpop(24.15, sfx, 76)                                                               # most energy never reaches the ground
music += swell(24.6, 25.1, [53, 60, 65, 69], 0.03)                                   # heat shimmer
place(sfx, sparkle(0.5, 84), 25.56, 0.06)                                            # light: the glare
thunder(26.03, sfx, 2.0, 0.3, near=True)                                             # thunder: the shock rings
place(music, chord(FLOW + [60], 1.6, 0.6), 26.03, 0.3)
place(sfx, tone(np.linspace(70, 150, 30), 2.4) * env(int(2.4 * SR), 0.3, 0.6), 26.5, 0.04)   # heat vision hum
place(music, chord(AMm + [76], 1.4, 0.58), 27.04, 0.3)                               # 50,000 F
tagpop(27.04, sfx, 79)
place(sfx, whoosh(0.5, 0.55, 300, 2600), SU - 0.3, 0.26)                             # whip up to the Sun

# ---- SU. the Sun: the bar shoots 5x
run([65, 69, 72, 77, 81], 29.1, 0.08, 0.5, 0.15, music)
place(sfx, tone(np.linspace(300, 1300, 30), 0.9) * env(int(0.9 * SR), 0.05, 0.3), 29.39, 0.03)   # the bar shoots up
place(music, chord(BBM + [74, 77], 1.6, 0.6), 29.39, 0.32)
tagpop(30.37, sfx, 81)                                                               # 5x hotter
place(music, chord(CM + [76, 79], 1.4, 0.6), 30.37, 0.3)
place(sfx, whoosh(0.5, 0.55, 300, 2600), H3 - 0.3, 0.26)                             # whip down to the crispy phone

# ---- H3. crispy; oh no
hiss(31.35, sfx, 2.0, 0.03, 700, 3000)                                               # the phone smoulders
place(music, chord(DMm, 1.6, 0.5), 31.34, 0.24)                                      # battery...
place(sfx, whoosh(0.3, 0.45, 400, 3000), 32.1, 0.15)                                 # snap to the 0 %
for i, m in enumerate([72, 69, 65, 60]):
    place(music, piano(m, 0.9, 0.5), 32.24 + i * 0.13, 0.2)                          # zero percent (deflating)
puff(32.9, sfx, 0.7, 0.09)                                                           # smoke puff
place(music, chord(DLOWm + [57, 62], 1.8, 0.64), 33.34, 0.36)                        # crispy!
place(sfx, thump(90, 50, 18), 33.34, 0.1)
place(sfx, thump(120, 40, 28), 33.6, 0.07)                                           # you land from the startle hop
for c in [33.96, 34.08, 34.22]:
    crack(c, sfx, 0.05)                                                              # embers pop

# ---- the time-lapse: a fast clock, bolts everywhere but your rod
place(sfx, whoosh(0.4, 0.5, 300, 2400), 34.3, 0.18)
clock(34.45, 37.2, sfx, 0.02, 0.09)
music += groove(34.45, 37.2, "stacc", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(34.45, 37.25, 0.08)
for c in [34.9, 35.5, 36.1, 36.7]:
    zap(c, sfx, 0.03)
    thunder(c + 0.12, sfx, 1.1, 0.1)
tagpop(35.5, sfx, 76)                                                                # unpredictable

# ---- the boots: zero protection; oops
place(sfx, whoosh(0.3, 0.45, 400, 3000), 37.15, 0.16)                                # snap to the boots
place(music, chord(GMm + [70], 1.4, 0.54), 37.29, 0.26)                              # and rubber boots?
place(sfx, hum[: int(1.2 * SR)] * env(int(1.2 * SR), 0.1, 0.4), 38.0, 0.03)           # x-ray boots
place(sfx, S(thump(70, 40, 14) * 0.6), 38.7, 0.14)                                   # ZERO PROTECTION
tagpop(38.7, sfx, 72)
place(music, chord(DLOWm + [57], 1.6, 0.58), 38.7, 0.3)
place(music, piano(76, 0.7, 0.5), 39.83, 0.2)                                        # oops (two sheepish notes)
place(music, piano(72, 1.0, 0.45), 40.0, 0.2)
music += swell(40.22, 40.65, [53, 60, 65, 69, 72], 0.04)                             # up and away
place(sfx, whoosh(0.7, 0.8, 400, 3000), PL - 0.6, 0.3)                               # into the white flash

# ---- PL. the planet: storms everywhere
music += groove(PL + 0.05, RM - 0.1, "music_box", 0.8, drums=False, mel=True, step=1.0, k0=8) * win(PL, RM, 0.1)
place(music, chord(FLOW + [60, 65, 69, 72], 2.4, 0.6), 40.7, 0.32)                  # good news
thunder(41.32, sfx, 2.5, 0.08)
tagpop(41.92, sfx, 79)                                                               # 40 a second
for i in range(14):
    place(sfx, tick(2400 if i % 2 else 1900, 0.012), 42.6 + i * 0.085, 0.018)       # the counter ticks
tagpop(43.3, sfx, 81)                                                                # 1.3 billion a year
place(music, chord(BBM + [74], 1.4, 0.56), 43.3, 0.26)
place(sfx, whoosh(0.7, 0.8, 400, 3000), RM - 0.6, 0.3)                               # into the white flash

# ---- RM. the living room: the theme, warm; rain on the window
music += groove(RM + 0.05, LP - 0.05, "piano", 0.9, drums=True, mel=True, step=0.5, k0=0) * win(RM, LP, 0.08)
place(music, chord(FM + [72, 77], 1.6, 0.6), 43.95, 0.32)                            # so I'm charging indoors
tagpop(44.96, sfx, 76)                                                               # when thunder roars
place(sfx, whoosh(0.3, 0.45, 400, 3000), 45.8, 0.15)                                 # snap to the plug
click(46.05, sfx, 0.09)                                                              # with a plug
place(music, chord(CM + [76, 79], 1.6, 0.6), 46.91, 0.32)                            # Revolutionary.
place(music, chord(FM + [77, 81], 1.6, 0.6), 47.63, 0.32)                            # Still genius.
thunder(48.2, sfx, 2.0, 0.07)                                                        # the flash outside

# ================================================================= the loop cue: back to the hill + the hook
# loop time c = u + C0 (u >= 0 is this cue's own clock). c < 0 plays at the end of the video, c >= 0 at the start.
C0 = LP - DUR                                  # -1.39: the ending starts at the whip back to the hill
U = lambda c: c - C0
E = lambda tv: U(tv - DUR)                     # video time at the end -> cue time
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # whip back to the hill
lmus += groove(E(LP) + 0.05, U(J1 - 0.05), "piano", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(E(LP), U(J1), 0.08)
lmus += swell(E(49.2), U(0.0), [53, 60, 65, 69], 0.03)                              # the push into frame 1
# the hook: the bolt behind you, the plug clicks, "Genius."
place(lmus, chord(FM + [72, 77], 2.0, 0.64), U(0.0), 0.34)                          # I'm charging my phone with lightning.
place(lsfx, noiseband(0.1, 600, 3000, 0.002, 0.08), U(0.02), 0.04)                  # the bolt behind you crackles
thunder(U(0.25), lsfx, 3.0, 0.14)                                                   # ...and rumbles
click(U(0.45), lsfx, 0.09)                                                          # the plug clicks in
place(lsfx, blip(79, 0.06), U(0.6), 0.03)                                           # charging
zap(U(1.8), lsfx, 0.04)                                                             # the cloud flashes
place(lmus, chord(BBM + [74], 1.4, 0.56), U(1.8), 0.28)                             # lightning
place(lsfx, whoosh(0.3, 0.45, 400, 3000), U(2.75), 0.15)                            # snap zoom
place(lmus, chord(CM + [76, 79], 1.6, 0.62), U(2.9), 0.34)                          # Genius.
place(lsfx, ding(81, 0.8, 1.0), U(2.92), 0.06)
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = int(0.25 * SR); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0   # story tails fade in the whip
    buf[N - iU:] += loop[: iU]                                                          # c < 0: the end of the video
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)                                       # c >= 0 (+ its ringing tails): the start

# ---- the rain bed (after the loop merge: it runs straight through the seam)
hill = np.clip(win(-1, ST, 0.1) + win(H2, SU, 0.1) + win(H3, PL, 0.2) + win(LP, DUR + 1, 0.1), 0, 1)
frozen = np.clip(win(15.36, 17.25, 0.05) + win(H2, SU, 0.08), 0, 1)
rainmask = hill * (1 - frozen) * (1 - 0.6 * win(14.7, 15.36, 0.1)) * (1 + 0.5 * win(34.41, 37.27, 0.2)) + 0.3 * win(RM, LP, 0.3)
sfx += rainN * 0.02 * rainmask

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
