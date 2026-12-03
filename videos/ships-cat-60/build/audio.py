"""Synthesise music + SFX with numpy and mix them with the Piper narration (60 s).

Every cue time below is derived from the same physics/timeline the renderer uses
(fall times, hop times, path lengths / speeds), so sounds land on the frames they belong to.

Usage: python3 audio.py <out.wav>
"""
import json
import sys
import wave
from math import sqrt
from pathlib import Path

import numpy as np

SR = 44100
DUR = 60.0
N = int(SR * DUR)
G = 9.81
rng = np.random.default_rng(7)
HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
VO2 = HERE / "audio" / "vo2"  # expressive Kokoro voices (tts_kokoro.py); falls back to the Piper takes
EVENTS = json.loads((HERE / "events.json").read_text())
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


# ----------------------------------------------------------------- timeline (mirrors lib/*.js)
CUT1, CUT2 = 9.4, 40.8
fall = lambda h: sqrt(2 * h / G)
hop = lambda ya, yb, apex: sqrt(2 * (max(ya, yb) + apex - ya) / G) + sqrt(2 * (max(ya, yb) + apex - yb) / G)
# harbour
T_LEAP = 7.62
CAT_LAND_H = T_LEAP + hop(1.25, 0.0, 0.18)  # from the deckhand's arms to the deck
DH_T0, DH_V, STEP = -3.6, 1.2, 0.54
# hold
SACK_SNAP = 25.1
SACK_LAND = SACK_SNAP + fall(1.14 + 0.06)
CAT_DROP = 32.9
CAT_LAND = CAT_DROP + fall(4.4)
SPRINT_T1 = 34.3 + (1.904 + 1.458) / 3.6 + 0.15
PO1_T1 = SPRINT_T1 + 0.02 + hop(0, 0, 0.95)
PO2_T0 = PO1_T1 + 0.17 + 0.48
PO2_T1 = PO2_T0 + hop(0, 0, 0.55)
BARREL_HOP = 39.05
# sea
BITES = [41.45, 41.95, 42.45]
RATS_BURST = 51.3
HAT_POP = 51.72

# ----------------------------------------------------------------- music: a jig in D minor, 6/8, bar = 1.0 s
E8 = 1 / 6
MEL = [
    [74, 77, 81, 79, 77, 76], [77, 76, 74, 73, 76, 69],
    [74, 81, 77, 79, 76, 72], [74, 77, 76, 74, 73, 74],
    [81, 79, 77, 79, 77, 76], [77, 76, 74, 76, 73, 69],
    [74, 81, 77, 79, 76, 72], [74, 76, 77, 76, 73, 74],
]
CHORDS = [50, 45, 50, 48, 46, 45, 50, 45]
QUAL = {50: [0, 3, 7], 45: [0, 4, 7], 48: [0, 4, 7], 46: [0, 4, 7]}

jig = np.zeros(N)
bass = np.zeros(N)
for bar in range(60):
    t0 = bar * 1.0
    mel, root = MEL[bar % 8], CHORDS[bar % 8]
    for k, m in enumerate(mel):
        place(jig, pluck(midi(m), 0.32, 0.42, 0.995), t0 + k * E8, 0.3)
    for k in (0, 3):
        place(bass, pluck(midi(root - 12 + (0 if k == 0 else 7)), 0.45, 0.3, 0.997), t0 + k * E8, 0.45)
        for iv in QUAL[root]:
            place(jig, pluck(midi(root + 12 + iv), 0.2, 0.4, 0.99), t0 + (k + 1) * E8, 0.11)
            place(jig, pluck(midi(root + 12 + iv), 0.2, 0.4, 0.99), t0 + (k + 2) * E8, 0.08)
    place(jig, kick(), t0, 0.38)
    place(jig, kick(), t0 + 3 * E8, 0.3)
    for k in range(6):
        place(jig, hat(), t0 + k * E8, 0.035 if k % 3 else 0.06)
full = jig + bass
muffled = fft_filter(full, hi=850) * 1.35

# disease: a slow, uneasy drone (D + Eb rubbing, breathing in and out)
drone = (tone(midi(38), DUR) + 0.7 * tone(midi(39), DUR) + 0.4 * tone(midi(50) * 1.003, DUR, "saw"))
drone = fft_filter(drone, hi=500) * (0.6 + 0.4 * np.sin(2 * np.pi * t * 0.35))
drone /= np.abs(drone).max()

