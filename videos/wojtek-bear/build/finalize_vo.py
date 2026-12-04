"""Adopt externally voiced takes (e.g. Chatterbox) in audio/vo: rebuild lines.json (duration, spoken word times,
60 Hz mouth envelope) and events.json (0.2 s gaps). Usage: python3 finalize_vo.py"""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

HERE = Path(__file__).parent; VO = HERE / "audio" / "vo"
src = json.loads((HERE / "lines.src.json").read_text())
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
rep, t, ev = {}, 0.0, {}
for k, (voice, text, opt) in src.items():
    y, sr = sf.read(VO / f"{k}.wav")
    a16 = np.interp(np.arange(0, len(y), sr / 16000), np.arange(len(y)), y).astype(np.float32)
    segs, _ = asr.transcribe(a16, word_timestamps=True, language="en", beam_size=5)
    words = [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]
    hop = sr // 60
    rms = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, "same")[::hop])
    env = np.clip(rms / max(1e-9, np.percentile(rms, 95)), 0, 1)
    rep[k] = {"voice": voice, "engine": "chatterbox", "text": text, "mood": opt.get("mood", "neutral"), "gain_db": 0,
              "duration": round(len(y) / sr, 3), "words": words, "env": [round(float(e), 2) for e in env]}
    ev[k] = round(t, 2); t += len(y) / sr + 0.17
(VO / "lines.json").write_text(json.dumps(rep, indent=1))
end = round(ev[k] + rep[k]["duration"] + 0.2, 2)
(HERE / "events.json").write_text(json.dumps({"vo": ev, "captioned": list(src), "scene_end": end, "loop": True}, indent=1))
print(ev, end)
