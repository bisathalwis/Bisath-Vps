"""Voice every line in lines.src.json with Kokoro (offline, expressive) -> audio/vo/<key>.wav + audio/vo/lines.json.

Punctuation steers delivery: "..." = dramatic pause, "!" = energy, "?!" = outrage. Captions show the same words.
Usage: python3 voice.py <kokoro-v1.0.onnx> <voices-v1.0.bin> [key1,key2,...]
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).parent
SRC = json.loads((HERE / "lines.src.json").read_text())
OUT = HERE / "audio" / "vo"
OUT.mkdir(parents=True, exist_ok=True)
SPEED = {"am_michael": 1.22, "am_onyx": 1.08}   # brisk storyteller; character voices at 1.0
ONLY = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None


def trim(x, sr, thr=0.01, pad=0.03):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(pad * sr)): min(len(x), idx[-1] + int(pad * sr))]


kok = Kokoro(sys.argv[1], sys.argv[2])
report = json.loads((OUT / "lines.json").read_text()) if ONLY and (OUT / "lines.json").exists() else {}
for key, (voice, text) in SRC.items():
    if ONLY and key not in ONLY:
        continue
    x, sr = kok.create(text, voice=voice, speed=SPEED.get(voice, 1.0), lang="en-us")
    x = trim(np.asarray(x, dtype=np.float64), sr)
    x = x / max(1e-9, np.abs(x).max()) * 0.9
    sf.write(OUT / f"{key}.wav", x, sr, subtype="PCM_16")
    hop = sr // 60  # mouth-flap envelope, 60 Hz, 0..1 (drives the 2D puppets' mouths)
    rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same")[::hop])
    envl = np.clip(rms / max(1e-9, np.percentile(rms, 95)), 0, 1)
    report[key] = {"voice": voice, "text": text, "duration": round(len(x) / sr, 3), "env": [round(float(e), 2) for e in envl]}
    print(f"{key:5s} {len(x) / sr:5.2f}s  {text}")
(OUT / "lines.json").write_text(json.dumps(report, indent=2))
print(f"total speech {sum(r['duration'] for r in report.values()):.1f}s")