# the hunt: driving toms at 150 bpm under the muffled bass line
drums = np.zeros(N)
beat = 60 / 150
k = 0
while 32.9 + k * beat / 2 < CUT2 - 0.2:
    at = 32.9 + k * beat / 2
    place(drums, tom(95 if k % 4 == 0 else 140 if k % 4 == 2 else 120), at, 0.55 if k % 2 == 0 else 0.3)
    if k % 2 == 1:
        place(drums, hat(0.04), at, 0.12)
    k += 1
place(drums, kick(45, 120), 32.6, 0.9)  # "Then the cat went to work."

music = (
    full * win(-1, CUT1 - 0.02, 0.05)                      # harbour: bright jig
    + muffled * win(CUT1 + 0.1, 23.2, 0.4) * 0.85          # below deck: through the planks
    + drone * win(23.0, 32.7, 0.8) * 0.55                  # rats, fleas, disease
    + (drums + fft_filter(bass, hi=600) * 0.9) * win(32.6, CUT2 - 0.05, 0.05)  # the hunt
    + full * win(CUT2 + 0.15, 51.1, 0.25)                  # back on deck in the sun
    + full * win(51.75, 59.35, 0.1) * 0.85                 # rival chaos, comic
)
# night time-lapse in the hold: the hunt drums thin out and come back
music *= 1 - 0.55 * np.sin(np.pi * np.clip((t - 37.9) / 1.7, 0, 1))
# the "No cat." sting: everything stops, then a stab
for m in [50, 53, 56, 59]:  # diminished stab
    place(music, fft_filter(tone(midi(m) * np.linspace(1, 0.94, 50), 0.9, "saw"), hi=1600) * env(int(0.9 * SR), 0.01, 0.6), 51.5, 0.1)
place(music, kick(40, 130), 51.5, 0.9)
# end button
for iv in [0, 7, 12, 15, 19]:
    place(music, pluck(midi(50 + iv), 0.6, 0.6, 0.998), 59.4, 0.25)
place(music, kick(), 59.4, 0.7)

# ----------------------------------------------------------------- SFX
sfx = np.zeros(N)


def whoosh(dur, peak=0.5, lo=200, hi=1800):
    n = int(dur * SR)
    x = fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi)
    tt = np.linspace(0, 1, n)
    e = np.exp(-((tt - peak) ** 2) / 0.04)
    bright = fft_filter(rng.normal(0, 1, n), lo=1500, hi=4000) * e ** 2
    return (x * e + 0.12 * bright) / max(1e-9, np.abs(x * e).max()) * 0.6


# fast camera moves (the transitions)
for at, d, g in [(2.4, 1.0, 0.45), (8.3, 1.0, 0.55), (9.45, 0.9, 0.4), (30.4, 1.4, 0.35), (40.2, 0.8, 0.55),
                 (47.2, 1.5, 0.6), (52.2, 0.8, 0.4), (54.5, 1.7, 0.6)]:
    place(sfx, whoosh(d), at, g)

# ambience: harbour water + gulls, hold creaks, open sea wind + waves
water = fft_filter(rng.normal(0, 1, N), lo=80, hi=900)
water /= np.abs(water).max()
water *= 0.6 + 0.4 * np.sin(2 * np.pi * t * 0.4)
wind = fft_filter(rng.normal(0, 1, N), lo=200, hi=2500)
wind /= np.abs(wind).max()
wind *= 0.55 + 0.45 * np.sin(2 * np.pi * t * 0.13 + 1)
sfx += water * 0.07 * win(-1, CUT1, 0.3) + (water * 0.08 + wind * 0.025) * win(CUT2, 61, 0.4)
sfx += fft_filter(water, hi=300) * 0.10 * win(CUT1, CUT2, 0.1)  # sea against the hull, heard from inside


def creak(dur, f0=90):
    n = int(dur * SR)
    f = f0 * (1 + 0.15 * np.sin(np.linspace(0, 9, n))) + rng.normal(0, 8, n)
    x = tone(f, dur, "saw") * (rng.uniform(0, 1, n) > 0.55)
    return fft_filter(x, lo=150, hi=1400) * env(n, 0.1, 0.2)


for at in np.arange(10.2, 40.0, 2.9):  # the hull rolls on a 6.5 s period: creak on each swing
    place(sfx, creak(0.9, 70 + 25 * rng.uniform()), at + rng.uniform(0, 0.4), 0.28)


