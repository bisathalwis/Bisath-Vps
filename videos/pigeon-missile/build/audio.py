"""Music + SFX (numpy) mixed with the Kokoro narration, for "The Pigeon-Guided Missile" (47 s, loops).

Cue times mirror lib/lab.js and lib/sky.js (peck lists, the cloth's fall time, the stamp, the joins).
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



def coo(d=0.7, f0=160, amt=1.0):
    """pigeon coo: a low, throaty, wobbling 'brrr-oo'."""
    n = int(d * SR)
    tt = np.arange(n) / SR
    f = f0 * (1 + 0.18 * np.sin(np.pi * tt / d)) * (1 + 0.03 * np.sin(2 * np.pi * 28 * tt))
    x = tone(f, d) * 0.7 + 0.3 * tone(f * 2, d)
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 26 * tt) ** 2      # the burr
    return fft_filter(x, hi=900) * env(n, 0.05, 0.25) * amt


def tap(f=2400, d=0.03):
    """a beak on glass/card: tiny, dull."""
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=900, hi=f) * np.exp(-np.linspace(0, 9, n))


def noiseband(d, lo, hi, a=0.05, r=0.2):
    n = int(d * SR)
    return fft_filter(rng.normal(0, 1, n), lo=lo, hi=hi) * env(n, a, r)


# ----------------------------------------------------------------- timeline (mirrors lib/lab.js, lib/sky.js)
J1, J2 = 25.25, 36.1
P1_PECKS = [0.15 + k * 0.48 for k in range(7)] + [9.55, 9.95, 10.25] + list(np.arange(12.6, 16.6, 0.27)) + list(np.arange(36.9, 38.3, 0.42)) + [47.17 - k * 0.48 for k in (1, 2, 3)]
EAT = [10.95, 11.25, 11.55]
SEED_T = 10.42
CLOTH_PULL = 17.75
CLOTH_LAND = CLOTH_PULL + 0.45 + sqrt(2 * (1.25 - 0.05) / G)
CONE_PECKS = [19.1, 21.3, 23.6, 19.5, 22.4, 24.2, 24.62, 25.0, 20.0, 22.9, 24.4]
SKY_PECKS = [26.2, 32.3, 32.62, 32.94, 34.6, 35.3, 26.0, 26.6, 27.6, 27.88, 28.16, 34.5, 35.0, 35.5, 26.4, 27.9, 28.3, 34.8, 35.4]
STAMP = 39.45
FLIPS = [42.2, 43.45]
ELEC_ON = 44.0

# ----------------------------------------------------------------- music: a jaunty 1940s march in F, 2/4, bar = 0.5 s
B = 0.5
F_MAJ = {"F": [53, 57, 60], "C7": [48, 52, 55, 58], "Bb": [58, 62, 65], "Dm": [50, 53, 57]}
PROG = ["F", "F", "C7", "C7", "Bb", "F", "C7", "F"]
MEL = [77, 76, 77, 81, 79, 77, 76, 74, 72, 74, 76, 77, 79, 77, 76, 72]
march = np.zeros(N)
for bar in range(int(DUR / B) + 2):
    t0 = bar * B
    ch = F_MAJ[PROG[(bar // 2) % 8]]
    place(march, pluck(midi(ch[0] - 12), 0.4, 0.3, 0.997), t0, 0.5)            # oom
    for m in ch[1:3]:
        place(march, pluck(midi(m), 0.2, 0.45, 0.99), t0 + B / 2, 0.16)       # pah
    place(march, pluck(midi(MEL[bar % 16]), 0.3, 0.5, 0.995), t0, 0.28)
    if bar % 2:
        place(march, pluck(midi(MEL[(bar + 5) % 16]), 0.22, 0.5, 0.995), t0 + B / 2, 0.2)
    place(march, kick(60, 80), t0, 0.3)
    place(march, fft_filter(rng.normal(0, 1, int(0.08 * SR)), lo=900, hi=4500) * np.exp(-np.linspace(0, 8, int(0.08 * SR))), t0 + B / 2, 0.1)  # snare
# snare roll building into the dive (21 -> 25.2)
roll = np.zeros(N)
k = 0
while 21.0 + k * 0.0625 < J1 - 0.05:
    at = 21.0 + k * 0.0625
    place(roll, fft_filter(rng.normal(0, 1, int(0.05 * SR)), lo=900, hi=4500) * np.exp(-np.linspace(0, 7, int(0.05 * SR))), at, 0.05 + 0.12 * (at - 21.0) / 4.2)
    k += 1
# sky: soaring pad (F - Dm - Bb - C) with driving toms
pad = np.zeros(N)
for i, (ch, at) in enumerate([("F", J1), ("Dm", J1 + 2.7), ("Bb", J1 + 5.4), ("C7", J1 + 8.1)]):
    d = 2.9
    for m in F_MAJ[ch]:
        place(pad, fft_filter(tone(midi(m + 12) * np.ones(2), d, "saw"), hi=1400) * env(int(d * SR), 0.3, 0.5), at, 0.06)
drums = np.zeros(N)
k = 0
while J1 + k * 0.25 < J2 - 0.1:
    place(drums, tom(100 if k % 4 == 0 else 140), J1 + k * 0.25, 0.4 if k % 2 == 0 else 0.22)
    k += 1
# the "Is this a joke?!" sting: a trombone slide down
sting = fft_filter(tone(np.linspace(midi(58), midi(51), 60), 0.7, "saw"), hi=1200) * env(int(0.7 * SR), 0.02, 0.3)
# "Cancelled.": everything stops, the stamp, then a sad trombone wah-wah
wah = np.zeros(N)
for i, m in enumerate([53, 52, 51]):
    d = 0.42 if i < 2 else 0.9
    seg = fft_filter(tone(midi(m) * np.linspace(1, 0.985 if i < 2 else 0.94, 50), d, "saw"), hi=1000) * env(int(d * SR), 0.03, 0.15)
    seg *= 1 - 0.5 * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * np.arange(len(seg)) / SR)) * (i == 2)
    place(wah, seg, 39.95 + i * 0.45, 0.16)
sad = np.zeros(N)  # a lonely bass walk under "the Navy brought it back... until electronics"
for i, m in enumerate([41, 45, 48, 46, 45, 43, 41, 40, 41, 45]):
    place(sad, pluck(midi(m), 0.5, 0.3, 0.997), 41.4 + i * 0.42, 0.4)

music = (
    march * win(-1, J1 - 0.05, 0.1) * (1 - 0.65 * win(3.6, 5.6, 0.2))      # the lab (dips under the General)
    + roll
    + (pad + drums * 0.8) * win(J1, J2, 0.08)                              # the flight
    + march * win(J2 + 0.1, 38.95, 0.1) * 0.8                              # back in the lab
    + wah + sad * win(41.3, 45.7, 0.3)
    + march * win(45.75, DUR + 1, 0.15)                                    # the loop: the march is back
)
place(music, sting, 3.62, 0.18)

# ----------------------------------------------------------------- SFX
sfx = np.zeros(N)
# camera whips
for at, d, g in [(1.5, 0.8, 0.45), (5.55, 0.9, 0.5), (8.55, 0.9, 0.4), (16.85, 0.8, 0.5), (20.25, 0.9, 0.35), (21.9, 0.8, 0.35),
                 (28.0, 0.8, 0.35), (29.0, 0.9, 0.4), (33.3, 0.9, 0.4), (37.2, 0.9, 0.4), (43.45, 0.9, 0.35), (44.65, 0.8, 0.3)]:
    place(sfx, whoosh(d), at, g)
# into the screen (rising) and out of it
rise = whoosh(1.0, 0.8, 300, 2500) * np.linspace(0.3, 1, int(1.0 * SR))
place(sfx, rise, J1 - 0.85, 0.5)
place(sfx, whoosh(0.8, 0.25, 300, 2500), J2 - 0.1, 0.45)
# pecks: the training box, the cone, the cockpit (contact ~0.07 s after each start)
for p in P1_PECKS:
    if p < DUR:
        place(sfx, tap(2600), p + 0.07, 0.32)
for p in CONE_PECKS + SKY_PECKS:
    place(sfx, tap(2000), p + 0.07, 0.16)
# seeds rattle down the chute and tick into the tray; the pigeon eats them
place(sfx, noiseband(0.18, 1500, 5000, 0.01, 0.08), SEED_T, 0.12)
for i in range(3):
    place(sfx, tap(3500, 0.02), SEED_T + 0.18 + i * 0.05, 0.12)
for e in EAT:
    place(sfx, tap(2000), e + 0.07, 0.22)
# coos
for at, f0, g in [(1.1, 170, 0.35), (6.9, 150, 0.3), (19.8, 165, 0.3), (20.15, 140, 0.25), (31.2, 175, 0.3), (45.0, 120, 0.45)]:
    place(sfx, coo(0.7, f0), at, g)
# the cloth: a swish off the cone, then it flops on the floor
place(sfx, noiseband(0.5, 300, 2500, 0.05, 0.25), CLOTH_PULL - 0.05, 0.35)
place(sfx, noiseband(0.25, 100, 900, 0.005, 0.2) + thump(60, 20, 18)[: int(0.25 * SR)] * 0.5, CLOTH_LAND, 0.35)
# flight: wind rush + the fins' servo whirr when the pecks steer
wind = fft_filter(rng.normal(0, 1, N), lo=120, hi=1800)
wind /= np.abs(wind).max()
wind *= 0.7 + 0.3 * np.sin(2 * np.pi * np.arange(N) / SR * 0.6)
sfx += wind * 0.09 * win(J1, J2, 0.1)
servo = fft_filter(tone(np.linspace(380, 520, 40), 0.7, "saw"), lo=200, hi=2000) * env(int(0.7 * SR), 0.05, 0.2)
place(sfx, servo, 28.05, 0.08)
place(sfx, servo, 32.95, 0.06)
# the stamp: wood + ink pad thud, the paper slaps
place(sfx, thump(85, 50, 22), STAMP, 0.9)
place(sfx, noiseband(0.08, 400, 3000, 0.002, 0.07), STAMP, 0.3)
# calendar pages flip
for f in FLIPS:
    place(sfx, noiseband(0.22, 600, 4000, 0.02, 0.15), f - 0.22, 0.22)
# the electronics power up: a rising hum, mains buzz, two beeps
n = int(1.6 * SR)
hum = tone(np.linspace(60, 120, 50), 1.6) * 0.6 + 0.4 * tone(120, 1.6, "square")
place(sfx, fft_filter(hum, hi=900) * env(n, 0.3, 0.6), ELEC_ON - 0.1, 0.12)
for i in range(2):
    place(sfx, tone(880, 0.09) * env(int(0.09 * SR), 0.005, 0.03), ELEC_ON + 0.35 + i * 0.18, 0.06)
# lab room tone
room_tone = fft_filter(rng.normal(0, 1, N), lo=60, hi=500)
room_tone /= np.abs(room_tone).max()
sfx += room_tone * 0.02 * (1 - win(J1, J2, 0.1))

# ----------------------------------------------------------------- narration (start times from events.json)
vo = np.zeros(N)
for key, start in EVENTS["vo"].items():
    x = load(key)
    voiced = x[np.abs(x) > 0.02]
    level = {"gen": 0.105, "gen2": 0.1}.get(key, 0.11)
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
mix *= env(N, 0.0, 0.02)  # no fade: the end loops into the start
stereo = np.stack([mix, mix], axis=1)
out = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(out.tobytes())
print("wrote", sys.argv[1], f"{N / SR:.2f}s")
print(f"cues: cloth lands {CLOTH_LAND:.2f}, stamp {STAMP}")
