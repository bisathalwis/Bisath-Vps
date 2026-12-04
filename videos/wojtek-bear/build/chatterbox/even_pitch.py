"""Keep the energetic narrator sounding like one person: shift each narrator line's median pitch into
[172, 184] Hz (rubberband, formants preserved, timing untouched), and shorten any inner pause over 0.3 s (0.55 s after a full stop).
Rebuilds word times + mouth envelope for changed lines. Usage: python3 even_pitch.py build_dir"""
import sys, json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
B = Path(sys.argv[1]); VO = B / 'audio' / 'vo'
src = json.loads((B / 'lines.src.json').read_text()); L = json.loads((VO / 'lines.json').read_text())
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
def f0(x, sr):
    n, h = int(0.04*sr), int(0.01*sr); out = []
    for s in range(0, len(x)-n, h):
        fr = x[s:s+n]*np.hanning(n)
        if np.sqrt(np.mean(fr**2)) < 0.03: continue
        ac = np.correlate(fr, fr, 'full')[n-1:]; lo, hi = int(sr/400), int(sr/60); k = lo + np.argmax(ac[lo:hi])
        if ac[k] > 0.3*ac[0]: out.append(sr/k)
    return np.median(out)
for k, (voice, text, opt) in src.items():
    if voice != 'storyteller_c': continue
    f = VO / f'{k}.wav'; y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1)
    med = f0(y/np.abs(y).max()*0.5, sr); target = min(184, max(172, med)); changed = False
    if abs(target - med) > 2:
        tmp = f.with_suffix('.tmp.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-filter:a', f'rubberband=pitch={target/med:.4f}:formant=preserved', str(tmp)], check=True)
        tmp.replace(f); y, sr = sf.read(f); changed = True
    # long inner pauses: cut the middle of any silence over 0.3 s between words (keep 0.26 s)
    for a, b in reversed([(w[2], n[1]) for w, n in zip(L[k]['words'], L[k]['words'][1:]) if n[1] - w[2] > (0.55 if w[0].endswith(('.', '!', '?')) else 0.3) and '...' not in text]):
        cut = (b - a) - 0.26; mid = (a + b) / 2
        i0, i1 = int((mid - cut/2)*sr), int((mid + cut/2)*sr); fade = int(0.01*sr)
        y = np.concatenate([y[:i0], y[i1:]]); changed = True
    if changed:
        sf.write(f, y, sr)
        a16 = np.interp(np.arange(0, len(y), sr/16000), np.arange(len(y)), y).astype(np.float32)
        segs, _ = asr.transcribe(a16, word_timestamps=True, language='en', beam_size=5)
        hop = sr // 60; rms = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')[::hop])
        L[k].update(duration=round(len(y)/sr, 3), words=[[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words],
                    env=[round(float(e), 2) for e in np.clip(rms/max(1e-9, np.percentile(rms, 95)), 0, 1)])
    print(k, f'{med:.0f} -> {target:.0f} Hz', 'changed' if changed else '')
(VO / 'lines.json').write_text(json.dumps(L, indent=1))
