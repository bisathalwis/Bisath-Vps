"""Stage 2: cut your clean re-recorded voice-over take for Episode 30 (shower-knob).

Zero spoken tags to remove! Only trims leading/trailing silence and tightens dead air inside long pauses.
House Rule 4: the voice is NEVER pitch-shifted, time-stretched, cloned, or synthesized.
"""
import difflib
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
SRC = HERE.parent / "voice" / "aistudio-original.wav"

LINES = {
    "n0": "You move the shower knob one millimeter... and your body hits an emergency switch!",
    "n1": "Boiling hot? Every blood vessel under your skin throws its doors wide open.",
    "n2": "Heat rushes out, your muscles go floppy... and suddenly you've wasted twenty minutes.",
    "n3": "Now nudge it one millimeter toward blue!",
    "n4": "Freezing cold! Your brain slams every skin vessel shut in seconds.",
    "n5": "Blood sprints straight back to protect your heart... and that's why you involuntarily gasp!",
    "n6": "So who actually wins... team ice or team lava?",
    "n7": "Hot shower fans swear it melts stress.",
    "n8": "Cold shower fans swear it wakes them up faster than three coffees!",
    "n9": "Wait... the funniest part? Both sides are just flipping opposite plumbing switches!",
    "n10": "So tell me... are you team freezing cold, or do you crank it until it steams?",
    "n11": "Like for hot... comment for cold... and never touch the knob one millimeter!",
}

CUT = {
    "n0": (0.00, 5.75),
    "n1": (5.95, 11.05),
    "n2": (11.15, 16.30),
    "n3": (16.55, 18.85),
    "n4": (19.05, 23.80),
    "n5": (23.95, 28.45),
    "n6": (28.55, 32.95),
    "n7": (33.10, 35.95),
    "n8": (36.10, 39.32),
    "n9": (39.42, 44.40),
    "n10": (44.65, 49.90),
    "n11": (50.05, 55.15),
}

# Crisp energetic pacing between lines (short quiet beat before the n9 twist!)
BEAT = {
    "n1": 0.22, "n2": 0.20, "n3": 0.24, "n4": 0.20, "n5": 0.22,
    "n6": 0.28, "n7": 0.22, "n8": 0.22, "n9": 0.34, "n10": 0.24, "n11": 0.22,
}
TAIL = 0.85
LOUD = {"n0": 0.8}
PAUSE = {("n0", "millimeter..."): 0.24, ("n4", "cold!"): 0.22, ("n9", "Wait..."): 0.26, ("n11", "cold..."): 0.28}

CLEAN = HERE / "audio" / "_clean.wav"
subprocess.run(
    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(SRC), "-af", "adeclick=t=10", "-c:a", "pcm_f32le", str(CLEAN)],
    check=True,
)
x, sr = sf.read(str(CLEAN))
if x.ndim > 1:
    x = x.mean(axis=1)

hop = int(0.005 * sr)
fr = np.sqrt(np.convolve(x ** 2, np.ones(hop * 2) / (hop * 2), "same"))[::hop]
loud = np.percentile(fr[fr > 1e-4], 95)
silent = fr < loud * 10 ** (-36 / 20)


def is_silent(a, b):
    i0 = max(0, int(a * sr / hop))
    i1 = min(len(silent), max(i0 + 1, int(b * sr / hop)))
    return bool(silent[i0:i1].all())


def silent_runs(a, b):
    i0, i1 = max(0, int(a * sr / hop)), min(len(silent), int(b * sr / hop))
    m = silent[i0:i1].copy()
    k, n = 0, len(m)
    while k < n:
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


