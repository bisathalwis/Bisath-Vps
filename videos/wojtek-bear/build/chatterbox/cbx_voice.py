"""A/B: voice the approved script with Chatterbox (open-source, MIT), using our own original Kokoro voices as the
timbre reference (no real person's voice). Usage: cbx/bin/python cbx_voice.py <build dir> <out dir>"""
import json, sys, time
from pathlib import Path
import numpy as np, soundfile as sf, torch
from chatterbox.tts import ChatterboxTTS

B, O = Path(sys.argv[1]), Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
src = json.loads((B / "lines.src.json").read_text())
vo = B / "audio" / "vo"
# timbre references: our own Kokoro takes (narrator: two lines joined, ~10 s)
refs = {}
nar = np.concatenate([sf.read(vo / "n2.wav")[0], np.zeros(7200), sf.read(vo / "n4.wav")[0]])
sf.write(O / "ref_narrator.wav", nar, 24000); refs["storyteller_c"] = O / "ref_narrator.wav"
for k in ("off", "sgt"):
    refs[src[k][0]] = vo / f"{k}.wav"
EXAG = {"sly": 0.55, "warm": 0.5, "amused": 0.6, "proud": 0.65, "deadpan": 0.35, "neutral": 0.5}
torch.manual_seed(7)
m = ChatterboxTTS.from_pretrained(device="cpu")
for k, (voice, text, opt) in src.items():
    said = opt.get("say", text).replace("...", "…")
    t0 = time.time()
    wav = m.generate(said, audio_prompt_path=str(refs[voice]), exaggeration=EXAG.get(opt.get("mood", "neutral"), 0.5), cfg_weight=0.5, temperature=0.7)
    sf.write(O / f"{k}.wav", wav.squeeze(0).numpy(), m.sr)
    print(k, f"{wav.shape[-1] / m.sr:.2f}s", f"({time.time() - t0:.0f}s)", flush=True)
