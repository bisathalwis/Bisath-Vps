"""Generate narration + character lines with Piper and report durations.

Usage: python3 tts.py <voice.onnx> <outdir>
"""
import json
import sys
import wave
from pathlib import Path

from piper import PiperVoice
from piper.config import SynthesisConfig

LINES = [
    ("n1", "In the age of sail, one sailor brought a cat onto a warship.", 0.84),
    ("cap", "A cat? We need cannons, not kittens!", 0.82),
    ("laugh", "Ha ha ha ha!", 0.9),
    ("n2", "But a wooden warship was really a floating pantry.", 0.84),
    ("n3", "Below deck sat months of food. Biscuits, salted meat, and grain.", 0.86),
    ("n4", "And where there's food, there are rats.", 0.9),
    ("n5", "Two rats can turn into hundreds in a single voyage.", 0.84),
    ("n6", "They ate the food, chewed through ropes, and carried fleas that spread deadly disease.", 0.84),
    ("n7", "A ship could lose its crew without firing a single cannon.", 0.86),
    ("n8", "Then the cat went to work.", 0.9),
    ("n9", "Silent, fast, and hunting all night, one ship's cat could catch dozens of rats a week.", 0.84),
    ("n10", "The food lasted. The ropes held. The sailors stayed healthy.", 0.86),
    ("n11", "Sailors even believed a ship's cat brought good luck.", 0.86),
    ("n12", "The rival ship? No cat.", 0.92),
    ("n13", "And a brand-new crew.", 0.9),
    ("scream", "Aaah! Rats! Rats!", 1.0),
    ("cough", "Hkh! Hkh!", 0.85),
    ("n14", "That's why every good ship had a cat.", 0.86),
]

voice = PiperVoice.load(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
info = {}
for key, text, speed in LINES:
    path = out / f"{key}.wav"
    with wave.open(str(path), "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=SynthesisConfig(length_scale=speed))
    with wave.open(str(path)) as wf:
        dur = wf.getnframes() / wf.getframerate()
    info[key] = {"text": text, "duration": round(dur, 3)}
    print(f"{key}: {dur:.2f}s  {text}")
(out / "lines.json").write_text(json.dumps(info, indent=2))
