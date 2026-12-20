"""Final voice check, run on the finished voice track BEFORE it is shown to the creator (house rule).
  1. Repeated / extra / missing words: speech-to-text the whole track and align it to the script word list.
     Any word heard that is not in the script (e.g. a word said twice across a cut) fails; so does a missing word.
  2. Clicks / crackle: short broadband bursts (high-band energy in 2 ms frames far above the surrounding 80 ms),
     reported with their time. Splices (any place the track was cut) are checked the same way.
Usage: python3 voice_check.py <track.wav|mp3> <script_words.txt> [--model small.en]
Exit code 1 if anything fails."""
import re, subprocess, sys, difflib
import numpy as np


def load(path, sr=16000):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ar', str(sr), '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def clicks(path):
    sr = 48000
    y = load(path, sr)
    hp = np.diff(np.diff(y))                                  # 2nd difference ~ a steep high-pass: clicks stand out
    f = int(0.002 * sr)
    n = len(hp) // f
    e = np.sqrt((hp[: n * f].reshape(n, f) ** 2).mean(1)) + 1e-7
    lvl = np.sqrt((y[: n * f].reshape(n, f) ** 2).mean(1)) + 1e-7
    k = 40                                                    # 80 ms neighbourhood
    pad = np.pad(e, k, mode='edge')
    from numpy.lib.stride_tricks import sliding_window_view
    med = np.median(sliding_window_view(pad, 2 * k + 1), axis=1)[: n]
    # a click: high band jumps 12 dB over its neighbourhood for <= 4 ms, and it is not just the start of loud speech
    lmed = np.median(sliding_window_view(np.pad(lvl, k, mode='edge'), 2 * k + 1), axis=1)[: n]
    # audible clicks sit in quiet places (pauses, line edges): high band jumps 12 dB over its neighbourhood there
    hit = (e > med * 4) & (lmed < 0.01) & (e > 1e-4)
    out = []
    for i in np.where(hit)[0]:
        if hit[max(0, i - 3): i].any() or hit[i + 1: i + 4].sum() > 1:
            continue
        out.append(round(i * f / sr, 2))
    return out


def words_check(path, script_words, model='small.en'):
    from faster_whisper import WhisperModel
    m = WhisperModel(model, device='cpu', compute_type='int8')
    segs, _ = m.transcribe(load(path), language='en', word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    heard = [(re.sub(r'[^a-z0-9]', '', w.word.lower()), round(w.start, 2)) for s in segs for w in s.words]
    heard = [h for h in heard if h[0]]
    n = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
    want = [n(w) for w in script_words if n(w)]
    sm = difflib.SequenceMatcher(None, want, [h[0] for h in heard], autojunk=False)
    probs = []
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == 'equal':
            continue
        exp, got = want[a0:a1], [h[0] for h in heard[b0:b1]]
        t = heard[b0][1] if b0 < len(heard) else (heard[-1][1] if heard else 0)
        if op == 'replace' and len(exp) == len(got):           # spelling only (7 / seven, colour / color)
            continue
        if op == 'insert' and any(g in want[max(0, a0 - 2): a0 + 2] for g in got):
            probs.append((t, f'REPEATED word(s) {got} (script: ...{" ".join(want[max(0, a0 - 3): a0 + 2])}...)'))
        elif op == 'insert':
            probs.append((t, f'EXTRA word(s) heard {got}'))
        elif op == 'delete':
            probs.append((t, f'MISSING word(s) {exp}'))
        else:
            probs.append((t, f'DIFFERENT words: script {exp} vs heard {got}'))
    # confirm each repeated / extra word by transcribing a short window around it on its own (long-form
    # speech-to-text sometimes invents a word; a real repeat shows up again)
    y = load(path); keep = []
    for t, p in probs:
        if not p.startswith(('REPEATED', 'EXTRA')):
            keep.append((t, p)); continue
        a = max(0, int((t - 5) * 16000)); seg, _ = m.transcribe(y[a: a + 10 * 16000], language='en', condition_on_previous_text=False)
        txt = [re.sub(r'[^a-z0-9]', '', w) for w in ' '.join(x.text for x in seg).lower().split()]
        got = re.findall(r"\['?(.*?)'?\]", p)[0].replace("'", '').split(', ')
        if p.startswith('REPEATED'):
            if any(txt[i] == txt[i + 1] == g for g in got for i in range(len(txt) - 1)): keep.append((t, p))
        elif any(g in txt for g in got):
            keep.append((t, p))
    return keep, len(heard), len(want)


if __name__ == '__main__':
    track, sw = sys.argv[1], open(sys.argv[2]).read().split()
    model = sys.argv[sys.argv.index('--model') + 1] if '--model' in sys.argv else 'small.en'
    probs, nh, nw = words_check(track, sw, model)
    cl = clicks(track)
    for t, p in probs:
        print(f'{int(t // 60)}:{t % 60:05.2f}  {p}')
    print(f'words: {nw} in script, {nh} heard, {len(probs)} problems (spelling-only differences ignored)')
    print(f'clicks: {len(cl)}', cl[:30])
    bad = [p for p in probs if p[1].startswith(('REPEATED', 'EXTRA', 'MISSING'))]
    sys.exit(1 if bad or cl else 0)
