"""Expressive narration + character voices with Kokoro (offline neural TTS).

The captions are already burned into the rendered frames, so every captioned line is fitted to the
duration recorded in audio/vo/lines.json (the caption timing source): Kokoro's speed is tuned first,
then a small pitch-preserving time-stretch (ffmpeg atempo) makes the length exact.
Punctuation in the *spoken* text may differ from the caption text to steer intonation; the words don't.

Usage: python3 tts_kokoro.py <kokoro-v1.0.onnx> <voices-v1.0.bin> <outdir> [key1,key2,...]
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).parent
OLD = json.loads((HERE / "audio/vo/lines.json").read_text())
EVENTS = json.loads((HERE / "events.json").read_text())
NARR = "am_michael"           # warm, upbeat storyteller
CAPT = "bm_george"            # pompous British captain
RIVAL = "bm_lewis"            # the rival captain panicking

# key: (voice, spoken text with expressive punctuation, fit-to-old-duration?)
LINES = {
    "n1": (NARR, "In the age of sail... one sailor brought a cat onto a warship!", True),
    "cap": (CAPT, "A cat?! We need cannons, not kittens!", True),
    "laugh": (CAPT, "Ha! Ha ha ha ha!", True),
    "n2": (NARR, "But a wooden warship was really... a floating pantry.", True),
    "n3": (NARR, "Below deck sat months of food. Biscuits! Salted meat! And grain.", True),
    "n4": (NARR, "And where there's food... there are rats.", True),
    "n5": (NARR, "Two rats can turn into hundreds, in a single voyage!", True),
    "n6": (NARR, "They ate the food, chewed through ropes, and carried fleas that spread deadly disease.", True),
    "n7": (NARR, "A ship could lose its crew... without firing a single cannon.", True),
    "n8": (NARR, "Then... the cat went to work.", True),
    "n9": (NARR, "Silent. Fast. And hunting all night! One ship's cat could catch dozens of rats a week!", True),
    "n10": (NARR, "The food lasted! The ropes held! The sailors stayed healthy!", True),
    "n11": (NARR, "Sailors even believed a ship's cat brought good luck.", True),
    "n12": (NARR, "The rival ship? No cat.", True),
    "scream": (RIVAL, "Aaaah! Rats! Rats!", False),
    "n13": (NARR, "And a brand-new crew!", True),
    "n14": (NARR, "That's why every good ship... had a cat!", True),
}


def trim(x, sr, thr=0.01, pad=0.03):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a, b = max(0, idx[0] - int(pad * sr)), min(len(x), idx[-1] + int(pad * sr))
    return x[a:b]


def atempo(x, sr, factor):
    """pitch-preserving stretch: factor > 1 = faster/shorter."""
    with tempfile.TemporaryDirectory() as d:
        i, o = Path(d) / "i.wav", Path(d) / "o.wav"
        sf.write(i, x, sr)
        chain = []
        f = factor
        while f > 2.0:
            chain.append("atempo=2.0"); f /= 2
        while f < 0.5:
            chain.append("atempo=0.5"); f /= 0.5
        chain.append(f"atempo={f:.5f}")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(i), "-af", ",".join(chain), str(o)], check=True)
        y, _ = sf.read(o)
    return y


kok = Kokoro(sys.argv[1], sys.argv[2])
out = Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
ONLY = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None   # regenerate just these keys
rate = EVENTS.get("rate", {})
report = json.loads((out / "lines.json").read_text()) if ONLY and (out / "lines.json").exists() else {}
for key, (voice, text, fit) in LINES.items():
    # the old line's effective on-screen duration (captions were timed from it)
    if ONLY and key not in ONLY:
        continue
    target = OLD[key]["duration"] / rate.get(key, 1.0) * 0.93
    speed = 1.0
    x, sr = kok.create(text, voice=voice, speed=speed, lang="en-us")
    x = trim(np.asarray(x, dtype=np.float64), sr)
    if fit:
        speed = float(np.clip(len(x) / sr / target, 0.75, 1.45))
        if abs(speed - 1) > 0.02:
            x, sr = kok.create(text, voice=voice, speed=speed, lang="en-us")
            x = trim(np.asarray(x, dtype=np.float64), sr)
        x = atempo(x, sr, len(x) / sr / target)
    x = x / max(1e-9, np.abs(x).max()) * 0.9
    sf.write(out / f"{key}.wav", x, sr, subtype="PCM_16")
    report[key] = {"voice": voice, "text": text, "duration": round(len(x) / sr, 3), "speed": round(speed, 3)}
    print(f"{key:7s} {voice:11s} speed {speed:.2f} -> {len(x) / sr:.2f}s (target {target:.2f}s)  {text}")
(out / "lines.json").write_text(json.dumps(report, indent=2))
