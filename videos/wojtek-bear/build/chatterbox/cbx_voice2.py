"""Chatterbox takes with the house pause rule: split at '...', join with 0.36 s. Several seeds per line.
Usage: cbx/bin/python cbx_voice2.py <build dir> <out dir> <keys> <seeds>"""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS

B, O = Path(sys.argv[1]), Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
keys, seeds = sys.argv[3].split(","), [int(s) for s in sys.argv[4].split(",")]
src = json.loads((B / "lines.src.json").read_text())
vo = B / "audio" / "vo"
refs = {"storyteller_c": O.parent / "cbxout" / "ref_narrator.wav", "bm_fable": vo / "off.wav", "am_puck": vo / "sgt.wav"}
EXAG = {"sly": 0.55, "warm": 0.5, "amused": 0.6, "proud": 0.65, "deadpan": 0.35, "neutral": 0.5}
RESPELL = {"Edinburgh": "Edinburra"}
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
    for sd in seeds:
        torch.manual_seed(sd)
        out = []
        for i, p in enumerate(parts):
            w = m.generate(p, audio_prompt_path=str(refs[voice]), exaggeration=EXAG.get(opt.get("mood", "neutral"), 0.5), cfg_weight=0.5, temperature=0.7)
            out.append(trim(w.squeeze(0).numpy(), m.sr))
            if i + 1 < len(parts):
                out.append(np.zeros(int(0.30 * m.sr)))
        sf.write(O / f"{k}_s{sd}.wav", np.concatenate(out), m.sr)
        print(k, sd, flush=True)
