"""Music + SFX (numpy) mixed with your AI Studio narration, for "They Laughed at His Rocket" (63.54 s, loops).

The ending (the whip into frame 1) and the hook (0 .. 5.55) are ONE continuous cue split across the end and the
start of the video, so the loop is seamless. Story cues are in video time.

Our own theme: a wistful-then-hopeful soft felt piano tune, G - Em - C - D at 104 BPM.
A colour per place: the dusk field (wind, a few birds, laughter is the voice only); the newspaper (paper rustle);
the ladle (wooden blocks clacking into soup); the classroom (room tone, the balloon's air rushing out); space
(near silence, a soft low hum, the flame as a muffled roar); 1926 (ignition hiss, a 2.5 s soft roar, the thud in
the cabbages); 1929 (a bigger roar and a low BOOM), the neighbours (a police bell, kept low); BANNED (a stamp);
the desert (wind, three launches climbing in pitch); July 1969 (a long deep rumble, slow-mo); the slip (paper
flutter), the stack tipping over (a soft paper slide and thump).
House sound rules (user): soft piano only; no guitar or plucks, no square/saw leads, no snare, hats or claps.
Music is low-passed at 4.5 kHz and ducked 70 % under the voice. SFX are low-passed at 5 kHz.
Clean limiter; no fade (the end loops into the start). The voice is never stretched or pitch-shifted.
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
rng = np.random.default_rng(1010)
t = np.arange(N) / SR
J = dict(Y=5.55, N=9.62, K=12.45, B=15.75, S=22.89, F26=26.50, CB=33.72, F29=36.76, HS=38.84, BN=40.22, TY=42.16, D=43.73, A=47.94, E=53.55, LP=63.38)   # joins, mirror lib/world.js J
LP = J["LP"]
J1 = J["Y"]   # the first whip: the end of the loop cue
LOUD = {"n0": 1.5, "n10": 1.0}   # dB: as in split_voice.py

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


# ----------------------------------------------------------------- music: our own garden theme on a soft piano
BPM = 104
B = 60 / BPM
CH = [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62]]   # G, Em, C, D
ROOT = [43, 40, 48, 50]
MOTIF = [74, None, 71, 74, None, 76, 74, None, 72, None, 71, None, 69, 71, None, None]  # 16 eighths: a bouncy "big plan" tune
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


# ================================================================= sound helpers for the bees
def buzz(d, f=190, g=1.0, seed=1, glide=None, wob=6.0):
    """a soft cartoon buzz: a rounded wing hum with a little wobble, low-passed (no harsh edge)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    ff = np.full(n, float(f)) if glide is None else np.geomspace(f, glide, n)
    ff = ff * (1 + 0.03 * np.sin(2 * np.pi * wob * np.arange(n) / SR + q.uniform(0, 6)))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = np.tanh(1.6 * np.sin(ph)) + 0.3 * np.sin(2 * ph)
    x = fft_filter(x, lo=90, hi=1400) * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * np.arange(n) / SR))
    return x / max(1e-9, np.abs(x).max()) * env(n, 0.06, min(0.25, d * 0.4)) * g


def crunch(at, buf, g=0.08):
    """a bite of dry toast"""
    for k in range(4):
        place(buf, noiseband(0.05, 700, 3600, 0.002, 0.045), at + k * 0.035, g * (1 - k * 0.2))


def click(at, buf, g=0.16):
    """the big button goes down: a chunky plastic clunk"""
    place(buf, S(thump(95, 50, 22), noiseband(0.03, 500, 2500, 0.001, 0.025) * 0.5), at, g)


def drain(at, buf, d=0.5, g=0.05):
    """the colour drains away: a soft falling slide"""
    n = int(d * SR)
    place(buf, tone(np.geomspace(620, 180, n), d) * env(n, 0.02, 0.3), at, g)


# ================================================================= the story (video time J1 .. LP)
music = np.zeros(N)
sfx = np.zeros(N)
FM = [41, 53, 57, 60, 65]
CM = [48, 55, 60, 64, 67]
GMj = [43, 55, 59, 62, 67, 71]


def clink(at, buf, g=0.03):
    """a sugar cube lands: a tiny dry tap"""
    place(buf, S(noiseband(0.03, 900, 3200, 0.001, 0.025), thump(420, 120, 70) * 0.3), at, g)


