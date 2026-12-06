"""Stage 2: turn your ElevenLabs take into the 12 script lines, with the dead air cut out.

What it does, and only this (house rule: the voice is never sped up, slowed down or pitch-shifted):
  - finds each line in the take from the speech-to-text word times (audio/vo/whisper_words.json);
  - cuts the silent middle out of long pauses, but only where the audio really is silent (energy below -36 dB of the
    take's loud speech; blips under 30 ms don't count), with 6 ms fades at every splice so there are no clicks:
      pause after a full stop / ? / !   -> at most 0.24 s
      pause after a comma in a list      -> at most 0.15 s
      any other pause inside a line      -> at most 0.20 s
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
SRC = HERE.parent / "voice" / "elevenlabs-original.wav"

LINES = {
    "n0": "You just stepped onto the Moon... with no spacesuit! You've got 15 seconds!",
    "n1": "So what gets you first?",
    "n2": "Your coffee boils... then freezes. But your blood? It won't boil. Your body keeps it under pressure.",
    "n3": "The ground? Hotter than boiling water. At night? Minus 130.",
    "n4": "But you won't freeze either. Space is empty, so heat leaks out slowly.",
    "n5": "Rule one: breathe out. Hold your breath, and your lungs could tear.",
    "n6": "The real problem? No air. The vacuum pulls the oxygen right out of your blood.",
    "n7": "Five... ten... fifteen. Lights out.",
    "n8": "And we know, because it happened. In the 60s, a NASA spacesuit sprang a leak... inside a vacuum chamber.",
    "n9": "The tester stayed awake about 15 seconds. His last memory? The spit on his tongue... bubbling.",
    "n10": "They pumped the air back in. He was fine.",
    "n11": "So before you step outside... check your suit. Because...",
}
# where each line starts in the take (the first word's time from speech-to-text)
STARTS = {"n0": 0.0, "n1": 6.48, "n2": 8.28, "n3": 16.64, "n4": 23.16, "n5": 28.82, "n6": 34.60, "n7": 40.48,
          "n8": 45.36, "n9": 53.26, "n10": 60.34, "n11": 63.16}
# the beat between one line's file and the next (each file already has 0.02 s before and 0.08 s after its speech)
BEAT = {"n1": 0.12, "n2": 0.10, "n3": 0.12, "n4": 0.10, "n5": 0.10, "n6": 0.10, "n7": 0.14, "n8": 0.16, "n9": 0.10,
        "n10": 0.10, "n11": 0.14}
TAIL = 0.2                      # after the last line, then the video loops
DROP = set()                    # lines cut for pace; none in this take
# comic and dramatic beats keep a longer pause than the default caps: (line, word before the pause) -> max pause (s)
PAUSE = {("n0", "spacesuit."): 0.26, ("n10", "in."): 0.36, ("n2", "boils,"): 0.30, ("n2", "blood,"): 0.26, ("n3", "ground,"): 0.24,
         ("n3", "night,"): 0.28, ("n6", "problem?"): 0.30, ("n7", "5,"): 0.55, ("n7", "10,"): 0.55, ("n7", "15."): 0.45,
         ("n9", "memory?"): 0.30, ("n9", "tongue,"): 0.34, ("n11", "outside,"): 0.28, ("n11", "suit."): 0.34}


# caption times read off the audio where speech-to-text bunched two words onto one instant (times in the cut line)
WORD_AT = {("n2", "then"): (1.84, 2.22), ("n2", "freezes."): (2.24, 2.70), ("n3", "Minus"): (3.30, 3.80),
           ("n3", "130."): (3.84, 4.90), ("n6", "No"): (1.08, 1.32), ("n6", "air."): (1.32, 1.62)}
# the hook is the most energetic part: it sits a little louder than the other lines (gain only)
LOUD = {"n0": 1.5}


def fix_words(W):
    """speech-to-text tokens -> one token per script word (it split "94 %")"""
    out, i = [], 0
    merge = set()
    while i < len(W):
        if i + 1 < len(W) and (W[i][0], W[i + 1][0]) in merge:
            out.append([W[i][0] + W[i + 1][0], W[i][1], W[i + 1][2], min(W[i][3], W[i + 1][3])]); i += 2
        else:
            out.append(list(W[i])); i += 1
    return out


x, sr = sf.read(str(SRC))
if x.ndim > 1:
    x = x.mean(axis=1)
hop = int(0.005 * sr)
fr = np.sqrt(np.convolve(x ** 2, np.ones(hop * 2) / (hop * 2), "same"))[::hop]
loud = np.percentile(fr[fr > 1e-4], 95)
silent = fr < loud * 10 ** (-36 / 20)
W = fix_words(json.loads((VO / "whisper_words.json").read_text()))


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
bounds = {k: (STARTS[k], STARTS[allk[i + 1]] if i + 1 < len(allk) else len(x) / sr) for i, k in enumerate(allk)}
keys = [k for k in allk if k not in DROP]
fade = int(0.006 * sr)
out, events, report, t_at = {}, {}, {}, 0.0
lines_json = json.loads((VO / "lines.json").read_text()) if (VO / "lines.json").exists() else {}
for i, k in enumerate(keys):
    a, b = bounds[k]
    ws = [w for w in W if a - 0.05 <= w[1] < b - 0.05]
    s0, s1 = ws[0][1], ws[-1][2]
    # the line's own edges: from just before its first word to just after its last word, on real silence
    s0 = max(0.0, s0 - 0.02)
    for _ in range(40):                                      # never clip a soft onset: back up while it isn't silent
        if s0 <= max(0.0, a - 0.25) or is_silent(s0 - 0.005, s0):
            break
        s0 -= 0.005
    e1 = s1 + 0.08
    for _ in range(200):                                     # ...or a trailing decay, or a last word speech-to-text cut short
        if e1 >= b - 0.05 or is_silent(e1, e1 + 0.12):
            break
        e1 += 0.005
    keep = []                    # kept (start, end) pieces of the take, in seconds
    cur = s0
    cuts = 0.0
    for r0, r1 in silent_runs(s0 + 0.05, e1 - 0.05):
        prev = [w for w in ws if w[1] < r0]
        word = prev[-1][0] if prev else ""
        cap = PAUSE.get((k, word), 0.24 if word[-1:] in ".?!" else 0.20)
        if r1 - r0 <= cap:
            continue
        m0, m1 = r0 + cap / 2, r1 - cap / 2          # cut the middle, keep the edges of the pause
        keep.append((cur, m0))
        cur = m1
        cuts += m1 - m0
    keep.append((cur, e1))
    pieces, words, tmap = [], [], []
    acc = 0.0
    for p0, p1 in keep:
        seg = x[int(p0 * sr): int(p1 * sr)].copy()
        seg[:fade] *= np.linspace(0, 1, fade)
        seg[-fade:] *= np.linspace(1, 0, fade)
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
    pk = np.abs(y).max()
    lim = 10 ** (-1 / 20)
    if pk > lim:                                             # a simple look-ahead-free safety limit (rarely touched)
        y = np.sign(y) * np.where(np.abs(y) > lim * 0.9, lim * 0.9 + (lim * 0.1) * np.tanh((np.abs(y) - lim * 0.9) / (lim * 0.1)), np.abs(y))
    sf.write(str(VO / f"{k}.wav"), y, sr, subtype="PCM_16")
    # caption words: the script's own spelling, timed from the take
    script_words = LINES[k].split()
    tw = [(w[0], mapt(w[1]), mapt(w[2])) for w in ws]
    assert len(tw) == len(script_words), (k, [w[0] for w in tw], script_words)
    words = [[sw, st, en] for sw, (_, st, en) in zip(script_words, tw)]
    words = [[sw, *WORD_AT.get((k, sw), (st, en))] for sw, st, en in words]
    env_n = int(round(len(y) / sr * 60))
    hop60 = sr / 60
    env = [float(np.sqrt(np.mean(y[int(j * hop60): int((j + 1) * hop60)] ** 2))) for j in range(env_n)]
    mx = max(1e-9, np.percentile(env, 95))
    env = [round(min(1.0, v / mx), 2) for v in env]
    lines_json[k] = {"voice": "elevenlabs_user", "engine": "elevenlabs (your recording)", "gain_db": round(20 * np.log10(g), 1),
                     "text": LINES[k], "duration": round(len(y) / sr, 2), "words": words, "env": env}
    if i:
        t_at += BEAT[k]
    events[k] = round(t_at, 2)
    t_at += len(y) / sr
    report[k] = (round(e1 - s0, 2), round(len(y) / sr, 2), round(cuts, 2), round(20 * np.log10(g), 1))
    out[k] = y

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
print("line  raw(s)  cut(s)  removed  gain(dB)  starts")
for k in keys:
    r = report[k]
    print(f"{k}   {r[0]:5.2f}   {r[1]:5.2f}   {r[2]:5.2f}   {r[3]:+5.1f}    {events[k]:5.2f}")
print(f"total {t_at + TAIL:.2f} s (raw take {len(x) / sr:.2f} s)")
