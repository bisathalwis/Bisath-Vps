"""Generate expressive Kokoro narration for salute-test-15 (offline neural TTS).

Usage: python3 tts_kokoro.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <outdir>
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

NARR = "am_michael"   # warm, upbeat storyteller
CAPT = "bm_george"    # pompous British captain

LINES = [
    ("n1", NARR, "This warship's best greeting... was blasting its own cannons!", 1.40),
    ("cap", CAPT, "Fire! Empty every gun!", 1.28),
    ("n2", NARR, "No cannonballs. Just smoke! Back then, reloading a heavy gun took minutes.", 1.44),
    ("n3", NARR, "So firing every shot into the sky proved your deck was completely harmless.", 1.44),
    ("n4", NARR, "That peaceful trick became the gun salute... and it's why...", 1.38),
]


def trim(x, sr, thr=0.01, pad=0.025):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a, b = max(0, idx[0] - int(pad * sr)), min(len(x), idx[-1] + int(pad * sr))
    return x[a:b]


def main():
    kok = Kokoro(sys.argv[1], sys.argv[2])
    out = Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    report = {}
    t_cursor = 0.0
    vo = {}
    gap = 0.16
    for key, voice, text, speed in LINES:
        x, sr = kok.create(text, voice=voice, speed=speed, lang="en-us")
        x = trim(np.asarray(x, dtype=np.float64), sr)
        x = x / max(1e-9, np.abs(x).max()) * 0.9
        sf.write(out / f"{key}.wav", x, sr, subtype="PCM_16")
        dur = len(x) / sr
        vo[key] = round(t_cursor, 3)
        report[key] = {"voice": voice, "text": text, "duration": round(dur, 3), "speed": speed}
        print(f"{key:4s} @{vo[key]:5.2f}s ({dur:.2f}s)  {text}")
        t_cursor += dur + gap
    (out / "lines.json").write_text(json.dumps(report, indent=2))
    total_end = round(t_cursor - gap, 3)
    print(f"Total speech span end: {total_end:.2f}s (target ~14.70-14.95s)")
    events = {
        "scene_end": 15.0,
        "loop": True,
        "vo": vo,
        "captioned": [k for k, _, _, _ in LINES],
    }
    (out.parent.parent / "events.json").write_text(json.dumps(events, indent=2))


if __name__ == "__main__":
    main()
