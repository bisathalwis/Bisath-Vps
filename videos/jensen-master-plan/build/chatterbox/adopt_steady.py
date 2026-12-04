"""Pick and adopt STEADY energetic narrator takes (house voice "Storyteller E").
Per line, a take must: say every word, fit its slot (rubberband tempo <= 1.18), never clip.
Score = expressiveness (pitch movement x range) / instability (voice cracks, crackle), times a tone match
(spectral centroid + pitch close to the whole narration's), / tempo^4.
Processing: ONE rubberband pass (tempo + at most +-1 semitone pitch nudge, formants preserved, laminar phase,
quality pitch), then every line levelled to the same speech loudness (RMS 0.1, never hotter: a hot level + limiter IS crackle) with a soft look-ahead limiter at -1 dBFS for rare peaks.
Usage: python3 adopt_steady.py build_dir takes_dir tag [--dry] [--target seconds  (new video: pauses capped at 0.3 s, one pace for all lines, max 1.15x)] [--pitch Hz  (default 180)]"""
import sys, re, json, glob, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
B, T, TAG = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]; DRY = '--dry' in sys.argv
VO = B / 'audio' / 'vo'; src = json.loads((B / 'lines.src.json').read_text())
L = json.loads((VO / 'lines.json').read_text()) if (VO / 'lines.json').exists() else {}
EVP = B / 'events.json'; NEW = not EVP.exists()
PAUSE = 0.3 if NEW and '--target' in sys.argv else 0.48   # longest inner pause kept (a new video with a length goal: tight, punchy)   # a new video: no camera timing yet, so no slots (tempo 1.0)
ev = json.loads(EVP.read_text()) if not NEW else {'vo': {k: float(i) for i, k in enumerate(src)}, 'scene_end': 1e9}
starts = ev['vo']; order = sorted(starts, key=starts.get)
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
ALIAS = {'voitek': 'wojtek', 'voytek': 'wojtek', 'vojtek': 'wojtek', 'voitec': 'wojtek', 'boytek': 'wojtek', 'voightech': 'wojtek', 'voightec': 'wojtek', 'voytec': 'wojtek', 'voitech': 'wojtek', 'voytech': 'wojtek', 'wojciech': 'wojtek', 'edinburra': 'edinburgh', 'two': '2', 'ii': '2'}
if (B / 'aliases.json').exists(): ALIAS.update(json.loads((B / 'aliases.json').read_text()))  # per-video name variants heard by speech-to-text
def norm(t): return [ALIAS.get(w, w) for w in re.sub(r"[^a-z0-9 ]", " ", t.lower().replace('-', ' ')).split()]

def analyse(y, sr):
    clip = int(np.sum(np.abs(y) > 0.995)); y = y/np.abs(y).max()*0.5
    n, h = int(0.025*sr), int(0.01*sr); F = np.stack([y[i:i+n]*np.hanning(n) for i in range(0, len(y)-n, h)])
    spec = np.abs(np.fft.rfft(F, axis=1)); fq = np.fft.rfftfreq(n, 1/sr)
    rms = np.sqrt(np.mean(F**2, 1)); voiced = rms > 0.03
    hf = spec[:, fq > 5000].sum(1)/(spec.sum(1)+1e-9)
    med = np.array([np.median(hf[max(0, i-15):i+15]) for i in range(len(hf))])
    crackle = int(np.sum(voiced & (hf > med*2.2) & (hf > 0.12)))
    p = np.zeros(len(F)); conf = np.zeros(len(F)); lo, hi = int(sr/400), int(sr/70)
    for i in np.where(voiced)[0]:
        ac = np.correlate(F[i], F[i], 'full')[n-1:]; k = lo + np.argmax(ac[lo:hi]); p[i], conf[i] = sr/k, ac[k]/ac[0]
    ok = voiced & (conf > 0.5); med_p = np.median(p[ok]); st = 12*np.log2(np.where(ok, p, med_p)/med_p)
    cracks = int(np.sum(ok[1:] & ok[:-1] & (np.abs(np.diff(st)) > 4)))
    v = p[ok]; rng = 12*np.log2(np.percentile(v, 90)/np.percentile(v, 10))
    d = np.abs(np.diff(st))[ok[1:] & ok[:-1]]; move = np.mean(d[d <= 2])  # real intonation only: cracks don't count as expression
    cen = np.median((np.sum(spec*fq, 1)/(spec.sum(1)+1e-9))[voiced])
    q = rms < 0.025*np.max(np.abs(y))/0.5*0.5; runs, i = [], 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if i > 0 and j < len(q): runs.append((j - i)*0.01)
            i = j
        else: i += 1
    excess = sum(max(0.0, r - PAUSE) for r in runs)
    return dict(clip=clip, crackle=crackle, cracks=cracks, pitch=med_p, rng=rng, move=move, cen=cen, excess=excess)

