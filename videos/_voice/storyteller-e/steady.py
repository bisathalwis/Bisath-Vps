"""Steadiness report per take: crackle (HF bursts in voiced speech), cracks (pitch jumps > 4 st between
neighbouring voiced frames), fry (irregular periods), clipping, and timbre (spectral centroid + tilt).
Usage: python3 steady.py wav..."""
import sys, numpy as np, soundfile as sf
from pathlib import Path
def frames(y, sr, win=0.025, hop=0.01):
    n, h = int(win*sr), int(hop*sr)
    idx = np.arange(0, len(y)-n, h)
    return np.stack([y[i:i+n]*np.hanning(n) for i in idx]), n
def pitch(fr, sr):
    ac = np.correlate(fr, fr, 'full')[len(fr)-1:]; lo, hi = int(sr/400), int(sr/70)
    k = lo + np.argmax(ac[lo:hi]); return (sr/k, ac[k]/ac[0]) if ac[0] > 0 else (0, 0)
print(f"{'take':30s} crackle cracks  fry%  clip  centroid  tilt")
for f in sys.argv[1:]:
    y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1)
    clip = int(np.sum(np.abs(y) > 0.995))
    y = y/np.abs(y).max()*0.5
    F, n = frames(y, sr)
    spec = np.abs(np.fft.rfft(F, axis=1)); fq = np.fft.rfftfreq(n, 1/sr)
    rms = np.sqrt(np.mean(F**2, 1)); voiced = rms > 0.03
    hf = spec[:, fq > 5000].sum(1)/(spec.sum(1)+1e-9)
    # crackle: HF ratio spikes well above the local median while voiced
    med = np.array([np.median(hf[max(0, i-15):i+15]) for i in range(len(hf))])
    crackle = int(np.sum(voiced & (hf > med*2.2) & (hf > 0.12)))
    P = np.array([pitch(F[i], sr) if voiced[i] else (0, 0) for i in range(len(F))])
    p, conf = P[:, 0], P[:, 1]
    ok = voiced & (conf > 0.5)
    st = 12*np.log2(np.where(ok, p, 1)/np.median(p[ok]))
    cracks = int(np.sum(ok[1:] & ok[:-1] & (np.abs(np.diff(st)) > 4)))
    fry = 100*np.mean(voiced & (conf < 0.35))/max(1e-9, np.mean(voiced))
    cen = np.sum(spec*fq, 1)/(spec.sum(1)+1e-9); cen = np.median(cen[voiced])
    lo_e = spec[:, (fq > 100) & (fq < 1000)].sum(1); hi_e = spec[:, (fq > 2000) & (fq < 5000)].sum(1)
    tilt = 10*np.log10(np.median(hi_e[voiced]/(lo_e[voiced]+1e-9)))
    print(f"{Path(f).name:30s} {crackle:5d} {cracks:6d} {fry:5.1f} {clip:5d} {cen:8.0f} {tilt:5.1f}")
