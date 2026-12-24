"""Stage 2: turn your AI Studio take (Gemini TTS, voice Rasalgethi; one take) into the script lines of episode 27\n(beach-eats-me), with the dead air cut out. Lines come straight from the voice blocks in ../script.md.

House rule: the voice is never pitch-shifted, and its speed is NOT changed (stretch only when the creator asks).
  - finds each line in the take from the speech-to-text word times (audio/vo/whisper_words.json);
  - cuts the silent middle out of long pauses, only where the audio really is silent (energy below -36 dB of the
    take's loud speech; blips under 30 ms don't count), with 6 ms fades at every splice so there are no clicks:
      pause after a full stop / ? / !   -> at most 0.24 s
      any other pause inside a line      -> at most 0.20 s
      comic beats keep more (PAUSE)
  - trims each line to its speech (+0.02 s before, +0.08 s after), one gain per line, a -1 dBFS safety limiter;
  - places the lines back to back (events.json), with a short beat between lines;
  - writes lines.json (word times for the captions, mouth envelope at 60 fps) and ../voice/full.mp3 to listen to.
Usage: python3 split_voice.py
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
SRC = HERE.parent / "voice" / "aistudio-original.wav"

import re as _re
_SCRIPT = (HERE.parent / "voice-script.md").read_text()
_PARTS = _re.findall(r"## Part \d\n\n(.*?)(?=\n## Part|\Z)", _SCRIPT, _re.S)
LINES = {}
for _p in _PARTS:
    for _l in _p.strip().split("\n"):
        if _l.strip(): LINES[f"n{len(LINES)}"] = _l.strip()
CHAPTER = {k for k, v in LINES.items() if v.startswith(("Plus ", "Rewind", "Wait."))}          # each "Plus ..." line = a fast-forward press
STARTS = {}                                                                # filled from the aligned word times below
HEAD = {}
# the beat between one line's file and the next (each file already has 0.02 s before and 0.08 s after its speech)
BEAT = {}
TAIL = 1.35                      # after the last line, then the video loops
DROP = set()                    # nothing cut: every scripted line is kept
# comic and dramatic beats keep a longer pause than the default caps: (line, word before the pause) -> max pause (s)
PAUSE = {("n2", "stops."): 0.75, ("n3", "weight."): 0.30, ("n5", "Wait."): 0.42, ("n10", "me."): 0.34, ("n11", "Fine."): 0.60,
         ("n12", "fighting."): 0.55, ("n13", "wiggle."): 0.62, ("n14", "leg."): 0.62}
# beats between lines, set by the story: room for each fish, the storm, and the long silence after the whistle
STORY = {"In the movies": 0.30, "But it stops": 0.85, "Size": 0.50, "Great": 0.55, "Wait": 0.55, "You'd": 0.45, "So what's": 0.50, "I kicked": 0.40,
         "Then it": 0.40, "The beach can't": 0.50, "Fine": 0.50, "So I stop": 0.45, "And I wiggle": 0.55, "One leg": 0.60, "One shoe": 0.75, "Should": 0.55}


# one steady speaking rate for every line (syllables per second of speech); stretch limits so nothing sounds robotic
RATE, FMIN, FMAX = 5.0, 1.0, 1.0   # FMIN = FMAX = 1: speed is never changed for this episode (measured only)
FCAP = {}
NUMW = {}
RB = ("rubberband=tempo={f:.4f}:pitch=1:transients=crisp:detector=compound:phase=laminar:window=standard:"
      "smoothing=off:formant=preserved:pitchq=quality")


def syllables(text):
    import re
    n = 0
    for w in text.split():
        w = re.sub(r"[^a-z']", "", NUMW.get(w.strip(".,!?:…"), w).lower())
        if not w:
            continue
        k = len(re.findall(r"[aeiouy]+", w))
        if w.endswith("e") and not w.endswith(("le", "ee")) and k > 1:
            k -= 1
        if w.endswith("es") and k > 1 and not w.endswith(("ses", "zes", "ches")):
            k -= 1
        n += max(1, k)
    return n


def speech_time(y, sr):
    """seconds of actual speech: 10 ms frames above -30 dB of the line level; gaps under 0.15 s count as speech"""
    hop = int(0.01 * sr)
    n = len(y) // hop
    on = np.sqrt((y[: n * hop].reshape(n, hop) ** 2).mean(1)) > 0.12 * 10 ** (-30 / 20)
    idx = np.where(on)[0]
    v = np.zeros(n, bool)
    for a, b in zip(idx[:-1], idx[1:]):
        v[a] = True
        if b - a <= 15:
            v[a:b] = True
    if len(idx):
        v[idx[-1]] = True
    return v.sum() * 0.01


def stretch(y, sr, f):
    """tempo x f with the pitch and formants kept (ffmpeg rubberband); a 50 ms pad each side keeps the edges clean"""
    if abs(f - 1) < 0.02:
        return y
    pad = int(0.05 * sr)
    a, b = HERE / "audio" / "_in.wav", HERE / "audio" / "_out.wav"
    sf.write(str(a), np.concatenate([np.zeros(pad), y, np.zeros(pad)]), sr, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(a), "-af", RB.format(f=f), "-ar", str(sr),
                    "-c:a", "pcm_f32le", str(b)], check=True)
    z, _ = sf.read(str(b))
    a.unlink(); b.unlink()
    p2 = int(round(pad / f))
    return z[p2: p2 + int(round(len(y) / f))]


# caption times read off the audio where speech-to-text bunched two words onto one instant (times in the cut line)
WORD_AT = {}
# the hook is the most energetic part: it sits a little louder than the other lines (gain only)
LOUD = {"n0": 1.0}


def fix_words(W):
    """speech-to-text tokens -> one token per script word; times speech-to-text bunched are read off the audio level"""
    AT = {}
    out = []
    for w in W:
        if w[0] in ("ha", "ha,", "Ah,", "Ha!"):                       # your laugh and your sigh stay in the audio, not in the captions
            continue
        for (tok, t0), (a, b) in AT.items():
            if w[0] == tok and abs(w[1] - t0) < 0.03:
                w = [tok, a, b]
        out.append(list(w))
    return out


# clean-up only (no pitch or speed change): repair the small pops/crackles in the take itself (conservative de-click)
CLEAN = HERE / "audio" / "_clean.wav"
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(SRC), "-af", "adeclick=t=10", "-c:a", "pcm_f32le", str(CLEAN)], check=True)
x, sr = sf.read(str(CLEAN))
if x.ndim > 1:
    x = x.mean(axis=1)
hop = int(0.005 * sr)
fr = np.sqrt(np.convolve(x ** 2, np.ones(hop * 2) / (hop * 2), "same"))[::hop]
loud = np.percentile(fr[fr > 1e-4], 95)
silent = fr < loud * 10 ** (-36 / 20)
# breaths inside a comic pause count as part of the pause, so the cap trims them with it (times in the take)
BREATHS = []
for b0, b1 in BREATHS:
    silent[int(b0 * sr / hop): int(b1 * sr / hop)] = True
W = fix_words(json.loads((VO / "whisper_words.json").read_text()))
import difflib
def _n(w): return _re.sub(r"[^a-z0-9]", "", w.lower())
SW = [(k, w) for k, v in LINES.items() for w in v.split()]
_a, _b = [_n(w) for _, w in SW], [_n(w[0]) for w in W]
_t = [None] * len(SW)
for blk in difflib.SequenceMatcher(None, _a, _b, autojunk=False).get_matching_blocks():
    for j in range(blk.size):
        _t[blk.a + j] = (W[blk.b + j][1], W[blk.b + j][2])
_known = [i for i, v in enumerate(_t) if v]
for i in range(len(_t)):                      # words speech-to-text wrote differently (numbers): share the gap
    if _t[i] is None:
        p = max([j for j in _known if j < i], default=None); q = min([j for j in _known if j > i], default=None)
        t0 = _t[p][1] if p is not None else 0.0; t1 = _t[q][0] if q is not None else t0 + 0.4
        lo = [j for j in range(len(_t)) if (p is None or j > p) and (q is None or j < q)]
        n, r = len(lo), lo.index(i)
        _t[i] = (t0 + (t1 - t0) * r / n, t0 + (t1 - t0) * (r + 1) / n)
MISSED = len(SW) - len(_known)
LW = {}
for (k, w), tt in zip(SW, _t):
    LW.setdefault(k, []).append([w, round(tt[0], 3), round(tt[1], 3)])
STARTS = {k: max(0.0, v[0][1] - 0.15) for k, v in LW.items()}
for i, k in enumerate(LINES):
    if i:
        BEAT[k] = 0.4 if LINES[list(LINES)[i - 1]].endswith("?") else 0.2
        for start, gap in STORY.items():
            if LINES[k].startswith(start): BEAT[k] = gap


def is_silent(a, b):
    return bool(silent[int(a * sr / hop): max(int(a * sr / hop) + 1, int(b * sr / hop))].all())


def silent_runs(a, b):
    """every silent stretch between a and b; blips shorter than 30 ms inside a pause don't break it"""
    i0, i1 = int(a * sr / hop), int(b * sr / hop)
    m = silent[i0:i1].copy()
    k, n = 0, len(m)
    while k < n:                                             # fill short non-silent blips
        if not m[k]:
            j = k
            while j < n and not m[j]:
                j += 1
            if j - k < 6 and k > 0 and j < n:
                m[k:j] = True
            k = j
        else:
            k += 1
    runs, k = [], 0
    while k < n:
        if m[k]:
            j = k
            while j < n and m[j]:
                j += 1
            runs.append(((i0 + k) * hop / sr, (i0 + j) * hop / sr))
            k = j
        else:
            k += 1
    return runs