def transcribe(y, sr):
    a16 = np.interp(np.arange(0, len(y), sr/16000), np.arange(len(y)), y).astype(np.float32)
    segs, _ = asr.transcribe(a16, word_timestamps=True, language='en', beam_size=5)
    return [w for s in segs for w in s.words]

def limiter(x, sr, ceil=0.89, look=0.003, rel=0.06):
    a = np.abs(x); la = int(look*sr)
    need = np.minimum(1.0, ceil/np.maximum(a, 1e-9))
    from numpy.lib.stride_tricks import sliding_window_view
    g = np.ones_like(x); cur = 1.0; r = np.exp(-1/(rel*sr))
    # look-ahead: the gain already sits at the lowest value needed over the next `la` samples
    pad = np.concatenate([need, np.ones(la)]); mins = sliding_window_view(pad, la+1).min(1)[:len(x)]
    for i in range(len(x)):
        cur = mins[i] if mins[i] < cur else 1 - (1 - cur)*r if cur < 1 else 1.0
        cur = min(cur, mins[i]); g[i] = cur
    return x*g

def script_times(text, ws):
    """timings for the SCRIPT words (what the captions show), taken from the matching heard words."""
    import difflib
    sw = text.split(); hs = [w.word.strip() for w in ws]
    key = lambda t: ''.join(norm(t))
    out = [None]*len(sw)
    for tag, a1, a2, b1, b2 in difflib.SequenceMatcher(None, [key(t) for t in sw], [key(t) for t in hs], autojunk=False).get_opcodes():
        if tag in ('equal', 'replace') and a2 - a1 == b2 - b1:
            for i in range(a2 - a1): out[a1+i] = [sw[a1+i], round(ws[b1+i].start, 3), round(ws[b1+i].end, 3)]
        elif tag == 'replace' and b2 > b1:
            t0, t1 = ws[b1].start, ws[b2-1].end
            for i in range(a2 - a1): out[a1+i] = [sw[a1+i], round(t0 + (t1-t0)*i/(a2-a1), 3), round(t0 + (t1-t0)*(i+1)/(a2-a1), 3)]
    for i in range(len(out)):  # words speech-to-text missed (a quick "He"): squeeze them in before the next word
        if out[i] is None:
            nxt = next((o for o in out[i+1:] if o), None); prv = out[i-1] if i else None
            a = prv[2] if prv else 0.0; b = nxt[1] if nxt else a + 0.2
            out[i] = [sw[i], round(a, 3), round(max(a, b - 0.01), 3)]
    return out

