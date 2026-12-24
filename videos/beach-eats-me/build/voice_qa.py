"""Voice-over QA: catch wrong words, bad pauses, flat/deep delivery BEFORE anything is rendered.

For every line in audio/vo/lines.json it reports:
  - WORDS   speech-to-text (faster-whisper) vs the script: missing / extra / misread words
  - PAUSE   gaps inside the line longer than allowed (0.30 s, or 0.55 s where the script has "..." or a full stop)
  - RUSH    no audible break where the script has a full stop / "..." (gap < 0.06 s)
  - PITCH   median pitch; under 100 Hz sounds "too deep". The "too thin" ceiling is per voice: 250 Hz for
            Rasalgethi (aistudio_user), 225 Hz for storyteller_c, 190 Hz otherwise.
  - FLAT    pitch range (semitones, 10th-90th pct) under 3.5 = monotone, no emotion
  - PACE    words per second outside 2.2 - 4.4 (natural fast narration is 3.0 - 4.0)
Exit code 1 if anything fails, so it can gate the render.
Usage: python3 voice_qa.py [keys]
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
LINES = json.loads((VO / "lines.json").read_text())
SRC = json.loads((HERE / "lines.src.json").read_text()) if (HERE / "lines.src.json").exists() else {}
ONLY = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None


HOMO = {"two": "2", "ii": "2", "ww2": "2", "hah": "ha", "huh": "ha", "whos": "whose", "1000": "thousand", "100": "hundred", "a100": "hundred", "there": "their", "theyre": "their", "ok": "okay", "one": "won", "its": "it"}


NAMES = {"vojtek": "wojtek", "voytech": "wojtek", "voightech": "wojtek", "voytek": "wojtek", "voitek": "wojtek", "voitech": "wojtek", "wojtech": "wojtek", "boytek": "wojtek", "voitec": "wojtek", "voytec": "wojtek", "voightec": "wojtek", "fojtek": "wojtek", "voytek": "wojtek"}
if (HERE / "aliases.json").exists(): NAMES.update(json.loads((HERE / "aliases.json").read_text()))
YEARS = {"1942": "nineteen forty two", "1944": "nineteen forty four", "1947": "nineteen forty seven", "1963": "nineteen sixty three"}


def toks(s):
    s = " ".join(YEARS.get(re.sub(r"[^0-9]", "", w), w) if re.sub(r"[^0-9]", "", w) in YEARS else w for w in s.split())
    return re.split(r"[\s-]+", s)


def a_num(tokens):
    """'a hundred' is written '100' by speech-to-text: drop the 'a' before hundred/thousand in the script words."""
    return [w for i, w in enumerate(tokens) if not (w == "a" and i + 1 < len(tokens) and tokens[i + 1] in ("hundred", "thousand"))]


def norm(w):
    """same rules as voice.py: case, punctuation, possessive 's and plural s don't count (speech-to-text can't hear them)."""
    w = w.lower().replace("’", "'")
    w = re.sub(r"[^a-z0-9']", "", w)
    w = HOMO.get(w.replace("'", ""), w.replace("'", ""))
    w = NAMES.get(w, w)
    # speech-to-text can't tell "bats", "bat's" and "Japan's"/"Japan" apart: ignore a final s on longer words
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


def f0_track(x, sr, hop=0.01, win=0.04, lo=60, hi=400):
    """simple autocorrelation pitch tracker on voiced frames."""
    n, h = int(win * sr), int(hop * sr)
    out = []
    for s in range(0, len(x) - n, h):
        fr = x[s:s + n] * np.hanning(n)
        if np.sqrt(np.mean(fr ** 2)) < 0.03:
            continue
        ac = np.correlate(fr, fr, "full")[n - 1:]
        a, b = int(sr / hi), int(sr / lo)
        k = a + np.argmax(ac[a:b])
        if ac[k] > 0.45 * ac[0]:
            out.append(sr / k)
    return np.array(out)


def silence(x, sr, a, b):
    """longest real silence (10 ms frames under -32 dB of the line's peak) near a word boundary.
    Speech-to-text word times smear across pauses, so pauses are measured in the audio itself."""
    a, b = max(0, int((a - 0.2) * sr)), min(len(x), int((b + 0.2) * sr))
    h = int(0.01 * sr)
    fr = x[a:b][: (b - a) // h * h].reshape(-1, h)
    quiet = np.sqrt((fr ** 2).mean(1)) < np.abs(x).max() * 0.025
    run = best = 0
    for q_ in quiet:
        run = run + 1 if q_ else 0
        best = max(best, run)
    return best * 0.01


def align(ref, hyp):
    """word-level edit script (Levenshtein)."""
    if "".join(ref) == "".join(hyp):  # 'firebomb' vs 'fire bomb'
        return []
    R, H = len(ref), len(hyp)
    d = np.zeros((R + 1, H + 1), int)
    d[:, 0] = range(R + 1); d[0, :] = range(H + 1)
    for i in range(1, R + 1):
        for j in range(1, H + 1):
            d[i, j] = min(d[i - 1, j] + 1, d[i, j - 1] + 1, d[i - 1, j - 1] + (ref[i - 1] != hyp[j - 1]))
    i, j, ops = R, H, []
    while i or j:
        if i and j and d[i, j] == d[i - 1, j - 1] + (ref[i - 1] != hyp[j - 1]):
            if ref[i - 1] != hyp[j - 1]:
                ops.append(f"'{ref[i - 1]}'->'{hyp[j - 1]}'")
            i, j = i - 1, j - 1
        elif i and d[i, j] == d[i - 1, j] + 1:
            ops.append(f"missing '{ref[i - 1]}'"); i -= 1
        else:
            ops.append(f"extra '{hyp[j - 1]}'"); j -= 1
    return ops[::-1]


from faster_whisper import WhisperModel  # noqa: E402

model = WhisperModel("base.en", device="cpu", compute_type="int8")
fails = 0
for key, L in LINES.items():
    if ONLY and key not in ONLY:
        continue
    x, sr = sf.read(VO / f"{key}.wav")
    if x.ndim > 1:
        x = x.mean(1)
    a16 = np.interp(np.arange(0, len(x), sr / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = model.transcribe(a16, word_timestamps=True, language="en", beam_size=5)
    words = [w for s in segs for w in s.words]
    words = [w for w in words if norm(w.word)]  # e.g. "dollar" in "$5 million" (aliases map it to nothing)
    text = L["text"]
    hyp = [norm(t) for t in toks(" ".join(w.word for w in words)) if norm(t)]
    issues = []
    best = None   # the caption ("$5 million") or the spoken respelling ("five million dollar"): whichever was heard
    for cand in (text, SRC.get(key, [0, text, {}])[2].get("say", text)):
        rt = toks(cand); rf = [norm(w) for w in rt if norm(w)]; o = align(a_num(rf), hyp)
        if best is None or len(o) < len(best[2]): best = (rt, rf, o)
    ref_tokens, ref, ops = best
    # small ASR slips on names are noise; count only real ones
    if ops:
        issues.append("WORDS " + ", ".join(ops))
    # pauses inside the line, matched to the script's punctuation by word index
    stops = [bool(re.search(r"(\.\.\.|[.!?:])$", w)) for w in ref_tokens if norm(w)]
    commas = [w.endswith(",") for w in ref_tokens if norm(w)]
    if len(hyp) == len(ref):
        for i in range(len(words) - 1):
            gap = silence(x, sr, words[i].end, words[i + 1].start)
            allow = 0.55 if stops[i] else 0.38 if commas[i] else 0.30
            if gap > allow:
                issues.append(f"PAUSE {gap:.2f}s after '{words[i].word.strip()}' (max {allow})")
            if stops[i] and gap < 0.06:
                issues.append(f"RUSH no break after '{words[i].word.strip()}'")
    f0 = f0_track(x, sr)
    if len(f0) > 10:
        med = float(np.median(f0))
        rng = 12 * np.log2(np.percentile(f0, 90) / np.percentile(f0, 10))
        if med < 100:
            issues.append(f"PITCH deep ({med:.0f} Hz)")
        # Rasalgethi (the creator's AI Studio voice, "aistudio_user") naturally sits at about 150-240 Hz and is never
        # shifted, so the old 190 Hz ceiling flagged most of its lines. Measured on episode 18, our best-performing
        # video (89 % AVP): 8 of 14 lines "failed" this check at 180-239 Hz and the delivered voice was fine.
        # The ceiling for that voice is therefore 250 Hz. Do not lower it without re-measuring a delivered episode.
        ceil = 250 if L["voice"] == "aistudio_user" else 225 if L["voice"] == "storyteller_c" else 190
        if med > ceil and not L["voice"].startswith(("af", "bf")):
            issues.append(f"PITCH thin ({med:.0f} Hz)")
        if rng < 3.5:
            issues.append(f"FLAT range {rng:.1f} st")
    else:
        med, rng = 0, 0
    wps = len(ref) / L["duration"]
    if not 2.2 <= wps <= 4.4 and len(ref) > 5:  # very short lines are mostly the dramatic beat
        issues.append(f"PACE {wps:.2f} w/s")
    status = "OK  " if not issues else "FAIL"
    fails += bool(issues)
    print(f"{status} {key:5s} {L['voice']:10s} {med:5.0f}Hz {rng:4.1f}st {wps:4.2f}w/s  {text}")
    for s in issues:
        print(f"       - {s}")
    if issues:
        print(f"       heard: {' '.join(w.word.strip() for w in words)}")
print(f"\n{fails} line(s) need fixing" if fails else "\nall lines OK")
sys.exit(1 if fails else 0)
