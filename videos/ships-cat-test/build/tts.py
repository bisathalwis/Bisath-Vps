"""Generate narration lines with Piper and report their durations.

Usage: python3 tts.py <voice.onnx> <outdir>
"""
import json
import sys
import wave
from pathlib import Path

from piper import PiperVoice
from piper.config import SynthesisConfig

LINES = [
    ("n1", "He brought a cat onto a warship.", 0.82),
    ("cap", "We need cannons, not kittens!", 0.80),
    ("n2", "But below deck, rats were eating the food, chewing the ropes, and spreading disease.", 0.80),
    ("n3", "The cat hunted every one.", 0.85),
    ("n4", "The rival ship had no cat...", 0.88),
    ("n5", "and got a brand-new crew.", 0.88),
]

voice = PiperVoice.load(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
info = {}
for key, text, speed in LINES:
    path = out / f"{key}.wav"
    cfg = SynthesisConfig(length_scale=speed)
    with wave.open(str(path), "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=cfg)
    with wave.open(str(path)) as wf:
        dur = wf.getnframes() / wf.getframerate()
    info[key] = {"text": text, "duration": round(dur, 3)}
    print(f"{key}: {dur:.2f}s  {text}")
(out / "lines.json").write_text(json.dumps(info, indent=2))