def silent_run(a, b):
    """the longest truly silent stretch between times a and b"""
    i0, i1 = int(a * sr / hop), int(b * sr / hop)
    best, cur = (0, 0), None
    for i in range(i0, i1):
        if silent[i] and cur is None:
            cur = i
        if (not silent[i] or i == i1 - 1) and cur is not None:
            j = i if not silent[i] else i + 1
            if j - cur > best[1] - best[0]:
                best = (cur, j)
            cur = None
    return best[0] * hop / sr, best[1] * hop / sr


allk = list(LINES)


def border(we, ws_):
    """the cut point between two neighbouring lines: the middle of the longest silence between the last word of one
    and the first word of the next (speech-to-text times can be off, so search a little either side); if there is no
    silence at all, the quietest 10 ms."""
    lo, hi = min(we, ws_) - 0.25, max(we, ws_) + 0.25
    r0, r1 = silent_run(lo, hi)
    if r1 - r0 >= 0.02:
        return (r0 + r1) / 2
    i0, i1 = int(lo * sr / hop), int(hi * sr / hop)
    return (i0 + int(np.argmin(fr[i0:i1]))) * hop / sr


CUT = {}
# borders set by hand where speech-to-text times were off and the cut fell in a tiny gap inside a word (times in the take)
BORDER = {}
_b = [0.0] + [BORDER.get((a, b)) or border(LW[a][-1][2], LW[b][0][1]) for a, b in zip(allk, allk[1:])] + [len(x) / sr]
for i, k in enumerate(allk):
    CUT[k] = (_b[i], _b[i + 1])