def gull():
    d = 0.35
    n = int(d * SR)
    f = np.concatenate([np.linspace(1500, 2300, n // 3), np.linspace(2300, 1300, n - n // 3)]) * (1 + 0.03 * np.sin(np.linspace(0, 60, n)))
    return fft_filter(tone(f, d) * 0.5 + tone(f * 2, d) * 0.15, hi=3500) * env(n, 0.02, 0.12)


for at in (0.5, 1.2, 1.45, 3.1, 5.6, 6.0, 41.6, 43.9, 44.2, 49.0, 57.2, 57.5):
    place(sfx, gull(), at, 0.08)


def step(hollow=False):
    n = int(0.12 * SR)
    tt = np.arange(n) / SR
    knock = np.sin(2 * np.pi * (140 if hollow else 190) * tt) * np.exp(-tt * (28 if hollow else 45))
    return knock + 0.3 * fft_filter(rng.normal(0, 1, n), lo=500, hi=4000) * np.exp(-tt * 60)


# deckhand footsteps (gait: a foot plants every half stride); hollow on the gangplank
s0 = 0.0
while True:
    at = DH_T0 + s0 / DH_V
    if at > 6.3:
        break
    if at >= 0:
        place(sfx, step(hollow=(0.45 + 0.55) <= s0 <= (0.45 + 0.55 + 7.42)), at, 0.22)
    s0 += STEP


def squeak(f=3600, d=0.09):
    n = int(d * SR)
    ff = np.linspace(f, f * 1.35, n) * (1 + 0.05 * np.sin(np.linspace(0, 40, n)))
    return tone(ff * 0.62, d) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.45  # lower, softer chirps


def crunch(d=0.06):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=900, hi=3800) * np.exp(-np.linspace(0, 6, n)) * (rng.uniform(0, 1, n) > 0.4) * 0.6


def scurry(dur):
    n = int(dur * SR)
    clicks = (rng.uniform(0, 1, n) > 0.9985).astype(float)
    return fft_filter(np.convolve(clicks, np.exp(-np.arange(200) / 30), "same"), lo=1200, hi=4500) * 0.6


def thump(f0=70, amt=60, dec=16):
    n = int(0.3 * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + amt * np.exp(-tt * 25)) / SR) * np.exp(-tt * dec)


def meow(d=0.55, f=(480, 760, 420)):
    n = int(d * SR)
    f0 = np.interp(np.linspace(0, 1, n), [0, 0.3, 1], f)
    x = sum(tone(f0 * h, d) / h for h in range(1, 9))
    vowel = fft_filter(x, lo=500, hi=2600) * (0.4 + 0.6 * np.sin(np.pi * np.linspace(0, 1, n)))
    return vowel / np.abs(vowel).max() * env(n, 0.03, 0.15)


def purr(dur):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    rumble = fft_filter(rng.normal(0, 1, n), lo=40, hi=380) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * tt)) ** 2
    breath = 0.6 + 0.4 * np.sin(2 * np.pi * tt / 1.4)
    return rumble / np.abs(rumble).max() * breath * env(n, 0.3, 0.4)


# harbour: the cat
place(sfx, meow(0.5), 0.9, 0.2)
place(sfx, meow(0.4, (520, 640, 470)), T_LEAP - 0.05, 0.22)
place(sfx, thump(110, 50, 30), CAT_LAND_H, 0.25)
# hold: rats arrive, multiply, chew
for at in (18.45, 18.9, 19.6, 20.3):
    place(sfx, squeak(rng.uniform(3200, 4200)), at, 0.12)
place(sfx, scurry(2.2), 20.6, 0.35)
for k in range(30):
    place(sfx, squeak(rng.uniform(3000, 5200), rng.uniform(0.05, 0.12)), 20.7 + k * 0.065 + rng.uniform(0, 0.04), 0.1)
for k in range(30):
    at = 22.3 + k * 0.1 + rng.uniform(0, 0.05)
    place(sfx, crunch(), at, 0.2)
# the rope: gnawing, snap, the sack drops (free fall) and bursts
for k in range(12):
    place(sfx, crunch(0.05), 24.1 + k * 0.085, 0.22)
snap = fft_filter(rng.normal(0, 1, int(0.12 * SR)), lo=800, hi=4500) * np.exp(-np.linspace(0, 9, int(0.12 * SR)))
place(sfx, snap, SACK_SNAP, 0.55)
place(sfx, thump(55, 50, 10), SACK_LAND, 0.75)
grain = fft_filter(rng.normal(0, 1, int(1.2 * SR)), lo=1500, hi=5000) * np.exp(-np.linspace(0, 4, int(1.2 * SR)))
place(sfx, grain, SACK_LAND + 0.02, 0.25)
for k in range(8):  # startled rats
    place(sfx, squeak(rng.uniform(3800, 5200), 0.07), SACK_LAND + 0.03 + k * 0.05, 0.12)