def candrop(at, buf, g=0.16):
    """a big can lands: an aluminium thud + a small bounce"""
    place(buf, S(thump(80, 60, 14), noiseband(0.06, 400, 2200, 0.001, 0.05) * 0.4), at, g)
    place(buf, thump(110, 40, 30), at + 0.12, g * 0.35)


def fizz(at, buf, d=1.0, g=0.05):
    """carbonation: lots of tiny soft pops (kept below 4.5 kHz)"""
    q = np.random.default_rng(int(at * 100))
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 90)):
        i = q.integers(0, len(x) - 300)
        x[i: i + 300] += tone(q.uniform(1800, 3800), 300 / SR) * np.exp(-np.linspace(0, 8, 300)) * q.uniform(0.3, 1)
    place(buf, fft_filter(x, hi=4500) * env(len(x), 0.05, d * 0.5), at, g)


def pop_(at, buf, m=72, g=0.04):
    """a soft cell pop: a tiny rounded bubble"""
    place(buf, S(tone(np.geomspace(midi(m - 12), midi(m), int(0.07 * SR)), 0.07) * env(int(0.07 * SR), 0.004, 0.05), thump(200, 80, 50) * 0.2), at, g)


def munch(at, buf, g=0.06):
    """baby you chews paper: soft crinkly nibbles"""
    for k in range(5):
        place(buf, noiseband(0.06, 800, 3400, 0.003, 0.05), at + k * 0.11, g * (1 - 0.12 * k))


def slide(at, buf, f0, f1, d=0.35, g=0.04, wob=0.0):
    """a soft sine slide (the sheep, the cat, the needle)"""
    n = int(d * SR)
    f = np.geomspace(f0, f1, n) * (1 + wob * np.sin(np.linspace(0, 2 * np.pi * 18 * d, n)))
    place(buf, tone(f, d) * env(n, 0.02, d * 0.5), at, g)


# ================================================================= sound helpers for the rocket
def roar(d, g=1.0, lo=60, hi=900, seed=2, grit=0.25):
    """a rocket motor, muffled: low filtered noise with a slow flutter (no harsh top)"""
    q = np.random.default_rng(seed)
    n = int(d * SR)
    x = fft_filter(q.normal(0, 1, n), lo=lo, hi=hi)
    x += grit * fft_filter(q.normal(0, 1, n), lo=hi, hi=hi * 2.4)
    x *= 0.8 + 0.2 * np.abs(fft_filter(q.normal(0, 1, n), hi=9))
    return x / max(1e-9, np.abs(x).max()) * env(n, 0.08, min(0.4, d * 0.4)) * g


def wind(t0, t1, g=0.02, seed=4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, N), lo=120, hi=900)
    x /= np.abs(x).max()
    m = 0.6 + 0.4 * np.abs(fft_filter(q.normal(0, 1, N), hi=0.4)) / 0.02
    return x * np.clip(m, 0.3, 1.4) * win(t0, t1, 0.3) * g


def bell(at, buf, n=4, g=0.05):
    """an old police bell, low and soft (a few strikes)"""
    for k in range(n):
        place(buf, ding(79, 0.5, 1.0), at + k * 0.16, g * (1 - 0.12 * k))


def stamp(at, buf, g=0.2):
    place(buf, S(thump(70, 50, 14), noiseband(0.05, 300, 1600, 0.001, 0.04) * 0.5), at, g)


def boom(at, buf, g=0.3):
    """a big low BOOM, rounded (no crack)"""
    place(buf, S(thump(45, 40, 6) * 1.0, rumble(1.6, 30, 180) * env(int(1.6 * SR), 0.005, 1.2) * 0.6), at, g)


def blocks(at, buf, g=0.04):
    """a wooden block lands: a dry tock, then a little splash"""
    place(buf, S(tone(np.geomspace(900, 700, int(0.05 * SR)), 0.05) * env(int(0.05 * SR), 0.001, 0.04), thump(260, 90, 60) * 0.3), at, g)
    place(buf, noiseband(0.12, 500, 2400, 0.005, 0.1), at + 0.02, g * 0.4)


