"""Make an ENERGETIC reference for a Storyteller F voice (same timbre, more life).
Chatterbox copies the delivery of its reference as well as the timbre, so a flat reference gives a flat narrator.
This reads a reaction-filled line, conditioned on the calm timbre clip, at high exaggeration; energy.py picks the take.
Usage: cbx/bin/python mkref_hype.py <timbre ref.wav> <out dir> <seeds> <exaggeration> [cfg] [temp]"""
import sys
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS
REF, O = sys.argv[1], Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
seeds = [int(s) for s in sys.argv[3].split(',')]; ex = float(sys.argv[4])
cfg = float(sys.argv[5]) if len(sys.argv) > 5 else 0.3; temp = float(sys.argv[6]) if len(sys.argv) > 6 else 0.8
TEXT = ["Whoa! Okay, okay, picture this!", "You jump into a hole, and you just keep falling!",
        "No way, right? But here's the crazy part. It actually works!"]
m = ChatterboxTTS.from_pretrained(device="cpu")
for sd in seeds:
    torch.manual_seed(sd); out = []
    for t in TEXT:
        w = m.generate(t, audio_prompt_path=REF, exaggeration=ex, cfg_weight=cfg, temperature=temp).squeeze(0).numpy()
        idx = np.where(np.abs(w) > 0.004*np.abs(w).max())[0]; out += [w[max(0, idx[0]-720): idx[-1]+1440], np.zeros(int(0.28*m.sr))]
    x = np.concatenate(out[:-1]); x = x/np.abs(x).max()*0.89
    sf.write(O / f"hype_e{ex}_c{cfg}_s{sd}.wav", x, m.sr, subtype="PCM_24"); print(ex, sd, f"{len(x)/m.sr:.1f}s", flush=True)
