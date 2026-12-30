"""Audio mix for salute-test-15 (15.0 s, comfortable mastering, ~ -16 LUFS).

Mixes Kokoro voice lines from audio/vo2/, soft harbour ambience, light pizzicato music bed,
cannon boom + smoke whoosh at T_FIRE = 4.72 s, gentle voice leveling/compression, and clean peak limiting.
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
DUR = 15.0
N = int(SR * DUR)
T = np.arange(N) / SR
HERE = Path(__file__).parent
EVENTS = json.loads((HERE / "events.json").read_text())
T_FIRE = 4.72


def rng(seed=7):
    return np.random.default_rng(seed)


def resample(x, src_sr, dst_sr=SR):
    if src_sr == dst_sr:
        return x
    n = int(round(len(x) * dst_sr / src_sr))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def one_pole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    s = 0.0
    for i in range(len(x)):
        s = (1 - a) * x[i] + a * s
        y[i] = s
    return y


def one_pole_hp(x, fc):
    return x - one_pole_lp(x, fc)


def fft_lp(x, fc):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 / (1.0 + (f / fc) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * H, n=len(x))


def fft_hp(x, fc):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = (f / fc) ** 2 / (1.0 + (f / fc) ** 2)
    return np.fft.irfft(np.fft.rfft(x) * H, n=len(x))


def place(buf, seg, t0, gain=1.0):
    i0 = int(round(t0 * SR))
    i1 = min(len(buf), i0 + len(seg))
    if i1 > i0 and i0 >= 0:
        buf[i0:i1] += seg[: i1 - i0] * gain


def build_voice():
    vo = np.zeros(N, dtype=np.float64)
    env = np.zeros(N, dtype=np.float64)
    for key, t0 in EVENTS["vo"].items():
        x, sr = sf.read(HERE / "audio/vo2" / f"{key}.wav")
        if x.ndim > 1:
            x = x.mean(axis=1)
        x = resample(np.asarray(x, dtype=np.float64), sr)
        x = fft_hp(x, 70.0)
        # Level each line by RMS so captain shout & narrator match smoothly
        rms = np.sqrt(np.mean(x ** 2)) + 1e-9
        x = x * (0.14 / rms)
        # Soft fade edges
        fn = min(len(x) // 8, int(0.012 * SR))
        if fn > 1:
            x[:fn] *= np.linspace(0, 1, fn)
            x[-fn:] *= np.linspace(1, 0, fn)
        place(vo, x, t0, 1.0)
        i0, i1 = int(t0 * SR), min(N, int(t0 * SR) + len(x))
        env[i0:i1] = 1.0
    # Slight room reverb (~7% wet)
    r = rng(11)
    ir_len = int(0.18 * SR)
    ir = r.standard_normal(ir_len) * np.exp(-np.arange(ir_len) / (0.045 * SR))
    ir = fft_lp(ir, 4500.0)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = np.convolve(vo, ir)[:N]
    vo = vo * 0.93 + wet * 0.07
    # Smooth duck envelope
    duck = fft_lp(env, 6.0)
    duck = np.clip(duck, 0.0, 1.0)
    return vo, duck


def build_music():
    # Light sea-shanty pizzicato pulse in D major
    r = rng(23)
    notes = [293.66, 369.99, 440.0, 329.63, 293.66, 392.0, 440.0, 493.88]
    mus = np.zeros(N, dtype=np.float64)
    beat = 0.5
    t = 0.0
    idx = 0
    while t < DUR - 0.1:
        f0 = notes[idx % len(notes)]
        # Drop music briefly for dramatic cannon moment
        if 4.55 <= t <= 5.25:
            t += beat
            idx += 1
            continue
        dur = 0.36
        tt = np.arange(int(dur * SR)) / SR
        pluck = (np.sin(2 * np.pi * f0 * tt) + 0.35 * np.sin(4 * np.pi * f0 * tt)) * np.exp(-tt * 9.0)
        place(mus, pluck, t, 0.22)
        if idx % 2 == 0:
            bass = np.sin(2 * np.pi * (f0 * 0.5) * tt) * np.exp(-tt * 5.0)
            place(mus, bass, t, 0.18)
        t += beat
        idx += 1
    # Soft LP at 7.5 kHz
    mus = fft_lp(mus, 7500.0)
    return mus


def build_sfx():
    r = rng(99)
    sfx = np.zeros(N, dtype=np.float64)

    # Soft harbour wave ambience
    amb = fft_lp(r.standard_normal(N), 420.0) * 0.045
    fade = int(0.35 * SR)
    amb[:fade] *= np.linspace(0, 1, fade)
    amb[-fade:] *= np.linspace(1, 0, fade)
    sfx += amb

    # Camera intro & loop whoosh (low-filtered noise)
    for wt, amp in [(0.05, 0.16), (5.0, 0.12), (14.25, 0.15)]:
        dur = 0.55
        tt = np.arange(int(dur * SR)) / SR
        w = fft_lp(r.standard_normal(len(tt)), 680.0) * np.sin(np.pi * tt / dur) ** 2
        place(sfx, w, wt, amp)

    # Fuse hiss before cannon fires
    hiss_dur = 0.75
    tt = np.arange(int(hiss_dur * SR)) / SR
    hiss = fft_lp(fft_hp(r.standard_normal(len(tt)), 1800.0), 5200.0) * np.linspace(0.2, 1.0, len(tt))
    place(sfx, hiss, T_FIRE - hiss_dur, 0.08)

    # Cannon boom (sub-bass drop + warm low-passed burst)
    bdur = 1.15
    tt = np.arange(int(bdur * SR)) / SR
    freq = 115.0 * np.exp(-tt * 4.2) + 38.0
    sub = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-tt * 3.8)
    burst = fft_lp(r.standard_normal(len(tt)), 950.0) * np.exp(-tt * 5.2)
    boom = sub * 0.85 + burst * 0.75
    place(sfx, boom, T_FIRE, 0.65)

    sfx = fft_lp(sfx, 7000.0)
    return sfx


def main():
    out_path = Path(sys.argv[1])
    vo, duck = build_voice()
    mus = build_music() * (1.0 - 0.62 * duck) * 0.24
    sfx = build_sfx() * (1.0 - 0.22 * duck) * 0.55
    mix = vo + mus + sfx
    # Normalize target RMS (~ -16 LUFS equivalent) and clean peak limit at -2 dBFS (~0.794)
    rms = np.sqrt(np.mean(mix ** 2)) + 1e-9
    mix = mix * (0.145 / rms)
    peak = np.max(np.abs(mix))
    if peak > 0.794:
        mix = mix * (0.794 / peak)
    stereo = np.stack([mix, mix], axis=1)
    sf.write(out_path, stereo, SR, subtype="PCM_16")
    print(f"wrote {out_path} {DUR:.2f}s peak={np.max(np.abs(stereo)):.3f} rms={np.sqrt(np.mean(stereo**2)):.3f}")


if __name__ == "__main__":
    main()
