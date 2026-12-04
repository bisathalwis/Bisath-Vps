"""High-energy Chatterbox takes. Same pause rule as v2 ('...' -> 0.30 s), but a much hotter delivery:
higher exaggeration (more emotion), lower cfg_weight (quicker, livelier pacing), mood offsets on top.
Output is peak-normalised to -1 dBFS and written as 24-bit, so a hot take can never clip.
Usage: cbx/bin/python cbx_voice3.py <build dir> <out dir> <keys> <seeds> [exag_base] [cfg] [temp]"""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS

B, O = Path(sys.argv[1]), Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
keys, seeds = sys.argv[3].split(","), [int(s) for s in sys.argv[4].split(",")]
base = float(sys.argv[5]) if len(sys.argv) > 5 else 0.9
cfg = float(sys.argv[6]) if len(sys.argv) > 6 else 0.3
temp = float(sys.argv[7]) if len(sys.argv) > 7 else 0.8
src = json.loads((B / "lines.src.json").read_text())
vo = B / "audio" / "vo"
import os
NARR_REF = O.parent / "cbxout" / os.environ.get("CBX_REF", "ref_narrator.wav")  # an absolute CBX_REF path wins
def ref_for(k, voice):
    """narrator: the Storyteller E reference; a character: its own Kokoro take audio/vo/<key>.wav (voice.py) as timbre."""
    return NARR_REF if voice == "storyteller_c" else vo / f"{k}.wav"
# deadpan was -0.3: it dropped the narrator into a lower register (sounded like a different voice)
MOOD = {"sly": 0.0, "warm": -0.1, "amused": 0.1, "proud": 0.15, "deadpan": -0.1, "neutral": 0.0, "excited": 0.2}
RESPELL = json.loads(os.environ.get("CBX_RESPELL", "{}"))  # e.g. {"Edinburgh": "Edinburra"}; or use {"say": ...} per line
m = ChatterboxTTS.from_pretrained(device="cpu")


def trim(x, sr):
    idx = np.where(np.abs(x) > 0.004 * np.abs(x).max())[0]
    return x[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.06 * sr)]


for k in keys:
    voice, text, opt = src[k]
    said = opt.get("say", text)
    for a, b in RESPELL.items():
        said = said.replace(a, b)
    parts = [p.strip() for p in re.split(r"\.\.\.", said) if p.strip()]
    ex = base + MOOD.get(opt.get("mood", "neutral"), 0) if voice == "storyteller_c" else 0.5 + MOOD.get(opt.get("mood", "neutral"), 0)
    for sd in seeds:
        torch.manual_seed(sd)
        out = []
        for i, p in enumerate(parts):
            w = m.generate(p, audio_prompt_path=str(ref_for(k, voice)), exaggeration=ex, cfg_weight=cfg if voice == "storyteller_c" else 0.5, temperature=temp)
            out.append(trim(w.squeeze(0).numpy(), m.sr))
            if i + 1 < len(parts):
                out.append(np.zeros(int(0.26 * m.sr)))
        x = np.concatenate(out); x = x / max(1e-9, np.abs(x).max()) * 0.89   # headroom: never clip
        sf.write(O / f"{k}_{os.environ.get('CBX_TAG', '')}e{base}_c{cfg}_s{sd}.wav", x, m.sr, subtype="PCM_24")
        print(k, base, cfg, sd, flush=True)
