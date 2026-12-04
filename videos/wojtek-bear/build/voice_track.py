"""Stage 2 deliverable: the voice-over alone, placed at the events.json start times, levelled and lightly polished.
Writes <outdir>/full.wav and one <outdir>/<key>.wav per line. Usage: python3 voice_track.py <outdir>"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
HERE = Path(__file__).parent
E = json.loads((HERE / "events.json").read_text())
OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
N = int(SR * E["scene_end"])


def load(key):
    with wave.open(str(HERE / "audio" / "vo" / f"{key}.wav")) as wf:
        sr = wf.getframerate()
        x = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)


def lvl(x):
    v = x[np.abs(x) > 0.02]
    return x * 0.11 / max(1e-9, np.sqrt(np.mean(v ** 2)))


def write(path, y):
    y = np.clip(y, -1, 1)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes((y * 32767).astype(np.int16).tobytes())


full = np.zeros(N)
for key, start in E["vo"].items():
    x = lvl(load(key))
    i = int(start * SR)
    full[i:i + len(x)] += x[: N - i]
    write(OUT / f"{key}.wav", x / np.abs(x).max() * 0.8)
full = full / np.abs(full).max() * 10 ** (-2 / 20)
write(OUT / "full.wav", full)
print("wrote", OUT, f"{N / SR:.2f}s")