bounds = {k: (STARTS[k], STARTS[allk[i + 1]] if i + 1 < len(allk) else len(x) / sr) for i, k in enumerate(allk)}
keys = [k for k in allk if k not in DROP]
fade = int(0.006 * sr)
out, events, report, t_at = {}, {}, {}, 0.0
RANGES = {}
lines_json = json.loads((VO / "lines.json").read_text()) if (VO / "lines.json").exists() else {}
for i, k in enumerate(keys):
    a, b = bounds[k]
    ws = LW[k]
    # Each line owns its own slice of the take, cut once at a shared border between neighbours, so no sound is ever
    # used twice (that was the "word said twice between cuts" bug: a line's start backed up into the last word of the
    # line before). Inside its slice, the line is trimmed to its speech on the real audio level.
    c0, c1 = CUT[k]
    s0 = max(c0, ws[0][1] - 0.04)
    for _ in range(40):                                      # never clip a soft onset: back up (max 0.2 s) while it isn't silent
        if s0 <= c0 or is_silent(s0 - 0.005, s0):
            break
        s0 -= 0.005
    s0 = max(c0, s0 - 0.03)                                  # a little room, so the fade-in never touches the first sound
    e1 = min(c1, ws[-1][2] + 0.08)
    for _ in range(200):                                     # ...or a trailing decay, never past the border with the next line
        if e1 >= c1 or is_silent(e1, e1 + 0.12):
            break
        e1 += 0.005
    e1 = min(c1, e1)
    keep = []                    # kept (start, end) pieces of the take, in seconds
    cur = s0
    cuts = 0.0
    for r0, r1 in silent_runs(s0 + 0.05, e1 - 0.05):
        prev = [w for w in ws if w[1] < r0]
        word = prev[-1][0] if prev else ""
        cap = PAUSE.get((k, word), 0.28 if word[-1:] in ".?!" else 0.20)   # Short: tight pauses
        if r1 - r0 <= cap:
            continue
        m0, m1 = r0 + cap / 2, r1 - cap / 2          # cut the middle, keep the edges of the pause
        keep.append((cur, m0))
        cur = m1
        cuts += m1 - m0
    keep.append((cur, e1))
    RANGES[k] = [round(s0, 3), round(e1, 3), round(a, 3), round(b, 3), [[round(p, 3), round(q, 3)] for p, q in keep]]
    pieces, words, tmap = [], [], []
    acc = 0.0
    for p0, p1 in keep:
        seg = x[int(p0 * sr): int(p1 * sr)].copy()
        f0 = fade * 3 if p0 == s0 else fade                  # 18 ms at the line's own edges, 6 ms inside pauses
        f1 = fade * 3 if p1 == e1 else fade
        seg[:f0] *= np.linspace(0, 1, f0) ** 2
        seg[-f1:] *= np.linspace(1, 0, f1) ** 2
        pieces.append(seg)
        tmap.append((p0, p1, acc))
        acc += len(seg) / sr

    def mapt(tt):
        for p0, p1, off in tmap:
            if tt <= p1:
                return round(off + max(0.0, tt - p0), 2)
        return round(acc, 2)

    y = np.concatenate(pieces)
    voiced = y[np.abs(y) > 0.02]
    g = 0.12 / max(1e-9, np.sqrt(np.mean(voiced ** 2)))     # one gain per line
    g *= 10 ** (LOUD.get(k, 0.0) / 20)
    y = y * g
    rate0 = syllables(LINES[k]) / max(0.1, speech_time(y, sr))
    f = float(np.clip(RATE / rate0, FMIN, min(FMAX, FCAP.get(k, FMAX))))
    y = stretch(y, sr, f)
    rate1 = syllables(LINES[k]) / max(0.1, speech_time(y, sr))
    pk = np.abs(y).max()
    lim = 10 ** (-1 / 20)
    if pk > lim:                                             # a simple look-ahead-free safety limit (rarely touched)
        y = np.sign(y) * np.where(np.abs(y) > lim * 0.9, lim * 0.9 + (lim * 0.1) * np.tanh((np.abs(y) - lim * 0.9) / (lim * 0.1)), np.abs(y))
    sf.write(str(VO / f"{k}.wav"), y, sr, subtype="PCM_16")
    # caption words: the script's own spelling, timed from the take
    words = [[w[0], round(mapt(w[1]) / f, 2), round(mapt(w[2]) / f, 2)] for w in ws]
    words = [[sw, *WORD_AT.get((k, sw), (st, en))] for sw, st, en in words]
    env_n = int(round(len(y) / sr * 60))
    hop60 = sr / 60
    env = [float(np.sqrt(np.mean(y[int(j * hop60): int((j + 1) * hop60)] ** 2))) for j in range(env_n)]
    mx = max(1e-9, np.percentile(env, 95))
    env = [round(min(1.0, v / mx), 2) for v in env]
    lines_json[k] = {"voice": "aistudio_user", "engine": "Gemini TTS, Rasalgethi (your AI Studio take)", "gain_db": round(20 * np.log10(g), 1),
                     "text": LINES[k], "duration": round(len(y) / sr, 2), "words": words, "env": env,
                     "tempo": round(f, 3), "rate_before": round(rate0, 2), "rate_after": round(rate1, 2)}
    if i:
        t_at += BEAT[k]
    events[k] = round(t_at, 2)
    t_at += len(y) / sr
    report[k] = (round(e1 - s0, 2), round(len(y) / sr, 2), round(cuts, 2), round(20 * np.log10(g), 1), f, rate0, rate1)
    out[k] = y