def balloon_air(at, d, buf, g=0.08):
    """air rushing out of a balloon neck: a soft flutter with a falling pitch"""
    n = int(d * SR)
    f = np.geomspace(420, 180, n)
    fl = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * np.cumsum(np.geomspace(38, 22, n)) / SR))
    x = (fft_filter(rng.normal(0, 1, n), lo=200, hi=2200) * 0.6 + tone(f, d, "tri") * 0.3) * fl
    place(buf, fft_filter(x, hi=2600) * env(n, 0.02, d * 0.3), at, g)


music = np.zeros(N)
sfx = np.zeros(N)

# ---- Y .. K: you laughing loudest; "No air?"; the newspaper
whip(J["Y"], sfx)
music += groove(J["Y"] + 0.05, J["K"] - 0.05, "stacc", 0.75, drums=True, mel=True, step=0.5, k0=8) * win(J["Y"], J["K"], 0.08)
place(sfx, noiseband(0.25, 400, 2200, 0.01, 0.2), 5.9, 0.05)                          # the stack grows
place(sfx, thump(150, 50, 30), 5.95, 0.05)
place(music, chord([55, 59, 62, 67], 0.9, 0.45), 7.15, 0.2)                           # No air?
place(sfx, noiseband(0.35, 250, 1400, 0.02, 0.3), 7.3, 0.04)                          # you push on nothing
place(music, piano(62, 0.6, 0.45), 8.69, 0.2)                                         # push
whip(J["N"], sfx)
flap(9.7, sfx, 0.06)                                                                  # the newspaper snaps open
tagpop(10.08, sfx, 77)                                                                # 1920 tag
place(sfx, noiseband(0.4, 500, 2600, 0.05, 0.3), 11.4, 0.025)                         # a paper rustle
# ---- K .. B: the ladle
whip(J["K"], sfx)
music += groove(J["K"] + 0.05, J["B"] - 0.25, "music_box", 0.8, drums=False, mel=True, step=0.5, k0=0) * win(J["K"], J["B"], 0.08)
for i in range(10):
    blocks(12.6 + i * 0.27 + 0.5, sfx, 0.035)                                         # H-I-G-H-S-C-H-O-O-L lands in the soup
place(music, chord([48, 60, 64, 67], 1.2, 0.5), 14.69, 0.22)                          # schools.
place(sfx, whoosh(0.7, 0.8, 400, 3000), J["B"] - 0.6, 0.3)                            # into the white flash

# ---- B .. S: the classroom: the balloon
music += swell(J["B"], 16.4, [43, 55, 59, 62], 0.03)
place(music, chord([43, 55, 59, 62, 67, 74], 1.6, 0.5), 15.8, 0.26)                   # But you see,
music += pad(16.4, J["S"] - 0.05, 0.8) * win(16.4, J["S"], 0.15)
tagpop(17.0, sfx, 76)                                                                 # ROCKETS DON'T PUSH ON AIR
place(sfx, tone(np.geomspace(500, 160, int(1.6 * SR)), 1.6) * env(int(1.6 * SR), 0.05, 0.5), 18.95, 0.02)   # the world slows down
balloon_air(18.95, 3.6, sfx, 0.07)                                                    # the air rushes out
tagpop(19.95, sfx, 72)                                                                # AIR
place(music, piano(67, 0.8, 0.5), 19.95, 0.2)
tagpop(21.83, sfx, 79)                                                                # BALLOON
place(music, piano(74, 0.8, 0.5), 21.83, 0.2)
place(sfx, whoosh(0.6, 0.5, 300, 2400), 21.9, 0.12)                                   # it shoots off

# ---- S .. F26: space
whip(J["S"], sfx)
place(sfx, fft_filter(tone(55 * np.array([1, 1.004]), 3.6), hi=300) * env(int(3.6 * SR), 0.4, 0.6), J["S"], 0.03)   # deep space hum
place(sfx, roar(3.4, 1.0, 50, 500, seed=5, grit=0.1), 23.1, 0.06)                    # the flame, muffled (no air to carry it)
tagpop(24.33, sfx, 74)                                                                # FIRE
tagpop(25.15, sfx, 79)                                                                # ROCKET
place(music, chord([50, 62, 66, 69, 74], 1.4, 0.5), 25.47, 0.24)                      # WORKS IN SPACE

