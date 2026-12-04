"""Energy metrics for takes: pace (words/s), pitch median + range (semitones), pitch movement, loudness range,
ASR word check. Usage: python3 energy_score.py build_dir wav..."""
import sys, re, json
import numpy as np, soundfile as sf
from pathlib import Path
from faster_whisper import WhisperModel
B = Path(sys.argv[1]); src = json.loads((B / 'lines.src.json').read_text())
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
def f0(x, sr):
    n, h = int(0.04*sr), int(0.01*sr); out=[]
    for s in range(0, len(x)-n, h):
        fr = x[s:s+n]*np.hanning(n)
        if np.sqrt(np.mean(fr**2)) < 0.03: out.append(np.nan); continue
        ac = np.correlate(fr, fr, 'full')[n-1:]; lo, hi = int(sr/400), int(sr/60); k = lo + np.argmax(ac[lo:hi])
        out.append(sr/k if ac[k] > 0.3*ac[0] else np.nan)
    return np.array(out)
def words(t): return [w for w in re.sub(r"[^a-z0-9 ]", " ", t.lower().replace('two', '2').replace('ii','2')).split()]
for f in sys.argv[2:]:
    key = Path(f).name.split('_')[0]
    y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1); y = y/np.abs(y).max()*0.5
    a16 = np.interp(np.arange(0, len(y), sr/16000), np.arange(len(y)), y).astype(np.float32)
    segs, _ = asr.transcribe(a16, word_timestamps=True, language='en', beam_size=5)
    ws = [w for s in segs for w in s.words]
    want = words(src[key][2].get('say', src[key][1])); got = words(' '.join(w.word for w in ws))
    p = f0(y, sr); v = p[~np.isnan(p)]
    rng = 12*np.log2(np.percentile(v,90)/np.percentile(v,10))
    st = 12*np.log2(v/np.median(v)); move = np.mean(np.abs(np.diff(st)))  # semitone movement per 10 ms
    hop = sr//100; rms = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')[::hop]); rv = rms[rms > 0.02]
    ldr = 20*np.log10(np.percentile(rv, 95)/np.percentile(rv, 20))
    speech = ws[-1].end - ws[0].start if ws else 1
    print(f"{Path(f).name:28s} {'OK ' if got == want else 'BAD'} {len(y)/sr:5.2f}s {len(ws)/speech:4.2f}w/s pitch {np.median(v):4.0f}Hz range {rng:4.1f}st move {move:4.2f} loud {ldr:4.1f}dB")