(HERE / '_work' / 'ranges.json').write_text(json.dumps(RANGES))
for k in DROP:
    lines_json.pop(k, None)
(VO / "lines.json").write_text(json.dumps(lines_json, indent=1))
ev_path = HERE / "events.json"
ev = json.loads(ev_path.read_text()) if ev_path.exists() else {}
ev.update({"vo": events, "captioned": keys, "scene_end": round(t_at + TAIL, 2), "loop": True})
ev_path.write_text(json.dumps(ev, indent=1))
# the voice alone, placed where each line sits in the video
full = np.zeros(int(round((t_at + TAIL) * sr)))
for k in keys:
    j = int(round(events[k] * sr))
    full[j: j + len(out[k])] += out[k]
tmp = HERE / "audio" / "_full.wav"
sf.write(str(tmp), full, sr, subtype="PCM_16")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "160k", str(HERE.parent / "voice" / "full.mp3")], check=True)
tmp.unlink()
print("line  raw(s)  cut(s)  removed  gain(dB)  tempo  syl/s before -> after  starts")
for k in keys:
    r = report[k]
    print(f"{k:4}  {r[0]:5.2f}   {r[1]:5.2f}   {r[2]:5.2f}   {r[3]:+5.1f}   x{r[4]:.2f}   {r[5]:4.2f} -> {r[6]:4.2f}      {events[k]:5.2f}")
r1 = np.array([report[k][6] for k in keys])
print(f"speaking rate after: median {np.median(r1):.2f}, spread (p10-p90) {np.percentile(r1, 10):.2f}-{np.percentile(r1, 90):.2f} syl/s")
print(f"total {t_at + TAIL:.2f} s (raw take {len(x) / sr:.2f} s); script words not matched by speech-to-text: {MISSED} of {len(SW)}")
