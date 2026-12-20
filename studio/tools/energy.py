"""Energy meter for narrator lines (house rule: the narration must sound energetic, with emotion and reactions).
Per line: pitch range (10-90 pct, semitones), pitch movement (mean |step| in st per 10 ms, real intonation only),
loudness punch (dB between the 90th and 30th percentile of voiced 10 ms frames), pace (spoken words/s).
Usage: python tools/energy.py <wav or dir> [...]   (a dir = every *.wav in it)
Targets (house rule): the OPENING line (n0) has the highest punch, >= 6.5 dB and range >= 8 st;
every other narrator line >= 5.5 dB punch and >= 6 st range. Reads only; never changes the audio."""
import sys, glob, json
from pathlib import Path
import numpy as np, soundfile as sf

def energy(y, sr):
    y = y / max(1e-9, np.abs(y).max()) * 0.5
    n, h = int(0.025*sr), int(0.01*sr); F = np.stack([y[i:i+n]*np.hanning(n) for i in range(0, len(y)-n, h)])
    rms = np.sqrt(np.mean(F**2, 1)); voiced = rms > 0.03
    p = np.zeros(len(F)); conf = np.zeros(len(F)); lo, hi = int(sr/400), int(sr/70)
    for i in np.where(voiced)[0]:
        ac = np.correlate(F[i], F[i], 'full')[n-1:]; k = lo + np.argmax(ac[lo:hi]); p[i], conf[i] = sr/k, ac[k]/ac[0]
    ok = voiced & (conf > 0.5); v = p[ok]; med = np.median(v)
    st = 12*np.log2(np.where(ok, p, med)/med); d = np.abs(np.diff(st))[ok[1:] & ok[:-1]]
    db = 20*np.log10(rms[voiced] + 1e-9)
    return dict(pitch=float(med), rng=float(12*np.log2(np.percentile(v, 90)/np.percentile(v, 10))),
                move=float(np.mean(d[d <= 2])), punch=float(np.percentile(db, 90) - np.percentile(db, 30)), dur=len(y)/sr)

if __name__ == '__main__':
    fs = [f for a in sys.argv[1:] for f in (sorted(glob.glob(f'{a}/*.wav')) if Path(a).is_dir() else [a])]
    rows = []
    for f in fs:
        y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1); e = energy(y, sr); rows.append(e)
        print(f"{Path(f).stem:24s} pitch {e['pitch']:4.0f}  range {e['rng']:4.1f} st  move {e['move']:.2f}  punch {e['punch']:4.1f} dB  {e['dur']:.2f}s")
    if len(rows) > 1:
        m = {k: np.median([r[k] for r in rows]) for k in ('pitch', 'rng', 'move', 'punch')}
        print(f"MEDIAN pitch {m['pitch']:.0f}  range {m['rng']:.1f} st  move {m['move']:.2f}  punch {m['punch']:.1f} dB")