# ---- F26 .. CB: 16 March 1926
whip(J["F26"], sfx)
tagpop(26.68, sfx, 77)                                                                # 16 MARCH 1926
music += pad(26.6, 30.4, 0.7) * win(26.6, 30.6, 0.2)
hiss(28.0, sfx, 2.6, 0.05, 500, 3500)                                                 # ignition: a growing hiss
place(sfx, roar(2.6, 1.0, 60, 700, seed=7), 28.05, 0.05)
FL0 = 30.62
place(sfx, roar(2.6, 1.0, 50, 900, seed=8), FL0, 0.12)                       # lift-off: 2.5 seconds
place(sfx, whoosh(2.5, 0.5, 200, 1600), FL0, 0.08)
for k in range(6):
    place(sfx, tick(1500, 0.02), FL0 + k * 0.5, 0.03)                                 # the timer
place(sfx, S(thump(70, 40, 12), noiseband(0.3, 300, 1800, 0.005, 0.25) * 0.4), 33.12, 0.18)   # into the cabbages
place(music, chord([43, 55, 59, 62, 67], 1.0, 0.5), 33.15, 0.22)

# ---- CB .. F29: "A cabbage rocket!"
whip(J["CB"], sfx)
music += groove(J["CB"] + 0.05, J["F29"] - 0.05, "stacc", 0.8, drums=True, mel=True, step=0.5, k0=16) * win(J["CB"], J["F29"], 0.08)
place(sfx, noiseband(0.25, 400, 2200, 0.01, 0.2), 35.36, 0.05)                        # the stack grows
place(sfx, thump(150, 50, 30), 35.4, 0.05)

# ---- F29 .. HS: 1929, BOOM
whip(J["F29"], sfx)
tagpop(37.24, sfx, 76)
place(sfx, roar(1.0, 1.0, 60, 800, seed=9), 37.6, 0.08)                               # the motor builds
boom(38.26, sfx, 0.28)                                                                # BOOM
place(sfx, roar(0.8, 1.0, 50, 900, seed=10), 38.26, 0.14)
# ---- HS .. BN: the neighbours, the police
whip(J["HS"], sfx)
place(music, chord([40, 52, 55, 59, 64], 1.4, 0.45), 38.98, 0.2)                      # the windows light up
place(sfx, S(noiseband(0.8, 80, 400, 0.2, 0.4)), 39.2, 0.04)                          # the car rolls in (low engine)
place(sfx, fft_filter(tone(np.full(int(0.9 * SR), 45.0), 0.9, "tri"), hi=300) * env(int(0.9 * SR), 0.2, 0.3), 39.2, 0.04)
bell(39.64, sfx, 4, 0.045)                                                            # the bell
# ---- BN .. TY: BANNED
whip(J["BN"], sfx)
stamp(40.81, sfx, 0.22)
place(music, chord([40, 52, 55, 59], 1.2, 0.5), 40.83, 0.24)
# ---- TY .. D: "Banned! Told you!"
whip(J["TY"], sfx)
music += groove(J["TY"] + 0.05, J["D"] - 0.25, "stacc", 0.85, drums=True, mel=True, step=0.5, k0=0) * win(J["TY"], J["D"], 0.08)
place(sfx, noiseband(0.25, 400, 2200, 0.01, 0.2), 42.34, 0.06)                        # the stack jumps again
place(sfx, thump(150, 50, 30), 42.38, 0.06)
place(sfx, whoosh(0.7, 0.8, 400, 3000), J["D"] - 0.6, 0.3)                            # into the white flash

# ---- D .. A: the desert, higher and higher
sfx += wind(J["D"], J["A"], 0.02, seed=11)
music += swell(J["D"], 44.6, [50, 57, 62, 66], 0.03)
tagpop(44.3, sfx, 77)
music += groove(44.6, J["A"] - 0.25, "piano", 0.8, drums=False, mel=True, step=0.5, k0=0, transpose=2) * win(44.6, J["A"], 0.1)
for i, at in enumerate((45.15, 45.99, 46.93)):
    place(sfx, roar(1.4, 1.0, 60 + 20 * i, 800 + 150 * i, seed=20 + i), at, 0.09)     # each launch a little higher in pitch
    place(sfx, whoosh(1.2, 0.4, 250 + 80 * i, 2000), at + 0.1, 0.06)
    place(music, piano([69, 74, 78][i], 0.9, 0.5), at, 0.2)
