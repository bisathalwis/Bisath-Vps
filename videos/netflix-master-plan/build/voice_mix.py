"""Stage 2 listening file: every line of audio/vo placed at its events.json start, peak -1 dBFS.
Usage: python3 voice_mix.py <build dir> <out.mp3|out.wav>"""
import json, sys, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
B, OUT = Path(sys.argv[1]), Path(sys.argv[2]); SR = 44100
ev = json.loads((B / 'events.json').read_text())
mix = np.zeros(int((ev['scene_end'] + 0.3) * SR))
for k, s in ev['vo'].items():
    y, sr = sf.read(B / 'audio' / 'vo' / f'{k}.wav'); y = y if y.ndim == 1 else y.mean(1)
    y = np.interp(np.arange(0, len(y), sr / SR), np.arange(len(y)), y); i = int(s * SR)
    mix[i:i + len(y)] += y[:len(mix) - i]
mix = mix / max(1e-9, np.abs(mix).max()) * 0.89
tmp = OUT.with_suffix('.tmp.wav'); sf.write(tmp, mix, SR)
if OUT.suffix == '.wav': tmp.rename(OUT)
else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-c:a', 'libmp3lame', '-b:a', '192k', str(OUT)], check=True); tmp.unlink()
print(OUT, f"{len(mix)/SR:.1f} s")
