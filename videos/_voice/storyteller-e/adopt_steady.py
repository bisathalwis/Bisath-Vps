"""Pick and adopt NATURAL narrator takes (house voice "Storyteller E": high-energy, steady, human).

HOUSE RULE (the user, Jensen video: "It sounds robotic... do not make that mistake again ever"):
the voice is NEVER time-stretched and NEVER pitch-shifted. No rubberband, no atempo, no resampling tricks.
Stretching every line to 1.15x and shifting it up to 2.5 semitones is what made it robotic.
  * Pace comes from the script and the take, never from processing. A take that does not fit its slot is rejected
    (voice more seeds, trim words, or re-time the camera) instead of being squeezed.
  * Steady pitch comes from CHOOSING takes near the narration's natural centre (within 1.5 semitones), never from
    shifting them. Voice more seeds when a line has no take close enough.
  * The only edits allowed: trim leading/trailing silence, shorten an inner SILENCE (never speech) to 0.35 s,
    cut a murmur after the last word, one gain per line (speech RMS 0.1, never hotter), a -1 dBFS look-ahead limiter
    for rare peaks, 10 ms fades at the two ends.
Per line a take must: say every word (first word >= 0.1 s, not swallowed), never clip, fit its slot as recorded.
Score = real intonation (movement x range, cracks excluded) / (voice cracks + crackle rate) x pitch closeness x tone match x punch.

HOUSE RULE 2 (the user, hole-through-the-Earth: "lack of reactions, emotions, and not energetic... the start is not
energetic. Do not make this mistake ever again"): a FLAT TAKE IS A WRONG TAKE, exactly like a wrong word.
  * "punch" = loudness contrast inside the line (dB between the 90th and 30th percentile of voiced 10 ms frames).
    Every approved energetic Storyteller E line has 5.9 dB or more; the flat F3 read that was rejected had 3.3-4.8.
  * A narrator take needs punch >= 5.5 dB and pitch range >= 6 st. The OPENING line (the hook) needs >= 6.5 dB and
    >= 8 st: the first second must be the most energetic of the video. No take passing -> voice more seeds or
    raise exaggeration; never ship a flat line.
  * The reference clip sets the delivery: a calm reference makes a calm narrator. Check it with energy.py first.
Usage: python3 adopt_steady.py build_dir takes_dir tag [--dry] [--pitch Hz (default: the takes' natural median)]
A new video (no events.json yet) gets events.json written from the natural line lengths, 0.17 s apart."""
import sys, re, json, glob
from pathlib import Path
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
B, T, TAG = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]; DRY = '--dry' in sys.argv; EXT = '--external' in sys.argv   # user-supplied voice: report failed checks, keep the take
VO = B / 'audio' / 'vo'; src = json.loads((B / 'lines.src.json').read_text())
L = json.loads((VO / 'lines.json').read_text()) if (VO / 'lines.json').exists() else {}
EVP = B / 'events.json'; NEW = not EVP.exists()
ev = json.loads(EVP.read_text()) if not NEW else {'vo': {k: float(i) for i, k in enumerate(src)}, 'scene_end': 1e9}
starts = ev['vo']; order = sorted(starts, key=starts.get)
asr = WhisperModel("base.en", device="cpu", compute_type="int8")
ALIAS = {'voitek': 'wojtek', 'voytek': 'wojtek', 'vojtek': 'wojtek', 'voitec': 'wojtek', 'boytek': 'wojtek', 'voightech': 'wojtek', 'voightec': 'wojtek', 'voytec': 'wojtek', 'voitech': 'wojtek', 'voytech': 'wojtek', 'wojciech': 'wojtek', 'edinburra': 'edinburgh', 'two': '2', 'ii': '2'}
if (B / 'aliases.json').exists(): ALIAS.update(json.loads((B / 'aliases.json').read_text()))  # per-video name variants heard by speech-to-text
def norm(t): return [ALIAS.get(w, w) for w in re.sub(r"[^a-z0-9 ]", " ", t.lower().replace('-', ' ').replace('%', ' percent')).split()]  # "0.2%" = "0.2 percent"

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
    db = 20*np.log10(rms[voiced] + 1e-9); punch = np.percentile(db, 90) - np.percentile(db, 30)   # loudness contrast = energy
    return dict(clip=clip, crackle=crackle, cracks=cracks, pitch=med_p, rng=rng, move=move, cen=cen, punch=punch)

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
    """trim leading/trailing silence on a 10 ms loudness envelope (-40 dB of the peak, 3 loud frames in a row),
    so an isolated blip is never kept as the 'end' of a line."""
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
    if len(ws) > n and ''.join(norm(' '.join(w.word for w in ws[:n]))) == ''.join(norm(text)):
        end = int((ws[n-1].end + 0.12)*sr); y = y[:end].copy(); f = int(0.04*sr); y[-f:] *= np.linspace(1, 0, f)
    return y


keys = [k for k in order if glob.glob(str(T / f'{k}_{TAG}*.wav'))]   # narrator AND character lines that have takes
is_n = lambda k: src[k][0] == 'storyteller_c'
cands = {}
for k in keys:
    i = order.index(k); slot = 1e9 if NEW else (starts[order[i+1]] if i + 1 < len(order) else ev['scene_end']) - starts[k] - 0.12
    for f in sorted(glob.glob(str(T / f'{k}_{TAG}*.wav'))):
        y, sr = sf.read(f); y = y if y.ndim == 1 else y.mean(1)
        ws = transcribe(y, sr); a = analyse(y, sr)
        heard = ''.join(norm(' '.join(w.word for w in ws)))
        # right words = the caption ("$5 million", "1993") OR the spoken text ("five million dollar") exactly; no alias may
        # map a word to nothing, or a dropped word ("five million lifeline") would pass
        words_ok = heard in (''.join(norm(src[k][1])), ''.join(norm(src[k][2].get('say', src[k][1]))))
        first_ok = bool(ws) and ws[0].end - ws[0].start >= 0.1          # a swallowed 'So' (60 ms) reads as missing
        if not (words_ok and first_ok): print(f'  heard {Path(f).name}: {heard!r} first={first_ok}', file=sys.stderr)
        a.update(f=f, ok=words_ok and first_ok, dur=len(y)/sr, slot=slot)
        cands.setdefault(k, []).append(a)
