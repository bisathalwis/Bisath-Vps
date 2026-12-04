"""Pick and adopt the energetic narrator takes. Per line: every word right, fits its slot (next start - start - 0.12 s,
time-stretched up to 18 % with rubberband if needed, pitch kept), pitch median <= 215 Hz; then the most expressive
(pitch movement x range). Rebuilds those lines in lines.json; events.json starts stay the same.
Usage: python3 adopt_hot.py build_dir takes_dir [--dry]"""
import sys, re, json, glob, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
B, T = Path(sys.argv[1]), Path(sys.argv[2]); DRY = '--dry' in sys.argv
VO = B / 'audio' / 'vo'; src = json.loads((B / 'lines.src.json').read_text()); L = json.loads((VO / 'lines.json').read_text())
ev = json.loads((B / 'events.json').read_text()); starts = ev['vo']; order = sorted(starts, key=starts.get)
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
def f0(x, sr):
    n, h = int(0.04*sr), int(0.01*sr); out = []
    for s in range(0, len(x)-n, h):
        fr = x[s:s+n]*np.hanning(n)
        if np.sqrt(np.mean(fr**2)) < 0.03: out.append(np.nan); continue
        ac = np.correlate(fr, fr, 'full')[n-1:]; lo, hi = int(sr/400), int(sr/60); k = lo + np.argmax(ac[lo:hi])
        out.append(sr/k if ac[k] > 0.3*ac[0] else np.nan)
    return np.array(out)
ALIAS = {'voitek': 'wojtek', 'voytek': 'wojtek', 'vojtek': 'wojtek', 'voitec': 'wojtek', 'boytek': 'wojtek', 'wojciech': 'wojtek', 'voightech': 'wojtek', 'voightec': 'wojtek', 'voytec': 'wojtek', 'voitech': 'wojtek', 'voytech': 'wojtek', 'edinburra': 'edinburgh', 'two': '2', 'ii': '2'}
def norm(t): return [ALIAS.get(w, w) for w in re.sub(r"[^a-z0-9 ]", " ", t.lower().replace('-', ' ')).split()]
def transcribe(y, sr):
    a16 = np.interp(np.arange(0, len(y), sr/16000), np.arange(len(y)), y).astype(np.float32)
    segs, _ = asr.transcribe(a16, word_timestamps=True, language='en', beam_size=5)
    return [w for s in segs for w in s.words]
for k in [k for k in order if src[k][0] == 'storyteller_c']:
    i = order.index(k); slot = (starts[order[i+1]] if i + 1 < len(order) else ev['scene_end']) - starts[k] - 0.12
    best = None
    for f in sorted(glob.glob(str(T / f'{k}_hot*.wav'))):
        y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1)
        ws = transcribe(y, sr)
        ok = norm(' '.join(w.word for w in ws)) == norm(src[k][1])
        p = f0(y/np.abs(y).max()*0.5, sr); v = p[~np.isnan(p)]; st = 12*np.log2(v/np.median(v))
        rng = 12*np.log2(np.percentile(v, 90)/np.percentile(v, 10)); move = np.mean(np.abs(np.diff(st)))
        dur = len(y)/sr; tempo = max(1.0, dur/slot)
        fits = tempo <= 1.18 and np.median(v) <= 215
        score = move*rng/tempo**4
        print(f"  {Path(f).name:26s} words {'OK' if ok else 'BAD'} dur {dur:.2f}/{slot:.2f} tempo {tempo:.3f} pitch {np.median(v):.0f} range {rng:.1f} move {move:.2f} score {score:.1f}")
        if ok and fits and (best is None or score > best[0]): best = (score, f, tempo)
    if not best: print(k, 'NO USABLE TAKE - keeping the current one'); continue
    print(k, '->', Path(best[1]).name, f'tempo {best[2]:.3f}')
    if DRY: continue
    out = VO / f'{k}.wav'
    if best[2] > 1.0:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', best[1], '-filter:a', f'rubberband=tempo={best[2]:.4f}:formant=preserved', str(out)], check=True)
    else:
        subprocess.run(['cp', best[1], str(out)], check=True)
    y, sr = sf.read(out); ws = transcribe(y, sr)
    hop = sr // 60; rms = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')[::hop]); env = np.clip(rms/max(1e-9, np.percentile(rms, 95)), 0, 1)
    L[k].update(text=src[k][1], duration=round(len(y)/sr, 3), words=[[w.word.strip(), round(w.start, 3), round(w.end, 3)] for w in ws], env=[round(float(e), 2) for e in env])
if not DRY: (VO / 'lines.json').write_text(json.dumps(L, indent=1)); print('lines.json updated')
