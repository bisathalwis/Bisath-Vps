"""Word times of the creator's take, for split_voice.py.

    python tools/transcribe.py <build_dir> [wav] [--model base.en|small.en]

Reads <build_dir>/../voice/elevenlabs-original.wav (or the wav you give), writes
<build_dir>/audio/vo/whisper_words.json as [[word, start, end, probability], ...],
and prints the words with times so you can fill STARTS in split_voice.py
(the start of each script line = the time of its first word).
Reads only; never changes the audio.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument("build")
ap.add_argument("wav", nargs="?")
ap.add_argument("--model", default="base.en")
a = ap.parse_args()
B = Path(a.build).resolve()
wav = Path(a.wav) if a.wav else B.parent / "voice" / "elevenlabs-original.wav"
x, sr = sf.read(str(wav), always_2d=False)
if x.ndim > 1:
    x = x.mean(axis=1)
a16 = np.interp(np.arange(0, len(x), sr / 16000), np.arange(len(x)), x).astype(np.float32)  # analysis copy only
model = WhisperModel(a.model, device="cpu", compute_type="int8")
segs, _ = model.transcribe(a16, word_timestamps=True, language="en", beam_size=5)
words = [[w.word.strip(), round(w.start, 2), round(w.end, 2), round(w.probability, 2)] for s in segs for w in s.words]
out = B / "audio" / "vo" / "whisper_words.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(words))
print(f"{wav.name}: {len(x) / sr:.1f} s, {len(words)} words -> {out}")
line = []
for w in words:
    line.append(f"{w[0]}@{w[1]:.2f}")
    if w[0][-1:] in ".?!":
        print("  " + " ".join(line))
        line = []
if line:
    print("  " + " ".join(line))
