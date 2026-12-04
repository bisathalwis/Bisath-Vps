"""Build candidate clips for a clean energetic narrator reference (our own synthetic voice, from the
Storyteller reference): excited sentences, high exaggeration, low temperature, written with headroom
(no clipping). Usage: cbx/bin/python cbx_ref.py <ref.wav> <out dir> <seeds>"""
import sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
ref, O = sys.argv[1], Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
seeds = [int(s) for s in sys.argv[3].split(",")]
LINES = ["You will not believe what happened next!",
         "This is one of the craziest true stories from the whole war.",
         "And here is where it gets really interesting.",
         "Nobody saw it coming, not even the generals!"]
m = ChatterboxTTS.from_pretrained(device="cpu")
for i, text in enumerate(LINES):
    for sd in seeds:
        torch.manual_seed(sd)
        w = m.generate(text, audio_prompt_path=ref, exaggeration=1.0, cfg_weight=0.4, temperature=0.6).squeeze(0).numpy()
        w = w / max(1e-9, np.abs(w).max()) * 0.89          # headroom: never clip
        sf.write(O / f"ref{i}_s{sd}.wav", w, m.sr, subtype="PCM_24")
        print("ref", i, sd, flush=True)