for k in range(34):  # fleas hopping onto the sailor
    place(sfx, hat(0.012), 25.85 + rng.uniform(0, 2.4), 0.08)
# the cat drops in through the hatch (free fall) and hunts
place(sfx, meow(0.35, (700, 900, 600)), CAT_DROP - 0.3, 0.18)
place(sfx, thump(90, 40, 25), CAT_LAND, 0.45)
for k in range(14):  # every rat in the hold panics
    place(sfx, squeak(rng.uniform(3500, 5400), 0.07), CAT_LAND + 0.05 + k * 0.07 + rng.uniform(0, 0.03), 0.14)
place(sfx, scurry(1.6), CAT_LAND + 0.1, 0.35)
for at in (PO1_T1, PO2_T1):  # pounce + catch
    place(sfx, whoosh(0.35, 0.7, 800, 5000), at - 0.35, 0.25)
    place(sfx, thump(120, 40, 30), at, 0.35)
    place(sfx, squeak(5200, 0.06), at + 0.02, 0.18)
place(sfx, thump(130, 30, 35), BARREL_HOP, 0.2)
# sea: biscuits, hauling, purring
for at in BITES:
    place(sfx, crunch(0.09), at, 0.4)
    place(sfx, crunch(0.07), at + 0.08, 0.25)
for k in range(4):  # hand-over-hand on the halyard: rope + block creak each pull
    place(sfx, creak(0.45, 160), 42.2 + k * 0.5, 0.18)
place(sfx, purr(2.8), 46.0, 0.3)
place(sfx, meow(0.45, (560, 700, 500)), 48.75, 0.15)
# rival: rats burst out of the hatch and cheer, the hat flies, the captain flees up the rigging
for k in range(22):
    place(sfx, squeak(rng.uniform(2800, 5000), rng.uniform(0.06, 0.14)), RATS_BURST + k * 0.055 + rng.uniform(0, 0.04), 0.14)
for k in range(16):
    place(sfx, squeak(rng.uniform(3000, 4600), 0.16), 52.8 + k * 0.09 + rng.uniform(0, 0.05), 0.09)
place(sfx, tone(np.linspace(500, 1000, 100), 0.07) * env(int(0.07 * SR), 0.005, 0.03), HAT_POP, 0.18)
sw_d = 0.75
sw = np.concatenate([np.linspace(500, 2400, int(0.55 * SR)), np.linspace(2400, 2200, int(0.2 * SR))])
sw = tone(sw * (1 + 0.012 * np.sin(np.linspace(0, 120, len(sw)))), sw_d) + 0.15 * tone(sw * 2, sw_d)
place(sfx, fft_filter(sw, hi=3000) * env(len(sw), 0.03, 0.12), 54.35, 0.12)

# ----------------------------------------------------------------- narration (start times from events.json)
vo = np.zeros(N)
rate = EVENTS.get("rate", {})
for key, start in EVENTS["vo"].items():
    x = load(key, rate.get(key, 1.0))
    if key == "laugh":  # fades as the camera dives into the hatch
        lt = np.arange(len(x)) / SR + start
        x = x * np.clip((9.2 - lt) / 0.4, 0, 1) * 0.8
    elif key == "scream":
        x = x * env(len(x), 0.01, 0.25) * 0.6
    elif key == "cough":
        x = fft_filter(x, hi=7000) * 0.55
    voiced = x[np.abs(x) > 0.02]
    level = {"laugh": 0.085, "scream": 0.08, "cough": 0.06, "cap": 0.1}.get(key, 0.11)
    place(vo, x * level / max(1e-9, np.sqrt(np.mean(voiced ** 2))), start, 1.0)  # every line at the same loudness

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
mix *= env(N, 0.0, 0.3)
stereo = np.stack([mix, mix], axis=1)
out = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(out.tobytes())
print("wrote", sys.argv[1], f"{N / SR:.2f}s")
print(f"cues: cat lands harbour {CAT_LAND_H:.2f}, sack lands {SACK_LAND:.2f}, cat lands hold {CAT_LAND:.2f}, catches {PO1_T1:.2f} {PO2_T1:.2f}")