def env_trim(y, sr):
    """trim on a 10 ms loudness envelope (-40 dB of the peak, 3 loud frames in a row): rubberband leaves an isolated
    blip at the very end of the padding, which a sample threshold would keep (an audible tick + dead air)."""
    h10 = int(0.01*sr); E = np.sqrt((y[:len(y)//h10*h10].reshape(-1, h10)**2).mean(1)); loud = E > 0.01*E.max()
    run = np.convolve(loud.astype(int), np.ones(3, int), 'same') >= 3; idx = np.where(run)[0]
    return y[max(0, (idx[0] - 1)*h10 - int(0.02*sr)): min(len(y), (idx[-1] + 2)*h10 + int(0.06*sr))]

def cap_silences(y, sr, cap=0.48, keep=0.42):
    """no inner silence longer than `cap` s (cut to `keep`, short crossfade)."""
    h = int(0.01*sr); fr = y[:len(y)//h*h].reshape(-1, h); q = np.sqrt((fr**2).mean(1)) < np.abs(y).max()*0.025
    runs, i = [], 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if i > 0 and j < len(q) and (j - i)*0.01 > cap: runs.append((i*h, j*h))
            i = j
        else: i += 1
    xf = int(0.01*sr)
    for a, b in reversed(runs):
        cut = (b - a) - int(keep*sr); m = a + (b - a - cut)//2
        tail = y[m+cut:]; fade = np.linspace(0, 1, xf)
        y = np.concatenate([y[:m], y[m:m+xf]*(1-fade) + tail[:xf]*fade, tail[xf:]])
    return y

def trim_tail(y, sr, text, ws):
    """Chatterbox sometimes murmurs after the last word ('you. you'): cut 0.12 s after the last script word."""
    n = len(text.split())
    if len(ws) > n and norm(' '.join(w.word for w in ws[:n])) == norm(text):
        end = int((ws[n-1].end + 0.12)*sr); y = y[:end].copy(); f = int(0.04*sr); y[-f:] *= np.linspace(1, 0, f)
    return y

narr = [k for k in order if glob.glob(str(T / f'{k}_{TAG}*.wav'))]   # narrator AND character lines that have takes
is_n = lambda k: src[k][0] == 'storyteller_c'
cands = {}
for k in narr:
    i = order.index(k); slot = 1e9 if NEW else (starts[order[i+1]] if i + 1 < len(order) else ev['scene_end']) - starts[k] - 0.12
    for f in sorted(glob.glob(str(T / f'{k}_{TAG}*.wav'))):
        y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1)
        ws = transcribe(y, sr); a = analyse(y, sr)  # ok also needs a first word >= 0.1 s: a swallowed 'So' (60 ms) reads as missing
        a.update(f=f, ok=''.join(norm(' '.join(w.word for w in ws))) == ''.join(norm(src[k][1])) and bool(ws) and ws[0].end - ws[0].start >= 0.1, dur=len(y)/sr, tempo=max(1.0, len(y)/sr/slot), slot=slot)
        cands.setdefault(k, []).append(a)
allc = [c for k, v in cands.items() if is_n(k) for c in v if c['ok'] and c['clip'] == 0]
TARGET = float(sys.argv[sys.argv.index('--target') + 1]) if '--target' in sys.argv else None
if NEW and TARGET:  # a new video with a length goal: ONE pace for every line (a steady voice), at most 1.15x
    nat = sum(np.median([c['dur'] - c['excess'] for c in v if c['ok']] or [c['dur'] - c['excess'] for c in v]) for v in cands.values())
    PACE = float(np.clip(nat / (TARGET - 0.17*len(cands)), 1.0, 1.15))
    print(f'natural length {nat + 0.17*len(cands):.1f} s -> one pace {PACE:.3f}x for every line (target {TARGET} s)')
    for v in cands.values():
        for c in v: c['tempo'] = PACE
CEN, PIT = np.median([c['cen'] for c in allc]), np.median([c['pitch'] for c in allc])
PIT = float(sys.argv[sys.argv.index('--pitch') + 1]) if '--pitch' in sys.argv else 180  # ONE fixed narrator pitch for every line of a video: the voice never 'changes' between lines
print(f'narration targets: centroid {CEN:.0f} Hz, pitch {PIT:.0f} Hz')
chosen = {}
for k in narr:
    best = None
    for c in cands.get(k, []):
        shift = 12*np.log2(PIT/c['pitch']) if is_n(k) else 0.0; nudge = float(np.clip(shift, -2.5, 2.5))
        good = c['ok'] and c['clip'] == 0 and c['tempo'] <= 1.18 and abs(shift) <= 3
        tone = np.exp(-3*abs(c['cen']-CEN)/CEN) * np.exp(-0.5*abs(shift - nudge)) if is_n(k) else 1.0
        score = c['move']*min(c['rng'], 11) / (1 + 0.3*c['cracks']/c['dur'] * 4 + 0.15*c['crackle']/c['dur'] * 4) * tone / c['tempo']**4
        print(f"  {Path(c['f']).name:28s} {'OK ' if c['ok'] else 'BAD'} clip {c['clip']:3d} crackle {c['crackle']:3d} cracks {c['cracks']:3d} pitch {c['pitch']:4.0f} cen {c['cen']:5.0f} tempo {c['tempo']:.3f} rng {c['rng']:4.1f} move {c['move']:.2f} score {score:5.2f}{'' if good else '  (rejected)'}")
        if good and (best is None or score > best[0]): best = (score, c, nudge)
    if not best: print(k, 'NO USABLE TAKE'); continue
    chosen[k] = best; print(k, '->', Path(best[1]['f']).name, f"tempo {best[1]['tempo']:.3f} pitch nudge {best[2]:+.2f} st")
if DRY: sys.exit()
# process: one rubberband pass, then level every line to the same speech loudness
levels = {}
for k, (_, c, nudge) in chosen.items():
    out = VO / f'{k}.wav'; tmp = VO / f'{k}.rb.wav'; pad_in = VO / f'{k}.pad.wav'
    # rubberband eats the first ~30 ms (its latency), which swallowed short first words ("So", "It"): pad 0.2 s of silence
    # on both ends first, process, then trim the silence back to a 20 ms lead
    x0, sr0 = sf.read(c['f']); x0 = x0 if x0.ndim == 1 else x0.mean(1); P = int(0.2*sr0)
    sf.write(pad_in, np.concatenate([np.zeros(P), x0, np.zeros(P)]), sr0, subtype='PCM_24')
    if c['tempo'] > 1.001 or abs(nudge) > 0.05:
        flt = f"rubberband=tempo={c['tempo']:.4f}:pitch={2**(nudge/12):.4f}:formant=preserved:phase=laminar:pitchq=quality:transients=mixed:smoothing=on"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(pad_in), '-filter:a', flt, '-c:a', 'pcm_s24le', str(tmp)], check=True)
    else:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(pad_in), '-c:a', 'pcm_s24le', str(tmp)], check=True)
    y, sr = sf.read(tmp); tmp.unlink(); pad_in.unlink(); y = y if y.ndim == 1 else y.mean(1)
    # trim on a 10 ms loudness envelope (-40 dB of the peak, needs 3 loud frames in a row): rubberband leaves an isolated
    # blip at the very end of the padding, which a sample threshold would keep (an audible tick + 0.2 s of dead air)
    y = env_trim(y, sr)
    hop = int(0.02*sr); r = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')); levels[k] = (y, sr, np.percentile(r[r > 0.2*r.max()], 60))