place(sfx, whoosh(0.7, 0.8, 400, 3000), J["A"] - 0.6, 0.3)                            # into the white flash

# ---- A .. E: July 1969
music += swell(J["A"], 50.2, [43, 55, 62, 67, 71], 0.035)
tagpop(48.39, sfx, 79)
place(sfx, roar(1.2, 1.0, 40, 400, seed=30), 49.6, 0.08)                              # ignition
place(sfx, rumble(4.0, 25, 160) * env(int(4.0 * SR), 0.3, 1.5), 50.21, 0.3)           # the long deep rumble (slow-mo)
place(sfx, roar(3.4, 1.0, 40, 600, seed=31), 50.21, 0.1)
place(music, chord([43, 55, 59, 62, 67, 74], 2.6, 0.6), 50.21, 0.3)                   # lift-off
place(music, chord([48, 60, 64, 67, 72, 76], 2.2, 0.6), 52.88, 0.3)                   # toward the Moon

# ---- E .. LP: the correction
whip(J["E"], sfx)
sfx += wind(J["E"], LP, 0.012, seed=12)
music += pad(J["E"] + 0.05, LP - 0.05, 0.7, transpose=-12) * win(J["E"], LP, 0.15)
for k in range(5):
    flap(53.9 + k * 0.38, sfx, 0.035)                                                 # the slip flutters down
place(sfx, noiseband(0.06, 600, 2600, 0.002, 0.05), 55.64, 0.05)                      # it lands
tagpop(55.7, sfx, 72)
place(music, piano(67, 1.0, 0.45), 55.64, 0.2)                                        # A correction.
for i, m in enumerate([67, 62]):
    place(music, piano(m, 1.0, 0.45), 59.36 + i * 0.35, 0.2)                          # ...no longer in error
tagpop(60.52, sfx, 76)                                                                # 49 YEARS
place(sfx, S(noiseband(0.6, 300, 1800, 0.02, 0.5) * 0.6, thump(90, 40, 14) * 0.5), 60.7, 0.12)   # the stack tips over
place(sfx, thump(80, 40, 14), 61.2, 0.12)
place(music, chord([40, 52, 55, 59, 64], 1.6, 0.5), 62.04, 0.24)                      # Would you have laughed too?

# ================================================================= the loop cue: the whip + the hook
C0 = LP - DUR
U = lambda c: c - C0
LU = U(J1)
lmus = np.zeros(N)
lsfx = np.zeros(N)
place(lsfx, whoosh(0.5, 0.3, 300, 2600), U(C0), 0.26)                               # the whip into frame 1
lmus += swell(U(C0), U(0.0), [43, 55, 59, 62], 0.03)
lmus += np.roll(groove(0.0, J1 - 0.05, "piano", 0.85, drums=False, mel=True, step=0.5, k0=0) * win(0.0, J1, 0.06), int(round(U(0.0) * SR)))
place(lmus, chord([43, 55, 59, 62, 67, 71], 2.0, 0.6), U(0.0), 0.32)               # They laughed...
for i in range(3):
    bird(U(0.6 + i * 0.35), lsfx, 0.01)
place(lmus, chord([48, 60, 64, 67, 72], 1.4, 0.55), U(3.62), 0.28)                 # no air
iU = int(round(-C0 * SR)); iLU = int(round(LU * SR))
for buf, loop in ((music, lmus), (sfx, lsfx)):
    fo = min(int(0.15 * SR), iU); buf[N - iU: N - iU + fo] *= np.linspace(1, 0, fo); buf[N - iU + fo:] = 0
    buf[N - iU:] += loop[: iU]
    place(buf, loop[iU: iLU + int(2 * SR)], 0.0)

# ---- room tones: the field's wind (through the seam), the classroom hum
field = np.clip(win(-1, J["B"], 0.2) + win(J["F26"], J["D"], 0.2) + win(J["E"], DUR + 1, 0.2), 0, 1)
sfx += wind(-1, DUR + 1, 0.018, seed=13) * field
sfx += fft_filter(rng.normal(0, 1, N), lo=50, hi=180) * 0.014 * win(J["B"], J["S"], 0.1)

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