def _n(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


raw_w = json.loads((VO / "whisper_words.json").read_text())
keys = list(LINES)
fade = int(0.006 * sr)
lines_json, events, report, out = {}, {}, {}, {}
t_at = 0.0

for i, k in enumerate(keys):
    c0, c1 = CUT[k]
    s0 = c0
    while s0 < c1 - 0.1 and is_silent(s0, s0 + 0.01):
        s0 += 0.005
    s0 = max(c0, s0 - 0.025)
    e1 = c1
    while e1 > s0 + 0.1 and is_silent(e1 - 0.01, e1):
        e1 -= 0.005
    e1 = min(c1, e1 + 0.08)

    slice_w = [w for w in raw_w if w[2] > c0 + 0.02 and w[1] < c1 - 0.02]
    sw = LINES[k].split()
    a_tok = [_n(t) for t in sw]
    b_tok = [_n(w[0]) for w in slice_w]
    wt = [None] * len(sw)
    for blk in difflib.SequenceMatcher(None, a_tok, b_tok, autojunk=False).get_matching_blocks():
        for j in range(blk.size):
            wt[blk.a + j] = (max(s0, slice_w[blk.b + j][1]), min(e1, slice_w[blk.b + j][2]))
    known = [idx for idx, v in enumerate(wt) if v is not None]
    for idx in range(len(wt)):
        if wt[idx] is None:
            p = max([j for j in known if j < idx], default=None)
            q = min([j for j in known if j > idx], default=None)
            t0 = wt[p][1] if p is not None else s0
            t1 = wt[q][0] if q is not None else e1
            lo = [j for j in range(len(wt)) if (p is None or j > p) and (q is None or j < q)]
            n, r = len(lo), lo.index(idx)
            wt[idx] = (t0 + (t1 - t0) * r / n, t0 + (t1 - t0) * (r + 1) / n)
    ws = [[sw[idx], round(wt[idx][0], 3), round(wt[idx][1], 3)] for idx in range(len(sw))]

    keep = []
    cur = s0
    cuts = 0.0
    for r0, r1 in silent_runs(s0 + 0.05, e1 - 0.05):
        prev = [w for w in ws if w[1] < r0]
        word = prev[-1][0] if prev else ""
        cap = PAUSE.get((k, word), 0.26 if word[-1:] in ".?!" else 0.20)
        if r1 - r0 <= cap:
            continue
        m0, m1 = r0 + cap / 2, r1 - cap / 2
        keep.append((cur, m0))
        cur = m1
        cuts += m1 - m0
    keep.append((cur, e1))

    pieces, tmap = [], []
    acc = 0.0
    for p0, p1 in keep:
        seg = x[int(p0 * sr): int(p1 * sr)].copy()
        f0 = min(len(seg) // 2, fade * 3 if p0 == s0 else fade)
        f1 = min(len(seg) // 2, fade * 3 if p1 == e1 else fade)
        if f0 > 0:
            seg[:f0] *= np.linspace(0, 1, f0) ** 2
        if f1 > 0:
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
    g = 0.12 / max(1e-9, np.sqrt(np.mean(voiced ** 2)))
    g *= 10 ** (LOUD.get(k, 0.0) / 20)
    y = y * g
    pk = np.abs(y).max()
    lim = 10 ** (-1 / 20)
    if pk > lim:
        y = np.sign(y) * np.where(
            np.abs(y) > lim * 0.9,
            lim * 0.9 + (lim * 0.1) * np.tanh((np.abs(y) - lim * 0.9) / (lim * 0.1)),
            np.abs(y),
        )
    sf.write(str(VO / f"{k}.wav"), y, sr, subtype="PCM_16")

    words = [[w[0], mapt(w[1]), mapt(w[2])] for w in ws]
    env_n = int(round(len(y) / sr * 60))
    hop60 = sr / 60
    env = [float(np.sqrt(np.mean(y[int(j * hop60): int((j + 1) * hop60)] ** 2))) for j in range(env_n)]
    mx = max(1e-9, np.percentile(env, 95))
    env = [round(min(1.0, v / mx), 2) for v in env]
    dur = round(len(y) / sr, 2)

    lines_json[k] = {
        "voice": "aistudio_user",
        "engine": "User clean re-record (zero spoken tags!)",
        "gain_db": round(20 * np.log10(g), 1),
        "text": LINES[k],
        "duration": dur,
        "words": words,
        "env": env,
        "tempo": 1.0,
    }
    if i:
        t_at += BEAT[k]
    events[k] = round(t_at, 2)
    t_at += len(y) / sr
    report[k] = (round(c1 - c0, 2), dur, round(cuts, 2), round(20 * np.log10(g), 1))
    out[k] = y

(VO / "lines.json").write_text(json.dumps(lines_json, indent=1))
ev = {"vo": events, "captioned": keys, "scene_end": round(t_at + TAIL, 2), "loop": True}
(HERE / "events.json").write_text(json.dumps(ev, indent=1))

full = np.zeros(int(round((t_at + TAIL) * sr)))
for k in keys:
    j = int(round(events[k] * sr))
    full[j: j + len(out[k])] += out[k]
tmp = HERE / "audio" / "_full.wav"
sf.write(str(tmp), full, sr, subtype="PCM_16")
subprocess.run(
    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "160k", str(HERE.parent / "voice" / "full.mp3")],
    check=True,
)
tmp.unlink()
CLEAN.unlink(missing_ok=True)

print("line  slice(s)  cut(s)  removed  gain(dB)  starts")
for k in keys:
    r = report[k]
    print(f"{k:4}  {r[0]:6.2f}    {r[1]:5.2f}   {r[2]:5.2f}    {r[3]:+5.1f}   {events[k]:5.2f}")
print(f"total {t_at + TAIL:.2f} s (raw take {len(x) / sr:.2f} s)")