ref_level = np.median([lv for (_, _, lv) in levels.values()])
for k, (y, sr, lv) in levels.items():
    y = limiter(y * 0.1/lv, sr)
    y = cap_silences(y, sr, cap=PAUSE, keep=PAUSE - 0.04); y = trim_tail(y, sr, src[k][1], transcribe(y, sr))
    y = env_trim(y, sr).copy()
    f = int(0.015*sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)  # rubberband leaves a click at sample 0  # speech RMS 0.1: peaks sit near -1 dBFS, the limiter only catches rare ones (0.25 crushed every peak = crackle)
    sf.write(VO / f'{k}.wav', y, sr, subtype='PCM_24')
    ws = transcribe(y, sr)
    hop = sr // 60; rms = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')[::hop])
    L.setdefault(k, {}).update(voice=src[k][0], engine='chatterbox', mood=src[k][2].get('mood', 'neutral'), gain_db=0, text=src[k][1], duration=round(len(y)/sr, 3), words=script_times(src[k][1], ws),
                env=[round(float(e), 2) for e in np.clip(rms/max(1e-9, np.percentile(rms, 95)), 0, 1)])
L = {k: L[k] for k in src if k in L}
(VO / 'lines.json').write_text(json.dumps(L, indent=1)); print('lines.json updated')
if NEW:  # first timing for a new video: lines back to back, 0.17 s apart (the animation is then built to these times)
    t, vo = 0.0, {}
    for k in src:
        vo[k] = round(t, 2); t += L[k]['duration'] + 0.17
    EVP.write_text(json.dumps({'vo': vo, 'captioned': list(src), 'scene_end': round(t + 0.03, 2), 'loop': True}, indent=1)); print('events.json written', vo)
