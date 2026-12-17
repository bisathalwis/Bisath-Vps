"""Music + SFX (numpy) mixed with your AI Studio narration, for "What If Every Human Disappeared Tomorrow?" (16:9, loops).

Our own score: a pensive-then-hopeful soft felt piano in A minor (Am - F - C - G, 66 BPM), arpeggiated, with a
short melody at the start of every chapter. Every fast-forward press gets its own cue: a clock that ticks faster and
faster, a rising tape whirr, a rising piano run and a soft landing chord on the new chapter.
Sound per place: the busy city (traffic, footsteps of the crowd) until the blink, then wind, and more and more birds
as the years pass; crickets at night; a jet hum above the clouds; room hum indoors (a dripping tap, a fridge, water
in the subway, bubbling in the fuel pool); the dam's water roar; sea waves by the island, the statue and the bridge;
forest birds; near-silence in space and on the Moon.
Camera joins: a whoosh on every whip, an airy shimmer on every white flash, a low swoosh on every dark dip.
House sound rules (user): soft piano only; no guitar, no square/saw leads, no snare, hats or claps.
Music low-passed at 4.5 kHz and ducked 70 % under the voice; SFX low-passed at 5 kHz. The voice is never stretched
or pitch-shifted (placed exactly at events.json). Clean limiter; the end runs into the start (loop).
Usage: python3 audio.py <out.wav> [gain]
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
HERE = Path(__file__).parent
EVENTS = json.loads((HERE / "events.json").read_text())
LINES = json.loads((HERE / "audio" / "vo" / "lines.json").read_text())
DUR = float(EVENTS["scene_end"])
N = int(round(SR * DUR))
V = EVENTS["vo"]
rng = np.random.default_rng(2026)
t = np.arange(N) / SR
LOUD = {"n0": 1.0}
_PIANO = {}

# timing, mirrored from lib/world.js
at = lambda k, f=0.0: V[k] + f * LINES[k]["duration"]
end = lambda k: V[k] + LINES[k]["duration"]
word = lambda k, i: V[k] + LINES[k]["words"][i][1]
TB = word("n0", -1) + 0.05
TP = [end("n6") + 0.15, end("n19") + 1.5, end("n26") + 0.12, end("n37") + 0.15, end("n49") + 0.15, end("n61") + 0.15, end("n65") + 0.15, end("n78") + 0.15]
LP = TP[7] + 0.25
SH = json.loads((HERE / "_work" / "shots.json").read_text())           # [t, t1, set, chapter] (node render.js shots)
WSRC = (HERE / "lib" / "world.js").read_text()
JS = re.findall(r"set: '(\w)', sky: '(\w+)'(?:, join: '(\w+)')?", WSRC)    # set, sky, join in shot order
TAGT = []
for m in re.finditer(r"\[\s*at\('(n\d+)'\)(?:\s*\+\s*([\d.]+))?,", WSRC[WSRC.index("const TAGS"):]):
    TAGT.append(at(m.group(1)) + float(m.group(2) or 0))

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


def S(*xs):
    n = max(len(x) for x in xs)
    out = np.zeros(n)
    for x in xs:
        out[: len(x)] += x
    return out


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


def rumble(d, lo=35, hi=220):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)


def bird(at, buf, g=0.01):
    place(buf, tone(np.linspace(1900, 2470, 8), 0.12) * env(int(0.12 * SR), 0.01, 0.08), at, g)


def cricket(at, buf, g=0.025):
    """three quick chirps, kept below 5 kHz"""
    for k in range(3):
        d = 0.035
        x = tone(3900, d) * np.sin(np.linspace(0, np.pi, int(d * SR))) * (0.6 + 0.4 * np.sin(2 * np.pi * 90 * np.arange(int(d * SR)) / SR))
        place(buf, x, at + k * 0.055, g)


def wind(t0, t1, g=0.02, seed=4):
    q = np.random.default_rng(seed)
    x = fft_filter(q.normal(0, 1, N), lo=120, hi=900)
    x /= np.abs(x).max()
    m = 0.6 + 0.4 * np.abs(fft_filter(q.normal(0, 1, N), hi=0.4)) / 0.02
    return x * np.clip(m, 0.3, 1.4) * win(t0, t1, 0.3) * g


def tagpop(at, buf, m=79, g=0.05):
    """a tag pops on: a soft blip and a tiny thump"""
    place(buf, S(blip(m, 0.06), thump(240, 80, 40) * 0.25), at, g)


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


# ================================================================= the score
BPM = 66
BT = 60 / BPM
BAR = 4 * BT
PROG = [[45, 57, 60, 64, 69], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]]     # Am F C G
MEL = [[76, 74, 72, 71], [72, 69, 72, 74], [76, 79, 77, 76], [74, 72, 71, 72]]
music = np.zeros(N)
sfx = np.zeros(N)


def arps(t0, t1, vel=0.32, g=0.22, k0=0, dens=1):
    """the pedalled arpeggio bed: eighth notes up and down the chord, a low root on every bar"""
    k, b = k0, t0
    while b < t1 - 0.2:
        c = PROG[k % 4]
        place(music, piano(c[0] - 12, min(BAR * 1.3, 4.0), vel + 0.08), b, g * 1.1)
        pat = [1, 2, 3, 4, 3, 2, 3, 2] if dens else [1, 3, 4, 3]
        step = BAR / len(pat)
        for i, j in enumerate(pat):
            if b + i * step < t1 - 0.1:
                place(music, piano(c[j], 1.6, vel), b + i * step, g * (0.9 if i % 2 else 1.0))
        b += BAR
        k += 1


def melody(t0, k0=0, g=0.26, bars=2):
    for bi in range(bars):
        for i, m in enumerate(MEL[(k0 + bi) % 4]):
            place(music, piano(m, 1.8, 0.42), t0 + bi * BAR + i * BT, g)


def ff_cue(tp, last=False):
    """the fast-forward press: the clock runs faster and faster, a tape whirr climbs, a piano run, then a chord"""
    t0 = tp - 1.3
    tt, iv = t0, 0.22
    while tt < tp:
        place(sfx, tick(2400, 0.02), tt, 0.10 + 0.06 * (tt - t0))
        tt += iv
        iv = max(0.035, iv * 0.8)
    n = int(1.6 * SR)
    f = np.geomspace(140, 900, n) if not last else np.geomspace(900, 140, n)
    whirr = tone(f, 1.6, "tri") * env(n, 0.5, 0.25)
    place(sfx, fft_filter(whirr, hi=2400) * 0.5 + whoosh(1.6, 0.85, 300, 3000) * 0.8, tp - 1.25, 0.18)
    run = [57, 60, 64, 69, 72, 76] if not last else [76, 72, 69, 64, 60, 57]
    for i, m in enumerate(run):
        place(music, piano(m, 0.9, 0.42), tp - 0.6 + i * 0.07, 0.22)
    place(music, chord(PROG[0] if not last else PROG[2], 2.6, 0.5), tp + 0.12, 0.34)
    place(sfx, thump(60, 40, 10), tp + 0.1, 0.12)


# ---- the arrangement: a soft bed under every chapter, a melody at each chapter start, silence for the presses
starts = [0.0] + TP[:7]
ends = [TP[0] - 1.3] + [TP[i + 1] - 1.3 for i in range(6)] + [TP[7] - 1.3]
for ci, (a, b) in enumerate(zip(starts, ends)):
    a2 = a + (0.0 if ci == 0 else 1.6)
    g = 0.2 if ci in (0, 7) else 0.2 + 0.015 * ci
    arps(a2, b, g=g, k0=ci, dens=0 if ci in (0, 7) else 1)
    melody(a2 + (BAR if ci else 0.8), k0=ci, bars=2 if ci < 7 else 3)
    if ci < 7:
        ff_cue(TP[ci])
ff_cue(TP[7], last=True)

# the blink: the remote click, a soft "poof" for each person, the music drops out for a breath
place(sfx, tick(1800, 0.03), TB - 0.12, 0.35)
# '+1 hour' street: the driverless car rolls, bumps the kerb, hazards blink; pigeons take off; a dog trots by
h0 = TP[0] + 0.25
place(sfx, fft_filter(rumble(3.6, 30, 160), hi=1200) * env(int(3.6 * SR), 0.8, 0.6), h0, 0.10)
place(sfx, thump(80, 50, 18), h0 + 3.6, 0.22)
place(sfx, noiseband(0.12, 300, 2400, 0.002, 0.1), h0 + 3.6, 0.06)
for k in range(5):
    place(sfx, tick(1100, 0.03), h0 + 3.7 + k * 0.667, 0.08)
for i in range(3):
    for j in range(6):
        place(sfx, noiseband(0.05, 600, 3500, 0.004, 0.04), h0 + 2.3 + i * 0.12 + j * 0.09, 0.05)
for k in range(8):
    place(sfx, tick(900 + 200 * (k % 2), 0.015), h0 + 0.2 + k * 0.45, 0.03)
place(sfx, thump(120, 60, 30), TB - 0.12, 0.08)
for i in range(10):
    place(sfx, whoosh(0.35, 0.3, 500, 3500), TB + i * 0.015 - 0.05, 0.05)
place(music, chord([45, 57, 64, 69, 72], 3.0, 0.45), TB + 0.6, 0.28)
music *= 1 - 0.85 * win(TB - 0.05, TB + 0.55, 0.08)

# camera joins
for (s, sky, j), (t0, t1, _, _) in zip(JS, SH):
    if j == "whip":
        place(sfx, whoosh(0.5, 0.55, 300, 2600), t0 - 0.3, 0.2)
    elif j == "white":
        place(sfx, whoosh(0.9, 0.55, 1200, 4800), t0 - 0.5, 0.12)
        place(music, piano(81, 1.4, 0.3), t0, 0.08)
    elif j == "dark":
        place(sfx, whoosh(0.9, 0.5, 80, 700), t0 - 0.45, 0.2)
for tt in TAGT:
    tagpop(tt, sfx, 79, 0.05)

# ================================================================= v2.1 sound design (user, 16 Dec 2026: "add sfx to the video too")
def wordOf(k, w):
    L = LINES[k]["words"]
    j = next((i for i, x in enumerate(L) if re.sub(r"[^a-z]", "", str(x[0]).lower()) == w), 0)
    return V[k] + L[j][1]
def nrm(x, pk=0.6):
    return x * pk / max(1e-9, np.abs(x).max())
def hum_tone(f0, f1, d, a=0.15, r=0.3, kind="tri", hi=1400):
    n = int(d * SR); f = np.geomspace(f0, f1, n)
    return nrm(fft_filter(tone(f, d, kind) + 0.4 * tone(f * 2.01, d, "sine"), hi=hi)) * env(n, a, r)
def spin_down(f0, d=1.4):
    return hum_tone(f0, f0 * 0.25, d, 0.01, d * 0.7)
def spin_up(f0, d=1.2):
    return hum_tone(f0 * 0.3, f0, d, d * 0.6, 0.15)
def bubbles(t0, t1, rate0, rate1, g):
    r = np.random.default_rng(int(t0 * 100)); tt = t0
    while tt < t1:
        u = (tt - t0) / max(1e-6, t1 - t0)
        place(sfx, note(int(r.integers(76, 90)), 0.05, "sine", hi=2400, a=0.002, r=0.03), tt, g * (0.5 + 0.5 * u))
        tt += 1 / (rate0 + (rate1 - rate0) * u) * r.uniform(0.4, 1.6)
def trickle(t0, t1, g):
    d = t1 - t0; n = int(d * SR)
    place(sfx, nrm(fft_filter(rng.normal(0, 1, n), lo=900, hi=3800)) * env(n, 0.3, 0.4) * (0.7 + 0.3 * np.sin(np.arange(n) / SR * 17)), t0, g)
def rush(t0, d, g, lo=150, hi=1600):
    n = int(d * SR); place(sfx, nrm(fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)) * env(n, d * 0.45, d * 0.4), t0, g)
def clunk(at, g):
    place(sfx, nrm(S(thump(95, 70, 22), 0.35 * ding(62, 0.5), noiseband(0.05, 500, 3000, 0.001, 0.04))), at, g)
def snap(at, g):
    place(sfx, nrm(S(noiseband(0.12, 800, 4500, 0.001, 0.08), 0.6 * thump(140, 80, 40))), at, g)
def creak(at, d, g, f=170):
    n = int(d * SR); tt = np.arange(n) / SR
    x = tone(f * (1 + 0.08 * np.sin(tt * 9)), d, "tri") * (0.6 + 0.4 * (np.sin(tt * 70) > 0.3))
    place(sfx, nrm(fft_filter(x, lo=120, hi=1600)) * env(n, 0.06, 0.2), at, g)
def sparkle(at, g, k=6):
    for i in range(k):
        place(sfx, ding(91 + (i * 5) % 9, 0.5, 1.0), at + i * 0.07, g * (1 - i / (k + 2)))
def rain(t0, t1, g):
    r = np.random.default_rng(int(t0 * 10)); tt = t0
    while tt < t1:
        place(sfx, tick(int(r.integers(1500, 2600)), 0.012), tt, g * r.uniform(0.4, 1)); tt += r.exponential(0.025)
    trickle(t0, t1, g * 0.35)

# ---- every fast-forward press now gets the full time-rush to match the picture (tunnel, tape bands, speed counter)
for i, tp in enumerate(TP):
    rew = i == 7
    n = int(2.4 * SR); f = np.geomspace(500, 2400, n) if not rew else np.geomspace(2400, 500, n)
    rushx = nrm(fft_filter(rng.normal(0, 1, n), lo=200, hi=2600) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f / 40) / SR)))
    place(sfx, rushx * env(n, 0.25, 1.4), tp, 0.07)                      # the rush of time, fluttering like fast tape
    for b in range(9):                                                   # tape-tracking crackles as the bands roll by
        place(sfx, noiseband(0.06, 1200, 4200, 0.003, 0.05), tp - 0.9 + b * 0.37, 0.035)
    place(sfx, nrm(whoosh(0.7, 0.2, 200, 2400)), tp - 0.02, 0.12)       # the big ⏩ pops in
    tt, iv = tp + 0.55, 0.12                                             # the speed counter climbing
    while tt < tp + 1.6:
        place(sfx, blip(84, 0.05), tt, 0.035); tt += iv; iv = max(0.03, iv * 0.82)
    place(sfx, ding(88, 0.6), tp + 1.62, 0.05)

# ---- the explainer diagrams: every step you see is heard (written at unit levels, lifted ~11 dB as a group below)
_sfx0 = sfx.copy()
d = wordOf("n13", "spinning")                                            # dam: the turbine spins up and hums, the line crackles
place(sfx, spin_up(220, 1.0), d - 0.6, 0.06); place(sfx, hum_tone(220, 230, 4.0, 0.2, 0.8), d + 0.3, 0.035)
for k in range(5): place(sfx, noiseband(0.04, 1500, 4500, 0.002, 0.03), d + 0.8 + k * 0.55, 0.03)
d = wordOf("n14", "automatically")                                       # reactor: rods slide down and lock, the glow hum fades
place(sfx, nrm(whoosh(0.5, 0.7, 300, 2200)), d - 0.45, 0.08); clunk(d, 0.16); clunk(d + 0.12, 0.08)
place(sfx, hum_tone(120, 60, 2.2, 0.02, 1.6, "sine"), d + 0.1, 0.05)
p0, p1, p2 = wordOf("n15", "run"), at("n16") + 0.15, wordOf("n16", "boil")   # pool: generator splutters out, pump winds down, water boils
for k in range(8): place(sfx, thump(70, 30, 30), p0 + k * (0.13 + 0.03 * k), 0.07 * (1 - k / 9))
place(sfx, spin_down(300, 1.6), p1, 0.07)
bubbles(p2 - 0.3, end("n16") + 0.6, 3, 22, 0.05); rush(p2, end("n16") - p2 + 0.6, 0.02, 300, 2400)
w0, lk, off, f0, f1 = wordOf("n21", "water"), wordOf("n21", "leaks"), wordOf("n23", "power") - 0.1, wordOf("n23", "pumps") - 0.1, wordOf("n23", "experts") + 0.1
trickle(lk, off + 0.5, 0.04)                                             # subway: seepage, the pump runs, stops, the tunnel floods
place(sfx, hum_tone(160, 165, max(0.5, off - wordOf("n22", "pumps")), 0.2, 0.05), wordOf("n22", "pumps"), 0.04)
place(sfx, spin_down(165, 1.2), off, 0.06); clunk(off, 0.06)
rush(f0, f1 - f0 + 0.8, 0.07, 120, 1400)
tw = wordOf("n24", "without")                                            # city water: the pump pushes, stops, the taps cough dry
place(sfx, hum_tone(140, 145, max(0.5, tw - wordOf("n24", "push")), 0.2, 0.05), wordOf("n24", "push"), 0.04)
place(sfx, spin_down(145, 1.2), tw, 0.06)
for k in range(4): place(sfx, noiseband(0.12, 300, 1800, 0.01, 0.08), tw + 0.6 + k * 0.33, 0.05 * (1 - k / 5))
c0, c1, c2, c3 = wordOf("n29", "water"), wordOf("n29", "freezes"), wordOf("n29", "swells"), word("n29", 11)   # crack: trickle, ice crackles, it splits
trickle(c0, c1, 0.035)
for k in range(10): place(sfx, tick(2600, 0.01), c1 + k * 0.06 + 0.02 * (k % 3), 0.07)
snap(c2, 0.12); snap(c3, 0.14)
o0, o1 = wordOf("n30", "push"), at("n31")                                # orbit: thin drag hiss, a boost burn, then the long fall
place(sfx, nrm(fft_filter(rng.normal(0, 1, int(0.9 * SR)), lo=60, hi=500)) * env(int(0.9 * SR), 0.05, 0.6), o0, 0.08)
place(sfx, nrm(whoosh(2.4, 0.8, 100, 900)), o1 + 0.2, 0.07)
r0, r1, r2 = wordOf("n40", "leak") - 0.2, wordOf("n40", "rainy"), wordOf("n40", "wood")   # roof: rain on the tiles, a drip, wood creaks
rain(at("n40") - 0.2, end("n40") + 0.3, 0.025)
place(sfx, S(ding(91, 0.3, 0.6), tick(1600, 0.015)), r0 + 0.25, 0.06); place(sfx, ding(89, 0.3, 0.6), r1 + 0.1, 0.05)
creak(r2, 0.8, 0.05); creak(r2 + 1.1, 0.6, 0.04, 150)
sparkle(wordOf("n55", "actually"), 0.035)                                # patina: the protective coat shimmers in
sfx = _sfx0 + (sfx - _sfx0) * 3.5

# ================================================================= room tones per place
q = np.random.default_rng(7)
def bed(lo, hi, seed, mod=0.3, rate=0.3):
    r = np.random.default_rng(seed)
    x = fft_filter(r.normal(0, 1, N), lo=lo, hi=hi); x /= np.sqrt(np.mean(x ** 2)) + 1e-9
    m = fft_filter(r.normal(0, 1, N), hi=rate); m = 1 + mod * m / (np.abs(m).max() + 1e-9)
    return x * m
traffic, windb, hum, water, waves, jet, drone = bed(40, 700, 11, 0.4), bed(120, 900, 12, 0.6, 0.3), bed(45, 160, 13, 0.1), bed(300, 2600, 14, 0.3, 2.0), bed(150, 1200, 15, 0.9, 0.12), bed(60, 500, 16, 0.15), bed(30, 120, 17, 0.2)
birds = np.zeros(N); crick = np.zeros(N); drips = np.zeros(N); steps = np.zeros(N)
tt = 0.3
while tt < DUR:
    bird(tt, birds, 1.0); tt += 0.25 + q.exponential(1.0)
tt = 0.2
while tt < DUR:
    cricket(tt, crick, 1.0); tt += 0.6 + q.exponential(0.6)
tt = 0.5
while tt < DUR:
    place(drips, ding(91, 0.25, 0.5), tt, 1.0); place(drips, tick(1600, 0.015), tt, 1.0); tt += 1.1 + q.uniform(0, 0.4)
tt = 0.0
while tt < TB + 0.1:
    place(steps, thump(160, 50, 45), tt, 0.5); place(steps, tick(1200, 0.02), tt, 0.4); tt += 0.12 + q.uniform(0, 0.2)
ch_of = lambda x: sum(1 for p in TP[:7] if x >= p)
for (s, sky, j), (t0, t1, _, _) in zip(JS, SH):
    w = win(t0, t1, 0.25)
    c = ch_of((t0 + t1) / 2)
    if s == "C":
        if t0 < TB:
            sfx += (traffic * 0.028 + steps * 0.05) * w * win(-1, TB + 0.3, 0.3)
        sfx += windb * (0.010 + 0.004 * c) * w
        if sky == "night":
            sfx += crick * 0.018 * w
        elif c >= 1:
            sfx += birds * min(0.004 + 0.003 * c, 0.02) * w
    elif s == "P":
        sfx += jet * 0.03 * w
    elif s in "RKTQU":
        sfx += hum * 0.02 * w
        if s == "K": sfx += drips * 0.04 * w
        if s == "U": sfx += (water * 0.012 + drips * 0.03) * w
        if s == "Q": sfx += water * 0.008 * w
    elif s == "D":
        sfx += water * 0.04 * w
    elif s == "W":   # v2 explainer diagrams: a quiet studio tone + the flowing water / rain they show (space drone for the orbit)
        sfx += (drone * 0.01 if sky == "space" else hum * 0.008 + water * 0.01) * w
    elif s in "ISG":
        sfx += (waves * 0.03 + windb * 0.008) * w
    elif s in "EX":
        sfx += drone * 0.012 * w
    elif s == "V":
        sfx += drone * 0.006 * w
    elif s == "N":
        sfx += (windb * 0.012 + hum * 0.012) * w
    elif s == "L":
        sfx += hum * 0.008 * w
    else:   # Y B F M Z H: open air, wild
        sfx += windb * 0.014 * w + (birds * 0.012 * w if s in "YBFMH" and sky not in ("night",) else 0)
        if sky == "night":
            sfx += crick * 0.018 * w

# ================================================================= narration: placed exactly at events.json, never retimed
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

# ================================================================= mix with smooth ducking
win_n = int(0.25 * SR)
vo_env = box_same(np.concatenate([np.abs(vo[-win_n:]), np.abs(vo), np.abs(vo[:win_n])]), win_n)[win_n:-win_n]
duck = 1 - 0.7 * np.clip(vo_env / 0.04, 0, 1)
music = fft_filter(music, lo=40, hi=4500)
sfx = fft_filter(sfx, lo=35, hi=5000)
fade = int(0.08 * SR)                       # the loop seam: both ends meet at near-silence in the music bed
music[:fade] *= np.linspace(0, 1, fade); music[-fade:] *= np.linspace(1, 0, fade)
mix = vo + music * 0.5 * duck + sfx * 0.45 * (1 - 0.35 * (1 - duck))
rms_vo = np.sqrt(np.mean(vo[np.abs(vo) > 0.02] ** 2))
mix *= float(sys.argv[2]) if len(sys.argv) > 2 else 0.185 / max(1e-9, rms_vo)
mix = limiter(mix)
sf.write(sys.argv[1], np.stack([mix, mix], axis=1), SR, subtype="PCM_16")
print("wrote", sys.argv[1], f"{N / SR:.2f}s", "music rms", f"{np.sqrt(np.mean((music * 0.5) ** 2)):.4f}", "sfx rms", f"{np.sqrt(np.mean((sfx * 0.45) ** 2)):.4f}", "vo rms", f"{rms_vo:.4f}")