nar = [c for k, v in cands.items() if is_n(k) for c in v if c['ok'] and c['clip'] == 0]
CEN = np.median([c['cen'] for c in nar])
PIT = float(sys.argv[sys.argv.index('--pitch') + 1]) if '--pitch' in sys.argv else float(np.median([c['pitch'] for c in nar]))
print(f'narrator centre: pitch {PIT:.0f} Hz (takes are CHOSEN near it, never shifted), centroid {CEN:.0f} Hz')
MED = {k: float(np.median([c['dur'] for c in v])) for k, v in cands.items()}
chosen, need_more = {}, []
for k in keys:
    best = None
    for c in cands[k]:
        dist = abs(12*np.log2(c['pitch']/PIT)) if is_n(k) else 0.0
        fits = c['dur'] - 0.1 <= c['slot']                      # trimmed silence buys ~0.1 s at most; never squeeze speech
        hook = k == order[0]                                    # the opening line must hit hardest
        lively = not is_n(k) or (c['punch'] >= (6.5 if hook else 5.5) and c['rng'] >= (8 if hook else 6))
        good = c['ok'] and c['clip'] == 0 and fits and dist <= 1.5 and lively
        tone = np.exp(-3*abs(c['cen']-CEN)/CEN) * np.exp(-1.2*dist) if is_n(k) else 1.0
        score = c['move']*min(c['rng'], 11) / (1 + 1.2*c['cracks']/c['dur'] + 0.6*c['crackle']/c['dur']) * tone * (MED[k]/c['dur'])**2 * (min(c['punch'], 9)/6)**2   # prefer the brisker, punchier read
        why = '' if good else '  (rejected: ' + ', '.join(x for x, bad in [('words', not c['ok']), ('clip', c['clip'] > 0), ('too long for slot', not fits), (f'pitch {dist:.1f} st off', dist > 1.5), (f"FLAT: punch {c['punch']:.1f} dB, range {c['rng']:.1f} st", not lively)] if bad) + ')'
        print(f"  {Path(c['f']).name:28s} clip {c['clip']:3d} crackle {c['crackle']:3d} cracks {c['cracks']:3d} pitch {c['pitch']:4.0f} cen {c['cen']:5.0f} dur {c['dur']:5.2f} punch {c['punch']:4.1f} rng {c['rng']:4.1f} move {c['move']:.2f} score {score:5.2f}{why}")
        if good and (best is None or score > best[0]): best = (score, c)
    if not best and EXT and cands[k]:   # a voice the user brought (e.g. made elsewhere): one take per line, report and keep it
        c = max(cands[k], key=lambda c: c['ok']); best = (0, c); print(k, 'EXTERNAL TAKE KEPT despite the checks above (the user decides)')
    if not best: print(k, 'NO NATURAL TAKE: voice more seeds for this line'); need_more.append(k); continue
    chosen[k] = best; print(k, '->', Path(best[1]['f']).name, f"{best[1]['dur']:.2f} s, pitch {best[1]['pitch']:.0f} Hz")
total = sum(c['dur'] for _, c in chosen.values()) + 0.17*len(chosen)
print(f'natural length of the chosen takes: about {total:.1f} s' + (f'; lines still needing takes: {",".join(need_more)}' if need_more else ''))
if DRY or need_more: sys.exit(1 if need_more else 0)
for k, (_, c) in chosen.items():
    y, sr = sf.read(c['f']); y = y if y.ndim == 1 else y.mean(1)
    y = env_trim(y, sr)
    y = cap_silences(y, sr, cap=0.35, keep=0.3)               # silence only, never speech
    y = trim_tail(y, sr, src[k][1], transcribe(y, sr))
    hop = int(0.02*sr); r = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same'))
    y = limiter(y * 0.1/np.percentile(r[r > 0.2*r.max()], 60), sr).copy()   # one gain + safety limiter
    f = int(0.01*sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    sf.write(VO / f'{k}.wav', y, sr, subtype='PCM_24')
    ws = transcribe(y, sr)
    hop = sr // 60; rms = np.sqrt(np.convolve(y**2, np.ones(hop)/hop, 'same')[::hop])
    L.setdefault(k, {}).update(voice=src[k][0], engine='chatterbox', mood=src[k][2].get('mood', 'neutral'), gain_db=0, text=src[k][1],
                               duration=round(len(y)/sr, 3), words=script_times(src[k][1], ws),
                               env=[round(float(e), 2) for e in np.clip(rms/max(1e-9, np.percentile(rms, 95)), 0, 1)])
L = {k: L[k] for k in src if k in L}
(VO / 'lines.json').write_text(json.dumps(L, indent=1)); print('lines.json updated')
if NEW:  # first timing for a new video: natural lines back to back, 0.17 s apart (the animation is built to these times)
    t, vo = 0.0, {}
    for k in src:
        vo[k] = round(t, 2); t += L[k]['duration'] + 0.17
    EVP.write_text(json.dumps({'vo': vo, 'captioned': list(src), 'scene_end': round(t + 0.03, 2), 'loop': True}, indent=1)); print('events.json written', vo)
